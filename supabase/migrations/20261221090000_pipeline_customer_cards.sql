-- Owner decision 2026-12-21: one pipeline card per lead for work without an order, and Sample & Contract
-- comes only from an order's status (no manual move). Existing lead rows are not rewritten.
create or replace view app_private.sales_case_records with (security_invoker=true) as
with cases as (
  select coalesce(r.design_request_id,o.order_id) case_id,
    'order'::text kind, r.design_request_id request_id, r.consultation_id,
    o.order_id,o.order_number,o.status order_status,r.state request_status,
    o.customer_id, o.buyer_type customer_model,o.buyer_legal_name customer_name,
    o.product_name_snapshot product,o.created_at order_date,
    coalesce(r.created_at,o.created_at) created_at,o.updated_at,r.committed_due_at,
    case
      when o.status in ('Confirmed','InProduction','Shipped','DeliveredAwaitingBalance','Completed')
        or (o.status='Cancelled' and exists(
          select 1 from app_private.payment_attempts p
          where p.order_id=o.order_id and p.purpose='DEPOSIT' and p.status='Succeeded'
            and p.settled_at<=o.cancelled_at
        )) then 'CLOSED_WON'
      when o.status='Cancelled' then 'CLOSED_LOST'
      when o.status in ('SampleInPreparation','SampleShipped','PendingContract','AwaitingDeposit') then 'SAMPLE_CONTRACT'
      else 'PROPOSAL_QUOTATION'
    end stage
  from app_private.orders o
  left join app_private.sales_case_first_orders first_order using(order_id)
  left join app_private.design_requests r on r.design_request_id=first_order.design_request_id
    and r.customer_id=o.customer_id
  union all
  select r.design_request_id,'request',r.design_request_id,r.consultation_id,
    null,null,null,r.state,r.customer_id,c.customer_model,u.full_name,pv.name,null,
    r.created_at,r.updated_at,r.committed_due_at,
    case when r.state in ('Rejected','Cancelled') then 'CLOSED_LOST'
      when c.pipeline_stage in ('CLOSED_WON','SAMPLE_CONTRACT') then 'PROPOSAL_QUOTATION'
      else coalesce(c.pipeline_stage,'LEAD_IN') end
  from app_private.design_requests r
  join app_private.users u on u.user_id=r.customer_id
  left join app_private.sales_consultations c on c.consultation_id=r.consultation_id
  left join app_private.product_versions pv on pv.product_version_id=r.product_version_id
  where not exists(select 1 from app_private.sales_case_first_orders f where f.design_request_id=r.design_request_id)
  union all
  select c.consultation_id,'consultation',null,c.consultation_id,null,null,null,null,
    c.customer_id,c.customer_model,u.full_name,c.product_interest,null,c.created_at,c.updated_at,null,
    case when c.pipeline_stage='SAMPLE_CONTRACT' then 'PROPOSAL_QUOTATION' else c.pipeline_stage end
  from app_private.sales_consultations c
  join app_private.users u on u.user_id=c.customer_id
  where not exists(select 1 from app_private.design_requests r where r.consultation_id=c.consultation_id)
)
select k.*,coalesce(k.order_number,case when k.request_id is not null then 'DR-' else 'CRM-' end
  || upper(left(k.case_id::text,8))) reference
from cases k;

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
 else raise exception 'INVALID_STAGE_MOVE' using errcode='22023';
 end if;
 update app_private.sales_consultations set pipeline_stage=p_stage,lost_reason=case when p_stage='CLOSED_LOST' then v_reason end,lost_note=case when p_stage='CLOSED_LOST' then v_note end,version=version+1,updated_at=now() where consultation_id=p_id returning * into c;
 return to_jsonb(c);
end $function$;

-- One card per lead for work without an order; orders stay one card each. Adds the facts a card shows.
create or replace function app_private.sales_case_cards(p_user uuid,p_role text,p_staff uuid,p_group boolean)
returns table(record jsonb,case_id uuid,order_id uuid,request_id uuid,stage text,customer_model text,
  customer_name text,reference text,product text,order_status text,request_status text,
  order_date timestamptz,updated_at timestamptz,owner_id uuid,due_missing boolean)
