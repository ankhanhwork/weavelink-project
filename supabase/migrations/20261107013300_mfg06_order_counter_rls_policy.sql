ALTER TABLE app_private.order_number_counters ENABLE ROW LEVEL SECURITY;
CREATE POLICY order_counter_runtime ON app_private.order_number_counters FOR ALL TO weavelink_orders USING (true) WITH CHECK (true);
