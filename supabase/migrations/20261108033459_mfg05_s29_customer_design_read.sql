create or replace function app_private.staff_customer_design_read(p_token text,p_design_id uuid,p_asset_id uuid default null)
returns jsonb language plpgsql security definer set search_path='' as $$
declare ident record; staff_id uuid; d app_private.designs; req app_private.design_requests; allowed boolean; has_request boolean; result jsonb;
begin
  select * into ident from app_private.resolve_session(p_token,'Staff');
  if ident.user_id is null or ident.capability not in ('Sales','SalesAdmin') then raise exception 'AUTHENTICATION_REQUIRED' using errcode='28000'; end if;
  select staff_account_id into staff_id from app_private.staff_accounts where user_id=ident.user_id and status='Active' and role in ('Sales','SalesAdmin');
  if not found then raise exception 'FORBIDDEN' using errcode='42501'; end if;
  select * into d from app_private.designs where design_id=p_design_id;
  if not found then raise exception 'NOT_FOUND' using errcode='P0002'; end if;
  select * into req from app_private.design_requests where design_request_id=d.source_design_request_id; has_request:=found;
  select exists(select 1 from app_private.sales_consultations c where c.customer_id=d.customer_id and c.customer_model is not null and c.pipeline_stage not in ('CLOSED_WON','CLOSED_LOST') and (ident.capability='SalesAdmin' or c.owner_staff_id=staff_id)) into allowed;
  if not allowed or (d.source_design_request_id is not null and (not has_request or req.state not in ('Assigned','InProgress','Delivered'))) then raise exception 'NOT_FOUND' using errcode='P0002'; end if;
  if p_asset_id is not null then
    select jsonb_build_object('storage_key',a.storage_key,'size_bytes',a.size_bytes,'mime_type',a.mime_type) into result from app_private.design_placements pl join app_private.design_versions v using(design_version_id) join app_private.assets a using(asset_id) where v.design_id=d.design_id and pl.asset_id=p_asset_id;
    if result is null then raise exception 'NOT_FOUND' using errcode='P0002'; end if;
    return result;
  end if;
  select jsonb_build_object('design_id',d.design_id,'lead_id',(select c.consultation_id from app_private.sales_consultations c where c.customer_id=d.customer_id and (ident.capability='SalesAdmin' or c.owner_staff_id=staff_id) order by c.updated_at desc limit 1),
    'customer_id',d.customer_id,'product_id',d.product_id,'request_id',req.design_request_id,'request_state',req.state,'request_version',req.version,'requirements',req.requirements,'status',d.status,'current_version',d.current_version,'shared_version',d.shared_version,
    'versions',coalesce((select jsonb_agg(jsonb_build_object('design_version_id',v.design_version_id,'version',v.version,'source',v.source,'review_state',v.review_state,'change_note',v.change_note,'original_channel',v.original_channel,'created_at',v.created_at,'confirmation',(select jsonb_build_object('confirmed_by_user_id',c.confirmed_by_user_id,'confirmed_at',c.confirmed_at,'original_channel',c.original_channel,'staff_note',c.staff_note,'sales_interaction_id',c.sales_interaction_id) from app_private.customer_provided_confirmations c where c.design_version_id=v.design_version_id),'assets',coalesce((select jsonb_agg(jsonb_build_object('asset_id',pl.asset_id,'side',pl.side) order by pl.placement_id) from app_private.design_placements pl where pl.design_version_id=v.design_version_id),'[]')) order by v.version desc) from app_private.design_versions v where v.design_id=d.design_id),'[]'),
    'collaboration','[]'::jsonb) into result;
  return result;
end;
$$;
revoke all on function app_private.staff_customer_design_read(text,uuid,uuid) from public,anon,authenticated,service_role;
grant execute on function app_private.staff_customer_design_read(text,uuid,uuid) to weavelink_auth;
