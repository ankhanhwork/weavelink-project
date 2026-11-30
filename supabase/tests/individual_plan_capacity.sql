-- Review item 2: approved individual plans book capacity and are released on cancellation. Rollback-only.
-- Needs one Confirmed flexible order without a plan or run, and one active Sales Admin.
begin;
do $$
declare admin uuid; staff uuid; o uuid; plan uuid; r record;
begin
  select user_id, staff_account_id into admin, staff from app_private.staff_accounts where 'SalesAdmin' = any(roles) and status = 'Active' limit 1;
  if admin is null then raise exception 'Fixture missing: no active Sales Admin'; end if;
  select x.order_id into o from app_private.orders x
   where x.status = 'Confirmed' and x.merge_opt_in
     and not exists (select 1 from app_private.batch_memberships m where m.order_id = x.order_id and m.active)
     and not exists (select 1 from app_private.individual_production_plans p where p.order_id = x.order_id and p.status in ('Approved','Started')) limit 1;
  if o is null then raise exception 'Fixture missing: no plannable Confirmed flexible order'; end if;

  -- A booked plan stores its schedule.
  insert into app_private.individual_production_plans(order_id, approved_by_staff_id, retained_incentive_vnd, scheduled_start_at, planned_completion_at, total_quantity, required_workdays)
    values (o, staff, 0, now(), now() + interval '2 days', 10, 1) returning individual_plan_id into plan;

  -- Released requires released_at, and only unstarted states may lack started_at.
  begin
    update app_private.individual_production_plans set status = 'Released' where individual_plan_id = plan;
    raise exception 'Released without released_at must be rejected';
  exception when check_violation then null; end;

  -- Cancelling releases the unstarted plan.
  perform set_config('app.order_actor', admin::text, true);
  perform app_private.release_production_assignment(o);
  select status, released_at into r from app_private.individual_production_plans where individual_plan_id = plan;
  if r.status <> 'Released' or r.released_at is null then raise exception 'Cancellation must release the booked individual plan'; end if;
end $$;
rollback;
