alter table app_private.sales_consultations
 add column requirement_summary text,
 add column product_interest text,
 add column estimated_quantity integer check(estimated_quantity is null or estimated_quantity>0),
 add column requested_deadline date,
 add column technical_adjustment_required boolean not null default false;
create table app_private.sales_interactions(
 interaction_id uuid primary key default gen_random_uuid(), consultation_id uuid not null references app_private.sales_consultations,
 actor_staff_id uuid not null references app_private.staff_accounts, occurred_at timestamptz not null,
 interaction_type text not null check(interaction_type in ('General','DesignDiscussion')),
 channel text not null check(channel in ('Phone','Email','Zalo','Messenger','Meeting','Other')),
 summary text not null check(char_length(btrim(summary)) between 1 and 5000), created_at timestamptz not null default now()
);
alter table app_private.sales_interactions enable row level security;
revoke all on app_private.sales_interactions from public,anon,authenticated,service_role;
grant select on app_private.sales_interactions to weavelink_sales;
create policy sales_interaction_scope on app_private.sales_interactions for select to weavelink_sales using(
 current_setting('app.sales_role',true)='SalesAdmin' or exists(select 1 from app_private.sales_consultations c where c.consultation_id=sales_interactions.consultation_id and c.owner_staff_id=actor_staff_id and actor_staff_id=(select staff_account_id from app_private.staff_accounts where user_id=nullif(current_setting('app.sales_actor',true),'')::uuid and role='Sales' and status='Active')));

create function app_private.sales_advance(p_token text,p_id uuid,p_version bigint,p_stage text,p_fields jsonb default '{}'::jsonb)
returns jsonb language plpgsql security definer set search_path='' as $$
declare ident record; staff uuid; c app_private.sales_consultations; next_stage text;
begin
 select * into ident from app_private.resolve_session(p_token,'Staff');
 if ident.user_id is null then raise exception 'AUTHENTICATION_REQUIRED' using errcode='28000'; end if;
 select staff_account_id into staff from app_private.staff_accounts where user_id=ident.user_id and role in ('Sales','SalesAdmin') and status='Active';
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
end $$;
revoke all on function app_private.sales_advance(text,uuid,bigint,text,jsonb) from public,anon,authenticated,service_role;
grant execute on function app_private.sales_advance(text,uuid,bigint,text,jsonb) to weavelink_auth;
