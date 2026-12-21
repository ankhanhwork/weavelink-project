-- Owner-approved synthetic colour assortment for Published products.
-- Preserve every existing product snapshot and give the new assortment its own version.
set local weavelink.catalog_bootstrap = 'on';
create temp table _palette (position int, name text primary key, code text, hex text, family text, light boolean) on commit drop;
insert into _palette values
  (1,'White','WHT','#FFFFFF','neutral',true),
  (2,'Black','BLK','#1C1C1C','neutral',false),
  (3,'Navy','NVY','#263442','blue',false),
  (4,'Grey','GRY','#A3A8AF','neutral',true),
  (5,'Burgundy','BUR','#7A1F2B','red',false),
  (6,'Royal blue','RBL','#2453A6','blue',false),
  (7,'Green','GRN','#2E8B57','green',false),
  (8,'Orange','ORG','#EB6E1F','yellow_orange',true);

select p.product_id from app_private.products p where p.status='Published' for update;
create temp table _plan on commit drop as
select v.product_version_id as old_id, gen_random_uuid() as new_id, v.product_id, v.version
from app_private.products p
join app_private.product_versions v on v.product_id=p.product_id and v.version=p.current_version
where p.status='Published';

insert into app_private.fabric_colors(material_profile_id,name,internal_code,hex,color_group,is_light,status)
select m.material_profile_id,c.name,m.material_code||'-'||c.code,c.hex,c.family,c.light,'needs_confirmation'
from app_private.material_profiles m cross join _palette c
on conflict (material_profile_id,name) do nothing;

insert into app_private.product_versions(product_version_id,product_id,version,name,description,category,branch,sub_type,base_unit_price_vnd,min_order_quantity,max_units_per_order,keywords,
  merge_enabled,small_order_max_quantity,production_type_key,subcategory_code,audience,collar_style,sleeve_style,individual_min_quantity,unit_cost_vnd)
select x.new_id,v.product_id,v.version+1,v.name,v.description,v.category,v.branch,v.sub_type,v.base_unit_price_vnd,v.min_order_quantity,v.max_units_per_order,v.keywords,
  v.merge_enabled,v.small_order_max_quantity,v.production_type_key,v.subcategory_code,v.audience,v.collar_style,v.sleeve_style,v.individual_min_quantity,v.unit_cost_vnd
from _plan x join app_private.product_versions v on v.product_version_id=x.old_id;

insert into app_private.volume_pricing_tiers(product_version_id,quantity_from,quantity_to,unit_price_vnd)
select x.new_id,t.quantity_from,t.quantity_to,t.unit_price_vnd from _plan x join app_private.volume_pricing_tiers t on t.product_version_id=x.old_id;
insert into app_private.product_sizes(product_version_id,size_label,display_order)
select x.new_id,s.size_label,s.display_order from _plan x join app_private.product_sizes s on s.product_version_id=x.old_id;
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
insert into app_private.print_shapes(product_version_id,side,mode,label,points,display_order)
select x.new_id,s.side,s.mode,s.label,s.points,s.display_order from _plan x join app_private.print_shapes s on s.product_version_id=x.old_id;


insert into app_private.product_colors(product_version_id,color_label,display_order)
select x.new_id,c.name,c.position from _plan x cross join _palette c;

insert into app_private.product_material_colors(product_version_id,material_profile_id,color_id)
select m.product_version_id,m.material_profile_id,f.color_id
from _plan x join app_private.product_materials m on m.product_version_id=x.new_id
join app_private.fabric_colors f on f.material_profile_id=m.material_profile_id
join _palette c on c.name=f.name;

do $$ begin
  if exists (
    select 1 from _plan x join app_private.product_materials m on m.product_version_id=x.new_id
    left join app_private.product_material_colors c on c.product_version_id=m.product_version_id and c.material_profile_id=m.material_profile_id
    group by m.product_version_id,m.material_profile_id having count(c.color_id)<>8
  ) then raise exception 'Expected eight colours per published material'; end if;
end $$;

update app_private.products p set current_version=x.version+1 from _plan x where p.product_id=x.product_id;
