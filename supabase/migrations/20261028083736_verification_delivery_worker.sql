-- MFG-01: durable verification delivery with leases and bounded retries.
create role weavelink_mailer nologin noinherit;
grant usage on schema app_private to weavelink_mailer;
grant weavelink_mailer to weavelink_web;
grant weavelink_mailer to postgres;
grant select(user_id,email,active,closed_at,verified_at,customer_capability) on app_private.users to weavelink_mailer;
grant select(token_id,user_id,purpose,portal,token_hash,expires_at,consumed_at) on app_private.one_time_tokens to weavelink_mailer;
grant select on app_private.outbox_events to weavelink_mailer;
grant update(delivery_state,delivered_at) on app_private.outbox_events to weavelink_mailer;
create policy mailer_users_read on app_private.users for select to weavelink_mailer using(true);
create policy mailer_tokens_read on app_private.one_time_tokens for select to weavelink_mailer using(true);
create policy mailer_outbox_read on app_private.outbox_events for select to weavelink_mailer using(event_type='VerificationQueued');
create policy mailer_outbox_update on app_private.outbox_events for update to weavelink_mailer
  using(event_type='VerificationQueued') with check(event_type='VerificationQueued');

create table app_private.email_delivery_attempts (
  outbox_event_id uuid primary key references app_private.outbox_events(outbox_event_id),
  attempt_count integer not null check(attempt_count between 1 and 4),
  next_attempt_at timestamptz not null,
  lease_id uuid,
  lease_until timestamptz,
  check((lease_id is null)=(lease_until is null))
);
alter table app_private.email_delivery_attempts enable row level security;
revoke all on app_private.email_delivery_attempts from public,anon,authenticated,service_role;
grant select,insert,update on app_private.email_delivery_attempts to weavelink_mailer;
create policy mailer_attempts_read on app_private.email_delivery_attempts for select to weavelink_mailer using(true);
create policy mailer_attempts_insert on app_private.email_delivery_attempts for insert to weavelink_mailer with check(true);
create policy mailer_attempts_update on app_private.email_delivery_attempts for update to weavelink_mailer using(true) with check(true);

create function app_private.claim_verification_mail()
returns table(outbox_event_id uuid,lease_id uuid,attempt integer,token_id uuid,token_hash text,recipient text)
language plpgsql security invoker set search_path='' as $function$
declare event_id uuid; new_lease uuid:=gen_random_uuid();
begin
  -- Expired, consumed, replaced or ineligible events must never produce a new message.
  update app_private.outbox_events e set delivery_state='Failed'
    where e.event_type='VerificationQueued' and e.delivery_state='Pending'
      and not exists(select 1 from app_private.one_time_tokens t join app_private.users u on u.user_id=t.user_id
        where t.token_id=e.source_entity_id and t.purpose='EmailVerification' and t.portal='Customer'
          and t.consumed_at is null and t.expires_at>clock_timestamp() and u.active and u.closed_at is null
          and u.customer_capability and u.verified_at is null);
  select e.outbox_event_id into event_id from app_private.outbox_events e
    left join app_private.email_delivery_attempts a on a.outbox_event_id=e.outbox_event_id
    where e.event_type='VerificationQueued' and e.delivery_state='Pending'
      and (a.outbox_event_id is null or (a.next_attempt_at<=clock_timestamp()
        and (a.lease_until is null or a.lease_until<=clock_timestamp())))
    order by e.created_at,e.outbox_event_id for update of e skip locked limit 1;
  if event_id is null then return; end if;
  insert into app_private.email_delivery_attempts as a(outbox_event_id,attempt_count,next_attempt_at,lease_id,lease_until)
    values(event_id,1,clock_timestamp(),new_lease,clock_timestamp()+interval '2 minutes')
    on conflict(outbox_event_id) do update set attempt_count=least(a.attempt_count+1,4),
      lease_id=new_lease,lease_until=clock_timestamp()+interval '2 minutes';
  return query select e.outbox_event_id,new_lease,a.attempt_count,t.token_id,t.token_hash,u.email
    from app_private.outbox_events e join app_private.email_delivery_attempts a using(outbox_event_id)
    join app_private.one_time_tokens t on t.token_id=e.source_entity_id
    join app_private.users u on u.user_id=t.user_id where e.outbox_event_id=event_id;
end;
$function$;

create function app_private.finish_verification_mail(p_event uuid,p_lease uuid,p_success boolean)
returns boolean language plpgsql security invoker set search_path='' as $function$
declare attempts integer;
begin
  update app_private.email_delivery_attempts set lease_id=null,lease_until=null,
    next_attempt_at=clock_timestamp()+case attempt_count when 1 then interval '1 minute' when 2 then interval '5 minutes' else interval '30 minutes' end
    where outbox_event_id=p_event and lease_id=p_lease and lease_until>clock_timestamp() returning attempt_count into attempts;
  if attempts is null then return false; end if;
  if p_success then
    update app_private.outbox_events set delivery_state='Delivered',delivered_at=clock_timestamp() where outbox_event_id=p_event and delivery_state='Pending';
  elsif attempts>=4 then
    update app_private.outbox_events set delivery_state='Failed' where outbox_event_id=p_event and delivery_state='Pending';
  end if;
  return true;
end;
$function$;
revoke all on function app_private.claim_verification_mail(),app_private.finish_verification_mail(uuid,uuid,boolean) from public,anon,authenticated,service_role;
grant execute on function app_private.claim_verification_mail(),app_private.finish_verification_mail(uuid,uuid,boolean) to weavelink_mailer;
