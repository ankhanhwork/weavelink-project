-- Owner decision 2026-12-20: the Customer confirms the fee and cancels in one step. The shop no longer states an
-- amount or approves; it is only told. The final design no longer records a print side for design-service work.

-- Requests still open under the previous flow have nobody left to answer them.
update app_private.design_service_cancellations set status='Withdrawn',decided_at=now() where status in ('Requested','AwaitingPayment','Paid');

create or replace function app_private.cancellation_view(p_order_id uuid,p_request_id uuid)
returns jsonb language plpgsql stable security definer set search_path='' as $$
declare actor uuid:=nullif(current_setting('app.order_actor',true),'')::uuid; owner uuid;
begin
  if p_order_id is not null then select customer_id into owner from app_private.orders where order_id=p_order_id;
  else select customer_id into owner from app_private.design_requests where design_request_id=p_request_id; end if;
  if actor is null or owner is distinct from actor then raise exception 'NOT_FOUND' using errcode='P0002'; end if;
  return jsonb_build_object('needs_approval',app_private.cancellation_required(p_order_id,p_request_id),
    'due_vnd',app_private.cancellation_default_fee(p_order_id,p_request_id),
    'current',(select jsonb_build_object('status',c.status,'reason',c.reason,'fee_vnd',c.fee_vnd)
      from app_private.design_service_cancellations c where c.order_id is not distinct from p_order_id and c.design_request_id is not distinct from p_request_id
        and c.status='Approved' order by c.created_at desc limit 1));
end $$;

-- p_due is the amount shown in the confirmation popup: if the fee changed meanwhile, nothing happens.
create function app_private.cancellation_confirm(p_order_id uuid,p_request_id uuid,p_reason text,p_due bigint)
returns jsonb language plpgsql security definer set search_path='' as $$
declare actor uuid:=nullif(current_setting('app.order_actor',true),'')::uuid; due bigint; changed uuid; source uuid; event_id uuid;
begin
  perform app_private.cancellation_view(p_order_id,p_request_id); -- ownership
  if p_order_id is not null then perform 1 from app_private.orders where order_id=p_order_id for update;
  else perform 1 from app_private.design_requests where design_request_id=p_request_id for update; end if;
  if not app_private.cancellation_required(p_order_id,p_request_id) then raise exception 'CANCELLATION_NOT_AVAILABLE' using errcode='23514'; end if;
  due:=app_private.cancellation_default_fee(p_order_id,p_request_id);
  if due is distinct from p_due then raise exception 'CANCELLATION_CONFLICT' using errcode='23514'; end if;
  insert into app_private.design_service_cancellations(customer_id,order_id,design_request_id,reason,status,fee_vnd,paid_at,decided_at)
    values(actor,p_order_id,p_request_id,btrim(p_reason),'Approved',due,case when due>0 then now() end,now()) returning cancellation_id into changed;
  source:=coalesce(p_request_id,(select d.source_design_request_id from app_private.orders o join app_private.designs d using(design_id) where o.order_id=p_order_id));
  update app_private.design_requests set state='Cancelled',version=version+1,updated_at=now() where design_request_id=source and state not in ('Cancelled','Rejected');
  event_id:=gen_random_uuid();
  insert into app_private.outbox_events(outbox_event_id,source_module,source_entity_type,source_entity_id,event_type,payload_json)
    values(event_id,'MFG-05','CancellationRequest',changed,'CancellationConfirmed',jsonb_build_object('cancellation_id',changed));
  insert into app_private.notifications(recipient_user_id,source_event_id,type,title,body,target_route)
    select s.user_id,event_id,'CancellationForShop','Customer cancelled',
      case when due>0 then 'The customer cancelled and paid the fee (simulated).' else 'The customer cancelled. No fee was due.' end,
      case when p_order_id is not null then '/admin/orders/'||p_order_id::text else '/admin/design-requests?request_id='||p_request_id::text end
    from app_private.staff_accounts s where 'SalesAdmin'=any(s.roles) and s.status='Active';
  return jsonb_build_object('status','Approved','order_id',p_order_id,'fee_vnd',due);
