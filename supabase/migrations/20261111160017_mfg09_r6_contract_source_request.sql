-- R6-3 (MFG-09 FR-006, BR-003): the {{order.source_design_request_id}} placeholder. The orders role cannot read
-- design requests, so Sales Admin gets only the id of the request whose fee was allocated to this order.
create function app_private.order_source_design_request(p_order_id uuid) returns uuid
language sql stable security definer set search_path = '' as $$
  select r.design_request_id from app_private.design_requests r
  where r.fee_order_id = p_order_id and current_setting('app.order_role', true) = 'SalesAdmin'
  order by r.design_request_id limit 1
$$;
revoke all on function app_private.order_source_design_request(uuid) from public, anon, authenticated, service_role;
grant execute on function app_private.order_source_design_request(uuid) to weavelink_orders;
