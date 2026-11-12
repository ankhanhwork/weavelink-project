-- R7-3 (MFG-10 US-2/US-3, FR-004..006, BR-005..007; S46; data/04-data-model.md production_batches, batch_memberships, individual_production_plans).
-- Sales Admin approves shared sewing runs and individual plans; nothing here starts production automatically.
create table app_private.production_batches (
  batch_id uuid primary key default gen_random_uuid(),
  capacity_profile_id uuid not null references app_private.production_capacity_profiles(capacity_profile_id),
  kind text not null check(kind in ('BaseRun','NewSewingGroup')),
  status text not null default 'ScheduledOpen' check(status in ('ScheduledOpen','Locked','InProduction','Completed')),
  scheduled_start_at timestamptz not null,
  planned_completion_at timestamptz not null,
  daily_capacity_snapshot integer not null check(daily_capacity_snapshot>0),
  total_quantity integer not null check(total_quantity>=0),
  required_workdays integer not null check(required_workdays>0),
  approved_by_staff_id uuid not null references app_private.staff_accounts(staff_account_id),
  approved_at timestamptz not null default now(),
  locked_at timestamptz,
  started_at timestamptz,
  version integer not null default 1 check(version>0),
  check(planned_completion_at>=scheduled_start_at),
  check(status not in ('Locked','InProduction','Completed') or locked_at is not null),
  check(status not in ('InProduction','Completed') or started_at is not null)
);
create index production_batches_profile_idx on app_private.production_batches(capacity_profile_id,approved_at) where status<>'Completed';

create table app_private.batch_memberships (
  batch_membership_id uuid primary key default gen_random_uuid(),
  batch_id uuid not null references app_private.production_batches(batch_id),
  order_id uuid not null references app_private.orders(order_id),
  assigned_at timestamptz not null default now(),
  released_at timestamptz,
  started_at timestamptz,
  active boolean not null default true,
  lock_start_version integer,
  check(active = (released_at is null)),
  check(started_at is null or active)
);
-- BR-006/007: one active production assignment per order; history rows stay.
create unique index batch_memberships_one_active on app_private.batch_memberships(order_id) where active;

create table app_private.individual_production_plans (
  individual_plan_id uuid primary key default gen_random_uuid(),
  order_id uuid not null references app_private.orders(order_id),
  approved_by_staff_id uuid not null references app_private.staff_accounts(staff_account_id),
  approved_at timestamptz not null default now(),
  started_by_staff_id uuid references app_private.staff_accounts(staff_account_id),
  started_at timestamptz,
  status text not null default 'Approved' check(status in ('Approved','Started','Completed')),
  retained_incentive_vnd bigint not null check(retained_incentive_vnd between 0 and 250000),
  version integer not null default 1 check(version>0),
  check((status='Approved') = (started_at is null)),
  check(started_at is null or started_by_staff_id is not null)
);
create unique index individual_production_plans_one_active on app_private.individual_production_plans(order_id) where status in ('Approved','Started');

do $$ declare t text; begin
 foreach t in array array['production_batches','batch_memberships','individual_production_plans'] loop
  execute format('alter table app_private.%I enable row level security',t);
  execute format('revoke all on app_private.%I from public,anon,authenticated,service_role',t);
  execute format('grant select,insert,update on app_private.%I to weavelink_orders',t);
  -- S46 is a Sales Admin console; Customers never read other members of a run.
  execute format('create policy %I on app_private.%I to weavelink_orders using(current_setting(''app.order_role'',true)=''SalesAdmin'') with check(current_setting(''app.order_role'',true)=''SalesAdmin'')',t||'_sales_admin',t);
 end loop;
end $$;

-- Recommendations need each order's garment type/material even when its product version is no longer current.
create policy order_admin_product_versions on app_private.product_versions for select to weavelink_orders using(current_setting('app.order_role',true)='SalesAdmin');
create policy order_admin_product_materials on app_private.product_materials for select to weavelink_orders using(current_setting('app.order_role',true)='SalesAdmin');
create policy order_admin_design_versions on app_private.design_versions for select to weavelink_orders using(current_setting('app.order_role',true)='SalesAdmin');
create policy order_admin_capacity_profiles on app_private.production_capacity_profiles for select to weavelink_orders using(current_setting('app.order_role',true)='SalesAdmin');

-- BR-007: cancellation (by the owning Customer or a Sales Admin) releases an unstarted membership and
-- invalidates the run's lock for Admin revalidation. Started membership is immutable.
create function app_private.release_production_assignment(p_order_id uuid) returns uuid
language plpgsql security definer set search_path='' as $$
declare actor uuid:=nullif(current_setting('app.order_actor',true),'')::uuid; owner_id uuid; released uuid;
begin
  select customer_id into owner_id from app_private.orders where order_id=p_order_id;
  if owner_id is null or actor is null or (owner_id<>actor and not exists(
    select 1 from app_private.staff_accounts s where s.user_id=actor and s.role='SalesAdmin' and s.status='Active')) then
    raise exception 'ORDER_NOT_AUTHORIZED' using errcode='42501';
  end if;
  update app_private.batch_memberships set active=false,released_at=now() where order_id=p_order_id and active and started_at is null returning batch_id into released;
  if released is not null then
    update app_private.production_batches b set
      total_quantity=coalesce((select sum(q.value::integer) from app_private.batch_memberships m join app_private.orders o on o.order_id=m.order_id, jsonb_each_text(o.size_quantities) q where m.batch_id=b.batch_id and m.active),0),
      status=case when b.status='Locked' then 'ScheduledOpen' else b.status end,
      locked_at=case when b.status='Locked' then null else b.locked_at end,
      version=b.version+1
    where b.batch_id=released and b.status in ('ScheduledOpen','Locked');
  end if;
  return released;
end $$;
revoke all on function app_private.release_production_assignment(uuid) from public,anon,authenticated,service_role;
grant execute on function app_private.release_production_assignment(uuid) to weavelink_orders;
