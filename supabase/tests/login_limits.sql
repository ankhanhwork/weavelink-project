-- Technical backing store for MFG-01 FR-005 / US-2 failed-attempt limits.
begin;
do $test$
begin
  assert to_regclass('app_private.login_limits') is not null, 'Login limiter migration missing';
  assert not has_schema_privilege('anon', 'app_private', 'USAGE');
end;
$test$;
set local role weavelink_auth;
do $test$
declare i integer;
begin
  for i in 1..5 loop
    assert app_private.reserve_login_attempt(repeat('a',64), repeat('b',64));
  end loop;
  assert not app_private.reserve_login_attempt(repeat('a',64), repeat('b',64)), 'Sixth attempt accepted';
  assert not app_private.reserve_login_attempt(repeat('c',64), repeat('b',64)), 'IP limit bypassed with another account';
  assert not app_private.reserve_login_attempt(repeat('a',64), repeat('d',64)), 'Account limit bypassed with another IP';
  perform app_private.release_login_attempt(repeat('a',64), repeat('b',64));
  assert app_private.reserve_login_attempt(repeat('a',64), repeat('b',64)), 'Successful reservation was not released';
end;
$test$;
reset role;
update app_private.login_limits set window_started_at = clock_timestamp() - interval '16 minutes'
  where bucket_key in ('account:' || repeat('a',64), 'account:' || repeat('c',64),
    'ip:' || repeat('b',64), 'ip:' || repeat('d',64));
set local role weavelink_auth;
do $test$
begin
  assert app_private.reserve_login_attempt(repeat('a',64), repeat('b',64)), 'Expired window did not reset';
  assert (select attempt_count = 1 from app_private.login_limits where bucket_key = 'account:' || repeat('a',64));
end;
$test$;
reset role;
select 'PASS atomic account/IP login limits, success release and expiry' as result;
rollback;
