-- Maintenance can remove only expired analytics data; business tables are untouched.
grant delete on app_private.analytics_export_requests to weavelink_analytics_worker;
create policy analytics_export_expired_delete on app_private.analytics_export_requests
 for delete to weavelink_analytics_worker using (
  (state='Succeeded' and file_expires_at<=statement_timestamp())
  or (state='Failed' and finished_at+interval '168 hours'<=statement_timestamp())
 );
grant select,delete on app_private.analytics_results to weavelink_analytics_worker;
create policy analytics_maintenance_result_read on app_private.analytics_results
 for select to weavelink_analytics_worker using(true);
create policy analytics_maintenance_result_delete on app_private.analytics_results
 for delete to weavelink_analytics_worker using(expires_at<=statement_timestamp()
 and not exists(select 1 from app_private.analytics_export_requests e where e.result_id=analytics_results.result_id));
