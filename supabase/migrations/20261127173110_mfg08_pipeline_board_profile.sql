-- Staff plan 1.5 (S27 §3.3–3.12, S28; MFG-08 F-SALES-005..008, BR-010): stage gates for Lost/Won/Reopen, stage history,
-- Board/List tabs and filters, lead edit, Activity and Admin Review notifications.

-- Closed leads keep their last owner when they had one; a Lead In lead can be closed (Lost by Sales Admin, Won by deposit).
alter table app_private.sales_consultations drop constraint sales_consultations_check;
alter table app_private.sales_consultations add constraint sales_consultations_check check(
  (pipeline_stage='LEAD_IN' and owner_staff_id is null) or pipeline_stage in ('CLOSED_WON','CLOSED_LOST') or owner_staff_id is not null);
alter table app_private.sales_consultations
  add column lost_reason text check(lost_reason in ('PriceNotAccepted','BelowMOQ','DeadlineNotFeasible','ChoseAnotherSupplier','NoResponse','RequirementsChanged','Duplicate','Other')),
  add column lost_note text check(char_length(lost_note)<=500),
  add column stage_entered_at timestamptz not null default now();
-- TR-06: a lost lead always has a reason; Other needs a note.
alter table app_private.sales_consultations add constraint sales_consultations_lost_reason check(
  (pipeline_stage='CLOSED_LOST')=(lost_reason is not null) and (lost_reason is distinct from 'Other' or nullif(btrim(lost_note),'') is not null));

-- Stage history: one row per stage entered; actor is null for system moves (lead creation, deposit → Closed Won).
create table app_private.sales_stage_history(
  history_id uuid primary key default gen_random_uuid(),
  consultation_id uuid not null references app_private.sales_consultations,
  from_stage text, to_stage text not null, actor_staff_id uuid references app_private.staff_accounts,
  reason text, note text, occurred_at timestamptz not null default now());
create index sales_stage_history_lead on app_private.sales_stage_history(consultation_id,occurred_at desc);
alter table app_private.sales_stage_history enable row level security;
revoke all on app_private.sales_stage_history from public,anon,authenticated,service_role;
insert into app_private.sales_stage_history(consultation_id,from_stage,to_stage,occurred_at) select consultation_id,null,pipeline_stage,created_at from app_private.sales_consultations;

create function app_private.sales_stage_entered() returns trigger language plpgsql set search_path='' as $$
begin
  if new.pipeline_stage is distinct from old.pipeline_stage then new.stage_entered_at:=now(); end if;
  return new;
end $$;
create trigger sales_stage_entered before update of pipeline_stage on app_private.sales_consultations for each row execute function app_private.sales_stage_entered();

create function app_private.sales_stage_track() returns trigger language plpgsql security definer set search_path='' as $$
begin
  if tg_op='INSERT' or new.pipeline_stage is distinct from old.pipeline_stage then
    insert into app_private.sales_stage_history(consultation_id,from_stage,to_stage,actor_staff_id,reason,note)
    values(new.consultation_id,case when tg_op='UPDATE' then old.pipeline_stage end,new.pipeline_stage,nullif(current_setting('app.stage_actor',true),'')::uuid,new.lost_reason,new.lost_note);
  end if;
  return null;
end $$;
create trigger sales_stage_track after insert or update of pipeline_stage on app_private.sales_consultations for each row execute function app_private.sales_stage_track();

-- TR-05 / D-05: a linked order moving AwaitingDeposit → Confirmed closes the customer's open lead as Won, from any open stage.
-- Later cancellation/refund never moves it back. A known buyer_type classifies an Unclassified lead.
create function app_private.sales_close_won_on_deposit() returns trigger language plpgsql security definer set search_path='' as $$
begin
  perform set_config('app.stage_actor','',true);
  update app_private.sales_consultations set pipeline_stage='CLOSED_WON',customer_model=coalesce(customer_model,new.buyer_type),version=version+1,updated_at=now()
  where customer_id=new.customer_id and pipeline_stage not in ('CLOSED_WON','CLOSED_LOST') and created_at<=new.created_at;
  return null;
