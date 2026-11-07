-- MFG-06 R4 staff lifecycle and simulated MFG-09 acknowledgement contract.
alter table app_private.order_contracts add column status text not null default 'Ready' check(status in ('Ready','Signed','Superseded','Voided'));
alter table app_private.order_contracts add column sample_cycle integer not null default 1 check(sample_cycle>0);
alter table app_private.order_contracts add column signature_evidence jsonb;
grant select,insert,update on app_private.order_contracts to weavelink_orders;
drop policy contract_owner on app_private.order_contracts;
create policy contract_owner on app_private.order_contracts to weavelink_orders using(
 exists(select 1 from app_private.orders o where o.order_id=order_contracts.order_id and
   (o.customer_id=nullif(current_setting('app.order_actor',true),'')::uuid or current_setting('app.order_role',true)='SalesAdmin'))
) with check(exists(select 1 from app_private.orders o where o.order_id=order_contracts.order_id and
   (o.customer_id=nullif(current_setting('app.order_actor',true),'')::uuid or current_setting('app.order_role',true)='SalesAdmin')));
