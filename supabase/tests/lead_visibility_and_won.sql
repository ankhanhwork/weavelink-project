-- Rollback-only; uses the synthetic orders and leads already in the database.
begin;
do $$
declare lead uuid; ord uuid;
begin
  -- A deposit closes a lead with no pending design request.
  select c.consultation_id,o.order_id into lead,ord from app_private.sales_consultations c
    join app_private.orders o on app_private.order_lead(o.customer_id,o.created_at)=c.consultation_id
    where c.pipeline_stage not in ('CLOSED_WON','CLOSED_LOST') and o.status<>'Cancelled'
      and not exists(select 1 from app_private.design_requests r where r.consultation_id=c.consultation_id) limit 1;
  if lead is null then raise exception 'Fixture missing: open lead with an order and no request'; end if;
  update app_private.orders set status='AwaitingDeposit' where order_id=ord;
  update app_private.orders set status='Confirmed' where order_id=ord;
  if (select pipeline_stage from app_private.sales_consultations where consultation_id=lead)<>'CLOSED_WON' then raise exception 'Deposit must close the lead'; end if;

  -- It stays open while another design request has no order.
  select c.consultation_id,o.order_id into lead,ord from app_private.sales_consultations c
    join app_private.orders o on app_private.order_lead(o.customer_id,o.created_at)=c.consultation_id
    where c.pipeline_stage not in ('CLOSED_WON','CLOSED_LOST') and o.status<>'Cancelled'
      and exists(select 1 from app_private.design_requests r where r.consultation_id=c.consultation_id and r.state not in ('Rejected','Cancelled')
        and not exists(select 1 from app_private.sales_case_first_orders f where f.design_request_id=r.design_request_id)) limit 1;
  if lead is null then
    raise notice 'Skipped: no open lead with both an order and a pending request';
  else
    update app_private.orders set status='AwaitingDeposit' where order_id=ord;
    update app_private.orders set status='Confirmed' where order_id=ord;
    if (select pipeline_stage from app_private.sales_consultations where consultation_id=lead) in ('CLOSED_WON','CLOSED_LOST') then raise exception 'Pending request must keep the lead open'; end if;
  end if;

  -- An open lead whose orders are all cancelled is on the board.
  select c.consultation_id into lead from app_private.sales_consultations c
    where c.pipeline_stage not in ('CLOSED_WON','CLOSED_LOST')
      and exists(select 1 from app_private.orders o where app_private.order_lead(o.customer_id,o.created_at)=c.consultation_id and o.status<>'Cancelled')
      and not exists(select 1 from app_private.design_requests r where r.consultation_id=c.consultation_id) limit 1;
  if lead is null then raise exception 'Fixture missing: a second open lead with an order'; end if;
  if exists(select 1 from app_private.sales_case_records where kind='consultation' and case_id=lead) then raise exception 'A live order replaces the lead card'; end if;
  update app_private.orders o set status='Cancelled',cancelled_at=now() where app_private.order_lead(o.customer_id,o.created_at)=lead;
  if not exists(select 1 from app_private.sales_case_records where kind='consultation' and case_id=lead) then raise exception 'Lead with only cancelled orders must show'; end if;
end $$;
rollback;
