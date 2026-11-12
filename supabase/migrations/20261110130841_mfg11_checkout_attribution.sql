-- Pending owner-coordinated application. No business-table changes or deletion grants.
-- Customer order operations set app.order_actor; they do not set app.order_role.
alter policy analytics_journey_order_read on app_private.analytics_journeys
 using((current_setting('app.order_role',true)='SalesAdmin' and nullif(current_setting('app.order_actor',true),'') is not null)
 or customer_id=nullif(current_setting('app.order_actor',true),'')::uuid);
create table app_private.analytics_checkouts (
 journey_id uuid primary key references app_private.analytics_journeys(journey_id),
 design_id uuid not null references app_private.designs(design_id),
 occurred_at timestamptz not null default statement_timestamp()
);
create table app_private.analytics_quote_attribution (
 quote_id uuid primary key references app_private.order_quotes(quote_id),
 journey_id uuid not null references app_private.analytics_checkouts(journey_id),
 occurred_at timestamptz not null default statement_timestamp()
);
create index analytics_quote_attribution_journey on app_private.analytics_quote_attribution(journey_id);
create table app_private.analytics_order_attribution (
 order_id uuid primary key references app_private.orders(order_id),
 journey_id uuid not null references app_private.analytics_checkouts(journey_id),
 quote_id uuid not null unique references app_private.analytics_quote_attribution(quote_id),
 occurred_at timestamptz not null default statement_timestamp()
);
create index analytics_order_attribution_journey on app_private.analytics_order_attribution(journey_id);
alter table app_private.analytics_checkouts enable row level security;
alter table app_private.analytics_checkouts force row level security;
alter table app_private.analytics_quote_attribution enable row level security;
alter table app_private.analytics_quote_attribution force row level security;
alter table app_private.analytics_order_attribution enable row level security;
alter table app_private.analytics_order_attribution force row level security;
revoke all on app_private.analytics_checkouts,app_private.analytics_quote_attribution,app_private.analytics_order_attribution from public,anon,authenticated,service_role;
grant select on app_private.analytics_checkouts to weavelink_design,weavelink_orders;
grant insert(journey_id,design_id) on app_private.analytics_checkouts to weavelink_design;
grant select on app_private.analytics_quote_attribution,app_private.analytics_order_attribution to weavelink_orders;
grant insert(quote_id,journey_id) on app_private.analytics_quote_attribution to weavelink_orders;
grant insert(order_id,journey_id,quote_id) on app_private.analytics_order_attribution to weavelink_orders;
create policy analytics_checkout_design_read on app_private.analytics_checkouts for select to weavelink_design
 using(exists(select 1 from app_private.analytics_journeys j where j.journey_id=analytics_checkouts.journey_id));
create policy analytics_checkout_design_create on app_private.analytics_checkouts for insert to weavelink_design
 with check(exists(select 1 from app_private.analytics_journeys j join app_private.designs d on d.product_id=j.product_id and d.customer_id=j.customer_id
 where j.journey_id=analytics_checkouts.journey_id and d.design_id=analytics_checkouts.design_id and d.status in ('Saved','Delivered')
 and ((j.template='existing_design_checkout' and j.origin_design_id=d.design_id) or
  (j.template='self_design' and exists(select 1 from app_private.analytics_design_attribution a where a.design_id=d.design_id and a.journey_id=j.journey_id)))
 and j.customer_id=nullif(current_setting('app.design_customer',true),'')::uuid));
create policy analytics_checkout_order_read on app_private.analytics_checkouts for select to weavelink_orders
 using(exists(select 1 from app_private.analytics_journeys j where j.journey_id=analytics_checkouts.journey_id));
create policy analytics_quote_read on app_private.analytics_quote_attribution for select to weavelink_orders
 using(exists(select 1 from app_private.analytics_journeys j where j.journey_id=analytics_quote_attribution.journey_id));
create policy analytics_quote_create on app_private.analytics_quote_attribution for insert to weavelink_orders
 with check(exists(select 1 from app_private.analytics_checkouts c join app_private.analytics_journeys j using(journey_id)
 join app_private.order_quotes q on q.design_id=c.design_id and q.customer_id=j.customer_id
 where q.quote_id=analytics_quote_attribution.quote_id and c.journey_id=analytics_quote_attribution.journey_id
 and q.quote_purpose='Initial' and q.created_at>=c.occurred_at
 and j.customer_id=nullif(current_setting('app.order_actor',true),'')::uuid));
create policy analytics_order_read on app_private.analytics_order_attribution for select to weavelink_orders
 using(exists(select 1 from app_private.analytics_journeys j where j.journey_id=analytics_order_attribution.journey_id));
create policy analytics_order_create on app_private.analytics_order_attribution for insert to weavelink_orders
 with check(exists(select 1 from app_private.analytics_quote_attribution a join app_private.order_quotes q using(quote_id)
 join app_private.orders o on o.customer_id=q.customer_id and o.design_id=q.design_id and o.design_version_id=q.design_version_id
 where a.quote_id=analytics_order_attribution.quote_id and a.journey_id=analytics_order_attribution.journey_id
 and o.order_id=analytics_order_attribution.order_id and q.consumed_at is not null and o.created_at>=q.created_at
 and o.customer_id=nullif(current_setting('app.order_actor',true),'')::uuid));
