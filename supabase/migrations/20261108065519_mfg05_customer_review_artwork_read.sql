create function app_private.customer_can_read_dony_design_asset(p_asset_id uuid)
returns boolean language sql stable security definer set search_path='' as $$
  select exists(
    select 1 from app_private.design_placements p
    join app_private.design_versions v on v.design_version_id=p.design_version_id
    join app_private.designs d on d.design_id=v.design_id
    where p.asset_id=p_asset_id
      and d.customer_id=(select nullif(current_setting('app.design_customer',true),'')::uuid)
      and v.source in ('DonyDesign','DonyTechnicalAdjustment')
      and v.review_state in ('SharedForReview','Approved','Superseded')
  );
$$;
revoke all on function app_private.customer_can_read_dony_design_asset(uuid) from public,anon,authenticated,service_role;
grant execute on function app_private.customer_can_read_dony_design_asset(uuid) to weavelink_design;

alter policy design_assets_read on app_private.assets
using(
  (ownership='User' and owner_user_id=(select nullif(current_setting('app.design_customer',true),'')::uuid))
  or (ownership='Dony' and exists(select 1 from app_private.product_mockup_templates t where t.base_asset_id=assets.asset_id))
  or (ownership='Dony' and scan_status='Safe' and mime_type in ('PNG','JPEG','WebP') and app_private.customer_can_read_dony_design_asset(assets.asset_id))
);