end $$;
create trigger order_deposit_closes_lead after update of status on app_private.orders for each row
  when (old.status='AwaitingDeposit' and new.status='Confirmed') execute function app_private.sales_close_won_on_deposit();

-- Forward moves (TR-03), Lost with reason (TR-06), Won is system-only (TR-05), Admin-only reopen (TR-07); no backward moves (TR-04).
create or replace function app_private.sales_advance(p_token text, p_id uuid, p_version bigint, p_stage text, p_fields jsonb default '{}'::jsonb)
 returns jsonb language plpgsql security definer set search_path to '' as $function$
declare ident record; staff uuid; c app_private.sales_consultations; v_reason text; v_note text;
begin
 select * into ident from app_private.resolve_session(p_token,'Staff');
 if ident.user_id is null then raise exception 'AUTHENTICATION_REQUIRED' using errcode='28000'; end if;
 select staff_account_id into staff from app_private.staff_accounts where user_id=ident.user_id and roles && array['Sales','SalesAdmin']::text[] and status='Active';
 if not found then raise exception 'FORBIDDEN' using errcode='42501'; end if;
 select * into c from app_private.sales_consultations where consultation_id=p_id for update;
 if not found or (ident.capability='Sales' and (c.owner_staff_id is distinct from staff or c.pipeline_stage='LEAD_IN')) then raise exception 'NOT_FOUND' using errcode='P0002'; end if;
 if c.version<>p_version then raise exception 'VERSION_CONFLICT' using errcode='40001'; end if;
 perform set_config('app.stage_actor',staff::text,true);
 if p_stage='CLOSED_WON' then raise exception 'CLOSED_WON_AUTOMATIC' using errcode='22023';
 elsif p_stage='CLOSED_LOST' then
  if c.pipeline_stage in ('CLOSED_WON','CLOSED_LOST') then raise exception 'INVALID_STAGE_MOVE' using errcode='22023'; end if;
  v_reason:=p_fields->>'lost_reason'; v_note:=nullif(btrim(coalesce(p_fields->>'lost_note','')),'');
  if v_reason is null or v_reason not in ('PriceNotAccepted','BelowMOQ','DeadlineNotFeasible','ChoseAnotherSupplier','NoResponse','RequirementsChanged','Duplicate','Other')
    or (v_reason='Other' and v_note is null) or char_length(coalesce(v_note,''))>500 then raise exception 'LOST_REASON_REQUIRED' using errcode='23514'; end if;
  if exists(select 1 from app_private.orders o where o.customer_id=c.customer_id and o.created_at>=c.created_at and o.status not in ('Cancelled','Completed')) then raise exception 'ACTIVE_ORDER' using errcode='23514'; end if;
 elsif c.pipeline_stage in ('CLOSED_WON','CLOSED_LOST') then
  if ident.capability<>'SalesAdmin' then raise exception 'FORBIDDEN' using errcode='42501'; end if;
  if p_stage not in ('QUALIFIED','DESIGN_CONSULTATION','PROPOSAL_QUOTATION') then raise exception 'INVALID_STAGE_MOVE' using errcode='22023'; end if;
  if c.customer_model is null or not exists(select 1 from app_private.staff_accounts where staff_account_id=c.owner_staff_id and status='Active' and 'Sales'=any(roles)) then raise exception 'REOPEN_OWNER_REQUIRED' using errcode='23514'; end if;
  if exists(select 1 from app_private.sales_consultations o where o.customer_id=c.customer_id and o.consultation_id<>c.consultation_id and o.pipeline_stage not in ('CLOSED_WON','CLOSED_LOST')) then raise exception 'OPEN_LEAD_EXISTS' using errcode='23514'; end if;
  if c.requirement_summary is null or c.product_interest is null or c.estimated_quantity is null or c.requested_deadline is null then raise exception 'QUALIFICATION_REQUIRED' using errcode='23514'; end if;
  if p_stage<>'QUALIFIED' and c.design_source is null then raise exception 'DESIGN_SOURCE_REQUIRED' using errcode='23514'; end if;
  if p_stage='PROPOSAL_QUOTATION' and c.design_readiness is distinct from 'ReadyForQuotation' then raise exception 'DESIGN_NOT_READY' using errcode='23514'; end if;
 elsif p_stage='CONTACTED' and c.pipeline_stage='ASSIGNED' then
  if not exists(select 1 from app_private.sales_interactions i join app_private.sales_assignment_history a on a.consultation_id=i.consultation_id and a.staff_account_id=i.actor_staff_id where i.consultation_id=p_id and a.assigned_at<=i.occurred_at and (a.ended_at is null or i.occurred_at<a.ended_at)) then raise exception 'INTERACTION_REQUIRED' using errcode='23514'; end if;
 elsif p_stage='QUALIFIED' and c.pipeline_stage='CONTACTED' then
  update app_private.sales_consultations set requirement_summary=coalesce(nullif(btrim(p_fields->>'requirement_summary'),''),requirement_summary),product_interest=coalesce(nullif(btrim(p_fields->>'product_interest'),''),product_interest),estimated_quantity=coalesce(nullif(p_fields->>'estimated_quantity','')::integer,estimated_quantity),requested_deadline=coalesce(nullif(p_fields->>'requested_deadline','')::date,requested_deadline) where consultation_id=p_id returning * into c;
  if c.requirement_summary is null or char_length(c.requirement_summary) not between 10 and 200 or c.product_interest is null or c.estimated_quantity is null or c.requested_deadline is null then raise exception 'QUALIFICATION_REQUIRED' using errcode='23514'; end if;
 elsif p_stage='DESIGN_CONSULTATION' and c.pipeline_stage='QUALIFIED' then
  if (c.customer_model='ResellerShop' and p_fields->>'design_source'<>'CustomerProvided') or (c.customer_model='BusinessBuyer' and coalesce(p_fields->>'design_source','') not in ('CustomerProvided','DonySupportRequired')) then raise exception 'DESIGN_SOURCE_REQUIRED' using errcode='23514'; end if;
  update app_private.sales_consultations set design_source=p_fields->>'design_source' where consultation_id=p_id returning * into c;
 elsif p_stage='PROPOSAL_QUOTATION' and c.pipeline_stage='DESIGN_CONSULTATION' then
  if c.design_readiness is distinct from 'ReadyForQuotation' then raise exception 'DESIGN_NOT_READY' using errcode='23514'; end if;
 else raise exception 'INVALID_STAGE_MOVE' using errcode='22023';
 end if;
 update app_private.sales_consultations set pipeline_stage=p_stage,lost_reason=case when p_stage='CLOSED_LOST' then v_reason end,lost_note=case when p_stage='CLOSED_LOST' then v_note end,version=version+1,updated_at=now() where consultation_id=p_id returning * into c;
 return to_jsonb(c);
