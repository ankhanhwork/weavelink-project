-- Resolve PL/pgSQL output-column ambiguity in the claim upsert.
create or replace function app_private.claim_verification_mail()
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
    on conflict on constraint email_delivery_attempts_pkey do update set attempt_count=least(a.attempt_count+1,4),
      lease_id=new_lease,lease_until=clock_timestamp()+interval '2 minutes';
  return query select e.outbox_event_id,new_lease,a.attempt_count,t.token_id,t.token_hash,u.email
    from app_private.outbox_events e join app_private.email_delivery_attempts a using(outbox_event_id)
    join app_private.one_time_tokens t on t.token_id=e.source_entity_id
    join app_private.users u on u.user_id=t.user_id where e.outbox_event_id=event_id;
end;
$function$;
