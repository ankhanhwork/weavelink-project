drop policy order_event_write on app_private.order_events;
create policy order_event_write on app_private.order_events for insert to weavelink_orders
  with check (
    current_setting('app.order_role',true) is distinct from 'Sales'
    and actor_user_id=nullif(current_setting('app.order_actor',true),'')::uuid
    and exists(select 1 from app_private.orders o where o.order_id=order_events.order_id)
  );
