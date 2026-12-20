-- Owner decision 2026-12-18: from the moment Dony starts the sample (or when any fee applies) a Customer cannot cancel on their own.
-- The Customer sends a cancellation request, Sales Admin approves or rejects it, and when fees are due the cancellation only
-- succeeds once the Customer pays them within 1 working day; otherwise the order simply continues.

-- Cost of one free sample (1 garment at the 10-49 price plus the order's surcharges). Charged only when the free sample was dispatched.
alter table app_private.order_quotes add column sample_cost_vnd bigint not null default 0 check (sample_cost_vnd >= 0);
alter table app_private.orders add column sample_cost_vnd bigint not null default 0 check (sample_cost_vnd >= 0);

create table app_private.cancellation_requests (
  request_id uuid primary key default gen_random_uuid(),
  order_id uuid not null references app_private.orders(order_id),
  requested_by_user_id uuid not null references app_private.users(user_id),
  reason text not null check (char_length(btrim(reason)) between 1 and 500),
  status text not null default 'Pending' check (status in ('Pending','Approved','Rejected','Withdrawn','Completed','Expired')),
  fee_vnd bigint check (fee_vnd >= 0),
  retained_from_deposit_vnd bigint check (retained_from_deposit_vnd >= 0),
  decided_by_user_id uuid references app_private.users(user_id),
  decided_at timestamptz,
  decision_note text check (decision_note is null or char_length(btrim(decision_note)) between 1 and 500),
  pay_due_at timestamptz,
  reminded_at timestamptz,
  created_at timestamptz not null default now(),
  resolved_at timestamptz
);
create unique index cancellation_one_open on app_private.cancellation_requests(order_id) where status in ('Pending','Approved');
alter table app_private.cancellation_requests enable row level security;
revoke all on app_private.cancellation_requests from public, anon, authenticated, service_role;
grant select, insert, update on app_private.cancellation_requests to weavelink_orders;
create policy cancellation_read on app_private.cancellation_requests for select to weavelink_orders
  using (exists (select 1 from app_private.orders o where o.order_id = cancellation_requests.order_id));
create policy cancellation_insert on app_private.cancellation_requests for insert to weavelink_orders
  with check (requested_by_user_id = nullif(current_setting('app.order_actor', true), '')::uuid
    and exists (select 1 from app_private.orders o where o.order_id = cancellation_requests.order_id));
create policy cancellation_update on app_private.cancellation_requests for update to weavelink_orders
  using (exists (select 1 from app_private.orders o where o.order_id = cancellation_requests.order_id))
  with check (exists (select 1 from app_private.orders o where o.order_id = cancellation_requests.order_id));

create function app_private.cancellation_fee_vnd(p_order_id uuid) returns bigint
language sql stable set search_path = '' as $$
  select o.design_fee_vnd + o.sample_fee_vnd
    + case when o.sample_fee_vnd = 0 and o.sample_dispatched_at is not null then o.sample_cost_vnd else 0 end
  from app_private.orders o where o.order_id = p_order_id
$$;
revoke all on function app_private.cancellation_fee_vnd(uuid) from public, anon, authenticated, service_role;
grant execute on function app_private.cancellation_fee_vnd(uuid) to weavelink_orders;

-- The order's service fee as a Pending payment. The order need not be cancelled yet (a request waits for the payment).
create or replace function app_private.create_service_fee(p_order_id uuid) returns bigint
language plpgsql security definer set search_path = '' as $$
declare actor uuid := nullif(current_setting('app.order_actor', true), '')::uuid; o record; fee bigint;
begin
  select customer_id into o from app_private.orders where order_id = p_order_id;
  if not found or actor is null or (o.customer_id <> actor and not exists (
    select 1 from app_private.staff_accounts s where s.user_id = actor and 'SalesAdmin' = any(s.roles) and s.status = 'Active')) then
    raise exception 'ORDER_NOT_AUTHORIZED' using errcode = '42501';
  end if;
  fee := app_private.cancellation_fee_vnd(p_order_id);
  if fee < 1 or exists (select 1 from app_private.payment_attempts p where p.order_id = p_order_id
      and (p.status = 'Succeeded' or (p.purpose = 'SERVICE_FEE' and p.status <> 'Failed'))) then
    return null;
  end if;
  insert into app_private.payment_attempts(order_id, customer_id, purpose, amount_vnd) values (p_order_id, o.customer_id, 'SERVICE_FEE', fee);
  return fee;
end $$;

alter table app_private.order_events drop constraint order_events_system_actor;
alter table app_private.order_events add constraint order_events_system_actor
  check (actor_user_id is not null or event_type in ('ReceiptAutoConfirmed','ZeroBalanceCompleted','BalanceOverdue','SampleResponseExpired','SampleResponseOverdue','CancellationRequestOverdue','CancellationRequestExpired'));

do $$
declare d text; s int; blk text;
begin
  d := pg_get_functiondef('app_private.run_order_timers(timestamptz)'::regprocedure);
  s := position('  for r in
    select o.order_id, o.balance_due_at' in d);
  if s = 0 then raise exception 'Unexpected run_order_timers definition'; end if;
  blk := '  -- A Pending cancellation request waits for Sales Admin: remind once after 1 day, never approve automatically.
  for r in
    select c.request_id, c.order_id from app_private.cancellation_requests c
    where c.status = ''Pending'' and c.reminded_at is null and c.created_at + interval ''1 day'' <= p_now
    for update skip locked
  loop
    update app_private.cancellation_requests set reminded_at = now() where request_id = r.request_id;
    perform app_private.record_system_order_event(r.order_id, ''CancellationRequestOverdue'', ''cancellation_request_overdue'',
      jsonb_build_object(''source'', ''Scheduler'', ''request_id'', r.request_id),
      ''Yêu cầu hủy đơn đang chờ Dony xử lý quá 1 ngày.'');
    v_sent := v_sent + 1;
  end loop;

  -- An approved request whose fees are not paid in time lapses and the order continues.
  for r in
    select c.request_id, c.order_id from app_private.cancellation_requests c
    where c.status = ''Approved'' and c.pay_due_at <= p_now
    for update skip locked
  loop
    update app_private.cancellation_requests set status = ''Expired'', resolved_at = now() where request_id = r.request_id;
    update app_private.payment_attempts set status = ''Failed'', settled_at = now()
      where order_id = r.order_id and purpose = ''SERVICE_FEE'' and status = ''Pending'';
    perform app_private.record_system_order_event(r.order_id, ''CancellationRequestExpired'', ''cancellation_request_expired'',
      jsonb_build_object(''source'', ''Scheduler'', ''request_id'', r.request_id),
      ''Yêu cầu hủy đã hết hạn vì chưa thanh toán phí đúng hạn. Đơn hàng tiếp tục.'');
    v_sent := v_sent + 1;
  end loop;

';
  execute substr(d, 1, s - 1) || blk || substr(d, s);
end $$;
