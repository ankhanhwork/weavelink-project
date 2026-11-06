-- Owner decision: 10 registration requests per IP per hour. Roll back all fixtures.
begin;
do $test$
declare i integer;
begin
  assert to_regprocedure('app_private.reserve_registration_request(text)') is not null, 'Registration limit missing';
  assert not has_table_privilege('anon','app_private.registration_limits','SELECT');
  set local role weavelink_auth;
  for i in 1..10 loop assert app_private.reserve_registration_request(repeat('7',64)); end loop;
  assert not app_private.reserve_registration_request(repeat('7',64));
  assert app_private.reserve_registration_request(repeat('8',64));
  reset role;
  update app_private.registration_limits set window_started_at=now()-interval '61 minutes' where ip_hash=repeat('7',64);
  set local role weavelink_auth;
  assert app_private.reserve_registration_request(repeat('7',64));
  reset role;
end;
$test$;
select 'PASS registration IP limit and expiry' as result;
rollback;
