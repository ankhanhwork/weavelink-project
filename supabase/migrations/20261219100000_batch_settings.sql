-- Production planning settings: batch rules, non-working days and capacity are edited in Staff instead of code.
-- The fixed target list (50/100/300) is replaced by a range check; every target stays below the 299-garment order cap + 1.
alter table app_private.batches drop constraint batches_target_check;
alter table app_private.batches add constraint batches_target_check check (target between 11 and 300);

create table app_private.batch_settings (
  singleton boolean primary key default true check (singleton),
  targets integer[] not null default '{50,100,300}' check (cardinality(targets) between 1 and 6 and 10 < all(targets) and 300 >= all(targets)),
  floor_percent integer not null default 70 check (floor_percent between 1 and 100),
  open_days integer not null default 7 check (open_days between 1 and 30),
  extension_workdays integer not null default 5 check (extension_workdays between 1 and 15),
  signing_workdays integer not null default 1 check (signing_workdays between 1 and 5),
  sample_response_workdays integer not null default 1 check (sample_response_workdays between 1 and 5),
  max_sewing_days integer not null default 5 check (max_sewing_days between 1 and 14),
  version integer not null default 1,
  updated_by_user_id uuid,
  updated_at timestamptz not null default now()
);
insert into app_private.batch_settings default values;

create table app_private.production_holidays (
  holiday_on date primary key,
  label text not null check (length(label) between 1 and 80)
);

alter table app_private.batch_settings enable row level security;
alter table app_private.production_holidays enable row level security;
revoke all on app_private.batch_settings, app_private.production_holidays from public, anon, authenticated, service_role;
grant select on app_private.batch_settings, app_private.production_holidays to weavelink_orders;
create policy order_read on app_private.batch_settings for select to weavelink_orders using (true);
create policy order_read on app_private.production_holidays for select to weavelink_orders using (true);

create or replace function app_private.require_sales_admin() returns uuid
language plpgsql security definer set search_path = '' as $$
declare actor uuid := nullif(current_setting('app.order_actor', true), '')::uuid;
begin
  if actor is null or not exists (select 1 from app_private.staff_accounts s where s.user_id = actor and 'SalesAdmin' = any(s.roles) and s.status = 'Active') then
    raise exception 'ORDER_NOT_AUTHORIZED' using errcode = '42501';
  end if;
  return actor;
end $$;

-- Saves the rules and replaces the holiday list in one step; a stale version is refused.
create or replace function app_private.save_batch_rules(p_expected_version integer, p_targets integer[], p_floor integer, p_open_days integer,
  p_extension integer, p_signing integer, p_sample integer, p_sewing integer, p_holidays jsonb) returns integer
language plpgsql security definer set search_path = '' as $$
declare actor uuid := app_private.require_sales_admin(); v integer;
begin
  update app_private.batch_settings set targets = (select array_agg(distinct t order by t) from unnest(p_targets) t), floor_percent = p_floor, open_days = p_open_days,
    extension_workdays = p_extension, signing_workdays = p_signing, sample_response_workdays = p_sample, max_sewing_days = p_sewing,
    version = version + 1, updated_by_user_id = actor, updated_at = now()
  where singleton and version = p_expected_version returning version into v;
  if v is null then raise exception 'SETTINGS_VERSION_CONFLICT' using errcode = '40001'; end if;
  delete from app_private.production_holidays where true;
  insert into app_private.production_holidays(holiday_on, label)
    select (h->>'date')::date, h->>'label' from jsonb_array_elements(p_holidays) h on conflict do nothing;
  return v;
end $$;

create or replace function app_private.save_capacity_profile(p_profile_id uuid, p_daily integer, p_finishing integer) returns void
language plpgsql security definer set search_path = '' as $$
declare actor uuid := app_private.require_sales_admin(); staff uuid;
begin
  select staff_account_id into staff from app_private.staff_accounts where user_id = actor;
  update app_private.production_capacity_profiles set daily_output_capacity = p_daily, finishing_workdays = p_finishing,
    version = version + 1, updated_by_staff_id = staff, updated_at = now() where capacity_profile_id = p_profile_id;
  if not found then raise exception 'NOT_FOUND' using errcode = 'P0002'; end if;
end $$;
revoke all on function app_private.require_sales_admin(), app_private.save_batch_rules(integer,integer[],integer,integer,integer,integer,integer,integer,jsonb), app_private.save_capacity_profile(uuid,integer,integer) from public, anon, authenticated, service_role;
grant execute on function app_private.save_batch_rules(integer,integer[],integer,integer,integer,integer,integer,integer,jsonb), app_private.save_capacity_profile(uuid,integer,integer) to weavelink_orders;
