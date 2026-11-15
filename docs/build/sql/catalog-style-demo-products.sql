-- NOTE: 'Áo thun cổ tròn dáng suông' (DEMO-STYLE-TEE-STRAIGHT) was dropped as a duplicate of 'Áo thun cổ tròn tay ngắn' (the canonical T-shirt style); an earlier run inserted it and the Catalog merges it into that style.
-- NOTE: 'Áo polo cổ bẻ' and 'Áo sơ mi tay dài' are the display names of the existing canonical Polo and Shirt styles, so they are not added here.
-- (An earlier run of this file also inserted DEMO-STYLE-POLO-COLLAR and DEMO-STYLE-SHIRT-LONG; the Catalog merges them into those styles.)
-- Demo garment styles for the Catalog (Tester 1, branch dev-na-catalog-flow). NOT YET RUN.
-- Purpose: add 9 Published demo products so the Catalog shows distinct styles (T-shirt, Polo, Shirt lines).
-- Method: each new product is a clone of an existing canonical product (sizes, colours, materials, options, quantity tiers,
--   print areas, images and calibrated templates are copied), with its own SKU, name, sub_type, keywords and base price.
--   Quantity-tier prices keep the source discount structure (tier price = source tier price + (new base - source base)); no pricing rule changes.
-- Safety: inserts only; never updates or deletes rows; the 50 existing products are untouched.
--   Idempotent: a style whose SKU already exists is skipped, so running the file twice adds nothing new.
-- Run as the project owner (postgres) on the WeaveLink Supabase project, after confirming app_private.products exists.
begin;
-- Catalog guards only allow new products as Draft version 1 through the app. The repository's own seed bootstrap path
-- (migration 20261028165329) lets the postgres role insert a Published product directly when this setting is on.
-- `set local` limits it to this transaction; the application never enables it.
set local weavelink.catalog_bootstrap = 'on';

create temp table _style_demo (
  sku text primary key, source_sku text not null, name text not null, sub_type text not null,
  price bigint not null, keywords text not null, description text not null
) on commit drop;

insert into _style_demo(sku,source_sku,name,sub_type,price,keywords,description) values
 ('DEMO-STYLE-TEE-VNECK','DEMO-TEE-001','Áo thun cổ tim','Cổ tim',160000,'áo thun,áo phông,cổ tim,cổ chữ v,v-neck,t-shirt,đồng phục','Áo thun cổ tim (cổ chữ V), gọn gàng và thanh lịch.'),
 ('DEMO-STYLE-TEE-OVERSIZE','DEMO-TEE-001','Áo thun form rộng tay lỡ','Form rộng tay lỡ',170000,'áo thun,áo phông,form rộng,tay lỡ,oversize,t-shirt,đồng phục','Áo thun form rộng tay lỡ, phong cách trẻ trung.'),
 ('DEMO-STYLE-TEE-RAGLAN','DEMO-TEE-001','Áo thun tay Raglan','Tay Raglan',165000,'áo thun,áo phông,tay raglan,raglan,t-shirt,đồng phục','Áo thun tay Raglan, đường may chéo vai năng động.'),
 ('DEMO-STYLE-TEE-LONG','DEMO-TEE-001','Áo thun cổ tròn tay dài','Cổ tròn tay dài',175000,'áo thun,áo phông,cổ tròn,tay dài,t-shirt,đồng phục','Áo thun cổ tròn tay dài, phù hợp môi trường điều hòa.'),
 ('DEMO-STYLE-POLO-LONG','DEMO-POLO-002','Áo polo tay dài','Tay dài',195000,'áo polo,polo,tay dài,đồng phục','Áo polo tay dài, lịch sự và giữ ấm nhẹ.'),
 ('DEMO-STYLE-POLO-BAND','DEMO-POLO-002','Áo polo cổ trụ','Cổ trụ',185000,'áo polo,polo,cổ trụ,cổ đứng,đồng phục','Áo polo cổ trụ, đường nét hiện đại.'),
 ('DEMO-STYLE-SHIRT-SHORT','DEMO-SHIRT-003','Áo sơ mi tay ngắn','Tay ngắn',205000,'sơ mi,áo sơ mi,tay ngắn,công sở,đồng phục','Áo sơ mi tay ngắn, thoáng mát cho môi trường nóng.'),
 ('DEMO-STYLE-SHIRT-MANDARIN','DEMO-SHIRT-003','Áo sơ mi cổ tàu','Cổ tàu',220000,'sơ mi,áo sơ mi,cổ tàu,cổ trụ,đồng phục','Áo sơ mi cổ tàu, phong cách tối giản.'),
 ('DEMO-STYLE-SHIRT-TECH','DEMO-SHIRT-003','Áo sơ mi kỹ thuật','Kỹ thuật',235000,'sơ mi,áo sơ mi,kỹ thuật,áo kỹ thuật,đồng phục','Áo sơ mi kỹ thuật, nhiều chi tiết tiện dụng cho nhân sự kỹ thuật.');

