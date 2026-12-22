-- Silent merge (owner decision 2026-12-22): Sales Admin may sew a paid order in a batch's run without the Customer joining the batch.
-- Staff only: Customers never read this table, the order keeps its own price, contract and due date, and no order event is recorded.
create table app_private.batch_ship_together (
  shared_id uuid primary key default gen_random_uuid(),
  batch_id uuid not null references app_private.batches(batch_id),
  order_id uuid not null references app_private.orders(order_id),
  added_by_user_id uuid not null references app_private.users(user_id),
  added_at timestamptz not null default now(),
  removed_at timestamptz
);
create unique index batch_ship_together_one_run on app_private.batch_ship_together(order_id) where removed_at is null;
create index batch_ship_together_batch on app_private.batch_ship_together(batch_id) where removed_at is null;
alter table app_private.batch_ship_together enable row level security;
create policy batch_ship_together_staff on app_private.batch_ship_together for all to weavelink_orders
  using (current_setting('app.order_role', true) in ('SalesAdmin','Sales'))
  with check (current_setting('app.order_role', true) = 'SalesAdmin');
grant select, insert, update on app_private.batch_ship_together to weavelink_orders;

-- Pipeline merge badge: a batch registration or a silent addition decides it.
create or replace function app_private.order_merge_status(p_order uuid,p_registered boolean)
returns text language sql stable set search_path='' as $$
 select case
  when exists (select 1 from app_private.batch_registrations r join app_private.batches b on b.batch_id=r.batch_id
   where r.order_id=p_order and r.state in ('Reserved','Ready','Signed') and b.status in ('Signing','Confirmed','Completed')) then 'Merged'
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
