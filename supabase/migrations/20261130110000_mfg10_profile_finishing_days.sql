-- MFG-10 / S46 merge review item 3 (owner decision 2026-11-30: "Days per profile").
-- Each shared capacity profile (garment type + material, edited in S19) has finishing working days for printing,
-- embroidery and QC after sewing. An order is finished N working days after its sewing finish; every committed-date
-- check (S46 approvals, recommendations, late-risk, S31 eligibility) uses the finished date. 0 keeps today's behaviour.
alter table app_private.production_capacity_profiles
  add column finishing_workdays integer not null default 0 check (finishing_workdays between 0 and 15);

-- Late-risk notices (20261123150000) now count finishing days, use the booked schedule of individual plans
-- (20261130100000), and reach every active Sales Admin, including staff whose role set has more than one role.
create or replace function app_private.run_production_risk_notices(p_now timestamptz default now()) returns integer
language plpgsql security definer set search_path = '' as $$
declare
  v_today date := (p_now at time zone 'Asia/Ho_Chi_Minh')::date;
  p record; v_from date; v_finish date; v_reason text; v_notice uuid; v_outbox uuid; v_body text; v_sent integer := 0;
begin
  for p in
    select 'Batch'::text kind, b.batch_id id, (b.scheduled_start_at at time zone 'Asia/Ho_Chi_Minh')::date start_date, b.required_workdays workdays, c.finishing_workdays finishing,
           (select min(app_private.order_committed_date(m.order_id)) from app_private.batch_memberships m where m.batch_id = b.batch_id and m.active) due,
           (select string_agg(o.order_number, ', ' order by o.order_number) from app_private.batch_memberships m join app_private.orders o using (order_id) where m.batch_id = b.batch_id and m.active) label
    from app_private.production_batches b join app_private.production_capacity_profiles c using (capacity_profile_id)
    where b.status in ('ScheduledOpen','Locked')
    union all
    select 'Individual', ip.individual_plan_id, (ip.scheduled_start_at at time zone 'Asia/Ho_Chi_Minh')::date,
           coalesce(ip.required_workdays, ceil((select coalesce(sum(value::integer), 0) from jsonb_each_text(o.size_quantities)) / c.daily_output_capacity::numeric)::integer),
           c.finishing_workdays, app_private.order_committed_date(o.order_id), o.order_number
    from app_private.individual_production_plans ip
    join app_private.orders o on o.order_id = ip.order_id
    join app_private.design_versions v on v.design_version_id = o.design_version_id
    join app_private.product_versions pv on pv.product_version_id = o.product_version_id
    join app_private.product_materials pm on pm.product_version_id = pv.product_version_id and pm.material_label_snapshot = v.configuration_json->>'material'
    join app_private.production_capacity_profiles c on c.active and c.production_type_key = pv.production_type_key and c.material_profile_id = pm.material_profile_id
    where ip.status = 'Approved'
  loop
    continue when p.due is null or p.workdays is null or p.workdays < 1;
    v_from := greatest(coalesce(p.start_date, v_today), v_today);
    v_finish := app_private.working_date(v_from, p.workdays + coalesce(p.finishing, 0));
    v_reason := case when v_finish > p.due then 'FinishAfterDue' when p.start_date < v_today then 'StartMissed' end;
    continue when v_reason is null;
    v_notice := null;
    insert into app_private.production_risk_notices(plan_kind, plan_id, reason, due_date, earliest_finish)
      values (p.kind, p.id, v_reason, p.due, v_finish) on conflict do nothing returning notice_id into v_notice;
    continue when v_notice is null;
    v_body := format('Kế hoạch sản xuất %s (%s) có nguy cơ trễ hạn: %s. Hoàn thiện sớm nhất %s, hạn cam kết %s. Hãy xem lại trên Lập kế hoạch sản xuất; hệ thống không tự đổi lịch hay bắt đầu sản xuất.',
      case p.kind when 'Batch' then 'chung' else 'riêng' end, p.label,
      case v_reason when 'StartMissed' then 'đã quá ngày bắt đầu dự kiến' else 'có thể xong sau hạn đã cam kết' end,
      to_char(v_finish, 'DD/MM/YYYY'), to_char(p.due, 'DD/MM/YYYY'));
    insert into app_private.outbox_events(source_module, source_entity_type, source_entity_id, event_type, payload_json)
      values ('MFG-10', 'ProductionRiskNotice', v_notice, 'production_plan_at_risk',
        jsonb_build_object('plan_kind', p.kind, 'plan_id', p.id, 'reason', v_reason, 'due_date', p.due, 'earliest_finish', v_finish))
      returning outbox_event_id into v_outbox;
    update app_private.production_risk_notices set outbox_event_id = v_outbox where notice_id = v_notice;
    insert into app_private.notifications(recipient_user_id, source_event_id, type, title, body, target_route)
      select s.user_id, v_outbox, 'ProductionPlanAtRisk', 'Kế hoạch sản xuất có nguy cơ trễ hạn', v_body, '/admin/production-planning'
      from app_private.staff_accounts s where 'SalesAdmin' = any(s.roles) and s.status = 'Active';
    v_sent := v_sent + 1;
  end loop;
  return v_sent;
end $$;
revoke all on function app_private.run_production_risk_notices(timestamptz) from public, anon, authenticated, service_role;
