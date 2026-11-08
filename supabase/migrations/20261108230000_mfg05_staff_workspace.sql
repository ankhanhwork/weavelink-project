alter table app_private.designs add column if not exists shared_version integer;
create unique index if not exists design_request_single_design on app_private.designs(source_design_request_id) where source_design_request_id is not null;
grant update(shared_version) on app_private.designs to weavelink_design;

create or replace function app_private.guard_design_content() returns trigger language plpgsql security invoker set search_path='' as $$
begin
  if TG_OP='UPDATE' and TG_TABLE_NAME='design_versions' and old.review_state in ('Draft','SharedForReview','Approved')
    and new.review_state in ('SharedForReview','Approved','Superseded') and new.review_state<>old.review_state
    and (to_jsonb(new)-'review_state')=(to_jsonb(old)-'review_state') then return new; end if;
  if TG_OP='INSERT' and TG_TABLE_NAME='design_placements' then
    if exists(select 1 from app_private.design_versions v where v.design_version_id=new.design_version_id and v.creation_tx=txid_current()) then return new; end if;
  end if;
  raise exception 'IMMUTABLE_DESIGN_CONTENT' using errcode='23514';
end $$;
revoke all on function app_private.guard_design_content() from public,anon,authenticated,service_role;

create or replace function app_private.guard_self_design_version() returns trigger language plpgsql security invoker set search_path='' as $$
begin
  if new.customer_id is distinct from old.customer_id or new.product_id is distinct from old.product_id or new.source_design_request_id is distinct from old.source_design_request_id
    or not (new.current_version=old.current_version+1 or new.current_version=old.current_version or (new.status='Delivered' and new.current_version=old.shared_version)) then
    raise exception 'INVALID_DESIGN_VERSION' using errcode='23514';
  end if;
  return new;
end $$;
revoke all on function app_private.guard_self_design_version() from public,anon,authenticated,service_role;

