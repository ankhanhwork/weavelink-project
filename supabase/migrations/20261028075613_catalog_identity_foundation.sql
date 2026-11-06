-- MFG-04 BR-001/002/006/009; schema remains private and public routes unreleased.
create role weavelink_catalog nologin noinherit;
grant usage on schema app_private to weavelink_catalog;
grant weavelink_catalog to weavelink_web;
grant weavelink_catalog to postgres;

create table app_private.products (
  product_id uuid primary key default gen_random_uuid(),
  sku text not null unique check (sku <> ''),
  status text not null check (status in ('Draft','Published','Hidden','Archived')),
  current_version integer not null check (current_version > 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table app_private.product_versions (
  product_version_id uuid primary key default gen_random_uuid(),
  product_id uuid not null references app_private.products(product_id),
  version integer not null check (version > 0),
  name text check (name is null or char_length(name) between 1 and 120),
  description text,
  category text,
  branch text check (branch is null or branch in ('Đồng phục','Đồ bảo hộ lao động')),
  sub_type text,
  base_unit_price_vnd bigint check (base_unit_price_vnd is null or base_unit_price_vnd >= 0),
  min_order_quantity integer check (min_order_quantity is null or min_order_quantity >= 1),
  max_units_per_order integer check (max_units_per_order is null or max_units_per_order between 1 and 10000),
  keywords text,
  created_at timestamptz not null default now(),
  unique(product_id,version),
  check (min_order_quantity is null or max_units_per_order is null or min_order_quantity <= max_units_per_order)
);
alter table app_private.products enable row level security;
alter table app_private.product_versions enable row level security;
revoke all on app_private.products,app_private.product_versions from public,anon,authenticated,service_role;
grant select on app_private.products,app_private.product_versions to weavelink_catalog;
create policy catalog_published_products on app_private.products for select to weavelink_catalog using(status='Published');
create policy catalog_current_versions on app_private.product_versions for select to weavelink_catalog using (
  exists(select 1 from app_private.products p where p.product_id=product_versions.product_id
    and p.status='Published' and p.current_version=product_versions.version)
);
