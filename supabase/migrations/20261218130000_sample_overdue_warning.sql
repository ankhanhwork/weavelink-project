-- Owner decision 2026-12-18: a Customer who does not answer a delivered sample within 1 working day is NOT closed by the system.
-- The scheduler only warns the Customer and Sales Admin once; Sales Admin decides and may cancel the order (charging the service fee).
alter table app_private.order_events drop constraint order_events_system_actor;
alter table app_private.order_events add constraint order_events_system_actor
  check (actor_user_id is not null or event_type in ('ReceiptAutoConfirmed', 'ZeroBalanceCompleted', 'BalanceOverdue', 'SampleResponseExpired', 'SampleResponseOverdue'));
create unique index order_events_one_sample_overdue on app_private.order_events(order_id) where event_type = 'SampleResponseOverdue';

do $$
declare d text; s int; e int; blk text;
begin
  d := pg_get_functiondef('app_private.run_order_timers(timestamptz)'::regprocedure);
  s := position('  for r in
    select o.order_id, o.sample_response_due_at' in d);
  if s = 0 then raise exception 'Unexpected run_order_timers definition'; end if;
  e := position('  end loop;' in substr(d, s)) + s - 1 + length('  end loop;');
  blk := '  for r in
    select o.order_id, o.sample_response_due_at from app_private.orders o
    where o.status = ''SampleShipped'' and o.sample_response_due_at is not null and o.sample_response_due_at <= p_now
      and not exists (select 1 from app_private.order_events e where e.order_id = o.order_id and e.event_type = ''SampleResponseOverdue'')
    for update skip locked
  loop
    perform app_private.record_system_order_event(r.order_id, ''SampleResponseOverdue'', ''sample_response_overdue'',
      jsonb_build_object(''source'', ''Scheduler'', ''response_due_at'', r.sample_response_due_at),
      ''Khách chưa phản hồi mẫu trong 1 ngày làm việc. Sales Admin cần liên hệ khách hoặc hủy đơn.'');
    v_sent := v_sent + 1;
  end loop;';
  execute substr(d, 1, s - 1) || blk || substr(d, e + 1);
end $$;

-- Creates the service-fee payment for a cancelled, unpaid order. The Customer (own order) or Sales Admin may call it; the fee is
-- always owed by the order's Customer, which the app role could not insert itself when Sales Admin cancels.
create function app_private.create_service_fee(p_order_id uuid) returns bigint
language plpgsql security definer set search_path = '' as $$
declare actor uuid := nullif(current_setting('app.order_actor', true), '')::uuid; o record; fee bigint;
begin
  select customer_id, status, design_fee_vnd, sample_fee_vnd into o from app_private.orders where order_id = p_order_id;
  if not found or actor is null or (o.customer_id <> actor and not exists (
    select 1 from app_private.staff_accounts s where s.user_id = actor and 'SalesAdmin' = any(s.roles) and s.status = 'Active')) then
    raise exception 'ORDER_NOT_AUTHORIZED' using errcode = '42501';
  end if;
  fee := o.design_fee_vnd + o.sample_fee_vnd;
  if o.status <> 'Cancelled' or fee < 1
    or exists (select 1 from app_private.payment_attempts p where p.order_id = p_order_id and (p.status = 'Succeeded' or p.purpose = 'SERVICE_FEE')) then
    return null;
  end if;
  insert into app_private.payment_attempts(order_id, customer_id, purpose, amount_vnd) values (p_order_id, o.customer_id, 'SERVICE_FEE', fee);
  return fee;
end $$;
revoke all on function app_private.create_service_fee(uuid) from public, anon, authenticated, service_role;
grant execute on function app_private.create_service_fee(uuid) to weavelink_orders;
