-- MFG-10 v5.6 batch fixes (owner decision 2026-12-29). Additive: batch_progress and batch_apply stay for the running version.
-- Run this before deploying the code that calls the new functions.

-- Batch subtotals of the larger batch sizes, fixed when the Customer joins: [{"target":100,"subtotal_vnd":4336000}].
alter table app_private.batch_registrations add column reached_prices jsonb not null default '[]'::jsonb;
-- The larger batch size whose price the order received when its batch closed.
alter table app_private.batch_registrations add column price_target integer;

-- Counts of one batch, whoever reads it: row security hides other Customers' registrations from a direct count.
-- A Reserved order left behind by a closed batch waits for its Customer and takes no room in the run.
create function app_private.batch_counts(p_batch uuid)
returns table(reserved int, ready int, signed int, ready_orders int, signed_orders int, extra int,
  earliest_needed_by date, ready_needed_by date, extra_deposit_at timestamptz)
language sql stable security definer set search_path='' as $$
  with regs as (
    select r.quantity, r.state, r.needed_by, o.status in ('Confirmed','InProduction','Shipped','DeliveredAwaitingBalance','Completed') paid
    from app_private.batch_registrations r join app_private.orders o on o.order_id=r.order_id join app_private.batches b on b.batch_id=r.batch_id
    where r.batch_id=p_batch and (r.state in ('Ready','Signed') or (r.state='Reserved' and b.status in ('Open','Shortfall')))
  )
  select coalesce(sum(quantity) filter (where state='Reserved'),0)::int,
    coalesce(sum(quantity) filter (where state<>'Reserved'),0)::int,
    coalesce(sum(quantity) filter (where state<>'Reserved' and paid),0)::int,
    (count(*) filter (where state<>'Reserved'))::int,
    (count(*) filter (where state<>'Reserved' and paid))::int,
    app_private.batch_extra_quantity(p_batch)::int,
    min(needed_by), min(needed_by) filter (where state<>'Reserved'),
    (select min(d.paid_at) from (select max(a.settled_at) paid_at from app_private.batch_ship_together s
        join app_private.orders o on o.order_id=s.order_id
        join app_private.payment_attempts a on a.order_id=s.order_id and a.purpose='DEPOSIT' and a.status='Succeeded'
      where s.batch_id=p_batch and s.removed_at is null and o.status<>'Cancelled' group by s.order_id) d)
  from regs
$$;

-- Orders that still wait for a sample when their batch closes.
create function app_private.batch_waiting(p_batch uuid)
returns table(order_id uuid, quantity int, needed_by date)
language sql stable security definer set search_path='' as $$
  select r.order_id, r.quantity, r.needed_by from app_private.batch_registrations r
  where r.batch_id=p_batch and r.state='Reserved' order by r.registered_at
$$;

-- Move one waiting order to another batch. Without one, tell its Customer to choose.
create function app_private.batch_move(p_order uuid, p_from uuid, p_to uuid)
returns void language plpgsql security definer set search_path='' as $$
declare event_id uuid:=gen_random_uuid();
begin
  if p_to is not null then
    update app_private.batch_registrations set batch_id=p_to, updated_at=now() where order_id=p_order and batch_id=p_from and state='Reserved';
    return;
  end if;
  insert into app_private.outbox_events(outbox_event_id,source_module,source_entity_type,source_entity_id,event_type,payload_json)
    values(event_id,'MFG-10','BatchRegistration',p_order,'BatchUnplaced:'||p_from,jsonb_build_object('batch_id',p_from,'order_id',p_order));
  insert into app_private.notifications(recipient_user_id,source_event_id,type,title,body,target_route)
    select r.customer_id,event_id,'BatchUnplaced','No later batch fits your date','Open your order to order alone or to cancel it.','/orders/'||p_order::text
    from app_private.batch_registrations r where r.order_id=p_order and r.state='Reserved';
end $$;

