-- Rollback-only: the Sales Admin adds a lead for a new email, which creates an unactivated customer account.
begin;
do $$
declare admin uuid; sales_user uuid; tok text := repeat('b',64); k uuid := gen_random_uuid(); body jsonb; result jsonb; card jsonb; target jsonb;
begin
  select user_id into admin from app_private.staff_accounts where 'SalesAdmin'=any(roles) and status='Active' limit 1;
  select user_id into sales_user from app_private.staff_accounts where 'Sales'=any(roles) and status='Active' limit 1;
  insert into app_private.sessions(user_id,token_hash,idle_expires_at,absolute_expires_at,created_at) values(admin,'Staff:'||tok,now()+interval '10 minutes',now()+interval '1 hour',now());
  body := jsonb_build_object('customer_email','new.lead@example.invalid','customer_name','Synthetic lead','customer_model','Individual','fields',
    jsonb_build_object('source','Zalo','requirement_summary','120 polo shirts with a logo','contact_phone','0900000000','sales_user_id',sales_user));
  set local role weavelink_auth;
  result := app_private.sales_add_lead(tok,body,k);
  assert result->>'send_invite'='true' and result->>'owner_staff_id' is not null, result::text;
  assert app_private.sales_add_lead(tok,body,k)->>'send_invite'='false', 'a replay must not send again';
  target := app_private.sales_invite_target(tok,(result->>'consultation_id')::uuid,'corrected.lead@example.invalid');
  assert target->>'changed'='true', target::text;
  assert not exists(select 1 from jsonb_array_elements(app_private.staff_customer_directory(tok)) x where x->>'id'=result->>'customer_user_id'), 'unactivated account must not be listed';
  reset role;
  select c.record into card from app_private.staff_accounts a cross join lateral app_private.sales_case_cards(a.user_id,'SalesAdmin',a.staff_account_id,true) c
    where a.user_id=admin and c.record->>'consultation_id'=result->>'consultation_id';
  assert card->>'account_pending'='true' and card->>'phone'='0900000000', coalesce(card::text,'no card');
end $$;
select 'ok' as result;
rollback;
