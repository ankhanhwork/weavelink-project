-- Use the deposit or closure timestamp, never the last order update, for the Today board.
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
      when c.pipeline_stage='CLOSED_WON' then 'PROPOSAL_QUOTATION'
      else coalesce(c.pipeline_stage,'LEAD_IN') end
  from app_private.design_requests r
  join app_private.users u on u.user_id=r.customer_id
  left join app_private.sales_consultations c on c.consultation_id=r.consultation_id
  left join app_private.product_versions pv on pv.product_version_id=r.product_version_id
  where not exists(select 1 from app_private.sales_case_first_orders f where f.design_request_id=r.design_request_id)
  union all
  select c.consultation_id,'consultation',null,c.consultation_id,null,null,null,null,
    c.customer_id,c.customer_model,u.full_name,c.product_interest,null,c.created_at,c.updated_at,null,c.pipeline_stage
  from app_private.sales_consultations c
  join app_private.users u on u.user_id=c.customer_id
  where not exists(select 1 from app_private.design_requests r where r.consultation_id=c.consultation_id)
)
select k.*,coalesce(k.order_number,case when k.request_id is not null then 'DR-' else 'CRM-' end
  || upper(left(k.case_id::text,8))) reference
from cases k;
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
   select s.* from app_private.sales_case_scope(actor.user_id,actor.capability,actor.staff_id) s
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
