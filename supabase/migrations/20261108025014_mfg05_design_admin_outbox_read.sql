create policy design_admin_event_read on app_private.outbox_events for select to weavelink_design_admin using(
 source_module='MFG-05' and source_entity_type='DesignRequest' and event_type in ('DesignRequestReviewStarted','DesignRequestAssessed','DesignRequestRejected')
 and payload_json=jsonb_build_object('request_id',source_entity_id)
 and exists(select 1 from app_private.design_requests r where r.design_request_id=source_entity_id and
 ((event_type='DesignRequestReviewStarted' and r.state='UnderReview') or (event_type='DesignRequestAssessed' and r.state in ('Approved','Assigned','FeeProposed')) or (event_type='DesignRequestRejected' and r.state='Rejected'))));
