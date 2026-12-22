-- Production planning must keep showing batches and their orders after a product is hidden.
-- weavelink_orders could read products only while Published, so Sales Admin lost those batches.
create policy products_admin_read_for_batches on app_private.products for select to weavelink_orders
  using (current_setting('app.order_role', true) = 'SalesAdmin');
