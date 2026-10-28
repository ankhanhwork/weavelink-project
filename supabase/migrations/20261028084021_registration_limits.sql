-- Owner decision: limit registration to ten requests per IP in one hour.
create table app_private.registration_limits (
  ip_hash text primary key check(ip_hash ~ '^[0-9a-f]{64}$'),
  window_started_at timestamptz not null,
  request_count integer not null check(request_count between 0 and 10)
);
create index registration_limits_expiry_idx on app_private.registration_limits(window_started_at);
alter table app_private.registration_limits enable row level security;
revoke all on app_private.registration_limits from public,anon,authenticated,service_role;
grant select,insert,update on app_private.registration_limits to weavelink_auth;
create policy backend_registration_limits_read on app_private.registration_limits for select to weavelink_auth using(true);
create policy backend_registration_limits_insert on app_private.registration_limits for insert to weavelink_auth with check(true);
create policy backend_registration_limits_update on app_private.registration_limits for update to weavelink_auth using(true) with check(true);
create function app_private.reserve_registration_request(p_ip_hash text)
returns boolean language plpgsql security invoker set search_path='' as $function$
declare bucket app_private.registration_limits%rowtype;
begin
  if p_ip_hash is null or p_ip_hash !~ '^[0-9a-f]{64}$' then raise exception 'Invalid rate key' using errcode='22023'; end if;
  insert into app_private.registration_limits values(p_ip_hash,now(),0) on conflict do nothing;
  select * into strict bucket from app_private.registration_limits where ip_hash=p_ip_hash for update;
  if bucket.window_started_at<=now()-interval '1 hour' then
    update app_private.registration_limits set window_started_at=now(),request_count=1 where ip_hash=p_ip_hash;
    return true;
  end if;
  if bucket.request_count>=10 then return false; end if;
  update app_private.registration_limits set request_count=request_count+1 where ip_hash=p_ip_hash;
  return true;
end;
$function$;
revoke all on function app_private.reserve_registration_request(text) from public,anon,authenticated,service_role;
grant execute on function app_private.reserve_registration_request(text) to weavelink_auth;
