-- Owner decision 2026-12-16 (B2C small orders): every non-archived product gets MOQ 10, at most 499 per online order
-- (500+ shows "Contact Dony for a quote") and tiers 10–49 / 50–99 / 100–299 / 300–499.
-- 10–49 = the old price at 10 pcs +15% (rounded to 1,000 VND); higher tiers keep the old price at their first quantity.
-- Published versions are immutable (BR-006), so each product gets a new version that copies everything else;
-- ids are md5('moq10:'||old_version_id). Staff can adjust MOQ and tiers per product afterwards.
set local weavelink.catalog_bootstrap = 'on';

-- The publication guard now requires the first tier to start at the product MOQ instead of 1.
do $$
declare def text := pg_get_functiondef('app_private.validate_catalog_publication'::regproc); patched text;
begin
  patched := replace(def, 'first_quantity<>1 or', 'first_quantity<>v.min_order_quantity or');
  if patched = def then raise exception 'validate_catalog_publication: first-tier rule not found'; end if;
  execute patched;
end $$;

create temp table _plan on commit drop as
select v.product_version_id as old_id, md5('moq10:'||v.product_version_id)::uuid as new_id, v.product_id, v.version
from app_private.products p join app_private.product_versions v on v.product_id=p.product_id and v.version=p.current_version
where p.status<>'Archived';

-- Old unit price at a quantity: the tier containing it, else the nearest tier below, else the first tier.
create temp table _tier on commit drop as
select x.new_id, b.f quantity_from, b.t quantity_to,
  case when b.f=10 then round(o.price*1.15/1000)*1000 else o.price end::bigint unit_price_vnd
from _plan x cross join (values (10,49),(50,99),(100,299),(300,499)) b(f,t)
cross join lateral (select t.unit_price_vnd price from app_private.volume_pricing_tiers t where t.product_version_id=x.old_id
  order by (t.quantity_from<=b.f and (t.quantity_to is null or t.quantity_to>=b.f)) desc, (t.quantity_from<=b.f) desc,
    case when t.quantity_from<=b.f then -t.quantity_from else t.quantity_from end limit 1) o;

insert into app_private.product_versions(product_version_id,product_id,version,name,description,category,branch,sub_type,base_unit_price_vnd,min_order_quantity,max_units_per_order,keywords,
  merge_enabled,small_order_max_quantity,production_type_key,subcategory_code,audience,collar_style,sleeve_style,individual_min_quantity)
select x.new_id,v.product_id,v.version+1,v.name,v.description,v.category,v.branch,v.sub_type,
  (select unit_price_vnd from _tier t where t.new_id=x.new_id and t.quantity_from=10),10,499,v.keywords,
  v.merge_enabled,least(v.small_order_max_quantity,499),v.production_type_key,v.subcategory_code,v.audience,v.collar_style,v.sleeve_style,10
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
    raise exception 'moq10: a product is missing a price tier';
  end if;
end $$;

-- The catalogue guard requires every change to move to the next version.
update app_private.products p set current_version=x.version+1 from _plan x where p.product_id=x.product_id;
