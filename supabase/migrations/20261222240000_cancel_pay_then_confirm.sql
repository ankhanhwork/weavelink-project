-- Owner decision 2026-12-22 (replaces the one-step cancel of 2026-12-20): when a fee is due the Customer pays it
-- (simulated), Sales Admin confirms the payment, and only then is the cancellation accepted.
-- An accepted design fee also ends free cancellation of a design request.
create or replace function app_private.cancellation_required(p_order_id uuid,p_request_id uuid)
returns boolean language sql stable security definer set search_path='' as $$
  select case when p_order_id is not null then exists(
      select 1 from app_private.orders o join app_private.designs d using(design_id) where o.order_id=p_order_id
        and o.status in ('AwaitingDigitalApproval','DigitalDesignApproved','SampleInPreparation','SampleShipped','PendingContract','AwaitingDeposit','Confirmed')
        and (d.source_design_request_id is not null or exists(select 1 from app_private.order_samples s where s.order_id=o.order_id)))
    else exists(
      select 1 from app_private.design_requests r where r.design_request_id=p_request_id and r.state not in ('Cancelled','Rejected')
        and not (r.assignee_staff_id is null and r.accepted_fee_version is null and r.state in ('Submitted','UnderReview','FeeProposed','Approved'))
        and not exists(select 1 from app_private.orders o join app_private.designs d using(design_id) where d.source_design_request_id=r.design_request_id and o.status<>'Cancelled'))
    end;
$$;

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
        and c.status in ('Paid','Approved') order by c.created_at desc limit 1));
end $$;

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
  return jsonb_build_object('status',next_status,'order_id',p_order_id,'fee_vnd',due);
end $$;

create or replace function app_private.cancellation_staff_view(p_order_id uuid,p_request_id uuid)
returns jsonb language plpgsql stable security definer set search_path='' as $$
declare actor uuid:=nullif(current_setting('app.order_actor',true),'')::uuid; role text:=current_setting('app.order_role',true); source uuid;
begin
  if actor is null or role is null or role not in ('Sales','SalesAdmin') then raise exception 'FORBIDDEN' using errcode='42501'; end if;
  source:=coalesce(p_request_id,(select d.source_design_request_id from app_private.orders o join app_private.designs d using(design_id) where o.order_id=p_order_id));
  if role='Sales' and not exists(select 1 from app_private.design_requests r join app_private.staff_accounts s on s.staff_account_id=r.assignee_staff_id where r.design_request_id=source and s.user_id=actor) then return null; end if;
  return (select jsonb_build_object('cancellation_id',c.cancellation_id,'status',c.status,'reason',c.reason,'fee_vnd',c.fee_vnd,'decided_at',c.decided_at) from app_private.design_service_cancellations c
    where c.status in ('Paid','Approved') and (c.order_id=p_order_id or c.design_request_id=p_request_id) order by c.created_at desc limit 1);
end $$;

-- Confirming a paid request reuses the existing shop function ('approve').
grant execute on function app_private.cancellation_staff(text,uuid,bigint,text) to weavelink_orders;
