-- MFG-05 / S19 (owner decision 2026-12-07): Sales Admin draws, per product, the shapes customers may print in
-- ('allow') and may not print over ('block'). Shapes belong to a product version like the rectangular print areas,
-- so saving them creates a new version. Points are millimetres from the print area's top centre (x right, y down).
-- A side without shapes keeps the style's built-in no-print zones (packages/domain/design/no-print.ts).
create table app_private.print_shapes (
  print_shape_id uuid primary key default gen_random_uuid(),
  product_version_id uuid not null references app_private.product_versions(product_version_id),
  side text not null check(side in ('Front','Back')),
  mode text not null check(mode in ('allow','block')),
  label text not null default '' check(char_length(label)<=60),
  points jsonb not null check(jsonb_typeof(points)='array' and jsonb_array_length(points) between 3 and 200),
  display_order integer not null check(display_order>=0),
  unique(product_version_id,side,display_order)
);
alter table app_private.print_shapes enable row level security;
revoke all on app_private.print_shapes from public,anon,authenticated,service_role;
grant select on app_private.print_shapes to weavelink_catalog,weavelink_design;
grant select,insert,delete on app_private.print_shapes to weavelink_catalog_writer;
create policy catalog_current on app_private.print_shapes for select to weavelink_catalog using (exists (select 1 from app_private.product_versions v where v.product_version_id=print_shapes.product_version_id));
create policy design_rules_read on app_private.print_shapes for select to weavelink_design using(true);
create policy writer_catalog on app_private.print_shapes to weavelink_catalog_writer using(true) with check(true);
create trigger guard_snapshot before insert or update or delete on app_private.print_shapes for each row execute function app_private.guard_catalog_snapshot();
