grant update(state,complexity,rationale,rejection_reason,fee_vnd,proposal_version,assignee_staff_id,version,updated_at) on app_private.design_requests to weavelink_design_admin;
create policy request_admin_assess on app_private.design_requests for update to weavelink_design_admin
 using(true) with check(state in ('UnderReview','Approved','FeeProposed','Assigned','Rejected','Cancelled','InProgress','Delivered'));
grant select,insert on app_private.design_mutations to weavelink_design_admin;
create policy design_mutation_admin_read on app_private.design_mutations for select to weavelink_design_admin
 using(actor_id=(select nullif(current_setting('app.design_admin',true),'')::uuid));
create policy design_mutation_admin_insert on app_private.design_mutations for insert to weavelink_design_admin
 with check(actor_id=(select nullif(current_setting('app.design_admin',true),'')::uuid));
