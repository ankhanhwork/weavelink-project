grant select(staff_account_id,role,status) on app_private.staff_accounts to weavelink_design_admin;
create policy design_admin_active_sales_read on app_private.staff_accounts for select to weavelink_design_admin using(role='Sales' and status='Active');
