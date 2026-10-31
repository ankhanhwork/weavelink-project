-- Isolated SQL/RLS contract checks; no login or Storage/AI execution. Always rollback.
begin;
create temporary table request_test_ids as select gen_random_uuid() as actor,gen_random_uuid() as other_actor,gen_random_uuid() as admin,
 gen_random_uuid() as request,gen_random_uuid() as asset,gen_random_uuid() as event,
 p.product_id,v.product_version_id from app_private.products p join app_private.product_versions v on v.product_id=p.product_id and v.version=p.current_version where p.status='Published' order by p.product_id limit 1;
do $$ begin if not exists(select 1 from request_test_ids) then raise exception 'Published fixture missing'; end if; end $$;
insert into app_private.users(user_id,email,full_name,password_hash,customer_capability,active)
 select actor,actor||'@example.invalid','Synthetic request owner','not-a-login',true,false from request_test_ids
 union all select other_actor,other_actor||'@example.invalid','Synthetic foreign owner','not-a-login',true,false from request_test_ids
 union all select admin,admin||'@example.invalid','Synthetic request admin','not-a-login',false,false from request_test_ids;
insert into app_private.staff_accounts(user_id,role,status) select admin,'SalesAdmin','Active' from request_test_ids;
insert into app_private.assets(asset_id,owner_user_id,ownership,mime_type,scan_status,storage_key,size_bytes) select asset,actor,'User','PNG','Safe','design-images/'||asset||'.png',100 from request_test_ids;
grant select on request_test_ids to weavelink_design,weavelink_design_admin;
select set_config('app.design_customer',actor::text,true) from request_test_ids;
set local role weavelink_design;
insert into app_private.design_requests(design_request_id,customer_id,product_id,product_version_id,requirements)
 select request,actor,product_id,product_version_id,'Synthetic request SQL contract check' from request_test_ids;
insert into app_private.design_request_assets(design_request_id,asset_id,display_order) select request,asset,0 from request_test_ids;
insert into app_private.outbox_events(outbox_event_id,source_module,source_entity_type,source_entity_id,event_type,payload_json)
 select event,'MFG-05','DesignRequest',request,'DesignRequestSubmitted',jsonb_build_object('request_id',request) from request_test_ids;
insert into app_private.notifications(recipient_user_id,source_event_id,type,title,body,target_route)
 select admin,event,'DesignRequestSubmitted','Design request submitted','Synthetic notification','/admin/design-requests?request_id='||request from request_test_ids;
do $$ begin
 if not exists(select 1 from app_private.design_requests where fee_vnd is null and state='Submitted' and version=1 and assignee_staff_id is null) then raise exception 'Invalid submission snapshot'; end if;
 begin
   insert into app_private.design_requests(customer_id,product_id,product_version_id,requirements,fee_vnd)
    select actor,product_id,product_version_id,'Synthetic invalid fee attempt',0 from request_test_ids;
   raise exception 'Client fee accepted';
 exception when insufficient_privilege or check_violation then null; end;
 begin
   insert into app_private.design_requests(customer_id,product_id,product_version_id,requirements,requested_deadline)
    select actor,product_id,product_version_id,'Synthetic invalid deadline attempt',(now() at time zone 'Asia/Ho_Chi_Minh')::date+2 from request_test_ids;
   raise exception 'Invalid deadline accepted';
 exception when check_violation then null; end;
end $$;
select set_config('app.design_customer',other_actor::text,true) from request_test_ids;
do $$ begin
 if exists(select 1 from app_private.design_requests) or exists(select 1 from app_private.design_request_assets) then raise exception 'Foreign request leaked'; end if;
end $$;
select set_config('app.design_customer',actor::text,true) from request_test_ids;
-- A repeated cancellation can still lock the terminal owned row and return its result.
select state from app_private.design_requests where design_request_id=(select request from request_test_ids) for update;
update app_private.design_requests set state='Cancelled',version=version+1 where design_request_id=(select request from request_test_ids);
do $$ begin
 if not exists(select 1 from app_private.design_requests where state='Cancelled' for update) then raise exception 'Cancelled replay invisible'; end if;
 begin
  update app_private.design_requests set state='Cancelled',version=version+1 where design_request_id=(select request from request_test_ids);
  raise exception 'Terminal mutation accepted';
 exception when check_violation then null; end;
end $$;
reset role;
do $$ begin
 begin
  update app_private.design_requests set requirements='Changed original request content',version=version+1 where design_request_id=(select request from request_test_ids);
  raise exception 'Original request overwritten';
 exception when check_violation then null; end;
 begin
  update app_private.design_request_assets set display_order=1 where design_request_id=(select request from request_test_ids);
  raise exception 'Original reference overwritten';
 exception when check_violation then null; end;
end $$;
select set_config('app.design_admin',admin::text,true) from request_test_ids;
set local role weavelink_design_admin;
do $$ begin
 if not exists(select 1 from app_private.design_requests where design_request_id=(select request from request_test_ids)) or not exists(select 1 from app_private.notifications where recipient_user_id=(select admin from request_test_ids)) then raise exception 'Admin triage or notice missing'; end if;
end $$;
reset role;
do $$ begin
 if has_table_privilege('anon','app_private.design_requests','SELECT') or has_table_privilege('authenticated','app_private.design_requests','SELECT') then raise exception 'Request Data API exposed'; end if;
end $$;
rollback;
