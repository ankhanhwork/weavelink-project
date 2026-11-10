-- MFG-11 §5.3: normalized, immutable attribution. Pending owner-coordinated application.
-- No changes to business tables, no deletion worker, and no guest identifiers.
create table app_private.analytics_journeys (
 journey_id uuid primary key,
 customer_id uuid not null references app_private.users(user_id),
 product_id uuid not null references app_private.products(product_id),
 template text not null check(template in ('self_design','existing_design_checkout')),
 product_entry_id uuid references app_private.analytics_product_entries(product_entry_id),
 origin_design_id uuid references app_private.designs(design_id),
 occurred_at timestamptz not null default statement_timestamp(),
 dataset text not null default 'synthetic' check(dataset='synthetic'),
 check((template='self_design' and origin_design_id is null) or
       (template='existing_design_checkout' and origin_design_id is not null and product_entry_id is null))
);
create index analytics_journeys_cohort on app_private.analytics_journeys(occurred_at,template,product_id);
create index analytics_journeys_entry on app_private.analytics_journeys(product_entry_id) where product_entry_id is not null;
create table app_private.analytics_design_attribution (
 design_id uuid primary key references app_private.designs(design_id),
 journey_id uuid not null references app_private.analytics_journeys(journey_id),
 first_version_id uuid not null references app_private.design_versions(design_version_id),
 occurred_at timestamptz not null default statement_timestamp()
);
create index analytics_design_attribution_journey on app_private.analytics_design_attribution(journey_id);
alter table app_private.analytics_journeys enable row level security;
alter table app_private.analytics_journeys force row level security;
alter table app_private.analytics_design_attribution enable row level security;
alter table app_private.analytics_design_attribution force row level security;
revoke all on app_private.analytics_journeys,app_private.analytics_design_attribution from public,anon,authenticated,service_role;
grant select on app_private.analytics_journeys,app_private.analytics_design_attribution to weavelink_design,weavelink_orders;
grant insert(journey_id,customer_id,product_id,template,product_entry_id,origin_design_id) on app_private.analytics_journeys to weavelink_design;
grant insert(design_id,journey_id,first_version_id) on app_private.analytics_design_attribution to weavelink_design;
create policy analytics_journey_owner_read on app_private.analytics_journeys for select to weavelink_design
 using(customer_id=nullif(current_setting('app.design_customer',true),'')::uuid);
create policy analytics_journey_owner_create on app_private.analytics_journeys for insert to weavelink_design
 with check(customer_id=nullif(current_setting('app.design_customer',true),'')::uuid
 and exists(select 1 from app_private.products p where p.product_id=analytics_journeys.product_id and p.status='Published')
 and (product_entry_id is null or exists(select 1 from app_private.analytics_product_entries e where e.product_entry_id=analytics_journeys.product_entry_id and e.customer_id=analytics_journeys.customer_id and e.product_id=analytics_journeys.product_id))
 and (origin_design_id is null or exists(select 1 from app_private.designs d where d.design_id=analytics_journeys.origin_design_id and d.customer_id=analytics_journeys.customer_id and d.product_id=analytics_journeys.product_id and d.status in ('Saved','Delivered'))));
create policy analytics_design_owner_read on app_private.analytics_design_attribution for select to weavelink_design
 using(exists(select 1 from app_private.analytics_journeys j where j.journey_id=analytics_design_attribution.journey_id and j.customer_id=nullif(current_setting('app.design_customer',true),'')::uuid));
create policy analytics_design_owner_create on app_private.analytics_design_attribution for insert to weavelink_design
 with check(exists(select 1 from app_private.analytics_journeys j join app_private.designs d on d.customer_id=j.customer_id and d.product_id=j.product_id
 join app_private.design_versions v on v.design_id=d.design_id
 where j.journey_id=analytics_design_attribution.journey_id and j.template='self_design'
 and d.design_id=analytics_design_attribution.design_id and v.design_version_id=analytics_design_attribution.first_version_id
 and v.version=1 and v.created_at>=j.occurred_at
 and j.customer_id=nullif(current_setting('app.design_customer',true),'')::uuid));
create policy analytics_journey_order_read on app_private.analytics_journeys for select to weavelink_orders
 using((current_setting('app.order_role',true)='SalesAdmin' and nullif(current_setting('app.order_actor',true),'') is not null)
 or (current_setting('app.order_role',true)='Customer' and customer_id=nullif(current_setting('app.order_actor',true),'')::uuid));
create policy analytics_design_order_read on app_private.analytics_design_attribution for select to weavelink_orders
 using(exists(select 1 from app_private.analytics_journeys j where j.journey_id=analytics_design_attribution.journey_id));
-- Preserve normalized links while an in-window cohort or open process needs them.
-- Runtime has no UPDATE/DELETE grants. Raw retention requires a separately reviewed slice.
