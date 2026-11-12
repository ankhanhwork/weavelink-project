-- R6-2 (MFG-06 BR-007, BR-014; MFG-07 US-3.3, FR-006; S35/S37).
-- A pg_cron check every 5 minutes:
--  * auto-confirms receipt 3 calendar days after verified delivery evidence when the Customer has not confirmed
--    (received_at = expiry time, balance due 7 days later; zero balance completes through the existing path);
--  * sends one Overdue notice to the Customer and Sales Admin once balance_due_at passes with a positive balance.
-- Overdue stays a payment substate of DeliveredAwaitingBalance: no late fee, cancellation or completion.
-- The Sales Admin "confirm on Customer's behalf" MVP action (BR-019) is kept.

-- System events have no human actor; only these scheduler events may omit it, and the app role still cannot insert them
-- (its insert policy requires actor_user_id = app.order_actor).
alter table app_private.order_events alter column actor_user_id drop not null;
alter table app_private.order_events add constraint order_events_system_actor
  check (actor_user_id is not null or event_type in ('ReceiptAutoConfirmed', 'ZeroBalanceCompleted', 'BalanceOverdue'));
create unique index order_events_one_balance_overdue on app_private.order_events(order_id) where event_type = 'BalanceOverdue';

-- Mirrors packages/domain/orders/events.ts recordOrderEvent for scheduler events.
create function app_private.record_system_order_event(p_order_id uuid, p_type text, p_analytics text, p_details jsonb, p_notice text)
returns void language plpgsql security definer set search_path = '' as $$
declare v_event uuid; v_outbox uuid;
begin
  insert into app_private.order_events(order_id, actor_user_id, event_type, details) values (p_order_id, null, p_type, p_details) returning event_id into v_event;
  insert into app_private.outbox_events(source_module, source_entity_type, source_entity_id, event_type, payload_json)
    values ('MFG-06', 'OrderEvent', v_event, p_analytics, jsonb_build_object('order_id', p_order_id, 'event_type', p_type, 'details', p_details))
    returning outbox_event_id into v_outbox;
  insert into app_private.notifications(recipient_user_id, source_event_id, type, title, body, target_route)
    select o.customer_id, v_outbox, 'OrderUpdated', 'Cập nhật đơn hàng', p_notice, '/orders/' || o.order_id::text from app_private.orders o where o.order_id = p_order_id
    union all
    select s.user_id, v_outbox, 'OrderUpdated', 'Đơn hàng cần theo dõi', p_notice, '/admin/orders/' || p_order_id::text
    from app_private.staff_accounts s where s.role = 'SalesAdmin' and s.status = 'Active';
end $$;
revoke all on function app_private.record_system_order_event(uuid, text, text, jsonb, text) from public, anon, authenticated, service_role;

create function app_private.run_order_timers(p_now timestamptz default now()) returns integer
language plpgsql security definer set search_path = '' as $$
declare r record; v_received timestamptz; v_zero boolean; v_sent integer := 0;
begin
  -- BR-007: the row lock and status guard make a concurrent Customer confirmation win or lose cleanly.
  for r in
    select o.order_id, o.delivery_evidence, o.delivery_evidence_verified_at, coalesce(o.balance_due_vnd, o.total_vnd) balance
    from app_private.orders o
    where o.status = 'Shipped' and o.received_at is null and o.delivery_evidence is not null
      and o.delivery_evidence_verified_at + interval '3 days' <= p_now
    for update skip locked
  loop
    v_received := r.delivery_evidence_verified_at + interval '3 days';
    v_zero := r.balance = 0;
    update app_private.orders set status = case when v_zero then 'Completed' else 'DeliveredAwaitingBalance' end,
      received_at = v_received, balance_due_at = v_received + interval '7 days', version = version + 1, updated_at = now()
      where order_id = r.order_id;
    perform app_private.record_system_order_event(r.order_id, 'ReceiptAutoConfirmed', 'receipt_auto_confirmed',
      jsonb_build_object('source', 'Scheduler', 'evidence', r.delivery_evidence, 'received_at', v_received, 'balance_due_at', v_received + interval '7 days', 'zero_balance', v_zero),
      'Đã tự động xác nhận nhận hàng sau 3 ngày kể từ khi Dony xác minh giao hàng.');
    if v_zero then
      perform app_private.record_system_order_event(r.order_id, 'ZeroBalanceCompleted', 'zero_balance_completed',
        jsonb_build_object('receipt_evidence', r.delivery_evidence, 'source', 'Scheduler'), 'Đơn hàng đã hoàn tất vì không còn số dư phải trả.');
    end if;
    v_sent := v_sent + 1;
  end loop;

  -- BR-014: one Overdue notice per order; the order stays payable and is never cancelled or completed here.
  for r in
    select o.order_id, o.balance_due_at, coalesce(o.balance_due_vnd, o.total_vnd) balance
    from app_private.orders o
    where o.status = 'DeliveredAwaitingBalance' and coalesce(o.balance_due_vnd, o.total_vnd) > 0 and o.balance_due_at <= p_now
      and not exists (select 1 from app_private.order_events e where e.order_id = o.order_id and e.event_type = 'BalanceOverdue')
    for update skip locked
  loop
    perform app_private.record_system_order_event(r.order_id, 'BalanceOverdue', 'balance_overdue',
      jsonb_build_object('balance_due_at', r.balance_due_at, 'balance_due_vnd', r.balance),
      format('Số dư %s VND đã quá hạn thanh toán (hạn %s). Không phát sinh phí trễ hạn; đơn vẫn có thể thanh toán.',
        replace(to_char(r.balance, 'FM999,999,999,990'), ',', '.'), to_char(r.balance_due_at at time zone 'Asia/Ho_Chi_Minh', 'DD/MM/YYYY HH24:MI')));
    v_sent := v_sent + 1;
  end loop;
  return v_sent;
end $$;
revoke all on function app_private.run_order_timers(timestamptz) from public, anon, authenticated, service_role;

select cron.schedule('weavelink-order-timers', '*/5 * * * *', $job$select app_private.run_order_timers()$job$);
