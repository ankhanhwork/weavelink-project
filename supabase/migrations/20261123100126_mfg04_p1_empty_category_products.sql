-- MFG-04 §5.6 phase P1 (owner decision 2026-11-23): one synthetic Published product for every empty sub-category,
-- except trousers and sets, which the owner removed from scope. Reference prices follow the owner-approved proposal:
-- sportswear uses the T-shirt table and aprons use the headwear table. Each product is cloned from an existing
-- product of a similar garment (sizes, print areas, images, materials, colours, options), then given its own
-- name, sub-category, tiers and MOQ. Ids are md5('mfg04-p1:'||code) so later migrations can reference them.

set local weavelink.catalog_bootstrap = 'on';

update app_private.catalog_categories set price_key='tee' where code in ('sport_top','sport_trousers','sport_set','sport_gym');
update app_private.catalog_categories set price_key='headwear' where code='apron';

create temp table _price(price_key text, quantity_from integer, quantity_to integer, unit_price_vnd bigint) on commit drop;
insert into _price values
 ('tee',1,99,100000),('tee',100,299,90000),('tee',300,499,65000),
 ('shirt',1,49,220000),('shirt',50,99,170000),('shirt',100,299,150000),('shirt',300,499,130000),
 ('jacket',1,99,190000),('jacket',100,299,170000),('jacket',300,499,150000),
 ('ppe_top',1,99,170000),('ppe_top',100,299,155000),('ppe_top',300,499,145000),
 ('headwear',1,799,25000),('headwear',800,999,20000);
create temp table _rule(price_key text primary key, moq integer, max_units integer) on commit drop;
insert into _rule values ('tee',50,499),('shirt',30,499),('jacket',50,499),('ppe_top',50,499),('headwear',500,999);

-- code, template sub-category, line (category), name, sub_type, collar, sleeve, free-size print area (headwear/apron)
create temp table _new(code text, template text, line text, name text, sub_type text, collar text, sleeve text, free_w numeric, free_h numeric) on commit drop;
insert into _new values
 ('polo_contrast','polo','Polo','Áo polo phối màu','Phối màu','Cổ bẻ','Tay ngắn',null,null),
 ('tee_mandarin','tee_crew_short','Thun','Áo thun cổ tàu','Cổ tàu','Cổ tàu','Tay ngắn',null,null),
 ('tee_tank','tee_crew_short','Thun','Áo thun ba lỗ','Ba lỗ','Cổ tròn','Sát nách',null,null),
 ('tee_event','tee_crew_short','Thun','Áo thun sự kiện team building','Sự kiện','Cổ tròn','Tay ngắn',null,null),
 ('shirt_contrast','shirt_office','Sơ mi','Sơ mi phối màu','Phối màu','Cổ đức','Tay dài',null,null),
 ('jacket_double','jacket_single','Khoác','Áo khoác hai lớp','Hai lớp',null,'Tay dài',null,null),
 ('jacket_padded','jacket_single','Khoác','Áo khoác chần gòn','Chần gòn',null,'Tay dài',null,null),
 ('jacket_windbreaker','jacket_single','Khoác','Áo gió vải dù','Áo gió',null,'Tay dài',null,null),
 ('jacket_protective','jacket_single','Khoác','Áo khoác bảo hộ','Bảo hộ',null,'Tay dài',null,null),
 ('ppe_vest','ppe_top','Bảo hộ','Gile phản quang','Phản quang',null,'Sát nách',null,null),
 ('sport_top','tee_crew_short','Thể thao','Áo thể thao','Áo thể thao','Cổ tròn','Tay ngắn',null,null),
 ('sport_gym','tee_crew_short','Thể thao','Áo tập gym','Gym','Cổ tròn','Sát nách',null,null),
 ('cap_baseball','tee_crew_short','Mũ nón','Nón lưỡi trai','Lưỡi trai',null,null,100,60),
 ('cap_bucket','tee_crew_short','Mũ nón','Nón bucket','Bucket',null,null,100,50),
 ('cap_visor','tee_crew_short','Mũ nón','Nón nửa đầu','Nửa đầu',null,null,90,40),
 ('cap_mesh','tee_crew_short','Mũ nón','Nón phối lưới','Phối lưới',null,null,100,60),
 ('apron','tee_crew_short','Phụ kiện','Tạp dề','Tạp dề',null,null,250,300);

create temp table _plan on commit drop as
select n.*, md5('mfg04-p1:'||n.code)::uuid as product_id, md5('mfg04-p1-v1:'||n.code)::uuid as version_id, c.price_key,
  (select v.product_version_id from app_private.products p join app_private.product_versions v on v.product_id=p.product_id and v.version=p.current_version
    where p.status='Published' and v.subcategory_code=n.template order by p.sku limit 1) as template_version_id
