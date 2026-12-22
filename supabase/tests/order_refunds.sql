-- R6-1 refund guards. Rollback-only; borrows any order with a captured payment and needs one active Sales Admin.
begin;
do $$
declare o record; p record; admin uuid; other uuid:=gen_random_uuid(); rid uuid;
begin
  select pa.order_id,pa.payment_attempt_id,pa.amount_vnd,ord.customer_id into p
    from app_private.payment_attempts pa join app_private.orders ord using(order_id) where pa.status='Succeeded' and ord.status<>'Cancelled' and pa.purpose='DEPOSIT'
      and not exists(select 1 from app_private.order_refunds f where f.order_id=pa.order_id) limit 1;
  if not found then raise exception 'Fixture missing: no captured payment'; end if;
  select user_id into admin from app_private.staff_accounts where role='SalesAdmin' and status='Active' limit 1;
  if admin is null then raise exception 'Fixture missing: no active Sales Admin'; end if;

  -- Not cancelled: refund rejected.
  perform set_config('app.order_actor',p.customer_id::text,true);
  perform set_config('app.order_role','',true);
  set local role weavelink_orders;
  begin
    insert into app_private.order_refunds(order_id,payment_attempt_id,amount_vnd,requested_by_user_id) values(p.order_id,p.payment_attempt_id,p.amount_vnd,p.customer_id);
    raise exception 'Refund on an uncancelled order was accepted';
  exception when check_violation then null;
  end;
  reset role;
  update app_private.orders set status='Cancelled' where order_id=p.order_id;
  set local role weavelink_orders;

  -- Amount must equal the captured payment.
  begin
    insert into app_private.order_refunds(order_id,payment_attempt_id,amount_vnd,requested_by_user_id) values(p.order_id,p.payment_attempt_id,p.amount_vnd+1,p.customer_id);
    raise exception 'Refund above the captured amount was accepted';
  exception when check_violation then null;
  end;
  insert into app_private.order_refunds(order_id,payment_attempt_id,amount_vnd,requested_by_user_id) values(p.order_id,p.payment_attempt_id,p.amount_vnd,p.customer_id) returning refund_id into rid;
  begin
    insert into app_private.order_refunds(order_id,payment_attempt_id,amount_vnd,requested_by_user_id) values(p.order_id,p.payment_attempt_id,p.amount_vnd,p.customer_id);
    raise exception 'A second open refund for one payment was accepted';
  exception when unique_violation then null;
  end;
  -- Customer cannot settle a refund.
  update app_private.order_refunds set status='Succeeded',settled_at=now(),settled_by_user_id=p.customer_id where refund_id=rid;
  if found then raise exception 'Customer settled a refund'; end if;
  if app_private.release_cancelled_design_fee(p.order_id) then raise exception 'Fee released before refund succeeded'; end if;

  -- A foreign actor cannot read, request or release.
  perform set_config('app.order_actor',other::text,true);
  if exists(select 1 from app_private.order_refunds where refund_id=rid) then raise exception 'Foreign actor read a refund'; end if;
  begin
    perform app_private.release_cancelled_design_fee(p.order_id);
    raise exception 'Foreign actor released a design fee';
  exception when insufficient_privilege then null;
  end;

  -- Sales Admin settles once; a second settlement is rejected.
  perform set_config('app.order_actor',admin::text,true);
  perform set_config('app.order_role','SalesAdmin',true);
  update app_private.order_refunds set status='Failed',settled_at=now(),settled_by_user_id=admin,failure_reason='Simulated provider decline' where refund_id=rid;
  if not found then raise exception 'Sales Admin could not settle a refund'; end if;
  begin
    update app_private.order_refunds set status='Succeeded' where refund_id=rid;
    raise exception 'A settled refund changed again';
  exception when check_violation then null;
  end;
  insert into app_private.order_refunds(order_id,payment_attempt_id,amount_vnd,requested_by_user_id) values(p.order_id,p.payment_attempt_id,p.amount_vnd,admin) returning refund_id into rid;
  update app_private.order_refunds set status='Succeeded',settled_at=now(),settled_by_user_id=admin where refund_id=rid;
  perform app_private.release_cancelled_design_fee(p.order_id);

  -- Sales (non-admin) cannot request refunds: the guard cannot see the payment, or RLS rejects the row.
  perform set_config('app.order_role','Sales',true);
  begin
    insert into app_private.order_refunds(order_id,payment_attempt_id,amount_vnd,requested_by_user_id) values(p.order_id,p.payment_attempt_id,p.amount_vnd,admin);
    raise exception 'Sales requested a refund';
  exception when insufficient_privilege or check_violation then null;
  end;
  reset role;
end $$;
rollback;
