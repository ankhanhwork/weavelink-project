-- Keep historical stage entries. The existing stage trigger records each migration move.
alter table app_private.sales_consultations drop constraint sales_consultations_pipeline_stage_check;
update app_private.sales_consultations
set pipeline_stage='CONTACTED', version=version+1, updated_at=now()
where pipeline_stage='QUALIFIED';
update app_private.sales_consultations c
set pipeline_stage='SAMPLE_CONTRACT', version=c.version+1, updated_at=now()
where c.pipeline_stage='PROPOSAL_QUOTATION' and exists(
 select 1 from app_private.orders o where o.customer_id=c.customer_id and o.created_at>=c.created_at
 and o.status in ('SampleInPreparation','SampleShipped','PendingContract','AwaitingDeposit')
);
alter table app_private.sales_consultations add constraint sales_consultations_pipeline_stage_check
 check (pipeline_stage in ('LEAD_IN','ASSIGNED','CONTACTED','DESIGN_CONSULTATION','PROPOSAL_QUOTATION','SAMPLE_CONTRACT','CLOSED_WON','CLOSED_LOST'));

create function app_private.sales_pipeline_actor(p_token text,p_sales_view boolean)
returns table(user_id uuid,capability text,staff_id uuid)
language plpgsql security definer set search_path='' as $$
begin
 return query
 select i.user_id,case when p_sales_view then 'Sales' else i.capability end,s.staff_account_id
 from app_private.resolve_session(p_token,'Staff') i
 join app_private.staff_accounts s on s.user_id=i.user_id and s.status='Active'
 where i.capability in ('Sales','SalesAdmin') and (not p_sales_view or 'Sales'=any(s.roles));
 if not found then raise exception 'AUTHENTICATION_REQUIRED' using errcode='28000'; end if;
end $$;
revoke all on function app_private.sales_pipeline_actor(text,boolean) from public,anon,authenticated,service_role;
grant execute on function app_private.sales_pipeline_actor(text,boolean) to weavelink_auth;

create function app_private.sales_pipeline_orders(p_actor uuid,p_role text)
returns table(order_id uuid,order_number text,status text,product text,buyer_name text,created_at timestamptz,consultation_id uuid)
language sql stable set search_path='' as $$
 select o.order_id,o.order_number,o.status,o.product_name_snapshot,o.buyer_legal_name,o.created_at,l.consultation_id
 from app_private.orders o
 left join lateral (
  select c.consultation_id from app_private.sales_consultations c
  where c.customer_id=o.customer_id and c.created_at<=o.created_at
   and (c.pipeline_stage not in ('CLOSED_WON','CLOSED_LOST') or o.created_at<=c.stage_entered_at)
  order by c.created_at desc,c.consultation_id limit 1
 ) l on true
 where p_role='SalesAdmin' or (p_role='Sales' and exists(
  select 1 from app_private.customer_assignments a
  where a.customer_id=o.customer_id and a.sales_user_id=p_actor and a.active
 ))
$$;
revoke all on function app_private.sales_pipeline_orders(uuid,text) from public,anon,authenticated,service_role;

create function app_private.sales_pipeline_focus(p_token text,p_sales_view boolean,p_order uuid)
returns jsonb language plpgsql security definer set search_path='' as $$
declare ident record; result jsonb;
begin
 select * into ident from app_private.sales_pipeline_actor(p_token,p_sales_view);
 select jsonb_build_object('order_id',o.order_id,'lead_id',c.consultation_id,'customer_model',c.customer_model) into result
 from app_private.sales_pipeline_orders(ident.user_id,ident.capability) o
 left join app_private.sales_consultations c on c.consultation_id=o.consultation_id
   and (ident.capability='SalesAdmin' or (c.owner_staff_id=ident.staff_id and c.pipeline_stage<>'LEAD_IN'))
 where o.order_id=p_order;
 if not found then raise exception 'NOT_FOUND' using errcode='P0002'; end if;
 return result;
