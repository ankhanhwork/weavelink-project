-- MFG-01 US-1, BR-005/006. All operations run inside the caller's transaction.
create function app_private.queue_email_verification(p_user_id uuid,p_token_id uuid,p_hash text)
returns void language plpgsql security invoker set search_path='' as $function$
begin
  perform 1 from app_private.users where user_id=p_user_id and active and closed_at is null
    and customer_capability and verified_at is null for update;
  if not found then return; end if;
  if exists(select 1 from app_private.one_time_tokens where token_id=p_token_id) then return; end if;
  update app_private.one_time_tokens set consumed_at=now()
    where user_id=p_user_id and purpose='EmailVerification' and portal='Customer' and consumed_at is null;
  insert into app_private.one_time_tokens(token_id,user_id,purpose,portal,token_hash,expires_at)
    values(p_token_id,p_user_id,'EmailVerification','Customer',p_hash,now()+interval '24 hours');
  insert into app_private.outbox_events(source_module,source_entity_type,source_entity_id,event_type,payload_json)
    values('MFG-01','OneTimeToken',p_token_id,'VerificationQueued',jsonb_build_object('token_id',p_token_id));
end;
$function$;

create function app_private.register_customer(p_email text,p_name text,p_password_hash text,p_token_id uuid,p_hash text)
returns void language plpgsql security invoker set search_path='' as $function$
declare customer uuid;
begin
  insert into app_private.users(email,full_name,password_hash,customer_capability)
    values(p_email,p_name,p_password_hash,true) on conflict(email) do nothing returning user_id into customer;
  if customer is not null then
    perform app_private.queue_email_verification(customer,p_token_id,p_hash);
  end if;
end;
$function$;

create function app_private.confirm_email_verification(p_hash text)
returns boolean language plpgsql security invoker set search_path='' as $function$
declare customer uuid; token uuid;
begin
  select user_id into customer from app_private.one_time_tokens
    where token_hash=p_hash and purpose='EmailVerification' and portal='Customer';
  if customer is null then return false; end if;
  -- Use the same user-before-token lock order as issuance to serialize resend/consume.
  perform 1 from app_private.users where user_id=customer and active and closed_at is null
    and customer_capability and verified_at is null for update;
  if not found then return false; end if;
  select token_id into token from app_private.one_time_tokens
    where token_hash=p_hash and purpose='EmailVerification' and portal='Customer'
      and consumed_at is null and expires_at>clock_timestamp() for update;
  if token is null then return false; end if;
  update app_private.one_time_tokens set consumed_at=now() where token_id=token;
  update app_private.users set verified_at=now(),updated_at=now(),version=version+1 where user_id=customer;
  return true;
end;
$function$;

-- Technical counters: owner approved 3 resend requests/account/IP/hour on 2026-10-28.
create table app_private.verification_limits (
  bucket_key text primary key,
  window_started_at timestamptz not null,
  request_count integer not null check(request_count between 0 and 3)
);
create index verification_limits_expiry_idx on app_private.verification_limits(window_started_at);
alter table app_private.verification_limits enable row level security;
revoke all on app_private.verification_limits from public,anon,authenticated,service_role;
grant select,insert,update on app_private.verification_limits to weavelink_auth;
create policy backend_verification_limits_read on app_private.verification_limits for select to weavelink_auth using(true);
create policy backend_verification_limits_insert on app_private.verification_limits for insert to weavelink_auth with check(true);
create policy backend_verification_limits_update on app_private.verification_limits for update to weavelink_auth using(true) with check(true);

create function app_private.reserve_verification_request(p_account_hash text,p_ip_hash text)
returns boolean language plpgsql security invoker set search_path='' as $function$
declare
  keys text[]:=array['account:'||p_account_hash,'ip:'||p_ip_hash];
  key text;
  bucket app_private.verification_limits%rowtype;
  blocked boolean:=false;
begin
  if p_account_hash is null or p_account_hash !~ '^[0-9a-f]{64}$'
    or p_ip_hash is null or p_ip_hash !~ '^[0-9a-f]{64}$' then
    raise exception 'Invalid rate-limit key' using errcode='22023';
  end if;
  foreach key in array keys loop
    insert into app_private.verification_limits values(key,now(),0) on conflict do nothing;
    select * into strict bucket from app_private.verification_limits where bucket_key=key for update;
    if bucket.window_started_at<=now()-interval '1 hour' then
      update app_private.verification_limits set request_count=0,window_started_at=now() where bucket_key=key;
    elsif bucket.request_count>=3 then blocked:=true;
    end if;
  end loop;
  if blocked then return false; end if;
  update app_private.verification_limits set request_count=request_count+1 where bucket_key=any(keys);
  return true;
end;
$function$;
revoke all on function app_private.register_customer(text,text,text,uuid,text),
  app_private.queue_email_verification(uuid,uuid,text),app_private.confirm_email_verification(text),
  app_private.reserve_verification_request(text,text) from public,anon,authenticated,service_role;
grant execute on function app_private.register_customer(text,text,text,uuid,text),
  app_private.queue_email_verification(uuid,uuid,text),app_private.confirm_email_verification(text),
  app_private.reserve_verification_request(text,text) to weavelink_auth;
