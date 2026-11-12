-- Rollback-only: only an active Sales Admin context may read service-journey facts; no free text leaks.
begin;
create temp table admin_fixture as select user_id from app_private.staff_accounts where role='SalesAdmin' and status='Active' limit 1;
do $$ begin if not exists(select 1 from admin_fixture) then raise exception 'Active Sales Admin fixture required'; end if; end $$;
grant select on admin_fixture to weavelink_orders;
set local role weavelink_orders;
select set_config('app.order_actor',(select user_id::text from admin_fixture),true),set_config('app.order_role','SalesAdmin',true);
do $$ declare facts jsonb:=app_private.analytics_service_journeys(now()-interval '366 days',now()+interval '1 day',null); begin
 if jsonb_typeof(facts)<>'array' then raise exception 'Sales Admin read failed'; end if;
 if facts::text ~ '"requirements"|"rationale"|"rejection_reason"|"email"' then raise exception 'Free text leaked'; end if;
end $$;
do $$ begin perform 1 from app_private.design_requests limit 1; raise exception 'Direct request read allowed'; exception when insufficient_privilege then null; end $$;
select set_config('app.order_role','Sales',true);
do $$ begin perform app_private.analytics_service_journeys(now()-interval '1 day',now(),null); raise exception 'Sales read'; exception when insufficient_privilege then null; end $$;
select set_config('app.order_role','SalesAdmin',true),set_config('app.order_actor',gen_random_uuid()::text,true);
do $$ begin perform app_private.analytics_service_journeys(now()-interval '1 day',now(),null); raise exception 'Non-staff actor read'; exception when insufficient_privilege then null; end $$;
select set_config('app.order_actor','',true);
do $$ begin perform app_private.analytics_service_journeys(now()-interval '1 day',now(),null); raise exception 'Missing actor read'; exception when insufficient_privilege then null; end $$;
rollback;
