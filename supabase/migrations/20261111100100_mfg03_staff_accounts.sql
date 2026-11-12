-- MFG-03 / S48 Dony staff accounts: 48-hour single-use invitations, idempotent System Admin commands,
-- last-admin and open-work guards, Staff-session revocation and a redacted append-only audit trail.
-- Sources: spec-MFG-03 §3/§5 BR-001..007; data/04-data-model.md staff_invitations, audit_events.
create table app_private.staff_invitations (
  invitation_id uuid primary key,
  staff_account_id uuid not null references app_private.staff_accounts(staff_account_id),
  email_snapshot text not null check (email_snapshot <> '' and email_snapshot = lower(btrim(email_snapshot))),
  role_snapshot text not null check (role_snapshot in ('Sales','SalesAdmin','SystemAdmin')),
  token_hash text not null unique check (token_hash ~ '^[0-9a-f]{64}$'),
  created_at timestamptz not null default now(),
  expires_at timestamptz not null,
  accepted_at timestamptz,
  delivery_status text not null default 'Pending' check (delivery_status in ('Pending','Delivered','Failed')),
  version bigint not null default 1 check (version > 0),
  check (expires_at >= created_at)
);
create index staff_invitations_staff_idx on app_private.staff_invitations(staff_account_id, created_at desc);

create table app_private.audit_events (
  audit_event_id uuid primary key default gen_random_uuid(),
  actor_id uuid references app_private.users(user_id),
  buyer_organization_context text,
  target_type text not null,
  target_id uuid not null,
  action text not null,
  outcome text not null check (outcome in ('Succeeded','Rejected','Failed')),
  severity text not null default 'INFO' check (severity in ('INFO','WARN','ERROR')),
  request_id text not null check (char_length(request_id) between 1 and 100),
  occurred_at timestamptz not null default now(),
  redacted_details_json jsonb check (redacted_details_json is null or (jsonb_typeof(redacted_details_json) = 'object' and octet_length(redacted_details_json::text) <= 2048))
);
create index audit_events_target_idx on app_private.audit_events(target_type, target_id, occurred_at desc);

create table app_private.staff_admin_commands (
  actor_id uuid not null references app_private.users(user_id),
  command_key uuid not null,
  payload_hash text not null check (payload_hash ~ '^[0-9a-f]{64}$'),
  result jsonb not null,
  created_at timestamptz not null default now(),
  primary key (actor_id, command_key)
);

alter table app_private.staff_invitations enable row level security;
alter table app_private.audit_events enable row level security;
alter table app_private.staff_admin_commands enable row level security;
revoke all on app_private.staff_invitations, app_private.audit_events, app_private.staff_admin_commands from public, anon, authenticated, service_role;

-- Only an active System Admin may run S48 commands; every identifier comes from the server session.
create function app_private.staff_admin_actor(p_actor uuid) returns uuid
language plpgsql stable security definer set search_path = '' as $$
declare sid uuid;
begin
  select s.staff_account_id into sid from app_private.staff_accounts s join app_private.users u on u.user_id = s.user_id
   where s.user_id = p_actor and s.role = 'SystemAdmin' and s.status = 'Active' and u.active and u.closed_at is null;
  if sid is null then raise exception 'FORBIDDEN' using errcode = 'WL403'; end if;
  return sid;
end $$;

