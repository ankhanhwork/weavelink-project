-- R7-4 waiting notices. Rollback-only; borrows a Confirmed flexible order without a plan and needs one active Sales Admin.
begin;
do $$
declare r record; admin uuid; n integer;
begin
  if app_private.warning_date('2026-10-06',1)<>'2026-10-05' or app_private.warning_date('2026-10-06',2)<>'2026-10-02'
     or app_private.warning_date('2026-10-06',6)<>'2026-09-28' or app_private.warning_date('2026-11-16',1)<>'2026-11-13' then
    raise exception 'warning_date must step back Monday–Friday dates';
  end if;
  select o.order_id,pr.last_waiting_date,pr.wait_end_exclusive_at into r
    from app_private.orders o join app_private.production_readiness pr using(order_id)
    where o.merge_opt_in and o.status='Confirmed'
      and not exists(select 1 from app_private.batch_memberships m where m.order_id=o.order_id and m.active)
      and not exists(select 1 from app_private.individual_production_plans ip where ip.order_id=o.order_id) limit 1;
  if not found then raise exception 'Fixture missing: no unplanned Confirmed flexible order'; end if;
  select user_id into admin from app_private.staff_accounts where role='SalesAdmin' and status='Active' limit 1;
  if admin is null then raise exception 'Fixture missing: no active Sales Admin'; end if;

  delete from app_private.production_wait_notices where order_id=r.order_id;
  insert into app_private.production_notice_settings(setting_version,warning_lead_workdays,saved_by_user_id)
    select coalesce(max(setting_version),0)+1,2,admin from app_private.production_notice_settings;

  perform app_private.run_flexible_wait_notices(((app_private.warning_date(r.last_waiting_date,2)-1)::timestamp+interval '9 hours') at time zone 'Asia/Ho_Chi_Minh');
  if exists(select 1 from app_private.production_wait_notices where order_id=r.order_id) then raise exception 'No notice before warning_date'; end if;
  perform app_private.run_flexible_wait_notices((app_private.warning_date(r.last_waiting_date,2)::timestamp+interval '9 hours') at time zone 'Asia/Ho_Chi_Minh');
  perform app_private.run_flexible_wait_notices((app_private.warning_date(r.last_waiting_date,2)::timestamp+interval '10 hours') at time zone 'Asia/Ho_Chi_Minh');
  perform app_private.run_flexible_wait_notices(r.wait_end_exclusive_at - interval '1 second');
  select count(*) into n from app_private.production_wait_notices where order_id=r.order_id;
  if n<>1 then raise exception 'Exactly one advance warning before expiry, got %',n; end if;
  perform app_private.run_flexible_wait_notices(r.wait_end_exclusive_at);
  perform app_private.run_flexible_wait_notices(r.wait_end_exclusive_at + interval '1 day');
  if (select count(*) from app_private.production_wait_notices where order_id=r.order_id and notice_kind='WaitingExpired')<>1 then raise exception 'Exactly one expiry notice'; end if;
  if exists(select 1 from app_private.production_wait_notices w where w.order_id=r.order_id and not exists(select 1 from app_private.notifications n where n.source_event_id=w.outbox_event_id and n.recipient_user_id=admin)) then
    raise exception 'Every notice reaches the Sales Admin';
  end if;
  if (select status from app_private.orders where order_id=r.order_id)<>'Confirmed' or exists(select 1 from app_private.individual_production_plans where order_id=r.order_id) then
    raise exception 'Notices must not approve or start production';
  end if;

  -- Sales Admin only; settings are insert-only versions.
  perform set_config('app.order_actor',admin::text,true);
  perform set_config('app.order_role','SalesAdmin',true);
  set local role weavelink_orders;
  begin
    update app_private.production_notice_settings set warning_lead_workdays=3;
    raise exception 'Settings must be insert-only';
  exception when insufficient_privilege then null; end;
  begin
    insert into app_private.production_notice_settings(setting_version,warning_lead_workdays,saved_by_user_id) values(9999,7,admin);
    raise exception 'Lead above 6 must be rejected';
  exception when check_violation then null; end;
  perform set_config('app.order_role','',true);
  if exists(select 1 from app_private.production_wait_notices) or exists(select 1 from app_private.production_notice_settings) then
    raise exception 'Non-Sales-Admin must not read notices or settings';
  end if;
  reset role;
end $$;
rollback;