-- Every source product must exist and be Published; otherwise stop before inserting anything.
do $$
declare missing text;
begin
  select string_agg(distinct d.source_sku, ', ') into missing
  from _style_demo d
  where not exists (
    select 1 from app_private.products p join app_private.product_versions v on v.product_id=p.product_id and v.version=p.current_version
    where p.sku=d.source_sku and p.status='Published');
  if missing is not null then raise exception 'Source products missing or not Published: %', missing; end if;
end $$;

create temp table _new_style on commit drop as
select d.sku, d.name, d.sub_type, d.price, d.keywords, d.description,
       gen_random_uuid() as product_id, gen_random_uuid() as product_version_id,
       sv.product_version_id as src_version_id, sv.base_unit_price_vnd as src_price,
       sv.category, sv.branch, sv.min_order_quantity, sv.max_units_per_order
from _style_demo d
join app_private.products sp on sp.sku=d.source_sku
join app_private.product_versions sv on sv.product_id=sp.product_id and sv.version=sp.current_version
where not exists (select 1 from app_private.products p where p.sku=d.sku);

insert into app_private.products(product_id,sku,status,current_version,ever_published)
select product_id,sku,'Published',1,true from _new_style;

insert into app_private.product_versions(product_version_id,product_id,version,name,description,category,branch,sub_type,base_unit_price_vnd,min_order_quantity,max_units_per_order,keywords)
select product_version_id,product_id,1,name,description,category,branch,sub_type,price,min_order_quantity,max_units_per_order,keywords from _new_style;

insert into app_private.product_sizes(product_version_id,size_label,display_order)
select n.product_version_id,s.size_label,s.display_order from _new_style n join app_private.product_sizes s on s.product_version_id=n.src_version_id;

insert into app_private.product_colors(product_version_id,color_label,display_order)
select n.product_version_id,c.color_label,c.display_order from _new_style n join app_private.product_colors c on c.product_version_id=n.src_version_id;

insert into app_private.product_materials(product_version_id,material_profile_id,material_label_snapshot,option_surcharge_vnd)
select n.product_version_id,m.material_profile_id,m.material_label_snapshot,m.option_surcharge_vnd from _new_style n join app_private.product_materials m on m.product_version_id=n.src_version_id;

insert into app_private.product_options(product_version_id,option_type,option_value,print_method_id,option_surcharge_vnd)
select n.product_version_id,o.option_type,o.option_value,o.print_method_id,o.option_surcharge_vnd from _new_style n join app_private.product_options o on o.product_version_id=n.src_version_id;

insert into app_private.volume_pricing_tiers(product_version_id,quantity_from,quantity_to,unit_price_vnd)
select n.product_version_id,t.quantity_from,t.quantity_to,t.unit_price_vnd+(n.price-n.src_price) from _new_style n join app_private.volume_pricing_tiers t on t.product_version_id=n.src_version_id;

insert into app_private.print_areas(product_version_id,size_label,side,width_mm,height_mm,origin_x_mm,origin_y_mm)
select n.product_version_id,a.size_label,a.side,a.width_mm,a.height_mm,a.origin_x_mm,a.origin_y_mm from _new_style n join app_private.print_areas a on a.product_version_id=n.src_version_id;

insert into app_private.product_images(product_version_id,asset_id,display_order)
select n.product_version_id,i.asset_id,i.display_order from _new_style n join app_private.product_images i on i.product_version_id=n.src_version_id;

insert into app_private.product_mockup_templates(product_version_id,view_id,base_asset_id,surface_grid_json,masks_json,material_color_support_json)
select n.product_version_id,t.view_id,t.base_asset_id,t.surface_grid_json,t.masks_json,t.material_color_support_json from _new_style n join app_private.product_mockup_templates t on t.product_version_id=n.src_version_id;

-- Review before commit: expect 9 rows on the first run, 0 on a rerun; every new product has all child rows.
select p.sku, v.name, v.base_unit_price_vnd,
  (select count(*) from app_private.product_sizes where product_version_id=v.product_version_id) as sizes,
  (select count(*) from app_private.product_colors where product_version_id=v.product_version_id) as colors,
  (select count(*) from app_private.product_materials where product_version_id=v.product_version_id) as materials,
  (select count(*) from app_private.volume_pricing_tiers where product_version_id=v.product_version_id) as tiers,
  (select count(*) from app_private.print_areas where product_version_id=v.product_version_id) as print_areas,
  (select count(*) from app_private.product_images where product_version_id=v.product_version_id) as images,
  (select count(*) from app_private.product_mockup_templates where product_version_id=v.product_version_id) as templates
from _new_style n join app_private.product_versions v on v.product_version_id=n.product_version_id join app_private.products p on p.product_id=v.product_id
order by p.sku;

commit;