create or replace function app_private.review_shared_design(p_token text,p_design_id uuid,p_expected_version bigint,p_action text,p_feedback jsonb,p_key uuid)
returns jsonb language plpgsql security definer set search_path='' as $$
declare ident record; d app_private.designs; v app_private.design_versions; r app_private.design_requests; existing app_private.design_feedback; prior record; out jsonb; request_payload jsonb;
begin
  select * into ident from app_private.resolve_session(p_token,'Customer');
  if ident.user_id is null or ident.capability<>'Customer' then raise exception 'AUTHENTICATION_REQUIRED' using errcode='28000'; end if;
  if p_key is null or p_action not in ('approve','revision') then raise exception 'INVALID_INPUT' using errcode='22023'; end if;
  perform pg_advisory_xact_lock(hashtextextended(ident.user_id::text||':'||p_key::text,0));
  request_payload:=jsonb_build_object('design_id',p_design_id,'expected_version',p_expected_version,'action',p_action,'feedback',coalesce(p_feedback,'{}'));
  select m.payload=request_payload as same,m.result into prior from app_private.design_mutations m where m.actor_id=ident.user_id and m.key=p_key;
  if found then if not prior.same then raise exception 'KEY_CONFLICT' using errcode='23505'; end if; return prior.result; end if;
  select * into d from app_private.designs where design_id=p_design_id and customer_id=ident.user_id for update;
  if not found then raise exception 'NOT_FOUND' using errcode='P0002'; end if;
  select * into v from app_private.design_versions where design_id=d.design_id and version=d.shared_version for update;
  if not found or d.shared_version is null or d.shared_version<>p_expected_version or d.status<>'ProofDelivered' or v.review_state<>'SharedForReview' or v.source not in ('DonyDesign','DonyTechnicalAdjustment') then raise exception 'REVIEW_CONFLICT' using errcode='40001'; end if;
  select * into existing from app_private.design_feedback where design_version_id=v.design_version_id;
  if found then raise exception 'REVIEW_CONFLICT' using errcode='40001'; end if;
  select * into r from app_private.design_requests where design_request_id=d.source_design_request_id for update;
  if d.source_design_request_id is not null and (not found or r.state<>'InProgress') then raise exception 'REQUEST_CONFLICT' using errcode='40001'; end if;
  if p_action='approve' then
    if p_feedback<>'{}'::jsonb then raise exception 'INVALID_INPUT' using errcode='22023'; end if;
    insert into app_private.customer_approvals(design_version_id,customer_id,request_version,idempotency_key) values(v.design_version_id,ident.user_id,p_expected_version,p_key);
    update app_private.design_versions set review_state='Approved' where design_version_id=v.design_version_id;
    update app_private.designs set current_version=shared_version,status='Delivered',updated_at=now() where design_id=d.design_id;
    if d.source_design_request_id is not null then update app_private.design_requests set state='Delivered',version=version+1,updated_at=now() where design_request_id=r.design_request_id; end if;
    out:=jsonb_build_object('design_id',d.design_id,'design_version_id',v.design_version_id,'status','Delivered','decision','Approved');
  else
    if jsonb_typeof(p_feedback)<>'object' or (p_feedback-ARRAY['change_request_text','preferred_colour','additional_notes'])<>'{}'::jsonb then raise exception 'INVALID_INPUT' using errcode='22023'; end if;
    insert into app_private.design_feedback(design_version_id,author_user_id,decision,change_request_text,preferred_colour,additional_notes,idempotency_key)
      values(v.design_version_id,ident.user_id,'RevisionRequested',btrim(p_feedback->>'change_request_text'),nullif(btrim(p_feedback->>'preferred_colour'),''),nullif(btrim(p_feedback->>'additional_notes'),''),p_key);
    out:=jsonb_build_object('design_id',d.design_id,'design_version_id',v.design_version_id,'status','ProofDelivered','decision','RevisionRequested');
  end if;
  insert into app_private.outbox_events(source_module,source_entity_type,source_entity_id,event_type,payload_json) values('MFG-05','DesignVersion',v.design_version_id,case when p_action='approve' then 'CustomerApprovalRecorded' else 'DesignFeedbackReceived' end,jsonb_build_object('design_id',d.design_id,'design_version_id',v.design_version_id));
  insert into app_private.design_mutations(actor_id,key,payload,result) values(ident.user_id,p_key,request_payload,out);
  return out;
end $$;
revoke all on function app_private.review_shared_design(text,uuid,bigint,text,jsonb,uuid) from public,anon,authenticated,service_role;
grant execute on function app_private.review_shared_design(text,uuid,bigint,text,jsonb,uuid) to weavelink_design;

create or replace function app_private.register_staff_design_assets(p_token text,p_assets jsonb)
returns jsonb language plpgsql security definer set search_path='' as $$
declare ident record; item jsonb; count_assets integer:=0; result jsonb:='[]'::jsonb; aid uuid; mime text; size_bytes bigint; object_key text; ext text;
begin
  select * into ident from app_private.resolve_session(p_token,'Staff');
  if ident.user_id is null or ident.capability not in ('Sales','SalesAdmin') or not exists(select 1 from app_private.staff_accounts where user_id=ident.user_id and status='Active' and role in ('Sales','SalesAdmin')) then raise exception 'FORBIDDEN' using errcode='42501'; end if;
  if jsonb_typeof(p_assets)<>'array' or jsonb_array_length(p_assets)<1 or jsonb_array_length(p_assets)>5 then raise exception 'INVALID_ASSETS' using errcode='22023'; end if;
  for item in select value from jsonb_array_elements(p_assets) loop
    aid:=(item->>'id')::uuid; mime:=item->>'mime'; size_bytes:=(item->>'size')::bigint; object_key:=item->>'key';
    ext:=case mime when 'PNG' then 'png' when 'JPEG' then 'jpg' when 'WebP' then 'webp' else null end;
    if ext is null or size_bytes not between 1 and 10485760 or object_key<>'design-images/'||aid::text||'.'||ext then raise exception 'INVALID_ASSETS' using errcode='22023'; end if;
    insert into app_private.assets(asset_id,ownership,mime_type,scan_status,storage_key,size_bytes) values(aid,'Dony',mime,'Safe',object_key,size_bytes);
    result:=result||jsonb_build_array(jsonb_build_object('asset_id',aid,'storage_key',object_key));count_assets:=count_assets+1;
  end loop;
  if count_assets<>(select count(distinct (value->>'id')::uuid) from jsonb_array_elements(p_assets)) then raise exception 'INVALID_ASSETS' using errcode='22023'; end if;
  return result;
