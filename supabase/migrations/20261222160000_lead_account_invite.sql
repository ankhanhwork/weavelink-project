-- "+ Add lead" no longer needs an existing account (owner decision 2026-12-21): the email is required, a new email gets a
-- Customer account that stays unactivated until the person follows the emailed link and sets their own password.
alter table app_private.users add column invited_at timestamptz;

create or replace function app_private.sales_add_lead(p_token text,p_body jsonb,p_key uuid) returns jsonb
language plpgsql security definer set search_path='' as $$
declare f jsonb := coalesce(p_body->'fields','{}'::jsonb); ident record; lead app_private.sales_consultations; acct app_private.users;
  replayed boolean; created boolean := false; v_sum text; v_date date;
  v_email text := lower(btrim(coalesce(p_body->>'customer_email',''))); v_name text := btrim(coalesce(p_body->>'customer_name',''));
begin
  select * into ident from app_private.resolve_session(p_token,'Staff');
  if ident.user_id is null then raise exception 'AUTHENTICATION_REQUIRED' using errcode='28000'; end if;
  if ident.capability<>'SalesAdmin' then raise exception 'FORBIDDEN' using errcode='42501'; end if;
  if char_length(v_email)>254 or v_email !~ '^[^\s@]+@[^\s@]+\.[^\s@]+$' then raise exception 'INVALID_EMAIL' using errcode='22023'; end if;
  replayed := exists(select 1 from app_private.sales_commands where actor_id=ident.user_id and command_key=p_key);
  select * into acct from app_private.users where email=v_email;
  if not found then
    if char_length(v_name) not between 1 and 100 then raise exception 'INVALID_LEAD_FIELDS' using errcode='23514'; end if;
    insert into app_private.users(email,full_name,password_hash,customer_capability,invited_at) values(v_email,v_name,null,true,now()) returning * into acct;
    created := true;
  elsif not acct.customer_capability or not acct.active then
    raise exception 'EMAIL_NOT_CUSTOMER' using errcode='23514';
  end if;
  -- Creation keeps every existing rule (one open lead, matching customer type).
  perform app_private.sales_pipeline(p_token,'create',jsonb_build_object('customer_id',acct.user_id,'customer_model',p_body->>'customer_model'),p_key);
  select * into lead from app_private.sales_consultations where customer_id=acct.user_id and pipeline_stage not in ('CLOSED_WON','CLOSED_LOST') for update;
  if replayed then return to_jsonb(lead)||jsonb_build_object('send_invite',false); end if;
  v_sum := btrim(coalesce(f->>'requirement_summary',''));
  v_date := nullif(f->>'requested_deadline','')::date;
  if char_length(v_sum) not between 10 and 200 or char_length(coalesce(f->>'product_interest',''))>200
     or v_date<(now() at time zone 'Asia/Ho_Chi_Minh')::date or nullif(f->>'source','') is null then
    raise exception 'INVALID_LEAD_FIELDS' using errcode='23514';
  end if;
  update app_private.sales_consultations set requirement_summary=v_sum,
    product_interest=nullif(btrim(coalesce(f->>'product_interest','')),''),
    estimated_quantity=nullif(f->>'estimated_quantity','')::integer,
    requested_deadline=v_date, source=f->>'source',
    organization_name=nullif(btrim(coalesce(f->>'organization_name','')),''),
    contact_title=nullif(btrim(coalesce(f->>'contact_title','')),''),
    contact_phone=nullif(btrim(coalesce(f->>'contact_phone','')),'')
  where consultation_id=lead.consultation_id returning * into lead;
  if nullif(f->>'sales_user_id','') is not null then
    perform app_private.sales_pipeline(p_token,'assign',jsonb_build_object('consultation_id',lead.consultation_id,'expected_version',lead.version,'sales_user_id',f->>'sales_user_id'),gen_random_uuid());
    select * into lead from app_private.sales_consultations where consultation_id=lead.consultation_id;
  end if;
  return to_jsonb(lead)||jsonb_build_object('send_invite',created,'customer_user_id',acct.user_id,'email',acct.email);
end $$;

-- Sending the link again, optionally to a corrected address. Only while the account has never been activated.
create function app_private.sales_invite_target(p_token text,p_id uuid,p_email text) returns jsonb
language plpgsql security definer set search_path='' as $$
declare ident record; acct app_private.users; v_email text := lower(btrim(coalesce(p_email,'')));
begin
  select * into ident from app_private.resolve_session(p_token,'Staff');
  if ident.user_id is null then raise exception 'AUTHENTICATION_REQUIRED' using errcode='28000'; end if;
  if ident.capability<>'SalesAdmin' then raise exception 'FORBIDDEN' using errcode='42501'; end if;
  select u.* into acct from app_private.sales_consultations c join app_private.users u on u.user_id=c.customer_id where c.consultation_id=p_id for update of u;
  if not found then raise exception 'NOT_FOUND' using errcode='P0002'; end if;
  if acct.invited_at is null or acct.verified_at is not null or not acct.active then raise exception 'ALREADY_ACTIVATED' using errcode='23514'; end if;
  if v_email='' then v_email := acct.email; end if;
  if v_email<>acct.email then
    if char_length(v_email)>254 or v_email !~ '^[^\s@]+@[^\s@]+\.[^\s@]+$' then raise exception 'INVALID_EMAIL' using errcode='22023'; end if;
    if exists(select 1 from app_private.users where email=v_email) then raise exception 'EMAIL_TAKEN' using errcode='23505'; end if;
    update app_private.users set email=v_email, auth_user_id=null, updated_at=now() where user_id=acct.user_id;
  end if;
  return jsonb_build_object('user_id',acct.user_id,'email',v_email,'changed',v_email<>acct.email);
end $$;
revoke all on function app_private.sales_invite_target(text,uuid,text) from public,anon,authenticated,service_role;
grant execute on function app_private.sales_invite_target(text,uuid,text) to weavelink_auth;

-- A card says when the customer has not activated the account yet.
do $$
declare def text; patched text;
begin
  def := pg_get_functiondef('app_private.sales_case_cards(uuid,text,uuid,boolean)'::regprocedure);
  patched := replace(def, $a$'contact_name',u.full_name,$a$, $b$'contact_name',u.full_name,
   'account_pending',(u.invited_at is not null and u.verified_at is null),$b$);
  if patched = def then raise exception 'contact anchor not found'; end if;
  execute patched;
end $$;

-- The Customer screen lists real customers only; an invited person appears there once the account is activated.
do $$
declare def text; patched text;
begin
  def := pg_get_functiondef('app_private.staff_customer_directory(text)'::regprocedure);
  patched := replace(def, $a$where u.customer_capability;$a$, $b$where u.customer_capability and (u.invited_at is null or u.verified_at is not null);$b$);
  if patched = def then raise exception 'directory anchor not found'; end if;
  execute patched;
end $$;
