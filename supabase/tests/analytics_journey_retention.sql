-- Rollback-only: synthetic 14-month-old facts. Unlinked old facts retire; in-window or open-order links stay; business rows untouched.
begin;
create temp table fx as select o.order_id,o.customer_id,d.product_id,o.design_id from app_private.orders o join app_private.designs d using(design_id) where o.status not in ('Completed','Cancelled') limit 1;
do $$ begin if not exists(select 1 from fx) then raise exception 'Open synthetic order fixture required'; end if; end $$;
insert into app_private.analytics_product_entries(product_entry_id,customer_id,product_id,occurred_at,received_at,schema_version,dataset)
 select '00000000-0000-4000-8000-0000000000e1'::uuid,customer_id,product_id,now()-interval '14 months',now()-interval '14 months',1,'synthetic' from fx
 union all select '00000000-0000-4000-8000-0000000000e2'::uuid,customer_id,product_id,now()-interval '14 months',now()-interval '14 months',1,'synthetic' from fx;
insert into app_private.analytics_journeys(journey_id,customer_id,product_id,template,product_entry_id,occurred_at,dataset)
 select '00000000-0000-4000-8000-0000000000a1'::uuid,customer_id,product_id,'self_design','00000000-0000-4000-8000-0000000000e1'::uuid,now()-interval '14 months','synthetic' from fx
 union all select '00000000-0000-4000-8000-0000000000a2'::uuid,customer_id,product_id,'self_design','00000000-0000-4000-8000-0000000000e2'::uuid,now()-interval '14 months','synthetic' from fx;
-- a2 has an in-window checkout milestone and must survive with its entry.
insert into app_private.analytics_checkouts(journey_id,design_id,occurred_at) select '00000000-0000-4000-8000-0000000000a2'::uuid,design_id,now()-interval '1 month' from fx;
create temp table before as select (select count(*) from app_private.orders) o,(select count(*) from app_private.designs) d,(select count(*) from app_private.order_quotes) q;
create temp table outcome(r jsonb);
grant insert on outcome to weavelink_analytics_worker;
set local role weavelink_analytics_worker;
insert into outcome select app_private.analytics_retire_journey_facts(500);
reset role;
do $$ declare r jsonb:=(select r from outcome); begin
 if exists(select 1 from app_private.analytics_journeys where journey_id='00000000-0000-4000-8000-0000000000a1') then raise exception 'Old unlinked journey kept'; end if;
 if exists(select 1 from app_private.analytics_product_entries where product_entry_id='00000000-0000-4000-8000-0000000000e1') then raise exception 'Old orphan entry kept'; end if;
 if not exists(select 1 from app_private.analytics_journeys where journey_id='00000000-0000-4000-8000-0000000000a2') then raise exception 'In-window journey retired'; end if;
 if not exists(select 1 from app_private.analytics_product_entries where product_entry_id='00000000-0000-4000-8000-0000000000e2') then raise exception 'Referenced entry retired'; end if;
 if (r->>'journeys')::int<1 then raise exception 'Counts missing'; end if;
end $$;
do $$ begin if (select row(o,d,q) from before)<>(select row((select count(*) from app_private.orders),(select count(*) from app_private.designs),(select count(*) from app_private.order_quotes))) then raise exception 'Business rows changed'; end if; end $$;
do $$ begin begin perform app_private.analytics_retire_journey_facts(0); raise exception 'Bad limit accepted'; exception when invalid_parameter_value then null; end; end $$;
set local role weavelink_orders;
do $$ begin perform app_private.analytics_retire_journey_facts(1); raise exception 'Orders role may retire'; exception when insufficient_privilege then null; end $$;
reset role;
rollback;
