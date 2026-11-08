do $$
declare definition text;
begin
  definition:=pg_catalog.pg_get_functiondef('app_private.staff_customer_design_action(text,text,jsonb,uuid)'::regprocedure);
  if position('if p_action=''confirm_import'' then' in definition)=0 or position('p_action not in (''import'',''technical_adjustment'',''confirm_import'')' in definition)=0 then
    raise exception 'Unexpected staff_customer_design_action definition';
  end if;
  definition:=replace(definition,'p_action not in (''import'',''technical_adjustment'',''confirm_import'')','p_action not in (''import'',''technical_adjustment'',''confirm_import'',''share_adjustment'')');
  definition:=replace(definition,'interaction uuid; at_time timestamptz;','interaction uuid; event_id uuid; at_time timestamptz;');
  definition:=replace(definition,'if p_action=''confirm_import'' then',
    $insert$if p_action='share_adjustment' then
    select * into d from app_private.designs where design_id=(p_payload->>'design_id')::uuid and customer_id=lead.customer_id and source_design_request_id is null for update;
    if not found or d.current_version<>(p_payload->>'expected_version')::integer then raise exception 'VERSION_CONFLICT' using errcode='40001'; end if;
    select * into base from app_private.design_versions where design_id=d.design_id and version=d.current_version for update;
    if base.source<>'CustomerProvidedImport' or not exists(select 1 from app_private.customer_provided_confirmations where design_version_id=base.design_version_id) then raise exception 'INVALID_LINEAGE' using errcode='22023'; end if;
    select * into v from app_private.design_versions where design_id=d.design_id and source='DonyTechnicalAdjustment' and review_state='Draft' order by version desc limit 1 for update;
    if not found then raise exception 'INVALID_ADJUSTMENT' using errcode='40001'; end if;
    if d.shared_version is not null then update app_private.design_versions set review_state='Superseded' where design_id=d.design_id and version=d.shared_version and review_state in ('SharedForReview','Approved'); end if;
    update app_private.design_versions set review_state='SharedForReview' where design_version_id=v.design_version_id;
    update app_private.designs set current_version=v.version,shared_version=v.version,status='ProofDelivered',updated_at=now() where design_id=d.design_id;
    out:=jsonb_build_object('design_id',d.design_id,'design_version_id',v.design_version_id,'version',v.version,'review_state','SharedForReview');
  elsif p_action='confirm_import' then$insert$);
  definition:=replace(definition,
    $old$insert into app_private.outbox_events(source_module,source_entity_type,source_entity_id,event_type,payload_json) values('MFG-05','DesignVersion',v.design_version_id,case p_action when 'import' then 'CustomerProvidedDesignImported' when 'confirm_import' then 'CustomerProvidedConfirmationRecorded' else 'TechnicalAdjustmentCreated' end,jsonb_build_object('design_id',d.design_id,'design_version_id',v.design_version_id));$old$,
    $new$insert into app_private.outbox_events(source_module,source_entity_type,source_entity_id,event_type,payload_json) values('MFG-05','DesignVersion',v.design_version_id,case p_action when 'import' then 'CustomerProvidedDesignImported' when 'confirm_import' then 'CustomerProvidedConfirmationRecorded' when 'share_adjustment' then 'DesignVersionShared' else 'TechnicalAdjustmentCreated' end,jsonb_build_object('design_id',d.design_id,'design_version_id',v.design_version_id)) returning outbox_event_id into event_id;
  if p_action='share_adjustment' then insert into app_private.notifications(recipient_user_id,source_event_id,type,title,body,target_route) values(lead.customer_id,event_id,'DesignVersionShared','A design adjustment is ready to review','Review the shared technical adjustment.','/designs/'||d.design_id::text||'?tab=feedback'); end if;$new$);
  execute definition;
end $$;
