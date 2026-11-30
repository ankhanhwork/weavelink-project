-- Staff plan 1.1 (MFG-08 BR-001, one open lead per Customer; MFG-05 S24 submission): every DesignRequest belongs to
-- exactly one lead. Rollback-only; borrows one existing request for product data and one Customer with an open lead.
begin;
do $$
declare p record; sales uuid; open_cust uuid; open_lead uuid; c_new uuid; c_closed uuid; r1 uuid; r2 uuid; r_old uuid; r_new uuid; old_lead uuid; new_lead uuid; n int;
  req text := 'Synthetic requirement for lead linking test, long enough.';
begin
  select product_id,product_version_id into p from app_private.design_requests limit 1;
  select customer_id,consultation_id into open_cust,open_lead from app_private.sales_consultations where pipeline_stage not in ('CLOSED_WON','CLOSED_LOST') limit 1;
  select staff_account_id into sales from app_private.staff_accounts where role='Sales' and status='Active' limit 1;
  if p is null or open_cust is null or sales is null then raise exception 'Fixture missing: request product, Customer with an open lead or active Sales'; end if;

  -- Case 1: a new Customer gets one Lead In lead, Unclassified; a second request reuses it.
  insert into app_private.users(email,full_name,customer_capability) values('lead-link-new@example.invalid','Synthetic New Customer',true) returning user_id into c_new;
  insert into app_private.design_requests(customer_id,product_id,product_version_id,requirements) values(c_new,p.product_id,p.product_version_id,req) returning design_request_id into r1;
  insert into app_private.design_requests(customer_id,product_id,product_version_id,requirements) values(c_new,p.product_id,p.product_version_id,req) returning design_request_id into r2;
  select count(*) into n from app_private.sales_consultations where customer_id=c_new;
  if n<>1 then raise exception 'New Customer must get exactly one lead, got %',n; end if;
  if exists(select 1 from app_private.sales_consultations where customer_id=c_new and (pipeline_stage<>'LEAD_IN' or customer_model is not null or owner_staff_id is not null)) then raise exception 'New lead must be Lead In, Unclassified and unowned'; end if;
  if (select count(distinct consultation_id) from app_private.design_requests where design_request_id in (r1,r2))<>1
    or exists(select 1 from app_private.design_requests where design_request_id in (r1,r2) and consultation_id is null) then raise exception 'Both requests must share the new lead'; end if;

  -- Case 2: a Customer with an open lead keeps that lead; no new lead is created.
  select count(*) into n from app_private.sales_consultations where customer_id=open_cust;
  insert into app_private.design_requests(customer_id,product_id,product_version_id,requirements) values(open_cust,p.product_id,p.product_version_id,req) returning design_request_id into r1;
  if (select consultation_id from app_private.design_requests where design_request_id=r1)<>open_lead then raise exception 'Request must join the open lead'; end if;
  if (select count(*) from app_private.sales_consultations where customer_id=open_cust)<>n then raise exception 'No extra lead for a Customer with an open lead'; end if;

  -- Case 3: after the only lead closes, a new request opens a new lead; the old request stays on the old lead.
  insert into app_private.users(email,full_name,customer_capability) values('lead-link-closed@example.invalid','Synthetic Returning Customer',true) returning user_id into c_closed;
  insert into app_private.design_requests(customer_id,product_id,product_version_id,requirements) values(c_closed,p.product_id,p.product_version_id,req) returning design_request_id into r_old;
  select consultation_id into old_lead from app_private.design_requests where design_request_id=r_old;
  update app_private.sales_consultations set pipeline_stage='CLOSED_LOST',owner_staff_id=sales,lost_reason='Duplicate',version=version+1 where consultation_id=old_lead;
  insert into app_private.design_requests(customer_id,product_id,product_version_id,requirements) values(c_closed,p.product_id,p.product_version_id,req) returning design_request_id into r_new;
  select consultation_id into new_lead from app_private.design_requests where design_request_id=r_new;
  if new_lead is null or new_lead=old_lead then raise exception 'A closed lead must not receive new requests'; end if;
  if (select consultation_id from app_private.design_requests where design_request_id=r_old)<>old_lead then raise exception 'Old request must stay on the old lead'; end if;
  if exists(select 1 from app_private.design_requests where consultation_id=new_lead and design_request_id=r_old) then raise exception 'Old request leaked into the new lead'; end if;

  -- The link is set once: moving a request to another lead or to another Customer's lead is rejected.
  begin update app_private.design_requests set consultation_id=new_lead,version=version+1 where design_request_id=r_old; raise exception 'Lead link must be immutable';
  exception when check_violation then null; end;
  begin insert into app_private.design_requests(customer_id,product_id,product_version_id,requirements,consultation_id) values(c_new,p.product_id,p.product_version_id,req,open_lead); raise exception 'Foreign lead must be rejected';
  exception when check_violation then null; end;

  -- Existing data: every request is linked to a lead of its own Customer.
  if exists(select 1 from app_private.design_requests r left join app_private.sales_consultations c on c.consultation_id=r.consultation_id where c.consultation_id is null or c.customer_id<>r.customer_id) then
    raise exception 'Every request must be linked to a lead of its own Customer';
  end if;
end $$;
select 'PASS' result;
rollback;
