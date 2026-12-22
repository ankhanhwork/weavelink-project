-- Removes the synthetic batch demo data added on 2026-12-22 (orders SO-DEMO-*). Run only when the demo is no longer needed.
begin;
create temp table demo_orders on commit drop as select order_id from app_private.orders where order_number like 'SO-DEMO-%';
create temp table demo_batches on commit drop as select distinct batch_id from app_private.batch_registrations where order_id in (select order_id from demo_orders);
delete from app_private.payment_attempts where order_id in (select order_id from demo_orders);
delete from app_private.batch_registrations where order_id in (select order_id from demo_orders);
delete from app_private.batches b where b.batch_id in (select batch_id from demo_batches) and not exists (select 1 from app_private.batch_registrations r where r.batch_id = b.batch_id);
-- Fails, and rolls everything back, if someone has since added contracts or events to a demo order; remove those first.
delete from app_private.orders where order_id in (select order_id from demo_orders);
commit;
