-- ST-INT-004 independent oracle for Staff order scope (S36, S37, MFG-07 F-ORD-005). Read-only.
-- Sales sees only orders of customers currently assigned to them; Sales Admin sees all.
with sales as (select u.user_id from app_private.users u where u.email = 'sales@dony.com'),
mine as (select o.order_id from app_private.orders o join app_private.customer_assignments a on a.customer_id=o.customer_id and a.active join sales s on s.user_id=a.sales_user_id),
sample as (select order_id, order_number, status, version from app_private.orders where order_id not in (select order_id from mine) order by created_at desc, order_id limit 1)
select jsonb_build_object('computed_at', now(),
  'total', (select count(*) from app_private.orders),
  'sales_total', (select count(*) from mine),
  'by_status', (select jsonb_object_agg(status, n) from (select status, count(*) n from app_private.orders group by status) s),
  'foreign_order', (select to_jsonb(sample) from sample)) expected;
