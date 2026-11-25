alter table app_private.users
  add column pending_email text,
  add column pending_email_session uuid,
  add column pending_email_version bigint,
  add column pending_email_expires_at timestamptz;

grant update(full_name, pending_email, pending_email_session, pending_email_version, pending_email_expires_at)
  on app_private.users to weavelink_auth;

-- The provider and application email change together or both roll back.
create function app_private.sync_verified_profile_email()
returns trigger language plpgsql security definer set search_path = '' as $function$
declare
  profile app_private.users%rowtype;
begin
  select u.* into profile from app_private.users u
   where u.auth_user_id = old.id
     and exists (select 1 from app_private.staff_accounts where user_id = u.user_id)
   for update of u;
  if not found then
    return new;
  end if;

  if profile.email is distinct from old.email
    or profile.pending_email is distinct from new.email
    or profile.pending_email_version is distinct from profile.version
    or profile.pending_email_expires_at is null
    or profile.pending_email_expires_at <= clock_timestamp()
    or old.email_change is distinct from new.email
    or old.email_change_sent_at is null
    or old.email_change_sent_at <= clock_timestamp() - interval '24 hours'
    or coalesce(new.email_change, '') <> ''
    or new.email_confirmed_at is null
    or not profile.active or profile.closed_at is not null
    or not exists (select 1 from app_private.staff_accounts
                   where user_id = profile.user_id and status = 'Active') then
    raise exception 'Profile email change is invalid or expired' using errcode = '23514';
  end if;

  update app_private.users
     set email = new.email, pending_email = null, pending_email_session = null,
         pending_email_version = null, pending_email_expires_at = null,
         version = version + 1, updated_at = clock_timestamp()
   where user_id = profile.user_id;

  update app_private.sessions set revoked_at = clock_timestamp()
   where user_id = profile.user_id and session_id is distinct from profile.pending_email_session
     and revoked_at is null;
  return new;
end;
$function$;

revoke execute on function app_private.sync_verified_profile_email() from public, anon, authenticated, service_role;
create trigger weavelink_sync_verified_profile_email after update of email on auth.users
  for each row when (old.email is distinct from new.email)
  execute function app_private.sync_verified_profile_email();
