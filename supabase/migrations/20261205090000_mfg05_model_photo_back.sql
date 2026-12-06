-- S22 try-on (owner request 2026-12-05): model photos also show the back of the garment, so a back print can be tried on.
alter table app_private.subcategory_model_images
  add column side text not null default 'Front' check (side in ('Front','Back'));
