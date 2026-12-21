-- Owner decision 2026-12-20: Staff can record that the agreed design prints on both sides.
create or replace function app_private.staff_publish_final_design(p_token text,p_lead_id uuid,p_request_id uuid,p_expected_version bigint,
  p_front uuid,p_back uuid,p_logo uuid,p_side text,
  p_note text,p_key uuid,p_material text,p_color text,p_print_method uuid,p_extras uuid[])
returns jsonb language plpgsql security definer set search_path='' as $$
declare sides text[]:=case when p_side='Both' then array['Front','Back'] else array[p_side] end; ident record; staff_id uuid; lead app_private.sales_consultations; req app_private.design_requests; d app_private.designs; v app_private.design_versions; out jsonb; event_id uuid; area record;
begin
  select * into ident from app_private.resolve_session(p_token,'Staff');
  if ident.user_id is null or ident.capability not in ('Sales','SalesAdmin') then raise exception 'AUTHENTICATION_REQUIRED' using errcode='28000'; end if;
  select staff_account_id into staff_id from app_private.staff_accounts where user_id=ident.user_id and status='Active' and roles && array['Sales','SalesAdmin']::text[];
  if not found then raise exception 'FORBIDDEN' using errcode='42501'; end if;
  select * into lead from app_private.sales_consultations where consultation_id=p_lead_id and (ident.capability='SalesAdmin' or owner_staff_id=staff_id) for update;
  if not found then raise exception 'NOT_FOUND' using errcode='P0002'; end if;
  select * into req from app_private.design_requests where design_request_id=p_request_id and customer_id=lead.customer_id for update;
  if not found then raise exception 'NOT_FOUND' using errcode='P0002'; end if;
  -- A replay must return before the request is reopened below.
  select m.result into out from app_private.design_mutations m where m.actor_id=ident.user_id and m.key=p_key;
  if found then return out||jsonb_build_object('review_state','Approved'); end if;
  if cardinality(p_extras)>5 or exists(select 1 from unnest(p_extras) as e(id) where not exists(select 1 from app_private.assets a where a.asset_id=e.id and a.ownership='Dony' and a.scan_status='Safe' and a.mime_type in ('PNG','JPEG','WebP','PDF')))
    or exists(select 1 from unnest(array[p_front,p_back]) as f(id) where f.id is not null
      and not exists(select 1 from app_private.assets a where a.asset_id=f.id and a.ownership='Dony' and a.scan_status='Safe' and a.mime_type in ('PNG','JPEG','WebP')))
    or p_front is null then raise exception 'INVALID_ASSET' using errcode='22023'; end if;
  -- Positions and sizes live in the technical drawing, so the stored placement is the print area every size has on that side.
  select min(a.width_mm) as width,min(a.height_mm) as height into area from app_private.print_areas a where a.product_version_id=req.product_version_id and a.side=sides[1];
  -- Staff may replace a wrongly uploaded final design. Earlier versions stay, so placed orders keep theirs.
  if req.state='Delivered' then update app_private.design_requests set state='InProgress',version=version+1,updated_at=now() where design_request_id=req.design_request_id; end if;
  out:=app_private.staff_design_workspace(p_token,'create_version',p_lead_id,p_request_id,null,p_expected_version,p_logo,sides[1],0,0,area.width,area.height,p_note,p_key,p_material,p_color,p_print_method);
  select * into v from app_private.design_versions where design_version_id=(out->>'design_version_id')::uuid for update;
  select * into d from app_private.designs where design_id=v.design_id for update;
  -- Both sides: the same artwork is also placed on the back, so the order is priced for two print sides.
  if p_side='Both' then
    select min(a.width_mm) as width,min(a.height_mm) as height into area from app_private.print_areas a where a.product_version_id=req.product_version_id and a.side='Back';
    if area.width is null then raise exception 'PRINT_SIDE_NOT_AVAILABLE' using errcode='22023'; end if;
    insert into app_private.design_placements(design_version_id,asset_id,side,x_mm,y_mm,width_mm,height_mm,processing_method) values(v.design_version_id,p_logo,'Back',0,0,area.width,area.height,'Original');
  end if;
  insert into app_private.design_version_mockups(design_version_id,asset_id,back_asset_id,extra_asset_ids) values(v.design_version_id,p_front,p_back,coalesce(p_extras,'{}'));
  update app_private.design_versions set review_state='Approved' where design_version_id=v.design_version_id;
  update app_private.designs set shared_version=v.version,status='Delivered',updated_at=now() where design_id=d.design_id;
  update app_private.design_requests set state='Delivered',version=version+1,updated_at=now() where design_request_id=req.design_request_id;
  event_id:=gen_random_uuid();
  insert into app_private.outbox_events(outbox_event_id,source_module,source_entity_type,source_entity_id,event_type,payload_json) values(event_id,'MFG-05','DesignVersion',v.design_version_id,'DesignVersionShared',jsonb_build_object('design_id',d.design_id,'design_version_id',v.design_version_id));
  insert into app_private.notifications(recipient_user_id,source_event_id,type,title,body,target_route) values(req.customer_id,event_id,'DesignVersionShared','Your final design is ready','Your agreed design is now in My designs.','/design-requests/'||req.design_request_id::text);
  return out||jsonb_build_object('review_state','Approved');
end $$;

-- Sides are always reported Front first, the order the order form uses.
create or replace function app_private.design_version_spec(p_design_version_id uuid)
returns jsonb language sql stable security definer set search_path='' as $$
  select jsonb_build_object('material',v.configuration_json->>'material','color',v.configuration_json->>'color',
    'print_method',(select m.name from app_private.print_methods m where m.print_method_id::text=v.configuration_json->>'print_method'),
    'sides',coalesce((select jsonb_agg(distinct p.side order by p.side desc) from app_private.design_placements p where p.design_version_id=v.design_version_id),'[]'))
  from app_private.design_versions v join app_private.designs d using(design_id)
  where v.design_version_id=p_design_version_id
    and (current_setting('app.order_role',true) in ('Sales','SalesAdmin')
      or d.customer_id::text in (current_setting('app.order_actor',true),current_setting('app.design_customer',true)));
$$;
