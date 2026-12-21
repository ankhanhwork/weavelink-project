-- S27 section 3.5: a customer's first quote/order without an open lead creates a Lead In (the design request already did).
-- Covers both design routes: an order from a design-service request joins that request's lead; an order from a design the customer
-- made alone (no request) gets its own lead and the design is linked to it. Orders already placed get a lead too, so every board
-- card opens the same case page. Add lead now takes the customer model, as the spec requires.

-- The lead that owns an order: the newest lead of the customer that existed when the order was placed.
create or replace function app_private.order_lead(p_customer uuid, p_at timestamptz) returns uuid
language sql stable security definer set search_path='' as $$
  select consultation_id from app_private.sales_consultations where customer_id=p_customer and created_at<=p_at order by created_at desc limit 1
$$;
revoke all on function app_private.order_lead(uuid,timestamptz) from public,anon,authenticated,service_role;

create or replace function app_private.order_ensures_lead() returns trigger
language plpgsql security definer set search_path='' as $$
declare v_lead uuid;
begin
  perform pg_advisory_xact_lock(hashtextextended('lead:'||new.customer_id::text,0));
  select consultation_id into v_lead from app_private.sales_consultations
    where customer_id=new.customer_id and pipeline_stage not in ('CLOSED_WON','CLOSED_LOST');
  if v_lead is null then
    insert into app_private.sales_consultations(customer_id,customer_model,created_at,updated_at,stage_entered_at)
      values(new.customer_id,new.buyer_type,new.created_at,new.created_at,new.created_at) returning consultation_id into v_lead;
  else
    update app_private.sales_consultations set customer_model=new.buyer_type,version=version+1,updated_at=now() where consultation_id=v_lead and customer_model is null;
  end if;
  if new.design_id is not null then
    insert into app_private.sales_lead_designs(consultation_id,design_id,design_scope,linked_by,linked_at) values(v_lead,new.design_id,'InScope',null,now()) on conflict do nothing;
  end if;
  return null;
end $$;
revoke all on function app_private.order_ensures_lead() from public,anon,authenticated,service_role;
drop trigger if exists order_ensures_lead on app_private.orders;
create trigger order_ensures_lead after insert on app_private.orders for each row execute function app_private.order_ensures_lead();

-- Orders already placed.
-- 1. One open lead for every customer with an unfinished order and no open lead.
insert into app_private.sales_consultations(customer_id,customer_model,created_at,updated_at,stage_entered_at)
select distinct on (o.customer_id) o.customer_id,o.buyer_type,o.created_at,o.created_at,o.created_at
from app_private.orders o
where o.status not in ('Confirmed','InProduction','Shipped','DeliveredAwaitingBalance','Completed','Cancelled')
  and not exists(select 1 from app_private.sales_consultations c where c.customer_id=o.customer_id and c.pipeline_stage not in ('CLOSED_WON','CLOSED_LOST'))
order by o.customer_id,o.created_at;
-- 2. An open lead that began after the customer's first unfinished order is dated back to it, so that order belongs to it.
update app_private.sales_consultations c set created_at=m.first_at,updated_at=greatest(c.updated_at,m.first_at)
from (select o.customer_id,min(o.created_at) first_at from app_private.orders o
      where o.status not in ('Confirmed','InProduction','Shipped','DeliveredAwaitingBalance','Completed','Cancelled') group by 1) m
where c.customer_id=m.customer_id and c.pipeline_stage not in ('CLOSED_WON','CLOSED_LOST') and c.created_at>m.first_at;
-- 3. Finished orders with no lead get a finished lead of their own: Closed Won when the deposit settled, Closed Lost otherwise.
insert into app_private.sales_consultations(customer_id,customer_model,pipeline_stage,lost_reason,lost_note,created_at,updated_at,stage_entered_at)
select o.customer_id,o.buyer_type,
  case when o.status<>'Cancelled' or exists(select 1 from app_private.payment_attempts p where p.order_id=o.order_id and p.purpose='DEPOSIT' and p.status='Succeeded' and p.settled_at<=o.cancelled_at) then 'CLOSED_WON' else 'CLOSED_LOST' end,
  case when o.status<>'Cancelled' or exists(select 1 from app_private.payment_attempts p where p.order_id=o.order_id and p.purpose='DEPOSIT' and p.status='Succeeded' and p.settled_at<=o.cancelled_at) then null else 'Other' end,
  case when o.status<>'Cancelled' or exists(select 1 from app_private.payment_attempts p where p.order_id=o.order_id and p.purpose='DEPOSIT' and p.status='Succeeded' and p.settled_at<=o.cancelled_at) then null else 'Order cancelled before the deposit' end,
  o.created_at,o.created_at,o.created_at
