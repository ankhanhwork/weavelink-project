-- MFG-01 BR-001/002/004/006 and MFG-03 session revocation.
-- Synthetic fixtures are rolled back; run the whole file as one transaction.
begin;

do $test$
declare
  customer uuid := gen_random_uuid();
  employee uuid := gen_random_uuid();
  session uuid;
  role_name text;
  token text;
  counter integer := 0;
  boundary_time timestamptz;
begin
  assert to_regnamespace('app_private') is not null, 'Identity migration is missing';
  assert not has_schema_privilege('anon', 'app_private', 'USAGE');
  assert not has_schema_privilege('authenticated', 'app_private', 'USAGE');
  assert not has_schema_privilege('service_role', 'app_private', 'USAGE');
  assert not has_function_privilege('anon', 'app_private.issue_session(uuid,text,text)', 'EXECUTE');
  assert not has_function_privilege('authenticated', 'app_private.issue_session(uuid,text,text)', 'EXECUTE');
  assert not has_function_privilege('service_role', 'app_private.issue_session(uuid,text,text)', 'EXECUTE');
  assert (select not rolcanlogin and not rolbypassrls from pg_roles where rolname = 'weavelink_auth');
  assert (select count(*) = 3 from pg_class c join pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'app_private' and c.relkind = 'r' and c.relrowsecurity
      and c.relname in ('users', 'staff_accounts', 'sessions'));
  assert not exists (select 1 from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'app_private' and p.prosecdef);

  insert into app_private.users (user_id, email, full_name, password_hash, customer_capability)
    values (customer, 'session.customer@example.invalid', 'Synthetic Customer', 'synthetic-hash', true),
           (employee, 'session.employee@example.invalid', 'Synthetic Employee', 'synthetic-hash', false);

  begin
    insert into app_private.users (email, full_name, password_hash, customer_capability)
      values ('SESSION.CUSTOMER@example.invalid', 'Synthetic Duplicate', 'synthetic-hash', true);
    raise exception 'Non-normalized email was accepted';
  exception when check_violation then null;
  end;
  begin
    insert into app_private.users (email, full_name, password_hash, customer_capability)
      values ('session.customer@example.invalid', 'Synthetic Duplicate', 'synthetic-hash', true);
    raise exception 'Duplicate email was accepted';
  exception when unique_violation then null;
  end;
  begin
    perform app_private.issue_session(customer, repeat('a', 64), 'Customer');
    raise exception 'Unverified customer was authenticated';
  exception when invalid_authorization_specification then null;
  end;

  update app_private.users set verified_at = clock_timestamp() where user_id = customer;
  session := app_private.issue_session(customer, repeat('a', 64), 'Customer');
  assert session = app_private.issue_session(customer, repeat('a', 64), 'Customer'), 'Retry created another session';
  assert (select idle_expires_at = created_at + interval '30 minutes'
      and absolute_expires_at = created_at + interval '24 hours'
      and token_hash = 'Customer:' || repeat('a', 64)
    from app_private.sessions where session_id = session);
  assert (select count(*) = 1 from app_private.resolve_session(repeat('a', 64), 'Customer'));
  assert (select count(*) = 0 from app_private.resolve_session(repeat('a', 64), 'Staff')), 'Cross-portal token accepted';
  assert (select count(*) = 0 from app_private.resolve_session(repeat('b', 64), 'Customer')), 'Unknown token accepted';
  assert (select count(*) = 0 from app_private.resolve_session(repeat('a', 64), 'Other')), 'Unknown portal accepted';
  assert (select absolute_expires_at = created_at + interval '24 hours'
    from app_private.sessions where session_id = session), 'Activity extended absolute expiry';

  perform app_private.revoke_session(repeat('a', 64), 'Customer');
  perform app_private.revoke_session(repeat('a', 64), 'Customer');
  assert (select count(*) = 0 from app_private.resolve_session(repeat('a', 64), 'Customer'));
  begin
    perform app_private.issue_session(customer, repeat('a', 64), 'Customer');
    raise exception 'Revoked token was reused';
  exception when invalid_authorization_specification then null;
  end;

  session := app_private.issue_session(customer, repeat('b', 64), 'Customer');
  boundary_time := clock_timestamp();
  update app_private.sessions set created_at = boundary_time - interval '1 hour',
    idle_expires_at = boundary_time - interval '1 second',
    absolute_expires_at = boundary_time + interval '1 hour'
    where session_id = session;
  assert (select count(*) = 0 from app_private.resolve_session(repeat('b', 64), 'Customer')), 'Idle expiry bypassed';

  session := app_private.issue_session(customer, repeat('c', 64), 'Customer');
  boundary_time := clock_timestamp();
  update app_private.sessions set created_at = boundary_time - interval '25 hours',
    idle_expires_at = boundary_time - interval '2 hours',
    absolute_expires_at = boundary_time - interval '1 hour' where session_id = session;
  assert (select count(*) = 0 from app_private.resolve_session(repeat('c', 64), 'Customer')), 'Absolute expiry bypassed';

  session := app_private.issue_session(customer, repeat('d', 64), 'Customer');
  update app_private.users set active = false where user_id = customer;
  assert (select revoked_at is not null from app_private.sessions where session_id = session);
  update app_private.users set active = true where user_id = customer;
  assert (select count(*) = 0 from app_private.resolve_session(repeat('d', 64), 'Customer')), 'Reactivation revived old token';

  session := app_private.issue_session(customer, repeat('e', 64), 'Customer');
  boundary_time := clock_timestamp();
  update app_private.sessions set created_at = boundary_time - interval '23 hours 59 minutes',
    idle_expires_at = boundary_time + interval '20 seconds',
    absolute_expires_at = boundary_time + interval '1 minute' where session_id = session;
  perform app_private.resolve_session(repeat('e', 64), 'Customer');
  assert (select idle_expires_at = absolute_expires_at from app_private.sessions where session_id = session),
    'Rolling idle expiry exceeded absolute expiry';
  insert into app_private.staff_accounts (user_id, role, status) values (customer, 'SalesAdmin', 'Active');
  assert (select count(*) = 0 from app_private.resolve_session(repeat('e', 64), 'Staff')),
    'Dual-capability identity reused a Customer token in Staff';
  update app_private.users set closed_at = clock_timestamp() where user_id = customer;
  assert (select revoked_at is not null from app_private.sessions where session_id = session);
  update app_private.users set closed_at = null where user_id = customer;

  begin
    perform app_private.issue_session(employee, repeat('e', 64), 'Staff');
    raise exception 'Employee without active staff record authenticated';
  exception when invalid_authorization_specification then null;
  end;
  insert into app_private.staff_accounts (user_id, role, status) values (employee, 'Sales', 'Active');
  foreach role_name in array array['Sales', 'SalesAdmin', 'SystemAdmin'] loop
    counter := counter + 1;
    token := lpad(counter::text, 64, '0');
    update app_private.staff_accounts set role = role_name where user_id = employee;
    session := app_private.issue_session(employee, token, 'Staff');
    assert (select capability = role_name from app_private.resolve_session(token, 'Staff'));
    assert (select count(*) = 0 from app_private.resolve_session(token, 'Customer'));
    update app_private.staff_accounts set status = 'Suspended' where user_id = employee;
    assert (select revoked_at is not null from app_private.sessions where session_id = session);
    update app_private.staff_accounts set status = 'Active' where user_id = employee;
    assert (select count(*) = 0 from app_private.resolve_session(token, 'Staff'));
  end loop;

  session := app_private.issue_session(employee, repeat('f', 64), 'Staff');
  update app_private.staff_accounts set role = 'Sales' where user_id = employee;
  assert (select revoked_at is not null from app_private.sessions where session_id = session), 'Role change did not revoke session';
  begin
    perform app_private.issue_session(customer, 'raw-token', 'Customer');
    raise exception 'Unhashed token accepted';
  exception when invalid_parameter_value then null;
  end;
  assert not has_table_privilege('weavelink_auth', 'app_private.users', 'UPDATE');
  assert not has_table_privilege('weavelink_auth', 'app_private.staff_accounts', 'UPDATE');
  assert not has_table_privilege('weavelink_auth', 'app_private.sessions', 'DELETE');
end;
$test$;

set local role anon;
do $test$
begin
  begin
    perform 1 from app_private.users;
    raise exception 'Browser role read private identities';
  exception when insufficient_privilege then null;
  end;
end;
$test$;
reset role;

set local role weavelink_auth;
do $test$
declare
  customer uuid;
  session uuid;
begin
  select user_id into strict customer from app_private.users where email = 'session.customer@example.invalid';
  begin
    update app_private.users set user_id = gen_random_uuid() where user_id = customer;
    raise exception 'Backend changed immutable identity';
  exception when check_violation then null;
  end;
  session := app_private.issue_session(customer, repeat('9', 64), 'Customer');
  assert (select count(*) = 1 from app_private.resolve_session(repeat('9', 64), 'Customer'));
  perform app_private.revoke_session(repeat('9', 64), 'Customer');
  assert (select count(*) = 0 from app_private.resolve_session(repeat('9', 64), 'Customer'));
end;
$test$;
reset role;

select 'PASS identity/session constraints, portal isolation, expiry, revocation and least-privilege backend role' as result;
rollback;
