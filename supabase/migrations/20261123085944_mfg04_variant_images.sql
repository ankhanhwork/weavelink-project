-- S15 owner decision 2026-11-23: the product page shows the image of the selected material and colour.
-- Product-level (not versioned) so images survive rule edits; a missing pair falls back to the product image.
create table app_private.product_variant_images (
  product_id uuid not null references app_private.products(product_id),
  material_profile_id uuid not null references app_private.material_profiles(material_profile_id),
  color_name text not null check(char_length(color_name) between 1 and 40),
  asset_id uuid not null references app_private.assets(asset_id),
  generated boolean not null default false,
  primary key(product_id,material_profile_id,color_name)
);
alter table app_private.product_variant_images enable row level security;
revoke all on app_private.product_variant_images from public,anon,authenticated,service_role;
grant select on app_private.product_variant_images to weavelink_catalog,weavelink_catalog_writer,weavelink_design;
grant insert,delete on app_private.product_variant_images to weavelink_catalog_writer;
create policy catalog_read_variant_images on app_private.product_variant_images for select to weavelink_catalog using(true);
create policy writer_variant_images on app_private.product_variant_images for all to weavelink_catalog_writer using(true) with check(true);
create policy design_read_variant_images on app_private.product_variant_images for select to weavelink_design using(true);
-- Variant images are safe Dony assets: let the catalogue serve them like product images.
create policy catalog_variant_assets on app_private.assets for select to weavelink_catalog using (
  ownership='Dony' and scan_status='Safe' and mime_type in ('PNG','JPEG','WebP') and size_bytes<=10485760
  and exists(select 1 from app_private.product_variant_images v where v.asset_id=assets.asset_id));
