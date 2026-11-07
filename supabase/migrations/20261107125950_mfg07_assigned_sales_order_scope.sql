-- MVP MFG-07: Sales can read only orders for customers assigned to their account.
create table app_private.customer_assignments (
  assignment_id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references app_private.users(user_id),
  sales_user_id uuid not null references app_private.users(user_id),
  assigned_by_user_id uuid not null references app_private.users(user_id),
  assigned_at timestamptz not null default now(),
  ended_at timestamptz,
  active boolean not null default true,
  version bigint not null default 1 check (version > 0),
  check ((active and ended_at is null) or (not active and ended_at is not null))
);
create unique index customer_assignments_one_active_customer
  on app_private.customer_assignments(customer_id) where active;
create index customer_assignments_sales_customer_active_idx
  on app_private.customer_assignments(sales_user_id,customer_id) where active;
alter table app_private.customer_assignments enable row level security;
revoke all on app_private.customer_assignments from public,anon,authenticated,service_role;
grant usage on schema app_private to weavelink_orders;
grant select on app_private.customer_assignments to weavelink_orders;
create policy order_assignment_read on app_private.customer_assignments for select to weavelink_orders
  using (
    current_setting('app.order_role',true)='SalesAdmin'
    or (current_setting('app.order_role',true)='Sales'
      and active
      and sales_user_id=nullif(current_setting('app.order_actor',true),'')::uuid)
  );

create policy order_assigned_sales_read on app_private.orders for select to weavelink_orders
  using (
    current_setting('app.order_role',true)='Sales'
    and exists (
      select 1 from app_private.customer_assignments a
      where a.customer_id=orders.customer_id
        and a.sales_user_id=nullif(current_setting('app.order_actor',true),'')::uuid
        and a.active
    )
  );

create policy order_event_assigned_sales_read on app_private.order_events for select to weavelink_orders
  using (
    current_setting('app.order_role',true)='Sales'
    and exists(select 1 from app_private.orders o where o.order_id=order_events.order_id)
  );
create policy payment_assigned_sales_read on app_private.payment_attempts for select to weavelink_orders
  using (
    current_setting('app.order_role',true)='Sales'
    and exists(select 1 from app_private.orders o where o.order_id=payment_attempts.order_id)
  );
create policy contract_assigned_sales_read on app_private.order_contracts for select to weavelink_orders
  using (
    current_setting('app.order_role',true)='Sales'
    and exists(select 1 from app_private.orders o where o.order_id=order_contracts.order_id)
  );
create policy sample_assigned_sales_read on app_private.order_samples for select to weavelink_orders
  using (
    current_setting('app.order_role',true)='Sales'
    and exists(select 1 from app_private.orders o where o.order_id=order_samples.order_id)
  );

revoke all on app_private.users from weavelink_orders;
grant select(user_id,full_name) on app_private.users to weavelink_orders;
create policy order_user_name_read on app_private.users for select to weavelink_orders
  using (
    user_id=nullif(current_setting('app.order_actor',true),'')::uuid
    or current_setting('app.order_role',true)='SalesAdmin'
    or exists(select 1 from app_private.orders o where o.customer_id=users.user_id)
  );
