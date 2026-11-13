-- Supabase Auth delivers staff invitations (link + 6-digit code) and owns every password.
-- WeaveLink keeps the hashed, single-use invitation record, now valid for 24 hours (owner decision 2026-11-12).

create or replace function app_private.staff_queue_invitation(p_staff uuid, p_email text, p_role text, p_invitation uuid, p_token_hash text) returns void
language sql security definer set search_path = '' as $$
  update app_private.staff_invitations set expires_at = greatest(created_at, least(expires_at, clock_timestamp())), version = version + 1
   where staff_account_id = p_staff and accepted_at is null and expires_at > clock_timestamp();
  insert into app_private.staff_invitations(invitation_id, staff_account_id, email_snapshot, role_snapshot, token_hash, expires_at)
   values (p_invitation, p_staff, p_email, p_role, p_token_hash, clock_timestamp() + interval '24 hours');
  insert into app_private.outbox_events(source_module, source_entity_type, source_entity_id, event_type, payload_json)
   values ('MFG-03', 'StaffInvitation', p_invitation, 'StaffInvitationQueued', jsonb_build_object('invitation_id', p_invitation));
$$;

-- has_password now means "already has a Supabase Auth identity" (an existing Dony account).
create or replace function app_private.staff_invitation_lookup(p_token_hash text)
returns table(invitation_id uuid, user_id uuid, email text, full_name text, role text, has_password boolean)
language sql stable security definer set search_path = '' as $$
  select i.invitation_id, u.user_id, u.email, u.full_name, i.role_snapshot, u.auth_user_id is not null
  from app_private.staff_invitations i join app_private.staff_accounts s using (staff_account_id) join app_private.users u on u.user_id = s.user_id
  where i.token_hash = p_token_hash and i.accepted_at is null and i.expires_at > clock_timestamp() and s.status = 'Invited'
    and u.active and u.closed_at is null and u.email = i.email_snapshot and s.role = i.role_snapshot
$$;

-- US-1.2: consume the invitation once and link the Supabase identity the caller proved by email link or code.
drop function app_private.staff_accept_invitation(text, text);
create function app_private.staff_accept_invitation(p_token_hash text, p_auth_user uuid) returns uuid
language plpgsql security definer set search_path = '' as $$
declare inv record; sid uuid;
begin
  select i.invitation_id, i.staff_account_id, u.user_id, u.auth_user_id into inv
  from app_private.staff_invitations i join app_private.staff_accounts s using (staff_account_id) join app_private.users u on u.user_id = s.user_id
  where i.token_hash = p_token_hash and i.accepted_at is null and i.expires_at > clock_timestamp() and s.status = 'Invited'
    and u.active and u.closed_at is null and u.email = i.email_snapshot and s.role = i.role_snapshot
  for update of i, s, u;
  if not found or p_auth_user is null or (inv.auth_user_id is not null and inv.auth_user_id <> p_auth_user) then
    raise exception 'INVALID_TOKEN' using errcode = 'WL409';
  end if;
  update app_private.users set auth_user_id = p_auth_user, password_hash = null, version = version + 1, updated_at = clock_timestamp()
   where user_id = inv.user_id;
  update app_private.staff_invitations set accepted_at = clock_timestamp(), version = version + 1 where invitation_id = inv.invitation_id;
  update app_private.staff_accounts set status = 'Active', activated_at = clock_timestamp(), version = version + 1
   where staff_account_id = inv.staff_account_id returning staff_account_id into sid;
  perform app_private.staff_audit(inv.user_id, sid, 'AcceptInvitation', 'invitation:' || inv.invitation_id::text, null);
  return sid;
end $$;

revoke all on function app_private.staff_accept_invitation(text, uuid) from public, anon, authenticated, service_role;
grant execute on function app_private.staff_accept_invitation(text, uuid) to weavelink_auth;

-- Linked accounts sign in through Supabase only; their legacy scrypt hashes are no longer read.
update app_private.users set password_hash = null where password_hash is not null and auth_user_id is not null;
