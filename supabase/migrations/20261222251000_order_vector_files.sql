-- order_sleeve_images replaced order_design_asset without the linked logo SVG (20261222233000_vector_logo.sql).
-- Same scope as order_sleeve_images, sleeves included; the linked vector is returned beside its PNG again.
create or replace function app_private.order_design_asset(p_order_id uuid,p_asset_id uuid)
returns jsonb language sql stable security definer set search_path='' as $$
  select jsonb_build_object('storage_key',a.storage_key,'size_bytes',a.size_bytes,'mime_type',a.mime_type,'vector_key',s.storage_key,'vector_size',s.size_bytes)
  from app_private.order_design_files f join app_private.assets a on a.asset_id=p_asset_id
  left join app_private.assets s on s.asset_id=a.vector_asset_id and s.scan_status='Safe' and s.mime_type='SVG' and s.owner_user_id=a.owner_user_id
  where f.order_id=p_order_id and (p_asset_id in (f.front_asset_id,f.back_asset_id,f.left_asset_id,f.right_asset_id,f.drawing_asset_id) or p_asset_id=any(f.logo_asset_ids) or p_asset_id=any(f.extra_asset_ids)) and a.scan_status='Safe';
$$;