end $function$;

-- S27 §3.13 #14 Edit lead (owner or Sales Admin, open leads): the qualification fields that exist on the lead today.
create function app_private.sales_update_lead(p_token text, p_id uuid, p_version bigint, p_fields jsonb)
 returns jsonb language plpgsql security definer set search_path to '' as $function$
declare ident record; staff uuid; c app_private.sales_consultations; v_sum text; v_prod text; v_qty integer; v_deadline date;
begin
 select * into ident from app_private.resolve_session(p_token,'Staff');
 if ident.user_id is null then raise exception 'AUTHENTICATION_REQUIRED' using errcode='28000'; end if;
 select staff_account_id into staff from app_private.staff_accounts where user_id=ident.user_id and roles && array['Sales','SalesAdmin']::text[] and status='Active';
 if not found then raise exception 'FORBIDDEN' using errcode='42501'; end if;
 select * into c from app_private.sales_consultations where consultation_id=p_id for update;
 if not found or (ident.capability='Sales' and (c.owner_staff_id is distinct from staff or c.pipeline_stage='LEAD_IN')) then raise exception 'NOT_FOUND' using errcode='P0002'; end if;
 if c.version<>p_version then raise exception 'VERSION_CONFLICT' using errcode='40001'; end if;
 if c.pipeline_stage in ('CLOSED_WON','CLOSED_LOST') then raise exception 'LEAD_CLOSED' using errcode='23514'; end if;
 v_sum:=nullif(btrim(coalesce(p_fields->>'requirement_summary','')),''); v_prod:=nullif(btrim(coalesce(p_fields->>'product_interest','')),'');
 v_qty:=nullif(p_fields->>'estimated_quantity','')::integer; v_deadline:=nullif(p_fields->>'requested_deadline','')::date;
 if (v_sum is not null and char_length(v_sum) not between 10 and 200) or char_length(coalesce(v_prod,''))>200 or v_qty<1 then raise exception 'INVALID_LEAD_FIELDS' using errcode='23514'; end if;
 -- From Qualified on, the Contacted exit gate stays satisfied.
 if c.pipeline_stage not in ('LEAD_IN','ASSIGNED','CONTACTED') and (v_sum is null or v_prod is null or v_qty is null or v_deadline is null) then raise exception 'QUALIFICATION_REQUIRED' using errcode='23514'; end if;
 update app_private.sales_consultations set requirement_summary=v_sum,product_interest=v_prod,estimated_quantity=v_qty,requested_deadline=v_deadline,version=version+1,updated_at=now() where consultation_id=p_id returning * into c;
 return to_jsonb(c);
