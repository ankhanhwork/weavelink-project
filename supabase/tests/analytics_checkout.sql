-- Rollback-only checks using an already linked synthetic checkout/order fixture.
begin;
create temp table checkout_fixture as
 select j.customer_id,a.order_id,a.quote_id,a.journey_id from app_private.analytics_order_attribution a
 join app_private.analytics_journeys j using(journey_id) where j.dataset='synthetic' limit 1;
do $$ begin if not exists(select 1 from checkout_fixture) then raise exception 'Linked synthetic checkout fixture required'; end if; end $$;
grant select on checkout_fixture to weavelink_orders;
set local role weavelink_orders;
select set_config('app.order_actor',(select customer_id::text from checkout_fixture),true),set_config('app.order_role','',true);
do $$ begin
 if (select count(*) from app_private.analytics_order_attribution where order_id=(select order_id from checkout_fixture))<>1 then raise exception 'Owner read failed'; end if;
 if (select count(*) from app_private.analytics_quote_attribution where quote_id=(select quote_id from checkout_fixture))<>1 then raise exception 'Owner quote read failed'; end if;
 begin update app_private.analytics_order_attribution set journey_id=gen_random_uuid(); raise exception 'Unexpected update'; exception when insufficient_privilege then null; end;
 begin delete from app_private.analytics_quote_attribution; raise exception 'Unexpected delete'; exception when insufficient_privilege then null; end;
end $$;
select set_config('app.order_actor',gen_random_uuid()::text,true);
do $$ begin
 if exists(select 1 from app_private.analytics_order_attribution where order_id=(select order_id from checkout_fixture)) then raise exception 'Foreign order read'; end if;
 begin
  insert into app_private.analytics_quote_attribution(quote_id,journey_id) select quote_id,journey_id from checkout_fixture;
  raise exception 'Foreign attribution write';
 exception when insufficient_privilege then null; end;
end $$;
select set_config('app.order_role','Sales',true);
do $$ begin if exists(select 1 from app_private.analytics_order_attribution where order_id=(select order_id from checkout_fixture)) then raise exception 'Sales read'; end if; end $$;
select set_config('app.order_role','SystemAdmin',true);
do $$ begin if exists(select 1 from app_private.analytics_order_attribution where order_id=(select order_id from checkout_fixture)) then raise exception 'System Admin read'; end if; end $$;
select set_config('app.order_role','SalesAdmin',true);
do $$ begin if (select count(*) from app_private.analytics_order_attribution where order_id=(select order_id from checkout_fixture))<>1 then raise exception 'Sales Admin read failed'; end if; end $$;
select set_config('app.order_actor','',true);
do $$ begin if exists(select 1 from app_private.analytics_order_attribution where order_id=(select order_id from checkout_fixture)) then raise exception 'Missing actor read'; end if; end $$;
rollback;
