begin;
set local role weavelink_auth;
do $$
begin
  insert into app_private.catalog_ai_budgets(endpoint_hash,used) values(repeat('f',64),1000);
  begin
    update app_private.catalog_ai_budgets set used=used+1 where endpoint_hash=repeat('f',64);
    raise exception 'Trial ceiling exceeded';
  exception when check_violation then null; end;
  insert into app_private.catalog_ai_leases(request_id,endpoint_hash,expires_at) values(gen_random_uuid(),repeat('f',64),now()-interval '1 second');
  delete from app_private.catalog_ai_leases where expires_at<=now();
  assert not exists(select 1 from app_private.catalog_ai_leases where endpoint_hash=repeat('f',64));
  assert not has_table_privilege('anon','app_private.catalog_ai_budgets','select');
end $$;
rollback;