language sql stable set search_path='' as $$
 with s as (
  select x.*,(x.record->>'consultation_id')::uuid lead_id,
   case when p_group and x.order_id is null then (x.record->>'consultation_id')::uuid end group_id
  from app_private.sales_case_scope(p_user,p_role,p_staff) x
 ), grouped as (
  -- The request that most needs attention stands for the lead in the status filters.
  select distinct on (g.group_id) g.*,
   max(g.updated_at) over w as latest_at,
   coalesce(bool_or(g.due_missing) over w,false) as any_due_missing
  from s g where g.group_id is not null
  window w as (partition by g.group_id)
  order by g.group_id,
   case when g.request_status in ('Submitted','UnderReview') then 0 when g.request_status in ('Assigned','InProgress') then 1
     when g.request_status in ('Rejected','Cancelled') then 3 else 2 end,
   g.updated_at desc,g.case_id
 ), cards as (
  select s.record,s.case_id,s.order_id,s.request_id,s.stage,s.customer_model,s.customer_name,s.reference,s.product,
   s.order_status,s.request_status,s.order_date,s.updated_at,s.owner_id,s.due_missing,s.lead_id
  from s where s.group_id is null
  union all
  select g.record||jsonb_build_object('kind','consultation','case_id',g.group_id,'request_id',null,'stage',v.stage,
     'reference',v.reference,'product',v.product,'updated_at',g.latest_at),
   g.group_id,null::uuid,null::uuid,v.stage,g.customer_model,g.customer_name,v.reference,v.product,
   null::text,g.request_status,g.order_date,g.latest_at,g.owner_id,g.any_due_missing,g.group_id
  from grouped g
  join app_private.sales_consultations c on c.consultation_id=g.group_id
  cross join lateral (select
    case when c.pipeline_stage='SAMPLE_CONTRACT' then 'PROPOSAL_QUOTATION' else c.pipeline_stage end as stage,
    'CRM-'||upper(left(g.group_id::text,8)) as reference,
    coalesce(nullif(btrim(c.product_interest),''),g.product) as product) v
 )
 select k.record||jsonb_strip_nulls(jsonb_build_object(
   'email',coalesce(o.contact_email,u.email),
   'phone',coalesce(o.contact_phone,(select r.contact_phone from app_private.design_requests r where r.consultation_id=k.lead_id and r.contact_phone is not null order by r.created_at desc limit 1)),
   'version',c.version,'owner_staff_id',c.owner_staff_id,'requirement_summary',c.requirement_summary,
   'requested_deadline',c.requested_deadline,'stage_entered_at',c.stage_entered_at,
   'design_source',c.design_source,'design_readiness',c.design_readiness,
   'last_activity_at',greatest(k.updated_at,c.updated_at,(select max(i.occurred_at) from app_private.sales_interactions i where i.consultation_id=k.lead_id)),
   'request_count',(select count(*) from s r where r.lead_id=k.lead_id and r.request_id is not null and r.order_id is null),
   'design_due_at',(select min(r.committed_due_at) from app_private.design_requests r
      where r.state in ('Assigned','InProgress') and case when k.request_id is null then r.consultation_id=k.lead_id and k.order_id is null else r.design_request_id=k.request_id end))),
   k.case_id,k.order_id,k.request_id,k.stage,k.customer_model,k.customer_name,k.reference,k.product,
   k.order_status,k.request_status,k.order_date,k.updated_at,k.owner_id,k.due_missing
 from cards k
 left join app_private.sales_consultations c on c.consultation_id=k.lead_id
 left join app_private.orders o on o.order_id=k.order_id
 left join app_private.users u on u.user_id=coalesce(c.customer_id,o.customer_id)
$$;
revoke all on function app_private.sales_case_cards(uuid,text,uuid,boolean) from public,anon,authenticated,service_role;

create or replace function app_private.sales_cases(p_token text,p_sales_view boolean,p_model text,p_page int,p_size int,p_filters jsonb)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
 actor record;
 result jsonb;
 search text:=nullif(btrim(p_filters->>'q'),'');
 local_today date:=(now() at time zone 'Asia/Ho_Chi_Minh')::date;
 day_start timestamptz:=local_today::timestamp at time zone 'Asia/Ho_Chi_Minh';
 day_end timestamptz:=(local_today+1)::timestamp at time zone 'Asia/Ho_Chi_Minh';
