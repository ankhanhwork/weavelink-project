-- Task 3, owner decision (Cách 1): Sales chooses the fabric, fabric colour and print method of a Dony design,
-- so the Customer approves the exact garment and ordering can check the colour like a self-design.

create or replace function app_private.staff_design_options(p_product_version_id uuid) returns jsonb
language sql stable security definer set search_path='' as $$
  -- Fabric composition, colour lightness, method rules and overrides let the Staff page apply the shared print rules (print-rules.ts).
  select jsonb_build_object(
    'materials',coalesce((select jsonb_agg(jsonb_build_object('label',pm.material_label_snapshot,'cotton_pct',mp.cotton_pct,'polyester_pct',mp.polyester_pct,
      'colors',coalesce((select jsonb_agg(jsonb_build_object('name',fc.name,'light',fc.is_light) order by fc.name) from app_private.product_material_colors x join app_private.fabric_colors fc using(color_id)
        where x.product_version_id=pm.product_version_id and x.material_profile_id=pm.material_profile_id),'[]')) order by pm.material_label_snapshot)
      from app_private.product_materials pm join app_private.material_profiles mp using(material_profile_id) where pm.product_version_id=p_product_version_id),'[]'),
    'methods',coalesce((select jsonb_agg(jsonb_build_object('id',m.print_method_id,'name',m.name,'code',m.code,'min_cotton_pct',m.min_cotton_pct,'min_polyester_pct',m.min_polyester_pct,'light_only',m.light_only,'max_colors',m.max_colors,'gradient_support',m.gradient_support,'recommended_min_qty',m.recommended_min_qty,'recommended_max_qty',m.recommended_max_qty,'sides',s.sides) order by m.name)
      from app_private.print_methods m join (select o.print_method_id,jsonb_agg(distinct o.option_value) sides from app_private.product_options o
        where o.product_version_id=p_product_version_id and o.option_type='PrintSide' and o.print_method_id is not null group by o.print_method_id) s using(print_method_id)),'[]'),
    'overrides',coalesce((select jsonb_agg(jsonb_build_object('material',pm.material_label_snapshot,'method_id',o.print_method_id,'allowed',o.allowed,'reason',o.reason))
      from app_private.material_print_overrides o join app_private.product_materials pm on pm.material_profile_id=o.material_profile_id and pm.product_version_id=p_product_version_id),'[]'))
$$;
revoke all on function app_private.staff_design_options(uuid) from public,anon,authenticated,service_role;

