-- R7-4 (MFG-10 BR-010, §5.4, US-3.3; S46 advance-warning input; S13 Sales Admin notices).
-- Sales Admin saves warning_lead_workdays (1–6) as immutable versions. A pg_cron check sends deduplicated
-- Sales Admin notices: an advance warning on warning_date for a flexible order still without an approved plan,
-- and an independent approval-required notice once waiting has expired. Notices never approve, assign or start.

create table app_private.production_notice_settings (
  setting_version integer primary key check (setting_version > 0),
  warning_lead_workdays integer not null check (warning_lead_workdays between 1 and 6),
  saved_by_user_id uuid not null references app_private.users(user_id),
  saved_at timestamptz not null default now()
);

create table app_private.production_wait_notices (
  notice_id uuid primary key default gen_random_uuid(),
  order_id uuid not null references app_private.orders(order_id),
  notice_kind text not null check (notice_kind in ('NegativeBenefitWarning','WaitingExpired')),
  last_waiting_date date not null,
  setting_version integer references app_private.production_notice_settings(setting_version),
  outbox_event_id uuid references app_private.outbox_events(outbox_event_id),
  created_at timestamptz not null default now(),
  unique (order_id, notice_kind, last_waiting_date),
  check ((notice_kind = 'NegativeBenefitWarning') = (setting_version is not null))
);

alter table app_private.production_notice_settings enable row level security;
alter table app_private.production_wait_notices enable row level security;
-- Settings are insert-only so every saved value stays as an audited version.
grant select, insert on app_private.production_notice_settings to weavelink_orders;
grant select on app_private.production_wait_notices to weavelink_orders;
create policy production_notice_settings_sales_admin on app_private.production_notice_settings to weavelink_orders
  using (current_setting('app.order_role', true) = 'SalesAdmin')
  with check (current_setting('app.order_role', true) = 'SalesAdmin' and saved_by_user_id = nullif(current_setting('app.order_actor', true), '')::uuid);
create policy production_wait_notices_sales_admin on app_private.production_wait_notices for select to weavelink_orders
  using (current_setting('app.order_role', true) = 'SalesAdmin');

-- warning_date: step p_lead Monday–Friday dates backward from the last waiting date.
create function app_private.warning_date(p_last_waiting_date date, p_lead integer) returns date
language sql immutable set search_path = '' as $$
  select d from (select p_last_waiting_date - g as d from generate_series(1, 20) g) x
  where extract(isodow from d) < 6 order by d desc offset greatest(p_lead, 1) - 1 limit 1
$$;
grant execute on function app_private.warning_date(date, integer) to weavelink_orders;

create function app_private.run_flexible_wait_notices(p_now timestamptz default now()) returns integer
language plpgsql security definer set search_path = '' as $$
declare
  v_version integer; v_lead integer; w record; v_kind text; v_notice uuid; v_outbox uuid; v_body text; v_sent integer := 0;
  v_today date := (p_now at time zone 'Asia/Ho_Chi_Minh')::date;
begin
  select setting_version, warning_lead_workdays into v_version, v_lead from app_private.production_notice_settings order by setting_version desc limit 1;
  for w in
    select o.order_id, o.order_number, o.merge_discount_vnd, r.last_waiting_date, r.wait_end_exclusive_at, r.production_due_date
    from app_private.orders o join app_private.production_readiness r on r.order_id = o.order_id
    where o.status = 'Confirmed' and o.merge_opt_in
      and not exists (select 1 from app_private.batch_memberships m where m.order_id = o.order_id and m.active)
      and not exists (select 1 from app_private.individual_production_plans p where p.order_id = o.order_id)
  loop
    -- Without an approved plan the fallback is individual production, whose modeled impact is −retained discount.
    v_kind := case
      when p_now >= w.wait_end_exclusive_at then 'WaitingExpired'
      when v_version is not null and v_today >= app_private.warning_date(w.last_waiting_date, v_lead) then 'NegativeBenefitWarning'
    end;
    continue when v_kind is null;
    v_notice := null;
    insert into app_private.production_wait_notices(order_id, notice_kind, last_waiting_date, setting_version)
      values (w.order_id, v_kind, w.last_waiting_date, case when v_kind = 'NegativeBenefitWarning' then v_version end)
      on conflict do nothing returning notice_id into v_notice;
    continue when v_notice is null;
    v_body := case v_kind
      when 'NegativeBenefitWarning' then format('Đơn %s sắp hết hạn chờ (ngày chờ cuối %s) mà chưa có kế hoạch may chung được duyệt. Nếu sản xuất riêng, chiết khấu %s VND vẫn được giữ (ước tính −%s VND). Hãy xem lại trên Lập kế hoạch sản xuất.',
        w.order_number, to_char(w.last_waiting_date, 'DD/MM/YYYY'), replace(to_char(w.merge_discount_vnd, 'FM999,999,999,990'), ',', '.'), replace(to_char(w.merge_discount_vnd, 'FM999,999,999,990'), ',', '.'))
      else format('Đơn %s đã hết hạn chờ (ngày chờ cuối %s). Cần Sales Admin duyệt kế hoạch sản xuất chung hoặc riêng; đơn vẫn Confirmed và không tự chuyển. Chiết khấu giữ lại %s VND (ước tính −%s VND); hạn tối đa %s không đổi.',
        w.order_number, to_char(w.last_waiting_date, 'DD/MM/YYYY'), replace(to_char(w.merge_discount_vnd, 'FM999,999,999,990'), ',', '.'), replace(to_char(w.merge_discount_vnd, 'FM999,999,999,990'), ',', '.'), to_char(w.production_due_date, 'DD/MM/YYYY'))
    end;
    insert into app_private.outbox_events(source_module, source_entity_type, source_entity_id, event_type, payload_json)
      values ('MFG-10', 'ProductionWaitNotice', v_notice, case v_kind when 'NegativeBenefitWarning' then 'flexible_wait_warning' else 'flexible_wait_expired' end,
        jsonb_build_object('order_id', w.order_id, 'notice_kind', v_kind, 'last_waiting_date', w.last_waiting_date, 'retained_incentive_vnd', w.merge_discount_vnd))
      returning outbox_event_id into v_outbox;
    update app_private.production_wait_notices set outbox_event_id = v_outbox where notice_id = v_notice;
    insert into app_private.notifications(recipient_user_id, source_event_id, type, title, body, target_route)
      select s2.user_id, v_outbox, case v_kind when 'NegativeBenefitWarning' then 'ProductionWaitWarning' else 'ProductionApprovalRequired' end,
        case v_kind when 'NegativeBenefitWarning' then 'Cảnh báo sắp hết hạn chờ' else 'Cần duyệt kế hoạch sản xuất' end,
        v_body, '/admin/production-planning?order=' || w.order_id::text
      from app_private.staff_accounts s2 where s2.role = 'SalesAdmin' and s2.status = 'Active';
    v_sent := v_sent + 1;
  end loop;
  return v_sent;
end $$;
revoke all on function app_private.run_flexible_wait_notices(timestamptz) from public, anon, authenticated, service_role;

select cron.schedule('weavelink-flexible-wait-notices', '*/5 * * * *', $job$select app_private.run_flexible_wait_notices()$job$);
