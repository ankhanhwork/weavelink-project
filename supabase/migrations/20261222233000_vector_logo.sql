-- MFG-05 vector logos (owner request 2026-12-22): a placement may record a logo converted to vector, and the printed
-- PNG links to the SVG it was drawn from, so Staff can download the vector wherever that PNG is used.
alter table app_private.design_placements drop constraint design_placements_processing_method_check;
alter table app_private.design_placements add constraint design_placements_processing_method_check
  check(processing_method in ('Original','SolidBackgroundRemoval','SubjectSegmentation','VectorLogo'));
alter table app_private.design_placements drop constraint design_placements_check;
alter table app_private.design_placements add constraint design_placements_check
  check((processing_method='Original' and original_asset_id is null) or
    (processing_method in ('SolidBackgroundRemoval','SubjectSegmentation','VectorLogo') and original_asset_id is not null and original_asset_id<>asset_id));

alter table app_private.assets drop constraint assets_mime_type_check;
alter table app_private.assets add constraint assets_mime_type_check check(mime_type in ('PNG','JPEG','WebP','PDF','SVG'));
alter table app_private.assets add column vector_asset_id uuid references app_private.assets(asset_id);
alter table app_private.assets add constraint assets_vector_check check(vector_asset_id is null or (mime_type='PNG' and vector_asset_id<>asset_id));
create index assets_vector_asset_id_idx on app_private.assets(vector_asset_id) where vector_asset_id is not null;

-- Customers may register an SVG as their own upload; every place that shows images still accepts PNG, JPEG and WebP only.
alter policy design_assets_insert on app_private.assets with check(
  ownership='User' and owner_user_id=(select nullif(current_setting('app.design_customer',true),'')::uuid) and scan_status='Safe'
  and size_bytes between 1 and 10485760
  and ((mime_type in ('PNG','JPEG','WebP') and storage_key ~ '^design-images/[a-f0-9-]{36}\.(png|jpg|webp)$')
    or (mime_type='SVG' and storage_key ~ '^design-images/[a-f0-9-]{36}\.svg$')));

update storage.buckets set allowed_mime_types=array_append(allowed_mime_types,'image/svg+xml')
  where id='design-images' and not 'image/svg+xml'=any(allowed_mime_types);

-- Same scope as before; the linked vector is returned beside the file it belongs to.
create or replace function app_private.order_design_asset(p_order_id uuid,p_asset_id uuid)
returns jsonb language sql stable security definer set search_path='' as $$
  select jsonb_build_object('storage_key',a.storage_key,'size_bytes',a.size_bytes,'mime_type',a.mime_type,'vector_key',s.storage_key,'vector_size',s.size_bytes)
  from app_private.order_design_files f join app_private.assets a on a.asset_id=p_asset_id
  left join app_private.assets s on s.asset_id=a.vector_asset_id and s.scan_status='Safe' and s.mime_type='SVG' and s.owner_user_id=a.owner_user_id
  where f.order_id=p_order_id and (p_asset_id in (f.front_asset_id,f.back_asset_id,f.drawing_asset_id) or p_asset_id=any(f.logo_asset_ids) or p_asset_id=any(f.extra_asset_ids)) and a.scan_status='Safe';
$$;
