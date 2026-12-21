-- Owner decision 2026-12-19: once design or sample work has been done, a Customer cancellation is a request.
-- The shop states the amount still to be paid, the Customer pays it (simulated) and the shop approves.
-- Named design_service_cancellations: the shared database already has another member's app_private.cancellation_requests.
create table app_private.design_service_cancellations (
  cancellation_id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references app_private.users(user_id),
  order_id uuid references app_private.orders(order_id),
  design_request_id uuid references app_private.design_requests(design_request_id),
  reason text not null check(char_length(reason) between 1 and 500),
  status text not null default 'Requested' check(status in ('Requested','AwaitingPayment','Paid','Approved','Rejected','Withdrawn')),
  fee_vnd bigint check(fee_vnd between 0 and 100000000),
  shop_note text check(char_length(shop_note)<=500),
  created_at timestamptz not null default now(),
  paid_at timestamptz,
  decided_at timestamptz,
  decided_by_user_id uuid references app_private.users(user_id),
  check(num_nonnulls(order_id,design_request_id)=1)
);
create unique index cancellation_open_order on app_private.design_service_cancellations(order_id) where status in ('Requested','AwaitingPayment','Paid');
create unique index cancellation_open_request on app_private.design_service_cancellations(design_request_id) where status in ('Requested','AwaitingPayment','Paid');
alter table app_private.design_service_cancellations enable row level security;
revoke all on app_private.design_service_cancellations from public,anon,authenticated,service_role;

-- True when this Customer cannot cancel directly any more.
create function app_private.cancellation_required(p_order_id uuid,p_request_id uuid)
returns boolean language sql stable security definer set search_path='' as $$
  select case when p_order_id is not null then exists(
      select 1 from app_private.orders o join app_private.designs d using(design_id) where o.order_id=p_order_id
        and o.status in ('AwaitingDigitalApproval','DigitalDesignApproved','SampleInPreparation','SampleShipped','PendingContract','AwaitingDeposit','Confirmed')
        and (d.source_design_request_id is not null or exists(select 1 from app_private.order_samples s where s.order_id=o.order_id)))
    else exists(
      select 1 from app_private.design_requests r where r.design_request_id=p_request_id and r.state not in ('Cancelled','Rejected')
        and not (r.assignee_staff_id is null and r.state in ('Submitted','UnderReview','FeeProposed','Approved'))
        and not exists(select 1 from app_private.orders o join app_private.designs d using(design_id) where d.source_design_request_id=r.design_request_id and o.status<>'Cancelled'))
    end;
$$;
revoke all on function app_private.cancellation_required(uuid,uuid) from public,anon,authenticated,service_role;

-- Fees for the work reached so far: the design fee, plus the sample fee once a sample has been started.
-- The shop may change the figure when it answers.
create function app_private.cancellation_default_fee(p_order_id uuid,p_request_id uuid)
returns bigint language sql stable security definer set search_path='' as $$
  select coalesce(case when p_order_id is not null
    then (select o.design_fee_vnd+case when exists(select 1 from app_private.order_samples s where s.order_id=o.order_id) then o.sample_fee_vnd else 0 end from app_private.orders o where o.order_id=p_order_id)
    else (select r.accepted_fee_vnd from app_private.design_requests r where r.design_request_id=p_request_id and r.accepted_fee_version=r.proposal_version) end,0);
$$;
revoke all on function app_private.cancellation_default_fee(uuid,uuid) from public,anon,authenticated,service_role;

create function app_private.cancellation_view(p_order_id uuid,p_request_id uuid)
returns jsonb language plpgsql stable security definer set search_path='' as $$
declare actor uuid:=nullif(current_setting('app.order_actor',true),'')::uuid; owner uuid;
begin
  if p_order_id is not null then select customer_id into owner from app_private.orders where order_id=p_order_id;
  else select customer_id into owner from app_private.design_requests where design_request_id=p_request_id; end if;
  if actor is null or owner is distinct from actor then raise exception 'NOT_FOUND' using errcode='P0002'; end if;
  return jsonb_build_object('needs_approval',app_private.cancellation_required(p_order_id,p_request_id),
    'current',(select jsonb_build_object('cancellation_id',c.cancellation_id,'status',c.status,'reason',c.reason,'fee_vnd',c.fee_vnd,'shop_note',c.shop_note)
      from app_private.design_service_cancellations c where c.order_id is not distinct from p_order_id and c.design_request_id is not distinct from p_request_id
      order by c.created_at desc limit 1));
end $$;
revoke all on function app_private.cancellation_view(uuid,uuid) from public,anon,authenticated,service_role;

