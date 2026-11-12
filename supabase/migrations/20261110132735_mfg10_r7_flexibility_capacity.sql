-- R7-1 (MFG-10 BR-004/BR-005; S19 "Deferred production-flexibility fields"; data/04-data-model.md production_capacity_profiles).
-- Product-version flexibility settings are versioned with the other S19 rules; capacity profiles are shared per garment type/material.
alter table app_private.product_versions
  add column merge_enabled boolean not null default false,
  add column small_order_max_quantity integer,
  add column production_type_key text check(production_type_key is null or production_type_key ~ '^[A-Z][A-Z0-9_]{1,39}$'),
  add constraint product_versions_small_order_range check(small_order_max_quantity is null or small_order_max_quantity between min_order_quantity and max_units_per_order),
  add constraint product_versions_flexible_setup check(not merge_enabled or (production_type_key is not null and small_order_max_quantity is not null));

create table app_private.production_capacity_profiles (
  capacity_profile_id uuid primary key default gen_random_uuid(),
  production_type_key text not null check(production_type_key ~ '^[A-Z][A-Z0-9_]{1,39}$'),
  material_profile_id uuid not null references app_private.material_profiles(material_profile_id),
  daily_output_capacity integer not null check(daily_output_capacity between 1 and 100000),
  active boolean not null default true,
  version integer not null default 1 check(version>0),
  updated_by_staff_id uuid not null references app_private.staff_accounts(staff_account_id),
  updated_at timestamptz not null default now()
);
-- One shared ledger per garment type/material: products with the same identity must reuse the active profile.
create unique index production_capacity_profiles_one_active on app_private.production_capacity_profiles(production_type_key,material_profile_id) where active;

alter table app_private.production_capacity_profiles enable row level security;
revoke all on app_private.production_capacity_profiles from public,anon,authenticated,service_role;
grant select,insert on app_private.production_capacity_profiles to weavelink_catalog_writer;
grant update(daily_output_capacity,version,updated_by_staff_id,updated_at) on app_private.production_capacity_profiles to weavelink_catalog_writer;
create policy writer_capacity_profiles on app_private.production_capacity_profiles to weavelink_catalog_writer using(true) with check(true);
-- The writer resolves the acting Sales Admin's staff_account_id for the audit column; only the id mapping is readable.
grant select(staff_account_id,user_id,role,status) on app_private.staff_accounts to weavelink_catalog_writer;
create policy writer_staff_identity on app_private.staff_accounts for select to weavelink_catalog_writer using(role='SalesAdmin' and status='Active');
