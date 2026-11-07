create policy payment_owner_settle
on app_private.payment_attempts
for update to weavelink_orders
using (
  customer_id = nullif(current_setting('app.order_actor', true), '')::uuid
  and exists (
    select 1 from app_private.orders o
    where o.order_id = payment_attempts.order_id
      and o.customer_id = payment_attempts.customer_id
  )
)
with check (
  customer_id = nullif(current_setting('app.order_actor', true), '')::uuid
  and exists (
    select 1 from app_private.orders o
    where o.order_id = payment_attempts.order_id
      and o.customer_id = payment_attempts.customer_id
  )
);