end $function$;
revoke all on function app_private.sales_update_lead(text,uuid,bigint,jsonb) from public,anon,authenticated,service_role;
grant execute on function app_private.sales_update_lead(text,uuid,bigint,jsonb) to weavelink_auth;

-- Notes (pin ≤3) and Admin Reviews; the Sales Admins are notified of a new review, the requester of the decision.
create or replace function app_private.sales_notes_reviews(p_token text,p_action text,p_id uuid,p_body text default null,p_review uuid default null,p_decision text default null,p_note text default null,p_pin boolean default false)
returns jsonb language plpgsql security definer set search_path='' as $$
declare ident record; staff uuid; c app_private.sales_consultations; r app_private.sales_admin_reviews; out jsonb; event_id uuid; requester uuid;
begin
 select * into ident from app_private.resolve_session(p_token,'Staff');
 if ident.user_id is null then raise exception 'AUTHENTICATION_REQUIRED' using errcode='28000'; end if;
 select staff_account_id into staff from app_private.staff_accounts where user_id=ident.user_id and status='Active' and roles && array['Sales','SalesAdmin']::text[];
 if not found then raise exception 'FORBIDDEN' using errcode='42501'; end if;
 select * into c from app_private.sales_consultations where consultation_id=p_id for update;
 if not found or (ident.capability='Sales' and (c.owner_staff_id is distinct from staff or c.pipeline_stage='LEAD_IN')) then raise exception 'NOT_FOUND' using errcode='P0002'; end if;
 if p_action='note' then
  if char_length(btrim(coalesce(p_body,''))) not between 1 and 5000 then raise exception 'INVALID_NOTE' using errcode='22023'; end if;
  if p_pin and (select count(*) from app_private.sales_notes where consultation_id=p_id and pinned)>=3 then raise exception 'PIN_LIMIT' using errcode='23514'; end if;
  insert into app_private.sales_notes(consultation_id,author_staff_id,body,pinned) values(p_id,staff,btrim(p_body),p_pin) returning to_jsonb(sales_notes.*) into out;
  return out;
 elsif p_action='review' then
  if nullif(btrim(coalesce(p_body,'')),'') is null then raise exception 'INVALID_REVIEW' using errcode='22023'; end if;
  insert into app_private.sales_admin_reviews(consultation_id,requested_by,request_type,details) values(p_id,staff,coalesce(p_decision,'Other'),btrim(p_body)) returning * into r;
  insert into app_private.outbox_events(source_module,source_entity_type,source_entity_id,event_type,payload_json)
  values('MFG-08','AdminReview',r.review_id,'AdminReviewRequested',jsonb_build_object('review_id',r.review_id,'consultation_id',p_id)) returning outbox_event_id into event_id;
  insert into app_private.notifications(recipient_user_id,source_event_id,type,title,body,target_route)
  select s.user_id,event_id,'AdminReviewRequested','Admin review requested','A Sales asked for an Admin Review on a lead.','/admin/pipeline?lead='||p_id::text
  from app_private.staff_accounts s where 'SalesAdmin'=any(s.roles) and s.status='Active' and s.user_id<>ident.user_id;
  return to_jsonb(r);
 elsif p_action='decide' and ident.capability='SalesAdmin' then
  select * into r from app_private.sales_admin_reviews where review_id=p_review and consultation_id=p_id for update;
  if not found or r.status<>'Pending' or p_decision not in ('Approved','Rejected') or (p_decision='Rejected' and nullif(btrim(coalesce(p_note,'')),'') is null) or char_length(coalesce(p_note,''))>1000 then raise exception 'REVIEW_CONFLICT' using errcode='40001'; end if;
  update app_private.sales_admin_reviews set status=p_decision,decision_by=staff,decision_note=nullif(btrim(p_note),''),decided_at=now() where review_id=p_review returning * into r;
  insert into app_private.outbox_events(source_module,source_entity_type,source_entity_id,event_type,payload_json)
  values('MFG-08','AdminReview',r.review_id,'AdminReviewDecided',jsonb_build_object('review_id',r.review_id,'consultation_id',p_id,'status',r.status)) returning outbox_event_id into event_id;
  select user_id into requester from app_private.staff_accounts where staff_account_id=r.requested_by;
  insert into app_private.notifications(recipient_user_id,source_event_id,type,title,body,target_route)
  select requester,event_id,'AdminReviewDecided','Admin review '||lower(r.status),'Your Admin Review on a lead was '||lower(r.status)||'.','/consultant/pipeline?lead='||p_id::text where requester is not null;
  return to_jsonb(r);
 end if;
 raise exception 'FORBIDDEN' using errcode='42501';
