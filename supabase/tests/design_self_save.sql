-- Run as postgres on the confirmed development project. Every fixture rolls back.
begin;
create temporary table design_test_ids as
 select gen_random_uuid() as actor,gen_random_uuid() as other_actor,gen_random_uuid() as design,
 gen_random_uuid() as version,gen_random_uuid() as asset,gen_random_uuid() as foreign_asset,gen_random_uuid() as processed_asset,
 gen_random_uuid() as shared_version,gen_random_uuid() as shared_asset,gen_random_uuid() as unlinked_dony_asset,
 p.product_id,v.product_version_id
 from app_private.products p join app_private.product_versions v on v.product_id=p.product_id and v.version=p.current_version
 where p.status='Published' order by p.product_id limit 1;
do $$ begin if not exists(select 1 from design_test_ids) then raise exception 'Published fixture prerequisite missing'; end if; end $$;
insert into app_private.users(user_id,email,full_name,password_hash,customer_capability,active)
 select actor,actor||'@example.invalid','Synthetic design SQL check','not-a-login',true,false from design_test_ids
 union all select other_actor,other_actor||'@example.invalid','Synthetic foreign SQL check','not-a-login',true,false from design_test_ids;
insert into app_private.assets(asset_id,owner_user_id,ownership,mime_type,scan_status,storage_key,size_bytes)
 select asset,actor,'User','PNG','Safe','design-images/'||asset||'.png',100 from design_test_ids
 union all select foreign_asset,other_actor,'User','PNG','Safe','design-images/'||foreign_asset||'.png',100 from design_test_ids
 union all select processed_asset,actor,'User','PNG','Safe','design-images/'||processed_asset||'.png',100 from design_test_ids
 union all select shared_asset,null,'Dony','PNG','Safe','design-images/'||shared_asset||'.png',100 from design_test_ids
 union all select unlinked_dony_asset,null,'Dony','PNG','Safe','design-images/'||unlinked_dony_asset||'.png',100 from design_test_ids;
grant select on design_test_ids to weavelink_design;
select set_config('app.design_customer',actor::text,true) from design_test_ids;
set local role weavelink_design;
insert into app_private.designs(design_id,customer_id,product_id,status,current_version)
 select design,actor,product_id,'Saved',1 from design_test_ids;
insert into app_private.design_versions(design_version_id,design_id,version,product_version_id,source,review_state,uploader_user_id,original_channel,configuration_json)
 select version,design,1,product_version_id,'CustomerUploaded','Approved',actor,'Website','{}' from design_test_ids;
insert into app_private.design_placements(design_version_id,asset_id,side,x_mm,y_mm,width_mm,height_mm,processing_method)
 select version,asset,'Front',0,0,10,10,'Original' from design_test_ids;
set constraints all immediate;
do $$ begin
  if (select count(*) from app_private.designs)<>1 or (select count(*) from app_private.assets where ownership='User')<>2 then raise exception 'Owned visibility failed'; end if;
  begin
    insert into app_private.design_placements(design_version_id,asset_id,side,x_mm,y_mm,width_mm,height_mm,processing_method)
     select version,foreign_asset,'Front',0,0,10,10,'Original' from design_test_ids;
    raise exception 'Foreign artwork accepted';
  exception when insufficient_privilege then null; end;
  begin
    insert into app_private.design_placements(design_version_id,asset_id,original_asset_id,side,x_mm,y_mm,width_mm,height_mm,processing_method)
     select version,processed_asset,foreign_asset,'Front',0,0,10,10,'SolidBackgroundRemoval' from design_test_ids;
    raise exception 'Foreign original accepted';
  exception when insufficient_privilege then null; end;
  begin
    update app_private.designs set current_version=8 where design_id=(select design from design_test_ids);
    raise exception 'Version jump accepted';
  exception when check_violation then null; end;
end $$;
insert into app_private.design_placements(design_version_id,asset_id,original_asset_id,side,x_mm,y_mm,width_mm,height_mm,processing_method)
 select version,processed_asset,asset,'Front',0,0,10,10,'SolidBackgroundRemoval' from design_test_ids;
select set_config('app.design_customer',other_actor::text,true) from design_test_ids;
do $$ begin
  if exists(select 1 from app_private.designs) or exists(select 1 from app_private.design_versions) or exists(select 1 from app_private.design_placements) then raise exception 'Foreign design leaked through RLS'; end if;
end $$;
reset role;
insert into app_private.design_versions(design_version_id,design_id,version,product_version_id,source,review_state,uploader_user_id,original_channel,configuration_json)
 select shared_version,design,2,product_version_id,'DonyTechnicalAdjustment','SharedForReview',actor,'Website','{}' from design_test_ids;
insert into app_private.design_placements(design_version_id,asset_id,side,x_mm,y_mm,width_mm,height_mm,processing_method)
 select shared_version,shared_asset,'Back',0,0,10,10,'Original' from design_test_ids;
update app_private.designs set current_version=2,status='ProofDelivered' where design_id=(select design from design_test_ids);
set constraints all immediate;
-- Even an administrative UPDATE cannot silently overwrite immutable content.
do $$ begin
  begin
    update app_private.design_versions set configuration_json='{"tampered":true}' where design_version_id=(select version from design_test_ids);
    raise exception 'Content update accepted';
  exception when check_violation then null; end;
end $$;
insert into app_private.design_versions(design_id,version,product_version_id,source,review_state,uploader_user_id,original_channel,configuration_json)
 select design,3,product_version_id,'DonyDesign','Draft',actor,'Website','{}' from design_test_ids;
select set_config('app.design_customer',actor::text,true) from design_test_ids;
set local role weavelink_design;
do $$ begin
  if (select count(*) from app_private.design_versions)<>2 then raise exception 'Private staff draft leaked or shared version hidden'; end if;
  if (select count(*) from app_private.assets where asset_id=(select shared_asset from design_test_ids))<>1
    or exists(select 1 from app_private.assets where asset_id=(select unlinked_dony_asset from design_test_ids)) then raise exception 'Shared Dony artwork scope failed'; end if;
  if not has_function_privilege('weavelink_design','app_private.customer_can_read_dony_design_asset(uuid)','execute')
    or has_function_privilege('anon','app_private.customer_can_read_dony_design_asset(uuid)','execute')
    or has_function_privilege('authenticated','app_private.customer_can_read_dony_design_asset(uuid)','execute') then raise exception 'Artwork policy helper privilege boundary failed'; end if;
  if has_table_privilege('anon','app_private.designs','select') or has_table_privilege('authenticated','app_private.assets','select')
    or has_column_privilege('weavelink_design','app_private.product_versions','name','update') then raise exception 'Privilege boundary failed'; end if;
end $$;
reset role;
select set_config('app.design_customer',other_actor::text,true) from design_test_ids;
set local role weavelink_design;
do $$ begin
  if exists(select 1 from app_private.assets where asset_id=(select shared_asset from design_test_ids)) then raise exception 'Foreign customer can read Dony artwork'; end if;
end $$;
reset role;
rollback;
