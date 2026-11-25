-- Rollback-only: MFG-03 / S48 staff administration rules (BR-001..007) on the development fixtures.
-- Needs the seed System Admin demo.user03, Sales Admin demo.user01, assigned Sales demo.user02 and Customer demo.user07.
begin;
create function pg_temp.fails(p_sql text, p_state text, p_code text) returns void language plpgsql as $$
begin
  execute p_sql;
  raise exception 'expected % % from: %', p_state, p_code, p_sql;
exception when others then
  if sqlstate <> p_state or sqlerrm <> p_code then raise exception 'got % % instead of % % from: %', sqlstate, sqlerrm, p_state, p_code, p_sql; end if;
end $$;
do $$
declare
  admin uuid := (select user_id from app_private.users where email = 'demo.user03@example.invalid');
  sales_admin uuid := (select user_id from app_private.users where email = 'demo.user01@example.invalid');
  sales_staff uuid := (select s.staff_account_id from app_private.staff_accounts s join app_private.users u using (user_id) where u.email = 'demo.user02@example.invalid');
  admin_staff uuid := (select staff_account_id from app_private.staff_accounts where user_id = (select user_id from app_private.users where email = 'demo.user03@example.invalid'));
  k1 uuid := gen_random_uuid(); k2 uuid := gen_random_uuid(); h1 text := repeat('1', 64); h2 text := repeat('2', 64);
  inv1 uuid := gen_random_uuid(); t1 text := encode(sha256('t1'), 'hex');
  inv2 uuid := gen_random_uuid(); t2 text := encode(sha256('t2'), 'hex');
  inv3 uuid := gen_random_uuid(); t3 text := encode(sha256('t3'), 'hex');
  inv4 uuid := gen_random_uuid(); t4 text := encode(sha256('t4'), 'hex');
  invitee_auth uuid := gen_random_uuid();
  customer_auth uuid := (select auth_user_id from app_private.users where email = 'demo.user07@example.invalid');
  r jsonb; sid uuid; cust_sid uuid; v bigint; lease record;