-- Close a batch for signing. Orders get the price of the largest batch size the Ready garments reached; a price never goes up.
create function app_private.batch_close(p_batch uuid, p_today date, p_signing_deadline date)
returns void language plpgsql security definer set search_path='' as $$
declare b app_private.batches; r record; ready int; cut bigint; reached int; event_id uuid;
begin
  select * into b from app_private.batches where batch_id=p_batch for update;
  if b.status not in ('Open','Shortfall') then return; end if;
  update app_private.batches set status='Signing',closed_on=p_today,signing_deadline=p_signing_deadline,version=version+1 where batch_id=p_batch;
  select coalesce(sum(quantity),0) into ready from app_private.batch_registrations where batch_id=p_batch and state='Ready';
  for r in select * from app_private.batch_registrations where batch_id=p_batch and state='Ready' order by order_id for update loop
    select (p->>'target')::int,(p->>'subtotal_vnd')::bigint into reached,cut from jsonb_array_elements(r.reached_prices) p
      where (p->>'target')::int>b.target and (p->>'target')::int<=ready order by 1 desc limit 1;
    continue when cut is null or cut<=0 or cut>=r.batch_subtotal_vnd;
    update app_private.batch_registrations set batch_subtotal_vnd=cut,price_target=reached,updated_at=now() where order_id=r.order_id;
    update app_private.orders set merchandise_subtotal_vnd=merchandise_subtotal_vnd-(r.batch_subtotal_vnd-cut),
      total_vnd=total_vnd-(r.batch_subtotal_vnd-cut),version=version+1,updated_at=now() where order_id=r.order_id;
    event_id:=gen_random_uuid();
    insert into app_private.order_events(event_id,order_id,actor_user_id,event_type,details) values(event_id,r.order_id,r.customer_id,'BatchPriceReduced',
      jsonb_build_object('batch_id',p_batch,'price_target',reached,'reduction_vnd',r.batch_subtotal_vnd-cut));
    insert into app_private.outbox_events(outbox_event_id,source_module,source_entity_type,source_entity_id,event_type,payload_json)
      values(event_id,'MFG-06','OrderEvent',event_id,'batch_price_reduced',jsonb_build_object('order_id',r.order_id,'event_type','BatchPriceReduced'));
    insert into app_private.notifications(recipient_user_id,source_event_id,type,title,body,target_route)
      values(r.customer_id,event_id,'BatchPriceReduced','Your batch price went down','Your batch reached a larger size. Open your order to see the new price.','/orders/'||r.order_id::text);
  end loop;
  -- Contracts are made by hand and the Customers' signing day starts with them.
  event_id:=gen_random_uuid();
  insert into app_private.outbox_events(outbox_event_id,source_module,source_entity_type,source_entity_id,event_type,payload_json)
    values(event_id,'MFG-10','Batch',p_batch,'BatchSigning',jsonb_build_object('batch_id',p_batch));
  insert into app_private.notifications(recipient_user_id,source_event_id,type,title,body,target_route)
    select s.user_id,event_id,'BatchSigning','A batch closed: make its contracts','Make a contract for every order today so customers can sign on time.','/admin/production-planning/batch/'||p_batch::text
    from app_private.staff_accounts s where 'SalesAdmin'=any(s.roles) and s.status='Active';
end $$;

-- Finish runs whose orders have all shipped, and close batches nobody is in; added orders of an empty batch continue alone.
create function app_private.batch_tidy(p_today date, p_batch uuid)
returns void language plpgsql security definer set search_path='' as $$
begin
  with gone as (
    update app_private.batches b set status=case when b.status='Confirmed' then 'Completed' else 'Cancelled' end,version=version+1
    where (p_batch is null or b.batch_id=p_batch) and (
      (b.status='Confirmed'
        and not exists(select 1 from app_private.batch_registrations r join app_private.orders o on o.order_id=r.order_id
          where r.batch_id=b.batch_id and r.state in ('Ready','Signed') and o.status not in ('Shipped','DeliveredAwaitingBalance','Completed','Cancelled'))
        and not exists(select 1 from app_private.batch_ship_together s join app_private.orders o on o.order_id=s.order_id
          where s.batch_id=b.batch_id and s.removed_at is null and o.status not in ('Shipped','DeliveredAwaitingBalance','Completed','Cancelled')))
      or ((b.status in ('Shortfall','Signing') or (b.status='Open' and b.closes_on<p_today))
        and not exists(select 1 from app_private.batch_registrations r where r.batch_id=b.batch_id and r.state in ('Reserved','Ready','Signed'))))
    returning b.batch_id,b.status)
  update app_private.batch_ship_together s set removed_at=now() from gone g where s.batch_id=g.batch_id and g.status='Cancelled' and s.removed_at is null;
end $$;