-- US-3.2: customer assignments, design requests, orders, refunds and open production runs block removal.
create function app_private.staff_open_work(p_staff uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  with s as (select staff_account_id, user_id from app_private.staff_accounts where staff_account_id = p_staff),
  customers as (
    select a.customer_id from app_private.customer_assignments a, s where a.sales_user_id = s.user_id and a.active
    union select c.customer_id from app_private.sales_consultations c, s
     where c.owner_staff_id = s.staff_account_id and c.pipeline_stage not in ('CLOSED_WON','CLOSED_LOST')),
  open_orders as (
    select o.order_id from app_private.orders o join app_private.customer_assignments a on a.customer_id = o.customer_id and a.active, s
     where a.sales_user_id = s.user_id and o.status not in ('Completed','Cancelled'))
  select jsonb_build_object(
    'active_customer_assignments', (select count(*) from customers),
    'active_design_requests', (select count(*) from app_private.design_requests d, s
       where d.assignee_staff_id = s.staff_account_id and d.state not in ('Delivered','Cancelled','Rejected')),
    'active_orders', (select count(*) from open_orders),
    'payment_exceptions', (select count(*) from app_private.order_refunds r join app_private.orders o using (order_id)
       join app_private.customer_assignments a on a.customer_id = o.customer_id and a.active, s
       where a.sales_user_id = s.user_id and r.status in ('Pending','Failed')),
    'production_exceptions', (select count(*) from app_private.production_batches b, s
       where b.approved_by_staff_id = s.staff_account_id and b.status in ('ScheduledOpen','Locked','InProduction'))
     + (select count(*) from app_private.individual_production_plans p, s
       where (p.approved_by_staff_id = s.staff_account_id or p.started_by_staff_id = s.staff_account_id) and p.status in ('Approved','Started')))
$$;

create function app_private.staff_open_work_total(p_work jsonb) returns bigint
language sql immutable set search_path = '' as $$
  select coalesce(sum(value::bigint), 0)::bigint from jsonb_each_text(p_work)
$$;

create function app_private.staff_is_last_admin(p_staff uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from app_private.staff_accounts where staff_account_id = p_staff and role = 'SystemAdmin' and status = 'Active')
     and not exists (select 1 from app_private.staff_accounts where staff_account_id <> p_staff and role = 'SystemAdmin' and status = 'Active')
$$;

create function app_private.staff_summary(p_staff uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('staff_account_id', s.staff_account_id, 'full_name', u.full_name, 'work_email', u.email,
    'role', s.role, 'status', s.status, 'version', s.version, 'invited_at', s.invited_at, 'activated_at', s.activated_at,
    'deleted_at', s.deleted_at, 'invitation', (select jsonb_build_object('invitation_id', i.invitation_id, 'expires_at', i.expires_at,
      'accepted_at', i.accepted_at, 'delivery_status', i.delivery_status, 'expired', i.accepted_at is null and i.expires_at <= now())
      from app_private.staff_invitations i where i.staff_account_id = s.staff_account_id order by i.created_at desc limit 1),
    'open_work_counts', app_private.staff_open_work(s.staff_account_id),
    'last_active_system_admin', app_private.staff_is_last_admin(s.staff_account_id))
  from app_private.staff_accounts s join app_private.users u on u.user_id = s.user_id where s.staff_account_id = p_staff
$$;

create function app_private.staff_audit(p_actor uuid, p_staff uuid, p_action text, p_request text, p_details jsonb) returns uuid
language sql security definer set search_path = '' as $$
  insert into app_private.audit_events(actor_id, target_type, target_id, action, outcome, severity, request_id, redacted_details_json)
  values (p_actor, 'StaffAccount', p_staff, p_action, 'Succeeded', 'INFO', p_request, p_details) returning audit_event_id
$$;

-- Staff-portal sessions only: a Customer identity's storefront sessions are not affected by an internal role change.
create function app_private.staff_revoke_sessions(p_user uuid) returns integer
language sql security definer set search_path = '' as $$
  with revoked as (update app_private.sessions set revoked_at = clock_timestamp()
    where user_id = p_user and revoked_at is null and token_hash like 'Staff:%' returning 1)
  select count(*)::integer from revoked
$$;

create function app_private.staff_command_replay(p_actor uuid, p_key uuid, p_hash text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare saved app_private.staff_admin_commands;
begin
  perform pg_advisory_xact_lock(hashtextextended(p_actor::text || p_key::text, 0));
  select * into saved from app_private.staff_admin_commands where actor_id = p_actor and command_key = p_key;
  if not found then return null; end if;
  if saved.payload_hash <> p_hash then raise exception 'IDEMPOTENCY_KEY_REUSED' using errcode = 'WL409'; end if;
  return saved.result;
end $$;

create function app_private.staff_admin_list(p_actor uuid, p_role text, p_status text, p_query text, p_page integer, p_page_size integer) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare result jsonb;
begin
  perform app_private.staff_admin_actor(p_actor);
  with matched as (
    select s.staff_account_id, u.full_name from app_private.staff_accounts s join app_private.users u on u.user_id = s.user_id
     where (p_role is null or s.role = p_role) and (p_status is null or s.status = p_status)
       and (p_query is null or u.full_name ilike '%' || p_query || '%' or u.email ilike '%' || p_query || '%'))
  select jsonb_build_object('total', (select count(*) from matched), 'page', p_page, 'page_size', p_page_size,
    'staff_accounts', coalesce((select jsonb_agg(app_private.staff_summary(m.staff_account_id) order by m.full_name, m.staff_account_id)
      from (select * from matched order by full_name, staff_account_id limit p_page_size offset (p_page - 1) * p_page_size) m), '[]'::jsonb))
  into result;
  return result;
end $$;

create function app_private.staff_admin_detail(p_actor uuid, p_staff uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare result jsonb;
begin
  perform app_private.staff_admin_actor(p_actor);
  result := app_private.staff_summary(p_staff);
  if result is null then raise exception 'NOT_FOUND' using errcode = 'WL404'; end if;
  return result;
end $$;

create function app_private.staff_queue_invitation(p_staff uuid, p_email text, p_role text, p_invitation uuid, p_token_hash text) returns void
language sql security definer set search_path = '' as $$
  update app_private.staff_invitations set expires_at = greatest(created_at, least(expires_at, clock_timestamp())), version = version + 1
   where staff_account_id = p_staff and accepted_at is null and expires_at > clock_timestamp();
  insert into app_private.staff_invitations(invitation_id, staff_account_id, email_snapshot, role_snapshot, token_hash, expires_at)
   values (p_invitation, p_staff, p_email, p_role, p_token_hash, clock_timestamp() + interval '48 hours');
  insert into app_private.outbox_events(source_module, source_entity_type, source_entity_id, event_type, payload_json)
   values ('MFG-03', 'StaffInvitation', p_invitation, 'StaffInvitationQueued', jsonb_build_object('invitation_id', p_invitation));
$$;

-- FR-003/FR-004: one inactive employee, one hashed 48-hour invitation and one outbox event, atomically and idempotently.
create function app_private.staff_admin_invite(p_actor uuid, p_key uuid, p_hash text, p_full_name text, p_email text, p_role text,
  p_invitation uuid, p_token_hash text, p_request text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare saved jsonb; uid uuid; sid uuid; result jsonb;
begin
  perform app_private.staff_admin_actor(p_actor);
  saved := app_private.staff_command_replay(p_actor, p_key, p_hash);
  if saved is not null then return saved; end if;
  if p_role not in ('Sales','SalesAdmin','SystemAdmin') or p_email is null or p_email <> lower(btrim(p_email)) or p_email !~ '^[^\s@]+@[^\s@]+\.[^\s@]+$'
     or char_length(p_email) > 254 or p_full_name is null or p_full_name <> btrim(p_full_name) or char_length(p_full_name) not between 1 and 100 then
    raise exception 'INVALID_INPUT' using errcode = 'WL422';
  end if;
  select user_id into uid from app_private.users where email = p_email for update;
  if uid is not null and exists (select 1 from app_private.staff_accounts where user_id = uid) then
    raise exception 'DUPLICATE_STAFF' using errcode = 'WL409';
  end if;
  -- An existing Customer identity keeps its name and password and must authenticate to accept (edge case 2).
  if uid is null then
    insert into app_private.users(email, full_name, password_hash, customer_capability)
      values (p_email, p_full_name, 'invited:no-password', false) returning user_id into uid;
  end if;
  insert into app_private.staff_accounts(user_id, role, status, invited_at, version)
    values (uid, p_role, 'Invited', clock_timestamp(), 1) returning staff_account_id into sid;
  perform app_private.staff_queue_invitation(sid, p_email, p_role, p_invitation, p_token_hash);
  perform app_private.staff_audit(p_actor, sid, 'Invite', p_request, jsonb_build_object('role', p_role));
  result := jsonb_build_object('staff_account_id', sid, 'invitation_id', p_invitation, 'status', 'Invited');
  insert into app_private.staff_admin_commands(actor_id, command_key, payload_hash, result) values (p_actor, p_key, p_hash, result);
  return result;
end $$;

-- FR-006: allowlisted fields with expected version, last-admin and open-work guards, session revocation and audit.
create function app_private.staff_admin_update(p_actor uuid, p_staff uuid, p_expected bigint, p_changes jsonb, p_request text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare cur app_private.staff_accounts; usr app_private.users; new_role text; new_status text; new_name text; new_email text; changed text[] := '{}';
begin
  perform app_private.staff_admin_actor(p_actor);
  select * into cur from app_private.staff_accounts where staff_account_id = p_staff for update;
  if not found then raise exception 'NOT_FOUND' using errcode = 'WL404'; end if;
  if cur.version <> p_expected then raise exception 'VERSION_CONFLICT' using errcode = 'WL409'; end if;
  if cur.status = 'Deleted' then raise exception 'INVALID_TRANSITION' using errcode = 'WL409'; end if;
  if exists (select 1 from jsonb_object_keys(p_changes) k where k not in ('full_name','work_email','role','status')) then
    raise exception 'INVALID_INPUT' using errcode = 'WL422';
  end if;
  select * into usr from app_private.users where user_id = cur.user_id for update;
  new_role := coalesce(p_changes->>'role', cur.role);
  new_status := coalesce(p_changes->>'status', cur.status);
  new_name := coalesce(p_changes->>'full_name', usr.full_name);
  new_email := coalesce(p_changes->>'work_email', usr.email);
  if new_role not in ('Sales','SalesAdmin','SystemAdmin') or new_email <> lower(btrim(new_email)) or new_email !~ '^[^\s@]+@[^\s@]+\.[^\s@]+$'
     or char_length(new_email) > 254 or new_name <> btrim(new_name) or char_length(new_name) not between 1 and 100 then
    raise exception 'INVALID_INPUT' using errcode = 'WL422';
  end if;
  -- BR-002: Active <-> Suspended here; Invited becomes Active only by accepting, Deleted only by soft delete.
  if new_status <> cur.status and not ((cur.status = 'Active' and new_status = 'Suspended') or (cur.status = 'Suspended' and new_status = 'Active')) then
    raise exception 'INVALID_TRANSITION' using errcode = 'WL409';
  end if;
  if (new_role <> 'SystemAdmin' or new_status <> 'Active') and app_private.staff_is_last_admin(p_staff) then
    raise exception 'LAST_ADMIN' using errcode = 'WL409';
  end if;
  if new_status = 'Suspended' and cur.status <> 'Suspended' and app_private.staff_open_work_total(app_private.staff_open_work(p_staff)) > 0 then
    raise exception 'OPEN_WORK' using errcode = 'WL409';
  end if;
  if new_email <> usr.email and exists (select 1 from app_private.users where email = new_email) then
    raise exception 'DUPLICATE_EMAIL' using errcode = 'WL409';
  end if;
  if new_name <> usr.full_name then changed := array_append(changed, 'full_name'); end if;
  if new_email <> usr.email then changed := array_append(changed, 'work_email'); end if;
  if new_role <> cur.role then changed := array_append(changed, 'role'); end if;
  if new_status <> cur.status then changed := array_append(changed, 'status'); end if;
  if cardinality(changed) = 0 then return app_private.staff_summary(p_staff); end if;
  update app_private.users set full_name = new_name, email = new_email, version = version + 1, updated_at = clock_timestamp()
   where user_id = cur.user_id and (new_name <> full_name or new_email <> email);
  update app_private.staff_accounts set role = new_role, status = new_status, version = version + 1 where staff_account_id = p_staff;
  -- A pending invitation names the old email or role; the admin resends a fresh one.
  if cur.status = 'Invited' and ('work_email' = any(changed) or 'role' = any(changed)) then
    update app_private.staff_invitations set expires_at = greatest(created_at, least(expires_at, clock_timestamp())), version = version + 1
     where staff_account_id = p_staff and accepted_at is null and expires_at > clock_timestamp();
  end if;
  if 'role' = any(changed) or 'status' = any(changed) or 'work_email' = any(changed) then perform app_private.staff_revoke_sessions(cur.user_id); end if;
  perform app_private.staff_audit(p_actor, p_staff, 'Update', p_request, jsonb_build_object('fields', to_jsonb(changed), 'role', new_role, 'status', new_status));
  return app_private.staff_summary(p_staff);
end $$;

-- BR-003: resend invalidates the earlier token and issues a new 48-hour invitation.
create function app_private.staff_admin_resend(p_actor uuid, p_staff uuid, p_expected bigint, p_invitation uuid, p_token_hash text, p_request text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare cur app_private.staff_accounts; mail text;
begin
  perform app_private.staff_admin_actor(p_actor);
  select * into cur from app_private.staff_accounts where staff_account_id = p_staff for update;
  if not found then raise exception 'NOT_FOUND' using errcode = 'WL404'; end if;
  if cur.version <> p_expected then raise exception 'VERSION_CONFLICT' using errcode = 'WL409'; end if;
  if cur.status <> 'Invited' then raise exception 'INVALID_TRANSITION' using errcode = 'WL409'; end if;
  select email into mail from app_private.users where user_id = cur.user_id;
  perform app_private.staff_queue_invitation(p_staff, mail, cur.role, p_invitation, p_token_hash);
  update app_private.staff_accounts set version = version + 1 where staff_account_id = p_staff;
  perform app_private.staff_audit(p_actor, p_staff, 'ResendInvitation', p_request, null);
  return app_private.staff_summary(p_staff) || jsonb_build_object('invitation_id', p_invitation);
end $$;

-- FR-007/FR-008: identity confirmation, last-admin and open-work guards; soft delete keeps every historical reference.
create function app_private.staff_admin_delete(p_actor uuid, p_staff uuid, p_expected bigint, p_confirmation text, p_key uuid, p_hash text, p_request text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare saved jsonb; cur app_private.staff_accounts; mail text; revoked integer; audit uuid; result jsonb;
begin
  perform app_private.staff_admin_actor(p_actor);
  saved := app_private.staff_command_replay(p_actor, p_key, p_hash);
  if saved is not null then return saved; end if;
  select * into cur from app_private.staff_accounts where staff_account_id = p_staff for update;
  if not found then raise exception 'NOT_FOUND' using errcode = 'WL404'; end if;
  if cur.version <> p_expected then raise exception 'VERSION_CONFLICT' using errcode = 'WL409'; end if;
  if cur.status = 'Deleted' then raise exception 'INVALID_TRANSITION' using errcode = 'WL409'; end if;
  select email into mail from app_private.users where user_id = cur.user_id;
  if p_confirmation is null or lower(btrim(p_confirmation)) <> mail then raise exception 'CONFIRMATION_MISMATCH' using errcode = 'WL422'; end if;
  if app_private.staff_is_last_admin(p_staff) then raise exception 'LAST_ADMIN' using errcode = 'WL409'; end if;
  if app_private.staff_open_work_total(app_private.staff_open_work(p_staff)) > 0 then raise exception 'OPEN_WORK' using errcode = 'WL409'; end if;
  update app_private.staff_accounts set status = 'Deleted', deleted_at = clock_timestamp(), version = version + 1 where staff_account_id = p_staff;
  update app_private.staff_invitations set expires_at = greatest(created_at, least(expires_at, clock_timestamp())), version = version + 1
   where staff_account_id = p_staff and accepted_at is null and expires_at > clock_timestamp();
  revoked := app_private.staff_revoke_sessions(cur.user_id);
  audit := app_private.staff_audit(p_actor, p_staff, 'SoftDelete', p_request, jsonb_build_object('revoked_session_count', revoked));
  result := jsonb_build_object('staff_account_id', p_staff, 'status', 'Deleted', 'revoked_session_count', revoked, 'audit_event_id', audit);
  insert into app_private.staff_admin_commands(actor_id, command_key, payload_hash, result) values (p_actor, p_key, p_hash, result);
  return result;
end $$;

-- S08 invitation acceptance. Lookup reveals only the invited email/role to the token holder.
create function app_private.staff_invitation_lookup(p_token_hash text)
returns table(invitation_id uuid, user_id uuid, email text, full_name text, role text, has_password boolean)
language sql stable security definer set search_path = '' as $$
  select i.invitation_id, u.user_id, u.email, u.full_name, i.role_snapshot, coalesce(u.password_hash ~ '^scrypt\$', false)
  from app_private.staff_invitations i join app_private.staff_accounts s using (staff_account_id) join app_private.users u on u.user_id = s.user_id
  where i.token_hash = p_token_hash and i.accepted_at is null and i.expires_at > clock_timestamp() and s.status = 'Invited'
    and u.active and u.closed_at is null and u.email = i.email_snapshot and s.role = i.role_snapshot
$$;

-- US-1.2: becomes Active only by consuming the invitation once. New identities set a password; existing ones were verified by the caller.
create function app_private.staff_accept_invitation(p_token_hash text, p_new_password_hash text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare inv record; sid uuid;
begin
  select i.invitation_id, i.staff_account_id, u.user_id, coalesce(u.password_hash ~ '^scrypt\$', false) has_password into inv
  from app_private.staff_invitations i join app_private.staff_accounts s using (staff_account_id) join app_private.users u on u.user_id = s.user_id
  where i.token_hash = p_token_hash and i.accepted_at is null and i.expires_at > clock_timestamp() and s.status = 'Invited'
    and u.active and u.closed_at is null and u.email = i.email_snapshot and s.role = i.role_snapshot
  for update of i, s, u;
  if not found then raise exception 'INVALID_TOKEN' using errcode = 'WL409'; end if;
  if inv.has_password = (p_new_password_hash is not null) or (p_new_password_hash is not null and p_new_password_hash !~ '^scrypt\$32768\$8\$3\$[a-f0-9]{32}\$[a-f0-9]{128}$') then
    raise exception 'INVALID_INPUT' using errcode = 'WL422';
  end if;
  if p_new_password_hash is not null then
    update app_private.users set password_hash = p_new_password_hash, version = version + 1, updated_at = clock_timestamp() where user_id = inv.user_id;
  end if;
  update app_private.staff_invitations set accepted_at = clock_timestamp(), version = version + 1 where invitation_id = inv.invitation_id;
  update app_private.staff_accounts set status = 'Active', activated_at = clock_timestamp(), version = version + 1
   where staff_account_id = inv.staff_account_id returning staff_account_id into sid;
  perform app_private.staff_audit(inv.user_id, sid, 'AcceptInvitation', 'invitation:' || inv.invitation_id::text, null);
  return sid;
end $$;

-- Invitation mail delivery: lease one queued invitation, then record the provider outcome on the invitation.
create function app_private.claim_staff_invitation_mail(p_invitation uuid)
returns table(outbox_event_id uuid, lease_id uuid, invitation_id uuid, token_hash text, recipient text, role text)
language plpgsql security definer set search_path = '' as $$
declare event_id uuid; new_lease uuid := gen_random_uuid();
begin
  select e.outbox_event_id into event_id from app_private.outbox_events e
    join app_private.staff_invitations i on i.invitation_id = e.source_entity_id
    left join app_private.email_delivery_attempts a on a.outbox_event_id = e.outbox_event_id
   where e.event_type = 'StaffInvitationQueued' and e.delivery_state = 'Pending' and e.source_entity_id = p_invitation
     and i.accepted_at is null and i.expires_at > clock_timestamp()
     and (a.outbox_event_id is null or a.lease_until is null or a.lease_until <= clock_timestamp())
   for update of e skip locked;
  if event_id is null then return; end if;
  insert into app_private.email_delivery_attempts as a(outbox_event_id, attempt_count, next_attempt_at, lease_id, lease_until)
    values (event_id, 1, clock_timestamp(), new_lease, clock_timestamp() + interval '2 minutes')
    on conflict on constraint email_delivery_attempts_pkey do update set attempt_count = least(a.attempt_count + 1, 4),
      lease_id = new_lease, lease_until = clock_timestamp() + interval '2 minutes';
  return query select event_id, new_lease, i.invitation_id, i.token_hash, i.email_snapshot, i.role_snapshot
    from app_private.staff_invitations i where i.invitation_id = p_invitation;
end $$;

-- shortcut: one attempt per queue or resend; a failure is shown as Failed for the admin to resend, add scheduled retries with a mail scheduler.
create function app_private.finish_staff_invitation_mail(p_event uuid, p_lease uuid, p_success boolean) returns boolean
language plpgsql security definer set search_path = '' as $$
declare inv uuid;
begin
  update app_private.email_delivery_attempts set lease_id = null, lease_until = null
   where outbox_event_id = p_event and lease_id = p_lease and lease_until > clock_timestamp();
  if not found then return false; end if;
  update app_private.outbox_events set delivery_state = case when p_success then 'Delivered' else 'Failed' end,
    delivered_at = case when p_success then clock_timestamp() end
   where outbox_event_id = p_event and delivery_state = 'Pending' returning source_entity_id into inv;
  update app_private.staff_invitations set delivery_status = case when p_success then 'Delivered' else 'Failed' end, version = version + 1
   where invitation_id = inv;
  return true;
end $$;

revoke all on function app_private.staff_admin_actor(uuid), app_private.staff_open_work(uuid), app_private.staff_open_work_total(jsonb),
  app_private.staff_is_last_admin(uuid), app_private.staff_summary(uuid), app_private.staff_audit(uuid,uuid,text,text,jsonb),
  app_private.staff_revoke_sessions(uuid), app_private.staff_command_replay(uuid,uuid,text),
  app_private.staff_queue_invitation(uuid,text,text,uuid,text),
  app_private.staff_admin_list(uuid,text,text,text,integer,integer), app_private.staff_admin_detail(uuid,uuid),
  app_private.staff_admin_invite(uuid,uuid,text,text,text,text,uuid,text,text), app_private.staff_admin_update(uuid,uuid,bigint,jsonb,text),
  app_private.staff_admin_resend(uuid,uuid,bigint,uuid,text,text), app_private.staff_admin_delete(uuid,uuid,bigint,text,uuid,text,text),
  app_private.staff_invitation_lookup(text), app_private.staff_accept_invitation(text,text),
  app_private.claim_staff_invitation_mail(uuid), app_private.finish_staff_invitation_mail(uuid,uuid,boolean)
  from public, anon, authenticated, service_role;
grant execute on function app_private.staff_admin_list(uuid,text,text,text,integer,integer), app_private.staff_admin_detail(uuid,uuid),
  app_private.staff_admin_invite(uuid,uuid,text,text,text,text,uuid,text,text), app_private.staff_admin_update(uuid,uuid,bigint,jsonb,text),
  app_private.staff_admin_resend(uuid,uuid,bigint,uuid,text,text), app_private.staff_admin_delete(uuid,uuid,bigint,text,uuid,text,text),
  app_private.staff_invitation_lookup(text), app_private.staff_accept_invitation(text,text) to weavelink_auth;
grant execute on function app_private.claim_staff_invitation_mail(uuid), app_private.finish_staff_invitation_mail(uuid,uuid,boolean) to weavelink_mailer;
