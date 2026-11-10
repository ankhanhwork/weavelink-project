-- Run after the Analytics migration. All fixtures roll back.
begin;
insert into app_private.analytics_results(result_id,generated_at,expires_at,payload)
values ('f1100000-0000-4000-8000-000000000001',statement_timestamp()-interval '8 days',statement_timestamp()-interval '1 day','{"expired":true}');
set local role weavelink_orders;
select set_config('app.order_actor','f1100000-0000-4000-8000-000000000002',true),set_config('app.order_role','SalesAdmin',true);
do $$
declare saved record;
begin
  insert into app_private.analytics_results(payload) values ('{"metrics":{"orders":17}}') returning * into saved;
  assert saved.expires_at-saved.generated_at=interval '168 hours', 'Lifetime must be seven days';
  assert (select count(*) from app_private.analytics_results where result_id=saved.result_id)=1;
  assert (select count(*) from app_private.analytics_results where result_id='f1100000-0000-4000-8000-000000000001')=0, 'Expired result leaked';
  begin
    update app_private.analytics_results set payload='{}' where result_id=saved.result_id;
    raise exception 'Runtime rewrote immutable result';
  exception when insufficient_privilege then null; end;
  begin
    insert into app_private.analytics_results(payload,expires_at) values ('{}',statement_timestamp()+interval '30 days');
    raise exception 'Runtime chose expiry';
  exception when insufficient_privilege then null; end;
  perform set_config('app.order_role','Sales',true);
  assert (select count(*) from app_private.analytics_results)=0, 'Sales leaked commercial results';
  begin
    insert into app_private.analytics_results(payload) values ('{}');
    raise exception 'Sales created commercial result';
  exception when insufficient_privilege then null; end;
  perform set_config('app.order_role','SystemAdmin',true);
  assert (select count(*) from app_private.analytics_results)=0, 'SystemAdmin received implicit access';
  perform set_config('app.order_role','SalesAdmin',true);
  perform set_config('app.order_actor','',true);
  assert (select count(*) from app_private.analytics_results)=0, 'Missing actor received access';
end $$;
rollback;