from app_private.orders o
where app_private.order_lead(o.customer_id,o.created_at) is null;
-- 4. Link the designs of those orders to their lead.
insert into app_private.sales_lead_designs(consultation_id,design_id,design_scope,linked_by,linked_at)
select app_private.order_lead(o.customer_id,o.created_at),o.design_id,'InScope',null,now() from app_private.orders o
where o.design_id is not null and app_private.order_lead(o.customer_id,o.created_at) is not null on conflict do nothing;

-- Cases: an order opens its customer's lead; a lead whose work is an order is shown by that order, not twice.
do $$
declare def text; patched text;
begin
  def := regexp_replace(pg_get_viewdef('app_private.sales_case_records'::regclass), ';\s*$', '');
  patched := regexp_replace(def, 'r\.design_request_id AS request_id,\s+r\.consultation_id,',
    'r.design_request_id AS request_id, COALESCE(r.consultation_id, app_private.order_lead(o.customer_id, o.created_at)) AS consultation_id,');
  if patched = def then raise exception 'order branch anchor not found'; end if;
  def := patched;
  patched := regexp_replace(def, 'WHERE \(NOT \(EXISTS \( SELECT 1\s+FROM app_private\.design_requests r\s+WHERE \(r\.consultation_id = c\.consultation_id\)\)\)\)',
    'WHERE (NOT (EXISTS ( SELECT 1 FROM app_private.design_requests r WHERE (r.consultation_id = c.consultation_id)))) AND NOT EXISTS ( SELECT 1 FROM app_private.orders o2 WHERE app_private.order_lead(o2.customer_id, o2.created_at) = c.consultation_id)');
  if patched = def then raise exception 'lead branch anchor not found'; end if;
  execute 'create or replace view app_private.sales_case_records as ' || patched;
end $$;

-- Add lead: the Sales Admin picks the customer model (required) and may pick any customer account without an open lead.
do $$
declare def text; patched text;
begin
  def := pg_get_functiondef('app_private.sales_pipeline(text,text,jsonb,uuid)'::regprocedure);
  patched := replace(def,
    $a$insert into app_private.sales_consultations(customer_id) values((p_body->>'customer_id')::uuid) returning * into lead;$a$,
    $b$if coalesce(p_body->>'customer_model','') not in ('BusinessBuyer','ResellerShop','Individual') then raise exception 'INVALID_CLASSIFICATION' using errcode='22023'; end if;
   if exists(select 1 from app_private.sales_consultations where customer_id=(p_body->>'customer_id')::uuid and pipeline_stage not in ('CLOSED_WON','CLOSED_LOST')) then raise exception 'DUPLICATE_OPEN_LEAD' using errcode='23505'; end if;
   if exists(select 1 from app_private.orders where customer_id=(p_body->>'customer_id')::uuid and buyer_type<>p_body->>'customer_model') then raise exception 'MODEL_CONFLICT' using errcode='40001'; end if;
   insert into app_private.sales_consultations(customer_id,customer_model) values((p_body->>'customer_id')::uuid,p_body->>'customer_model') returning * into lead;$b$);
  if patched = def then raise exception 'create anchor not found'; end if;
  def := patched;
  patched := replace(def,
    $a$u.active and u.customer_capability and (exists(select 1 from app_private.design_requests r where r.customer_id=u.user_id) or exists(select 1 from app_private.orders o where o.customer_id=u.user_id)) and not exists(select 1 from app_private.sales_consultations c where c.customer_id=u.user_id and c.pipeline_stage not in ('CLOSED_WON','CLOSED_LOST')) limit 100) x$a$,
    $b$u.active and u.customer_capability and not exists(select 1 from app_private.sales_consultations c where c.customer_id=u.user_id and c.pipeline_stage not in ('CLOSED_WON','CLOSED_LOST')) order by u.full_name limit 200) x$b$);
  if patched = def then raise exception 'customers anchor not found'; end if;
  execute patched;

  def := pg_get_functiondef(to_regprocedure((select p.oid::regprocedure::text from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='app_private' and p.proname='sales_pipeline_workspace')));
  patched := replace(def,
    $a$u.active and u.customer_capability and (exists(select 1 from app_private.design_requests r where r.customer_id=u.user_id) or exists(select 1 from app_private.orders o where o.customer_id=u.user_id)) and not exists($a$,
    $b$u.active and u.customer_capability and not exists($b$);
  if patched = def then raise exception 'workspace customers anchor not found'; end if;
  execute patched;
end $$;
