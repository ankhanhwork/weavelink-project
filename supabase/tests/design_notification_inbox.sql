begin;
create temporary table notice_test_ids as select gen_random_uuid() as actor,gen_random_uuid() as other_actor,gen_random_uuid() as request,gen_random_uuid() as notice,gen_random_uuid() as event,p.product_id,v.product_version_id
 from app_private.products p join app_private.product_versions v on v.product_id=p.product_id and v.version=p.current_version where p.status='Published' order by p.product_id limit 1;
insert into app_private.users(user_id,email,full_name,password_hash,customer_capability,active)
 select actor,actor||'@example.invalid','Synthetic notification owner','not-a-login',true,false from notice_test_ids
 union all select other_actor,other_actor||'@example.invalid','Synthetic other recipient','not-a-login',true,false from notice_test_ids;
insert into app_private.design_requests(design_request_id,customer_id,product_id,product_version_id,requirements)
 select request,actor,product_id,product_version_id,'Synthetic notification SQL test request' from notice_test_ids;
insert into app_private.outbox_events(outbox_event_id,source_module,source_entity_type,source_entity_id,event_type,payload_json)
 select event,'MFG-05','DesignRequest',request,'DesignRequestSubmitted',jsonb_build_object('request_id',request) from notice_test_ids;
insert into app_private.notifications(notification_id,recipient_user_id,source_event_id,type,title,body,target_route,created_at,read_at)
 select notice,actor,event,'SyntheticTest','Synthetic notice','No payment or order','/design-requests/'||request,now()-interval '2 days',now()-interval '1 day' from notice_test_ids;
grant select on notice_test_ids to weavelink_notifications;
select set_config('app.notice_user',actor::text,true),set_config('app.notice_capability','Customer',true) from notice_test_ids;
set local role weavelink_notifications;
do $$ declare before_read timestamptz; after_read timestamptz; begin
 if (select count(*) from app_private.notifications)<>1 or (select count(*) from app_private.design_requests)<>1 then raise exception 'Recipient/target RLS failed'; end if;
 select read_at into before_read from app_private.notifications where notification_id=(select notice from notice_test_ids);
 update app_private.notifications set read_at=coalesce(read_at,now()) where notification_id=(select notice from notice_test_ids) returning read_at into after_read;
 if after_read is distinct from before_read then raise exception 'Repeated mark-read changed evidence'; end if;
 begin
  update app_private.notifications set title='Forged title' where notification_id=(select notice from notice_test_ids);
  raise exception 'Notification content writable';
 exception when insufficient_privilege then null; end;
end $$;
select set_config('app.notice_user',other_actor::text,true) from notice_test_ids;
do $$ begin
 if exists(select 1 from app_private.notifications) or exists(select 1 from app_private.design_requests) then raise exception 'Foreign recipient or target exposed'; end if;
end $$;
select set_config('app.notice_capability','Sales',true);
do $$ begin if exists(select 1 from app_private.design_requests) then raise exception 'Sales inherited Admin target'; end if; end $$;
select set_config('app.notice_capability','SalesAdmin',true);
do $$ begin
 if not exists(select 1 from app_private.design_requests where design_request_id=(select request from notice_test_ids)) then raise exception 'Admin target unavailable'; end if;
 if exists(select 1 from app_private.notifications) then raise exception 'Admin bypassed recipient ownership'; end if;
end $$;
reset role;
do $$ begin if has_table_privilege('anon','app_private.notifications','SELECT') or has_table_privilege('authenticated','app_private.notifications','SELECT') then raise exception 'Notification Data API exposed'; end if; end $$;
rollback;
