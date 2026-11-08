create or replace function app_private.staff_customer_design_action(p_token text,p_action text,p_payload jsonb,p_key uuid)
returns jsonb language plpgsql security definer set search_path='' as $$
declare ident record; staff_id uuid; lead app_private.sales_consultations; d app_private.designs; base app_private.design_versions; v app_private.design_versions; channel text; note text; side text; x numeric; y numeric; w numeric; h numeric; aid uuid; product_version uuid; material_id uuid; method_id uuid; ver integer; interaction uuid; at_time timestamptz; prior record; payload jsonb; out jsonb;
begin
  select * into ident from app_private.resolve_session(p_token,'Staff');
  if ident.user_id is null or ident.capability not in ('Sales','SalesAdmin') then raise exception 'AUTHENTICATION_REQUIRED' using errcode='28000'; end if;
  select staff_account_id into staff_id from app_private.staff_accounts where user_id=ident.user_id and status='Active' and role in ('Sales','SalesAdmin');
  if not found then raise exception 'FORBIDDEN' using errcode='42501'; end if;
  if p_action not in ('import','technical_adjustment','confirm_import') or jsonb_typeof(p_payload)<>'object' or p_key is null then raise exception 'INVALID_INPUT' using errcode='22023'; end if;
  perform pg_advisory_xact_lock(hashtextextended(ident.user_id::text||':'||p_key::text,0));
  payload:=jsonb_build_object('action',p_action,'data',p_payload);
  select m.payload=payload as same,m.result into prior from app_private.design_mutations m where m.actor_id=ident.user_id and m.key=p_key;
  if found then if not prior.same then raise exception 'KEY_CONFLICT' using errcode='23505'; end if; return prior.result; end if;
  select * into lead from app_private.sales_consultations where consultation_id=(p_payload->>'lead_id')::uuid and customer_model is not null and pipeline_stage not in ('CLOSED_WON','CLOSED_LOST') and (ident.capability='SalesAdmin' or owner_staff_id=staff_id) for update;
  if not found then raise exception 'NOT_FOUND' using errcode='P0002'; end if;
  if p_action='confirm_import' then
    select * into d from app_private.designs where design_id=(p_payload->>'design_id')::uuid and customer_id=lead.customer_id and source_design_request_id is null for update;
    if not found or d.current_version<>(p_payload->>'expected_version')::integer then raise exception 'VERSION_CONFLICT' using errcode='40001'; end if;
    select * into v from app_private.design_versions where design_version_id=(p_payload->>'design_version_id')::uuid and design_id=d.design_id for update;
    channel:=p_payload->>'channel'; note:=btrim(p_payload->>'note'); at_time:=(p_payload->>'confirmed_at')::timestamptz;
    if not found or v.source<>'CustomerProvidedImport' or v.review_state<>'Draft' or v.version<>d.current_version or channel not in ('Zalo','Email','Messenger','Phone','Meeting','Other') or note is null or char_length(note) not between 1 and 500 or at_time>now() then raise exception 'INVALID_CONFIRMATION' using errcode='22023'; end if;
    interaction:=nullif(p_payload->>'interaction_id','')::uuid;
    if interaction is not null and not exists(select 1 from app_private.sales_interactions where interaction_id=interaction and consultation_id=lead.consultation_id) then raise exception 'INVALID_INTERACTION' using errcode='22023'; end if;
    insert into app_private.customer_provided_confirmations(design_version_id,confirmed_by_user_id,confirmed_at,original_channel,staff_note,sales_interaction_id,idempotency_key) values(v.design_version_id,ident.user_id,at_time,channel,note,interaction,p_key);
    update app_private.design_versions set review_state='Approved' where design_version_id=v.design_version_id;
    update app_private.designs set status='Saved',updated_at=now() where design_id=d.design_id;
    out:=jsonb_build_object('design_id',d.design_id,'design_version_id',v.design_version_id,'status','Saved','confirmed_at',at_time);
  else
    aid:=(p_payload->>'asset_id')::uuid; side:=p_payload->>'side'; x:=(p_payload->>'x')::numeric; y:=(p_payload->>'y')::numeric; w:=(p_payload->>'width')::numeric; h:=(p_payload->>'height')::numeric; note:=nullif(btrim(p_payload->>'note'),'');
    if side not in ('Front','Back') or x<0 or y<0 or w<=0 or h<=0 or (p_action='technical_adjustment' and (note is null or char_length(note) not between 1 and 500)) or not exists(select 1 from app_private.assets where asset_id=aid and ownership='Dony' and scan_status='Safe' and mime_type in ('PNG','JPEG','WebP') and size_bytes between 1 and 10485760) then raise exception 'INVALID_ARTWORK' using errcode='22023'; end if;
    if p_action='import' then
      channel:=p_payload->>'channel'; product_version:=(p_payload->>'product_version_id')::uuid; material_id:=(p_payload->>'material_id')::uuid; method_id:=(p_payload->>'print_method_id')::uuid;
      if channel not in ('Zalo','Email','Messenger','Meeting','Other') or not exists(select 1 from app_private.product_versions pv join app_private.products p using(product_id) where pv.product_version_id=product_version and p.status='Published' and pv.version=p.current_version) or not exists(select 1 from app_private.product_materials where product_version_id=product_version and product_material_id=material_id) or not exists(select 1 from app_private.product_options where product_version_id=product_version and option_type='PrintSide' and option_value=side and print_method_id=method_id) then raise exception 'INVALID_PRODUCT_OPTIONS' using errcode='22023'; end if;
      if exists(select 1 from app_private.product_sizes s where s.product_version_id=product_version and not exists(select 1 from app_private.print_areas a where a.product_version_id=product_version and a.size_label=s.size_label and a.side=side and x+w<=a.width_mm and y+h<=a.height_mm)) then raise exception 'INVALID_GEOMETRY' using errcode='22023'; end if;
      insert into app_private.designs(customer_id,product_id,status,current_version) select lead.customer_id,p.product_id,'Draft',1 from app_private.products p where p.product_id=(select product_id from app_private.product_versions where product_version_id=product_version) returning * into d;
      ver:=1;
    else
      select * into d from app_private.designs where design_id=(p_payload->>'design_id')::uuid and customer_id=lead.customer_id and source_design_request_id is null for update;
      if not found or d.current_version<>(p_payload->>'expected_version')::integer then raise exception 'VERSION_CONFLICT' using errcode='40001'; end if;
      select * into base from app_private.design_versions where design_id=d.design_id and version=d.current_version;
      if base.source<>'CustomerProvidedImport' or not exists(select 1 from app_private.customer_provided_confirmations where design_version_id=base.design_version_id) then raise exception 'INVALID_LINEAGE' using errcode='22023'; end if;
      product_version:=base.product_version_id;
      if exists(select 1 from app_private.product_sizes s where s.product_version_id=product_version and not exists(select 1 from app_private.print_areas a where a.product_version_id=product_version and a.size_label=s.size_label and a.side=side and x+w<=a.width_mm and y+h<=a.height_mm)) then raise exception 'INVALID_GEOMETRY' using errcode='22023'; end if;
      ver:=(select coalesce(max(version),0)+1 from app_private.design_versions where design_id=d.design_id);
    end if;
    insert into app_private.design_versions(design_id,version,product_version_id,source,review_state,uploader_user_id,original_channel,change_note,configuration_json)
      values(d.design_id,ver,product_version,case p_action when 'import' then 'CustomerProvidedImport' else 'DonyTechnicalAdjustment' end,'Draft',ident.user_id,case when p_action='import' then channel else 'Website' end,note,
        case when p_action='import' then jsonb_build_object('material',material_id,'print_method',method_id) else base.configuration_json end) returning * into v;
    insert into app_private.design_placements(design_version_id,asset_id,side,x_mm,y_mm,width_mm,height_mm,processing_method) values(v.design_version_id,aid,side,x,y,w,h,'Original');
    out:=jsonb_build_object('design_id',d.design_id,'design_version_id',v.design_version_id,'version',ver,'source',v.source,'review_state','Draft');
  end if;
  insert into app_private.outbox_events(source_module,source_entity_type,source_entity_id,event_type,payload_json) values('MFG-05','DesignVersion',v.design_version_id,case p_action when 'import' then 'CustomerProvidedDesignImported' when 'confirm_import' then 'CustomerProvidedConfirmationRecorded' else 'TechnicalAdjustmentCreated' end,jsonb_build_object('design_id',d.design_id,'design_version_id',v.design_version_id));
  insert into app_private.design_mutations(actor_id,key,payload,result) values(ident.user_id,p_key,payload,out);
  return out;
end $$;
revoke all on function app_private.staff_customer_design_action(text,text,jsonb,uuid) from public,anon,authenticated,service_role;
grant execute on function app_private.staff_customer_design_action(text,text,jsonb,uuid) to weavelink_auth;
