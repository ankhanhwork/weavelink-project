-- The scheduler has no human actor, so it cannot call release_production_assignment (ORDER_NOT_AUTHORIZED).
create or replace function app_private.run_order_timers(p_now timestamptz default now()) returns integer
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

  -- MFG-06 owner decision 2026-12-17: the Customer answers a delivered sample within 1 working day, otherwise the order closes.
  -- Pre-contract orders hold no captured payment, so no refund is requested. The row lock and status guard let a concurrent answer win cleanly.
  for r in
    select o.order_id, o.sample_response_due_at from app_private.orders o
    where o.status = 'SampleShipped' and o.sample_response_due_at is not null and o.sample_response_due_at <= p_now
    for update skip locked
  loop
    update app_private.orders set status = 'Cancelled', cancelled_at = now(), cancelled_from_status = 'SampleShipped',
      cancellation_reason = 'Sample not answered within 1 working day after delivery', version = version + 1, updated_at = now()
      where order_id = r.order_id;
    -- Legacy v4.2 run memberships are not touched here: release_production_assignment needs a human actor, and batch orders use batch_registrations.
    update app_private.batch_registrations set state = 'Left', updated_at = now() where order_id = r.order_id and state in ('Reserved', 'Ready', 'Signed');
    perform app_private.record_system_order_event(r.order_id, 'SampleResponseExpired', 'sample_response_expired',
      jsonb_build_object('source', 'Scheduler', 'response_due_at', r.sample_response_due_at),
      'Đơn hàng đã đóng vì không phản hồi mẫu trong 1 ngày làm việc kể từ khi nhận mẫu.');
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
