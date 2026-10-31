-- Evaluate the transaction-local owner once per statement; retain identical RLS scope.
alter policy design_owner on app_private.designs
 using(customer_id=(select nullif(current_setting('app.design_customer',true),'')::uuid))
 with check(customer_id=(select nullif(current_setting('app.design_customer',true),'')::uuid) and source_design_request_id is null);
alter policy design_version_owner on app_private.design_versions
 using(source='CustomerUploaded' and review_state='Approved' and exists(select 1 from app_private.designs d where d.design_id=design_versions.design_id))
 with check(source='CustomerUploaded' and review_state='Approved' and uploader_user_id=(select nullif(current_setting('app.design_customer',true),'')::uuid)
   and exists(select 1 from app_private.designs d where d.design_id=design_versions.design_id and d.source_design_request_id is null));
alter policy design_placement_owner on app_private.design_placements
 using(exists(select 1 from app_private.design_versions v where v.design_version_id=design_placements.design_version_id))
 with check(exists(select 1 from app_private.design_versions v where v.design_version_id=design_placements.design_version_id and v.creation_tx=txid_current())
   and exists(select 1 from app_private.assets a where a.asset_id=design_placements.asset_id and a.owner_user_id=(select nullif(current_setting('app.design_customer',true),'')::uuid) and a.scan_status='Safe')
   and (original_asset_id is null or exists(select 1 from app_private.assets a where a.asset_id=design_placements.original_asset_id and a.owner_user_id=(select nullif(current_setting('app.design_customer',true),'')::uuid) and a.scan_status='Safe')));
alter policy design_mutation_owner on app_private.design_mutations
 using(actor_id=(select nullif(current_setting('app.design_customer',true),'')::uuid))
 with check(actor_id=(select nullif(current_setting('app.design_customer',true),'')::uuid));
alter policy design_assets_read on app_private.assets
 using((ownership='User' and owner_user_id=(select nullif(current_setting('app.design_customer',true),'')::uuid))
   or (ownership='Dony' and exists(select 1 from app_private.product_mockup_templates t where t.base_asset_id=assets.asset_id)));
alter policy design_assets_insert on app_private.assets
 with check(ownership='User' and owner_user_id=(select nullif(current_setting('app.design_customer',true),'')::uuid)
   and scan_status='Safe' and mime_type in ('PNG','JPEG','WebP') and size_bytes between 1 and 10485760
   and storage_key ~ '^design-images/[a-f0-9-]{36}\.(png|jpg|webp)$');
create index assets_owner_user_idx on app_private.assets(owner_user_id);
