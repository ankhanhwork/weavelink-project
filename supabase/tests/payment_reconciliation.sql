-- R6-5 manual reconciliation guards. Rollback-only; creates one Pending attempt on any order and needs one Sales Admin.
begin;
do $$
declare o record; admin uuid; pid uuid; n int;
begin
  select x.order_id,x.customer_id into o from app_private.orders x
    where not exists(select 1 from app_private.payment_attempts a where a.order_id=x.order_id and a.status='Pending') limit 1;
  select user_id into admin from app_private.staff_accounts where role='SalesAdmin' and status='Active' limit 1;
  if o is null or admin is null then raise exception 'Fixture missing: order or Sales Admin'; end if;
  insert into app_private.payment_attempts(order_id,customer_id,purpose,amount_vnd) values(o.order_id,o.customer_id,'DEPOSIT',1000) returning payment_attempt_id into pid;
  begin update app_private.payment_attempts set reconciled_by_user_id=admin,reconciled_at=now(),reconciliation_note='x' where payment_attempt_id=pid; raise exception 'A Pending attempt cannot be marked reconciled';
  exception when check_violation then null; end;

  perform set_config('app.order_actor',o.customer_id::text,true); perform set_config('app.order_role','',true);
  set local role weavelink_orders;
  begin update app_private.payment_attempts set status='Succeeded',settled_at=now(),reconciled_by_user_id=o.customer_id,reconciled_at=now(),reconciliation_note='self' where payment_attempt_id=pid; raise exception 'A Customer must not reconcile';
  exception when insufficient_privilege then null; end;

  perform set_config('app.order_actor',admin::text,true); perform set_config('app.order_role','SalesAdmin',true);
  begin update app_private.payment_attempts set status='Succeeded',settled_at=now() where payment_attempt_id=pid; raise exception 'Sales Admin must be recorded as reconciler';
  exception when insufficient_privilege then null; end;
  update app_private.payment_attempts set status='Failed',settled_at=now(),reconciled_by_user_id=admin,reconciled_at=now(),reconciliation_note='Provider query: abandoned' where payment_attempt_id=pid;
  get diagnostics n=row_count; if n<>1 then raise exception 'Sales Admin reconciliation failed'; end if;
  update app_private.payment_attempts set status='Succeeded' where payment_attempt_id=pid; get diagnostics n=row_count;
  if n<>0 then raise exception 'A reconciled attempt must not change again'; end if;
  reset role;
end $$;
select 'PASS' result;
rollback;
