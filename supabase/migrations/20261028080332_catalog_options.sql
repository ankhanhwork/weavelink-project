-- MFG-04 catalog options and asset references; private read-only catalog role.
create table app_private.assets (
  asset_id uuid primary key default gen_random_uuid(),
  owner_user_id uuid references app_private.users(user_id),
  ownership text not null check(ownership in ('User','Dony')),
  mime_type text not null check(mime_type in ('PNG','JPEG','WebP','PDF')),
  scan_status text not null,
  storage_key text not null,
  size_bytes bigint not null check(size_bytes>0),
  created_at timestamptz not null default now(),
  check(ownership<>'User' or owner_user_id is not null)
);
create table app_private.material_profiles (
  material_profile_id uuid primary key default gen_random_uuid(), material_label text not null unique,
  durability text, breathability text, wash_durability text, wrinkle_resistance text,
  abrasion_resistance text, stain_resistance text,
  suited_occupations_json jsonb, suited_seasons_json jsonb, pros_json jsonb, cons_json jsonb
);
create table app_private.print_methods (
  print_method_id uuid primary key default gen_random_uuid(), name text not null unique,
  multicolor_support boolean not null, fine_detail_support boolean not null, notes text
);
create table app_private.product_sizes (
  product_size_id uuid primary key default gen_random_uuid(),
  product_version_id uuid not null references app_private.product_versions(product_version_id),
  size_label text not null, display_order integer not null check(display_order>=0),
  unique(product_version_id,size_label)
);
create table app_private.product_colors (
  product_color_id uuid primary key default gen_random_uuid(),
  product_version_id uuid not null references app_private.product_versions(product_version_id),
  color_label text not null, display_order integer not null check(display_order>=0),
  unique(product_version_id,color_label)
);
create table app_private.product_materials (
  product_material_id uuid primary key default gen_random_uuid(),
  product_version_id uuid not null references app_private.product_versions(product_version_id),
  material_profile_id uuid not null references app_private.material_profiles(material_profile_id),
  material_label_snapshot text not null, option_surcharge_vnd bigint not null check(option_surcharge_vnd>=0),
  unique(product_version_id,material_profile_id)
);
create index product_materials_profile_idx on app_private.product_materials(material_profile_id);
create table app_private.volume_pricing_tiers (
  tier_id uuid primary key default gen_random_uuid(),
  product_version_id uuid not null references app_private.product_versions(product_version_id),
  quantity_from integer not null check(quantity_from>0), quantity_to integer,
  unit_price_vnd bigint not null check(unit_price_vnd>=0),
  check(quantity_to is null or quantity_to>=quantity_from), unique(product_version_id,quantity_from)
);
create table app_private.product_options (
  product_option_id uuid primary key default gen_random_uuid(),
  product_version_id uuid not null references app_private.product_versions(product_version_id),
  option_type text not null check(option_type in ('Material','PrintMethod','PrintSide')),
  option_value text not null, print_method_id uuid references app_private.print_methods(print_method_id),
  option_surcharge_vnd bigint not null check(option_surcharge_vnd>=0),
  unique(product_version_id,option_type,option_value)
);
create index product_options_method_idx on app_private.product_options(print_method_id);
create table app_private.print_areas (
  print_area_id uuid primary key default gen_random_uuid(),
  product_version_id uuid not null references app_private.product_versions(product_version_id),
  size_label text not null, side text not null check(side in ('Front','Back')),
  width_mm numeric not null check(width_mm>0), height_mm numeric not null check(height_mm>0),
  origin_x_mm numeric not null, origin_y_mm numeric not null, unique(product_version_id,size_label,side)
);
create table app_private.product_images (
  product_image_id uuid primary key default gen_random_uuid(),
  product_version_id uuid not null references app_private.product_versions(product_version_id),
  asset_id uuid not null references app_private.assets(asset_id), display_order integer not null check(display_order>=0),
  unique(product_version_id,display_order)
);
create index product_images_asset_idx on app_private.product_images(asset_id);

-- Direct client API roles cannot access this private schema.
do $policy$
declare table_name text;
begin
  foreach table_name in array array['assets','material_profiles','print_methods','product_sizes','product_colors',
    'product_materials','volume_pricing_tiers','product_options','print_areas','product_images'] loop
    execute format('alter table app_private.%I enable row level security',table_name);
    execute format('revoke all on app_private.%I from public,anon,authenticated,service_role',table_name);
    execute format('grant select on app_private.%I to weavelink_catalog',table_name);
  end loop;
  foreach table_name in array array['product_sizes','product_colors','product_materials',
    'volume_pricing_tiers','product_options','print_areas','product_images'] loop
    execute format('create policy catalog_current on app_private.%I for select to weavelink_catalog using (exists (select 1 from app_private.product_versions v where v.product_version_id=%I.product_version_id))',table_name,table_name);
  end loop;
end;
$policy$;
create policy catalog_material_profiles on app_private.material_profiles for select to weavelink_catalog using (
  exists(select 1 from app_private.product_materials m where m.material_profile_id=material_profiles.material_profile_id));
create policy catalog_print_methods on app_private.print_methods for select to weavelink_catalog using (
  exists(select 1 from app_private.product_options o where o.print_method_id=print_methods.print_method_id));
create policy catalog_safe_assets on app_private.assets for select to weavelink_catalog using (
  ownership='Dony' and scan_status='Safe' and mime_type in ('PNG','JPEG','WebP') and size_bytes<=10485760
  and exists(select 1 from app_private.product_images i where i.asset_id=assets.asset_id));
