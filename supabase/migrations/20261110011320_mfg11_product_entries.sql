-- Applied with owner approval; client activation remains separately controlled.
-- No guest identifiers, names, tax IDs, IPs, user agents or auth tokens are stored.
create table app_private.analytics_product_entries (
  product_entry_id uuid primary key,
  customer_id uuid not null references app_private.users(user_id),
  product_id uuid not null references app_private.products(product_id),
  occurred_at timestamptz not null default statement_timestamp(),
  received_at timestamptz not null default statement_timestamp(),
  schema_version integer not null default 1 check (schema_version=1),
  dataset text not null default 'synthetic' check (dataset='synthetic')
);
create index analytics_product_entries_cohort on app_private.analytics_product_entries(occurred_at,product_id);
create index analytics_product_entries_owner on app_private.analytics_product_entries(customer_id);
alter table app_private.analytics_product_entries enable row level security;
alter table app_private.analytics_product_entries force row level security;
revoke all on app_private.analytics_product_entries from public,anon,authenticated;
grant select on app_private.analytics_product_entries to weavelink_design;
grant insert(product_entry_id,customer_id,product_id) on app_private.analytics_product_entries to weavelink_design;
create policy analytics_product_entries_owner_read on app_private.analytics_product_entries
  for select to weavelink_design using(customer_id=nullif(current_setting('app.design_customer',true),'')::uuid);
create policy analytics_product_entries_owner_create on app_private.analytics_product_entries
  for insert to weavelink_design with check(customer_id=nullif(current_setting('app.design_customer',true),'')::uuid
    and exists(select 1 from app_private.products p where p.product_id=analytics_product_entries.product_id and p.status='Published'));
grant select on app_private.analytics_product_entries to weavelink_orders;
create policy analytics_product_entries_admin_read on app_private.analytics_product_entries
  for select to weavelink_orders using(current_setting('app.order_role',true)='SalesAdmin'
    and nullif(current_setting('app.order_actor',true),'') is not null);
-- Raw entries have no linked intent yet. A later attribution migration must preserve
-- normalized prerequisites before activating a retention worker for these records.
