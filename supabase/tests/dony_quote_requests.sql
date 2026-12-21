-- Rollback-only; run after the migration.
begin;
do $$
declare admin uuid; tok text:=repeat('d',64); o record; req uuid; res jsonb;
begin
  select user_id into admin from app_private.staff_accounts where 'SalesAdmin'=any(roles) and status='Active' limit 1;
  insert into app_private.sessions(user_id,token_hash,idle_expires_at,absolute_expires_at,created_at) values(admin,'Staff:'||tok,now()+interval '10 minutes',now()+interval '1 hour',now());
  select customer_id,design_id,design_version_id,product_version_id,buyer_type into o from app_private.orders where design_id is not null order by created_at desc limit 1;
  insert into app_private.quote_requests(customer_id,design_id,design_version_id,product_version_id,request_json,product_name,quantity,buyer_type,buyer_name)
    values(o.customer_id,o.design_id,o.design_version_id,o.product_version_id,'{"size_quantities":{"M":900}}','Test shirt',900,o.buyer_type,'Synthetic buyer') returning quote_request_id into req;
  if not exists(select 1 from app_private.sales_consultations where consultation_id=app_private.order_lead(o.customer_id,now())) then raise exception 'A request must have a lead'; end if;

  res:=app_private.staff_quote_requests(tok);
  if not exists(select 1 from jsonb_array_elements(res->'requests') x where x->>'quote_request_id'=req::text and x->>'status'='Requested') then raise exception 'Requested card missing'; end if;
  begin perform app_private.staff_price_quote(tok,req,5); raise exception 'Tiny price must fail'; exception when sqlstate '22023' then null; end;
  res:=app_private.staff_price_quote(tok,req,45000000);
  if (res->>'valid_until')::timestamptz not between now()+interval '6 days 23 hours' and now()+interval '7 days 1 hour' then raise exception 'Validity must be 7 days'; end if;
  res:=app_private.staff_quote_requests(tok);
  if not exists(select 1 from jsonb_array_elements(res->'requests') x where x->>'quote_request_id'=req::text and x->>'status'='Quoted') then raise exception 'Quoted card missing'; end if;
  if has_column_privilege('weavelink_orders','app_private.quote_requests','total_vnd','insert') or has_table_privilege('weavelink_orders','app_private.quote_requests','update') then raise exception 'Customer role must not price'; end if;
end $$;
rollback;
