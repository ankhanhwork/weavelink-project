-- Sources: data/04-data-model.md (identity); MFG-01 BR-001/002/004/006.
-- Identity data is backend-only, outside the exposed Data API schemas.
create schema app_private;
revoke all on schema app_private from public, anon, authenticated, service_role;
create role weavelink_auth nologin noinherit;
grant usage on schema app_private to weavelink_auth;

create table app_private.users (
  user_id uuid primary key default gen_random_uuid(),
  email text not null unique check (email <> '' and email = lower(btrim(email))),
  full_name text not null check (char_length(full_name) between 1 and 100 and full_name = btrim(full_name)),
  password_hash text not null check (password_hash <> ''),
  customer_capability boolean not null,
  verified_at timestamptz,
  active boolean not null default true,
  closed_at timestamptz,
  anonymized_at timestamptz,
  version bigint not null default 1 check (version > 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table app_private.staff_accounts (
  staff_account_id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references app_private.users(user_id) deferrable initially deferred,
  role text not null check (role in ('Sales', 'SalesAdmin', 'SystemAdmin')),
  status text not null check (status in ('Invited', 'Active', 'Suspended', 'Deleted')),
  invited_at timestamptz,
  activated_at timestamptz,
  deleted_at timestamptz,
  version bigint not null default 1 check (version > 0)
);

create table app_private.sessions (
  session_id uuid primary key default gen_random_uuid(),
  user_id uuid not null references app_private.users(user_id) deferrable initially deferred,
  token_hash text not null unique,
  idle_expires_at timestamptz not null,
  absolute_expires_at timestamptz not null,
  revoked_at timestamptz,
  created_at timestamptz not null,
  check (created_at < idle_expires_at and idle_expires_at <= absolute_expires_at),
  check (absolute_expires_at <= created_at + interval '24 hours')
);
create index sessions_user_id_idx on app_private.sessions(user_id);

alter table app_private.users enable row level security;
alter table app_private.staff_accounts enable row level security;
alter table app_private.sessions enable row level security;
revoke all on all tables in schema app_private from public, anon, authenticated, service_role;
grant select on app_private.users, app_private.staff_accounts to weavelink_auth;
grant select, insert, update on app_private.sessions to weavelink_auth;
-- SELECT FOR UPDATE requires UPDATE privilege; only the immutable key is granted.
grant update(user_id) on app_private.users to weavelink_auth;
create policy backend_users_read on app_private.users for select to weavelink_auth using (true);
create policy backend_users_lock on app_private.users for update to weavelink_auth using (true) with check (true);
create policy backend_staff_read on app_private.staff_accounts for select to weavelink_auth using (true);
create policy backend_sessions_read on app_private.sessions for select to weavelink_auth using (true);
create policy backend_sessions_insert on app_private.sessions for insert to weavelink_auth with check (true);
create policy backend_sessions_update on app_private.sessions for update to weavelink_auth using (true) with check (true);

create function app_private.keep_user_identity()
returns trigger language plpgsql security invoker set search_path = '' as $function$
begin
  if new.user_id is distinct from old.user_id then
    raise exception 'User identity is immutable' using errcode = '23514';
  end if;
  return new;
end;
$function$;
create trigger users_keep_identity before update of user_id on app_private.users
  for each row execute function app_private.keep_user_identity();

create function app_private.issue_session(p_user_id uuid, p_token_hash text, p_portal text)
returns uuid language plpgsql security invoker set search_path = '' as $function$
declare
  identity app_private.users%rowtype;
  existing app_private.sessions%rowtype;
  issued_at timestamptz;
  new_id uuid;
begin
  if p_portal is null or p_portal not in ('Customer', 'Staff')
    or p_token_hash is null or p_token_hash !~ '^[0-9a-f]{64}$' then
    raise exception 'Invalid session input' using errcode = '22023';
  end if;
  select * into identity from app_private.users where user_id = p_user_id for update;
  if not found or not identity.active or identity.closed_at is not null then
    raise exception 'Authentication required' using errcode = '28000';
  end if;
  if p_portal = 'Customer' and (not identity.customer_capability or identity.verified_at is null) then
    raise exception 'Authentication required' using errcode = '28000';
  end if;
  if p_portal = 'Staff' and not exists (
    select 1 from app_private.staff_accounts where user_id = p_user_id and status = 'Active'
  ) then
    raise exception 'Authentication required' using errcode = '28000';
  end if;
  issued_at := clock_timestamp();
  select * into existing from app_private.sessions where token_hash = p_portal || ':' || p_token_hash;
  if found then
    if existing.user_id = p_user_id and existing.revoked_at is null
      and existing.idle_expires_at > issued_at and existing.absolute_expires_at > issued_at then
      return existing.session_id;
    end if;
    raise exception 'Authentication required' using errcode = '28000';
  end if;
  insert into app_private.sessions(user_id, token_hash, idle_expires_at, absolute_expires_at, created_at)
    values (p_user_id, p_portal || ':' || p_token_hash,
      issued_at + interval '30 minutes', issued_at + interval '24 hours', issued_at)
    returning session_id into new_id;
  return new_id;
end;
$function$;

create function app_private.resolve_session(p_token_hash text, p_portal text)
returns table(user_id uuid, capability text)
language sql volatile security invoker set search_path = '' as $function$
  with at_time as materialized (select clock_timestamp() as value),
  renewed as (
    update app_private.sessions s
    set idle_expires_at = least(t.value + interval '30 minutes', s.absolute_expires_at)
    from at_time t, app_private.users u
    where s.token_hash = p_portal || ':' || p_token_hash
      and p_token_hash ~ '^[0-9a-f]{64}$' and p_portal in ('Customer', 'Staff')
      and s.user_id = u.user_id and u.active and u.closed_at is null
      and s.revoked_at is null and s.idle_expires_at > t.value and s.absolute_expires_at > t.value
      and ((p_portal = 'Customer' and u.customer_capability and u.verified_at is not null)
        or (p_portal = 'Staff' and exists (
          select 1 from app_private.staff_accounts a where a.user_id = u.user_id and a.status = 'Active'
        )))
    returning s.user_id
  )
  select renewed.user_id, case when p_portal = 'Customer' then 'Customer' else a.role end
    from renewed left join app_private.staff_accounts a on a.user_id = renewed.user_id and a.status = 'Active';
$function$;

create function app_private.revoke_session(p_token_hash text, p_portal text)
returns void language sql security invoker set search_path = '' as $function$
  update app_private.sessions set revoked_at = clock_timestamp()
    where token_hash = p_portal || ':' || p_token_hash and revoked_at is null;
$function$;

create function app_private.revoke_changed_identity_sessions()
returns trigger language plpgsql security invoker set search_path = '' as $function$
begin
  -- Serialize staff changes with session issuance on the same identity row.
  perform 1 from app_private.users where user_id = new.user_id for update;
  update app_private.sessions set revoked_at = clock_timestamp()
    where user_id = new.user_id and revoked_at is null;
  return new;
end;
$function$;
create trigger users_revoke_access after update of active, closed_at on app_private.users
  for each row when (new.active = false or new.closed_at is not null)
  execute function app_private.revoke_changed_identity_sessions();
create trigger staff_revoke_access after update of role, status on app_private.staff_accounts
  for each row when (old.role is distinct from new.role or old.status is distinct from new.status)
  execute function app_private.revoke_changed_identity_sessions();

revoke all on all functions in schema app_private from public, anon, authenticated, service_role;
grant execute on function app_private.issue_session(uuid, text, text),
  app_private.resolve_session(text, text), app_private.revoke_session(text, text) to weavelink_auth;
alter default privileges in schema app_private revoke execute on functions from public;
