-- Rollback-only acceptance after owner-approved migration; uses synthetic fixtures.
begin;
create temp table journey_fixture as
 select e.customer_id,e.product_id,e.product_entry_id,gen_random_uuid() journey_id
 from app_private.analytics_product_entries e join app_private.products p using(product_id)
 where p.status='Published' limit 1;
do $$ begin if not exists(select 1 from journey_fixture) then raise exception 'Synthetic product-entry fixture required'; end if; end $$;
grant select on journey_fixture to weavelink_design,weavelink_orders;
set local role weavelink_design;
select set_config('app.design_customer',(select customer_id::text from journey_fixture),true);
insert into app_private.analytics_journeys(journey_id,customer_id,product_id,template,product_entry_id)
 select journey_id,customer_id,product_id,'self_design',product_entry_id from journey_fixture;
do $$ begin
 if (select count(*) from app_private.analytics_journeys where journey_id=(select journey_id from journey_fixture))<>1 then raise exception 'Owner read failed'; end if;
 begin update app_private.analytics_journeys set template='self_design'; raise exception 'Unexpected update permission'; exception when insufficient_privilege then null; end;
 begin delete from app_private.analytics_journeys; raise exception 'Unexpected delete permission'; exception when insufficient_privilege then null; end;
end $$;
select set_config('app.design_customer',gen_random_uuid()::text,true);
do $$ begin
 if exists(select 1 from app_private.analytics_journeys where journey_id=(select journey_id from journey_fixture)) then raise exception 'Foreign owner read'; end if;
 begin
  insert into app_private.analytics_journeys(journey_id,customer_id,product_id,template)
   select gen_random_uuid(),customer_id,product_id,'self_design' from journey_fixture;
  raise exception 'Foreign owner insert';
 exception when insufficient_privilege then null; end;
end $$;
reset role;
set local role weavelink_orders;
select set_config('app.order_actor',gen_random_uuid()::text,true),set_config('app.order_role','Sales',true);
do $$ begin if exists(select 1 from app_private.analytics_journeys where journey_id=(select journey_id from journey_fixture)) then raise exception 'Sales read'; end if; end $$;
select set_config('app.order_role','SystemAdmin',true);
do $$ begin if exists(select 1 from app_private.analytics_journeys where journey_id=(select journey_id from journey_fixture)) then raise exception 'System Admin read'; end if; end $$;
select set_config('app.order_role','SalesAdmin',true);
do $$ begin if (select count(*) from app_private.analytics_journeys where journey_id=(select journey_id from journey_fixture))<>1 then raise exception 'Sales Admin read failed'; end if; end $$;
select set_config('app.order_actor','',true);
do $$ begin if exists(select 1 from app_private.analytics_journeys where journey_id=(select journey_id from journey_fixture)) then raise exception 'Missing actor read'; end if; end $$;
rollback;
