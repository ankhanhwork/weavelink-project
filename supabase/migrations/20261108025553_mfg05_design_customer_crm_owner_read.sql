grant select on app_private.sales_consultations to weavelink_design;
create policy design_customer_crm_owner_read on app_private.sales_consultations for select to weavelink_design using(
 customer_id=nullif(current_setting('app.design_customer',true),'')::uuid
 and customer_model is not null
 and pipeline_stage not in ('CLOSED_WON','CLOSED_LOST'));
grant select(staff_account_id,role,status) on app_private.staff_accounts to weavelink_design;
create policy design_customer_active_sales_read on app_private.staff_accounts for select to weavelink_design using(
 role='Sales' and status='Active' and exists(select 1 from app_private.sales_consultations c
  where c.owner_staff_id=staff_accounts.staff_account_id
  and c.customer_id=nullif(current_setting('app.design_customer',true),'')::uuid
  and c.customer_model is not null and c.pipeline_stage not in ('CLOSED_WON','CLOSED_LOST')));
