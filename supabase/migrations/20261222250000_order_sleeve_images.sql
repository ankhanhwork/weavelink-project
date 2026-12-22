-- Owner decision 2026-12-22: an order printed on a sleeve also keeps a left and a right sleeve image.
alter table app_private.order_design_files
  add column left_asset_id uuid references app_private.assets(asset_id),
  add column right_asset_id uuid references app_private.assets(asset_id);

-- Storage location of one file of an order. The caller first reads order_design_files, which applies the order scope.
create or replace function app_private.order_design_asset(p_order_id uuid,p_asset_id uuid)
returns jsonb language sql stable security definer set search_path='' as $$
  select jsonb_build_object('storage_key',a.storage_key,'size_bytes',a.size_bytes,'mime_type',a.mime_type)
  from app_private.order_design_files f join app_private.assets a on a.asset_id=p_asset_id
  where f.order_id=p_order_id and (p_asset_id in (f.front_asset_id,f.back_asset_id,f.left_asset_id,f.right_asset_id,f.drawing_asset_id) or p_asset_id=any(f.logo_asset_ids) or p_asset_id=any(f.extra_asset_ids)) and a.scan_status='Safe';
$$;