begin
 select * into actor from app_private.sales_pipeline_actor(p_token,p_sales_view);
 if p_page not between 1 and 10000 or p_size not between 1 and 100
    or (actor.capability='Sales' and p_filters->>'owner' is not null) then
   raise exception 'INVALID_FILTER' using errcode='22023';
 end if;
 with scoped as materialized (
   select s.* -- A DR- reference search lists the request itself; otherwise one card per lead.
   from app_private.sales_case_cards(actor.user_id,actor.capability,actor.staff_id,coalesce(search,'') !~* '^dr-') s
   left join app_private.orders o on o.order_id=s.order_id
   left join app_private.sales_consultations c on c.consultation_id=(s.record->>'consultation_id')::uuid
   cross join lateral (
     select case
       when s.order_id is not null and s.stage='CLOSED_WON' then (
         select min(p.settled_at) from app_private.payment_attempts p
         where p.order_id=s.order_id and p.purpose='DEPOSIT' and p.status='Succeeded'
           and (o.cancelled_at is null or p.settled_at<=o.cancelled_at)
       )
       when s.order_id is not null and s.stage='CLOSED_LOST' then o.cancelled_at
       when s.request_status in ('Rejected','Cancelled') then s.updated_at
       else c.stage_entered_at
     end at
   ) closure
   where p_filters->>'period' is distinct from 'today'
      or s.stage not in ('CLOSED_WON','CLOSED_LOST')
      or (closure.at>=day_start and closure.at<day_end)
 ), matched as materialized (
   select * from scoped s where
   (p_model is null or s.customer_model=p_model or (p_model='Unclassified' and s.customer_model is null)
     or lower(s.reference)=lower(search)
     or (s.request_id is not null and lower(search)='dr-'||left(s.request_id::text,8)))
   and (search is null or strpos(lower(s.customer_name),lower(search))>0 or lower(s.reference)=lower(search)
     or (s.request_id is not null and lower(search)='dr-'||left(s.request_id::text,8)))
   and (p_filters->>'stage' is null or s.stage=p_filters->>'stage')
   and (p_filters->>'owner' is null or s.owner_id=(p_filters->>'owner')::uuid)
   and (p_filters->>'awaiting' is distinct from '1' or s.request_status in ('Submitted','UnderReview'))
   and (p_filters->>'due_missing' is distinct from '1' or s.due_missing)
   and (p_filters->>'order_status' is null or s.order_status=any(string_to_array(p_filters->>'order_status',',')))
   and (p_filters->>'product' is null or strpos(lower(s.product),lower(p_filters->>'product'))>0)
   and (p_filters->>'period'='today' or p_filters->>'period'='all' or p_filters->>'from' is null or s.order_date>=(p_filters->>'from')::date::timestamp at time zone 'Asia/Ho_Chi_Minh')
   and (p_filters->>'period'='today' or p_filters->>'period'='all' or p_filters->>'to' is null or s.order_date<((p_filters->>'to')::date+1)::timestamp at time zone 'Asia/Ho_Chi_Minh')
 )
 select jsonb_build_object(
   'cases',coalesce((select jsonb_agg(m.record order by m.updated_at desc,m.case_id)
     from (select * from matched order by updated_at desc,case_id limit p_size offset (p_page-1)*p_size) m),'[]'::jsonb),
   'total',(select count(*) from matched),
   'stage_counts',coalesce((select jsonb_object_agg(stage,n) from
     (select stage,count(*) n from matched group by stage) totals),'{}'::jsonb),
   'model_counts',coalesce((select jsonb_object_agg(model,n) from
     (select coalesce(customer_model,'Unclassified') model,count(*) n from scoped group by 1) totals),'{}'::jsonb),
   'can_assign',actor.capability='SalesAdmin'
 ) into result;
 return result;
end $$;

-- Old links open a single request or order; a lead card's id opens the whole lead.
create or replace function app_private.sales_case_detail(p_token text,p_sales_view boolean,p_id uuid,p_by_order boolean)
returns jsonb language plpgsql security definer set search_path='' as $$
declare actor record; result jsonb;
begin
 select * into actor from app_private.sales_pipeline_actor(p_token,p_sales_view);
 select s.record into result from app_private.sales_case_scope(actor.user_id,actor.capability,actor.staff_id) s
 where (p_by_order and s.order_id=p_id) or (not p_by_order and s.case_id=p_id);
 if not found and not p_by_order then
  select s.record into result from app_private.sales_case_cards(actor.user_id,actor.capability,actor.staff_id,true) s where s.case_id=p_id;
 end if;
 if result is null then raise exception 'NOT_FOUND' using errcode='P0002'; end if;
 return result || jsonb_build_object('can_assign',actor.capability='SalesAdmin');
end $$;
