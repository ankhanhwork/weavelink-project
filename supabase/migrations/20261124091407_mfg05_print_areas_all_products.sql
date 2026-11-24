-- S20/MFG-05 (owner decision 2026-11-24): larger print areas, set for every Published product.
-- Values follow common print-on-demand areas and await Dony confirmation:
--   tops, shirts, jackets, protective tops: Front and Back 356×406 mm (14×16 in);
--   reflective vest: Front 250×300, Back 300×300; apron: Front 300×350; baseball cap: Front 120×60.
-- Products that had no print sides get Front/Back print options with the catalogue's existing per-side surcharges
-- (Front 15 000 ₫, Back 25 000 ₫) for the five print methods. Published versions are immutable (BR-006), so every
-- product gets a new version that copies everything else; ids are md5('p1-areas:'||old_version_id).

set local weavelink.catalog_bootstrap = 'on';

create temp table _area(code text, side text, w numeric, h numeric) on commit drop;
insert into _area values
 ('tee_crew_short','Front',356,406),('tee_crew_short','Back',356,406),('polo','Front',356,406),('polo','Back',356,406),
 ('polo_band','Front',356,406),('polo_band','Back',356,406),('sport_top','Front',356,406),('sport_top','Back',356,406),
 ('shirt_office','Front',356,406),('shirt_office','Back',356,406),('shirt_short','Front',356,406),('shirt_short','Back',356,406),
 ('jacket_single','Front',356,406),('jacket_single','Back',356,406),('jacket_windbreaker','Front',356,406),('jacket_windbreaker','Back',356,406),
 ('ppe_top','Front',356,406),('ppe_top','Back',356,406),('ppe_vest','Front',250,300),('ppe_vest','Back',300,300),
 ('apron','Front',300,350),('cap_baseball','Front',120,60);

create temp table _plan on commit drop as
select v.product_version_id as old_id, md5('p1-areas:'||v.product_version_id)::uuid as new_id, v.product_id, v.version, v.subcategory_code
from app_private.products p join app_private.product_versions v on v.product_id=p.product_id and v.version=p.current_version
where p.status='Published';

insert into app_private.product_versions(product_version_id,product_id,version,name,description,category,branch,sub_type,base_unit_price_vnd,min_order_quantity,max_units_per_order,keywords,
  merge_enabled,small_order_max_quantity,production_type_key,subcategory_code,audience,collar_style,sleeve_style)
select x.new_id,v.product_id,v.version+1,v.name,v.description,v.category,v.branch,v.sub_type,v.base_unit_price_vnd,v.min_order_quantity,v.max_units_per_order,v.keywords,
  v.merge_enabled,v.small_order_max_quantity,v.production_type_key,v.subcategory_code,v.audience,v.collar_style,v.sleeve_style
from _plan x join app_private.product_versions v on v.product_version_id=x.old_id;

insert into app_private.volume_pricing_tiers(product_version_id,quantity_from,quantity_to,unit_price_vnd)
select x.new_id,t.quantity_from,t.quantity_to,t.unit_price_vnd from _plan x join app_private.volume_pricing_tiers t on t.product_version_id=x.old_id;
insert into app_private.product_sizes(product_version_id,size_label,display_order)
select x.new_id,s.size_label,s.display_order from _plan x join app_private.product_sizes s on s.product_version_id=x.old_id;
insert into app_private.product_images(product_version_id,asset_id,display_order)
select x.new_id,i.asset_id,i.display_order from _plan x join app_private.product_images i on i.product_version_id=x.old_id;
-- One template per printable side whose surface matches the new area (the geometry guard requires area ⊆ surface).
-- The base image is the previous template's, else the product's white photo of that side, else its catalogue image.
insert into app_private.product_mockup_templates(product_version_id,view_id,base_asset_id,surface_grid_json,masks_json,material_color_support_json)
select x.new_id,a.side,
  coalesce((select t.base_asset_id from app_private.product_mockup_templates t where t.product_version_id=x.old_id and t.view_id=a.side),
    (select vi.asset_id from app_private.product_variant_images vi where vi.product_id=x.product_id and vi.side=a.side order by vi.color_name<>'White',vi.color_name limit 1),
    (select i.asset_id from app_private.product_images i where i.product_version_id=x.old_id order by i.display_order limit 1)),
  jsonb_build_object('width_mm',a.w,'height_mm',a.h),'[]'::jsonb,'{"colors":"product-scoped","materials":"product-scoped"}'::jsonb
from _plan x join _area a on a.code=x.subcategory_code;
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

-- New print areas: one row per offered size and side.
insert into app_private.print_areas(product_version_id,size_label,side,width_mm,height_mm,origin_x_mm,origin_y_mm)
select x.new_id,s.size_label,a.side,a.w,a.h,0,0 from _plan x join _area a on a.code=x.subcategory_code
join app_private.product_sizes s on s.product_version_id=x.old_id;

-- Print sides for products that had none, at the existing per-side surcharges.
insert into app_private.product_options(product_version_id,option_type,option_value,print_method_id,option_surcharge_vnd)
select x.new_id,'PrintSide',a.side,m.print_method_id,case a.side when 'Front' then 15000 else 25000 end
from _plan x join _area a on a.code=x.subcategory_code
join app_private.print_methods m on m.code in ('dtg','embroidery','screen_print','sublimation','vinyl')
where not exists(select 1 from app_private.product_options o where o.product_version_id=x.old_id and o.option_type='PrintSide' and o.option_value=a.side and o.print_method_id=m.print_method_id);

do $$ begin
  if exists(select 1 from _plan x where not exists(select 1 from app_private.print_areas a where a.product_version_id=x.new_id)) then
    raise exception 'P1 areas: a product would have no print area';
  end if;
end $$;

-- The catalogue guard requires every change to move to the next version.
update app_private.products p set current_version=x.version+1 from _plan x where p.product_id=x.product_id;
