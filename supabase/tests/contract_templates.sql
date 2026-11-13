-- R6-3 contract templates. Rollback-only; needs one active Sales Admin and one order.
begin;
do $$
declare admin uuid; cust uuid; tid uuid;
begin
  select user_id into admin from app_private.staff_accounts where role='SalesAdmin' and status='Active' limit 1;
  select customer_id into cust from app_private.orders limit 1;
  if admin is null or cust is null then raise exception 'Fixture missing: Sales Admin or order'; end if;
  if not exists(select 1 from app_private.contract_templates where status='Active') then raise exception 'The seeded standard template must be Active'; end if;
  begin update app_private.contract_templates set status='Active',active_version=null where status='Active'; raise exception 'Active needs a version'; exception when check_violation then null; end;

  perform set_config('app.order_actor',admin::text,true); perform set_config('app.order_role','SalesAdmin',true);
  set local role weavelink_orders;
  insert into app_private.contract_templates(name,created_by_user_id) values('R6-3 test template',admin) returning template_id into tid;
  insert into app_private.contract_template_versions(template_id,version,name,body,created_by_user_id) values(tid,1,'R6-3 test template','Order {{order.id}}',admin);
  begin update app_private.contract_template_versions set body='changed' where template_id=tid; raise exception 'Versions must be immutable'; exception when insufficient_privilege then null; end;
  begin delete from app_private.contract_templates where template_id=tid; raise exception 'Templates must not be deleted'; exception when insufficient_privilege then null; end;
  begin insert into app_private.contract_templates(name) values(' r6-3 TEST template '); raise exception 'Names must be unique'; exception when unique_violation then null; end;
  begin insert into app_private.contract_template_versions(template_id,version,name,body,created_by_user_id) values(tid,2,'x','y',cust); raise exception 'Version author must be the actor'; exception when insufficient_privilege then null; end;

  perform set_config('app.order_actor',cust::text,true); perform set_config('app.order_role','',true);
  if exists(select 1 from app_private.contract_templates) then raise exception 'Customers must not read templates'; end if;
  if app_private.order_source_design_request((select order_id from app_private.orders limit 1)) is not null then raise exception 'Only Sales Admin may read the source request'; end if;
  begin insert into app_private.contract_templates(name) values('x'); raise exception 'Customers must not create templates'; exception when insufficient_privilege then null; end;
  reset role;
end $$;
select 'PASS' result;
rollback;
