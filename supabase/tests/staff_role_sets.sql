-- Run after the role-set migration. All fixtures roll back.
begin;
do $$
declare
  actor uuid := (select user_id from app_private.users where email='demo.user03@example.invalid');
  original uuid := (select staff_account_id from app_private.staff_accounts where user_id=actor);
  grants text[];
  sid uuid;
  uid uuid;
  provider uuid;
  invited uuid;
  address text;
  proof text;
  session_hash text;
  summary jsonb;
begin
  foreach grants slice 1 in array array[
    ['Sales',null,null],['SalesAdmin',null,null],['SystemAdmin',null,null],
    ['Sales','SalesAdmin',null],['Sales','SystemAdmin',null],['SalesAdmin','SystemAdmin',null],
    ['Sales','SalesAdmin','SystemAdmin']
  ] loop
    grants := array_remove(grants,null);
    provider := gen_random_uuid();
    invited := gen_random_uuid();
    address := 'staff-role-test-'||provider::text||'@example.invalid';
    proof := encode(sha256(invited::text::bytea),'hex');
    summary := app_private.staff_admin_invite(actor,gen_random_uuid(),proof,'Synthetic Role Fixture',address,grants,invited,proof,'test');
    sid := (summary->>'staff_account_id')::uuid;
    assert (select roles_snapshot=grants from app_private.staff_invitations where invitation_id=invited);
    assert (select roles=grants from app_private.staff_accounts where staff_account_id=sid);
    assert exists (select 1 from app_private.staff_invitation_lookup(proof));

    insert into auth.users(id,email) values(provider,address);
    perform app_private.staff_accept_invitation(proof,provider);
    assert not exists(select 1 from app_private.staff_invitation_lookup(proof));
    select user_id into uid from app_private.staff_accounts where staff_account_id=sid;
    session_hash := encode(sha256(provider::text::bytea),'hex');
    perform app_private.issue_session(uid,session_hash,'Staff');
    assert (select capability=(case when 'SalesAdmin'=any(grants) then 'SalesAdmin'
        when 'Sales'=any(grants) then 'Sales' else 'SystemAdmin' end)
      from app_private.resolve_session(session_hash,'Staff'));
    if 'SystemAdmin'=any(grants) then
      perform app_private.staff_admin_detail(uid,original);
    else
      begin
        perform app_private.staff_admin_detail(uid,original);
        raise exception 'System Admin access granted unexpectedly';
      exception when sqlstate 'WL403' then null;
      end;
    end if;
    if cardinality(grants)>1 then
      summary := app_private.staff_admin_update(actor,sid,2,jsonb_build_object('roles',array[grants[1]]),'test');
      assert summary->'roles'=to_jsonb(array[grants[1]]);
      assert not exists (select 1 from app_private.resolve_session(session_hash,'Staff'));
    end if;
  end loop;
end $$;
select 'PASS seven role sets, snapshots, effective capability, System Admin isolation and session revocation' as result;
rollback;
