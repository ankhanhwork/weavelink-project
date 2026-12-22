-- Two lead fixes and a per-status request breakdown on lead cards (owner request 2026-12-21).
-- 1. A deposit no longer closes a lead that still has a live design request without an order: that need is still being worked.
create or replace function app_private.sales_close_won_on_deposit() returns trigger
language plpgsql security definer set search_path='' as $$
begin
  perform set_config('app.stage_actor','',true);
  update app_private.sales_consultations c set pipeline_stage='CLOSED_WON',customer_model=coalesce(c.customer_model,new.buyer_type),version=c.version+1,updated_at=now()
  where c.customer_id=new.customer_id and c.pipeline_stage not in ('CLOSED_WON','CLOSED_LOST') and c.created_at<=new.created_at
    and not exists(select 1 from app_private.design_requests r
      where r.consultation_id=c.consultation_id and r.state not in ('Rejected','Cancelled')
        and not exists(select 1 from app_private.sales_case_first_orders f where f.design_request_id=r.design_request_id));
  return null;
end $$;

-- 2. An open lead whose orders were all cancelled gets its own card again (it was open but invisible, and blocked Add lead).
do $$
declare def text; patched text;
begin
  def := regexp_replace(pg_get_viewdef('app_private.sales_case_records'::regclass), ';\s*$', '');
  patched := regexp_replace(def, 'WHERE \(\(NOT \(EXISTS.*(\)\s+SELECT case_id,)', $w$WHERE not exists(select 1 from app_private.design_requests r where r.consultation_id=c.consultation_id
      and not exists(select 1 from app_private.sales_case_first_orders f where f.design_request_id=r.design_request_id))
    and case when c.pipeline_stage in ('CLOSED_WON','CLOSED_LOST')
      then not exists(select 1 from app_private.design_requests r where r.consultation_id=c.consultation_id)
        and not exists(select 1 from app_private.orders o2 where app_private.order_lead(o2.customer_id,o2.created_at)=c.consultation_id)
      else not exists(select 1 from app_private.orders o2 where app_private.order_lead(o2.customer_id,o2.created_at)=c.consultation_id and o2.status<>'Cancelled')
    end
\1$w$);
  if patched = def then raise exception 'lead branch anchor not found'; end if;
  execute 'create or replace view app_private.sales_case_records with (security_invoker=true) as ' || patched;
end $$;

-- 3. A lead card says how many of its requests are in each state (the card stays one per lead).
do $$
declare def text; patched text;
begin
  def := pg_get_functiondef('app_private.sales_case_cards(uuid,text,uuid,boolean)'::regprocedure);
  patched := replace(def, $a$'request_count',$a$, $b$'request_states',(select jsonb_object_agg(x.request_status,x.n) from (select r.request_status,count(*) n from s r where r.lead_id=k.lead_id and r.request_id is not null and r.order_id is null group by 1) x),
   'request_count',$b$);
  if patched = def then raise exception 'request count anchor not found'; end if;
  execute patched;
end $$;
