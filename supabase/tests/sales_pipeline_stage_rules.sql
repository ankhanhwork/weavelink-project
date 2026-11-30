-- Staff plan 1.5 (S27 TR-05/TR-06, D-05): Lost needs a reason (note for Other); a linked order's deposit settling
-- (AwaitingDeposit → Confirmed) moves the open lead to Closed Won, classifies it from buyer_type and records history.
-- Rollback-only; borrows one AwaitingDeposit order and gives its customer a synthetic open lead when none exists.
begin;
do $$
declare o record; lead uuid; n int; st text; model text;
begin
  select order_id,customer_id,buyer_type,created_at into o from app_private.orders where status='AwaitingDeposit' order by created_at limit 1;
  if o is null then raise exception 'Fixture missing: an AwaitingDeposit order'; end if;
  select consultation_id into lead from app_private.sales_consultations where customer_id=o.customer_id and pipeline_stage not in ('CLOSED_WON','CLOSED_LOST');
  if lead is null then
    insert into app_private.sales_consultations(customer_id,created_at) values(o.customer_id,o.created_at-interval '1 day') returning consultation_id into lead;
  else
    update app_private.sales_consultations set created_at=least(created_at,o.created_at) where consultation_id=lead; -- the order counts as linked
  end if;
  -- Lost without a reason, or Other without a note, is refused by the table itself.
  begin update app_private.sales_consultations set pipeline_stage='CLOSED_LOST',version=version+1 where consultation_id=lead; raise exception 'Lost without reason must fail';
  exception when check_violation then null; end;
  begin update app_private.sales_consultations set pipeline_stage='CLOSED_LOST',lost_reason='Other',version=version+1 where consultation_id=lead; raise exception 'Other without note must fail';
  exception when check_violation then null; end;
  -- Contract-like milestones do not move the lead; only the deposit transition does.
  update app_private.orders set status='Confirmed',version=version+1,updated_at=now() where order_id=o.order_id;
  select pipeline_stage,customer_model into st,model from app_private.sales_consultations where consultation_id=lead;
  if st<>'CLOSED_WON' then raise exception 'Deposit must close the lead as Won, got %',st; end if;
  if model is null then raise exception 'Won lead must be classified from buyer_type'; end if;
  select count(*) into n from app_private.sales_stage_history where consultation_id=lead and to_stage='CLOSED_WON' and actor_staff_id is null;
  if n<>1 then raise exception 'Won must be recorded once as a system move, got %',n; end if;
  -- A refund/cancellation later never moves the lead back.
  update app_private.orders set status='Cancelled',version=version+1,updated_at=now() where order_id=o.order_id;
  if (select pipeline_stage from app_private.sales_consultations where consultation_id=lead)<>'CLOSED_WON' then raise exception 'Won must stay Won'; end if;
end $$;
select 'PASS' result;
rollback;
