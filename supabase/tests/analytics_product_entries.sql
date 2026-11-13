begin;
select set_config('app.design_customer',(select user_id::text from app_private.users where email='demo.user07@example.invalid'),true);
select set_config('app.test_entry',gen_random_uuid()::text,true);
set local role weavelink_design;
insert into app_private.analytics_product_entries(product_entry_id,customer_id,product_id)
select current_setting('app.test_entry')::uuid,current_setting('app.design_customer')::uuid,product_id
from app_private.products where status='Published' limit 1;
do $$ begin
 if (select count(*) from app_private.analytics_product_entries where product_entry_id=current_setting('app.test_entry')::uuid)<>1 then raise exception 'Owner visibility failed'; end if;
 begin
  update app_private.analytics_product_entries set occurred_at=now();
  raise exception 'Unexpected update permission';
 exception when insufficient_privilege then null; end;
end $$;
select set_config('app.design_customer',gen_random_uuid()::text,true);
do $$ begin
 if exists(select 1 from app_private.analytics_product_entries where product_entry_id=current_setting('app.test_entry')::uuid) then raise exception 'Foreign entry visible'; end if;
end $$;
reset role;
set local role weavelink_orders;
select set_config('app.order_actor',gen_random_uuid()::text,true),set_config('app.order_role','Sales',true);
do $$ begin
 if exists(select 1 from app_private.analytics_product_entries) then raise exception 'Sales entry access'; end if;
end $$;
select set_config('app.order_role','SalesAdmin',true);
do $$ begin
 if (select count(*) from app_private.analytics_product_entries where product_entry_id=current_setting('app.test_entry')::uuid)<>1 then raise exception 'Admin visibility failed'; end if;
end $$;
rollback;