end $$;
revoke all on function app_private.cancellation_confirm(uuid,uuid,text,bigint) from public,anon,authenticated,service_role;

-- What Staff see on the order or request itself. Sales only for requests assigned to them.
create function app_private.cancellation_staff_view(p_order_id uuid,p_request_id uuid)
returns jsonb language plpgsql stable security definer set search_path='' as $$
declare actor uuid:=nullif(current_setting('app.order_actor',true),'')::uuid; role text:=current_setting('app.order_role',true); source uuid;
begin
  if actor is null or role is null or role not in ('Sales','SalesAdmin') then raise exception 'FORBIDDEN' using errcode='42501'; end if;
  source:=coalesce(p_request_id,(select d.source_design_request_id from app_private.orders o join app_private.designs d using(design_id) where o.order_id=p_order_id));
  if role='Sales' and not exists(select 1 from app_private.design_requests r join app_private.staff_accounts s on s.staff_account_id=r.assignee_staff_id where r.design_request_id=source and s.user_id=actor) then return null; end if;
  return (select jsonb_build_object('reason',c.reason,'fee_vnd',c.fee_vnd,'decided_at',c.decided_at) from app_private.design_service_cancellations c
    where c.status='Approved' and (c.order_id=p_order_id or c.design_request_id=p_request_id) order by c.created_at desc limit 1);
end $$;
revoke all on function app_private.cancellation_staff_view(uuid,uuid) from public,anon,authenticated,service_role;
grant execute on function app_private.cancellation_confirm(uuid,uuid,text,bigint),app_private.cancellation_staff_view(uuid,uuid) to weavelink_orders;

-- The quote-and-approve steps are retired.
revoke execute on function app_private.cancellation_customer(text,uuid,uuid,text),app_private.cancellation_staff_list(),app_private.cancellation_staff(text,uuid,bigint,text) from weavelink_orders;

-- A design-service version has no agreed print side: the Customer chooses it on the order form.
create or replace function app_private.design_version_spec(p_design_version_id uuid)
returns jsonb language sql stable security definer set search_path='' as $$
  select jsonb_build_object('material',v.configuration_json->>'material','color',v.configuration_json->>'color',
    'print_method',(select m.name from app_private.print_methods m where m.print_method_id::text=v.configuration_json->>'print_method'),
    'sides',case when d.source_design_request_id is not null then '[]'::jsonb
      else coalesce((select jsonb_agg(distinct p.side) from app_private.design_placements p where p.design_version_id=v.design_version_id),'[]') end)
  from app_private.design_versions v join app_private.designs d using(design_id)
  where v.design_version_id=p_design_version_id
    and (current_setting('app.order_role',true) in ('Sales','SalesAdmin')
      or d.customer_id::text in (current_setting('app.order_actor',true),current_setting('app.design_customer',true)));
$$;

create or replace function app_private.order_design_spec(p_design_version_id uuid,p_choices jsonb)
returns jsonb language sql stable security definer set search_path='' as $$
  with base as (select app_private.design_version_spec(p_design_version_id) as s),
  chosen as (select s,s||jsonb_strip_nulls(jsonb_build_object('material',p_choices->>'material','color',p_choices->>'color',
      'print_method',(select m.name from app_private.print_methods m where m.print_method_id::text=p_choices->>'print_method'),
      'sides',p_choices->'print_sides')) as f from base)
  select jsonb_build_object('spec',f,'changed',
    coalesce((select jsonb_agg(k) from unnest(array['material','color','print_method','sides']) as k
      where f->k is distinct from s->k and not (k='sides' and s->'sides'='[]'::jsonb)),'[]')
    ||coalesce(p_choices->'replaced_files','[]')) from chosen;
$$;
