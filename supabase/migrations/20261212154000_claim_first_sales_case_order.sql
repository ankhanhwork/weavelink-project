-- Claim the first committed order once per design request. Concurrent checkouts cannot
-- replace an existing case link, even when their order timestamps were allocated earlier.
create table app_private.sales_case_first_orders (
 design_request_id uuid primary key references app_private.design_requests(design_request_id),
 order_id uuid not null unique references app_private.orders(order_id)
);
alter table app_private.sales_case_first_orders enable row level security;
revoke all on app_private.sales_case_first_orders from public,anon,authenticated,service_role;

lock table app_private.orders in share row exclusive mode;
insert into app_private.sales_case_first_orders(design_request_id,order_id)
select distinct on (r.design_request_id) r.design_request_id,o.order_id
from app_private.orders o
join app_private.designs d on d.design_id=o.design_id and d.customer_id=o.customer_id
join app_private.design_requests r on r.design_request_id=d.source_design_request_id and r.customer_id=o.customer_id
order by r.design_request_id,o.created_at,o.order_id;

create function app_private.sales_case_claim_first_order() returns trigger
language plpgsql security definer set search_path='' as $$
begin
 insert into app_private.sales_case_first_orders(design_request_id,order_id)
 select r.design_request_id,new.order_id
 from app_private.designs d
 join app_private.design_requests r on r.design_request_id=d.source_design_request_id and r.customer_id=new.customer_id
 where d.design_id=new.design_id and d.customer_id=new.customer_id
 on conflict (design_request_id) do nothing;
 return null;
end $$;
revoke all on function app_private.sales_case_claim_first_order() from public,anon,authenticated,service_role;
create trigger sales_case_claim_first_order after insert on app_private.orders
for each row execute function app_private.sales_case_claim_first_order();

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
declare actor record; result jsonb; search text:=nullif(btrim(p_filters->>'q'),'');
begin
 select * into actor from app_private.sales_pipeline_actor(p_token,p_sales_view);
 if p_page not between 1 and 10000 or p_size not between 1 and 100
    or (actor.capability='Sales' and (p_model='Unclassified' or p_filters->>'owner' is not null)) then
   raise exception 'INVALID_FILTER' using errcode='22023';
 end if;
 with scoped as materialized (
   select * from app_private.sales_case_scope(actor.user_id,actor.capability,actor.staff_id)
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
   and (p_filters->>'order_status' is null or s.order_status=p_filters->>'order_status')
   and (p_filters->>'product' is null or strpos(lower(s.product),lower(p_filters->>'product'))>0)
   and (p_filters->>'from' is null or s.order_date>=(p_filters->>'from')::date::timestamp at time zone 'Asia/Ho_Chi_Minh')
   and (p_filters->>'to' is null or s.order_date<((p_filters->>'to')::date+1)::timestamp at time zone 'Asia/Ho_Chi_Minh')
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
