-- MFG-01 FR-002/003, BR-001/002/005/006. Run the entire rollback-only fixture.
begin;
do $test$
declare
  customer uuid := gen_random_uuid();
  token uuid := gen_random_uuid();
begin
  assert to_regclass('app_private.one_time_tokens') is not null, 'Token migration is missing';
  assert to_regclass('app_private.outbox_events') is not null, 'Outbox migration is missing';
  assert not has_table_privilege('anon', 'app_private.one_time_tokens', 'SELECT');
  assert not has_table_privilege('authenticated', 'app_private.outbox_events', 'SELECT');
  assert not has_table_privilege('service_role', 'app_private.outbox_events', 'SELECT');
  assert not has_column_privilege('weavelink_auth', 'app_private.users', 'password_hash', 'UPDATE');
  assert not has_table_privilege('weavelink_auth', 'app_private.staff_accounts', 'INSERT');
  assert not has_table_privilege('weavelink_auth', 'app_private.outbox_events', 'UPDATE');
  assert (select count(*)=2 from pg_class c join pg_namespace n on n.oid=c.relnamespace
    where n.nspname='app_private' and c.relname in ('one_time_tokens','outbox_events') and c.relrowsecurity);
  set local role weavelink_auth;
  insert into app_private.users(user_id,email,full_name,password_hash,customer_capability)
    values(customer,'verification.fixture@example.invalid','Synthetic Customer','synthetic-hash',true);
  insert into app_private.one_time_tokens(token_id,user_id,purpose,portal,token_hash,expires_at)
    values(token,customer,'EmailVerification','Customer',repeat('a',64),now()+interval '24 hours');
  begin
    insert into app_private.one_time_tokens(user_id,purpose,portal,token_hash,expires_at)
      values(customer,'EmailVerification',null,repeat('d',64),now()+interval '24 hours');
    raise exception 'Unbound verification token accepted';
  exception when check_violation then null; end;
  begin
    insert into app_private.one_time_tokens(user_id,purpose,portal,token_hash,expires_at)
      values(customer,'EmailVerification','Customer',repeat('b',64),now()+interval '24 hours');
    raise exception 'Multiple live verification tokens accepted';
  exception when unique_violation then null; end;
  insert into app_private.outbox_events(source_module,source_entity_type,source_entity_id,event_type,payload_json)
    values('MFG-01','OneTimeToken',token,'VerificationQueued',jsonb_build_object('token_id',token));
  begin
    insert into app_private.outbox_events(source_module,source_entity_type,source_entity_id,event_type,payload_json)
      values('MFG-01','OneTimeToken',gen_random_uuid(),'VerificationQueued','{"token":"raw-secret"}');
    raise exception 'Secret in verification outbox accepted';
  exception when check_violation then null; end;
  begin
    insert into app_private.outbox_events(source_module,source_entity_type,source_entity_id,event_type,payload_json)
      values('MFG-01','OneTimeToken',token,'VerificationQueued',jsonb_build_object('token_id',token));
    raise exception 'Duplicate event accepted';
  exception when unique_violation then null; end;
  update app_private.one_time_tokens set consumed_at=now() where token_id=token;
  insert into app_private.one_time_tokens(user_id,purpose,portal,token_hash,expires_at)
    values(customer,'EmailVerification','Customer',repeat('b',64),now()+interval '24 hours');
  assert (select count(*)=1 from app_private.one_time_tokens where user_id=customer and consumed_at is null);
  reset role;
end;
$test$;
select 'PASS private token/outbox storage, restricted registration privileges, replacement and event deduplication' as result;
rollback;
