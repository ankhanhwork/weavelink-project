-- S19: both application and database check the whole rectangle against calibrated surfaces.
alter table app_private.product_mockup_templates add constraint calibrated_surface_required
 check(surface_grid_json ?& array['width_mm','height_mm']);
create function app_private.validate_catalog_geometry() returns trigger
language plpgsql security invoker set search_path='' as $$
begin
  if exists(select 1 from app_private.products p
    join app_private.product_versions v on v.product_id=p.product_id and v.version=p.current_version
    join app_private.print_areas a on a.product_version_id=v.product_version_id
    left join app_private.product_mockup_templates t on t.product_version_id=v.product_version_id and t.view_id=a.side
    left join app_private.product_sizes s on s.product_version_id=v.product_version_id and s.size_label=a.size_label
    where p.product_id=new.product_id and (t.mockup_template_id is null or s.product_size_id is null
      or a.origin_x_mm<0 or a.origin_y_mm<0
      or a.origin_x_mm+a.width_mm>(t.surface_grid_json->>'width_mm')::numeric
      or a.origin_y_mm+a.height_mm>(t.surface_grid_json->>'height_mm')::numeric)) then
    raise exception 'PRINT_AREA_OUTSIDE_CALIBRATED_SURFACE' using errcode='23514';
  end if;
  return null;
end $$;
revoke all on function app_private.validate_catalog_geometry() from public,anon,authenticated,service_role;
create constraint trigger validate_catalog_geometry after insert or update on app_private.products
 deferrable initially deferred for each row execute function app_private.validate_catalog_geometry();
