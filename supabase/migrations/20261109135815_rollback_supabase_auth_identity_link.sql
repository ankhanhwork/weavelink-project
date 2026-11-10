-- Restore the legacy password column after rolling back the Auth pilot.
revoke update (auth_user_id, password_hash) on app_private.users from weavelink_auth;
alter table app_private.users alter column password_hash set not null;
alter table app_private.users drop column auth_user_id;
