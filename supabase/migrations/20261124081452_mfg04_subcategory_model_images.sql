-- S15 (owner request 2026-11-24): the product page shows a few photos of models wearing the garment style.
-- Photos belong to the style (sub-category), so every product of that style shares them.
create table app_private.subcategory_model_images(
  subcategory_code text not null references app_private.catalog_categories(code),
  asset_id uuid not null references app_private.assets(asset_id),
  label text not null check (label in ('male','female')),
  sort_order integer not null default 0,
  primary key (subcategory_code, asset_id)
);
alter table app_private.subcategory_model_images enable row level security;
revoke all on app_private.subcategory_model_images from public,anon,authenticated,service_role;
grant select on app_private.subcategory_model_images to weavelink_catalog,weavelink_catalog_writer;
grant insert,delete on app_private.subcategory_model_images to weavelink_catalog_writer;
create policy catalog_read_model_images on app_private.subcategory_model_images for select to weavelink_catalog using(true);
create policy writer_model_images on app_private.subcategory_model_images for all to weavelink_catalog_writer using(true) with check(true);
-- Model photos are safe Dony assets served like product images.
create policy catalog_model_assets on app_private.assets for select to weavelink_catalog using (
  ownership='Dony' and scan_status='Safe' and mime_type in ('PNG','JPEG','WebP') and size_bytes<=10485760
  and exists(select 1 from app_private.subcategory_model_images m where m.asset_id=assets.asset_id));
