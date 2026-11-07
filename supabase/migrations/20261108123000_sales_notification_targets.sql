grant select on app_private.sales_consultations,app_private.staff_accounts to weavelink_notifications;
create policy sales_notice_staff_identity on app_private.staff_accounts for select to weavelink_notifications
 using(user_id=nullif(current_setting('app.notice_user',true),'')::uuid and status='Active');
create policy sales_notice_target on app_private.sales_consultations for select to weavelink_notifications
 using(current_setting('app.notice_capability',true)='SalesAdmin' or (
 current_setting('app.notice_capability',true)='Sales' and pipeline_stage<>'LEAD_IN' and exists(
 select 1 from app_private.staff_accounts s where s.staff_account_id=sales_consultations.owner_staff_id and s.user_id=nullif(current_setting('app.notice_user',true),'')::uuid and s.status='Active' and s.role='Sales')));
