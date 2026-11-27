-- S22 try-on (owner decision 2026-11-26): the synthetic presets use the real model photos of each garment style
-- instead of recolouring one beige polo photo. Each model photo records the garment colour it shows and where a
-- 300×400 mm print reference sits on the chest (same frame format as product_variant_images.print_frame).
alter table app_private.subcategory_model_images
  add column color_name text not null default 'White',
  add column print_frame jsonb check (print_frame is null or (jsonb_typeof(print_frame->'origin')='array' and jsonb_typeof(print_frame->'u')='array' and jsonb_typeof(print_frame->'v')='array'));
grant update(print_frame,color_name) on app_private.subcategory_model_images to weavelink_catalog_writer;
grant select on app_private.subcategory_model_images to weavelink_design;
create policy design_read_model_images on app_private.subcategory_model_images for select to weavelink_design using(true);
