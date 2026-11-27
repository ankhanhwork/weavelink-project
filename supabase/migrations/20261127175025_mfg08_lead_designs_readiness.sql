-- Staff plan 1.6 (S27 §3.1 Linked designs, §3.11 Design Consultation, D-01/D-07; MFG-05 is the design source of truth):
-- lead–design links with In scope / Dropped, the model checklist, technical adjustment and Mark ready for quotation,
-- and the MFG-05 projection (designs → versions → customer feedback / staff replies) in the lead detail.
-- Owner decision 2026-11-28: designs from a lead's DesignRequest and staff imports link automatically; a customer's own
-- S20 design joins a lead only when the owner or Sales Admin links it.

create table app_private.sales_lead_designs(
  consultation_id uuid not null references app_private.sales_consultations,
  design_id uuid not null references app_private.designs,
  design_scope text not null default 'InScope' check(design_scope in ('InScope','Dropped')),
  linked_by uuid references app_private.staff_accounts, linked_at timestamptz not null default now(),
  scope_changed_by uuid references app_private.staff_accounts, scope_changed_at timestamptz,
  primary key(consultation_id,design_id));
create index sales_lead_designs_design on app_private.sales_lead_designs(design_id);
alter table app_private.sales_lead_designs enable row level security;
revoke all on app_private.sales_lead_designs from public,anon,authenticated,service_role;

alter table app_private.sales_consultations
  add column design_checklist jsonb not null default '{}'::jsonb check(jsonb_typeof(design_checklist)='object'),
  add column technical_adjustment_reason text check(char_length(technical_adjustment_reason)<=500),
  add column ready_marked_by uuid references app_private.staff_accounts,
  add column ready_marked_at timestamptz;

-- A Dony/staff version links its design to the request's lead, or for an import to the customer's open lead.
create function app_private.link_lead_design() returns trigger language plpgsql security definer set search_path='' as $$
begin
  if new.source='CustomerUploaded' then return null; end if;
  insert into app_private.sales_lead_designs(consultation_id,design_id)
  select coalesce(r.consultation_id,(select c.consultation_id from app_private.sales_consultations c where c.customer_id=d.customer_id and c.pipeline_stage not in ('CLOSED_WON','CLOSED_LOST'))),d.design_id
  from app_private.designs d left join app_private.design_requests r on r.design_request_id=d.source_design_request_id
  where d.design_id=new.design_id and coalesce(r.consultation_id,(select c.consultation_id from app_private.sales_consultations c where c.customer_id=d.customer_id and c.pipeline_stage not in ('CLOSED_WON','CLOSED_LOST'))) is not null
  on conflict do nothing;
  return null;
end $$;
create trigger design_version_links_lead after insert on app_private.design_versions for each row execute function app_private.link_lead_design();

insert into app_private.sales_lead_designs(consultation_id,design_id,linked_at)
select distinct coalesce(r.consultation_id,(select c.consultation_id from app_private.sales_consultations c where c.customer_id=d.customer_id and c.pipeline_stage not in ('CLOSED_WON','CLOSED_LOST'))),d.design_id,d.created_at
from app_private.designs d left join app_private.design_requests r on r.design_request_id=d.source_design_request_id
where exists(select 1 from app_private.design_versions v where v.design_id=d.design_id and v.source<>'CustomerUploaded')
  and coalesce(r.consultation_id,(select c.consultation_id from app_private.sales_consultations c where c.customer_id=d.customer_id and c.pipeline_stage not in ('CLOSED_WON','CLOSED_LOST'))) is not null
on conflict do nothing;

-- §3.11: a newly shared version of an In scope design returns readiness from Ready to not ready (badge only; TR-04).
create function app_private.reset_lead_readiness() returns trigger language plpgsql security definer set search_path='' as $$
begin
  update app_private.sales_consultations c set design_readiness='NotReady',version=version+1,updated_at=now()
  where c.design_readiness='ReadyForQuotation' and c.pipeline_stage not in ('CLOSED_WON','CLOSED_LOST')
    and exists(select 1 from app_private.sales_lead_designs l where l.consultation_id=c.consultation_id and l.design_id=new.design_id and l.design_scope='InScope');
  return null;
end $$;
create trigger design_share_resets_readiness after update of shared_version on app_private.designs for each row
  when (new.shared_version is distinct from old.shared_version) execute function app_private.reset_lead_readiness();

-- S30 orderable-design rule reused by the readiness gate (D-01): approved current version of a saved/delivered design
-- on the current published product version.
create function app_private.design_orderable(p_design uuid) returns boolean language sql stable security definer set search_path='' as $$
  select exists(select 1 from app_private.designs d join app_private.design_versions v on v.design_id=d.design_id and v.version=d.current_version
    join app_private.product_versions pv on pv.product_version_id=v.product_version_id join app_private.products p on p.product_id=pv.product_id
    where d.design_id=p_design and v.review_state='Approved' and d.status in ('Saved','Delivered') and p.status='Published' and p.current_version=pv.version)
$$;
revoke all on function app_private.design_orderable(uuid) from public,anon,authenticated,service_role;

