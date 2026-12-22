-- Orders above the product capacity: the customer asks Dony for a price, the Sales Admin answers, the price is valid 7 days
-- and the customer orders at exactly that price (owner decisions 2026-12-21). Automatic web quotes keep their 30 minutes.
create table app_private.quote_requests (
  quote_request_id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references app_private.users(user_id),
  design_id uuid not null references app_private.designs(design_id),
  design_version_id uuid not null references app_private.design_versions(design_version_id),
  product_version_id uuid not null references app_private.product_versions(product_version_id),
  request_json jsonb not null,
  product_name text not null,
  quantity integer not null check(quantity>0),
  buyer_type text not null,
  buyer_name text not null,
  total_vnd bigint check(total_vnd between 100000 and 9999999999),
  priced_by uuid references app_private.staff_accounts(staff_account_id),
  priced_at timestamptz,
  valid_until timestamptz,
  created_at timestamptz not null default now()
);
create index quote_requests_customer on app_private.quote_requests(customer_id,created_at desc);
alter table app_private.quote_requests enable row level security;
revoke all on app_private.quote_requests from public,anon,authenticated,service_role;
-- The customer's role cannot write a price.
grant select, insert(customer_id,design_id,design_version_id,product_version_id,request_json,product_name,quantity,buyer_type,buyer_name) on app_private.quote_requests to weavelink_orders;
create policy quote_request_owner on app_private.quote_requests to weavelink_orders
  using(customer_id=nullif(current_setting('app.order_actor',true),'')::uuid) with check(customer_id=nullif(current_setting('app.order_actor',true),'')::uuid);

alter table app_private.order_quotes add column quote_request_id uuid references app_private.quote_requests(quote_request_id);

-- A request is the customer's contact with Sales, so it opens a lead the same way a first order does.
create trigger quote_request_ensures_lead after insert on app_private.quote_requests for each row execute function app_private.order_ensures_lead();

create or replace function app_private.staff_quote_requests(p_token text) returns jsonb
language plpgsql security definer set search_path='' as $$
declare ident record; staff uuid;
begin
  select * into ident from app_private.resolve_session(p_token,'Staff');
  if ident.user_id is null then raise exception 'AUTHENTICATION_REQUIRED' using errcode='28000'; end if;
  select staff_account_id into staff from app_private.staff_accounts where user_id=ident.user_id and roles && array['Sales','SalesAdmin']::text[] and status='Active';
  if staff is null or ident.capability not in ('Sales','SalesAdmin') then raise exception 'FORBIDDEN' using errcode='42501'; end if;
  return jsonb_build_object('can_price',ident.capability='SalesAdmin','requests',coalesce((select jsonb_agg(x.j order by x.created_at desc) from (
    select r.created_at, jsonb_build_object('quote_request_id',r.quote_request_id,'reference','QR-'||upper(left(r.quote_request_id::text,8)),
      'consultation_id',c.consultation_id,'customer_name',r.buyer_name,'customer_model',r.buyer_type,'product',r.product_name,'quantity',r.quantity,
      'sizes',r.request_json->'size_quantities','phone',coalesce(r.request_json->>'contact_phone',r.request_json->>'phone'),
      'total_vnd',r.total_vnd,'valid_until',r.valid_until,'created_at',r.created_at,'owner_name',u.full_name,
      'status',case when r.total_vnd is null then 'Requested' when r.valid_until<=now() then 'Expired' else 'Quoted' end) j
    from app_private.quote_requests r
    left join lateral (select s.consultation_id,s.owner_staff_id from app_private.sales_consultations s
      where s.consultation_id=app_private.order_lead(r.customer_id,r.created_at)) c on true
    left join app_private.staff_accounts a on a.staff_account_id=c.owner_staff_id
    left join app_private.users u on u.user_id=a.user_id
    where (ident.capability='SalesAdmin' or c.owner_staff_id=staff)
      and not exists(select 1 from app_private.order_quotes q where q.quote_request_id=r.quote_request_id and q.consumed_at is not null)
    order by r.created_at desc limit 200) x),'[]'::jsonb));
end $$;

create or replace function app_private.staff_price_quote(p_token text,p_id uuid,p_total bigint) returns jsonb
language plpgsql security definer set search_path='' as $$
declare ident record; staff uuid; r app_private.quote_requests;
begin
  select * into ident from app_private.resolve_session(p_token,'Staff');
  if ident.user_id is null then raise exception 'AUTHENTICATION_REQUIRED' using errcode='28000'; end if;
  select staff_account_id into staff from app_private.staff_accounts where user_id=ident.user_id and 'SalesAdmin'=any(roles) and status='Active';
  if staff is null or ident.capability<>'SalesAdmin' then raise exception 'FORBIDDEN' using errcode='42501'; end if;
  if p_total is null or p_total not between 100000 and 9999999999 then raise exception 'INVALID_PRICE' using errcode='22023'; end if;
  select * into r from app_private.quote_requests where quote_request_id=p_id for update;
  if not found then raise exception 'NOT_FOUND' using errcode='P0002'; end if;
  if exists(select 1 from app_private.order_quotes q where q.quote_request_id=p_id and q.consumed_at is not null) then raise exception 'ALREADY_ORDERED' using errcode='23514'; end if;
  update app_private.quote_requests set total_vnd=p_total,priced_by=staff,priced_at=now(),valid_until=now()+interval '7 days' where quote_request_id=p_id returning * into r;
  return jsonb_build_object('quote_request_id',r.quote_request_id,'total_vnd',r.total_vnd,'valid_until',r.valid_until);
end $$;
revoke all on function app_private.staff_quote_requests(text) from public,anon,authenticated,service_role;
revoke all on function app_private.staff_price_quote(text,uuid,bigint) from public,anon,authenticated,service_role;
grant execute on function app_private.staff_quote_requests(text) to weavelink_auth;
grant execute on function app_private.staff_price_quote(text,uuid,bigint) to weavelink_auth;
