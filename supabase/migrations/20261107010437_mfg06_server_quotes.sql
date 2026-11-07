-- MFG-06 S30 -> S33: expiring, owner-scoped server quotes consumed once.
create table app_private.order_quotes (
 quote_id uuid primary key default gen_random_uuid(),customer_id uuid not null references app_private.users(user_id),
 design_id uuid not null references app_private.designs(design_id),design_version_id uuid not null references app_private.design_versions(design_version_id),
 product_version_id uuid not null references app_private.product_versions(product_version_id),request_json jsonb not null,
 merchandise_subtotal_vnd bigint not null check(merchandise_subtotal_vnd>0),shipping_vnd bigint not null check(shipping_vnd=30000),tax_vnd bigint not null check(tax_vnd=0),total_vnd bigint not null,
 expires_at timestamptz not null default now()+interval '30 minutes',consumed_at timestamptz,created_at timestamptz not null default now()
);
alter table app_private.order_quotes enable row level security;
revoke all on app_private.order_quotes from public,anon,authenticated,service_role;
grant select,insert,update(consumed_at) on app_private.order_quotes to weavelink_orders;
create policy order_quote_owner on app_private.order_quotes to weavelink_orders using(customer_id=nullif(current_setting('app.order_actor',true),'')::uuid) with check(customer_id=nullif(current_setting('app.order_actor',true),'')::uuid);
create index order_quotes_customer_created on app_private.order_quotes(customer_id,created_at desc);
