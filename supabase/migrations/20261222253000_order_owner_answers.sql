-- Owner answers 2026-12-22 to spec-sync C-29, C-30, C-31 and C-36. C-32 keeps pay-then-confirm as it is.

-- C-31: a free sample that was sent is charged on cancellation (BR-013), also after Dony makes a new sample.
create or replace function app_private.cancellation_fee_vnd(p_order_id uuid) returns bigint
language sql stable set search_path = '' as $$
  select o.design_fee_vnd + o.sample_fee_vnd
    + case when o.sample_fee_vnd = 0 and (o.sample_dispatched_at is not null
        or exists (select 1 from app_private.order_samples s where s.order_id = o.order_id and s.dispatched_at is not null)) then o.sample_cost_vnd else 0 end
  from app_private.orders o where o.order_id = p_order_id
$$;
create or replace function app_private.cancellation_default_fee(p_order_id uuid,p_request_id uuid)
returns bigint language sql stable security definer set search_path='' as $$
  select coalesce(case when p_order_id is not null
    -- A paid sample costs nothing until Dony starts it; a free one until Dony sends it.
    then (select app_private.cancellation_fee_vnd(o.order_id)-case when exists(select 1 from app_private.order_samples s where s.order_id=o.order_id) then 0 else o.sample_fee_vnd end from app_private.orders o where o.order_id=p_order_id)
    else (select r.accepted_fee_vnd from app_private.design_requests r where r.design_request_id=p_request_id and r.accepted_fee_version=r.proposal_version) end,0);
$$;

-- C-36: one in-app notice for the active Sales owner of the lead, unless they already got it as Sales Admin.
create function app_private.notify_request_lead_owner(p_request_id uuid,p_event_id uuid,p_type text,p_title text,p_body text)
returns void language sql security definer set search_path='' as $$
  insert into app_private.notifications(recipient_user_id,source_event_id,type,title,body,target_route)
    select s.user_id,p_event_id,p_type,p_title,p_body,'/consultant/pipeline?lead='||c.consultation_id::text
    from app_private.design_requests r join app_private.sales_consultations c on c.consultation_id=r.consultation_id
      join app_private.staff_accounts s on s.staff_account_id=c.owner_staff_id
    where r.design_request_id=p_request_id and r.customer_id=coalesce(nullif(current_setting('app.order_actor',true),''),nullif(current_setting('app.design_customer',true),''))::uuid and s.status='Active'
      and not exists(select 1 from app_private.notifications n where n.source_event_id=p_event_id and n.recipient_user_id=s.user_id);
$$;
revoke all on function app_private.notify_request_lead_owner(uuid,uuid,text,text,text) from public,anon,authenticated,service_role;
grant execute on function app_private.notify_request_lead_owner(uuid,uuid,text,text,text) to weavelink_design;

