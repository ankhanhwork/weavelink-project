-- R5 foundation: canonical CRM leads and append-only assignment history.
create role weavelink_sales nologin noinherit;
grant usage on schema app_private to weavelink_sales;
grant weavelink_sales to weavelink_web,postgres;

create table app_private.sales_consultations (
  consultation_id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references app_private.users(user_id),
  customer_model text check(customer_model in ('BusinessBuyer','ResellerShop')),
  pipeline_stage text not null default 'LEAD_IN' check(pipeline_stage in ('LEAD_IN','ASSIGNED','CONTACTED','QUALIFIED','DESIGN_CONSULTATION','PROPOSAL_QUOTATION','CLOSED_WON','CLOSED_LOST')),
  owner_staff_id uuid references app_private.staff_accounts(staff_account_id),
  design_source text,
  design_readiness text not null default 'NotReady' check(design_readiness in ('NotReady','ReadyForQuotation')),
  version bigint not null default 1 check(version>0),
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  check((pipeline_stage='LEAD_IN' and owner_staff_id is null) or (pipeline_stage<>'LEAD_IN' and owner_staff_id is not null)),
  check(customer_model is not null or pipeline_stage in ('LEAD_IN','CLOSED_LOST'))
);
create unique index sales_one_open_customer on app_private.sales_consultations(customer_id) where pipeline_stage not in ('CLOSED_WON','CLOSED_LOST');
create table app_private.sales_assignment_history (
  assignment_id uuid primary key default gen_random_uuid(),
  consultation_id uuid not null references app_private.sales_consultations(consultation_id),
  staff_account_id uuid not null references app_private.staff_accounts(staff_account_id),
  assigned_by uuid not null references app_private.staff_accounts(staff_account_id),
  assigned_at timestamptz not null default now(), ended_at timestamptz
);
create unique index sales_assignment_one_active on app_private.sales_assignment_history(consultation_id) where ended_at is null;
alter table app_private.sales_consultations enable row level security;
alter table app_private.sales_assignment_history enable row level security;
revoke all on app_private.sales_consultations,app_private.sales_assignment_history from public,anon,authenticated,service_role;
grant select on app_private.sales_consultations,app_private.sales_assignment_history to weavelink_sales;
create policy sales_consultation_scope on app_private.sales_consultations for select to weavelink_sales using(
  current_setting('app.sales_role',true)='SalesAdmin' or (current_setting('app.sales_role',true)='Sales' and pipeline_stage<>'LEAD_IN' and owner_staff_id=nullif(current_setting('app.sales_actor',true),'')::uuid)
);
create policy sales_assignment_scope on app_private.sales_assignment_history for select to weavelink_sales using(
  current_setting('app.sales_role',true)='SalesAdmin' or (current_setting('app.sales_role',true)='Sales' and exists(select 1 from app_private.sales_consultations c where c.consultation_id=sales_assignment_history.consultation_id and c.owner_staff_id=nullif(current_setting('app.sales_actor',true),'')::uuid))
);

create table app_private.sales_commands (
 actor_id uuid not null references app_private.users(user_id), command_key uuid not null,
 payload jsonb not null, result jsonb not null, primary key(actor_id,command_key)
);
alter table app_private.sales_commands enable row level security;
revoke all on app_private.sales_commands from public,anon,authenticated,service_role;

-- This boundary resolves the session itself; callers cannot submit actor/role claims.
create function app_private.sales_pipeline(p_token text,p_action text,p_body jsonb default '{}'::jsonb,p_key uuid default null)
returns jsonb language plpgsql security definer set search_path='' as $$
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
     'sales',case when ident.capability='SalesAdmin' then coalesce((select jsonb_agg(jsonb_build_object('user_id',s.user_id,'full_name',u.full_name)) from app_private.staff_accounts s join app_private.users u on u.user_id=s.user_id where s.role='Sales' and s.status='Active' and u.active),'[]'::jsonb) else '[]'::jsonb end,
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
     select s.staff_account_id,s.user_id into target from app_private.staff_accounts s join app_private.users u on u.user_id=s.user_id where s.user_id=(p_body->>'sales_user_id')::uuid and s.role='Sales' and s.status='Active' and u.active for share of s,u;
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
end $$;
revoke all on function app_private.sales_pipeline(text,text,jsonb,uuid) from public,anon,authenticated,service_role;
grant execute on function app_private.sales_pipeline(text,text,jsonb,uuid) to weavelink_auth;