create function app_private.cancellation_customer(p_action text,p_order_id uuid,p_request_id uuid,p_reason text)
returns jsonb language plpgsql security definer set search_path='' as $$
declare actor uuid:=nullif(current_setting('app.order_actor',true),'')::uuid; changed uuid; event_id uuid;
begin
  perform app_private.cancellation_view(p_order_id,p_request_id); -- ownership
  if p_action='request' then
    if not app_private.cancellation_required(p_order_id,p_request_id) then raise exception 'CANCELLATION_NOT_AVAILABLE' using errcode='23514'; end if;
    insert into app_private.design_service_cancellations(customer_id,order_id,design_request_id,reason) values(actor,p_order_id,p_request_id,btrim(p_reason)) returning cancellation_id into changed;
  elsif p_action='pay' then
    update app_private.design_service_cancellations set status='Paid',paid_at=now()
      where order_id is not distinct from p_order_id and design_request_id is not distinct from p_request_id and status='AwaitingPayment' returning cancellation_id into changed;
    if not found then raise exception 'CANCELLATION_CONFLICT' using errcode='23514'; end if;
  elsif p_action='withdraw' then
    update app_private.design_service_cancellations set status='Withdrawn',decided_at=now()
      where order_id is not distinct from p_order_id and design_request_id is not distinct from p_request_id and status in ('Requested','AwaitingPayment');
    if not found then raise exception 'CANCELLATION_CONFLICT' using errcode='23514'; end if;
  else raise exception 'INVALID_ACTION' using errcode='22023'; end if;
  -- Tell every Sales Admin when there is something for the shop to do.
  if p_action in ('request','pay') then
    event_id:=gen_random_uuid();
    insert into app_private.outbox_events(outbox_event_id,source_module,source_entity_type,source_entity_id,event_type,payload_json)
      values(event_id,'MFG-05','CancellationRequest',changed,case p_action when 'request' then 'CancellationRequested' else 'CancellationFeePaid' end,jsonb_build_object('cancellation_id',changed));
    insert into app_private.notifications(recipient_user_id,source_event_id,type,title,body,target_route)
      select s.user_id,event_id,'CancellationForShop',
        case p_action when 'request' then 'New cancel request' else 'Cancellation fee paid' end,
        case p_action when 'request' then 'A customer asked to cancel. State the amount to pay or reject the request.' else 'The customer paid. Approve the cancellation.' end,
        '/admin/cancellations?'||case when p_order_id is not null then 'order='||p_order_id::text else 'request='||p_request_id::text end
      from app_private.staff_accounts s where 'SalesAdmin'=any(s.roles) and s.status='Active';
  end if;
  return app_private.cancellation_view(p_order_id,p_request_id);
end $$;
revoke all on function app_private.cancellation_customer(text,uuid,uuid,text) from public,anon,authenticated,service_role;

create function app_private.cancellation_staff_list()
returns jsonb language plpgsql stable security definer set search_path='' as $$
begin
  if current_setting('app.order_role',true) is distinct from 'SalesAdmin' then raise exception 'FORBIDDEN' using errcode='42501'; end if;
  return (select coalesce(jsonb_agg(to_jsonb(x) order by x.open desc,x.created_at desc),'[]') from (
    select c.cancellation_id,c.status,c.status in ('Requested','AwaitingPayment','Paid') as open,c.reason,c.fee_vnd,c.shop_note,c.created_at,c.order_id,c.design_request_id,
      o.order_number,o.status as order_status,coalesce(o.product_name_snapshot,pv.name) as product_name,'YC-'||upper(left(c.design_request_id::text,8)) as request_code,u.full_name as customer_name,
      app_private.cancellation_default_fee(c.order_id,c.design_request_id) as default_fee_vnd
    from app_private.design_service_cancellations c
    join app_private.users u on u.user_id=c.customer_id
    left join app_private.orders o on o.order_id=c.order_id
    left join app_private.design_requests r on r.design_request_id=c.design_request_id
    left join app_private.product_versions pv on pv.product_version_id=r.product_version_id
    order by (c.status in ('Requested','AwaitingPayment','Paid')) desc,c.created_at desc limit 100) x);
end $$;
revoke all on function app_private.cancellation_staff_list() from public,anon,authenticated,service_role;