create or replace function app_private.cancellation_confirm(p_order_id uuid,p_request_id uuid,p_reason text,p_due bigint)
returns jsonb language plpgsql security definer set search_path='' as $$
declare actor uuid:=nullif(current_setting('app.order_actor',true),'')::uuid; due bigint; changed uuid; source uuid; event_id uuid; next_status text;
begin
  perform app_private.cancellation_view(p_order_id,p_request_id); -- ownership
  if p_order_id is not null then perform 1 from app_private.orders where order_id=p_order_id for update;
  else perform 1 from app_private.design_requests where design_request_id=p_request_id for update; end if;
  if not app_private.cancellation_required(p_order_id,p_request_id) then raise exception 'CANCELLATION_NOT_AVAILABLE' using errcode='23514'; end if;
  due:=app_private.cancellation_default_fee(p_order_id,p_request_id);
  if due is distinct from p_due then raise exception 'CANCELLATION_CONFLICT' using errcode='23514'; end if;
  next_status:=case when due>0 then 'Paid' else 'Approved' end;
  insert into app_private.design_service_cancellations(customer_id,order_id,design_request_id,reason,status,fee_vnd,paid_at,decided_at)
    values(actor,p_order_id,p_request_id,btrim(p_reason),next_status,due,case when due>0 then now() end,case when due=0 then now() end) returning cancellation_id into changed;
  -- C-30: an order's paid fee is a normal SERVICE_FEE payment, so S41, S42 and the totals include it once.
  if next_status='Paid' and p_order_id is not null then
    insert into app_private.payment_attempts(order_id,customer_id,purpose,amount_vnd,status,settled_at) values(p_order_id,actor,'SERVICE_FEE',due,'Succeeded',now());
  end if;
  if next_status='Approved' then
    source:=coalesce(p_request_id,(select d.source_design_request_id from app_private.orders o join app_private.designs d using(design_id) where o.order_id=p_order_id));
    update app_private.design_requests set state='Cancelled',version=version+1,updated_at=now() where design_request_id=source and state not in ('Cancelled','Rejected');
  end if;
  event_id:=gen_random_uuid();
  insert into app_private.outbox_events(outbox_event_id,source_module,source_entity_type,source_entity_id,event_type,payload_json)
    values(event_id,'MFG-05','CancellationRequest',changed,case next_status when 'Paid' then 'CancellationFeePaid' else 'CancellationConfirmed' end,jsonb_build_object('cancellation_id',changed));
  insert into app_private.notifications(recipient_user_id,source_event_id,type,title,body,target_route)
    select s.user_id,event_id,'CancellationForShop',
      case next_status when 'Paid' then 'Cancellation fee paid' else 'Customer cancelled' end,
      case next_status when 'Paid' then 'Check the payment, then confirm the cancellation.' else 'The customer cancelled. No fee was due.' end,
      case when p_order_id is not null then '/admin/orders/'||p_order_id::text else '/admin/design-requests?request_id='||p_request_id::text end
    from app_private.staff_accounts s where 'SalesAdmin'=any(s.roles) and s.status='Active';
  -- C-36: the Sales owner of the request's lead is told as well.
  if p_request_id is not null then
    perform app_private.notify_request_lead_owner(p_request_id,event_id,'CancellationForShop',
      case next_status when 'Paid' then 'Cancellation fee paid' else 'Customer cancelled' end,
      case next_status when 'Paid' then 'The customer paid the fee and asked to cancel. Sales Admin confirms the payment.' else 'The customer cancelled. No fee was due.' end);
  end if;
  return jsonb_build_object('status',next_status,'order_id',p_order_id,'fee_vnd',due);
end $$;

-- C-29: garments of paid orders that staff added to the run. Customers may not read those orders, only this total.
create function app_private.batch_extra_quantity(p_batch_id uuid) returns bigint
language sql stable security definer set search_path='' as $$
  select coalesce(sum((select sum(q.value::bigint) from jsonb_each_text(o.size_quantities) q)),0)::bigint
  from app_private.batch_ship_together s join app_private.orders o on o.order_id=s.order_id
  where s.batch_id=p_batch_id and s.removed_at is null and o.status<>'Cancelled'
$$;
revoke all on function app_private.batch_extra_quantity(uuid) from public,anon,authenticated,service_role;
grant execute on function app_private.batch_extra_quantity(uuid) to weavelink_orders;

-- C-30: fees already paid for order cancellations become SERVICE_FEE payments too, once each.
insert into app_private.payment_attempts(order_id,customer_id,purpose,amount_vnd,status,created_at,settled_at)
select c.order_id,c.customer_id,'SERVICE_FEE',c.fee_vnd,'Succeeded',c.paid_at,c.paid_at
from app_private.design_service_cancellations c
where c.order_id is not null and c.status in ('Paid','Approved') and c.fee_vnd>0 and c.paid_at is not null
  and not exists(select 1 from app_private.payment_attempts p where p.order_id=c.order_id and p.purpose='SERVICE_FEE' and p.status='Succeeded');
