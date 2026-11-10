-- MFG-11 journey -> order link through an MFG-10 production-terms choice. The order is submitted from an explicit
-- replacement quote (order_quotes.replaces_quote_id); the stored link keeps the attributed original quote. Only that
-- recorded replacement is accepted; there is still no customer/design heuristic matching.
drop policy analytics_order_create on app_private.analytics_order_attribution;
create policy analytics_order_create on app_private.analytics_order_attribution for insert to weavelink_orders
 with check(exists(select 1 from app_private.analytics_quote_attribution a
  join app_private.order_quotes q on q.quote_id=a.quote_id or q.replaces_quote_id=a.quote_id
  join app_private.orders o on o.customer_id=q.customer_id and o.design_id=q.design_id and o.design_version_id=q.design_version_id
  where a.quote_id=analytics_order_attribution.quote_id and a.journey_id=analytics_order_attribution.journey_id
    and o.order_id=analytics_order_attribution.order_id and q.consumed_at is not null and o.created_at>=q.created_at
    and o.customer_id=nullif(current_setting('app.order_actor',true),'')::uuid));
