-- MFG-04 BR-002/003/004/008/009. All fixtures and changes roll back.
begin;
do $test$
declare
  p uuid:=gen_random_uuid(); h uuid:=gen_random_uuid(); v uuid:=gen_random_uuid(); hv uuid:=gen_random_uuid();
  material uuid:=gen_random_uuid(); asset uuid:=gen_random_uuid(); unsafe uuid:=gen_random_uuid();
begin
  assert to_regclass('app_private.product_sizes') is not null,'Catalog option migration missing';
  insert into app_private.products(product_id,sku,status,current_version) values(p,'FIXTURE-OPT-P','Draft',1),(h,'FIXTURE-OPT-H','Draft',1);
  insert into app_private.product_versions(product_version_id,product_id,version,name,category,branch,base_unit_price_vnd,min_order_quantity,max_units_per_order)
    values(v,p,2,'Synthetic Published','Fixture','Đồng phục',100000,10,100),(hv,h,2,'Synthetic Hidden','Fixture','Đồng phục',100000,10,100);
  insert into app_private.product_sizes(product_version_id,size_label,display_order) values(v,'M',1),(hv,'M',1);
  insert into app_private.product_colors(product_version_id,color_label,display_order) values(v,'Black',1),(hv,'Black',1);
  insert into app_private.material_profiles(material_profile_id,material_label) values(material,'Synthetic material');
  insert into app_private.product_materials(product_version_id,material_profile_id,material_label_snapshot,option_surcharge_vnd)
    values(v,material,'Synthetic material',0),(hv,material,'Synthetic material',0);
  insert into app_private.volume_pricing_tiers(product_version_id,quantity_from,quantity_to,unit_price_vnd)
    values(v,1,49,100000),(v,50,100,90000),(hv,1,100,100000);
  insert into app_private.assets(asset_id,ownership,mime_type,scan_status,storage_key,size_bytes)
    values(asset,'Dony','PNG','Safe','synthetic/options-safe',100),(unsafe,'Dony','PNG','Pending','synthetic/options-unsafe',100);
  insert into app_private.product_images(product_version_id,asset_id,display_order) values(v,asset,1),(v,unsafe,2),(hv,unsafe,1);
  begin
    insert into app_private.product_sizes(product_version_id,size_label,display_order) values(v,'M',2);
    raise exception 'Duplicate size accepted';
  exception when unique_violation then null; end;
  begin
    insert into app_private.volume_pricing_tiers(product_version_id,quantity_from,quantity_to,unit_price_vnd) values(v,1,10,-1);
    raise exception 'Negative tier price accepted';
  exception when check_violation then null; end;
  assert not has_table_privilege('anon','app_private.product_sizes','SELECT');
  assert not has_table_privilege('weavelink_catalog','app_private.product_colors','INSERT');
  update app_private.products set status='Published',current_version=2 where product_id=p;
  update app_private.products set status='Published',current_version=2 where product_id=h;
  insert into app_private.product_versions(product_id,version,name) values(h,3,'Synthetic Hidden');
  update app_private.products set status='Hidden',current_version=3 where product_id=h;
  set constraints all immediate;
  set local role weavelink_catalog;
  assert (select count(*)=1 from app_private.product_sizes where product_version_id in (v,hv));
  assert (select count(*)=1 from app_private.product_colors where product_version_id in (v,hv));
  assert (select count(*)=1 from app_private.product_materials where product_version_id in (v,hv));
  assert (select count(*)=2 from app_private.volume_pricing_tiers where product_version_id in (v,hv));
  assert exists(select 1 from app_private.assets where asset_id=asset);
  assert not exists(select 1 from app_private.assets where asset_id=unsafe);
  assert (select count(*)=1 from app_private.product_images i join app_private.assets a using(asset_id)
    where i.product_version_id in (v,hv)), 'Unsafe or hidden image was returned';
  reset role;
  insert into app_private.product_versions(product_id,version,name) values(p,3,'Synthetic Hidden');
  update app_private.products set status='Hidden',current_version=3 where product_id=p;
  set local role weavelink_catalog;
  assert not exists(select 1 from app_private.product_sizes where product_version_id=v);
  assert not exists(select 1 from app_private.assets where asset_id=asset);
  reset role;
end;
$test$;
select 'PASS catalog variants, prices, safe asset metadata and visibility isolation' as result;
rollback;