end $$;
revoke all on function app_private.register_staff_design_assets(text,jsonb) from public,anon,authenticated,service_role;
grant execute on function app_private.register_staff_design_assets(text,jsonb) to weavelink_auth;

create or replace function app_private.staff_design_workspace(p_token text,p_action text,p_lead_id uuid default null,p_request_id uuid default null,p_design_id uuid default null,p_expected_version bigint default null,p_asset_id uuid default null,p_side text default null,p_x numeric default null,p_y numeric default null,p_width numeric default null,p_height numeric default null,p_note text default null,p_key uuid default null)
returns jsonb language plpgsql security definer set search_path='' as $$
declare ident record; staff_id uuid; lead app_private.sales_consultations; req app_private.design_requests; d app_private.designs; v app_private.design_versions; p_version app_private.product_versions; material text; method_id uuid; new_version integer; event_id uuid; request_payload jsonb; prior record; out jsonb;
begin
  select * into ident from app_private.resolve_session(p_token,'Staff');
  if ident.user_id is null or ident.capability not in ('Sales','SalesAdmin') then raise exception 'AUTHENTICATION_REQUIRED' using errcode='28000'; end if;
  select staff_account_id into staff_id from app_private.staff_accounts where user_id=ident.user_id and status='Active' and role in ('Sales','SalesAdmin');
  if not found then raise exception 'FORBIDDEN' using errcode='42501'; end if;
  if p_action='resolve' then
    select * into lead from app_private.sales_consultations where consultation_id=p_lead_id and (ident.capability='SalesAdmin' or owner_staff_id=staff_id);
    if not found then raise exception 'NOT_FOUND' using errcode='P0002'; end if;
    select * into req from app_private.design_requests where design_request_id=p_request_id and customer_id=lead.customer_id and state in ('Assigned','InProgress');
    if not found then raise exception 'NOT_FOUND' using errcode='P0002'; end if;
    select * into d from app_private.designs where source_design_request_id=req.design_request_id;
    return jsonb_build_object('lead_id',lead.consultation_id,'customer_id',lead.customer_id,'customer_model',lead.customer_model,'request_id',req.design_request_id,'request_state',req.state,'request_version',req.version,'requirements',req.requirements,'design_id',d.design_id,'current_version',d.current_version,'shared_version',d.shared_version,'design_status',d.status);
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
  request_payload:=jsonb_build_object('action',p_action,'lead_id',p_lead_id,'request_id',p_request_id,'design_id',p_design_id,'expected_version',p_expected_version,'asset_id',p_asset_id,'side',p_side,'x',p_x,'y',p_y,'width',p_width,'height',p_height,'note',p_note);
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
    select material_label_snapshot into material from app_private.product_materials where product_version_id=req.product_version_id order by material_label_snapshot limit 1;
    select print_method_id into method_id from app_private.product_options where product_version_id=req.product_version_id and option_type='PrintMethod' order by option_value limit 1;
    if material is null or method_id is null then raise exception 'PRODUCT_RULES_UNAVAILABLE' using errcode='22023'; end if;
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
      values(d.design_id,new_version,req.product_version_id,'DonyDesign','Draft',ident.user_id,'Website',btrim(p_note),jsonb_build_object('material',material,'print_method',method_id)) returning * into v;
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
end $$;
revoke all on function app_private.staff_design_workspace(text,text,uuid,uuid,uuid,bigint,uuid,text,numeric,numeric,numeric,numeric,text,uuid) from public,anon,authenticated,service_role;
grant execute on function app_private.staff_design_workspace(text,text,uuid,uuid,uuid,bigint,uuid,text,numeric,numeric,numeric,numeric,text,uuid) to weavelink_auth;

