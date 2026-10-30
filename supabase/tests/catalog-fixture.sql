-- Include inside a rollback transaction; creates complete, metadata-only synthetic fixtures.
create temporary table catalog_fixture_anchor(id uuid) on commit drop;
create function pg_temp.catalog_fixture(id uuid,sku text,target text) returns uuid
language plpgsql as $$
declare vid uuid:=gen_random_uuid(); mid uuid:=gen_random_uuid(); aid uuid:=gen_random_uuid();
begin
  insert into app_private.products(product_id,sku,status,current_version) values(id,sku,'Draft',1);
  insert into app_private.product_versions(product_id,version,name) values(id,1,'Synthetic historical Draft');
  insert into app_private.product_versions(product_version_id,product_id,version,name,category,branch,base_unit_price_vnd,min_order_quantity,max_units_per_order)
    values(vid,id,2,'Synthetic fixture','Fixture','Đồng phục',100000,10,100);
  insert into app_private.material_profiles(material_profile_id,material_label) values(mid,'Fixture '||mid);
  insert into app_private.product_sizes(product_version_id,size_label,display_order) values(vid,'M',0);
  insert into app_private.product_colors(product_version_id,color_label,display_order) values(vid,'Black',0);
  insert into app_private.product_materials(product_version_id,material_profile_id,material_label_snapshot,option_surcharge_vnd) values(vid,mid,'Fixture '||mid,0);
  insert into app_private.volume_pricing_tiers(product_version_id,quantity_from,quantity_to,unit_price_vnd) values(vid,1,100,100000);
  insert into app_private.assets(asset_id,ownership,mime_type,scan_status,storage_key,size_bytes) values(aid,'Dony','PNG','Safe','synthetic/rollback/'||aid,100);
  insert into app_private.product_images(product_version_id,asset_id,display_order) values(vid,aid,0);
  update app_private.products set status=case when target='Draft' then 'Draft' else 'Published' end,current_version=2 where product_id=id;
  set constraints all immediate;
  if target='Hidden' then
    insert into app_private.product_versions(product_id,version,name) values(id,3,'Synthetic Hidden');
    update app_private.products set status='Hidden',current_version=3 where product_id=id;
  end if;
  return vid;
end $$;
