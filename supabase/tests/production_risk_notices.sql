-- S46 late-risk notices. Rollback-only; creates one approved individual plan on an order that has a capacity profile
-- and a committed date, and needs one active Sales Admin. Passed on weavelink-database 2026-11-30.
begin;
do $$
declare admin uuid; staff uuid; o uuid; plan uuid; n integer; due date; risky timestamptz;
begin
  if app_private.working_date('2026-11-27',1)<>'2026-11-27' or app_private.working_date('2026-11-27',3)<>'2026-12-01'
     or app_private.working_date('2026-11-28',1)<>'2026-11-30' or app_private.working_date('2026-11-23',5)<>'2026-11-27' then
    raise exception 'working_date must count Monday–Friday dates like workingDate()';
  end if;
  select user_id, staff_account_id into admin, staff from app_private.staff_accounts where 'SalesAdmin' = any(roles) and status='Active' limit 1;
  if admin is null then raise exception 'Fixture missing: no active Sales Admin'; end if;
  select x.order_id into o from app_private.orders x
    join app_private.design_versions v on v.design_version_id = x.design_version_id
    join app_private.product_versions pv on pv.product_version_id = x.product_version_id
    join app_private.product_materials pm on pm.product_version_id = pv.product_version_id and pm.material_label_snapshot = v.configuration_json->>'material'
    join app_private.production_capacity_profiles c on c.active and c.production_type_key = pv.production_type_key and c.material_profile_id = pm.material_profile_id
   where app_private.order_committed_date(x.order_id) is not null
     and not exists(select 1 from app_private.individual_production_plans p where p.order_id=x.order_id) limit 1;
  if o is null then raise exception 'Fixture missing: no order with a capacity profile and committed date'; end if;
  insert into app_private.individual_production_plans(order_id,approved_by_staff_id,retained_incentive_vnd,required_workdays)
    values (o, staff, 0, 3) returning individual_plan_id into plan;
  due := app_private.order_committed_date(o);

  -- Comfortably early: no notice. After the committed date: one notice, never repeated.
  perform app_private.run_production_risk_notices(((due - 30)::timestamp + interval '9 hours') at time zone 'Asia/Ho_Chi_Minh');
  if exists(select 1 from app_private.production_risk_notices where plan_id=plan) then raise exception 'No notice while the plan can still finish on time'; end if;
  risky := ((due + 1)::timestamp + interval '9 hours') at time zone 'Asia/Ho_Chi_Minh';
  perform app_private.run_production_risk_notices(risky);
  perform app_private.run_production_risk_notices(risky + interval '5 minutes');
  perform app_private.run_production_risk_notices(risky + interval '1 day');
  select count(*) into n from app_private.production_risk_notices where plan_id=plan and reason='FinishAfterDue';
  if n<>1 then raise exception 'Exactly one FinishAfterDue notice, got %', n; end if;
  -- Every active Sales Admin, including staff with several roles, is notified.
  if exists(select 1 from app_private.production_risk_notices r, app_private.staff_accounts s
            where r.plan_id=plan and 'SalesAdmin' = any(s.roles) and s.status='Active'
              and not exists(select 1 from app_private.notifications x where x.source_event_id=r.outbox_event_id and x.recipient_user_id=s.user_id)) then
    raise exception 'Every active Sales Admin must be notified';
  end if;
  if (select status from app_private.individual_production_plans where individual_plan_id=plan)<>'Approved' then
    raise exception 'Notices must not start production';
  end if;

  -- Sales Admin only.
  perform set_config('app.order_actor',admin::text,true);
  set local role weavelink_orders;
  perform set_config('app.order_role','SalesAdmin',true);
  if not exists(select 1 from app_private.production_risk_notices) then raise exception 'Sales Admin reads notices'; end if;
  perform set_config('app.order_role','Sales',true);
  if exists(select 1 from app_private.production_risk_notices) then raise exception 'Sales must not read notices'; end if;
  reset role;
end $$;
rollback;
