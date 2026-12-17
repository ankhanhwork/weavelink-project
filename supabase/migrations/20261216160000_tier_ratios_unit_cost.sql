-- Owner decision 2026-12-16 (margin safety): every non-archived product keeps its 10–49 price and gets
-- 50–99 = 95%, 100–299 = 90%, 300–499 = 85% of it (rounded to 1,000 VND); the old 300–499 tier dropped to ~63%.
-- Adds an optional unit cost per product version; Staff cannot save a tier below a 30% margin on it.
-- Published versions are immutable (BR-006), so each product gets a new version (ids md5('tiers95:'||old_id)).
set local weavelink.catalog_bootstrap = 'on';

alter table app_private.product_versions add column unit_cost_vnd bigint check (unit_cost_vnd >= 0);

create temp table _plan on commit drop as
select v.product_version_id as old_id, md5('tiers95:'||v.product_version_id)::uuid as new_id, v.product_id, v.version
from app_private.products p join app_private.product_versions v on v.product_id=p.product_id and v.version=p.current_version
where p.status<>'Archived';

create temp table _tier on commit drop as
select x.new_id, t.quantity_from, t.quantity_to,
  (round(b.unit_price_vnd*case t.quantity_from when 50 then 0.95 when 100 then 0.90 when 300 then 0.85 else 1 end/1000)*1000)::bigint unit_price_vnd
from _plan x join app_private.volume_pricing_tiers t on t.product_version_id=x.old_id
join app_private.volume_pricing_tiers b on b.product_version_id=x.old_id and b.quantity_from=10;

insert into app_private.product_versions(product_version_id,product_id,version,name,description,category,branch,sub_type,base_unit_price_vnd,min_order_quantity,max_units_per_order,keywords,
  merge_enabled,small_order_max_quantity,production_type_key,subcategory_code,audience,collar_style,sleeve_style,individual_min_quantity)
select x.new_id,v.product_id,v.version+1,v.name,v.description,v.category,v.branch,v.sub_type,v.base_unit_price_vnd,v.min_order_quantity,v.max_units_per_order,v.keywords,
  v.merge_enabled,v.small_order_max_quantity,v.production_type_key,v.subcategory_code,v.audience,v.collar_style,v.sleeve_style,v.individual_min_quantity
from _plan x join app_private.product_versions v on v.product_version_id=x.old_id;

insert into app_private.volume_pricing_tiers(product_version_id,quantity_from,quantity_to,unit_price_vnd)
select new_id,quantity_from,quantity_to,unit_price_vnd from _tier;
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
  if exists(select 1 from _plan x where (select count(*) from _tier t where t.new_id=x.new_id)<>4) then
    raise exception 'tiers95: a product is missing a price tier';
  end if;
end $$;

update app_private.products p set current_version=x.version+1 from _plan x where p.product_id=x.product_id;
