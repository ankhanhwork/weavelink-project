-- Owner decision 2026-12-21: a design request also carries the Customer's contact email (required on new requests).
-- The Sales Pipeline card shows it, and the order form pre-fills from it. Older requests keep a null email and fall back
-- to the order's or the account's address. Additive: nothing existing is rewritten.
alter table app_private.design_requests
  add column contact_email text check (contact_email is null or (char_length(contact_email) between 3 and 254 and contact_email like '%_@_%._%'));

do $$
declare def text; patched text;
begin
  -- Lead detail: expose the request's email next to its phone.
  def := pg_get_functiondef('app_private.sales_lead_detail(text,uuid)'::regprocedure);
  patched := replace(def, $a$'contact_phone',r.contact_phone,$a$, $b$'contact_phone',r.contact_phone,'contact_email',r.contact_email,$b$);
  if patched = def then raise exception 'sales_lead_detail anchor not found'; end if;
  execute patched;

  -- Card: an order's own email first, then the newest request's, then the account's.
  def := pg_get_functiondef('app_private.sales_case_cards(uuid,text,uuid,boolean)'::regprocedure);
  patched := replace(def, $a$'email',coalesce(o.contact_email,u.email),$a$,
    $b$'email',coalesce(o.contact_email,(select r.contact_email from app_private.design_requests r where r.consultation_id=k.lead_id and r.contact_email is not null order by r.created_at desc limit 1),u.email),$b$);
  if patched = def then raise exception 'sales_case_cards anchor not found'; end if;
  execute patched;

  -- Add lead: also offer customers that only ever ordered directly, with their email so two people with one name can be told apart.
  def := pg_get_functiondef('app_private.sales_pipeline(text,text,jsonb,uuid)'::regprocedure);
  patched := replace(def,
    $a$select distinct u.user_id,u.full_name from app_private.users u join app_private.design_requests r on r.customer_id=u.user_id where u.active and not exists($a$,
    $b$select u.user_id,u.full_name,u.email from app_private.users u where u.active and u.customer_capability and (exists(select 1 from app_private.design_requests r where r.customer_id=u.user_id) or exists(select 1 from app_private.orders o where o.customer_id=u.user_id)) and not exists($b$);
  if patched = def then raise exception 'sales_pipeline anchor not found'; end if;
  execute patched;
end $$;
