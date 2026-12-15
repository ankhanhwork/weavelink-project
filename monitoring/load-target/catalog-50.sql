-- Fill the disposable catalog to 50 Published synthetic products (MFG-04 SC-006 dataset size).
begin;
set local weavelink.catalog_bootstrap = 'on';
create temp table _clone on commit drop as
select md5('load-product:'||n)::uuid product_id, md5('load-version:'||n)::uuid product_version_id, n,
  p.sku src_sku, v.product_version_id src_version_id
from generate_series(1, 50-(select count(*)::int from app_private.products where status='Published')) n
join (select *, row_number() over(order by sku)-1 r, count(*) over() c from app_private.products where status='Published') p on p.r=n%p.c
join app_private.product_versions v on v.product_id=p.product_id and v.version=p.current_version;

insert into app_private.products(product_id,sku,status,current_version,ever_published)
select product_id,'LOAD-'||lpad(n::text,3,'0'),'Published',1,true from _clone;

insert into app_private.product_versions(product_version_id,product_id,version,name,description,category,branch,sub_type,base_unit_price_vnd,min_order_quantity,max_units_per_order,keywords,subcategory_code,audience,collar_style,sleeve_style)
select c.product_version_id,c.product_id,1,v.name||' · Load '||c.n,v.description,v.category,v.branch,v.sub_type,v.base_unit_price_vnd,v.min_order_quantity,v.max_units_per_order,v.keywords,v.subcategory_code,v.audience,v.collar_style,v.sleeve_style
from _clone c join app_private.product_versions v on v.product_version_id=c.src_version_id;

insert into app_private.product_sizes(product_version_id,size_label,display_order)
select c.product_version_id,s.size_label,s.display_order from _clone c join app_private.product_sizes s on s.product_version_id=c.src_version_id;
insert into app_private.product_colors(product_version_id,color_label,display_order)
select c.product_version_id,s.color_label,s.display_order from _clone c join app_private.product_colors s on s.product_version_id=c.src_version_id;
insert into app_private.product_materials(product_version_id,material_profile_id,material_label_snapshot,option_surcharge_vnd)
select c.product_version_id,s.material_profile_id,s.material_label_snapshot,s.option_surcharge_vnd from _clone c join app_private.product_materials s on s.product_version_id=c.src_version_id;
insert into app_private.product_options(product_version_id,option_type,option_value,print_method_id,option_surcharge_vnd)
select c.product_version_id,s.option_type,s.option_value,s.print_method_id,s.option_surcharge_vnd from _clone c join app_private.product_options s on s.product_version_id=c.src_version_id;
insert into app_private.volume_pricing_tiers(product_version_id,quantity_from,quantity_to,unit_price_vnd)
select c.product_version_id,s.quantity_from,s.quantity_to,s.unit_price_vnd from _clone c join app_private.volume_pricing_tiers s on s.product_version_id=c.src_version_id;
insert into app_private.product_images(product_version_id,asset_id,display_order)
select c.product_version_id,s.asset_id,s.display_order from _clone c join app_private.product_images s on s.product_version_id=c.src_version_id;

do $$ begin assert (select count(*) from app_private.products where status='Published')=50; end $$;
commit;
analyze;
