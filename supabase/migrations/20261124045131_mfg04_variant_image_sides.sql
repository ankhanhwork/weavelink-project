-- S15 (owner decision 2026-11-23): the product page shows front and back photos of the selected material and colour.
alter table app_private.product_variant_images
  add column side text not null default 'Front' check (side in ('Front','Back'));
alter table app_private.product_variant_images
  drop constraint product_variant_images_pkey,
  add primary key (product_id, material_profile_id, color_name, side);