from _new n join app_private.catalog_categories c on c.code=n.code;
do $$ begin if exists(select 1 from _plan where template_version_id is null or price_key is null) then raise exception 'P1: missing template or price key'; end if; end $$;

insert into app_private.products(product_id,sku,status,current_version,ever_published)
select product_id,'DEMO-P1-'||upper(code),'Published',1,true from _plan;

insert into app_private.product_versions(product_version_id,product_id,version,name,description,category,branch,sub_type,base_unit_price_vnd,min_order_quantity,max_units_per_order,keywords,
  merge_enabled,small_order_max_quantity,production_type_key,subcategory_code,audience,collar_style,sleeve_style)
select x.version_id,x.product_id,1,x.name,
  x.name||' may theo đơn, in hoặc thêu logo doanh nghiệp. Giá tham khảo theo bậc số lượng.',
  x.line,t.branch,x.sub_type,(select unit_price_vnd from _price p where p.price_key=x.price_key and p.quantity_from=1),r.moq,r.max_units,
  lower(x.name)||' đồng phục may theo đơn',false,null,t.production_type_key,x.code,'unisex',x.collar,x.sleeve
from _plan x join _rule r using(price_key) join app_private.product_versions t on t.product_version_id=x.template_version_id;

insert into app_private.volume_pricing_tiers(product_version_id,quantity_from,quantity_to,unit_price_vnd)
select x.version_id,p.quantity_from,p.quantity_to,p.unit_price_vnd from _plan x join _price p using(price_key);

-- Garments keep the template's sizes and print areas; headwear and aprons are one size with their own print area.
insert into app_private.product_sizes(product_version_id,size_label,display_order)
select x.version_id,s.size_label,s.display_order from _plan x join app_private.product_sizes s on s.product_version_id=x.template_version_id where x.free_w is null;
insert into app_private.product_sizes(product_version_id,size_label,display_order)
select version_id,'Free size',0 from _plan where free_w is not null;
-- Print areas need a calibrated mockup surface (validate_catalog_geometry); like the existing jackets, these products get none until P1 images and templates exist.
insert into app_private.product_images(product_version_id,asset_id,display_order)
select x.version_id,i.asset_id,i.display_order from _plan x join app_private.product_images i on i.product_version_id=x.template_version_id;
insert into app_private.product_materials(product_version_id,material_profile_id,material_label_snapshot,option_surcharge_vnd)
select x.version_id,m.material_profile_id,m.material_label_snapshot,case when x.price_key='headwear' then least(m.option_surcharge_vnd,20000) else m.option_surcharge_vnd end
from _plan x join app_private.product_materials m on m.product_version_id=x.template_version_id;
insert into app_private.product_material_colors(product_version_id,material_profile_id,color_id)
select x.version_id,c.material_profile_id,c.color_id from _plan x join app_private.product_material_colors c on c.product_version_id=x.template_version_id;
insert into app_private.product_colors(product_version_id,color_label,display_order)
select x.version_id,c.color_label,c.display_order from _plan x join app_private.product_colors c on c.product_version_id=x.template_version_id;
-- Options: headwear and aprons print on the front only.
insert into app_private.product_options(product_version_id,option_type,option_value,print_method_id,option_surcharge_vnd)
select x.version_id,o.option_type,o.option_value,o.print_method_id,o.option_surcharge_vnd
from _plan x join app_private.product_options o on o.product_version_id=x.template_version_id
where x.free_w is null or not (o.option_type='PrintSide' and o.option_value<>'Front');

insert into app_private.product_industries(product_id,industry_code)
select x.product_id,i.code from _plan x join (values
 ('polo_contrast','company'),('polo_contrast','restaurant'),('polo_contrast','cafe'),
 ('tee_mandarin','company'),('tee_mandarin','spa'),('tee_tank','team_building'),
 ('tee_event','team_building'),('tee_event','company'),('tee_event','school'),
 ('shirt_contrast','office'),('shirt_contrast','hotel'),('shirt_contrast','restaurant'),
 ('jacket_double','company'),('jacket_padded','company'),('jacket_windbreaker','company'),('jacket_windbreaker','team_building'),
 ('jacket_protective','worker'),('jacket_protective','security'),('ppe_vest','worker'),('ppe_vest','security'),
 ('sport_top','team_building'),('sport_top','school'),('sport_gym','team_building'),
 ('cap_baseball','company'),('cap_baseball','team_building'),('cap_bucket','team_building'),('cap_bucket','school'),
 ('cap_visor','team_building'),('cap_mesh','company'),('cap_mesh','team_building'),
 ('apron','restaurant'),('apron','cafe'),('apron','spa')
) i(sub,code) on i.sub=x.code
where exists(select 1 from app_private.industries d where d.code=i.code)
on conflict do nothing;