-- Design Consultation Summary writes (owner or Sales Admin, open leads, version-checked). CRM writes only: no DesignVersion change.
create function app_private.sales_design_consultation(p_token text, p_action text, p_id uuid, p_version bigint, p_payload jsonb default '{}'::jsonb)
 returns jsonb language plpgsql security definer set search_path='' as $function$
declare ident record; staff uuid; c app_private.sales_consultations; v_design uuid; v_keys text[]; v_items jsonb; k text;
begin
 select * into ident from app_private.resolve_session(p_token,'Staff');
 if ident.user_id is null then raise exception 'AUTHENTICATION_REQUIRED' using errcode='28000'; end if;
 select staff_account_id into staff from app_private.staff_accounts where user_id=ident.user_id and status='Active' and roles && array['Sales','SalesAdmin']::text[];
 if not found then raise exception 'FORBIDDEN' using errcode='42501'; end if;
 select * into c from app_private.sales_consultations where consultation_id=p_id for update;
 if not found or (ident.capability='Sales' and (c.owner_staff_id is distinct from staff or c.pipeline_stage='LEAD_IN')) then raise exception 'NOT_FOUND' using errcode='P0002'; end if;
 if c.version<>p_version then raise exception 'VERSION_CONFLICT' using errcode='40001'; end if;
 if c.pipeline_stage in ('CLOSED_WON','CLOSED_LOST') then raise exception 'LEAD_CLOSED' using errcode='23514'; end if;
 v_keys:=case when c.customer_model='ResellerShop' then array['artwork_received','fabric','size_chart','print_method','private_label']
              else array['garment_type','colours','material','logo_placement','size_mix','spec_notes'] end;
 if p_action in ('link_design','drop_design','restore_design') then
  v_design:=(p_payload->>'design_id')::uuid;
  if p_action='link_design' then
   if not exists(select 1 from app_private.designs where design_id=v_design and customer_id=c.customer_id) then raise exception 'NOT_FOUND' using errcode='P0002'; end if;
   insert into app_private.sales_lead_designs(consultation_id,design_id,linked_by) values(p_id,v_design,staff);
  else
   update app_private.sales_lead_designs set design_scope=case when p_action='drop_design' then 'Dropped' else 'InScope' end,scope_changed_by=staff,scope_changed_at=now()
   where consultation_id=p_id and design_id=v_design and design_scope=case when p_action='drop_design' then 'InScope' else 'Dropped' end;
   if not found then raise exception 'DESIGN_SCOPE_CONFLICT' using errcode='40001'; end if;
  end if;
  -- A design entering scope must be re-checked before quotation.
  update app_private.sales_consultations set design_readiness=case when p_action='drop_design' then design_readiness else 'NotReady' end,version=version+1,updated_at=now() where consultation_id=p_id returning * into c;
 elsif p_action='set_checklist' then
  v_items:=p_payload->'items';
  if jsonb_typeof(v_items)<>'object' or exists(select 1 from jsonb_each(v_items) e where not (e.key=any(v_keys)) or jsonb_typeof(e.value)<>'boolean') then raise exception 'INVALID_CHECKLIST' using errcode='23514'; end if;
  update app_private.sales_consultations set design_checklist=design_checklist||v_items,design_readiness=case when exists(select 1 from jsonb_each(v_items) e where e.value='false'::jsonb) then 'NotReady' else design_readiness end,version=version+1,updated_at=now() where consultation_id=p_id returning * into c;
 elsif p_action='set_technical' then
  if jsonb_typeof(p_payload->'required')<>'boolean' or char_length(coalesce(p_payload->>'reason',''))>500 then raise exception 'INVALID_TECHNICAL' using errcode='23514'; end if;
  update app_private.sales_consultations set technical_adjustment_required=(p_payload->>'required')::boolean,technical_adjustment_reason=nullif(btrim(coalesce(p_payload->>'reason','')),''),
    design_readiness=case when (p_payload->>'required')::boolean then 'NotReady' else design_readiness end,version=version+1,updated_at=now() where consultation_id=p_id returning * into c;
 elsif p_action='mark_ready' then
  if c.pipeline_stage not in ('DESIGN_CONSULTATION','PROPOSAL_QUOTATION') then raise exception 'READY_STAGE' using errcode='23514'; end if;
  if not exists(select 1 from app_private.sales_lead_designs where consultation_id=p_id and design_scope='InScope') then raise exception 'NO_DESIGN_IN_SCOPE' using errcode='23514'; end if;
  if exists(select 1 from app_private.sales_lead_designs where consultation_id=p_id and design_scope='InScope' and not app_private.design_orderable(design_id)) then raise exception 'DESIGN_NOT_ELIGIBLE' using errcode='23514'; end if;
  if c.technical_adjustment_required then raise exception 'TECHNICAL_ADJUSTMENT_OPEN' using errcode='23514'; end if;
  foreach k in array v_keys loop
   if coalesce((c.design_checklist->>k)::boolean,false) is not true then raise exception 'CHECKLIST_INCOMPLETE' using errcode='23514'; end if;
  end loop;
  update app_private.sales_consultations set design_readiness='ReadyForQuotation',ready_marked_by=staff,ready_marked_at=now(),version=version+1,updated_at=now() where consultation_id=p_id returning * into c;
 else raise exception 'INVALID_ACTION' using errcode='22023';
 end if;
 return to_jsonb(c);
