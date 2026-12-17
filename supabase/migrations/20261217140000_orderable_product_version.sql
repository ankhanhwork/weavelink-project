-- MFG-05/MFG-06, owner decision 2026-12-17: a price-only product change must not block a saved design.
-- Returns the current Published product version a saved design can be ordered on, or null when its fabric,
-- colour, print options, sizes or print areas changed and the design must be saved again.
-- Security definer: the order role cannot read superseded product versions. Callers check ownership.
create function app_private.orderable_product_version(p_design_version_id uuid)
returns uuid language sql stable security definer set search_path='' as $$
 select cur.product_version_id
 from app_private.design_versions v
 join app_private.product_versions old on old.product_version_id=v.product_version_id
 join app_private.products p on p.product_id=old.product_id and p.status='Published'
 join app_private.product_versions cur on cur.product_id=p.product_id and cur.version=p.current_version
 where v.design_version_id=p_design_version_id and (cur.product_version_id=old.product_version_id or (
  exists(select 1 from app_private.product_materials m where m.product_version_id=cur.product_version_id
   and m.material_label_snapshot=v.configuration_json->>'material'
   and case when exists(select 1 from app_private.product_material_colors c where c.product_version_id=m.product_version_id and c.material_profile_id=m.material_profile_id)
    then exists(select 1 from app_private.product_material_colors c join app_private.fabric_colors f using(color_id) where c.product_version_id=m.product_version_id and c.material_profile_id=m.material_profile_id and f.name=v.configuration_json->>'color')
    else exists(select 1 from app_private.product_colors c where c.product_version_id=m.product_version_id and c.color_label=v.configuration_json->>'color') end)
  and exists(select 1 from app_private.product_options o where o.product_version_id=cur.product_version_id and o.print_method_id::text=v.configuration_json->>'print_method')
  and not exists(select 1 from app_private.design_placements d where d.design_version_id=v.design_version_id
   and not exists(select 1 from app_private.product_options o where o.product_version_id=cur.product_version_id and o.option_type='PrintSide' and o.print_method_id::text=v.configuration_json->>'print_method' and o.option_value=d.side))
  and (select array_agg(s.size_label order by s.size_label) from app_private.product_sizes s where s.product_version_id=cur.product_version_id)
   is not distinct from (select array_agg(s.size_label order by s.size_label) from app_private.product_sizes s where s.product_version_id=old.product_version_id)
  and (select jsonb_agg(jsonb_build_array(a.size_label,a.side,a.width_mm,a.height_mm,a.origin_x_mm,a.origin_y_mm) order by a.size_label,a.side) from app_private.print_areas a where a.product_version_id=cur.product_version_id)
   is not distinct from (select jsonb_agg(jsonb_build_array(a.size_label,a.side,a.width_mm,a.height_mm,a.origin_x_mm,a.origin_y_mm) order by a.size_label,a.side) from app_private.print_areas a where a.product_version_id=old.product_version_id)
 ))
$$;
revoke all on function app_private.orderable_product_version(uuid) from public,anon,authenticated,service_role;
grant execute on function app_private.orderable_product_version(uuid) to weavelink_orders,weavelink_design;