begin
  if admin is null or sales_admin is null or sales_staff is null then raise exception 'role fixtures missing'; end if;
  -- US-4.2: only an active System Admin.
  perform pg_temp.fails(format('select app_private.staff_admin_list(%L,null,null,null,1,20)', sales_admin), 'WL403', 'FORBIDDEN');
  r := app_private.staff_admin_list(admin, null, null, null, 1, 20);
  if (r->>'total')::int < 3 or jsonb_array_length(r->'staff_accounts') < 3 then raise exception 'list too small: %', r; end if;
  r := app_private.staff_admin_list(admin, 'SystemAdmin', 'Active', null, 1, 20);
  if exists (select 1 from jsonb_array_elements(r->'staff_accounts') e where e->>'role' <> 'SystemAdmin') then raise exception 'role filter leaked'; end if;

  -- US-1: atomic invite with idempotency; no company or tenant is created.
  r := app_private.staff_admin_invite(admin, k1, h1, 'Synthetic Invitee', 'invitee.synthetic@example.invalid', 'Sales', inv1, t1, 'test-1');
  sid := (r->>'staff_account_id')::uuid;
  if r->>'status' <> 'Invited' then raise exception 'invite status %', r; end if;
  if (select count(*) from app_private.staff_invitations where staff_account_id = sid and expires_at between now() + interval '24 hours' and now() + interval '24 hours 1 minute') <> 1 then raise exception 'invitation missing or wrong expiry'; end if;
  if (select count(*) from app_private.outbox_events where source_entity_id = inv1 and event_type = 'StaffInvitationQueued') <> 1 then raise exception 'outbox missing'; end if;
  if (select customer_capability from app_private.users u join app_private.staff_accounts s using (user_id) where s.staff_account_id = sid) then raise exception 'invitee got customer capability'; end if;
  if app_private.staff_admin_invite(admin, k1, h1, 'Synthetic Invitee', 'invitee.synthetic@example.invalid', 'Sales', gen_random_uuid(), t2, 'test-1') <> r then raise exception 'replay differs'; end if;
  perform pg_temp.fails(format('select app_private.staff_admin_invite(%L,%L,%L,%L,%L,%L,%L,%L,%L)', admin, k1, h2, 'Other', 'other.synthetic@example.invalid', 'Sales', gen_random_uuid(), t2, 'x'), 'WL409', 'IDEMPOTENCY_KEY_REUSED');
  perform pg_temp.fails(format('select app_private.staff_admin_invite(%L,%L,%L,%L,%L,%L,%L,%L,%L)', admin, k2, h2, 'Again', 'invitee.synthetic@example.invalid', 'Sales', gen_random_uuid(), t2, 'x'), 'WL409', 'DUPLICATE_STAFF');
  perform pg_temp.fails(format('select app_private.staff_admin_invite(%L,%L,%L,%L,%L,%L,%L,%L,%L)', admin, gen_random_uuid(), h2, 'Buyer', 'buyer.synthetic@example.invalid', 'Customer', gen_random_uuid(), t2, 'x'), 'WL422', 'INVALID_INPUT');

  -- BR-003: resend invalidates the earlier token.
  v := (select version from app_private.staff_accounts where staff_account_id = sid);
  perform app_private.staff_admin_resend(admin, sid, v, inv2, t2, 'test-2');
  if exists (select 1 from app_private.staff_invitation_lookup(t1)) then raise exception 'old token still valid'; end if;
  if not (select has_password = false from app_private.staff_invitation_lookup(t2)) then raise exception 'new token lookup'; end if;
  perform pg_temp.fails(format('select app_private.staff_admin_resend(%L,%L,%s,%L,%L,%L)', admin, sid, v, gen_random_uuid(), t3, 'x'), 'WL409', 'VERSION_CONFLICT');

  -- Mail delivery records a visible retryable outcome.
  select * into lease from app_private.claim_staff_invitation_mail(inv2);
  if lease.recipient <> 'invitee.synthetic@example.invalid' or lease.token_hash <> t2 then raise exception 'claim %', lease; end if;
  if exists (select 1 from app_private.claim_staff_invitation_mail(inv2)) then raise exception 'double claim'; end if;
  if not app_private.finish_staff_invitation_mail(lease.outbox_event_id, lease.lease_id, false) then raise exception 'finish rejected'; end if;
  if (select delivery_status from app_private.staff_invitations where invitation_id = inv2) <> 'Failed' then raise exception 'delivery status not Failed'; end if;

  -- US-1.2: accept once using the Auth identity proved by the API caller.
  insert into auth.users(id,email) values(invitee_auth,'invitee.synthetic@example.invalid');
  perform pg_temp.fails(format('select app_private.staff_accept_invitation(%L,null)', t2), 'WL409', 'INVALID_TOKEN');
  perform app_private.staff_accept_invitation(t2, invitee_auth);
  if (select status from app_private.staff_accounts where staff_account_id = sid) <> 'Active' then raise exception 'not activated'; end if;
  perform pg_temp.fails(format('select app_private.staff_accept_invitation(%L,%L)', t2, invitee_auth), 'WL409', 'INVALID_TOKEN');
  perform pg_temp.fails(format('select app_private.staff_admin_resend(%L,%L,%s,%L,%L,%L)', admin, sid, (select version from app_private.staff_accounts where staff_account_id = sid), gen_random_uuid(), t3, 'x'), 'WL409', 'INVALID_TRANSITION');

  -- US-2: allowlisted update, stale version, sessions revoked.
  insert into app_private.sessions(user_id, token_hash, idle_expires_at, absolute_expires_at, created_at)
   select user_id, 'Staff:' || repeat('c', 64), now() + interval '30 minutes', now() + interval '1 day', now() from app_private.staff_accounts where staff_account_id = sid;
  v := (select version from app_private.staff_accounts where staff_account_id = sid);
  perform pg_temp.fails(format('select app_private.staff_admin_update(%L,%L,%s,%L,%L)', admin, sid, v - 1, '{"role":"SalesAdmin"}', 'x'), 'WL409', 'VERSION_CONFLICT');
  perform pg_temp.fails(format('select app_private.staff_admin_update(%L,%L,%s,%L,%L)', admin, sid, v, '{"company":"X"}', 'x'), 'WL422', 'INVALID_INPUT');
  perform pg_temp.fails(format('select app_private.staff_admin_update(%L,%L,%s,%L,%L)', admin, sid, v, '{"status":"Deleted"}', 'x'), 'WL409', 'INVALID_TRANSITION');
  perform pg_temp.fails(format('select app_private.staff_admin_update(%L,%L,%s,%L,%L)', admin, sid, v, '{"work_email":"demo.user01@example.invalid"}', 'x'), 'WL409', 'DUPLICATE_EMAIL');
  r := app_private.staff_admin_update(admin, sid, v, '{"role":"SalesAdmin","full_name":"Synthetic Renamed"}', 'test-3');
  if r->>'role' <> 'SalesAdmin' or r->>'full_name' <> 'Synthetic Renamed' then raise exception 'update %', r; end if;
  if exists (select 1 from app_private.sessions where token_hash = 'Staff:' || repeat('c', 64) and revoked_at is null) then raise exception 'session not revoked'; end if;
  r := app_private.staff_admin_update(admin, sid, (r->>'version')::bigint, '{"status":"Suspended"}', 'test-4');
  r := app_private.staff_admin_update(admin, sid, (r->>'version')::bigint, '{"status":"Active"}', 'test-5');
  if r->>'status' <> 'Active' then raise exception 'reactivate %', r; end if;

  -- BR-005: last active System Admin and open work are protected.
  v := (select version from app_private.staff_accounts where staff_account_id = admin_staff);
  if (select count(*) from app_private.staff_accounts where role = 'SystemAdmin' and status = 'Active') = 1 then
    perform pg_temp.fails(format('select app_private.staff_admin_update(%L,%L,%s,%L,%L)', admin, admin_staff, v, '{"role":"Sales"}', 'x'), 'WL409', 'LAST_ADMIN');
    perform pg_temp.fails(format('select app_private.staff_admin_update(%L,%L,%s,%L,%L)', admin, admin_staff, v, '{"status":"Suspended"}', 'x'), 'WL409', 'LAST_ADMIN');
    perform pg_temp.fails(format('select app_private.staff_admin_delete(%L,%L,%s,%L,%L,%L,%L)', admin, admin_staff, v, 'demo.user03@example.invalid', gen_random_uuid(), h1, 'x'), 'WL409', 'LAST_ADMIN');
  end if;
  if app_private.staff_open_work_total(app_private.staff_open_work(sales_staff)) > 0 then
    v := (select version from app_private.staff_accounts where staff_account_id = sales_staff);
    perform pg_temp.fails(format('select app_private.staff_admin_update(%L,%L,%s,%L,%L)', admin, sales_staff, v, '{"status":"Suspended"}', 'x'), 'WL409', 'OPEN_WORK');
    perform pg_temp.fails(format('select app_private.staff_admin_delete(%L,%L,%s,%L,%L,%L,%L)', admin, sales_staff, v, 'demo.user02@example.invalid', gen_random_uuid(), h1, 'x'), 'WL409', 'OPEN_WORK');
  else raise exception 'demo.user02 has no open work; OPEN_WORK guard not exercised'; end if;

  -- US-3: confirmed soft delete keeps history, revokes access and replays idempotently.
  v := (select version from app_private.staff_accounts where staff_account_id = sid);
  perform pg_temp.fails(format('select app_private.staff_admin_delete(%L,%L,%s,%L,%L,%L,%L)', admin, sid, v, 'wrong@example.invalid', gen_random_uuid(), h1, 'x'), 'WL422', 'CONFIRMATION_MISMATCH');
  r := app_private.staff_admin_delete(admin, sid, v, ' Invitee.Synthetic@example.invalid ', k2, h1, 'test-6');
  if r->>'status' <> 'Deleted' or r->>'audit_event_id' is null then raise exception 'delete %', r; end if;
  if app_private.staff_admin_delete(admin, sid, v, 'invitee.synthetic@example.invalid', k2, h1, 'test-6') <> r then raise exception 'delete replay differs'; end if;
  if not exists (select 1 from app_private.users u join app_private.staff_accounts s using (user_id) where s.staff_account_id = sid and s.deleted_at is not null) then raise exception 'history not retained'; end if;
  perform pg_temp.fails(format('select app_private.staff_admin_update(%L,%L,%s,%L,%L)', admin, sid, v, '{"status":"Active"}', 'x'), 'WL409', 'VERSION_CONFLICT');
  v := (select version from app_private.staff_accounts where staff_account_id = sid);
  perform pg_temp.fails(format('select app_private.staff_admin_update(%L,%L,%s,%L,%L)', admin, sid, v, '{"status":"Active"}', 'x'), 'WL409', 'INVALID_TRANSITION');

  -- Edge case 2: an existing Customer identity keeps its password and must authenticate (caller verifies) to accept.
  r := app_private.staff_admin_invite(admin, gen_random_uuid(), h1, 'Ignored Name', 'demo.user07@example.invalid', 'Sales', inv4, t4, 'test-7');
  cust_sid := (r->>'staff_account_id')::uuid;
  if not (select has_password from app_private.staff_invitation_lookup(t4)) then raise exception 'customer identity must authenticate'; end if;
  perform pg_temp.fails(format('select app_private.staff_accept_invitation(%L,%L)', t4, invitee_auth), 'WL409', 'INVALID_TOKEN');
  perform app_private.staff_accept_invitation(t4, customer_auth);
  if not (select customer_capability from app_private.users where email = 'demo.user07@example.invalid') then raise exception 'customer capability lost'; end if;

  -- Audit trail and least privilege.
  if (select count(*) from app_private.audit_events where target_id in (sid, cust_sid)) < 7 then raise exception 'audit missing'; end if;
  if exists (select 1 from app_private.audit_events where redacted_details_json::text ~* 'token|password') then raise exception 'audit leaked secret'; end if;
  if has_table_privilege('weavelink_auth', 'app_private.staff_invitations', 'select') or has_table_privilege('weavelink_auth', 'app_private.audit_events', 'select') then raise exception 'direct table access granted'; end if;
  if not has_function_privilege('weavelink_auth', 'app_private.staff_admin_invite(uuid,uuid,text,text,text,text,uuid,text,text)', 'execute') then raise exception 'auth cannot invite'; end if;
  if has_function_privilege('weavelink_auth', 'app_private.claim_staff_invitation_mail(uuid)', 'execute') or has_function_privilege('anon', 'app_private.staff_admin_list(uuid,text,text,text,integer,integer)', 'execute') then raise exception 'mail/anon grant leak'; end if;
  raise notice 'staff_accounts.sql passed';
end $$;
select 'PASS staff invitation replacement, acceptance, role/status revocation and guarded deletion' as result;
rollback;
