-- R6-2 order timers. Rollback-only; borrows one Shipped order with delivery evidence and needs one active Sales Admin.
begin;
do $$
declare r record; c record; admin uuid; n integer;
begin
  select o.order_id,o.customer_id,o.delivery_evidence_verified_at v into r from app_private.orders o
    where o.status='Shipped' and o.received_at is null and o.delivery_evidence is not null limit 1;
  if not found then raise exception 'Fixture missing: no Shipped order with delivery evidence'; end if;
  select user_id into admin from app_private.staff_accounts where role='SalesAdmin' and status='Active' limit 1;
  if admin is null then raise exception 'Fixture missing: no active Sales Admin'; end if;

  -- Before 3 calendar days nothing changes.
  perform app_private.run_order_timers(r.v + interval '3 days' - interval '1 second');
  if (select status from app_private.orders where order_id=r.order_id)<>'Shipped' then raise exception 'No auto-confirmation before expiry'; end if;

  -- Zero balance: auto-confirmation completes through the zero-balance path, with system events only.
  update app_private.orders set balance_due_vnd=0 where order_id=r.order_id;
  perform app_private.run_order_timers(r.v + interval '3 days');
  select status,received_at,balance_due_at into c from app_private.orders where order_id=r.order_id;
  if c.status<>'Completed' or c.received_at<>r.v + interval '3 days' or c.balance_due_at<>r.v + interval '10 days' then raise exception 'Zero balance must complete at expiry, got %',c.status; end if;
  if (select count(*) from app_private.order_events where order_id=r.order_id and actor_user_id is null and event_type in ('ReceiptAutoConfirmed','ZeroBalanceCompleted'))<>2 then raise exception 'Expected two system events'; end if;
  perform app_private.run_order_timers(r.v + interval '30 days');
  if exists(select 1 from app_private.order_events where order_id=r.order_id and event_type='BalanceOverdue') then raise exception 'Completed orders are never Overdue'; end if;

  -- Positive balance: Overdue is sent once and the order stays payable.
  update app_private.orders set status='DeliveredAwaitingBalance',balance_due_vnd=1000 where order_id=r.order_id;
  perform app_private.run_order_timers(r.v + interval '10 days' - interval '1 second');
  if exists(select 1 from app_private.order_events where order_id=r.order_id and event_type='BalanceOverdue') then raise exception 'No Overdue before balance_due_at'; end if;
  perform app_private.run_order_timers(r.v + interval '10 days');
  perform app_private.run_order_timers(r.v + interval '11 days');
  select count(*) into n from app_private.order_events where order_id=r.order_id and event_type='BalanceOverdue';
  if n<>1 then raise exception 'Exactly one Overdue event, got %',n; end if;
  if (select status from app_private.orders where order_id=r.order_id)<>'DeliveredAwaitingBalance' then raise exception 'Overdue must not change the order status'; end if;
  if not exists(select 1 from app_private.notifications nt join app_private.outbox_events x on x.outbox_event_id=nt.source_event_id join app_private.order_events e on e.event_id=x.source_entity_id
      where e.order_id=r.order_id and e.event_type='BalanceOverdue' and nt.recipient_user_id=r.customer_id)
    or not exists(select 1 from app_private.notifications nt join app_private.outbox_events x on x.outbox_event_id=nt.source_event_id join app_private.order_events e on e.event_id=x.source_entity_id
      where e.order_id=r.order_id and e.event_type='BalanceOverdue' and nt.recipient_user_id=admin) then
    raise exception 'Overdue must reach the Customer and Sales Admin';
  end if;

  -- Only scheduler events may omit the actor; the app role can never write a system event.
  begin
    insert into app_private.order_events(order_id,actor_user_id,event_type,details) values(r.order_id,null,'OrderShipped','{}');
    raise exception 'Human events need an actor';
  exception when check_violation then null; end;
  perform set_config('app.order_actor',admin::text,true);
  perform set_config('app.order_role','SalesAdmin',true);
  set local role weavelink_orders;
  begin
    insert into app_private.order_events(order_id,actor_user_id,event_type,details) values(r.order_id,null,'BalanceOverdue','{}');
    raise exception 'The app role must not insert system events';
  exception when insufficient_privilege or unique_violation then null; end;
  begin
    perform app_private.run_order_timers(now());
    raise exception 'The app role must not run the scheduler';
  exception when insufficient_privilege then null; end;
  reset role;
end $$;
select 'PASS' result;
rollback;