-- 'quote' states the amount (0 approves at once), 'approve' accepts a paid request, 'reject' refuses an unpaid one.
-- A returned status 'Approved' with an order_id means the caller must now cancel that order in the same transaction.
create function app_private.cancellation_staff(p_action text,p_id uuid,p_fee bigint,p_note text)
returns jsonb language plpgsql security definer set search_path='' as $$
declare actor uuid:=nullif(current_setting('app.order_actor',true),'')::uuid; c app_private.design_service_cancellations; next_status text; source uuid; event_id uuid;
begin
  if actor is null or current_setting('app.order_role',true) is distinct from 'SalesAdmin' then raise exception 'FORBIDDEN' using errcode='42501'; end if;
  select * into c from app_private.design_service_cancellations where cancellation_id=p_id for update;
  if not found then raise exception 'NOT_FOUND' using errcode='P0002'; end if;
  if p_action='quote' and c.status='Requested' and p_fee>=0 then next_status:=case when p_fee=0 then 'Approved' else 'AwaitingPayment' end;
  elsif p_action='approve' and c.status='Paid' then next_status:='Approved';
  elsif p_action='reject' and c.status in ('Requested','AwaitingPayment') and nullif(btrim(p_note),'') is not null then next_status:='Rejected';
  else raise exception 'CANCELLATION_CONFLICT' using errcode='23514'; end if;
  update app_private.design_service_cancellations set status=next_status,fee_vnd=case when p_action='quote' then p_fee else fee_vnd end,
    shop_note=coalesce(nullif(btrim(p_note),''),shop_note),decided_at=now(),decided_by_user_id=actor where cancellation_id=p_id;
  if next_status='Approved' then
    source:=coalesce(c.design_request_id,(select d.source_design_request_id from app_private.orders o join app_private.designs d using(design_id) where o.order_id=c.order_id));
    update app_private.design_requests set state='Cancelled',version=version+1,updated_at=now() where design_request_id=source and state not in ('Cancelled','Rejected');
  end if;
  event_id:=gen_random_uuid();
  insert into app_private.outbox_events(outbox_event_id,source_module,source_entity_type,source_entity_id,event_type,payload_json)
    values(event_id,'MFG-05','CancellationRequest',c.cancellation_id,'Cancellation'||next_status,jsonb_build_object('cancellation_id',c.cancellation_id));
  insert into app_private.notifications(recipient_user_id,source_event_id,type,title,body,target_route)
    values(c.customer_id,event_id,'Cancellation'||next_status,'Your cancel request was updated','Open it to see the answer from the shop.',
      case when c.order_id is not null then '/orders/'||c.order_id::text else '/design-requests/'||c.design_request_id::text end);
  return jsonb_build_object('status',next_status,'order_id',c.order_id,'design_request_id',c.design_request_id,'reason',c.reason);
end $$;
revoke all on function app_private.cancellation_staff(text,uuid,bigint,text) from public,anon,authenticated,service_role;
grant execute on function app_private.cancellation_view(uuid,uuid),app_private.cancellation_customer(text,uuid,uuid,text),app_private.cancellation_staff_list(),app_private.cancellation_staff(text,uuid,bigint,text) to weavelink_orders;

-- While a cancel request is open nothing moves forward, whichever screen or role tries.
create function app_private.hold_while_cancellation_open() returns trigger language plpgsql security definer set search_path='' as $$
declare source uuid;
begin
  if tg_table_name='orders' and tg_op='INSERT' then
    select source_design_request_id into source from app_private.designs where design_id=new.design_id;
    if source is not null and (exists(select 1 from app_private.design_requests r where r.design_request_id=source and r.state='Cancelled')
      or exists(select 1 from app_private.design_service_cancellations c where c.design_request_id=source and c.status in ('Requested','AwaitingPayment','Paid'))) then
      raise exception 'CANCELLATION_PENDING' using errcode='23514';
    end if;
  elsif tg_table_name='orders' then
    if new.status is distinct from old.status then
      if new.status='Cancelled' then
        update app_private.design_service_cancellations set status='Approved',decided_at=now() where order_id=new.order_id and status in ('Requested','AwaitingPayment','Paid');
      elsif exists(select 1 from app_private.design_service_cancellations c where c.order_id=new.order_id and c.status in ('Requested','AwaitingPayment','Paid')) then
        raise exception 'CANCELLATION_PENDING' using errcode='23514';
      end if;
    end if;
  elsif new.state is distinct from old.state and new.state<>'Cancelled'
    and exists(select 1 from app_private.design_service_cancellations c where c.design_request_id=new.design_request_id and c.status in ('Requested','AwaitingPayment','Paid')) then
    raise exception 'CANCELLATION_PENDING' using errcode='23514';
  end if;
  return new;
end $$;
revoke all on function app_private.hold_while_cancellation_open() from public,anon,authenticated,service_role;
create trigger order_cancellation_hold before insert or update on app_private.orders for each row execute function app_private.hold_while_cancellation_open();
create trigger request_cancellation_hold before update on app_private.design_requests for each row execute function app_private.hold_while_cancellation_open();