drop function app_private.staff_design_workspace(text,text,uuid,uuid,uuid,bigint,uuid,text,numeric,numeric,numeric,numeric,text,uuid);
create function app_private.staff_design_workspace(p_token text, p_action text, p_lead_id uuid DEFAULT NULL::uuid, p_request_id uuid DEFAULT NULL::uuid, p_design_id uuid DEFAULT NULL::uuid, p_expected_version bigint DEFAULT NULL::bigint, p_asset_id uuid DEFAULT NULL::uuid, p_side text DEFAULT NULL::text, p_x numeric DEFAULT NULL::numeric, p_y numeric DEFAULT NULL::numeric, p_width numeric DEFAULT NULL::numeric, p_height numeric DEFAULT NULL::numeric, p_note text DEFAULT NULL::text, p_key uuid DEFAULT NULL::uuid, p_material text DEFAULT NULL::text, p_color text DEFAULT NULL::text, p_print_method uuid DEFAULT NULL::uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare ident record; staff_id uuid; lead app_private.sales_consultations; req app_private.design_requests; d app_private.designs; v app_private.design_versions; new_version integer; event_id uuid; request_payload jsonb; prior record; out jsonb;
begin
  select * into ident from app_private.resolve_session(p_token,'Staff');
  if ident.user_id is null or ident.capability not in ('Sales','SalesAdmin') then raise exception 'AUTHENTICATION_REQUIRED' using errcode='28000'; end if;
  select staff_account_id into staff_id from app_private.staff_accounts where user_id=ident.user_id and status='Active' and roles && array['Sales','SalesAdmin']::text[];
  if not found then raise exception 'FORBIDDEN' using errcode='42501'; end if;
  if p_action='resolve' then
    select * into lead from app_private.sales_consultations where consultation_id=p_lead_id and (ident.capability='SalesAdmin' or owner_staff_id=staff_id);
    if not found then raise exception 'NOT_FOUND' using errcode='P0002'; end if;
    select * into req from app_private.design_requests where design_request_id=p_request_id and customer_id=lead.customer_id and state in ('Assigned','InProgress');
    if not found then raise exception 'NOT_FOUND' using errcode='P0002'; end if;
    select * into d from app_private.designs where source_design_request_id=req.design_request_id;
    return jsonb_build_object('lead_id',lead.consultation_id,'customer_id',lead.customer_id,'customer_model',lead.customer_model,'request_id',req.design_request_id,'request_state',req.state,'request_version',req.version,'requirements',req.requirements,'design_id',d.design_id,'current_version',d.current_version,'shared_version',d.shared_version,'design_status',d.status,'options',app_private.staff_design_options(req.product_version_id));
  end if;
  if p_action='asset' then
    select * into d from app_private.designs where design_id=p_design_id;
    if not found then raise exception 'NOT_FOUND' using errcode='P0002'; end if;
    select * into req from app_private.design_requests where design_request_id=d.source_design_request_id;
    select * into lead from app_private.sales_consultations where customer_id=req.customer_id and (ident.capability='SalesAdmin' or owner_staff_id=staff_id);
    if not found or not exists(select 1 from app_private.design_placements pl join app_private.design_versions v using(design_version_id) where v.design_id=d.design_id and pl.asset_id=p_asset_id) then raise exception 'NOT_FOUND' using errcode='P0002'; end if;
    return (select jsonb_build_object('storage_key',storage_key,'size_bytes',size_bytes,'mime_type',mime_type) from app_private.assets where asset_id=p_asset_id);
  end if;  if p_action='load' then
    select * into d from app_private.designs where design_id=p_design_id;
    if not found then raise exception 'NOT_FOUND' using errcode='P0002'; end if;
    select * into req from app_private.design_requests where design_request_id=d.source_design_request_id;
    select * into lead from app_private.sales_consultations where customer_id=req.customer_id and (ident.capability='SalesAdmin' or owner_staff_id=staff_id);
    if not found then raise exception 'NOT_FOUND' using errcode='P0002'; end if;
    return jsonb_build_object('design_id',d.design_id,'request_id',req.design_request_id,'request_state',req.state,'request_version',req.version,'requirements',req.requirements,'status',d.status,'current_version',d.current_version,'shared_version',d.shared_version,
      'versions',coalesce((select jsonb_agg(jsonb_build_object('design_version_id',v.design_version_id,'version',v.version,'source',v.source,'review_state',v.review_state,'change_note',v.change_note,'created_at',v.created_at,'assets',coalesce((select jsonb_agg(jsonb_build_object('asset_id',a.asset_id,'side',pl.side) order by pl.placement_id) from app_private.design_placements pl join app_private.assets a using(asset_id) where pl.design_version_id=v.design_version_id),'[]')) order by v.version desc) from app_private.design_versions v where v.design_id=d.design_id),'[]'));
  end if;
  if p_action not in ('create_version','share') or p_key is null then raise exception 'INVALID_ACTION' using errcode='22023'; end if;
  request_payload:=jsonb_build_object('action',p_action,'lead_id',p_lead_id,'request_id',p_request_id,'design_id',p_design_id,'expected_version',p_expected_version,'asset_id',p_asset_id,'side',p_side,'x',p_x,'y',p_y,'width',p_width,'height',p_height,'note',p_note,'material',p_material,'color',p_color,'print_method',p_print_method);
  perform pg_advisory_xact_lock(hashtextextended(ident.user_id::text||':'||p_key::text,0));
  select m.payload=request_payload as same,m.result into prior from app_private.design_mutations m where m.actor_id=ident.user_id and m.key=p_key;
  if found then if not prior.same then raise exception 'KEY_CONFLICT' using errcode='23505'; end if; return prior.result; end if;
  if p_action='create_version' then
    select * into lead from app_private.sales_consultations where consultation_id=p_lead_id and (ident.capability='SalesAdmin' or owner_staff_id=staff_id) for update;
    if not found then raise exception 'NOT_FOUND' using errcode='P0002'; end if;
    select * into req from app_private.design_requests where design_request_id=p_request_id and customer_id=lead.customer_id for update;
    if not found or req.state not in ('Assigned','InProgress') then raise exception 'REQUEST_CONFLICT' using errcode='40001'; end if;
    if p_side not in ('Front','Back') or p_note is null or char_length(btrim(p_note)) not between 1 and 500 or p_x<0 or p_y<0 or p_width<=0 or p_height<=0 then raise exception 'INVALID_GEOMETRY' using errcode='22023'; end if;
    if not exists(select 1 from app_private.assets a where a.asset_id=p_asset_id and a.ownership='Dony' and a.scan_status='Safe' and a.mime_type in ('PNG','JPEG','WebP') and a.size_bytes<=10485760) then raise exception 'INVALID_ASSET' using errcode='22023'; end if;
    if not exists(select 1 from app_private.print_areas a where a.product_version_id=req.product_version_id and a.side=p_side and p_x+p_width<=a.width_mm and p_y+p_height<=a.height_mm)
      or exists(select 1 from app_private.product_sizes s where s.product_version_id=req.product_version_id and not exists(select 1 from app_private.print_areas a where a.product_version_id=s.product_version_id and a.size_label=s.size_label and a.side=p_side and p_x+p_width<=a.width_mm and p_y+p_height<=a.height_mm)) then raise exception 'INVALID_GEOMETRY' using errcode='22023'; end if;
    -- The chosen fabric, its colour and a print method offered on this side must all belong to the request's product version.
    if not exists(select 1 from app_private.product_materials pm where pm.product_version_id=req.product_version_id and pm.material_label_snapshot=p_material)
      or (exists(select 1 from app_private.product_material_colors x join app_private.product_materials pm on pm.product_version_id=x.product_version_id and pm.material_profile_id=x.material_profile_id where x.product_version_id=req.product_version_id and pm.material_label_snapshot=p_material)
        and not exists(select 1 from app_private.product_material_colors x join app_private.product_materials pm on pm.product_version_id=x.product_version_id and pm.material_profile_id=x.material_profile_id join app_private.fabric_colors fc using(color_id) where x.product_version_id=req.product_version_id and pm.material_label_snapshot=p_material and fc.name=p_color))
      or (p_color is not null and not exists(select 1 from app_private.product_material_colors x join app_private.product_materials pm on pm.product_version_id=x.product_version_id and pm.material_profile_id=x.material_profile_id join app_private.fabric_colors fc using(color_id) where x.product_version_id=req.product_version_id and pm.material_label_snapshot=p_material and fc.name=p_color))
      or not exists(select 1 from app_private.product_options o where o.product_version_id=req.product_version_id and o.option_type='PrintSide' and o.option_value=p_side and o.print_method_id=p_print_method) then raise exception 'INVALID_OPTIONS' using errcode='22023'; end if;
    select * into d from app_private.designs where source_design_request_id=req.design_request_id for update;
    if not found then
      if coalesce(p_expected_version,0)<>0 then raise exception 'VERSION_CONFLICT' using errcode='40001'; end if;
      insert into app_private.designs(customer_id,product_id,source_design_request_id,status,current_version) values(req.customer_id,req.product_id,req.design_request_id,'Draft',1) returning * into d;
      new_version:=1;
    else
      if d.current_version<>p_expected_version then raise exception 'VERSION_CONFLICT' using errcode='40001'; end if;
      new_version:=d.current_version+1;
      update app_private.designs set current_version=new_version,updated_at=now() where design_id=d.design_id returning * into d;
    end if;
    insert into app_private.design_versions(design_id,version,product_version_id,source,review_state,uploader_user_id,original_channel,change_note,configuration_json)
      values(d.design_id,new_version,req.product_version_id,'DonyDesign','Draft',ident.user_id,'Website',btrim(p_note),jsonb_build_object('material',p_material,'color',p_color,'print_method',p_print_method)) returning * into v;
    insert into app_private.design_placements(design_version_id,asset_id,side,x_mm,y_mm,width_mm,height_mm,processing_method) values(v.design_version_id,p_asset_id,p_side,p_x,p_y,p_width,p_height,'Original');
    if req.state='Assigned' then update app_private.design_requests set state='InProgress',version=version+1,updated_at=now() where design_request_id=req.design_request_id; end if;
    out:=jsonb_build_object('design_id',d.design_id,'design_version_id',v.design_version_id,'version',new_version,'review_state','Draft');
  else
    select * into d from app_private.designs where design_id=p_design_id for update;
    if not found then raise exception 'NOT_FOUND' using errcode='P0002'; end if;
    select * into req from app_private.design_requests where design_request_id=d.source_design_request_id for update;
    select * into lead from app_private.sales_consultations where customer_id=req.customer_id and (ident.capability='SalesAdmin' or owner_staff_id=staff_id);
    if not found then raise exception 'NOT_FOUND' using errcode='P0002'; end if;
    if d.current_version<>p_expected_version or d.source_design_request_id<>p_request_id then raise exception 'VERSION_CONFLICT' using errcode='40001'; end if;
    select * into v from app_private.design_versions where design_id=d.design_id and version=d.current_version for update;
    if not found or v.review_state<>'Draft' or v.source not in ('DonyDesign','DonyTechnicalAdjustment') then raise exception 'REQUEST_CONFLICT' using errcode='40001'; end if;
    if d.shared_version is not null then update app_private.design_versions set review_state='Superseded' where design_id=d.design_id and version=d.shared_version and review_state in ('SharedForReview','Approved'); end if;
    update app_private.design_versions set review_state='SharedForReview' where design_version_id=v.design_version_id;
    update app_private.designs set shared_version=d.current_version,status='ProofDelivered',updated_at=now() where design_id=d.design_id;
    event_id:=gen_random_uuid();
    insert into app_private.outbox_events(outbox_event_id,source_module,source_entity_type,source_entity_id,event_type,payload_json) values(event_id,'MFG-05','DesignVersion',v.design_version_id,'DesignVersionShared',jsonb_build_object('design_id',d.design_id,'design_version_id',v.design_version_id));
    insert into app_private.notifications(recipient_user_id,source_event_id,type,title,body,target_route) values(req.customer_id,event_id,'DesignVersionShared','A design version is ready to review','Open your design request to review the shared version.','/design-requests/'||req.design_request_id::text);
    out:=jsonb_build_object('design_id',d.design_id,'design_version_id',v.design_version_id,'version',d.current_version,'review_state','SharedForReview');
  end if;
  insert into app_private.design_mutations(actor_id,key,payload,result) values(ident.user_id,p_key,request_payload,out);
  return out;
end $function$;
revoke all on function app_private.staff_design_workspace(text,text,uuid,uuid,uuid,bigint,uuid,text,numeric,numeric,numeric,numeric,text,uuid,text,text,uuid) from public,anon,authenticated,service_role;
grant execute on function app_private.staff_design_workspace(text,text,uuid,uuid,uuid,bigint,uuid,text,numeric,numeric,numeric,numeric,text,uuid,text,text,uuid) to weavelink_auth;

-- The existing-design read also returns the choices and each version's fabric, colour and print method.
CREATE OR REPLACE FUNCTION app_private.staff_customer_design_read(p_token text, p_design_id uuid, p_asset_id uuid DEFAULT NULL::uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare ident record; staff_id uuid; d app_private.designs; req app_private.design_requests; allowed boolean; has_request boolean; result jsonb;
begin
  select * into ident from app_private.resolve_session(p_token,'Staff');
  if ident.user_id is null or ident.capability not in ('Sales','SalesAdmin') then raise exception 'AUTHENTICATION_REQUIRED' using errcode='28000'; end if;
  select staff_account_id into staff_id from app_private.staff_accounts where user_id=ident.user_id and status='Active' and roles && array['Sales','SalesAdmin']::text[];
  if not found then raise exception 'FORBIDDEN' using errcode='42501'; end if;
  select * into d from app_private.designs where design_id=p_design_id;
  if not found then raise exception 'NOT_FOUND' using errcode='P0002'; end if;
  select * into req from app_private.design_requests where design_request_id=d.source_design_request_id; has_request:=found;
  select exists(select 1 from app_private.sales_consultations c where c.customer_id=d.customer_id and c.customer_model is not null and c.pipeline_stage not in ('CLOSED_WON','CLOSED_LOST') and (ident.capability='SalesAdmin' or c.owner_staff_id=staff_id)) into allowed;
  if not allowed or (d.source_design_request_id is not null and (not has_request or req.state not in ('Assigned','InProgress','Delivered'))) then raise exception 'NOT_FOUND' using errcode='P0002'; end if;
  if p_asset_id is not null then
    select jsonb_build_object('storage_key',a.storage_key,'size_bytes',a.size_bytes,'mime_type',a.mime_type) into result from app_private.assets a
     where a.asset_id=p_asset_id and (
       exists(select 1 from app_private.design_placements pl join app_private.design_versions v using(design_version_id) where v.design_id=d.design_id and pl.asset_id=p_asset_id)
       or exists(select 1 from app_private.design_feedback f join app_private.design_versions v using(design_version_id) where v.design_id=d.design_id and p_asset_id=any(f.attachment_ids)));
    if result is null then raise exception 'NOT_FOUND' using errcode='P0002'; end if;
    return result;
  end if;
  select jsonb_build_object('design_id',d.design_id,'lead_id',(select c.consultation_id from app_private.sales_consultations c where c.customer_id=d.customer_id and (ident.capability='SalesAdmin' or c.owner_staff_id=staff_id) order by c.updated_at desc limit 1),
    'customer_id',d.customer_id,'product_id',d.product_id,'request_id',req.design_request_id,'request_state',req.state,'request_version',req.version,'requirements',req.requirements,'status',d.status,'current_version',d.current_version,'shared_version',d.shared_version,
    'options',case when has_request then app_private.staff_design_options(req.product_version_id) end,
    'versions',coalesce((select jsonb_agg(jsonb_build_object('design_version_id',v.design_version_id,'version',v.version,'source',v.source,'review_state',v.review_state,'change_note',v.change_note,'original_channel',v.original_channel,'created_at',v.created_at,
      'configuration',jsonb_build_object('material',v.configuration_json->>'material','color',v.configuration_json->>'color','print_method',v.configuration_json->>'print_method','print_method_name',(select m.name from app_private.print_methods m where m.print_method_id::text=v.configuration_json->>'print_method')),
      'confirmation',(select jsonb_build_object('confirmed_by_user_id',c.confirmed_by_user_id,'confirmed_at',c.confirmed_at,'original_channel',c.original_channel,'staff_note',c.staff_note,'sales_interaction_id',c.sales_interaction_id) from app_private.customer_provided_confirmations c where c.design_version_id=v.design_version_id),'assets',coalesce((select jsonb_agg(jsonb_build_object('asset_id',pl.asset_id,'side',pl.side) order by pl.placement_id) from app_private.design_placements pl where pl.design_version_id=v.design_version_id),'[]')) order by v.version desc) from app_private.design_versions v where v.design_id=d.design_id),'[]'),
    'collaboration',(select coalesce(jsonb_agg(jsonb_build_object('design_version_id',v.design_version_id,'feedback',(select to_jsonb(f) from app_private.design_feedback f where f.design_version_id=v.design_version_id),'replies',coalesce((select jsonb_agg(jsonb_build_object('staff_reply_id',s.staff_reply_id,'reply_text',s.reply_text,'created_at',s.created_at) order by s.created_at) from app_private.staff_replies s where s.design_version_id=v.design_version_id),'[]')) order by v.version desc),'[]') from app_private.design_versions v where v.design_id=d.design_id)) into result;
  return result;
end;
$function$;
