-- Link Supabase identities to eligible pending Customer rows without creating duplicates.
create or replace function app_private.register_customer_auth(p_email text, p_name text, p_auth_user_id uuid)
returns void language plpgsql security invoker set search_path = '' as $function$
declare
  affected integer;
begin
  insert into app_private.users as existing
    (email, full_name, password_hash, customer_capability, verified_at, auth_user_id)
  values (lower(btrim(p_email)), btrim(p_name), null, true, null, p_auth_user_id)
  on conflict (email) do update
    set auth_user_id = excluded.auth_user_id
    where existing.customer_capability
      and existing.active
      and existing.verified_at is null
      and existing.closed_at is null
      and existing.anonymized_at is null
      and (existing.auth_user_id is null or existing.auth_user_id = excluded.auth_user_id);

  get diagnostics affected = row_count;
  if affected <> 1 then
    raise exception 'Customer account is not eligible for Auth linkage' using errcode = '23514';
  end if;
end;
$function$;

revoke all on function app_private.register_customer_auth(text, text, uuid) from public, anon, authenticated, service_role;
grant execute on function app_private.register_customer_auth(text, text, uuid) to weavelink_auth;
