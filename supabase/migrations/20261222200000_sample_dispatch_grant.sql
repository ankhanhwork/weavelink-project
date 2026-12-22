-- Dispatching a sample resets the delivery and response timers, but the orders role
-- was never allowed to update the two columns added by the sample response timer.
grant update (sample_delivered_at, sample_response_due_at) on app_private.orders to weavelink_orders;