end $$;

-- S27 §3.10/3.12 detail: owner, enriched notes/reviews and an Activity timeline (System · Customer · Design · Review).
create or replace function app_private.sales_lead_detail(p_token_hash text, p_consultation_id uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare ident record; staff uuid; c app_private.sales_consultations;
begin
 select * into ident from app_private.resolve_session(p_token_hash,'Staff');
 if ident.user_id is null or ident.capability not in ('Sales','SalesAdmin') then raise exception 'AUTHENTICATION_REQUIRED' using errcode='28000'; end if;
 select staff_account_id into staff from app_private.staff_accounts where user_id=ident.user_id and status='Active' and roles && array['Sales','SalesAdmin']::text[];
 select * into c from app_private.sales_consultations where consultation_id=p_consultation_id;
 if not found or (ident.capability='Sales' and (c.owner_staff_id is distinct from staff or c.pipeline_stage='LEAD_IN')) then raise exception 'NOT_FOUND' using errcode='P0002'; end if;
 return jsonb_build_object('lead',to_jsonb(c)||jsonb_build_object('full_name',(select full_name from app_private.users where user_id=c.customer_id),'email',(select email from app_private.users where user_id=c.customer_id),
    'owner_name',(select u.full_name from app_private.staff_accounts s join app_private.users u on u.user_id=s.user_id where s.staff_account_id=c.owner_staff_id)),
  'design_requests',coalesce((select jsonb_agg(jsonb_build_object(
     'request_id',r.design_request_id,'state',r.state,'version',r.version,'created_at',r.created_at,'updated_at',r.updated_at,
     'product_id',r.product_id,'product_name',pv.name,'requirements',r.requirements,'requested_deadline',r.requested_deadline,
     'complexity',r.complexity,'rationale',r.rationale,'rejection_reason',r.rejection_reason,
     'fee_vnd',r.fee_vnd,'proposal_version',r.proposal_version,'accepted_fee_vnd',r.accepted_fee_vnd,'accepted_fee_version',r.accepted_fee_version,'accepted_at',r.accepted_at,
     'committed_due_at',r.committed_due_at,'assignee_name',au.full_name,
     'designs',coalesce((select jsonb_agg(jsonb_build_object('design_id',d.design_id,'status',d.status,'current_version',d.current_version,'shared_version',d.shared_version,'updated_at',d.updated_at) order by d.created_at)
        from app_private.designs d where d.source_design_request_id=r.design_request_id),'[]'))
     order by r.created_at desc)
   from app_private.design_requests r
   join app_private.product_versions pv on pv.product_version_id=r.product_version_id
   left join app_private.staff_accounts sa on sa.staff_account_id=r.assignee_staff_id
   left join app_private.users au on au.user_id=sa.user_id
   where r.consultation_id=c.consultation_id),'[]'),
  'interactions',coalesce((select jsonb_agg(to_jsonb(i) order by i.occurred_at desc) from (select x.interaction_id,x.occurred_at,x.interaction_type,x.channel,x.summary,u.full_name author_name from app_private.sales_interactions x left join app_private.staff_accounts s on s.staff_account_id=x.actor_staff_id left join app_private.users u on u.user_id=s.user_id where x.consultation_id=c.consultation_id order by x.occurred_at desc limit 50) i),'[]'),
  'notes',coalesce((select jsonb_agg(to_jsonb(n)||jsonb_build_object('author_name',u.full_name) order by n.pinned desc,n.created_at desc) from app_private.sales_notes n left join app_private.staff_accounts s on s.staff_account_id=n.author_staff_id left join app_private.users u on u.user_id=s.user_id where n.consultation_id=c.consultation_id),'[]'),
  'reviews',coalesce((select jsonb_agg(to_jsonb(r)||jsonb_build_object('requester_name',ru.full_name,'decider_name',du.full_name) order by r.created_at desc) from app_private.sales_admin_reviews r
     left join app_private.staff_accounts rs on rs.staff_account_id=r.requested_by left join app_private.users ru on ru.user_id=rs.user_id
     left join app_private.staff_accounts ds on ds.staff_account_id=r.decision_by left join app_private.users du on du.user_id=ds.user_id where r.consultation_id=c.consultation_id),'[]'),
  'activity',coalesce((select jsonb_agg(to_jsonb(a) order by a.at desc) from (
     select * from (
      select h.occurred_at at,'System' kind,coalesce(u.full_name,'System') actor,case when h.from_stage is null then 'Lead created in '||h.to_stage else 'Stage '||h.from_stage||' → '||h.to_stage end||coalesce(' · '||h.reason,'') text
        from app_private.sales_stage_history h left join app_private.staff_accounts s on s.staff_account_id=h.actor_staff_id left join app_private.users u on u.user_id=s.user_id where h.consultation_id=c.consultation_id
      union all select a.assigned_at,'System',coalesce(bu.full_name,'System'),'Assigned to '||ou.full_name from app_private.sales_assignment_history a join app_private.staff_accounts os on os.staff_account_id=a.staff_account_id join app_private.users ou on ou.user_id=os.user_id
        left join app_private.staff_accounts bs on bs.staff_account_id=a.assigned_by left join app_private.users bu on bu.user_id=bs.user_id where a.consultation_id=c.consultation_id
      union all select x.occurred_at,case when x.interaction_type='DesignDiscussion' then 'Design' else 'Customer' end,u.full_name,x.channel||' · '||left(x.summary,140) from app_private.sales_interactions x left join app_private.staff_accounts s on s.staff_account_id=x.actor_staff_id left join app_private.users u on u.user_id=s.user_id where x.consultation_id=c.consultation_id
      union all select n.created_at,'System',u.full_name,coalesce(u.full_name,'Staff')||' added an internal note' from app_private.sales_notes n left join app_private.staff_accounts s on s.staff_account_id=n.author_staff_id left join app_private.users u on u.user_id=s.user_id where n.consultation_id=c.consultation_id
      union all select r.created_at,'Review',u.full_name,'Admin Review requested ('||r.request_type||')' from app_private.sales_admin_reviews r left join app_private.staff_accounts s on s.staff_account_id=r.requested_by left join app_private.users u on u.user_id=s.user_id where r.consultation_id=c.consultation_id
      union all select r.decided_at,'Review',u.full_name,'Admin Review '||lower(r.status) from app_private.sales_admin_reviews r left join app_private.staff_accounts s on s.staff_account_id=r.decision_by left join app_private.users u on u.user_id=s.user_id where r.consultation_id=c.consultation_id and r.decided_at is not null
      union all select r.created_at,'Design','Customer','Design request '||left(r.design_request_id::text,8)||' created' from app_private.design_requests r where r.consultation_id=c.consultation_id
      union all select r.updated_at,'Design','System','Design request '||left(r.design_request_id::text,8)||' is '||r.state from app_private.design_requests r where r.consultation_id=c.consultation_id and r.state<>'Submitted'
     ) all_events order by at desc limit 100) a),'[]'));
end $$;

-- Board/List (S27 §3.6–3.7, S28): model tabs incl. Admin-only Unclassified, owner/awaiting/due-missing filters, counts per tab.
-- New name: deployed apps still call the 5-argument sales_pipeline_search, which stays unchanged.
create function app_private.sales_pipeline_board(p_token_hash text, p_stage text default null, p_model text default null, p_search text default null, p_page integer default 1,
  p_owner uuid default null, p_awaiting boolean default false, p_due_missing boolean default false, p_page_size integer default 20)
 returns jsonb language plpgsql security definer set search_path to '' as $function$
declare ident record; staff uuid; result jsonb; total integer; counts jsonb;
begin
 select * into ident from app_private.resolve_session(p_token_hash,'Staff');
 if ident.user_id is null or ident.capability not in ('Sales','SalesAdmin') then raise exception 'AUTHENTICATION_REQUIRED' using errcode='28000'; end if;
 select staff_account_id into staff from app_private.staff_accounts where user_id=ident.user_id and status='Active' and roles && array['Sales','SalesAdmin']::text[];
 if not found then raise exception 'FORBIDDEN' using errcode='42501'; end if;
 if p_page not between 1 and 10000 or p_page_size not between 1 and 100 or (p_stage is not null and p_stage not in ('LEAD_IN','ASSIGNED','CONTACTED','QUALIFIED','DESIGN_CONSULTATION','PROPOSAL_QUOTATION','CLOSED_WON','CLOSED_LOST'))
   or (p_model is not null and p_model not in ('BusinessBuyer','ResellerShop','Unclassified')) or char_length(coalesce(p_search,''))>100 then raise exception 'INVALID_FILTER' using errcode='22023'; end if;
 if ident.capability<>'SalesAdmin' and (p_model='Unclassified' or p_stage='LEAD_IN' or p_owner is not null) then raise exception 'FORBIDDEN' using errcode='42501'; end if;
 with scope as (select c.consultation_id from app_private.sales_consultations c join app_private.users u on u.user_id=c.customer_id left join app_private.staff_accounts os on os.staff_account_id=c.owner_staff_id
  where (ident.capability='SalesAdmin' or (c.owner_staff_id=staff and c.pipeline_stage<>'LEAD_IN'))
   and (p_stage is null or c.pipeline_stage=p_stage)
   and (p_model is null or (p_model='Unclassified' and c.customer_model is null) or c.customer_model=p_model)
   and (p_owner is null or os.user_id=p_owner)
   and (nullif(btrim(p_search),'') is null or u.full_name ilike '%'||btrim(p_search)||'%' or u.email ilike '%'||btrim(p_search)||'%')
   and (not p_awaiting or exists(select 1 from app_private.design_requests r where r.consultation_id=c.consultation_id and r.state in ('Submitted','UnderReview')))
   and (not p_due_missing or exists(select 1 from app_private.design_requests r where r.consultation_id=c.consultation_id and r.state in ('Assigned','InProgress') and r.committed_due_at is null)))
 select (select count(*)::integer from scope),coalesce((select jsonb_agg(to_jsonb(x) order by x.updated_at desc,x.consultation_id) from (
   select c.consultation_id,c.customer_id,u.full_name,u.email,c.customer_model,c.pipeline_stage,c.owner_staff_id,ou.user_id owner_user_id,ou.full_name owner_name,c.version,c.updated_at,c.created_at,c.stage_entered_at,
     c.requirement_summary,c.product_interest,c.estimated_quantity,c.requested_deadline,c.design_source,c.design_readiness,c.lost_reason,
     greatest(c.updated_at,(select max(i.occurred_at) from app_private.sales_interactions i where i.consultation_id=c.consultation_id)) last_activity_at,
     (select count(*)::integer from app_private.design_requests r where r.consultation_id=c.consultation_id) as request_count,
     (select count(*)::integer from app_private.design_requests r where r.consultation_id=c.consultation_id and r.state in ('Submitted','UnderReview')) as requests_awaiting_assessment,
     (select count(*)::integer from app_private.design_requests r where r.consultation_id=c.consultation_id and r.state in ('Assigned','InProgress') and r.committed_due_at is null) as requests_due_missing,
     (select count(*)::integer from app_private.design_requests r where r.consultation_id=c.consultation_id and r.state in ('Assigned','InProgress') and r.committed_due_at<now()) as requests_overdue,
     (select max(r.created_at) from app_private.design_requests r where r.consultation_id=c.consultation_id) as last_request_at
   from scope p join app_private.sales_consultations c using(consultation_id) join app_private.users u on u.user_id=c.customer_id
   left join app_private.staff_accounts os on os.staff_account_id=c.owner_staff_id left join app_private.users ou on ou.user_id=os.user_id
   order by c.updated_at desc,c.consultation_id limit p_page_size offset (p_page-1)*p_page_size) x),'[]') into total,result;
 select jsonb_build_object(
   'BusinessBuyer',count(*) filter(where customer_model='BusinessBuyer'),
   'ResellerShop',count(*) filter(where customer_model='ResellerShop'),
   'Unclassified',case when ident.capability='SalesAdmin' then count(*) filter(where customer_model is null) else 0 end) into counts
 from app_private.sales_consultations c where pipeline_stage not in ('CLOSED_WON','CLOSED_LOST') and (ident.capability='SalesAdmin' or (c.owner_staff_id=staff and c.pipeline_stage<>'LEAD_IN'));
 return jsonb_build_object('leads',result,'total',total,'page',p_page,'page_size',p_page_size,'can_assign',ident.capability='SalesAdmin','model_counts',counts,
  'sales',case when ident.capability='SalesAdmin' then coalesce((select jsonb_agg(jsonb_build_object('user_id',s.user_id,'full_name',u.full_name,'open_leads',(select count(*) from app_private.sales_consultations o where o.owner_staff_id=s.staff_account_id and o.pipeline_stage not in ('CLOSED_WON','CLOSED_LOST'))) order by u.full_name) from app_private.staff_accounts s join app_private.users u on u.user_id=s.user_id where 'Sales' = any(s.roles) and s.status='Active' and u.active),'[]') else '[]' end,
  'customers',case when ident.capability='SalesAdmin' then coalesce((select jsonb_agg(jsonb_build_object('user_id',x.user_id,'full_name',x.full_name)) from (select distinct u.user_id,u.full_name from app_private.users u join app_private.design_requests r on r.customer_id=u.user_id where u.active and not exists(select 1 from app_private.sales_consultations c where c.customer_id=u.user_id and c.pipeline_stage not in ('CLOSED_WON','CLOSED_LOST')) limit 100) x),'[]') else '[]' end);
end $function$;
revoke all on function app_private.sales_pipeline_board(text,text,text,text,integer,uuid,boolean,boolean,integer) from public,anon,authenticated,service_role;
grant execute on function app_private.sales_pipeline_board(text,text,text,text,integer,uuid,boolean,boolean,integer) to weavelink_auth;
