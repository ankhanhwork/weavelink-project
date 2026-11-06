-- MFG-01 US-1/US-2 and owner-approved resend limit: 3/account/IP/hour.
begin;
do $test$
declare
  token uuid := gen_random_uuid();
  replacement uuid := gen_random_uuid();
  customer uuid;
  events bigint;
begin
  assert to_regprocedure('app_private.register_customer(text,text,text,uuid,text)') is not null, 'Registration functions are missing';
  set local role weavelink_auth;
  perform app_private.register_customer('registration.fixture@example.invalid','Synthetic Customer','synthetic-hash',token,repeat('c',64));
  select user_id into strict customer from app_private.users where email='registration.fixture@example.invalid';
  assert (select customer_capability and verified_at is null from app_private.users where user_id=customer);
  assert not exists(select 1 from app_private.staff_accounts where user_id=customer);
  assert (select expires_at-created_at=interval '24 hours' from app_private.one_time_tokens where token_id=token);
  assert exists(select 1 from app_private.outbox_events where source_entity_id=token);
  select count(*) into events from app_private.outbox_events;
  perform app_private.register_customer('registration.fixture@example.invalid','Changed Name','changed-hash',gen_random_uuid(),repeat('d',64));
  assert (select count(*)=events from app_private.outbox_events), 'Duplicate registration queued mail';
  assert (select full_name='Synthetic Customer' and password_hash='synthetic-hash' from app_private.users where user_id=customer);
  perform app_private.queue_email_verification(customer,replacement,repeat('e',64));
  perform app_private.queue_email_verification(customer,replacement,repeat('e',64));
  assert (select count(*)=events+1 from app_private.outbox_events), 'Idempotent resend duplicated event';
  assert not app_private.confirm_email_verification(repeat('c',64)), 'Replaced token worked';
  assert app_private.confirm_email_verification(repeat('e',64));
  assert not app_private.confirm_email_verification(repeat('e',64)), 'Consumed token replay worked';
  assert (select verified_at is not null and version=2 from app_private.users where user_id=customer);
  perform app_private.queue_email_verification(customer,gen_random_uuid(),repeat('f',64));
  assert (select count(*)=events+1 from app_private.outbox_events), 'Verified identity queued mail';
  assert not app_private.confirm_email_verification(repeat('0',64));
  assert app_private.reserve_verification_request(repeat('8',64),repeat('9',64));
  assert app_private.reserve_verification_request(repeat('8',64),repeat('9',64));
  assert app_private.reserve_verification_request(repeat('8',64),repeat('9',64));
  assert not app_private.reserve_verification_request(repeat('8',64),repeat('9',64));
  assert not app_private.reserve_verification_request(repeat('7',64),repeat('9',64)), 'IP limit bypassed';
  assert not app_private.reserve_verification_request(repeat('8',64),repeat('6',64)), 'Account limit bypassed';
  reset role;
  update app_private.verification_limits set window_started_at=now()-interval '61 minutes'
    where bucket_key in ('account:'||repeat('8',64),'ip:'||repeat('9',64));
  set local role weavelink_auth;
  assert app_private.reserve_verification_request(repeat('8',64),repeat('9',64));
  -- A failed token/event insert must roll back its newly-created account too.
  begin
    perform app_private.register_customer('atomic.fixture@example.invalid','Synthetic Atomic','synthetic-hash',gen_random_uuid(),repeat('e',64));
    raise exception 'Duplicate token hash accepted';
  exception when unique_violation then null; end;
  assert not exists(select 1 from app_private.users where email='atomic.fixture@example.invalid');
  reset role;
  insert into app_private.users(email,full_name,password_hash,customer_capability)
    values('expired.fixture@example.invalid','Synthetic Expired','synthetic-hash',true) returning user_id into customer;
  insert into app_private.one_time_tokens(user_id,purpose,portal,token_hash,created_at,expires_at)
    values(customer,'EmailVerification','Customer',repeat('1',64),now()-interval '25 hours',now()-interval '1 hour');
  set local role weavelink_auth;
  assert not app_private.confirm_email_verification(repeat('1',64)), 'Expired token worked';
  reset role;
end;
$test$;
select 'PASS atomic registration, no duplicate/privilege escalation, 24h token replacement/expiry/replay and account/IP resend limits' as result;
rollback;
