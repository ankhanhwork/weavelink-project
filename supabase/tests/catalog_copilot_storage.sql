begin;
do $$begin
  assert exists(select 1 from cron.job where jobname='weavelink-catalog-context-expiry'
    and active and schedule='* * * * *'
    and command like '%delete from app_private.catalog_conversations where expires_at <= now()%');
end $$;
do $$
declare u uuid:=gen_random_uuid(); s uuid;
begin
  insert into app_private.users(user_id,email,full_name,password_hash,customer_capability,verified_at)
    values(u,'copilot-'||u||'@example.invalid','Synthetic Copilot','synthetic-hash',true,now());
  set local role weavelink_auth;
  s:=app_private.issue_session(u,repeat('e',64),'Customer');
  insert into app_private.catalog_conversations(session_id,exchanges) values(s,'[{"question":"synthetic","answer":"synthetic"}]');
  assert (select expires_at<=now()+interval '30 minutes' from app_private.catalog_conversations where session_id=s);
  begin
    update app_private.catalog_conversations set exchanges='[{}, {}, {}, {}, {}, {}]' where session_id=s;
    raise exception 'Six-exchange context accepted';
  exception when check_violation then null; end;
  perform app_private.revoke_session(repeat('e',64),'Customer');
  assert not exists(select 1 from app_private.catalog_conversations where session_id=s),'Logout retained context';
  reset role;
  assert not has_table_privilege('anon','app_private.catalog_conversations','select');
  assert not has_table_privilege('weavelink_catalog_writer','app_private.catalog_conversations','select');
  assert exists(select 1 from storage.buckets where id='product-images' and not public and file_size_limit=10485760);
  set local role weavelink_catalog_writer;
  begin
    insert into app_private.assets(ownership,mime_type,scan_status,storage_key,size_bytes) values('Dony','PNG','Pending','product-images/'||gen_random_uuid()||'.png',100);
    raise exception 'Unscanned metadata accepted';
  exception when insufficient_privilege then null; end;
end $$;
rollback;
