-- Keep employee and invitation IDs stable when backfilling existing grants.
create function app_private.canonical_staff_roles(p_roles text[]) returns text[]
language sql immutable set search_path = '' as $$
  select array_agg(r order by r) from (select distinct unnest(p_roles) as r) as roles
$$;

alter table app_private.staff_accounts add column roles text[];
update app_private.staff_accounts set roles = array[role];
alter table app_private.staff_accounts alter column roles set not null,
  add constraint staff_account_roles_valid check (
    cardinality(roles) between 1 and 3
    and roles <@ array['Sales','SalesAdmin','SystemAdmin']::text[]
    and roles = app_private.canonical_staff_roles(roles)
    and role = roles[1]
  );
alter table app_private.staff_invitations add column roles_snapshot text[];
update app_private.staff_invitations set roles_snapshot = array[role_snapshot];
alter table app_private.staff_invitations alter column roles_snapshot set not null,
  add constraint staff_invitation_roles_valid check (
    cardinality(roles_snapshot) between 1 and 3
    and roles_snapshot <@ array['Sales','SalesAdmin','SystemAdmin']::text[]
    and roles_snapshot = app_private.canonical_staff_roles(roles_snapshot)
    and role_snapshot = roles_snapshot[1]
  );

-- Preserve compatible insertion paths for the existing single-role fixtures and callers.
create function app_private.initialize_staff_roles() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.roles := coalesce(new.roles, array[new.role]);
  return new;
end $$;
create trigger staff_initialize_roles before insert on app_private.staff_accounts
  for each row execute function app_private.initialize_staff_roles();
revoke execute on function app_private.initialize_staff_roles() from public, anon, authenticated, service_role;

create trigger staff_revoke_changed_roles after update of roles on app_private.staff_accounts
  for each row when (old.roles is distinct from new.roles and old.role = new.role and old.status = new.status)
  execute function app_private.revoke_changed_identity_sessions();

