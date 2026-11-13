-- Link private WeaveLink identities to Supabase Auth without duplicating password hashes.
alter table app_private.users alter column password_hash drop not null;
alter table app_private.users
  add column auth_user_id uuid unique references auth.users(id) on delete restrict;

grant update (auth_user_id, password_hash, updated_at) on app_private.users to weavelink_auth;