end $$;
revoke all on function app_private.sales_pipeline_focus(text,boolean,uuid) from public,anon,authenticated,service_role;
grant execute on function app_private.sales_pipeline_focus(text,boolean,uuid) to weavelink_auth;

create function app_private.sales_pipeline_lead(p_token text,p_sales_view boolean,p_lead uuid)
returns jsonb language plpgsql security definer set search_path='' as $$
declare ident record; result jsonb; orders jsonb;
begin
 select * into ident from app_private.sales_pipeline_actor(p_token,p_sales_view);
 if not exists(select 1 from app_private.sales_consultations c where c.consultation_id=p_lead
   and (ident.capability='SalesAdmin' or (c.owner_staff_id=ident.staff_id and c.pipeline_stage<>'LEAD_IN'))) then
   raise exception 'NOT_FOUND' using errcode='P0002';
 end if;
 result := app_private.sales_lead_detail(p_token,p_lead);
 select coalesce(jsonb_agg(to_jsonb(o) order by o.created_at desc,o.order_id),'[]'::jsonb) into orders
 from app_private.sales_pipeline_orders(ident.user_id,ident.capability) o where o.consultation_id=p_lead;
 return result || jsonb_build_object('orders',orders);
end $$;
revoke all on function app_private.sales_pipeline_lead(text,boolean,uuid) from public,anon,authenticated,service_role;
grant execute on function app_private.sales_pipeline_lead(text,boolean,uuid) to weavelink_auth;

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
  if p_stage not in ('CONTACTED','DESIGN_CONSULTATION','PROPOSAL_QUOTATION') then raise exception 'INVALID_STAGE_MOVE' using errcode='22023'; end if;
  if c.customer_model is null or not exists(select 1 from app_private.staff_accounts where staff_account_id=c.owner_staff_id and status='Active' and 'Sales'=any(roles)) then raise exception 'REOPEN_OWNER_REQUIRED' using errcode='23514'; end if;
  if exists(select 1 from app_private.sales_consultations o where o.customer_id=c.customer_id and o.consultation_id<>c.consultation_id and o.pipeline_stage not in ('CLOSED_WON','CLOSED_LOST')) then raise exception 'OPEN_LEAD_EXISTS' using errcode='23514'; end if;
  if p_stage<>'CONTACTED' and (c.requirement_summary is null or c.product_interest is null or c.estimated_quantity is null or c.requested_deadline is null) then raise exception 'QUALIFICATION_REQUIRED' using errcode='23514'; end if;
  if p_stage<>'CONTACTED' and c.design_source is null then raise exception 'DESIGN_SOURCE_REQUIRED' using errcode='23514'; end if;
  if p_stage='PROPOSAL_QUOTATION' and c.design_readiness is distinct from 'ReadyForQuotation' then raise exception 'DESIGN_NOT_READY' using errcode='23514'; end if;
 elsif p_stage='CONTACTED' and c.pipeline_stage='ASSIGNED' then
  if not exists(select 1 from app_private.sales_interactions i join app_private.sales_assignment_history a on a.consultation_id=i.consultation_id and a.staff_account_id=i.actor_staff_id where i.consultation_id=p_id and a.assigned_at<=i.occurred_at and (a.ended_at is null or i.occurred_at<a.ended_at)) then raise exception 'INTERACTION_REQUIRED' using errcode='23514'; end if;
 elsif p_stage='DESIGN_CONSULTATION' and c.pipeline_stage='CONTACTED' then
  if c.requirement_summary is null or char_length(btrim(c.requirement_summary)) not between 10 and 200
     or nullif(btrim(c.product_interest),'') is null or c.estimated_quantity is null or c.requested_deadline is null then
    raise exception 'QUALIFICATION_REQUIRED' using errcode='23514';
  end if;
  if coalesce(p_fields->>'design_source','') not in ('CustomerProvided','DonySupportRequired')
     or (c.customer_model='ResellerShop' and p_fields->>'design_source'<>'CustomerProvided') then
    raise exception 'DESIGN_SOURCE_REQUIRED' using errcode='23514';
  end if;
  update app_private.sales_consultations set design_source=p_fields->>'design_source' where consultation_id=p_id returning * into c;
 elsif p_stage='PROPOSAL_QUOTATION' and c.pipeline_stage='DESIGN_CONSULTATION' then
  if c.design_readiness is distinct from 'ReadyForQuotation' then raise exception 'DESIGN_NOT_READY' using errcode='23514'; end if;
 elsif p_stage='SAMPLE_CONTRACT' and c.pipeline_stage='PROPOSAL_QUOTATION' then
  if p_fields->>'customer_confirmed' is distinct from 'true' then
   raise exception 'QUOTE_CONFIRMATION_REQUIRED' using errcode='23514';
  end if;
 else raise exception 'INVALID_STAGE_MOVE' using errcode='22023';
 end if;
 update app_private.sales_consultations set pipeline_stage=p_stage,lost_reason=case when p_stage='CLOSED_LOST' then v_reason end,lost_note=case when p_stage='CLOSED_LOST' then v_note end,version=version+1,updated_at=now() where consultation_id=p_id returning * into c;
 return to_jsonb(c);
