-- Staff plan 1.4 (S27 §3.11 D-04, MFG-05 BR-003, MFG-08 BR-002): Sales Admin sets/changes an absolute future
-- committed_due_at on an assigned request; lead (re)assignment moves only that lead's requests and keeps their dates;
-- the Board counts missing and overdue commitments separately (missing is never overdue).
grant update(committed_due_at) on app_private.design_requests to weavelink_design_admin;

create function app_private.guard_committed_due() returns trigger language plpgsql set search_path='' as $$
begin
  if new.committed_due_at is distinct from old.committed_due_at and (new.committed_due_at is null or new.committed_due_at<=now() or new.state not in ('Assigned','InProgress')) then
    raise exception 'INVALID_COMMITTED_DUE' using errcode='23514';
  end if;
  return new;
end $$;
create trigger design_request_committed_due before update of committed_due_at on app_private.design_requests for each row execute function app_private.guard_committed_due();

create or replace function app_private.sales_pipeline(p_token text, p_action text, p_body jsonb default '{}'::jsonb, p_key uuid default null::uuid)
 returns jsonb language plpgsql security definer set search_path to '' as $function$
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
     perform 1 from app_private.design_requests where consultation_id=lead.consultation_id order by design_request_id for update;
     update app_private.customer_assignments set active=false,ended_at=now(),version=version+1 where customer_id=lead.customer_id and active;
     insert into app_private.customer_assignments(customer_id,sales_user_id,assigned_by_user_id) values(lead.customer_id,target.user_id,ident.user_id);
     update app_private.sales_assignment_history set ended_at=now() where consultation_id=lead.consultation_id and ended_at is null;
     insert into app_private.sales_assignment_history(consultation_id,staff_account_id,assigned_by) values(lead.consultation_id,target.staff_account_id,actor_staff);
     -- Only this lead's requests follow the owner (staff plan 1.1/1.4); committed_due_at is never touched here.
     update app_private.design_requests set assignee_staff_id=target.staff_account_id,state=case when state='Approved' then 'Assigned' else state end,version=version+1,updated_at=now()
     where consultation_id=lead.consultation_id and ((state='Approved' and assignee_staff_id is null) or state in ('Assigned','InProgress'));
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

create or replace function app_private.sales_pipeline_search(p_token_hash text, p_stage text default null::text, p_model text default null::text, p_search text default null::text, p_page integer default 1)
 returns jsonb language plpgsql security definer set search_path to '' as $function$
declare ident record; staff uuid; result jsonb; total integer;
begin
 select * into ident from app_private.resolve_session(p_token_hash,'Staff');
 if ident.user_id is null or ident.capability not in ('Sales','SalesAdmin') then raise exception 'AUTHENTICATION_REQUIRED' using errcode='28000'; end if;
 select staff_account_id into staff from app_private.staff_accounts where user_id=ident.user_id and status='Active' and roles && array['Sales','SalesAdmin']::text[];
 if not found then raise exception 'FORBIDDEN' using errcode='42501'; end if;
 if p_page not between 1 and 10000 or (p_stage is not null and p_stage not in ('LEAD_IN','ASSIGNED','CONTACTED','QUALIFIED','DESIGN_CONSULTATION','PROPOSAL_QUOTATION','NEGOTIATION','CLOSED_WON','CLOSED_LOST')) or (p_model is not null and p_model not in ('BusinessBuyer','ResellerShop')) or char_length(coalesce(p_search,''))>100 then raise exception 'INVALID_FILTER' using errcode='22023'; end if;
 select count(*)::integer into total from app_private.sales_consultations c join app_private.users u on u.user_id=c.customer_id where (ident.capability='SalesAdmin' or (c.owner_staff_id=staff and c.pipeline_stage<>'LEAD_IN')) and (p_stage is null or c.pipeline_stage=p_stage) and (p_model is null or c.customer_model=p_model) and (nullif(btrim(p_search),'') is null or u.full_name ilike '%'||btrim(p_search)||'%');
 select coalesce(jsonb_agg(to_jsonb(x) order by x.updated_at desc,x.consultation_id),'[]') into result from (
   select c.consultation_id,c.customer_id,u.full_name,c.customer_model,c.pipeline_stage,c.owner_staff_id,c.version,c.updated_at,
     (select count(*)::integer from app_private.design_requests r where r.consultation_id=c.consultation_id) as request_count,
     (select count(*)::integer from app_private.design_requests r where r.consultation_id=c.consultation_id and r.state in ('Submitted','UnderReview')) as requests_awaiting_assessment,
     (select count(*)::integer from app_private.design_requests r where r.consultation_id=c.consultation_id and r.state in ('Assigned','InProgress') and r.committed_due_at is null) as requests_due_missing,
     (select count(*)::integer from app_private.design_requests r where r.consultation_id=c.consultation_id and r.state in ('Assigned','InProgress') and r.committed_due_at<now()) as requests_overdue,
     (select max(r.created_at) from app_private.design_requests r where r.consultation_id=c.consultation_id) as last_request_at
   from app_private.sales_consultations c join app_private.users u on u.user_id=c.customer_id
   where (ident.capability='SalesAdmin' or (c.owner_staff_id=staff and c.pipeline_stage<>'LEAD_IN')) and (p_stage is null or c.pipeline_stage=p_stage) and (p_model is null or c.customer_model=p_model) and (nullif(btrim(p_search),'') is null or u.full_name ilike '%'||btrim(p_search)||'%')
   order by c.updated_at desc,c.consultation_id limit 12 offset (p_page-1)*12) x;
 return jsonb_build_object('leads',result,'total',total,'page',p_page,'page_size',12,'can_assign',ident.capability='SalesAdmin',
  'sales',case when ident.capability='SalesAdmin' then coalesce((select jsonb_agg(jsonb_build_object('user_id',s.user_id,'full_name',u.full_name)) from app_private.staff_accounts s join app_private.users u on u.user_id=s.user_id where 'Sales' = any(s.roles) and s.status='Active' and u.active),'[]') else '[]' end,
  'customers',case when ident.capability='SalesAdmin' then coalesce((select jsonb_agg(jsonb_build_object('user_id',x.user_id,'full_name',x.full_name)) from (select distinct u.user_id,u.full_name from app_private.users u join app_private.design_requests r on r.customer_id=u.user_id where u.active and not exists(select 1 from app_private.sales_consultations c where c.customer_id=u.user_id and c.pipeline_stage not in ('CLOSED_WON','CLOSED_LOST')) limit 100) x),'[]') else '[]' end);
end $function$;
