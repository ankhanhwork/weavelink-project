-- MFG-10 / S46 merge review item 2 (owner decision 2026-11-30: "Reserve once approved").
-- An approved individual production plan books slots on the same capacity ledger as sewing runs, so a run and an
-- individual plan on one profile can no longer both claim the remaining daily capacity. Recommendations still reserve
-- nothing; only Sales Admin approval books capacity. A plan that never started is Released when its order is
-- cancelled, which frees the booked slots.

alter table app_private.individual_production_plans
  add column capacity_profile_id uuid references app_private.production_capacity_profiles(capacity_profile_id),
  add column scheduled_start_at timestamptz,
  add column planned_completion_at timestamptz,
  add column total_quantity integer check (total_quantity is null or total_quantity >= 0),
  add column required_workdays integer check (required_workdays is null or required_workdays > 0),
  add column released_at timestamptz;

-- Allow the Released state: replace the status checks (their generated names are not relied on).
do $$ declare c record; begin
  for c in select conname from pg_constraint
           where conrelid = 'app_private.individual_production_plans'::regclass and contype = 'c' and pg_get_constraintdef(oid) ~ 'status'
  loop execute format('alter table app_private.individual_production_plans drop constraint %I', c.conname); end loop;
end $$;
alter table app_private.individual_production_plans
  add constraint individual_production_plans_status_check check (status in ('Approved','Started','Completed','Released')),
  add constraint individual_production_plans_started_state check ((started_at is null) = (status in ('Approved','Released'))),
  add constraint individual_production_plans_released_state check ((status = 'Released') = (released_at is not null));

create index individual_production_plans_booked_idx on app_private.individual_production_plans(capacity_profile_id, approved_at)
  where status in ('Approved','Started') and scheduled_start_at is not null;

-- Same function as 20261125071132_staff_role_sets plus releasing an unstarted individual plan.
CREATE OR REPLACE FUNCTION app_private.release_production_assignment(p_order_id uuid)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare actor uuid:=nullif(current_setting('app.order_actor',true),'')::uuid; owner_id uuid; released uuid;
begin
  select customer_id into owner_id from app_private.orders where order_id=p_order_id;
  if owner_id is null or actor is null or (owner_id<>actor and not exists(
    select 1 from app_private.staff_accounts s where s.user_id=actor and 'SalesAdmin' = any(s.roles) and s.status='Active')) then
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
  -- An approved individual plan that has not started gives its booked slots back.
  update app_private.individual_production_plans set status='Released',released_at=now(),version=version+1
    where order_id=p_order_id and status='Approved';
  return released;
end $function$;
revoke all on function app_private.release_production_assignment(uuid) from public,anon,authenticated,service_role;
grant execute on function app_private.release_production_assignment(uuid) to weavelink_orders;