end $function$;
create or replace function app_private.sales_pipeline_board(p_token_hash text, p_stage text default null, p_model text default null, p_search text default null, p_page integer default 1,
  p_owner uuid default null, p_awaiting boolean default false, p_due_missing boolean default false, p_page_size integer default 20)
 returns jsonb language plpgsql security definer set search_path to '' as $function$
declare ident record; staff uuid; result jsonb; total integer; counts jsonb;
begin
 select * into ident from app_private.resolve_session(p_token_hash,'Staff');
 if ident.user_id is null or ident.capability not in ('Sales','SalesAdmin') then raise exception 'AUTHENTICATION_REQUIRED' using errcode='28000'; end if;
 select staff_account_id into staff from app_private.staff_accounts where user_id=ident.user_id and status='Active' and roles && array['Sales','SalesAdmin']::text[];
 if not found then raise exception 'FORBIDDEN' using errcode='42501'; end if;
 if p_page not between 1 and 10000 or p_page_size not between 1 and 100 or (p_stage is not null and p_stage not in ('LEAD_IN','ASSIGNED','CONTACTED','QUALIFIED','SAMPLE_CONTRACT','DESIGN_CONSULTATION','PROPOSAL_QUOTATION','CLOSED_WON','CLOSED_LOST'))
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
create function app_private.sales_pipeline_workspace(p_token_hash text, p_stage text default null, p_model text default null, p_search text default null, p_page integer default 1,
  p_owner uuid default null, p_awaiting boolean default false, p_due_missing boolean default false, p_page_size integer default 20, p_sales_view boolean default false, p_order_status text default null, p_product text default null, p_from date default null, p_to date default null, p_unlinked boolean default false)
 returns jsonb language plpgsql security definer set search_path to '' as $function$
