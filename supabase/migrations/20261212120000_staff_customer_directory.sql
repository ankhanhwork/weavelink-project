-- Read-only directory. The historical projection never broadens the order or lead policies.
create function app_private.staff_customer_directory(p_token_hash text)
returns jsonb
language plpgsql volatile security definer
set search_path = ''
as $$
declare
  identity record;
  result jsonb;
begin
  select * into identity from app_private.resolve_session(p_token_hash, 'Staff');
  if identity.user_id is null then
    raise exception 'AUTHENTICATION_REQUIRED' using errcode = '28000';
  end if;
  if identity.capability not in ('Sales', 'SalesAdmin') then
    raise exception 'FORBIDDEN' using errcode = '42501';
  end if;

  if identity.capability = 'SalesAdmin' then
    select coalesce(jsonb_agg(jsonb_build_object('id', u.user_id, 'name', u.full_name, 'email', u.email)
      order by u.full_name, u.user_id), '[]'::jsonb) into result
    from app_private.users u where u.customer_capability;
  else
    with customers as (
      select a.customer_id,
        bool_or(a.active) as current,
        jsonb_agg(jsonb_build_object('from', a.assigned_at, 'to', a.ended_at)
          order by a.assigned_at desc, a.assignment_id) as history
      from app_private.customer_assignments a
      where a.sales_user_id = identity.user_id
      group by a.customer_id
    )
    select coalesce(jsonb_agg(jsonb_build_object(
      'id', u.user_id, 'name', u.full_name, 'history', c.history, 'current', c.current,
      'email', case when c.current then u.email end
    ) order by u.full_name, u.user_id), '[]'::jsonb) into result
    from customers c
    join app_private.users u on u.user_id = c.customer_id
    where u.customer_capability;
  end if;
  return result;
end
$$;

revoke all on function app_private.staff_customer_directory(text) from public, anon, authenticated, service_role;
grant execute on function app_private.staff_customer_directory(text) to weavelink_auth;
