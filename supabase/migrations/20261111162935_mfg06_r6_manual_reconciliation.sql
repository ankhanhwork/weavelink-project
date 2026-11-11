-- R6-5 (MFG-06 FR-005 manual reconciliation Should, US-5; S41/S42): Sales Admin records the verified (simulated)
-- provider result of a Pending DEPOSIT/BALANCE attempt through the same settlement path the Customer checkout uses.
alter table app_private.payment_attempts
  add column reconciled_by_user_id uuid references app_private.users(user_id),
  add column reconciled_at timestamptz,
  add column reconciliation_note text check (reconciliation_note is null or char_length(btrim(reconciliation_note)) between 1 and 500),
  add constraint payment_attempts_reconciliation_pair check ((reconciled_by_user_id is null) = (reconciled_at is null) and (reconciled_at is null) = (reconciliation_note is null)),
  add constraint payment_attempts_reconciled_settled check (reconciled_at is null or (status <> 'Pending' and settled_at is not null));

-- Only a Pending attempt can be reconciled, by Sales Admin, who is recorded as the reconciler.
create policy payment_sales_admin_reconcile on app_private.payment_attempts for update to weavelink_orders
  using (current_setting('app.order_role', true) = 'SalesAdmin' and status = 'Pending')
  with check (current_setting('app.order_role', true) = 'SalesAdmin' and reconciled_by_user_id = nullif(current_setting('app.order_actor', true), '')::uuid);
grant update (reconciled_by_user_id, reconciled_at, reconciliation_note) on app_private.payment_attempts to weavelink_orders;
-- A Customer settling their own demo checkout can never mark it as reconciled.
alter policy payment_owner_settle on app_private.payment_attempts with check (
  customer_id = nullif(current_setting('app.order_actor', true), '')::uuid and reconciled_by_user_id is null
  and exists (select 1 from app_private.orders o where o.order_id = payment_attempts.order_id and o.customer_id = payment_attempts.customer_id));