end $function$;
revoke all on function app_private.sales_design_consultation(text,text,uuid,bigint,jsonb) from public,anon,authenticated,service_role;
grant execute on function app_private.sales_design_consultation(text,text,uuid,bigint,jsonb) to weavelink_auth;

-- Lead detail: 1.5 content plus linked designs (grouped by design, then version, with feedback and replies), linkable S20
-- designs, readiness data and design events in Activity.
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
    'owner_name',(select u.full_name from app_private.staff_accounts s join app_private.users u on u.user_id=s.user_id where s.staff_account_id=c.owner_staff_id),
    'ready_marked_by_name',(select u.full_name from app_private.staff_accounts s join app_private.users u on u.user_id=s.user_id where s.staff_account_id=c.ready_marked_by)),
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
  'designs',coalesce((select jsonb_agg(jsonb_build_object(
     'design_id',d.design_id,'design_scope',l.design_scope,'linked_at',l.linked_at,'scope_changed_at',l.scope_changed_at,
     'name',(select pv.name from app_private.design_versions v join app_private.product_versions pv on pv.product_version_id=v.product_version_id where v.design_id=d.design_id and v.version=d.current_version),
     'status',d.status,'current_version',d.current_version,'shared_version',d.shared_version,'request_id',d.source_design_request_id,'updated_at',d.updated_at,
     'orderable',app_private.design_orderable(d.design_id),
     'versions',coalesce((select jsonb_agg(jsonb_build_object('design_version_id',v.design_version_id,'version',v.version,'source',v.source,'review_state',v.review_state,'change_note',v.change_note,'original_channel',v.original_channel,'created_at',v.created_at,
        'feedback',coalesce((select jsonb_agg(jsonb_build_object('decision',f.decision,'change_request_text',f.change_request_text,'preferred_colour',f.preferred_colour,'created_at',f.created_at) order by f.created_at desc) from app_private.design_feedback f where f.design_version_id=v.design_version_id),'[]'),
        'replies',coalesce((select jsonb_agg(jsonb_build_object('reply_text',x.reply_text,'created_at',x.created_at,'author_name',u.full_name) order by x.created_at desc) from app_private.staff_replies x left join app_private.staff_accounts s on s.staff_account_id=x.author_staff_id left join app_private.users u on u.user_id=s.user_id where x.design_version_id=v.design_version_id),'[]'))
        order by v.version desc) from app_private.design_versions v where v.design_id=d.design_id),'[]'))
     order by l.design_scope desc,d.updated_at desc)
   from app_private.sales_lead_designs l join app_private.designs d on d.design_id=l.design_id where l.consultation_id=c.consultation_id),'[]'),
  'linkable_designs',case when c.pipeline_stage in ('CLOSED_WON','CLOSED_LOST') then '[]'::jsonb else coalesce((select jsonb_agg(jsonb_build_object('design_id',d.design_id,'current_version',d.current_version,'status',d.status,
     'name',(select pv.name from app_private.design_versions v join app_private.product_versions pv on pv.product_version_id=v.product_version_id where v.design_id=d.design_id and v.version=d.current_version)) order by d.updated_at desc)
   from app_private.designs d where d.customer_id=c.customer_id and not exists(select 1 from app_private.sales_lead_designs l where l.design_id=d.design_id and l.consultation_id=c.consultation_id)),'[]') end,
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
      union all select v.created_at,'Design',coalesce(u.full_name,'Customer'),'Design '||left(v.design_id::text,8)||' V'||v.version||' added ('||v.source||', '||v.review_state||')' from app_private.sales_lead_designs l join app_private.design_versions v on v.design_id=l.design_id left join app_private.users u on u.user_id=v.uploader_user_id where l.consultation_id=c.consultation_id
      union all select f.created_at,'Design','Customer','Customer feedback on design '||left(v.design_id::text,8)||' V'||v.version||': '||left(f.change_request_text,120) from app_private.sales_lead_designs l join app_private.design_versions v on v.design_id=l.design_id join app_private.design_feedback f on f.design_version_id=v.design_version_id where l.consultation_id=c.consultation_id
      union all select l.scope_changed_at,'Design',u.full_name,'Design '||left(l.design_id::text,8)||' '||case when l.design_scope='Dropped' then 'marked as dropped' else 'restored to scope' end from app_private.sales_lead_designs l left join app_private.staff_accounts s on s.staff_account_id=l.scope_changed_by left join app_private.users u on u.user_id=s.user_id where l.consultation_id=c.consultation_id and l.scope_changed_at is not null
      union all select c.ready_marked_at,'Design',(select u.full_name from app_private.staff_accounts s join app_private.users u on u.user_id=s.user_id where s.staff_account_id=c.ready_marked_by),'Marked ready for quotation' where c.ready_marked_at is not null
     ) all_events order by at desc limit 100) a),'[]'));
end $$;
