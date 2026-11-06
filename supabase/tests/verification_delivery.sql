-- MFG-01 verification outbox: restricted worker, lease and retry behavior. Roll back fixtures.
begin;
do $test$
declare
  token uuid:=gen_random_uuid(); event_id uuid; lease uuid; next_lease uuid; mail record;
begin
  assert to_regprocedure('app_private.claim_verification_mail()') is not null, 'Mail worker migration missing';
  assert not has_column_privilege('weavelink_mailer','app_private.users','password_hash','SELECT');
  assert not has_table_privilege('anon','app_private.email_delivery_attempts','SELECT');
  set local role weavelink_auth;
  perform app_private.register_customer('delivery.fixture@example.invalid','Synthetic Customer','synthetic-hash',token,repeat('c',64));
  select outbox_event_id into strict event_id from app_private.outbox_events where source_entity_id=token;
  reset role;
  set local role weavelink_mailer;
  select * into mail from app_private.claim_verification_mail();
  assert mail.outbox_event_id=event_id and mail.token_id=token and mail.attempt=1;
  lease:=mail.lease_id;
  assert not exists(select 1 from app_private.claim_verification_mail()), 'Lease was claimed twice';
  assert not app_private.finish_verification_mail(event_id,gen_random_uuid(),true), 'Wrong lease completed';
  assert app_private.finish_verification_mail(event_id,lease,false);
  assert not exists(select 1 from app_private.claim_verification_mail()), 'Retry ignored backoff';
  reset role;
  update app_private.email_delivery_attempts set next_attempt_at=now()-interval '1 second' where outbox_event_id=event_id;
  set local role weavelink_mailer;
  select * into mail from app_private.claim_verification_mail();
  next_lease:=mail.lease_id;
  assert mail.attempt=2 and next_lease<>lease;
  assert not app_private.finish_verification_mail(event_id,lease,true), 'Expired lease completed';
  assert app_private.finish_verification_mail(event_id,next_lease,true);
  assert not exists(select 1 from app_private.claim_verification_mail());
  reset role;
  assert (select delivery_state='Delivered' and delivered_at is not null from app_private.outbox_events where outbox_event_id=event_id);
end;
$test$;
select 'PASS restricted mail claim, lease fencing, retry backoff and delivery' as result;
rollback;
