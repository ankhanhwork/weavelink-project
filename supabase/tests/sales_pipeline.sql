begin;
do $$
declare admin_id uuid:=gen_random_uuid(); sales_id uuid:=gen_random_uuid(); other_id uuid:=gen_random_uuid(); customer uuid:=gen_random_uuid();
 admin_token text:=encode(gen_random_bytes(32),'hex'); sales_token text:=encode(gen_random_bytes(32),'hex'); other_token text:=encode(gen_random_bytes(32),'hex');
 lead jsonb; assigned jsonb; key uuid:=gen_random_uuid(); body jsonb;
begin
 insert into app_private.users(user_id,email,full_name,password_hash,customer_capability) values
 (admin_id,admin_id||'@example.invalid','Synthetic Admin','synthetic',false),
 (sales_id,sales_id||'@example.invalid','Synthetic Sales','synthetic',false),
 (other_id,other_id||'@example.invalid','Synthetic Other','synthetic',false),
 (customer,customer||'@example.invalid','Synthetic Customer','synthetic',true);
 insert into app_private.staff_accounts(user_id,role,status) values(admin_id,'SalesAdmin','Active'),(sales_id,'Sales','Active'),(other_id,'Sales','Active');
 perform app_private.issue_session(admin_id,admin_token,'Staff');
 perform app_private.issue_session(sales_id,sales_token,'Staff');
 perform app_private.issue_session(other_id,other_token,'Staff');
 lead:=app_private.sales_pipeline(admin_token,'create',jsonb_build_object('customer_id',customer),gen_random_uuid());
 assert lead->>'pipeline_stage'='LEAD_IN';
 assert jsonb_array_length(app_private.sales_pipeline(sales_token,'list')->'leads')=0;
 begin
  perform app_private.sales_pipeline(admin_token,'assign',jsonb_build_object('consultation_id',lead->>'consultation_id','expected_version',1,'sales_user_id',sales_id),gen_random_uuid());
  raise exception 'Unclassified assignment accepted';
 exception when invalid_parameter_value then null; end;
 lead:=app_private.sales_pipeline(admin_token,'classify',jsonb_build_object('consultation_id',lead->>'consultation_id','expected_version',1,'customer_model','BusinessBuyer'),gen_random_uuid());
 body:=jsonb_build_object('consultation_id',lead->>'consultation_id','expected_version',2,'sales_user_id',sales_id);
 assigned:=app_private.sales_pipeline(admin_token,'assign',body,key);
 assert assigned->>'pipeline_stage'='ASSIGNED';
 assert assigned=app_private.sales_pipeline(admin_token,'assign',body,key),'Replay differs';
 assert (select count(*)=1 from app_private.customer_assignments where customer_id=customer and active and sales_user_id=sales_id);
 assert jsonb_array_length(app_private.sales_pipeline(sales_token,'list')->'leads')=1;
 assert jsonb_array_length(app_private.sales_pipeline(other_token,'list')->'leads')=0;
 begin
  perform app_private.sales_pipeline(admin_token,'assign',body,gen_random_uuid());
  raise exception 'Stale version accepted';
 exception when serialization_failure then null; end;
 begin
  perform app_private.sales_pipeline(sales_token,'assign',body,gen_random_uuid());
  raise exception 'Sales mutation accepted';
 exception when insufficient_privilege then null; end;
 lead:=app_private.sales_pipeline(admin_token,'assign',jsonb_build_object('consultation_id',lead->>'consultation_id','expected_version',3,'sales_user_id',other_id),gen_random_uuid());
 assert lead->>'pipeline_stage'='ASSIGNED';
 assert jsonb_array_length(app_private.sales_pipeline(sales_token,'list')->'leads')=0,'Old owner retained access';
 assert (select count(*)=1 from app_private.customer_assignments where customer_id=customer and active and sales_user_id=other_id);
 assert (select count(*)=2 from app_private.sales_assignment_history where consultation_id=(lead->>'consultation_id')::uuid);
 perform set_config('app.sales_role','Sales',true);
 perform set_config('app.sales_actor',(select staff_account_id::text from app_private.staff_accounts where user_id=sales_id),true);
 set local role weavelink_sales;
 assert (select count(*)=0 from app_private.sales_assignment_history),'Old owner can read assignment history';
 reset role;
 perform set_config('app.notice_capability','Sales',true);
 perform set_config('app.notice_user',sales_id::text,true);
 set local role weavelink_notifications;
 assert (select count(*)=0 from app_private.sales_consultations),'Old owner can open notification target';
 reset role;
end $$;
rollback;