-- A cancelled batch withdraws an unpaid contract: the order goes back to the step before it and may order alone.
create function app_private.batch_withdraw_contract(p_order uuid)
returns uuid[] language plpgsql security definer set search_path='' as $$
declare voided uuid[];
begin
  if not exists(select 1 from app_private.orders where order_id=p_order and status in ('PendingContract','AwaitingDeposit')) then return '{}'; end if;
  with v as (update app_private.order_contracts set status='Voided',voided_at=now() where order_id=p_order and status in ('Ready','Signed') returning contract_id)
    select coalesce(array_agg(contract_id),'{}') into voided from v;
  update app_private.payment_attempts set status='Failed',settled_at=now() where order_id=p_order and purpose='DEPOSIT' and status='Pending';
  update app_private.orders set status='PendingContract',contract_total_vnd=null,deposit_percent=null,balance_due_vnd=null,contract_signed_at=null,
    version=version+1,updated_at=now() where order_id=p_order and (status='AwaitingDeposit' or contract_total_vnd is not null);
  return voided;
end $$;

revoke all on function app_private.batch_counts(uuid),app_private.batch_waiting(uuid),app_private.batch_move(uuid,uuid,uuid),app_private.batch_close(uuid,date,date),
  app_private.batch_tidy(date,uuid),app_private.batch_withdraw_contract(uuid) from public,anon,authenticated,service_role;
grant execute on function app_private.batch_counts(uuid),app_private.batch_waiting(uuid),app_private.batch_move(uuid,uuid,uuid),app_private.batch_close(uuid,date,date),
  app_private.batch_tidy(date,uuid),app_private.batch_withdraw_contract(uuid) to weavelink_orders;

-- One event per status change: an extended batch may fall short a second time, and the outbox accepts an event type once per batch.
create or replace function app_private.notify_batch_customers() returns trigger language plpgsql security definer set search_path='' as $$
declare event_id uuid:=gen_random_uuid();
begin
  insert into app_private.outbox_events(outbox_event_id,source_module,source_entity_type,source_entity_id,event_type,payload_json)
    values(event_id,'MFG-10','Batch',new.batch_id,'Batch'||new.status||':'||new.version,jsonb_build_object('batch_id',new.batch_id));
  insert into app_private.notifications(recipient_user_id,source_event_id,type,title,body,target_route)
    select r.customer_id,event_id,'Batch'||new.status,
      case new.status when 'Shortfall' then 'Your batch is short' else 'Your batch was cancelled' end,
      case new.status when 'Shortfall' then 'The batch did not reach its quantity. Open your order to wait or to order alone.' else 'Open your order to order alone or to cancel it.' end,
      -- One notice per Customer: with several orders in the batch it opens the order list.
      case when count(*)=1 then '/orders/'||min(r.order_id::text) else '/orders' end
    from app_private.batch_registrations r where r.batch_id=new.batch_id and r.state in ('Reserved','Ready','Signed') group by r.customer_id;
  return new;
end $$;

-- Pipeline badge: an order still waiting for a sample is not merged when the batch closes without it.
create or replace function app_private.order_merge_status(p_order uuid,p_registered boolean)
returns text language sql stable set search_path='' as $$
 select case
  when exists (select 1 from app_private.batch_registrations r join app_private.batches b on b.batch_id=r.batch_id
   where r.order_id=p_order and r.state in ('Ready','Signed') and b.status in ('Signing','Confirmed','Completed')) then 'Merged'
  when exists (select 1 from app_private.batch_registrations r where r.order_id=p_order and r.state in ('Reserved','Ready','Signed')) then 'Merging'
  when exists (select 1 from app_private.batch_ship_together s join app_private.batches b on b.batch_id=s.batch_id
   where s.order_id=p_order and s.removed_at is null and b.status in ('Confirmed','Completed')) then 'Merged'
  when exists (select 1 from app_private.batch_ship_together s where s.order_id=p_order and s.removed_at is null) then 'Merging'
  when not coalesce(p_registered,false) then 'Not Registered'
  when exists (
   select 1 from app_private.batch_memberships m
   join app_private.batch_memberships peer on peer.batch_id=m.batch_id and peer.order_id<>m.order_id
   where m.order_id=p_order and m.started_at is not null and peer.started_at is not null
  ) then 'Merged'
  else 'Merging'
 end
$$;
