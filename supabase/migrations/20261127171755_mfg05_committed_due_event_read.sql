-- Staff plan 1.4: the writer reads back the due-change event id (INSERT ... RETURNING needs a matching read policy).
create policy design_admin_due_event_read on app_private.outbox_events for select to weavelink_design_admin using(
  source_module='MFG-05' and source_entity_type='DesignRequest' and event_type ~ '^DesignRequestDueCommitted:[0-9]+$' and payload_json=jsonb_build_object('request_id',source_entity_id));
