-- Customer signup and recovery use Supabase Auth; WeaveLink keeps only the role/session identity.
alter table app_private.users alter column password_hash drop not null;
alter table app_private.users
  add column auth_user_id uuid unique references auth.users(id) on delete restrict;

grant insert (auth_user_id, verified_at) on app_private.users to weavelink_auth;
grant update (auth_user_id, password_hash, updated_at) on app_private.users to weavelink_auth;

create function app_private.register_customer_auth(p_email text, p_name text, p_auth_user_id uuid)
returns void language plpgsql security invoker set search_path = '' as $function$
begin
  insert into app_private.users(email, full_name, password_hash, customer_capability, verified_at, auth_user_id)
    values (lower(btrim(p_email)), btrim(p_name), null, true, null, p_auth_user_id)
    on conflict (email) do nothing;
end;
$function$;

revoke all on function app_private.register_customer_auth(text, text, uuid) from public, anon, authenticated, service_role;
grant execute on function app_private.register_customer_auth(text, text, uuid) to weavelink_auth;
