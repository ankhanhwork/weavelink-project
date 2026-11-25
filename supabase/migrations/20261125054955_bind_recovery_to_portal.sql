-- Supabase verifies the email credential; WeaveLink owns its portal and one-use reset.
create table app_private.password_recovery_requests (
  user_id uuid primary key references app_private.users(user_id) on delete cascade,
  portal text not null check (portal in ('Customer', 'Staff')),
  link_hash text not null check (link_hash ~ '^[0-9a-f]{64}$'),
  expires_at timestamptz not null,
  consumed_at timestamptz
);
alter table app_private.password_recovery_requests enable row level security;
revoke all on app_private.password_recovery_requests from public, anon, authenticated, service_role;
grant select, insert, update on app_private.password_recovery_requests to weavelink_auth;
create policy auth_password_recovery on app_private.password_recovery_requests
  for all to weavelink_auth using (true) with check (true);
