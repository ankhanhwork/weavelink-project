-- Owner decision 2026-12-19: a batch needs at least 3 orders, the customer keeps a share of the tier price gap,
-- and the Dony-side costs behind the Business value figures are edited in Settings (spec MFG-10 §5.4).
alter table app_private.batch_settings
  add column min_orders integer not null default 3 check (min_orders between 1 and 20),
  add column customer_share_pct integer not null default 60 check (customer_share_pct between 0 and 100),
  add column setup_cost_vnd bigint not null default 780000 check (setup_cost_vnd between 0 and 100000000),
  add column cutting_cost_vnd bigint not null default 250000 check (cutting_cost_vnd between 0 and 100000000),
  add column coordination_cost_vnd bigint not null default 90000 check (coordination_cost_vnd between 0 and 100000000),
  add column fabric_saving_pct numeric(4,1) not null default 3 check (fabric_saving_pct between 0 and 50);

drop function app_private.save_batch_rules(integer,integer[],integer,integer,integer,integer,integer,integer,jsonb);
create or replace function app_private.save_batch_rules(p_expected_version integer, p_targets integer[], p_floor integer, p_open_days integer,
  p_extension integer, p_signing integer, p_sample integer, p_sewing integer, p_min_orders integer, p_share integer,
  p_setup bigint, p_cutting bigint, p_coordination bigint, p_fabric numeric, p_holidays jsonb) returns integer
language plpgsql security definer set search_path = '' as $$
declare actor uuid := app_private.require_sales_admin(); v integer;
begin
  update app_private.batch_settings set targets = (select array_agg(distinct t order by t) from unnest(p_targets) t), floor_percent = p_floor, open_days = p_open_days,
    extension_workdays = p_extension, signing_workdays = p_signing, sample_response_workdays = p_sample, max_sewing_days = p_sewing,
    min_orders = p_min_orders, customer_share_pct = p_share, setup_cost_vnd = p_setup, cutting_cost_vnd = p_cutting,
    coordination_cost_vnd = p_coordination, fabric_saving_pct = p_fabric,
    version = version + 1, updated_by_user_id = actor, updated_at = now()
  where singleton and version = p_expected_version returning version into v;
  if v is null then raise exception 'SETTINGS_VERSION_CONFLICT' using errcode = '40001'; end if;
  delete from app_private.production_holidays where true;
  insert into app_private.production_holidays(holiday_on, label)
    select (h->>'date')::date, h->>'label' from jsonb_array_elements(p_holidays) h on conflict do nothing;
  return v;
end $$;
revoke all on function app_private.save_batch_rules(integer,integer[],integer,integer,integer,integer,integer,integer,integer,integer,bigint,bigint,bigint,numeric,jsonb) from public, anon, authenticated, service_role;
grant execute on function app_private.save_batch_rules(integer,integer[],integer,integer,integer,integer,integer,integer,integer,integer,bigint,bigint,bigint,numeric,jsonb) to weavelink_orders;
