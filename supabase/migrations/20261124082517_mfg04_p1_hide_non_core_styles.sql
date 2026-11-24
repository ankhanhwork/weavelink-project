-- MFG-04 phase P1 (owner decision 2026-11-24): three styles outside the 12 core styles were still Published because they sit in
-- the polo and crew-neck tee sub-categories: long-sleeve polo, wide short-sleeve tee and raglan tee. They become Hidden (not
-- deleted) with a new immutable version that copies everything; ids are md5('p1-styles:'||old_version_id).

set local weavelink.catalog_bootstrap = 'on';

create temp table _plan on commit drop as
select v.product_version_id as old_id, md5('p1-styles:'||v.product_version_id)::uuid as new_id, v.product_id, v.version, true as hide
from app_private.products p join app_private.product_versions v on v.product_id=p.product_id and v.version=p.current_version
where p.status='Published' and regexp_replace(v.name,'\s*·\s*Demo\s*\d+$','') in ('Áo polo tay dài','Áo thun form rộng tay lỡ','Áo thun tay Raglan');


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
insert into app_private.product_material_colors(product_version_id,material_profile_id,color_id)
select x.new_id,pmc.material_profile_id,pmc.color_id from _plan x join app_private.product_material_colors pmc on pmc.product_version_id=x.old_id;
insert into app_private.product_colors(product_version_id,color_label,display_order)
select x.new_id,c.color_label,c.display_order from _plan x join app_private.product_colors c on c.product_version_id=x.old_id;

-- The catalogue guard requires every status change to move to the next version.
update app_private.products p set current_version=x.version+1, status='Hidden' from _plan x where p.product_id=x.product_id;