CREATE OR REPLACE FUNCTION app_private.analytics_service_journeys(p_start timestamp with time zone, p_end timestamp with time zone, p_product uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare actor uuid:=nullif(current_setting('app.order_actor',true),'')::uuid; result jsonb;
begin
  if actor is null or current_setting('app.order_role',true) is distinct from 'SalesAdmin' or not exists(
    select 1 from app_private.staff_accounts s where s.user_id=actor and 'SalesAdmin' = any(s.roles) and s.status='Active') then
    raise exception 'ANALYTICS_NOT_AUTHORIZED' using errcode='42501';
  end if;
  select coalesce(jsonb_agg(jsonb_build_object(
    'journey_id',r.design_request_id,'entry_at',r.created_at,'product_id',r.product_id,
    'complexity',r.complexity,'state',r.state,'assigned',r.assignee_staff_id is not null,'fee_accepted',r.accepted_at is not null,
    -- Simple: assessment is approval; Complex: approval is the customer's fee acceptance.
    'approved_at',(select min(e.created_at) from app_private.outbox_events e where e.source_module='MFG-05' and e.source_entity_type='DesignRequest'
      and e.source_entity_id=r.design_request_id and e.created_at<=statement_timestamp()
      and e.event_type=case r.complexity when 'Simple' then 'DesignRequestAssessed' when 'Complex' then 'DesignFeeAccepted' end),
    'delivered_at',(select min(a.approved_at) from app_private.customer_approvals a join app_private.design_versions v using(design_version_id)
      join app_private.designs d using(design_id) where d.source_design_request_id=r.design_request_id and a.approved_at<=statement_timestamp()),
    'checkout_at',(select min(q.created_at) from app_private.order_quotes q join app_private.designs d using(design_id)
      where d.source_design_request_id=r.design_request_id and q.quote_purpose is distinct from 'SampleRevision' and q.created_at<=statement_timestamp()),
    'orders',coalesce((select jsonb_agg(jsonb_build_object('order_id',o.order_id,'created_at',o.created_at) order by o.created_at,o.order_id)
      from app_private.orders o join app_private.designs d using(design_id) where d.source_design_request_id=r.design_request_id and o.created_at<=statement_timestamp()),'[]'::jsonb)
  ) order by r.created_at,r.design_request_id),'[]'::jsonb) into result
  from (select * from app_private.design_requests where created_at>=p_start and created_at<p_end and created_at<=statement_timestamp()
    and (p_product is null or product_id=p_product) order by created_at,design_request_id limit 10001) r;
  return result;
end $function$;

CREATE OR REPLACE FUNCTION app_private.record_system_order_event(p_order_id uuid, p_type text, p_analytics text, p_details jsonb, p_notice text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare v_event uuid; v_outbox uuid;
begin
  insert into app_private.order_events(order_id, actor_user_id, event_type, details) values (p_order_id, null, p_type, p_details) returning event_id into v_event;
  insert into app_private.outbox_events(source_module, source_entity_type, source_entity_id, event_type, payload_json)
    values ('MFG-06', 'OrderEvent', v_event, p_analytics, jsonb_build_object('order_id', p_order_id, 'event_type', p_type, 'details', p_details))
    returning outbox_event_id into v_outbox;
  insert into app_private.notifications(recipient_user_id, source_event_id, type, title, body, target_route)
    select o.customer_id, v_outbox, 'OrderUpdated', 'Cập nhật đơn hàng', p_notice, '/orders/' || o.order_id::text from app_private.orders o where o.order_id = p_order_id
    union all
    select s.user_id, v_outbox, 'OrderUpdated', 'Đơn hàng cần theo dõi', p_notice, '/admin/orders/' || p_order_id::text
    from app_private.staff_accounts s where 'SalesAdmin' = any(s.roles) and s.status = 'Active';
end $function$;

CREATE OR REPLACE FUNCTION app_private.register_staff_design_assets(p_token text, p_assets jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare ident record; item jsonb; count_assets integer:=0; result jsonb:='[]'::jsonb; aid uuid; mime text; size_bytes bigint; object_key text; ext text;
begin
  select * into ident from app_private.resolve_session(p_token,'Staff');
  if ident.user_id is null or ident.capability not in ('Sales','SalesAdmin') or not exists(select 1 from app_private.staff_accounts where user_id=ident.user_id and status='Active' and roles && array['Sales','SalesAdmin']::text[]) then raise exception 'FORBIDDEN' using errcode='42501'; end if;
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
end $function$;

CREATE OR REPLACE FUNCTION app_private.release_cancelled_design_fee(p_order_id uuid)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare actor uuid:=nullif(current_setting('app.order_actor',true),'')::uuid; order_row record;
begin
  select customer_id,status into order_row from app_private.orders where order_id=p_order_id;
  if not found or actor is null or (order_row.customer_id<>actor and not exists(
    select 1 from app_private.staff_accounts s where s.user_id=actor and 'SalesAdmin' = any(s.roles) and s.status='Active')) then
    raise exception 'ORDER_NOT_AUTHORIZED' using errcode='42501';
  end if;
  if order_row.status<>'Cancelled' or exists(select 1 from app_private.payment_attempts p where p.order_id=p_order_id and p.status='Succeeded'
    and not exists(select 1 from app_private.order_refunds r where r.payment_attempt_id=p.payment_attempt_id and r.status='Succeeded')) then
    return false;
  end if;
  update app_private.design_requests set fee_order_id=null,fee_allocation_version=null,version=version+1,updated_at=now()
    where fee_order_id=p_order_id;
  return found;
end $function$;

CREATE OR REPLACE FUNCTION app_private.release_production_assignment(p_order_id uuid)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare actor uuid:=nullif(current_setting('app.order_actor',true),'')::uuid; owner_id uuid; released uuid;
begin
  select customer_id into owner_id from app_private.orders where order_id=p_order_id;
  if owner_id is null or actor is null or (owner_id<>actor and not exists(
    select 1 from app_private.staff_accounts s where s.user_id=actor and 'SalesAdmin' = any(s.roles) and s.status='Active')) then
    raise exception 'ORDER_NOT_AUTHORIZED' using errcode='42501';
  end if;
  update app_private.batch_memberships set active=false,released_at=now() where order_id=p_order_id and active and started_at is null returning batch_id into released;
  if released is not null then
    update app_private.production_batches b set
      total_quantity=coalesce((select sum(q.value::integer) from app_private.batch_memberships m join app_private.orders o on o.order_id=m.order_id, jsonb_each_text(o.size_quantities) q where m.batch_id=b.batch_id and m.active),0),
      status=case when b.status='Locked' then 'ScheduledOpen' else b.status end,
      locked_at=case when b.status='Locked' then null else b.locked_at end,
      version=b.version+1
    where b.batch_id=released and b.status in ('ScheduledOpen','Locked');
  end if;
  return released;
end $function$;

CREATE OR REPLACE FUNCTION app_private.reply_to_design_feedback(p_token_hash text, p_design_version_id uuid, p_expected_version bigint, p_reply_text text, p_key uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare ident record; staff_id uuid; v app_private.design_versions; d app_private.designs; r app_private.design_requests; f app_private.design_feedback; prior record; reply app_private.staff_replies; event_id uuid; out jsonb; request_payload jsonb;
begin
 select * into ident from app_private.resolve_session(p_token_hash,'Staff');
 if ident.user_id is null or ident.capability not in ('Sales','SalesAdmin') then raise exception 'AUTHENTICATION_REQUIRED' using errcode='28000'; end if;
 select staff_account_id into staff_id from app_private.staff_accounts where user_id=ident.user_id and status='Active' and roles && array['Sales','SalesAdmin']::text[];
 if not found then raise exception 'FORBIDDEN' using errcode='42501'; end if;
 if p_key is null or char_length(btrim(p_reply_text)) not between 1 and 5000 then raise exception 'INVALID_REPLY' using errcode='22023'; end if;
 perform pg_advisory_xact_lock(hashtextextended(ident.user_id::text||':'||p_key::text,0));
 request_payload:=jsonb_build_object('action','reply','design_version_id',p_design_version_id,'expected_version',p_expected_version,'reply_text',btrim(p_reply_text));
 select m.payload=request_payload as same,m.result into prior from app_private.design_mutations m where m.actor_id=ident.user_id and m.key=p_key;
 if found then if not prior.same then raise exception 'KEY_CONFLICT' using errcode='23505'; end if; return prior.result; end if;
 select * into v from app_private.design_versions where design_version_id=p_design_version_id for update;
 if not found or v.version<>p_expected_version then raise exception 'VERSION_CONFLICT' using errcode='40001'; end if;
 select * into d from app_private.designs where design_id=v.design_id;
 select * into r from app_private.design_requests where design_request_id=d.source_design_request_id for update;
 select * into f from app_private.design_feedback where design_version_id=v.design_version_id;
 if not found or f.decision<>'RevisionRequested'
   or (d.source_design_request_id is not null and r.state is distinct from 'InProgress')
   or not exists(select 1 from app_private.sales_consultations c where c.customer_id=d.customer_id and c.customer_model is not null and c.pipeline_stage not in ('CLOSED_WON','CLOSED_LOST') and (ident.capability='SalesAdmin' or c.owner_staff_id=staff_id)) then
   raise exception 'NOT_FOUND' using errcode='P0002';
 end if;
 insert into app_private.staff_replies(design_version_id,author_staff_id,reply_text,idempotency_key) values(v.design_version_id,staff_id,btrim(p_reply_text),p_key) returning * into reply;
 event_id:=gen_random_uuid();
 insert into app_private.outbox_events(outbox_event_id,source_module,source_entity_type,source_entity_id,event_type,payload_json)
   values(event_id,'MFG-05','DesignVersion',v.design_version_id,'StaffReplyRecorded',jsonb_build_object('design_id',d.design_id,'design_version_id',v.design_version_id,'request_id',r.design_request_id));
 insert into app_private.notifications(recipient_user_id,source_event_id,type,title,body,target_route)
   values(d.customer_id,event_id,'StaffReplyRecorded','Dony replied to your design feedback','Open your design to read the reply.',case when r.design_request_id is null then '/designs/'||d.design_id::text||'?tab=feedback' else '/design-requests/'||r.design_request_id::text end);
 out:=jsonb_build_object('staff_reply_id',reply.staff_reply_id,'design_version_id',v.design_version_id,'created_at',reply.created_at);
 insert into app_private.design_mutations(actor_id,key,payload,result) values(ident.user_id,p_key,request_payload,out);
 return out;
end $function$;

CREATE OR REPLACE FUNCTION app_private.run_flexible_wait_notices(p_now timestamp with time zone DEFAULT now())
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_version integer; v_lead integer; w record; v_kind text; v_notice uuid; v_outbox uuid; v_body text; v_sent integer := 0;
  v_today date := (p_now at time zone 'Asia/Ho_Chi_Minh')::date;
begin
  select setting_version, warning_lead_workdays into v_version, v_lead from app_private.production_notice_settings order by setting_version desc limit 1;
  for w in
    select o.order_id, o.order_number, o.merge_discount_vnd, r.last_waiting_date, r.wait_end_exclusive_at, r.production_due_date
    from app_private.orders o join app_private.production_readiness r on r.order_id = o.order_id
    where o.status = 'Confirmed' and o.merge_opt_in
      and not exists (select 1 from app_private.batch_memberships m where m.order_id = o.order_id and m.active)
      and not exists (select 1 from app_private.individual_production_plans p where p.order_id = o.order_id)
  loop
    -- Without an approved plan the fallback is individual production, whose modeled impact is −retained discount.
    v_kind := case
      when p_now >= w.wait_end_exclusive_at then 'WaitingExpired'
      when v_version is not null and v_today >= app_private.warning_date(w.last_waiting_date, v_lead) then 'NegativeBenefitWarning'
    end;
    continue when v_kind is null;
    v_notice := null;
    insert into app_private.production_wait_notices(order_id, notice_kind, last_waiting_date, setting_version)
      values (w.order_id, v_kind, w.last_waiting_date, case when v_kind = 'NegativeBenefitWarning' then v_version end)
      on conflict do nothing returning notice_id into v_notice;
    continue when v_notice is null;
    v_body := case v_kind
      when 'NegativeBenefitWarning' then format('Đơn %s sắp hết hạn chờ (ngày chờ cuối %s) mà chưa có kế hoạch may chung được duyệt. Nếu sản xuất riêng, chiết khấu %s VND vẫn được giữ (ước tính −%s VND). Hãy xem lại trên Lập kế hoạch sản xuất.',
        w.order_number, to_char(w.last_waiting_date, 'DD/MM/YYYY'), replace(to_char(w.merge_discount_vnd, 'FM999,999,999,990'), ',', '.'), replace(to_char(w.merge_discount_vnd, 'FM999,999,999,990'), ',', '.'))
      else format('Đơn %s đã hết hạn chờ (ngày chờ cuối %s). Cần Sales Admin duyệt kế hoạch sản xuất chung hoặc riêng; đơn vẫn Confirmed và không tự chuyển. Chiết khấu giữ lại %s VND (ước tính −%s VND); hạn tối đa %s không đổi.',
        w.order_number, to_char(w.last_waiting_date, 'DD/MM/YYYY'), replace(to_char(w.merge_discount_vnd, 'FM999,999,999,990'), ',', '.'), replace(to_char(w.merge_discount_vnd, 'FM999,999,999,990'), ',', '.'), to_char(w.production_due_date, 'DD/MM/YYYY'))
    end;
    insert into app_private.outbox_events(source_module, source_entity_type, source_entity_id, event_type, payload_json)
      values ('MFG-10', 'ProductionWaitNotice', v_notice, case v_kind when 'NegativeBenefitWarning' then 'flexible_wait_warning' else 'flexible_wait_expired' end,
        jsonb_build_object('order_id', w.order_id, 'notice_kind', v_kind, 'last_waiting_date', w.last_waiting_date, 'retained_incentive_vnd', w.merge_discount_vnd))
      returning outbox_event_id into v_outbox;
    update app_private.production_wait_notices set outbox_event_id = v_outbox where notice_id = v_notice;
    insert into app_private.notifications(recipient_user_id, source_event_id, type, title, body, target_route)
      select s2.user_id, v_outbox, case v_kind when 'NegativeBenefitWarning' then 'ProductionWaitWarning' else 'ProductionApprovalRequired' end,
        case v_kind when 'NegativeBenefitWarning' then 'Cảnh báo sắp hết hạn chờ' else 'Cần duyệt kế hoạch sản xuất' end,
        v_body, '/admin/production-planning?order=' || w.order_id::text
      from app_private.staff_accounts s2 where 'SalesAdmin' = any(s2.roles) and s2.status = 'Active';
    v_sent := v_sent + 1;
  end loop;
  return v_sent;
end $function$;

CREATE OR REPLACE FUNCTION app_private.sales_advance(p_token text, p_id uuid, p_version bigint, p_stage text, p_fields jsonb DEFAULT '{}'::jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare ident record; staff uuid; c app_private.sales_consultations; next_stage text;
begin
 select * into ident from app_private.resolve_session(p_token,'Staff');
 if ident.user_id is null then raise exception 'AUTHENTICATION_REQUIRED' using errcode='28000'; end if;
 select staff_account_id into staff from app_private.staff_accounts where user_id=ident.user_id and roles && array['Sales','SalesAdmin']::text[] and status='Active';
 if not found then raise exception 'FORBIDDEN' using errcode='42501'; end if;
 select * into c from app_private.sales_consultations where consultation_id=p_id for update;
 if not found or (ident.capability='Sales' and c.owner_staff_id<>staff) then raise exception 'NOT_FOUND' using errcode='P0002'; end if;
 if c.version<>p_version then raise exception 'VERSION_CONFLICT' using errcode='40001'; end if;
 if p_stage='CONTACTED' and c.pipeline_stage='ASSIGNED' then
  if not exists(select 1 from app_private.sales_interactions i join app_private.sales_assignment_history a on a.consultation_id=i.consultation_id and a.staff_account_id=i.actor_staff_id where i.consultation_id=p_id and a.assigned_at<=i.occurred_at and (a.ended_at is null or i.occurred_at<a.ended_at)) then raise exception 'INTERACTION_REQUIRED' using errcode='23514'; end if;
 elsif p_stage='QUALIFIED' and c.pipeline_stage='CONTACTED' then
  update app_private.sales_consultations set requirement_summary=nullif(btrim(p_fields->>'requirement_summary'),''),product_interest=nullif(btrim(p_fields->>'product_interest'),''),estimated_quantity=nullif(p_fields->>'estimated_quantity','')::integer,requested_deadline=nullif(p_fields->>'requested_deadline','')::date where consultation_id=p_id returning * into c;
  if c.requirement_summary is null or char_length(c.requirement_summary) not between 10 and 200 or c.product_interest is null or c.estimated_quantity is null or c.requested_deadline is null then raise exception 'QUALIFICATION_REQUIRED' using errcode='23514'; end if;
 elsif p_stage='DESIGN_CONSULTATION' and c.pipeline_stage='QUALIFIED' then
  if (c.customer_model='ResellerShop' and p_fields->>'design_source'<>'CustomerProvided') or (c.customer_model='BusinessBuyer' and p_fields->>'design_source' not in ('CustomerProvided','DonySupportRequired')) then raise exception 'DESIGN_SOURCE_REQUIRED' using errcode='23514'; end if;
  update app_private.sales_consultations set design_source=p_fields->>'design_source' where consultation_id=p_id returning * into c;
 elsif p_stage='PROPOSAL_QUOTATION' and c.pipeline_stage='DESIGN_CONSULTATION' then
  if c.design_readiness<>'ReadyForQuotation' then raise exception 'DESIGN_NOT_READY' using errcode='23514'; end if;
 else raise exception 'INVALID_STAGE_MOVE' using errcode='22023';
 end if;
 update app_private.sales_consultations set pipeline_stage=p_stage,version=version+1,updated_at=now() where consultation_id=p_id returning * into c;
 return to_jsonb(c);
end $function$;

CREATE OR REPLACE FUNCTION app_private.sales_lead_detail(p_token_hash text, p_consultation_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare ident record; staff uuid; c app_private.sales_consultations;
begin
 select * into ident from app_private.resolve_session(p_token_hash,'Staff');
 if ident.user_id is null or ident.capability not in ('Sales','SalesAdmin') then raise exception 'AUTHENTICATION_REQUIRED' using errcode='28000'; end if;
 select staff_account_id into staff from app_private.staff_accounts where user_id=ident.user_id and status='Active' and roles && array['Sales','SalesAdmin']::text[];
 select * into c from app_private.sales_consultations where consultation_id=p_consultation_id;
 if not found or (ident.capability='Sales' and (c.owner_staff_id<>staff or c.pipeline_stage='LEAD_IN')) then raise exception 'NOT_FOUND' using errcode='P0002'; end if;
 return jsonb_build_object('lead',to_jsonb(c),
  'design_requests',coalesce((select jsonb_agg(jsonb_build_object('request_id',r.design_request_id,'state',r.state,'version',r.version,'requirements',r.requirements) order by r.created_at desc) from app_private.design_requests r where r.customer_id=c.customer_id and r.state in ('Assigned','InProgress')),'[]'),
  'interactions',coalesce((select jsonb_agg(to_jsonb(i) order by i.occurred_at desc) from (select interaction_id,occurred_at,interaction_type,channel,summary from app_private.sales_interactions where consultation_id=c.consultation_id order by occurred_at desc limit 50) i),'[]'),
  'notes',coalesce((select jsonb_agg(to_jsonb(n) order by n.pinned desc,n.created_at desc) from app_private.sales_notes n where n.consultation_id=c.consultation_id),'[]'),
  'reviews',coalesce((select jsonb_agg(to_jsonb(r) order by r.created_at desc) from app_private.sales_admin_reviews r where r.consultation_id=c.consultation_id),'[]'));
end $function$;

CREATE OR REPLACE FUNCTION app_private.sales_log_interaction(p_token text, p_id uuid, p_type text, p_channel text, p_summary text, p_occurred timestamp with time zone)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare ident record; staff uuid; lead app_private.sales_consultations; result uuid;
begin
 select * into ident from app_private.resolve_session(p_token,'Staff');
 if ident.user_id is null then raise exception 'AUTHENTICATION_REQUIRED' using errcode='28000'; end if;
 select staff_account_id into staff from app_private.staff_accounts where user_id=ident.user_id and roles && array['Sales','SalesAdmin']::text[] and status='Active';
 if not found then raise exception 'FORBIDDEN' using errcode='42501'; end if;
 select * into lead from app_private.sales_consultations where consultation_id=p_id for update;
 if not found or (ident.capability='Sales' and lead.owner_staff_id<>staff) then raise exception 'NOT_FOUND' using errcode='P0002'; end if;
 if p_type not in ('General','DesignDiscussion') or p_channel not in ('Phone','Email','Zalo','Messenger','Meeting','Other') or char_length(btrim(p_summary)) not between 1 and 5000 or p_occurred>now() then raise exception 'INVALID_INTERACTION' using errcode='22023'; end if;
 insert into app_private.sales_interactions(consultation_id,actor_staff_id,occurred_at,interaction_type,channel,summary) values(p_id,staff,p_occurred,p_type,p_channel,btrim(p_summary)) returning interaction_id into result;
 return result;
end $function$;

CREATE OR REPLACE FUNCTION app_private.sales_notes_reviews(p_token text, p_action text, p_id uuid, p_body text DEFAULT NULL::text, p_review uuid DEFAULT NULL::uuid, p_decision text DEFAULT NULL::text, p_note text DEFAULT NULL::text, p_pin boolean DEFAULT false)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare ident record; staff uuid; c app_private.sales_consultations; r app_private.sales_admin_reviews; out jsonb;
begin
 select * into ident from app_private.resolve_session(p_token,'Staff');
 if ident.user_id is null then raise exception 'AUTHENTICATION_REQUIRED' using errcode='28000'; end if;
 select staff_account_id into staff from app_private.staff_accounts where user_id=ident.user_id and status='Active' and roles && array['Sales','SalesAdmin']::text[];
 if not found then raise exception 'FORBIDDEN' using errcode='42501'; end if;
 select * into c from app_private.sales_consultations where consultation_id=p_id for update;
 if not found or (ident.capability='Sales' and c.owner_staff_id<>staff) then raise exception 'NOT_FOUND' using errcode='P0002'; end if;
 if p_action='note' then
  if char_length(btrim(coalesce(p_body,''))) not between 1 and 5000 then raise exception 'INVALID_NOTE' using errcode='22023'; end if;
  if p_pin and (select count(*) from app_private.sales_notes where consultation_id=p_id and pinned)>=3 then raise exception 'PIN_LIMIT' using errcode='23514'; end if;
  insert into app_private.sales_notes(consultation_id,author_staff_id,body,pinned) values(p_id,staff,btrim(p_body),p_pin) returning to_jsonb(sales_notes.*) into out;
  return out;
 elsif p_action='review' then
  if nullif(btrim(coalesce(p_body,'')),'') is null then raise exception 'INVALID_REVIEW' using errcode='22023'; end if;
  insert into app_private.sales_admin_reviews(consultation_id,requested_by,request_type,details) values(p_id,staff,coalesce(p_decision,'Other'),btrim(p_body)) returning to_jsonb(sales_admin_reviews.*) into out;
  return out;
 elsif p_action='decide' and ident.capability='SalesAdmin' then
  select * into r from app_private.sales_admin_reviews where review_id=p_review and consultation_id=p_id for update;
  if not found or r.status<>'Pending' or p_decision not in ('Approved','Rejected') or (p_decision='Rejected' and nullif(btrim(coalesce(p_note,'')),'') is null) then raise exception 'REVIEW_CONFLICT' using errcode='40001'; end if;
  update app_private.sales_admin_reviews set status=p_decision,decision_by=staff,decision_note=nullif(btrim(p_note),''),decided_at=now() where review_id=p_review returning to_jsonb(sales_admin_reviews.*) into out;
  return out;
 end if;
 raise exception 'FORBIDDEN' using errcode='42501';
end $function$;

CREATE OR REPLACE FUNCTION app_private.sales_pipeline(p_token text, p_action text, p_body jsonb DEFAULT '{}'::jsonb, p_key uuid DEFAULT NULL::uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare ident record; lead app_private.sales_consultations; target record; previous_user uuid;
 replay app_private.sales_commands; result jsonb; event_id uuid; actor_staff uuid; cid uuid;
begin
 select * into ident from app_private.resolve_session(p_token,'Staff');
 if ident.user_id is null then raise exception 'AUTHENTICATION_REQUIRED' using errcode='28000'; end if;
 if ident.capability not in ('Sales','SalesAdmin') then raise exception 'FORBIDDEN' using errcode='42501'; end if;
 select staff_account_id into actor_staff from app_private.staff_accounts where user_id=ident.user_id and status='Active';
 if p_action='list' then
   return jsonb_build_object('can_assign',ident.capability='SalesAdmin','leads',coalesce((select jsonb_agg(to_jsonb(x)) from (
     select c.*,u.full_name from app_private.sales_consultations c join app_private.users u on u.user_id=c.customer_id
     where ident.capability='SalesAdmin' or (c.owner_staff_id=actor_staff and c.pipeline_stage<>'LEAD_IN')
     order by c.updated_at desc,c.consultation_id limit 100) x),'[]'::jsonb),
     'sales',case when ident.capability='SalesAdmin' then coalesce((select jsonb_agg(jsonb_build_object('user_id',s.user_id,'full_name',u.full_name)) from app_private.staff_accounts s join app_private.users u on u.user_id=s.user_id where 'Sales' = any(s.roles) and s.status='Active' and u.active),'[]'::jsonb) else '[]'::jsonb end,
     'customers',case when ident.capability='SalesAdmin' then coalesce((select jsonb_agg(to_jsonb(x)) from (select distinct u.user_id,u.full_name from app_private.users u join app_private.design_requests r on r.customer_id=u.user_id where u.active and not exists(select 1 from app_private.sales_consultations c where c.customer_id=u.user_id and c.pipeline_stage not in ('CLOSED_WON','CLOSED_LOST')) limit 100) x),'[]'::jsonb) else '[]'::jsonb end);
 end if;
 if ident.capability<>'SalesAdmin' then raise exception 'FORBIDDEN' using errcode='42501'; end if;
 if p_key is null then raise exception 'IDEMPOTENCY_REQUIRED' using errcode='22023'; end if;
 perform pg_advisory_xact_lock(hashtextextended(ident.user_id::text||p_key::text,0));
 select * into replay from app_private.sales_commands where actor_id=ident.user_id and command_key=p_key;
 if found then
   if replay.payload<>jsonb_build_object('action',p_action,'body',p_body) then raise exception 'IDEMPOTENCY_CONFLICT' using errcode='40001'; end if;
   return replay.result;
 end if;
 if p_action='create' then
   if not exists(select 1 from app_private.users where user_id=(p_body->>'customer_id')::uuid and customer_capability and active) then raise exception 'CUSTOMER_NOT_FOUND' using errcode='P0002'; end if;
   insert into app_private.sales_consultations(customer_id) values((p_body->>'customer_id')::uuid) returning * into lead;
 else
   select * into lead from app_private.sales_consultations where consultation_id=(p_body->>'consultation_id')::uuid for update;
   if not found then raise exception 'LEAD_NOT_FOUND' using errcode='P0002'; end if;
   if lead.version<>(p_body->>'expected_version')::bigint or not p_body ? 'expected_version' then raise exception 'VERSION_CONFLICT' using errcode='40001'; end if;
   if p_action='classify' then
     if lead.customer_model is not null or lead.pipeline_stage<>'LEAD_IN' or coalesce(p_body->>'customer_model','') not in ('BusinessBuyer','ResellerShop') then raise exception 'INVALID_CLASSIFICATION' using errcode='22023'; end if;
     if exists(select 1 from app_private.orders where customer_id=lead.customer_id and buyer_type<>p_body->>'customer_model') then raise exception 'MODEL_CONFLICT' using errcode='40001'; end if;
     update app_private.sales_consultations set customer_model=p_body->>'customer_model',version=version+1,updated_at=now() where consultation_id=lead.consultation_id returning * into lead;
   elsif p_action='assign' then
     if lead.customer_model is null or lead.pipeline_stage in ('CLOSED_WON','CLOSED_LOST') then raise exception 'ASSIGNMENT_BLOCKED' using errcode='22023'; end if;
     select s.staff_account_id,s.user_id into target from app_private.staff_accounts s join app_private.users u on u.user_id=s.user_id where s.user_id=(p_body->>'sales_user_id')::uuid and 'Sales' = any(s.roles) and s.status='Active' and u.active for share of s,u;
     if not found or target.staff_account_id=lead.owner_staff_id then raise exception 'INVALID_SALES_OWNER' using errcode='22023'; end if;
     -- Serialize every assignment source on the same customer, including legacy R4 rows.
     perform 1 from app_private.users where user_id=lead.customer_id for update;
     select user_id into previous_user from app_private.staff_accounts where staff_account_id=lead.owner_staff_id;
     perform 1 from app_private.design_requests where customer_id=lead.customer_id order by design_request_id for update;
     update app_private.customer_assignments set active=false,ended_at=now(),version=version+1 where customer_id=lead.customer_id and active;
     insert into app_private.customer_assignments(customer_id,sales_user_id,assigned_by_user_id) values(lead.customer_id,target.user_id,ident.user_id);
     update app_private.sales_assignment_history set ended_at=now() where consultation_id=lead.consultation_id and ended_at is null;
     insert into app_private.sales_assignment_history(consultation_id,staff_account_id,assigned_by) values(lead.consultation_id,target.staff_account_id,actor_staff);
     update app_private.design_requests set assignee_staff_id=target.staff_account_id,state=case when state='Approved' then 'Assigned' else state end,version=version+1,updated_at=now()
     where customer_id=lead.customer_id and ((state='Approved' and assignee_staff_id is null) or state in ('Assigned','InProgress'));
     update app_private.sales_consultations set owner_staff_id=target.staff_account_id,pipeline_stage=case when pipeline_stage='LEAD_IN' then 'ASSIGNED' else pipeline_stage end,version=version+1,updated_at=now() where consultation_id=lead.consultation_id returning * into lead;
   else raise exception 'INVALID_ACTION' using errcode='22023'; end if;
 end if;
 insert into app_private.outbox_events(source_module,source_entity_type,source_entity_id,event_type,payload_json)
 values('MFG-08','Consultation',lead.consultation_id,p_action||':'||lead.version,jsonb_build_object('consultation_id',lead.consultation_id,'actor_id',ident.user_id,'version',lead.version)) returning outbox_event_id into event_id;
 if p_action='assign' then
   insert into app_private.notifications(recipient_user_id,source_event_id,type,title,body,target_route)
   select recipient,event_id,'SalesAssignment','Sales assignment updated','The Sales owner for this lead has changed.',case when recipient=lead.customer_id then '/designs?tab=requested' else '/consultant/pipeline?lead='||lead.consultation_id::text end
   from (select distinct unnest(array[target.user_id,previous_user,case when previous_user is not null then lead.customer_id end]) recipient) r where recipient is not null;
 end if;
 result:=to_jsonb(lead);
 insert into app_private.sales_commands values(ident.user_id,p_key,jsonb_build_object('action',p_action,'body',p_body),result);
 return result;
end $function$;

CREATE OR REPLACE FUNCTION app_private.sales_pipeline_search(p_token_hash text, p_stage text DEFAULT NULL::text, p_model text DEFAULT NULL::text, p_search text DEFAULT NULL::text, p_page integer DEFAULT 1)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare ident record; staff uuid; result jsonb; total integer;
begin
 select * into ident from app_private.resolve_session(p_token_hash,'Staff');
 if ident.user_id is null or ident.capability not in ('Sales','SalesAdmin') then raise exception 'AUTHENTICATION_REQUIRED' using errcode='28000'; end if;
 select staff_account_id into staff from app_private.staff_accounts where user_id=ident.user_id and status='Active' and roles && array['Sales','SalesAdmin']::text[];
 if not found then raise exception 'FORBIDDEN' using errcode='42501'; end if;
 if p_page not between 1 and 10000 or (p_stage is not null and p_stage not in ('LEAD_IN','ASSIGNED','CONTACTED','QUALIFIED','DESIGN_CONSULTATION','PROPOSAL_QUOTATION','NEGOTIATION','CLOSED_WON','CLOSED_LOST')) or (p_model is not null and p_model not in ('BusinessBuyer','ResellerShop')) or char_length(coalesce(p_search,''))>100 then raise exception 'INVALID_FILTER' using errcode='22023'; end if;
 select count(*)::integer into total from app_private.sales_consultations c join app_private.users u on u.user_id=c.customer_id where (ident.capability='SalesAdmin' or (c.owner_staff_id=staff and c.pipeline_stage<>'LEAD_IN')) and (p_stage is null or c.pipeline_stage=p_stage) and (p_model is null or c.customer_model=p_model) and (nullif(btrim(p_search),'') is null or u.full_name ilike '%'||btrim(p_search)||'%');
 select coalesce(jsonb_agg(to_jsonb(x) order by x.updated_at desc,x.consultation_id),'[]') into result from (select c.consultation_id,c.customer_id,u.full_name,c.customer_model,c.pipeline_stage,c.owner_staff_id,c.version,c.updated_at from app_private.sales_consultations c join app_private.users u on u.user_id=c.customer_id where (ident.capability='SalesAdmin' or (c.owner_staff_id=staff and c.pipeline_stage<>'LEAD_IN')) and (p_stage is null or c.pipeline_stage=p_stage) and (p_model is null or c.customer_model=p_model) and (nullif(btrim(p_search),'') is null or u.full_name ilike '%'||btrim(p_search)||'%') order by c.updated_at desc,c.consultation_id limit 12 offset (p_page-1)*12) x;
 return jsonb_build_object('leads',result,'total',total,'page',p_page,'page_size',12,'can_assign',ident.capability='SalesAdmin',
  'sales',case when ident.capability='SalesAdmin' then coalesce((select jsonb_agg(jsonb_build_object('user_id',s.user_id,'full_name',u.full_name)) from app_private.staff_accounts s join app_private.users u on u.user_id=s.user_id where 'Sales' = any(s.roles) and s.status='Active' and u.active),'[]') else '[]' end,
  'customers',case when ident.capability='SalesAdmin' then coalesce((select jsonb_agg(jsonb_build_object('user_id',x.user_id,'full_name',x.full_name)) from (select distinct u.user_id,u.full_name from app_private.users u join app_private.design_requests r on r.customer_id=u.user_id where u.active and not exists(select 1 from app_private.sales_consultations c where c.customer_id=u.user_id and c.pipeline_stage not in ('CLOSED_WON','CLOSED_LOST')) limit 100) x),'[]') else '[]' end);
end $function$;

CREATE OR REPLACE FUNCTION app_private.staff_admin_actor(p_actor uuid)
 RETURNS uuid
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare sid uuid;
begin
  select s.staff_account_id into sid from app_private.staff_accounts s join app_private.users u on u.user_id = s.user_id
   where s.user_id = p_actor and 'SystemAdmin' = any(s.roles) and s.status = 'Active' and u.active and u.closed_at is null;
  if sid is null then raise exception 'FORBIDDEN' using errcode = 'WL403'; end if;
  return sid;
end $function$;

CREATE OR REPLACE FUNCTION app_private.staff_customer_design_action(p_token text, p_action text, p_payload jsonb, p_key uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare ident record; staff_id uuid; lead app_private.sales_consultations; d app_private.designs; base app_private.design_versions; v app_private.design_versions; channel text; note text; side text; x numeric; y numeric; w numeric; h numeric; aid uuid; product_version uuid; material_id uuid; method_id uuid; ver integer; interaction uuid; event_id uuid; at_time timestamptz; prior record; request_payload jsonb; out jsonb;
begin
  select * into ident from app_private.resolve_session(p_token,'Staff');
  if ident.user_id is null or ident.capability not in ('Sales','SalesAdmin') then raise exception 'AUTHENTICATION_REQUIRED' using errcode='28000'; end if;
  select staff_account_id into staff_id from app_private.staff_accounts where user_id=ident.user_id and status='Active' and roles && array['Sales','SalesAdmin']::text[];
  if not found then raise exception 'FORBIDDEN' using errcode='42501'; end if;
  if p_action not in ('import','technical_adjustment','confirm_import','share_adjustment') or jsonb_typeof(p_payload)<>'object' or p_key is null then raise exception 'INVALID_INPUT' using errcode='22023'; end if;
  perform pg_advisory_xact_lock(hashtextextended(ident.user_id::text||':'||p_key::text,0));
  request_payload:=jsonb_build_object('action',p_action,'data',p_payload);
  select m.payload=request_payload as same,m.result into prior from app_private.design_mutations m where m.actor_id=ident.user_id and m.key=p_key;
  if found then if not prior.same then raise exception 'KEY_CONFLICT' using errcode='23505'; end if; return prior.result; end if;
  select * into lead from app_private.sales_consultations where consultation_id=(p_payload->>'lead_id')::uuid and customer_model is not null and pipeline_stage not in ('CLOSED_WON','CLOSED_LOST') and (ident.capability='SalesAdmin' or owner_staff_id=staff_id) for update;
  if not found then raise exception 'NOT_FOUND' using errcode='P0002'; end if;
  if p_action='share_adjustment' then
    select * into d from app_private.designs where design_id=(p_payload->>'design_id')::uuid and customer_id=lead.customer_id and source_design_request_id is null for update;
    if not found or d.current_version<>(p_payload->>'expected_version')::integer then raise exception 'VERSION_CONFLICT' using errcode='40001'; end if;
    select * into base from app_private.design_versions where design_id=d.design_id and version=d.current_version for update;
    if not exists(select 1 from app_private.design_versions imported join app_private.customer_provided_confirmations confirmation using(design_version_id) where imported.design_id=d.design_id and imported.source='CustomerProvidedImport') then raise exception 'INVALID_LINEAGE' using errcode='22023'; end if;
    select * into v from app_private.design_versions where design_id=d.design_id and source='DonyTechnicalAdjustment' and review_state='Draft' order by version desc limit 1 for update;
    if not found then raise exception 'INVALID_ADJUSTMENT' using errcode='40001'; end if;
    if d.shared_version is not null then update app_private.design_versions set review_state='Superseded' where design_id=d.design_id and version=d.shared_version and review_state in ('SharedForReview','Approved'); end if;
    update app_private.design_versions set review_state='SharedForReview' where design_version_id=v.design_version_id;
    update app_private.designs set current_version=v.version,shared_version=v.version,status='ProofDelivered',updated_at=now() where design_id=d.design_id;
    out:=jsonb_build_object('design_id',d.design_id,'design_version_id',v.design_version_id,'version',v.version,'review_state','SharedForReview');
  elsif p_action='confirm_import' then
    select * into d from app_private.designs where design_id=(p_payload->>'design_id')::uuid and customer_id=lead.customer_id and source_design_request_id is null for update;
    if not found or d.current_version<>(p_payload->>'expected_version')::integer then raise exception 'VERSION_CONFLICT' using errcode='40001'; end if;
    select * into v from app_private.design_versions where design_version_id=(p_payload->>'design_version_id')::uuid and design_id=d.design_id for update;
    channel:=p_payload->>'channel'; note:=btrim(p_payload->>'note'); at_time:=(p_payload->>'confirmed_at')::timestamptz;
    if not found or v.source<>'CustomerProvidedImport' or v.review_state<>'Draft' or v.version<>d.current_version or channel not in ('Zalo','Email','Messenger','Phone','Meeting','Other') or note is null or char_length(note) not between 1 and 500 or at_time>now() then raise exception 'INVALID_CONFIRMATION' using errcode='22023'; end if;
    interaction:=nullif(p_payload->>'interaction_id','')::uuid;
    if interaction is not null and not exists(select 1 from app_private.sales_interactions where interaction_id=interaction and consultation_id=lead.consultation_id) then raise exception 'INVALID_INTERACTION' using errcode='22023'; end if;
    insert into app_private.customer_provided_confirmations(design_version_id,confirmed_by_user_id,confirmed_at,original_channel,confirmation_channel,staff_note,sales_interaction_id,idempotency_key) values(v.design_version_id,ident.user_id,at_time,v.original_channel,channel,note,interaction,p_key);
    update app_private.design_versions set review_state='Approved' where design_version_id=v.design_version_id;
    update app_private.designs set status='Saved',updated_at=now() where design_id=d.design_id;
    out:=jsonb_build_object('design_id',d.design_id,'design_version_id',v.design_version_id,'status','Saved','confirmed_at',at_time);
  else
    aid:=(p_payload->>'asset_id')::uuid; side:=p_payload->>'side'; x:=(p_payload->>'x')::numeric; y:=(p_payload->>'y')::numeric; w:=(p_payload->>'width')::numeric; h:=(p_payload->>'height')::numeric; note:=nullif(btrim(p_payload->>'note'),'');
    if side not in ('Front','Back') or x<0 or y<0 or w<=0 or h<=0 or (p_action='technical_adjustment' and (note is null or char_length(note) not between 1 and 500)) or not exists(select 1 from app_private.assets where asset_id=aid and ownership='Dony' and scan_status='Safe' and mime_type in ('PNG','JPEG','WebP') and size_bytes between 1 and 10485760) then raise exception 'INVALID_ARTWORK' using errcode='22023'; end if;
    if p_action='import' then
      channel:=p_payload->>'channel'; product_version:=(p_payload->>'product_version_id')::uuid; material_id:=(p_payload->>'material_id')::uuid; method_id:=(p_payload->>'print_method_id')::uuid;
      if channel not in ('Zalo','Email','Messenger','Meeting','Other') or not exists(select 1 from app_private.product_versions pv join app_private.products p using(product_id) where pv.product_version_id=product_version and p.status='Published' and pv.version=p.current_version) or not exists(select 1 from app_private.product_materials where product_version_id=product_version and product_material_id=material_id) or not exists(select 1 from app_private.product_options where product_version_id=product_version and option_type='PrintSide' and option_value=(p_payload->>'side') and print_method_id=method_id) then raise exception 'INVALID_PRODUCT_OPTIONS' using errcode='22023'; end if;
      if exists(select 1 from app_private.product_sizes s where s.product_version_id=product_version and not exists(select 1 from app_private.print_areas a where a.product_version_id=product_version and a.size_label=s.size_label and a.side=(p_payload->>'side') and x+w<=a.width_mm and y+h<=a.height_mm)) then raise exception 'INVALID_GEOMETRY' using errcode='22023'; end if;
      insert into app_private.designs(customer_id,product_id,status,current_version) select lead.customer_id,p.product_id,'Draft',1 from app_private.products p where p.product_id=(select product_id from app_private.product_versions where product_version_id=product_version) returning * into d;
      ver:=1;
    else
      select * into d from app_private.designs where design_id=(p_payload->>'design_id')::uuid and customer_id=lead.customer_id and source_design_request_id is null for update;
      if not found or d.current_version<>(p_payload->>'expected_version')::integer then raise exception 'VERSION_CONFLICT' using errcode='40001'; end if;
      select * into base from app_private.design_versions where design_id=d.design_id and version=d.current_version;
      if not exists(select 1 from app_private.design_versions imported join app_private.customer_provided_confirmations confirmation using(design_version_id) where imported.design_id=d.design_id and imported.source='CustomerProvidedImport') then raise exception 'INVALID_LINEAGE' using errcode='22023'; end if;
      product_version:=base.product_version_id;
      if exists(select 1 from app_private.product_sizes s where s.product_version_id=product_version and not exists(select 1 from app_private.print_areas a where a.product_version_id=product_version and a.size_label=s.size_label and a.side=(p_payload->>'side') and x+w<=a.width_mm and y+h<=a.height_mm)) then raise exception 'INVALID_GEOMETRY' using errcode='22023'; end if;
      ver:=(select coalesce(max(version),0)+1 from app_private.design_versions where design_id=d.design_id);
    end if;
    insert into app_private.design_versions(design_id,version,product_version_id,source,review_state,uploader_user_id,original_channel,change_note,configuration_json)
      values(d.design_id,ver,product_version,case p_action when 'import' then 'CustomerProvidedImport' else 'DonyTechnicalAdjustment' end,'Draft',ident.user_id,case when p_action='import' then channel else 'Website' end,note,
        case when p_action='import' then jsonb_build_object('material',(select material_label_snapshot from app_private.product_materials where product_material_id=material_id),'print_method',method_id) else base.configuration_json end) returning * into v;
    insert into app_private.design_placements(design_version_id,asset_id,side,x_mm,y_mm,width_mm,height_mm,processing_method) values(v.design_version_id,aid,side,x,y,w,h,'Original');
    out:=jsonb_build_object('design_id',d.design_id,'design_version_id',v.design_version_id,'version',ver,'source',v.source,'review_state','Draft');
  end if;
  insert into app_private.outbox_events(source_module,source_entity_type,source_entity_id,event_type,payload_json) values('MFG-05','DesignVersion',v.design_version_id,case p_action when 'import' then 'CustomerProvidedDesignImported' when 'confirm_import' then 'CustomerProvidedConfirmationRecorded' when 'share_adjustment' then 'DesignVersionShared' else 'TechnicalAdjustmentCreated' end,jsonb_build_object('design_id',d.design_id,'design_version_id',v.design_version_id)) returning outbox_event_id into event_id;
  if p_action='share_adjustment' then insert into app_private.notifications(recipient_user_id,source_event_id,type,title,body,target_route) values(lead.customer_id,event_id,'DesignVersionShared','A design adjustment is ready to review','Review the shared technical adjustment.','/designs/'||d.design_id::text||'?tab=feedback'); end if;
  insert into app_private.design_mutations(actor_id,key,payload,result) values(ident.user_id,p_key,request_payload,out);
  return out;
end $function$;

CREATE OR REPLACE FUNCTION app_private.staff_customer_design_context(p_token text, p_lead_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$ declare ident record; staff_id uuid; lead app_private.sales_consultations; result jsonb; begin select * into ident from app_private.resolve_session(p_token,'Staff'); if ident.user_id is null or ident.capability not in ('Sales','SalesAdmin') then raise exception 'AUTHENTICATION_REQUIRED' using errcode='28000'; end if; select staff_account_id into staff_id from app_private.staff_accounts where user_id=ident.user_id and status='Active' and roles && array['Sales','SalesAdmin']::text[]; if not found then raise exception 'FORBIDDEN' using errcode='42501'; end if; select * into lead from app_private.sales_consultations where consultation_id=p_lead_id and customer_model is not null and pipeline_stage not in ('CLOSED_WON','CLOSED_LOST') and (ident.capability='SalesAdmin' or owner_staff_id=staff_id); if not found then raise exception 'NOT_FOUND' using errcode='P0002'; end if; select jsonb_build_object('lead_id',lead.consultation_id,'customer_id',lead.customer_id,'customer_model',lead.customer_model,'product_interest',lead.product_interest,'requests',coalesce((select jsonb_agg(jsonb_build_object('request_id',r.design_request_id,'product_version_id',r.product_version_id,'product_id',r.product_id,'name',p.name,'state',r.state,'version',r.version) order by r.created_at desc) from app_private.design_requests r join app_private.product_versions p using(product_version_id) where r.customer_id=lead.customer_id and r.state in ('Assigned','InProgress')),'[]'),'designs',coalesce((select jsonb_agg(jsonb_build_object('design_id',d.design_id,'product_id',d.product_id,'name',pv.name,'status',d.status,'current_version',d.current_version,'source',(select v.source from app_private.design_versions v where v.design_id=d.design_id and v.version=d.current_version)) order by d.updated_at desc) from app_private.designs d join app_private.product_versions pv on pv.product_id=d.product_id and pv.version=(select p.current_version from app_private.products p where p.product_id=d.product_id) where d.customer_id=lead.customer_id and d.source_design_request_id is null),'[]'),'products',coalesce((select jsonb_agg(jsonb_build_object('product_id',p.product_id,'product_version_id',v.product_version_id,'name',v.name,'materials',(select coalesce(jsonb_agg(jsonb_build_object('id',m.product_material_id,'label',m.material_label_snapshot)),'[]') from app_private.product_materials m where m.product_version_id=v.product_version_id),'methods',(select coalesce(jsonb_agg(jsonb_build_object('id',pm.print_method_id,'name',pm.name,'sides',(select coalesce(jsonb_agg(o.option_value),'[]') from app_private.product_options o where o.product_version_id=v.product_version_id and o.print_method_id=pm.print_method_id and o.option_type='PrintSide'))),'[]') from app_private.print_methods pm where exists(select 1 from app_private.product_options o where o.product_version_id=v.product_version_id and o.print_method_id=pm.print_method_id))) order by v.name) from app_private.products p join app_private.product_versions v on v.product_id=p.product_id and v.version=p.current_version where p.status='Published'),'[]')) into result; return result; end $function$;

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
    select jsonb_build_object('storage_key',a.storage_key,'size_bytes',a.size_bytes,'mime_type',a.mime_type) into result from app_private.design_placements pl join app_private.design_versions v using(design_version_id) join app_private.assets a using(asset_id) where v.design_id=d.design_id and pl.asset_id=p_asset_id;
    if result is null then raise exception 'NOT_FOUND' using errcode='P0002'; end if;
    return result;
  end if;
  select jsonb_build_object('design_id',d.design_id,'lead_id',(select c.consultation_id from app_private.sales_consultations c where c.customer_id=d.customer_id and (ident.capability='SalesAdmin' or c.owner_staff_id=staff_id) order by c.updated_at desc limit 1),
    'customer_id',d.customer_id,'product_id',d.product_id,'request_id',req.design_request_id,'request_state',req.state,'request_version',req.version,'requirements',req.requirements,'status',d.status,'current_version',d.current_version,'shared_version',d.shared_version,
    'versions',coalesce((select jsonb_agg(jsonb_build_object('design_version_id',v.design_version_id,'version',v.version,'source',v.source,'review_state',v.review_state,'change_note',v.change_note,'original_channel',v.original_channel,'created_at',v.created_at,'confirmation',(select jsonb_build_object('confirmed_by_user_id',c.confirmed_by_user_id,'confirmed_at',c.confirmed_at,'original_channel',c.original_channel,'staff_note',c.staff_note,'sales_interaction_id',c.sales_interaction_id) from app_private.customer_provided_confirmations c where c.design_version_id=v.design_version_id),'assets',coalesce((select jsonb_agg(jsonb_build_object('asset_id',pl.asset_id,'side',pl.side) order by pl.placement_id) from app_private.design_placements pl where pl.design_version_id=v.design_version_id),'[]')) order by v.version desc) from app_private.design_versions v where v.design_id=d.design_id),'[]'),
    'collaboration',(select coalesce(jsonb_agg(jsonb_build_object('design_version_id',v.design_version_id,'feedback',(select to_jsonb(f) from app_private.design_feedback f where f.design_version_id=v.design_version_id),'replies',coalesce((select jsonb_agg(jsonb_build_object('staff_reply_id',s.staff_reply_id,'reply_text',s.reply_text,'created_at',s.created_at) order by s.created_at) from app_private.staff_replies s where s.design_version_id=v.design_version_id),'[]')) order by v.version desc),'[]') from app_private.design_versions v where v.design_id=d.design_id)) into result;
  return result;
end;
$function$;

CREATE OR REPLACE FUNCTION app_private.staff_design_feedback(p_token_hash text, p_design_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare ident record; staff_id uuid; d app_private.designs; r app_private.design_requests; out jsonb;
begin
 select * into ident from app_private.resolve_session(p_token_hash,'Staff');
 if ident.user_id is null or ident.capability not in ('Sales','SalesAdmin') then raise exception 'AUTHENTICATION_REQUIRED' using errcode='28000'; end if;
 select staff_account_id into staff_id from app_private.staff_accounts where user_id=ident.user_id and status='Active' and roles && array['Sales','SalesAdmin']::text[];
 select * into d from app_private.designs where design_id=p_design_id;
 select * into r from app_private.design_requests where design_request_id=d.source_design_request_id;
 if not found or not exists(select 1 from app_private.sales_consultations c where c.customer_id=r.customer_id and (ident.capability='SalesAdmin' or c.owner_staff_id=staff_id)) then raise exception 'NOT_FOUND' using errcode='P0002'; end if;
 select coalesce(jsonb_agg(jsonb_build_object('design_version_id',v.design_version_id,'feedback',(select to_jsonb(f) from app_private.design_feedback f where f.design_version_id=v.design_version_id),'replies',coalesce((select jsonb_agg(jsonb_build_object('staff_reply_id',s.staff_reply_id,'reply_text',s.reply_text,'created_at',s.created_at) order by s.created_at) from app_private.staff_replies s where s.design_version_id=v.design_version_id),'[]'))),'[]') into out from app_private.design_versions v where v.design_id=d.design_id;
 return out;
end $function$;

CREATE OR REPLACE FUNCTION app_private.staff_design_workspace(p_token text, p_action text, p_lead_id uuid DEFAULT NULL::uuid, p_request_id uuid DEFAULT NULL::uuid, p_design_id uuid DEFAULT NULL::uuid, p_expected_version bigint DEFAULT NULL::bigint, p_asset_id uuid DEFAULT NULL::uuid, p_side text DEFAULT NULL::text, p_x numeric DEFAULT NULL::numeric, p_y numeric DEFAULT NULL::numeric, p_width numeric DEFAULT NULL::numeric, p_height numeric DEFAULT NULL::numeric, p_note text DEFAULT NULL::text, p_key uuid DEFAULT NULL::uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare ident record; staff_id uuid; lead app_private.sales_consultations; req app_private.design_requests; d app_private.designs; v app_private.design_versions; p_version app_private.product_versions; material text; method_id uuid; new_version integer; event_id uuid; request_payload jsonb; prior record; out jsonb;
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
    select print_method_id into method_id from app_private.product_options where product_version_id=req.product_version_id and print_method_id is not null order by option_value limit 1;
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
end $function$;

CREATE OR REPLACE FUNCTION app_private.staff_is_last_admin(p_staff uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select exists (select 1 from app_private.staff_accounts where staff_account_id = p_staff and 'SystemAdmin' = any(roles) and status = 'Active')
     and not exists (select 1 from app_private.staff_accounts where staff_account_id <> p_staff and 'SystemAdmin' = any(roles) and status = 'Active')
$function$;

CREATE OR REPLACE FUNCTION app_private.system_config_save(p_actor uuid, p_expected integer, p_values jsonb, p_request text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare cur app_private.system_configs; next_version integer; changed text[]; cfg uuid; event_id uuid;
begin
  perform app_private.staff_admin_actor(p_actor);
  perform pg_advisory_xact_lock(hashtextextended('system_configs', 0));
  select * into cur from app_private.system_configs order by version desc limit 1;
  if cur.version <> p_expected then raise exception 'VERSION_CONFLICT' using errcode = 'WL409'; end if;
  cur.typed_values := jsonb_build_object('shipping_vnd',30000) || cur.typed_values;
  -- Older clients omit the new keys. A null reference explicitly clears its binding.
  p_values := (cur.typed_values - array['design_service_fee_vnd','company_phone','company_address']) || p_values;
  if p_values->'smtp_secret_reference' = 'null'::jsonb then p_values := p_values-'smtp_secret_reference'; end if;
  if p_values->'vnpay_secret_reference' = 'null'::jsonb then p_values := p_values-'vnpay_secret_reference'; end if;
  if app_private.system_config_valid(p_values) is not true then raise exception 'INVALID_INPUT' using errcode = 'WL422'; end if;
  select coalesce(array_agg(k order by k), '{}') into changed from jsonb_object_keys(p_values || cur.typed_values) k where p_values->k is distinct from cur.typed_values->k;
  if cardinality(changed) = 0 then return app_private.system_config_active(); end if;
  next_version := cur.version + 1;
  insert into app_private.system_configs(version, typed_values, actor_id) values (next_version, p_values, p_actor) returning config_id into cfg;
  insert into app_private.audit_events(actor_id, target_type, target_id, action, outcome, severity, request_id, redacted_details_json)
    values (p_actor, 'SystemConfig', cfg, 'ConfigUpdate', 'Succeeded', 'INFO', p_request, jsonb_build_object('version', next_version, 'keys', to_jsonb(changed)));
  insert into app_private.outbox_events(source_module, source_entity_type, source_entity_id, event_type, payload_json)
    values ('MFG-12', 'SystemConfig', cfg, 'SystemConfigActivated', jsonb_build_object('version', next_version, 'keys', to_jsonb(changed)))
    returning outbox_event_id into event_id;
  insert into app_private.notifications(recipient_user_id, source_event_id, type, title, body, target_route)
    select s.user_id, event_id, 'SystemConfigActivated', 'System configuration updated',
      format('Version %s changed: %s.', next_version, array_to_string(changed, ', ')), null
    from app_private.staff_accounts s join app_private.users u on u.user_id = s.user_id
    where s.status = 'Active' and s.roles && array['SystemAdmin','SalesAdmin']::text[] and u.active and u.closed_at is null;
  return app_private.system_config_active();
end $function$;

CREATE OR REPLACE FUNCTION app_private.resolve_session(p_token_hash text, p_portal text)
 RETURNS TABLE(user_id uuid, capability text)
 LANGUAGE sql
 SET search_path TO ''
AS $function$
  with at_time as materialized (select clock_timestamp() as value),
  renewed as (
    update app_private.sessions s
    set idle_expires_at = least(t.value + interval '30 minutes', s.absolute_expires_at)
    from at_time t, app_private.users u
    where s.token_hash = p_portal || ':' || p_token_hash
      and p_token_hash ~ '^[0-9a-f]{64}$' and p_portal in ('Customer', 'Staff')
      and s.user_id = u.user_id and u.active and u.closed_at is null
      and s.revoked_at is null and s.idle_expires_at > t.value and s.absolute_expires_at > t.value
      and ((p_portal = 'Customer' and u.customer_capability and u.verified_at is not null)
        or (p_portal = 'Staff' and exists (
          select 1 from app_private.staff_accounts a where a.user_id = u.user_id and a.status = 'Active'
        )))
    returning s.user_id
  )
  select renewed.user_id, case when p_portal = 'Customer' then 'Customer' else case when 'SalesAdmin' = any(a.roles) then 'SalesAdmin' when 'Sales' = any(a.roles) then 'Sales' else a.role end end
    from renewed left join app_private.staff_accounts a on a.user_id = renewed.user_id and a.status = 'Active';
$function$;

CREATE OR REPLACE FUNCTION app_private.staff_summary(p_staff uuid)
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select jsonb_build_object('staff_account_id', s.staff_account_id, 'full_name', u.full_name, 'work_email', u.email,
    'role', s.role, 'roles', s.roles, 'status', s.status, 'version', s.version, 'invited_at', s.invited_at, 'activated_at', s.activated_at,
    'deleted_at', s.deleted_at, 'invitation', (select jsonb_build_object('invitation_id', i.invitation_id, 'expires_at', i.expires_at,
      'accepted_at', i.accepted_at, 'delivery_status', i.delivery_status, 'expired', i.accepted_at is null and i.expires_at <= now())
      from app_private.staff_invitations i where i.staff_account_id = s.staff_account_id order by i.created_at desc limit 1),
    'open_work_counts', app_private.staff_open_work(s.staff_account_id),
    'last_active_system_admin', app_private.staff_is_last_admin(s.staff_account_id))
  from app_private.staff_accounts s join app_private.users u on u.user_id = s.user_id where s.staff_account_id = p_staff
$function$;

CREATE OR REPLACE FUNCTION app_private.staff_admin_list(p_actor uuid, p_role text, p_status text, p_query text, p_page integer, p_page_size integer)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare result jsonb;
begin
  perform app_private.staff_admin_actor(p_actor);
  with matched as (
    select s.staff_account_id, u.full_name from app_private.staff_accounts s join app_private.users u on u.user_id = s.user_id
     where (p_role is null or p_role = any(s.roles)) and (p_status is null or s.status = p_status)
       and (p_query is null or u.full_name ilike '%' || p_query || '%' or u.email ilike '%' || p_query || '%'))
  select jsonb_build_object('total', (select count(*) from matched), 'page', p_page, 'page_size', p_page_size,
    'staff_accounts', coalesce((select jsonb_agg(app_private.staff_summary(m.staff_account_id) order by m.full_name, m.staff_account_id)
      from (select * from matched order by full_name, staff_account_id limit p_page_size offset (p_page - 1) * p_page_size) m), '[]'::jsonb))
  into result;
  return result;
end $function$;

CREATE OR REPLACE FUNCTION app_private.staff_invitation_lookup(p_token_hash text)
 RETURNS TABLE(invitation_id uuid, user_id uuid, email text, full_name text, role text, has_password boolean)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select i.invitation_id, u.user_id, u.email, u.full_name, i.role_snapshot, u.auth_user_id is not null
  from app_private.staff_invitations i join app_private.staff_accounts s using (staff_account_id) join app_private.users u on u.user_id = s.user_id
  where i.token_hash = p_token_hash and i.accepted_at is null and i.expires_at > clock_timestamp() and s.status = 'Invited'
    and u.active and u.closed_at is null and u.email = i.email_snapshot and s.roles = i.roles_snapshot
$function$;

CREATE OR REPLACE FUNCTION app_private.staff_accept_invitation(p_token_hash text, p_auth_user uuid)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare inv record; sid uuid;
begin
  select i.invitation_id, i.staff_account_id, u.user_id, u.auth_user_id into inv
  from app_private.staff_invitations i join app_private.staff_accounts s using (staff_account_id) join app_private.users u on u.user_id = s.user_id
  where i.token_hash = p_token_hash and i.accepted_at is null and i.expires_at > clock_timestamp() and s.status = 'Invited'
    and u.active and u.closed_at is null and u.email = i.email_snapshot and s.roles = i.roles_snapshot
  for update of i, s, u;
  if not found or p_auth_user is null or (inv.auth_user_id is not null and inv.auth_user_id <> p_auth_user) then
    raise exception 'INVALID_TOKEN' using errcode = 'WL409';
  end if;
  update app_private.users set auth_user_id = p_auth_user, password_hash = null, version = version + 1, updated_at = clock_timestamp()
   where user_id = inv.user_id;
  update app_private.staff_invitations set accepted_at = clock_timestamp(), version = version + 1 where invitation_id = inv.invitation_id;
  update app_private.staff_accounts set status = 'Active', activated_at = clock_timestamp(), version = version + 1
   where staff_account_id = inv.staff_account_id returning staff_account_id into sid;
  perform app_private.staff_audit(inv.user_id, sid, 'AcceptInvitation', 'invitation:' || inv.invitation_id::text, null);
  return sid;
end $function$;

create or replace function app_private.staff_queue_invitation(p_staff uuid, p_email text, p_role text, p_invitation uuid, p_token_hash text) returns void
language sql security definer set search_path = '' as $$
  update app_private.staff_invitations set expires_at = greatest(created_at, least(expires_at, clock_timestamp())), version = version + 1
   where staff_account_id = p_staff and accepted_at is null and expires_at > clock_timestamp();
  insert into app_private.staff_invitations(invitation_id, staff_account_id, email_snapshot, role_snapshot, roles_snapshot, token_hash, expires_at)
    select p_invitation, p_staff, p_email, s.role, s.roles, p_token_hash, clock_timestamp() + interval '24 hours'
      from app_private.staff_accounts s where s.staff_account_id = p_staff;
  insert into app_private.outbox_events(source_module, source_entity_type, source_entity_id, event_type, payload_json)
   values ('MFG-03', 'StaffInvitation', p_invitation, 'StaffInvitationQueued', jsonb_build_object('invitation_id', p_invitation));
$$;

CREATE OR REPLACE FUNCTION app_private.staff_admin_invite(p_actor uuid, p_key uuid, p_hash text, p_full_name text, p_email text, p_roles text[], p_invitation uuid, p_token_hash text, p_request text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare grants text[] := app_private.canonical_staff_roles(p_roles); saved jsonb; uid uuid; sid uuid; result jsonb;
begin
  perform app_private.staff_admin_actor(p_actor);
  saved := app_private.staff_command_replay(p_actor, p_key, p_hash);
  if saved is not null then return saved; end if;
  if (grants is null or p_roles is distinct from grants or not grants <@ array['Sales','SalesAdmin','SystemAdmin']::text[]) or p_email is null or p_email <> lower(btrim(p_email)) or p_email !~ '^[^\s@]+@[^\s@]+\.[^\s@]+$'
     or char_length(p_email) > 254 or p_full_name is null or p_full_name <> btrim(p_full_name) or char_length(p_full_name) not between 1 and 100 then
    raise exception 'INVALID_INPUT' using errcode = 'WL422';
  end if;
  select user_id into uid from app_private.users where email = p_email for update;
  if uid is not null and exists (select 1 from app_private.staff_accounts where user_id = uid) then
    raise exception 'DUPLICATE_STAFF' using errcode = 'WL409';
  end if;
  -- An existing Customer identity keeps its name and password and must authenticate to accept (edge case 2).
  if uid is null then
    insert into app_private.users(email, full_name, password_hash, customer_capability)
      values (p_email, p_full_name, 'invited:no-password', false) returning user_id into uid;
  end if;
  insert into app_private.staff_accounts(user_id, role, roles, status, invited_at, version)
    values (uid, grants[1], grants, 'Invited', clock_timestamp(), 1) returning staff_account_id into sid;
  perform app_private.staff_queue_invitation(sid, p_email, grants[1], p_invitation, p_token_hash);
  perform app_private.staff_audit(p_actor, sid, 'Invite', p_request, jsonb_build_object('roles', grants));
  result := jsonb_build_object('staff_account_id', sid, 'invitation_id', p_invitation, 'status', 'Invited');
  insert into app_private.staff_admin_commands(actor_id, command_key, payload_hash, result) values (p_actor, p_key, p_hash, result);
  return result;
end $function$;

revoke execute on function app_private.staff_admin_invite(uuid,uuid,text,text,text,text[],uuid,text,text) from public, anon, authenticated, service_role;
grant execute on function app_private.staff_admin_invite(uuid,uuid,text,text,text,text[],uuid,text,text) to weavelink_auth;

create or replace function app_private.staff_admin_invite(p_actor uuid, p_key uuid, p_hash text, p_full_name text, p_email text, p_role text, p_invitation uuid, p_token_hash text, p_request text)
returns jsonb language sql security definer set search_path = '' as $$
  select app_private.staff_admin_invite(p_actor,p_key,p_hash,p_full_name,p_email,array[p_role],p_invitation,p_token_hash,p_request)
$$;

CREATE OR REPLACE FUNCTION app_private.staff_admin_resend(p_actor uuid, p_staff uuid, p_expected bigint, p_invitation uuid, p_token_hash text, p_request text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare cur app_private.staff_accounts; mail text;
begin
  perform app_private.staff_admin_actor(p_actor);
  select * into cur from app_private.staff_accounts where staff_account_id = p_staff for update;
  if not found then raise exception 'NOT_FOUND' using errcode = 'WL404'; end if;
  if cur.version <> p_expected then raise exception 'VERSION_CONFLICT' using errcode = 'WL409'; end if;
  if cur.status <> 'Invited' then raise exception 'INVALID_TRANSITION' using errcode = 'WL409'; end if;
  select email into mail from app_private.users where user_id = cur.user_id;
  perform app_private.staff_queue_invitation(p_staff, mail, cur.role, p_invitation, p_token_hash);
  update app_private.staff_accounts set version = version + 1 where staff_account_id = p_staff;
  perform app_private.staff_audit(p_actor, p_staff, 'ResendInvitation', p_request, null);
  return app_private.staff_summary(p_staff) || jsonb_build_object('invitation_id', p_invitation);
end $function$;

CREATE OR REPLACE FUNCTION app_private.staff_admin_update(p_actor uuid, p_staff uuid, p_expected bigint, p_changes jsonb, p_request text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare cur app_private.staff_accounts; usr app_private.users; new_roles text[]; new_status text; new_name text; new_email text; changed text[] := '{}';
begin
  perform pg_advisory_xact_lock(189031481, 48);
  perform app_private.staff_admin_actor(p_actor);
  select * into cur from app_private.staff_accounts where staff_account_id = p_staff for update;
  if not found then raise exception 'NOT_FOUND' using errcode = 'WL404'; end if;
  if cur.version <> p_expected then raise exception 'VERSION_CONFLICT' using errcode = 'WL409'; end if;
  if cur.status = 'Deleted' then raise exception 'INVALID_TRANSITION' using errcode = 'WL409'; end if;
  if exists (select 1 from jsonb_object_keys(p_changes) k where k not in ('full_name','work_email','role','roles','status')) then
    raise exception 'INVALID_INPUT' using errcode = 'WL422';
  end if;
  select * into usr from app_private.users where user_id = cur.user_id for update;
  if p_changes ? 'roles' then
    if jsonb_typeof(p_changes->'roles') is distinct from 'array' or p_changes ? 'role' then
      raise exception 'INVALID_INPUT' using errcode = 'WL422';
    end if;
    new_roles := array(select jsonb_array_elements_text(p_changes->'roles'));
    if new_roles is distinct from app_private.canonical_staff_roles(new_roles) then
      raise exception 'INVALID_INPUT' using errcode = 'WL422';
    end if;
  elsif p_changes ? 'role' then
    new_roles := array[p_changes->>'role'];
  else
    new_roles := cur.roles;
  end if;
  new_status := coalesce(p_changes->>'status', cur.status);
  new_name := coalesce(p_changes->>'full_name', usr.full_name);
  new_email := coalesce(p_changes->>'work_email', usr.email);
  if (cardinality(new_roles) not between 1 and 3 or not new_roles <@ array['Sales','SalesAdmin','SystemAdmin']::text[]) or new_email <> lower(btrim(new_email)) or new_email !~ '^[^\s@]+@[^\s@]+\.[^\s@]+$'
     or char_length(new_email) > 254 or new_name <> btrim(new_name) or char_length(new_name) not between 1 and 100 then
    raise exception 'INVALID_INPUT' using errcode = 'WL422';
  end if;
  -- BR-002: Active <-> Suspended here; Invited becomes Active only by accepting, Deleted only by soft delete.
  if new_status <> cur.status and not ((cur.status = 'Active' and new_status = 'Suspended') or (cur.status = 'Suspended' and new_status = 'Active')) then
    raise exception 'INVALID_TRANSITION' using errcode = 'WL409';
  end if;
  if (not 'SystemAdmin' = any(new_roles) or new_status <> 'Active') and app_private.staff_is_last_admin(p_staff) then
    raise exception 'LAST_ADMIN' using errcode = 'WL409';
  end if;
  if ((new_status = 'Suspended' and cur.status <> 'Suspended') or ('Sales' = any(cur.roles) and not 'Sales' = any(new_roles))) and app_private.staff_open_work_total(app_private.staff_open_work(p_staff)) > 0 then
    raise exception 'OPEN_WORK' using errcode = 'WL409';
  end if;
  if new_email <> usr.email and exists (select 1 from app_private.users where email = new_email) then
    raise exception 'DUPLICATE_EMAIL' using errcode = 'WL409';
  end if;
  if new_name <> usr.full_name then changed := array_append(changed, 'full_name'); end if;
  if new_email <> usr.email then changed := array_append(changed, 'work_email'); end if;
  if new_roles is distinct from cur.roles then changed := array_append(changed, 'role'); end if;
  if new_status <> cur.status then changed := array_append(changed, 'status'); end if;
  if cardinality(changed) = 0 then return app_private.staff_summary(p_staff); end if;
  update app_private.users set full_name = new_name, email = new_email, version = version + 1, updated_at = clock_timestamp()
   where user_id = cur.user_id and (new_name <> full_name or new_email <> email);
  update app_private.staff_accounts set role = new_roles[1], roles = new_roles, status = new_status, version = version + 1 where staff_account_id = p_staff;
  -- A pending invitation names the old email or role; the admin resends a fresh one.
  if cur.status = 'Invited' and ('work_email' = any(changed) or 'role' = any(changed)) then
    update app_private.staff_invitations set expires_at = greatest(created_at, least(expires_at, clock_timestamp())), version = version + 1
     where staff_account_id = p_staff and accepted_at is null and expires_at > clock_timestamp();
  end if;
  if 'role' = any(changed) or 'status' = any(changed) or 'work_email' = any(changed) then perform app_private.staff_revoke_sessions(cur.user_id); end if;
  perform app_private.staff_audit(p_actor, p_staff, 'Update', p_request, jsonb_build_object('fields', to_jsonb(changed), 'roles', new_roles, 'status', new_status));
  return app_private.staff_summary(p_staff);
end $function$;

CREATE OR REPLACE FUNCTION app_private.staff_admin_delete(p_actor uuid, p_staff uuid, p_expected bigint, p_confirmation text, p_key uuid, p_hash text, p_request text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare saved jsonb; cur app_private.staff_accounts; mail text; revoked integer; audit uuid; result jsonb;
begin
  perform pg_advisory_xact_lock(189031481, 48);
  perform app_private.staff_admin_actor(p_actor);
  saved := app_private.staff_command_replay(p_actor, p_key, p_hash);
  if saved is not null then return saved; end if;
  select * into cur from app_private.staff_accounts where staff_account_id = p_staff for update;
  if not found then raise exception 'NOT_FOUND' using errcode = 'WL404'; end if;
  if cur.version <> p_expected then raise exception 'VERSION_CONFLICT' using errcode = 'WL409'; end if;
  if cur.status = 'Deleted' then raise exception 'INVALID_TRANSITION' using errcode = 'WL409'; end if;
  select email into mail from app_private.users where user_id = cur.user_id;
  if p_confirmation is null or lower(btrim(p_confirmation)) <> mail then raise exception 'CONFIRMATION_MISMATCH' using errcode = 'WL422'; end if;
  if app_private.staff_is_last_admin(p_staff) then raise exception 'LAST_ADMIN' using errcode = 'WL409'; end if;
  if app_private.staff_open_work_total(app_private.staff_open_work(p_staff)) > 0 then raise exception 'OPEN_WORK' using errcode = 'WL409'; end if;
  update app_private.staff_accounts set status = 'Deleted', deleted_at = clock_timestamp(), version = version + 1 where staff_account_id = p_staff;
  update app_private.staff_invitations set expires_at = greatest(created_at, least(expires_at, clock_timestamp())), version = version + 1
   where staff_account_id = p_staff and accepted_at is null and expires_at > clock_timestamp();
  revoked := app_private.staff_revoke_sessions(cur.user_id);
  audit := app_private.staff_audit(p_actor, p_staff, 'SoftDelete', p_request, jsonb_build_object('revoked_session_count', revoked));
  result := jsonb_build_object('staff_account_id', p_staff, 'status', 'Deleted', 'revoked_session_count', revoked, 'audit_event_id', audit);
  insert into app_private.staff_admin_commands(actor_id, command_key, payload_hash, result) values (p_actor, p_key, p_hash, result);
  return result;
end $function$;

alter policy notification_order_target on app_private.orders
  using (((customer_id = (NULLIF(current_setting('app.notice_user'::text, true), ''::text))::uuid) OR ((( SELECT current_setting('app.notice_capability'::text, true) AS current_setting) = 'SalesAdmin'::text) AND (EXISTS ( SELECT 1
   FROM app_private.staff_accounts s
  WHERE ((s.user_id = (NULLIF(current_setting('app.notice_user'::text, true), ''::text))::uuid) AND ('SalesAdmin'::text = any(s.roles)) AND (s.status = 'Active'::text)))))));

alter policy order_notice_insert on app_private.notifications
  with check ((EXISTS ( SELECT 1
   FROM ((app_private.outbox_events e
     JOIN app_private.order_events oe ON ((oe.event_id = e.source_entity_id)))
     JOIN app_private.orders o ON ((o.order_id = oe.order_id)))
  WHERE ((e.outbox_event_id = notifications.source_event_id) AND (e.source_module = 'MFG-06'::text) AND (e.source_entity_type = 'OrderEvent'::text) AND ((notifications.recipient_user_id = o.customer_id) OR (EXISTS ( SELECT 1
           FROM app_private.staff_accounts s
          WHERE ((s.user_id = notifications.recipient_user_id) AND ('SalesAdmin'::text = any(s.roles)) AND (s.status = 'Active'::text)))))))));

alter policy sales_notice_target on app_private.sales_consultations
  using (((current_setting('app.notice_capability'::text, true) = 'SalesAdmin'::text) OR ((current_setting('app.notice_capability'::text, true) = 'Sales'::text) AND (pipeline_stage <> 'LEAD_IN'::text) AND (EXISTS ( SELECT 1
   FROM app_private.staff_accounts s
  WHERE ((s.staff_account_id = sales_consultations.owner_staff_id) AND (s.user_id = (NULLIF(current_setting('app.notice_user'::text, true), ''::text))::uuid) AND (s.status = 'Active'::text) AND ('Sales'::text = any(s.roles))))))));

alter policy request_notice_insert on app_private.notifications
  with check (((EXISTS ( SELECT 1
   FROM app_private.outbox_events e
  WHERE ((e.outbox_event_id = notifications.source_event_id) AND (e.source_module = 'MFG-05'::text) AND (e.event_type = ANY (ARRAY['DesignRequestSubmitted'::text, 'DesignRequestCancelled'::text, 'DesignFeeAccepted'::text]))))) AND (EXISTS ( SELECT 1
   FROM app_private.staff_accounts s
  WHERE ((s.user_id = notifications.recipient_user_id) AND ('SalesAdmin'::text = any(s.roles)) AND (s.status = 'Active'::text))))));

alter policy sales_interaction_scope on app_private.sales_interactions
  using (((current_setting('app.sales_role'::text, true) = 'SalesAdmin'::text) OR (EXISTS ( SELECT 1
   FROM app_private.sales_consultations c
  WHERE ((c.consultation_id = sales_interactions.consultation_id) AND (c.owner_staff_id = sales_interactions.actor_staff_id) AND (sales_interactions.actor_staff_id = ( SELECT staff_accounts.staff_account_id
           FROM app_private.staff_accounts
          WHERE ((staff_accounts.user_id = (NULLIF(current_setting('app.sales_actor'::text, true), ''::text))::uuid) AND ('Sales'::text = any(staff_accounts.roles)) AND (staff_accounts.status = 'Active'::text)))))))));

alter policy sales_note_scope on app_private.sales_notes
  using (((current_setting('app.sales_role'::text, true) = 'SalesAdmin'::text) OR (EXISTS ( SELECT 1
   FROM app_private.sales_consultations c
  WHERE ((c.consultation_id = sales_notes.consultation_id) AND (c.owner_staff_id = sales_notes.author_staff_id) AND (sales_notes.author_staff_id = ( SELECT staff_accounts.staff_account_id
           FROM app_private.staff_accounts
          WHERE ((staff_accounts.user_id = (NULLIF(current_setting('app.sales_actor'::text, true), ''::text))::uuid) AND ('Sales'::text = any(staff_accounts.roles)) AND (staff_accounts.status = 'Active'::text)))))))));

alter policy sales_review_scope on app_private.sales_admin_reviews
  using (((current_setting('app.sales_role'::text, true) = 'SalesAdmin'::text) OR (EXISTS ( SELECT 1
   FROM app_private.sales_consultations c
  WHERE ((c.consultation_id = sales_admin_reviews.consultation_id) AND (c.owner_staff_id = sales_admin_reviews.requested_by) AND (sales_admin_reviews.requested_by = ( SELECT staff_accounts.staff_account_id
           FROM app_private.staff_accounts
          WHERE ((staff_accounts.user_id = (NULLIF(current_setting('app.sales_actor'::text, true), ''::text))::uuid) AND ('Sales'::text = any(staff_accounts.roles)) AND (staff_accounts.status = 'Active'::text)))))))));

alter policy design_customer_active_sales_read on app_private.staff_accounts
  using ((('Sales'::text = any(roles)) AND (status = 'Active'::text) AND (EXISTS ( SELECT 1
   FROM app_private.sales_consultations c
  WHERE ((c.owner_staff_id = staff_accounts.staff_account_id) AND (c.customer_id = (NULLIF(current_setting('app.design_customer'::text, true), ''::text))::uuid) AND (c.customer_model IS NOT NULL) AND (c.pipeline_stage <> ALL (ARRAY['CLOSED_WON'::text, 'CLOSED_LOST'::text])))))));
