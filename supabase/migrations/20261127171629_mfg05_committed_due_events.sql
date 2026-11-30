-- Staff plan 1.4: the Sales Admin's committed-due change records one outbox event per request version and notifies
-- only that request's Customer (S26 shows committed_due_at). Mirrors the existing assessment event policies.
create policy design_admin_due_event_insert on app_private.outbox_events for insert to weavelink_design_admin with check(
  source_module='MFG-05' and source_entity_type='DesignRequest' and event_type ~ '^DesignRequestDueCommitted:[0-9]+$'
  and payload_json=jsonb_build_object('request_id',source_entity_id)
  and exists(select 1 from app_private.design_requests r where r.design_request_id=outbox_events.source_entity_id and r.state in ('Assigned','InProgress') and r.committed_due_at is not null
    and event_type='DesignRequestDueCommitted:'||r.version::text));
create policy design_admin_due_notice_insert on app_private.notifications for insert to weavelink_design_admin with check(
  exists(select 1 from app_private.outbox_events e join app_private.design_requests r on r.design_request_id=e.source_entity_id
    where e.outbox_event_id=notifications.source_event_id and e.source_module='MFG-05' and e.event_type ~ '^DesignRequestDueCommitted:[0-9]+$' and notifications.recipient_user_id=r.customer_id));
