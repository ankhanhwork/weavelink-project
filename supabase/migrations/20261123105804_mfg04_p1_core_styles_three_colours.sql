-- MFG-04 phase P1 (owner decision 2026-11-23): reduce the catalogue so variant/mockup images stay feasible.
-- Keep 12 core sub-categories with every material, but only White, Black and Navy. Other Published products become
-- Hidden (not deleted: orders, quotes and designs keep their snapshots). Kept products get a new immutable version
-- (BR-006): hidden products copy everything, kept products limit their colour lists are limited to the three colours; ids are md5('p1-colours:'||old_version_id).

set local weavelink.catalog_bootstrap = 'on';

create temp table _keep(code text primary key) on commit drop;
insert into _keep values ('tee_crew_short'),('polo'),('polo_band'),('shirt_office'),('shirt_short'),('jacket_single'),
 ('jacket_windbreaker'),('ppe_top'),('ppe_vest'),('sport_top'),('cap_baseball'),('apron');
create temp table _colours(name text primary key) on commit drop;
insert into _colours values ('White'),('Black'),('Navy');

create temp table _plan on commit drop as
select v.product_version_id as old_id, md5('p1-colours:'||v.product_version_id)::uuid as new_id, v.product_id, v.version,
  v.subcategory_code not in (select code from _keep) as hide
from app_private.products p join app_private.product_versions v on v.product_id=p.product_id and v.version=p.current_version
where p.status='Published' and (v.subcategory_code not in (select code from _keep) or exists(select 1 from app_private.product_colors c where c.product_version_id=v.product_version_id and c.color_label not in (select name from _colours)));

insert into app_private.product_versions(product_version_id,product_id,version,name,description,category,branch,sub_type,base_unit_price_vnd,min_order_quantity,max_units_per_order,keywords,
  merge_enabled,small_order_max_quantity,production_type_key,subcategory_code,audience,collar_style,sleeve_style)
select x.new_id,v.product_id,v.version+1,v.name,v.description,v.category,v.branch,v.sub_type,v.base_unit_price_vnd,v.min_order_quantity,v.max_units_per_order,v.keywords,
  v.merge_enabled,v.small_order_max_quantity,v.production_type_key,v.subcategory_code,v.audience,v.collar_style,v.sleeve_style
from _plan x join app_private.product_versions v on v.product_version_id=x.old_id;

insert into app_private.volume_pricing_tiers(product_version_id,quantity_from,quantity_to,unit_price_vnd)
select x.new_id,t.quantity_from,t.quantity_to,t.unit_price_vnd from _plan x join app_private.volume_pricing_tiers t on t.product_version_id=x.old_id;
insert into app_private.product_sizes(product_version_id,size_label,display_order)
select x.new_id,s.size_label,s.display_order from _plan x join app_private.product_sizes s on s.product_version_id=x.old_id;
insert into app_private.print_areas(product_version_id,size_label,side,width_mm,height_mm,origin_x_mm,origin_y_mm)
select x.new_id,a.size_label,a.side,a.width_mm,a.height_mm,a.origin_x_mm,a.origin_y_mm from _plan x join app_private.print_areas a on a.product_version_id=x.old_id;
insert into app_private.product_images(product_version_id,asset_id,display_order)
select x.new_id,i.asset_id,i.display_order from _plan x join app_private.product_images i on i.product_version_id=x.old_id;
insert into app_private.product_mockup_templates(product_version_id,view_id,base_asset_id,surface_grid_json,masks_json,material_color_support_json)
select x.new_id,t.view_id,t.base_asset_id,t.surface_grid_json,t.masks_json,t.material_color_support_json from _plan x join app_private.product_mockup_templates t on t.product_version_id=x.old_id;
insert into app_private.size_charts(product_version_id,audience,unit,measurements_json,tolerance)
select x.new_id,c.audience,c.unit,c.measurements_json,c.tolerance from _plan x join app_private.size_charts c on c.product_version_id=x.old_id;
insert into app_private.product_materials(product_version_id,material_profile_id,material_label_snapshot,option_surcharge_vnd)
select x.new_id,m.material_profile_id,m.material_label_snapshot,m.option_surcharge_vnd from _plan x join app_private.product_materials m on m.product_version_id=x.old_id;
insert into app_private.product_options(product_version_id,option_type,option_value,print_method_id,option_surcharge_vnd)
select x.new_id,o.option_type,o.option_value,o.print_method_id,o.option_surcharge_vnd from _plan x join app_private.product_options o on o.product_version_id=x.old_id;

-- Colours: only White, Black and Navy, renumbered.
insert into app_private.product_material_colors(product_version_id,material_profile_id,color_id)
select x.new_id,pmc.material_profile_id,pmc.color_id from _plan x join app_private.product_material_colors pmc on pmc.product_version_id=x.old_id
join app_private.fabric_colors fc on fc.color_id=pmc.color_id where x.hide or fc.name in (select name from _colours);
insert into app_private.product_colors(product_version_id,color_label,display_order)
select x.new_id,c.color_label,row_number() over(partition by x.new_id order by c.display_order)-1
from _plan x join app_private.product_colors c on c.product_version_id=x.old_id where x.hide or c.color_label in (select name from _colours);

do $$ begin
  if exists(select 1 from _plan x where not exists(select 1 from app_private.product_colors c where c.product_version_id=x.new_id)) then
    raise exception 'P1: a kept product would have no colour';
  end if;
end $$;

-- The catalogue guard requires every status change to move to the next version.
update app_private.products p set current_version=x.version+1, status=case when x.hide then 'Hidden' else p.status end from _plan x where p.product_id=x.product_id;
