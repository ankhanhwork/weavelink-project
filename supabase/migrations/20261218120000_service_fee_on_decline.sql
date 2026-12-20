-- Owner decision 2026-12-18: the design service fee and the paid-sample fee are charged on their own only when the Customer
-- decides not to order (cancels before paying the deposit, or does not answer a delivered sample). When the Customer continues,
-- both stay inside the contract total as before. A charged design fee is consumed and is not given back to a later order.
alter table app_private.payment_attempts drop constraint payment_attempts_purpose_check;
alter table app_private.payment_attempts add constraint payment_attempts_purpose_check check (purpose in ('DEPOSIT','BALANCE','SERVICE_FEE'));

do $$
declare d text;
begin
  d := pg_get_functiondef('app_private.release_cancelled_design_fee(uuid)'::regprocedure);
  if position('if order_row.status<>''Cancelled'' or exists(' in d) = 0 then raise exception 'Unexpected release_cancelled_design_fee definition'; end if;
  execute replace(d, 'if order_row.status<>''Cancelled'' or exists(',
    'if order_row.status<>''Cancelled'' or exists(select 1 from app_private.payment_attempts f where f.order_id=p_order_id and f.purpose=''SERVICE_FEE'') or exists(');

  d := pg_get_functiondef('app_private.run_order_timers(timestamptz)'::regprocedure);
  if position('    update app_private.batch_registrations set state = ''Left''' in d) = 0 then raise exception 'Unexpected run_order_timers definition'; end if;
  execute replace(d, '    update app_private.batch_registrations set state = ''Left''',
    '    insert into app_private.payment_attempts(order_id, customer_id, purpose, amount_vnd)
      select o.order_id, o.customer_id, ''SERVICE_FEE'', o.design_fee_vnd + o.sample_fee_vnd from app_private.orders o
      where o.order_id = r.order_id and o.design_fee_vnd + o.sample_fee_vnd > 0
        and not exists (select 1 from app_private.payment_attempts p where p.order_id = o.order_id and p.status = ''Succeeded'');
    update app_private.batch_registrations set state = ''Left''');
end $$;
