-- MFG-01 FR-005 / US-2: five failed attempts per account/IP in 15 minutes.
-- Operational counters, not a customer/business entity. Keys contain only hashes.
create table app_private.login_limits (
  bucket_key text primary key,
  window_started_at timestamptz not null,
  attempt_count integer not null check (attempt_count between 0 and 5)
);
create index login_limits_expiry_idx on app_private.login_limits(window_started_at);
alter table app_private.login_limits enable row level security;
revoke all on app_private.login_limits from public, anon, authenticated, service_role;
grant select, insert, update on app_private.login_limits to weavelink_auth;
create policy backend_login_limits_read on app_private.login_limits for select to weavelink_auth using (true);
create policy backend_login_limits_insert on app_private.login_limits for insert to weavelink_auth with check (true);
create policy backend_login_limits_update on app_private.login_limits for update to weavelink_auth using (true) with check (true);

create function app_private.reserve_login_attempt(p_account_hash text, p_ip_hash text)
returns boolean language plpgsql security invoker set search_path = '' as $function$
declare
  keys text[] := array['account:' || p_account_hash, 'ip:' || p_ip_hash];
  key text;
  bucket app_private.login_limits%rowtype;
  checked_at timestamptz := clock_timestamp();
  blocked boolean := false;
begin
  if p_account_hash is null or p_account_hash !~ '^[0-9a-f]{64}$'
    or p_ip_hash is null or p_ip_hash !~ '^[0-9a-f]{64}$' then
    raise exception 'Invalid rate-limit key' using errcode = '22023';
  end if;
  -- Consistent lock order prevents concurrent requests exceeding either limit.
  foreach key in array keys loop
    insert into app_private.login_limits values (key, checked_at, 0) on conflict do nothing;
    select * into strict bucket from app_private.login_limits where bucket_key = key for update;
    if bucket.window_started_at <= checked_at - interval '15 minutes' then
      update app_private.login_limits set attempt_count = 0, window_started_at = checked_at where bucket_key = key;
    elsif bucket.attempt_count >= 5 then
      blocked := true;
    end if;
  end loop;
  if blocked then return false; end if;
  update app_private.login_limits set attempt_count = attempt_count + 1 where bucket_key = any(keys);
  return true;
end;
$function$;

create function app_private.release_login_attempt(p_account_hash text, p_ip_hash text)
returns void language sql security invoker set search_path = '' as $function$
  update app_private.login_limits set attempt_count = greatest(attempt_count - 1, 0)
    where bucket_key in ('account:' || p_account_hash, 'ip:' || p_ip_hash);
$function$;
revoke all on function app_private.reserve_login_attempt(text,text), app_private.release_login_attempt(text,text)
  from public, anon, authenticated, service_role;
grant execute on function app_private.reserve_login_attempt(text,text), app_private.release_login_attempt(text,text)
  to weavelink_auth;

-- Password and LOGIN activation are configured separately; no credential in migrations.
create role weavelink_web nologin inherit;
grant weavelink_auth to weavelink_web;
grant weavelink_web to postgres;
