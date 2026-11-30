-- Staff plan 1.4 (S27 §3.11 D-04): committed_due_at is an absolute future time, set only on an assigned request,
-- and later state changes keep it. Rollback-only; borrows one product and one active Sales.
begin;
do $$
declare p record; sales uuid; c uuid; r uuid;
begin
  select product_id,product_version_id into p from app_private.design_requests limit 1;
  select staff_account_id into sales from app_private.staff_accounts where 'Sales'=any(roles) and status='Active' limit 1;
  if p is null or sales is null then raise exception 'Fixture missing: request product or active Sales'; end if;
  insert into app_private.users(email,full_name,customer_capability) values('committed-due@example.invalid','Synthetic Due Customer',true) returning user_id into c;
  insert into app_private.design_requests(customer_id,product_id,product_version_id,requirements) values(c,p.product_id,p.product_version_id,'Synthetic requirement for committed due test.') returning design_request_id into r;

  -- Not yet eligible (Submitted/Approved without owner): no commitment.
  begin update app_private.design_requests set committed_due_at=now()+interval '3 days',version=version+1 where design_request_id=r; raise exception 'Due must wait for assignment';
  exception when check_violation then null; end;
  update app_private.design_requests set state='Assigned',complexity='Simple',rationale='x',fee_vnd=0,assignee_staff_id=sales,version=version+1 where design_request_id=r;
  if (select committed_due_at from app_private.design_requests where design_request_id=r) is not null then raise exception 'Assignment must not invent a due date'; end if;

  -- Past, now and clearing are rejected; a future time is accepted and kept through InProgress.
  begin update app_private.design_requests set committed_due_at=now()-interval '1 minute',version=version+1 where design_request_id=r; raise exception 'Past due must be rejected';
  exception when check_violation then null; end;
  update app_private.design_requests set committed_due_at='2099-01-01T10:00:00+07',version=version+1 where design_request_id=r;
  begin update app_private.design_requests set committed_due_at=null,version=version+1 where design_request_id=r; raise exception 'Due cannot be cleared';
  exception when check_violation then null; end;
  update app_private.design_requests set state='InProgress',version=version+1 where design_request_id=r;
  update app_private.design_requests set committed_due_at='2099-02-01T10:00:00+07',version=version+1 where design_request_id=r;
  if (select committed_due_at from app_private.design_requests where design_request_id=r)<>'2099-02-01T10:00:00+07'::timestamptz then raise exception 'Due change must persist'; end if;
end $$;
select 'PASS' result;
rollback;
