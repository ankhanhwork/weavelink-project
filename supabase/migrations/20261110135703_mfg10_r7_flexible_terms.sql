-- R7-2 (MFG-10 US-1, FR-001..003, BR-001/002; S31/S32; data/04-data-model.md quotes.merge_*, flexible_preferences, production_readiness).
-- Quotes and orders snapshot the customer's standard/flexible choice; the discount applies to merchandise only.
alter table app_private.order_quotes
  add column merge_opt_in boolean not null default false,
  add column merge_discount_vnd bigint not null default 0 check(merge_discount_vnd between 0 and 250000),
  add column merge_policy_version text,
  add column replaces_quote_id uuid unique references app_private.order_quotes(quote_id),
  add constraint order_quotes_merge_snapshot check(merge_opt_in = (merge_policy_version is not null) and (merge_opt_in or merge_discount_vnd=0));

alter table app_private.orders
  add column merge_opt_in boolean not null default false,
  add column merge_discount_vnd bigint not null default 0 check(merge_discount_vnd between 0 and 250000),
  add column merge_policy_version text,
  add constraint orders_merge_snapshot check(merge_opt_in = (merge_policy_version is not null) and (merge_opt_in or merge_discount_vnd=0)),
  drop constraint orders_total_with_design_fee_check,
  add constraint orders_total_with_design_fee_check check(total_vnd = merchandise_subtotal_vnd - merge_discount_vnd + shipping_vnd + tax_vnd + design_fee_vnd);

-- FR-002/003: explicit consent record on S31; one choice per replacement quote, never edited.
create table app_private.flexible_preferences (
  flexible_preference_id uuid primary key default gen_random_uuid(),
  quote_id uuid not null unique references app_private.order_quotes(quote_id),
  merge_opt_in boolean not null,
  accepted_policy_version text,
  accepted_at timestamptz,
  incentive_vnd bigint not null check(incentive_vnd between 0 and 250000),
  created_at timestamptz not null default now(),
  check(merge_opt_in = (accepted_policy_version is not null and accepted_at is not null) and (merge_opt_in or incentive_vnd=0))
);

-- BR-002 / §5.3: frozen readiness calendar, recorded once when the last gate (verified deposit) passes.
create table app_private.production_readiness (
  production_readiness_id uuid primary key default gen_random_uuid(),
  order_id uuid not null unique references app_private.orders(order_id),
  production_ready_at timestamptz not null,
  readiness_day_1 date not null,
  last_waiting_date date not null,
  wait_end_exclusive_at timestamptz not null,
  production_window_first_date date not null,
  earliest_completion_date date not null,
  production_due_date date not null,
  production_due_end_exclusive_at timestamptz not null,
  calendar_version text not null,
  waiting_workdays integer not null check(waiting_workdays=7),
  production_window_min_workdays integer not null check(production_window_min_workdays=8),
  production_window_max_workdays integer not null check(production_window_max_workdays=14),
  created_at timestamptz not null default now(),
  check(readiness_day_1<=last_waiting_date and last_waiting_date<production_window_first_date and earliest_completion_date<=production_due_date)
);

do $$ declare t text; begin
 foreach t in array array['flexible_preferences','production_readiness'] loop
  execute format('alter table app_private.%I enable row level security',t);
  execute format('revoke all on app_private.%I from public,anon,authenticated,service_role',t);
 end loop;
end $$;
grant select,insert on app_private.flexible_preferences,app_private.production_readiness to weavelink_orders;
create policy flexible_preference_owner on app_private.flexible_preferences to weavelink_orders
  using(exists(select 1 from app_private.order_quotes q where q.quote_id=flexible_preferences.quote_id and q.customer_id=nullif(current_setting('app.order_actor',true),'')::uuid))
  with check(exists(select 1 from app_private.order_quotes q where q.quote_id=flexible_preferences.quote_id and q.customer_id=nullif(current_setting('app.order_actor',true),'')::uuid));
-- Readiness is visible wherever the order is visible (owner, Sales Admin, assigned Sales); only the owner's deposit settlement writes it.
create policy production_readiness_read on app_private.production_readiness for select to weavelink_orders
  using(exists(select 1 from app_private.orders o where o.order_id=production_readiness.order_id));
create policy production_readiness_write on app_private.production_readiness for insert to weavelink_orders
  with check(exists(select 1 from app_private.orders o where o.order_id=production_readiness.order_id and o.merge_opt_in and o.status='Confirmed'
    and o.customer_id=nullif(current_setting('app.order_actor',true),'')::uuid));

-- Quote eligibility reads the shared active daily capacity (BR-004).
grant select on app_private.production_capacity_profiles to weavelink_orders;
create policy order_capacity_profiles_read on app_private.production_capacity_profiles for select to weavelink_orders using(active);

-- Keep the design-fee allocation total consistent with the discount-aware total.
create or replace function app_private.allocate_design_fee(p_design_request_id uuid,p_order_id uuid,p_quoted_fee_vnd bigint)
returns bigint language plpgsql security definer set search_path='' as $$
declare actor uuid; request_row record; order_row record; fee bigint:=0;
begin
  actor:=nullif(current_setting('app.order_actor',true),'')::uuid;
  if actor is null or p_quoted_fee_vnd is null or p_quoted_fee_vnd<0 then raise exception 'CUSTOMER_REQUIRED' using errcode='42501'; end if;
  select state,proposal_version,accepted_fee_version,accepted_fee_vnd,fee_order_id into request_row from app_private.design_requests
    where design_request_id=p_design_request_id and customer_id=actor for update;
  if not found or request_row.state<>'Delivered' then raise exception 'DESIGN_REQUEST_UNAVAILABLE' using errcode='42501'; end if;
  select o.total_vnd,d.source_design_request_id into order_row from app_private.orders o join app_private.designs d using(design_id)
    where o.order_id=p_order_id and o.customer_id=actor and d.customer_id=actor;
  if not found or order_row.source_design_request_id is distinct from p_design_request_id then raise exception 'ORDER_LINEAGE_MISMATCH' using errcode='42501'; end if;
  if request_row.fee_order_id is null and request_row.accepted_fee_version=request_row.proposal_version then fee:=coalesce(request_row.accepted_fee_vnd,0); end if;
  if p_quoted_fee_vnd<>fee then raise exception 'DESIGN_FEE_STALE' using errcode='23514'; end if;
  if fee>0 then
    update app_private.design_requests set fee_order_id=p_order_id,fee_allocation_version=accepted_fee_version,version=version+1,updated_at=now()
      where design_request_id=p_design_request_id and fee_order_id is null;
    update app_private.orders set design_fee_vnd=fee,total_vnd=merchandise_subtotal_vnd-merge_discount_vnd+shipping_vnd+tax_vnd+fee
      where order_id=p_order_id and customer_id=actor;
  end if;
  return fee;
end $$;
