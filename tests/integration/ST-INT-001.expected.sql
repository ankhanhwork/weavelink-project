-- ST-INT-001 independent oracle for the S47 Overview KPIs (MFG-11 BR-001/BR-002), read-only.
-- Written from the spec definitions, not from apps/staff/src/lib/analytics.ts. Run it (e.g. via the Supabase MCP
-- execute_sql tool) and save the single JSON row as expected.json in the run folder before running the script.
-- Period: 2026-11-01 to 2026-12-01 exclusive, Asia/Ho_Chi_Minh. Product filter P = the product with most orders then.
with w as (select timestamptz '2026-11-01 00:00:00+07' s, timestamptz '2026-12-01 00:00:00+07' e),
o as (select o.*, v.product_id from app_private.orders o join app_private.product_versions v using(product_version_id)),
p as (select product_id from o, w where created_at >= w.s and created_at < w.e group by product_id order by count(*) desc, product_id limit 1),
-- BR-001 accepted cash: the first success per order and purpose, not settled after the order's cancellation.
pay as (select pa.*, row_number() over (partition by pa.order_id, pa.purpose order by pa.settled_at, pa.payment_attempt_id) n
        from app_private.payment_attempts pa where pa.status = 'Succeeded'),
accepted as (select pay.* from pay join o using(order_id) where pay.n = 1 and (o.cancelled_at is null or pay.settled_at <= o.cancelled_at)),
-- Completion: the accepted BALANCE settlement; a zero-balance order completes when the customer confirms receipt.
completion as (select o.order_id, o.product_id, o.contract_total_vnd, o.design_fee_vnd,
                 coalesce((select min(a.settled_at) from accepted a where a.order_id = o.order_id and a.purpose = 'BALANCE'), o.received_at) completed_at
               from o where o.status = 'Completed'),
first_orders as (select distinct on (customer_id) customer_id, product_id, created_at from o order by customer_id, created_at, order_id),
calc as (
  select f.label, f.pid,
    (select count(*) from o, w where created_at >= w.s and created_at < w.e and (f.pid is null or product_id = f.pid)) orders,
    (select count(*) from o, w where created_at >= w.s and created_at < w.e and status = 'Cancelled' and (f.pid is null or product_id = f.pid)) cancellations,
    (select count(*) from first_orders, w where created_at >= w.s and created_at < w.e and (f.pid is null or product_id = f.pid)) new_customers,
    (select coalesce(sum(contract_total_vnd), 0) from completion, w where completed_at >= w.s and completed_at < w.e and (f.pid is null or product_id = f.pid)) revenue_vnd,
    (select coalesce(sum(design_fee_vnd), 0) from completion, w where completed_at >= w.s and completed_at < w.e and (f.pid is null or product_id = f.pid)) design_fee_revenue_vnd,
    (select coalesce(sum(a.amount_vnd), 0) from accepted a join o using(order_id), w where a.settled_at >= w.s and a.settled_at < w.e and (f.pid is null or o.product_id = f.pid))
      - (select coalesce(sum(r.amount_vnd), 0) from app_private.order_refunds r join accepted a on a.payment_attempt_id = r.payment_attempt_id join o on o.order_id = a.order_id, w
         where r.status = 'Succeeded' and r.settled_at >= w.s and r.settled_at < w.e and (f.pid is null or o.product_id = f.pid)) cash_vnd,
    -- Refunds of already-completed orders inside the period (the app reports finance as unavailable when any exist).
    (select count(*) from app_private.order_refunds r join accepted a on a.payment_attempt_id = r.payment_attempt_id join completion c on c.order_id = a.order_id, w
      where r.status = 'Succeeded' and r.settled_at >= w.s and r.settled_at < w.e and r.settled_at >= c.completed_at and (f.pid is null or c.product_id = f.pid)) refunds_after_completion
  from (select 'all' label, null::uuid pid union all select 'product', product_id from p) f)
select jsonb_build_object('period', jsonb_build_object('start_date', '2026-11-01', 'end_date', '2026-12-01'), 'computed_at', now(),
  'cases', jsonb_agg(jsonb_build_object('label', label, 'product_id', pid, 'orders', orders, 'cancellations', cancellations, 'new_customers', new_customers,
    'revenue_vnd', revenue_vnd, 'design_fee_revenue_vnd', design_fee_revenue_vnd, 'cash_vnd', cash_vnd, 'refunds_after_completion', refunds_after_completion) order by label)) expected
from calc;
