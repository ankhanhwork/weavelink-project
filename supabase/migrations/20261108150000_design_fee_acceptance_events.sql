drop policy request_event_insert on app_private.outbox_events;
create policy request_event_insert on app_private.outbox_events for insert to weavelink_design with check(
 source_module='MFG-05' and source_entity_type='DesignRequest'
 and ((event_type in ('DesignRequestSubmitted','DesignRequestCancelled') and payload_json=jsonb_build_object('request_id',source_entity_id)
   and exists(select 1 from app_private.design_requests r where r.design_request_id=source_entity_id and ((event_type='DesignRequestSubmitted' and r.state='Submitted') or (event_type='DesignRequestCancelled' and r.state='Cancelled'))))
 or (event_type='DesignFeeAccepted' and payload_json=jsonb_build_object('request_id',source_entity_id)
   and exists(select 1 from app_private.design_requests r where r.design_request_id=source_entity_id and r.accepted_fee_version=r.proposal_version and r.state in ('Approved','Assigned')))));
drop policy request_notice_insert on app_private.notifications;
create policy request_notice_insert on app_private.notifications for insert to weavelink_design with check(
 exists(select 1 from app_private.outbox_events e where e.outbox_event_id=source_event_id and e.source_module='MFG-05' and e.event_type in ('DesignRequestSubmitted','DesignRequestCancelled','DesignFeeAccepted'))
 and exists(select 1 from app_private.staff_accounts s where s.user_id=recipient_user_id and s.role='SalesAdmin' and s.status='Active'));

grant select,insert on app_private.outbox_events,app_private.notifications to weavelink_design_admin;
create policy design_admin_event_insert on app_private.outbox_events for insert to weavelink_design_admin with check(
 source_module='MFG-05' and source_entity_type='DesignRequest' and event_type in ('DesignRequestReviewStarted','DesignRequestAssessed','DesignRequestRejected')
 and payload_json=jsonb_build_object('request_id',source_entity_id)
 and exists(select 1 from app_private.design_requests r where r.design_request_id=source_entity_id and
 ((event_type='DesignRequestReviewStarted' and r.state='UnderReview') or (event_type='DesignRequestAssessed' and r.state in ('Approved','Assigned','FeeProposed')) or (event_type='DesignRequestRejected' and r.state='Rejected'))));
create policy design_admin_notice_insert on app_private.notifications for insert to weavelink_design_admin with check(
 exists(select 1 from app_private.outbox_events e where e.outbox_event_id=source_event_id and e.source_module='MFG-05' and e.event_type in ('DesignRequestReviewStarted','DesignRequestAssessed','DesignRequestRejected'))
 and recipient_user_id=(select r.customer_id from app_private.design_requests r join app_private.outbox_events e on e.source_entity_id=r.design_request_id where e.outbox_event_id=source_event_id));
