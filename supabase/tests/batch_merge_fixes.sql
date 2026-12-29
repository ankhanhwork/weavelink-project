-- Rollback-only (MFG-10 v5.6): price at close, a second shortfall notice, finished and empty batches, and withdrawn contracts.
-- Needs one existing order, product, material, capacity profile and active Sales Admin; three synthetic copies of the order are used.
begin;
do $$
declare src app_private.orders; ids uuid[]:=array[gen_random_uuid(),gen_random_uuid(),gen_random_uuid()]; b uuid; empty_batch uuid; i int; c record; cap record; prod uuid;
begin
  select * into src from app_private.orders order by created_at limit 1;
  select capacity_profile_id,material_profile_id into cap from app_private.production_capacity_profiles limit 1;
  select product_id into prod from app_private.products limit 1;
  set local session_replication_role=replica; -- fixtures only
  for i in 1..3 loop
    insert into app_private.orders select (jsonb_populate_record(src,jsonb_build_object('order_id',ids[i],'order_number','TEST-'||ids[i],'status','PendingContract',
      'size_quantities',jsonb_build_object('M',40),'merchandise_subtotal_vnd',4456000,'merge_discount_vnd',0,'merge_opt_in',false,'merge_policy_version',null,'shipping_vnd',30000,'tax_vnd',0,
      'design_fee_vnd',0,'sample_fee_vnd',0,'total_vnd',4486000,'contract_total_vnd',null,'cancelled_at',null))).*;
  end loop;
  set local session_replication_role=origin;
  insert into app_private.batches(product_id,material_profile_id,fabric_color,capacity_profile_id,target,closes_on) values(prod,cap.material_profile_id,'TEST',cap.capacity_profile_id,50,current_date-1) returning batch_id into b;
  insert into app_private.batches(product_id,material_profile_id,fabric_color,capacity_profile_id,target,closes_on) values(prod,cap.material_profile_id,'TEST',cap.capacity_profile_id,50,current_date-1) returning batch_id into empty_batch;
  for i in 1..3 loop
    insert into app_private.batch_registrations(order_id,batch_id,customer_id,quantity,needed_by,state,batch_subtotal_vnd,alone_subtotal_vnd,reached_prices)
      values(ids[i],b,src.customer_id,40,current_date+60,'Ready',4456000,4600000,case when i<3 then '[{"target":100,"subtotal_vnd":4336000},{"target":300,"subtotal_vnd":4192000}]'::jsonb else '[]'::jsonb end);
  end loop;

  set local role weavelink_orders;
  perform set_config('app.order_actor',gen_random_uuid()::text,true),set_config('app.order_role','',true);
  select * into c from app_private.batch_counts(b);
  assert c.ready=120 and c.ready_orders=3, 'an unrelated customer must count every order: '||c::text;
  -- Short, extended, short again: the notice trigger must accept both.
  for i in 1..2 loop
    update app_private.batches set status='Shortfall',version=version+1 where batch_id=b;
    update app_private.batches set status='Open',version=version+1 where batch_id=b;
  end loop;
  perform app_private.batch_close(b,current_date,current_date+1);
  perform app_private.batch_tidy(current_date,null);
  reset role;
  assert (select count(*) from app_private.notifications where type='BatchShortfall' and recipient_user_id=src.customer_id and created_at=now())=2, 'two shortfall notices';
  assert (select status from app_private.batches where batch_id=empty_batch)='Cancelled', 'an empty batch closes';
  assert (select status from app_private.batches where batch_id=b)='Signing', 'closed for signing';
  assert (select merchandise_subtotal_vnd=4336000 and total_vnd=4366000 from app_private.orders where order_id=ids[1]), '120 garments pay the Batch 100 price';
  assert (select merchandise_subtotal_vnd=4456000 from app_private.orders where order_id=ids[3]), 'a registration without saved prices keeps its price';

  -- An unpaid signed contract is withdrawn; a paid order is left alone.
  update app_private.orders set status='AwaitingDeposit',contract_total_vnd=total_vnd,contract_signed_at=now() where order_id=ids[1];
  insert into app_private.payment_attempts(order_id,customer_id,purpose,amount_vnd) values(ids[1],src.customer_id,'DEPOSIT',2183000);
  update app_private.orders set status='InProduction' where order_id=ids[2];
  perform app_private.batch_withdraw_contract(ids[1]),app_private.batch_withdraw_contract(ids[2]);
  assert (select status='PendingContract' and contract_total_vnd is null from app_private.orders where order_id=ids[1]), 'back before the contract';
  assert (select status from app_private.payment_attempts where order_id=ids[1])='Failed', 'no pending deposit';
  assert (select status from app_private.orders where order_id=ids[2])='InProduction', 'paid order unchanged';

  update app_private.batches set status='Confirmed' where batch_id=b;
  perform app_private.batch_tidy(current_date,b);
  assert (select status from app_private.batches where batch_id=b)='Confirmed', 'not every order has shipped';
  update app_private.orders set status='Shipped' where order_id=any(ids);
  perform app_private.batch_tidy(current_date,b);
  assert (select status from app_private.batches where batch_id=b)='Completed', 'every order has shipped';
end $$;
select 'ok' as result;
rollback;
