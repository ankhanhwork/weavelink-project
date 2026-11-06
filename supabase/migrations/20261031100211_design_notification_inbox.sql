-- S13 recipient-only inbox. Opening a target rechecks current role/ownership.
create role weavelink_notifications nologin noinherit;
grant usage on schema app_private to weavelink_notifications;
grant weavelink_notifications to weavelink_web,postgres;
grant select on app_private.notifications,app_private.design_requests to weavelink_notifications;
grant update(read_at) on app_private.notifications to weavelink_notifications;
create policy notification_recipient_read on app_private.notifications for select to weavelink_notifications
 using(recipient_user_id=(select nullif(current_setting('app.notice_user',true),'')::uuid));
create policy notification_recipient_mark on app_private.notifications for update to weavelink_notifications
 using(recipient_user_id=(select nullif(current_setting('app.notice_user',true),'')::uuid))
 with check(recipient_user_id=(select nullif(current_setting('app.notice_user',true),'')::uuid));
create policy notification_request_target on app_private.design_requests for select to weavelink_notifications
 using((select current_setting('app.notice_capability',true))='SalesAdmin'
 or ((select current_setting('app.notice_capability',true))='Customer' and customer_id=(select nullif(current_setting('app.notice_user',true),'')::uuid)));
