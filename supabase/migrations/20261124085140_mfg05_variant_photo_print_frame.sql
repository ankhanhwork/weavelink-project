-- S22 (P1 step 3, 2026-11-24): each garment photo carries where the 300×400 mm print surface sits on it,
-- as fractions of the image: {"origin":[x,y],"u":[w,0],"v":[0,h]}. Null means the photo is not calibrated for mockups.
alter table app_private.product_variant_images add column print_frame jsonb
  check (print_frame is null or (jsonb_typeof(print_frame->'origin')='array' and jsonb_typeof(print_frame->'u')='array' and jsonb_typeof(print_frame->'v')='array'));
grant update(print_frame) on app_private.product_variant_images to weavelink_catalog_writer;
