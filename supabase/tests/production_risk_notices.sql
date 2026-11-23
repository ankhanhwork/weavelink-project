-- S46 late-risk notices. Rollback-only; borrows one approved individual plan (or creates one on a Confirmed order
-- with a capacity profile) and needs one active Sales Admin.
begin;
do $$
declare admin uuid; staff uuid; o record; plan uuid; n integer; due date; workdays integer; risky timestamptz;
begin
  if app_private.working_date('2026-11-27',1)<>'2026-11-27' or app_private.working_date('2026-11-27',3)<>'2026-12-01'
     or app_private.working_date('2026-11-28',1)<>'2026-11-30' or app_private.working_date('2026-11-23',5)<>'2026-11-27' then
    raise exception 'working_date must count Monday–Friday dates like workingDate()';
  end if;
  select user_id, staff_account_id into admin, staff from app_private.staff_accounts where role='SalesAdmin' and status='Active' limit 1;
  if admin is null then raise exception 'Fixture missing: no active Sales Admin'; end if;

  select ip.individual_plan_id into plan from app_private.individual_production_plans ip where ip.status='Approved' limit 1;
  if plan is null then
    select x.order_id, x.merge_discount_vnd into o from app_private.orders x
      where x.status='Confirmed' and app_private.order_committed_date(x.order_id) is not null
        and not exists(select 1 from app_private.batch_memberships m where m.order_id=x.order_id and m.active)
        and not exists(select 1 from app_private.individual_production_plans p where p.order_id=x.order_id and p.status in ('Approved','Started')) limit 1;
    if not found then raise exception 'Fixture missing: no approved individual plan or plannable Confirmed order'; end if;
    insert into app_private.individual_production_plans(order_id,approved_by_staff_id,retained_incentive_vnd)
      values (o.order_id, staff, least(o.merge_discount_vnd, 250000)) returning individual_plan_id into plan;
  end if;
  select app_private.order_committed_date(ip.order_id) into due from app_private.individual_production_plans ip where ip.individual_plan_id=plan;
  delete from app_private.production_risk_notices where plan_id=plan;

  -- Comfortably early: no notice. On the committed date itself any multi-day plan finishes late: one notice, never repeated.
  perform app_private.run_production_risk_notices(((due - 30)::timestamp + interval '9 hours') at time zone 'Asia/Ho_Chi_Minh');
  if exists(select 1 from app_private.production_risk_notices where plan_id=plan) then raise exception 'No notice while the plan can still finish on time'; end if;
  risky := ((due + 1)::timestamp + interval '9 hours') at time zone 'Asia/Ho_Chi_Minh';
  perform app_private.run_production_risk_notices(risky);
  perform app_private.run_production_risk_notices(risky + interval '5 minutes');
  perform app_private.run_production_risk_notices(risky + interval '1 day');
  select count(*) into n from app_private.production_risk_notices where plan_id=plan and reason='FinishAfterDue';
  if n<>1 then raise exception 'Exactly one FinishAfterDue notice for the same plan and committed date, got %', n; end if;
  if exists(select 1 from app_private.production_risk_notices r where r.plan_id=plan and not exists(select 1 from app_private.notifications x where x.source_event_id=r.outbox_event_id and x.recipient_user_id=admin)) then
    raise exception 'Every notice reaches the Sales Admin';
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