declare ident record; staff uuid; result jsonb; total integer; counts jsonb; unlinked jsonb; unlinked_total integer;
begin
 select * into ident from app_private.sales_pipeline_actor(p_token_hash,p_sales_view);
 staff := ident.staff_id;
 if p_page not between 1 and 10000 or p_page_size not between 1 and 100 or (p_stage is not null and p_stage not in ('LEAD_IN','ASSIGNED','CONTACTED','SAMPLE_CONTRACT','DESIGN_CONSULTATION','PROPOSAL_QUOTATION','CLOSED_WON','CLOSED_LOST'))
   or (p_model is not null and p_model not in ('BusinessBuyer','ResellerShop','Unclassified')) or char_length(coalesce(p_search,''))>100 then raise exception 'INVALID_FILTER' using errcode='22023'; end if;
 if ident.capability<>'SalesAdmin' and (p_model='Unclassified' or p_stage='LEAD_IN' or p_owner is not null) then raise exception 'FORBIDDEN' using errcode='42501'; end if;
 with order_scope as materialized (
   select * from app_private.sales_pipeline_orders(ident.user_id,ident.capability)
 ), matches as materialized (
   select * from order_scope o where (p_order_status is null or o.status=p_order_status)
    and (p_product is null or strpos(lower(o.product),lower(p_product))>0)
    and (p_from is null or o.created_at>=p_from::timestamp at time zone 'Asia/Ho_Chi_Minh')
    and (p_to is null or o.created_at<(p_to+1)::timestamp at time zone 'Asia/Ho_Chi_Minh')
 ), scope as (select c.consultation_id from app_private.sales_consultations c join app_private.users u on u.user_id=c.customer_id left join app_private.staff_accounts os on os.staff_account_id=c.owner_staff_id
  where not p_unlinked and (ident.capability='SalesAdmin' or (c.owner_staff_id=staff and c.pipeline_stage<>'LEAD_IN'))
   and (p_stage is null or c.pipeline_stage=p_stage)
   and (p_model is null or (p_model='Unclassified' and c.customer_model is null) or c.customer_model=p_model
     or exists(select 1 from matches o where o.consultation_id=c.consultation_id and lower(o.order_number)=lower(p_search)))
   and (p_owner is null or os.user_id=p_owner)
   and (nullif(btrim(p_search),'') is null or u.full_name ilike '%'||btrim(p_search)||'%' or u.email ilike '%'||btrim(p_search)||'%'
     or exists(select 1 from matches o where o.consultation_id=c.consultation_id and lower(o.order_number)=lower(p_search)))
   and ((p_order_status is null and p_product is null and p_from is null and p_to is null)
     or exists(select 1 from matches o where o.consultation_id=c.consultation_id))
   and (not p_awaiting or exists(select 1 from app_private.design_requests r where r.consultation_id=c.consultation_id and r.state in ('Submitted','UnderReview')))
   and (not p_due_missing or exists(select 1 from app_private.design_requests r where r.consultation_id=c.consultation_id and r.state in ('Assigned','InProgress') and r.committed_due_at is null)))
 select (select count(*)::integer from scope),coalesce((select jsonb_agg(to_jsonb(x) order by x.updated_at desc,x.consultation_id) from (
   select c.consultation_id,c.customer_id,u.full_name,u.email,c.customer_model,c.pipeline_stage,c.owner_staff_id,ou.user_id owner_user_id,ou.full_name owner_name,c.version,c.updated_at,c.created_at,c.stage_entered_at,
     c.requirement_summary,c.product_interest,c.estimated_quantity,c.requested_deadline,c.design_source,c.design_readiness,c.lost_reason,
     (select count(*)::integer from order_scope o where o.consultation_id=c.consultation_id) order_count,
     (select count(*)::integer from order_scope o where o.consultation_id=c.consultation_id and o.status not in ('Completed','Cancelled')) active_order_count,
     (select jsonb_build_object('order_id',o.order_id,'order_number',o.order_number,'status',o.status)
      from order_scope o where o.consultation_id=c.consultation_id order by (lower(o.order_number)=lower(p_search)) desc nulls last,o.created_at desc,o.order_id limit 1) latest_order,
     greatest(c.updated_at,(select max(i.occurred_at) from app_private.sales_interactions i where i.consultation_id=c.consultation_id)) last_activity_at,
     (select count(*)::integer from app_private.design_requests r where r.consultation_id=c.consultation_id) as request_count,
     (select count(*)::integer from app_private.design_requests r where r.consultation_id=c.consultation_id and r.state in ('Submitted','UnderReview')) as requests_awaiting_assessment,
     (select count(*)::integer from app_private.design_requests r where r.consultation_id=c.consultation_id and r.state in ('Assigned','InProgress') and r.committed_due_at is null) as requests_due_missing,
     (select count(*)::integer from app_private.design_requests r where r.consultation_id=c.consultation_id and r.state in ('Assigned','InProgress') and r.committed_due_at<now()) as requests_overdue,
     (select max(r.created_at) from app_private.design_requests r where r.consultation_id=c.consultation_id) as last_request_at
   from scope p join app_private.sales_consultations c using(consultation_id) join app_private.users u on u.user_id=c.customer_id
   left join app_private.staff_accounts os on os.staff_account_id=c.owner_staff_id left join app_private.users ou on ou.user_id=os.user_id
   order by c.updated_at desc,c.consultation_id limit p_page_size offset (p_page-1)*p_page_size) x),'[]')  , (select count(*)::integer from matches o where p_unlinked and o.consultation_id is null and
     (p_search is null or lower(o.order_number)=lower(p_search) or strpos(lower(o.buyer_name),lower(p_search))>0)),
     (select coalesce(jsonb_agg(to_jsonb(o) order by o.created_at desc,o.order_id),'[]'::jsonb) from (
       select * from matches o where o.consultation_id is null and
       ((p_unlinked and (p_search is null or lower(o.order_number)=lower(p_search) or strpos(lower(o.buyer_name),lower(p_search))>0))
         or (not p_unlinked and p_search ~* '^so-' and lower(o.order_number)=lower(p_search)))
       order by o.created_at desc,o.order_id limit p_page_size offset (p_page-1)*p_page_size
     ) o) into total,result,unlinked_total,unlinked;
 select jsonb_build_object(
   'BusinessBuyer',count(*) filter(where customer_model='BusinessBuyer'),
   'ResellerShop',count(*) filter(where customer_model='ResellerShop'),
   'Unclassified',case when ident.capability='SalesAdmin' then count(*) filter(where customer_model is null) else 0 end) into counts
 from app_private.sales_consultations c where pipeline_stage not in ('CLOSED_WON','CLOSED_LOST') and (ident.capability='SalesAdmin' or (c.owner_staff_id=staff and c.pipeline_stage<>'LEAD_IN'));
 return jsonb_build_object('leads',result,'unlinked',unlinked,'total',case when p_unlinked then unlinked_total else total end,'page',p_page,'page_size',p_page_size,'can_assign',ident.capability='SalesAdmin','model_counts',counts,
  'sales',case when ident.capability='SalesAdmin' then coalesce((select jsonb_agg(jsonb_build_object('user_id',s.user_id,'full_name',u.full_name,'open_leads',(select count(*) from app_private.sales_consultations o where o.owner_staff_id=s.staff_account_id and o.pipeline_stage not in ('CLOSED_WON','CLOSED_LOST'))) order by u.full_name) from app_private.staff_accounts s join app_private.users u on u.user_id=s.user_id where 'Sales' = any(s.roles) and s.status='Active' and u.active),'[]') else '[]' end,
  'customers',case when ident.capability='SalesAdmin' then coalesce((select jsonb_agg(jsonb_build_object('user_id',x.user_id,'full_name',x.full_name)) from (select distinct u.user_id,u.full_name from app_private.users u join app_private.design_requests r on r.customer_id=u.user_id where u.active and not exists(select 1 from app_private.sales_consultations c where c.customer_id=u.user_id and c.pipeline_stage not in ('CLOSED_WON','CLOSED_LOST')) limit 100) x),'[]') else '[]' end);
end $function$;
revoke all on function app_private.sales_pipeline_workspace(text,text,text,text,integer,uuid,boolean,boolean,integer,boolean,text,text,date,date,boolean) from public,anon,authenticated,service_role;
grant execute on function app_private.sales_pipeline_workspace(text,text,text,text,integer,uuid,boolean,boolean,integer,boolean,text,text,date,date,boolean) to weavelink_auth;
