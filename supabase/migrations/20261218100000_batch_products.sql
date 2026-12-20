-- MFG-10 v5.0: turn on Batch for the published garments that have a capacity profile in spec §5.3.
-- Published versions are immutable, so each product gets a new version (ids md5('batch:'||old_id)) with production_type_key
-- and merge_enabled; capacity profiles (daily sewing output, finishing days) are added per type and fabric.
set local weavelink.catalog_bootstrap = 'on';

create temp table _plan on commit drop as
select v.product_version_id as old_id, md5('batch:'||v.product_version_id)::uuid as new_id, v.product_id, v.version,
  case p.sku when 'WL-TEE-001' then 'TSHIRT' when 'WL-POLO-002' then 'POLO' when 'WL-POLO-BAND' then 'POLO'
    when 'WL-SHIRT-003' then 'SHIRT' when 'WL-SHIRT-SHORT' then 'SHIRT' when 'WL-JACKET-108' then 'JACKET'
    when 'WL-JACKET-WINDBREAKER' then 'JACKET' when 'WL-CAP-BASEBALL' then 'CAP' end as type_key
from app_private.products p join app_private.product_versions v on v.product_id=p.product_id and v.version=p.current_version
where p.status='Published' and p.sku in ('WL-TEE-001','WL-POLO-002','WL-POLO-BAND','WL-SHIRT-003','WL-SHIRT-SHORT','WL-JACKET-108','WL-JACKET-WINDBREAKER','WL-CAP-BASEBALL');

insert into app_private.product_versions(product_version_id,product_id,version,name,description,category,branch,sub_type,base_unit_price_vnd,min_order_quantity,max_units_per_order,keywords,
  merge_enabled,small_order_max_quantity,production_type_key,subcategory_code,audience,collar_style,sleeve_style,individual_min_quantity,unit_cost_vnd)
select x.new_id,v.product_id,v.version+1,v.name,v.description,v.category,v.branch,v.sub_type,v.base_unit_price_vnd,v.min_order_quantity,v.max_units_per_order,v.keywords,
  true,v.small_order_max_quantity,x.type_key,v.subcategory_code,v.audience,v.collar_style,v.sleeve_style,v.individual_min_quantity,v.unit_cost_vnd
from _plan x join app_private.product_versions v on v.product_version_id=x.old_id;

insert into app_private.volume_pricing_tiers(product_version_id,quantity_from,quantity_to,unit_price_vnd)
select x.new_id,t.quantity_from,t.quantity_to,t.unit_price_vnd from _plan x join app_private.volume_pricing_tiers t on t.product_version_id=x.old_id;
insert into app_private.product_sizes(product_version_id,size_label,display_order)
select x.new_id,s.size_label,s.display_order from _plan x join app_private.product_sizes s on s.product_version_id=x.old_id;
insert into app_private.product_colors(product_version_id,color_label,display_order)
select x.new_id,c.color_label,c.display_order from _plan x join app_private.product_colors c on c.product_version_id=x.old_id;
insert into app_private.product_materials(product_version_id,material_profile_id,material_label_snapshot,option_surcharge_vnd)
select x.new_id,m.material_profile_id,m.material_label_snapshot,m.option_surcharge_vnd from _plan x join app_private.product_materials m on m.product_version_id=x.old_id;
insert into app_private.product_options(product_version_id,option_type,option_value,print_method_id,option_surcharge_vnd)
select x.new_id,o.option_type,o.option_value,o.print_method_id,o.option_surcharge_vnd from _plan x join app_private.product_options o on o.product_version_id=x.old_id;
insert into app_private.print_areas(product_version_id,size_label,side,width_mm,height_mm,origin_x_mm,origin_y_mm)
select x.new_id,a.size_label,a.side,a.width_mm,a.height_mm,a.origin_x_mm,a.origin_y_mm from _plan x join app_private.print_areas a on a.product_version_id=x.old_id;
insert into app_private.product_images(product_version_id,asset_id,display_order)
select x.new_id,i.asset_id,i.display_order from _plan x join app_private.product_images i on i.product_version_id=x.old_id;
insert into app_private.product_mockup_templates(product_version_id,view_id,base_asset_id,surface_grid_json,masks_json,material_color_support_json)
select x.new_id,t.view_id,t.base_asset_id,t.surface_grid_json,t.masks_json,t.material_color_support_json from _plan x join app_private.product_mockup_templates t on t.product_version_id=x.old_id;
insert into app_private.size_charts(product_version_id,audience,unit,measurements_json,tolerance)
select x.new_id,c.audience,c.unit,c.measurements_json,c.tolerance from _plan x join app_private.size_charts c on c.product_version_id=x.old_id;
insert into app_private.product_material_colors(product_version_id,material_profile_id,color_id)
select x.new_id,c.material_profile_id,c.color_id from _plan x join app_private.product_material_colors c on c.product_version_id=x.old_id;
insert into app_private.print_shapes(product_version_id,side,mode,label,points,display_order)
select x.new_id,s.side,s.mode,s.label,s.points,s.display_order from _plan x join app_private.print_shapes s on s.product_version_id=x.old_id;


do $$ begin
  if (select count(*) from _plan)<>8 then raise exception 'batch: expected 8 published products'; end if;
end $$;

update app_private.products p set current_version=x.version+1 from _plan x where p.product_id=x.product_id;

insert into app_private.production_capacity_profiles(production_type_key,material_profile_id,daily_output_capacity,finishing_workdays,updated_by_staff_id)
select k.type_key, m.material_profile_id, k.daily, k.finishing, (select updated_by_staff_id from app_private.production_capacity_profiles where production_type_key='POLO' limit 1)
from (values ('TSHIRT',200,1),('POLO',120,1),('SHIRT',80,2),('JACKET',50,2),('CAP',150,1)) k(type_key,daily,finishing)
join (select distinct x.type_key, m.material_profile_id from _plan x join app_private.product_materials m on m.product_version_id=x.old_id where m.material_profile_id is not null) m on m.type_key=k.type_key
where not exists (select 1 from app_private.production_capacity_profiles c where c.production_type_key=k.type_key and c.material_profile_id=m.material_profile_id);
