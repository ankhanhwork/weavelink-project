-- The case page lists every price a customer was given: website quotes, and each price Dony sent for a large order.
create table app_private.quote_request_prices (
  price_id uuid primary key default gen_random_uuid(),
  quote_request_id uuid not null references app_private.quote_requests(quote_request_id) on delete cascade,
  total_vnd bigint not null,
  priced_at timestamptz not null,
  valid_until timestamptz
);
alter table app_private.quote_request_prices enable row level security;
revoke all on app_private.quote_request_prices from public,anon,authenticated,service_role;
create index quote_request_prices_request on app_private.quote_request_prices(quote_request_id,priced_at desc);

create function app_private.keep_quote_price() returns trigger language plpgsql security definer set search_path='' as $$
begin
  if new.total_vnd is not null and new.priced_at is distinct from old.priced_at then
    insert into app_private.quote_request_prices(quote_request_id,total_vnd,priced_at,valid_until) values(new.quote_request_id,new.total_vnd,new.priced_at,new.valid_until);
  end if;
  return new;
end $$;
revoke all on function app_private.keep_quote_price() from public,anon,authenticated,service_role;
create trigger keep_quote_price after update on app_private.quote_requests for each row execute function app_private.keep_quote_price();

insert into app_private.quote_request_prices(quote_request_id,total_vnd,priced_at,valid_until)
  select quote_request_id,total_vnd,coalesce(priced_at,created_at),valid_until from app_private.quote_requests where total_vnd is not null;

create function app_private.sales_quote_history(p_token text,p_id uuid)
returns jsonb language plpgsql security definer set search_path='' as $$
declare ident record; staff uuid; c app_private.sales_consultations;
begin
  select * into ident from app_private.resolve_session(p_token,'Staff');
  if ident.user_id is null then raise exception 'AUTHENTICATION_REQUIRED' using errcode='28000'; end if;
  select staff_account_id into staff from app_private.staff_accounts where user_id=ident.user_id and roles && array['Sales','SalesAdmin']::text[] and status='Active';
  if not found or ident.capability not in ('Sales','SalesAdmin') then raise exception 'FORBIDDEN' using errcode='42501'; end if;
  select * into c from app_private.sales_consultations where consultation_id=p_id;
  if not found or (ident.capability='Sales' and (c.owner_staff_id is distinct from staff or c.pipeline_stage='LEAD_IN')) then raise exception 'NOT_FOUND' using errcode='P0002'; end if;
  return jsonb_build_object('versions',coalesce((select jsonb_agg(x.j order by x.at desc) from (
    select q.created_at as at, jsonb_build_object('key',q.quote_id,'kind','website','at',q.created_at,'product',v.name,
      'quantity',(select sum(value::int) from jsonb_each_text(q.request_json->'size_quantities')),
      'subtotal_vnd',q.merchandise_subtotal_vnd,'shipping_vnd',q.shipping_vnd,'total_vnd',q.total_vnd,'valid_until',q.expires_at,
      'status',case when q.consumed_at is not null then 'Ordered' when exists(select 1 from app_private.order_quotes n where n.replaces_quote_id=q.quote_id) then 'Replaced' when q.expires_at<now() then 'Expired' else 'Valid' end,
      'order_number',o.order_number) as j
    from app_private.order_quotes q
    -- An order is written in the same transaction that consumes its quote.
    left join app_private.orders o on o.customer_id=q.customer_id and o.created_at=q.consumed_at
    left join app_private.product_versions v on v.product_version_id=q.product_version_id
    where app_private.order_lead(q.customer_id,q.created_at)=p_id
    union all
    select h.priced_at, jsonb_build_object('key',h.price_id,'kind','dony','at',h.priced_at,'product',r.product_name,'quantity',r.quantity,
      'subtotal_vnd',null,'shipping_vnd',null,'total_vnd',h.total_vnd,'valid_until',h.valid_until,
      'status',case when h.priced_at<r.priced_at then 'Replaced' when h.valid_until<now() then 'Expired' else 'Valid' end,'order_number',null)
    from app_private.quote_request_prices h join app_private.quote_requests r using(quote_request_id)
    where app_private.order_lead(r.customer_id,r.created_at)=p_id
    union all
    select r.created_at, jsonb_build_object('key',r.quote_request_id,'kind','dony','at',r.created_at,'product',r.product_name,'quantity',r.quantity,
      'subtotal_vnd',null,'shipping_vnd',null,'total_vnd',null,'valid_until',null,'status','Waiting','order_number',null)
    from app_private.quote_requests r where r.total_vnd is null and app_private.order_lead(r.customer_id,r.created_at)=p_id
  ) x),'[]'::jsonb));
end $$;
revoke all on function app_private.sales_quote_history(text,uuid) from public,anon,authenticated,service_role;
grant execute on function app_private.sales_quote_history(text,uuid) to weavelink_auth;
