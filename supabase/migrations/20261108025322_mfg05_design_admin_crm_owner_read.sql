grant select on app_private.sales_consultations to weavelink_design_admin;
create policy design_admin_request_lead_read on app_private.sales_consultations for select to weavelink_design_admin using(
 current_setting('app.design_admin',true) is not null
 and pipeline_stage not in ('CLOSED_WON','CLOSED_LOST')
 and exists(select 1 from app_private.design_requests r where r.customer_id=sales_consultations.customer_id));
