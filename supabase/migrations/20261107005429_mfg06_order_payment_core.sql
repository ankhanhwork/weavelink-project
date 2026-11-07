-- MFG-06 MVP checkout foundation. Payment is an explicitly simulated classroom flow.
create role weavelink_orders nologin noinherit;
grant usage on schema app_private to weavelink_orders;
grant weavelink_orders to weavelink_web, postgres;

create table app_private.order_number_counters (order_year integer primary key, last_number integer not null check(last_number>0));
create table app_private.orders (
  order_id uuid primary key default gen_random_uuid(),
  order_number text not null unique,
  customer_id uuid not null references app_private.users(user_id),
  design_id uuid not null references app_private.designs(design_id),
  design_version_id uuid not null references app_private.design_versions(design_version_id),
  product_version_id uuid not null references app_private.product_versions(product_version_id),
  product_name_snapshot text not null,
  sku_snapshot text not null,
  buyer_type text not null check(buyer_type in ('BusinessBuyer','ResellerShop')),
  buyer_legal_name text not null,
  buyer_tax_id text not null,
  billing_address text not null,
  size_quantities jsonb not null check(jsonb_typeof(size_quantities)='object'),
  recipient_name text not null,
  phone text not null,
  address_line text not null,
  ward text not null,
  province text not null,
  country text not null default 'Vietnam',
  merchandise_subtotal_vnd bigint not null check(merchandise_subtotal_vnd>=0),
  shipping_vnd bigint not null default 30000 check(shipping_vnd=30000),
  tax_vnd bigint not null default 0 check(tax_vnd=0),
  total_vnd bigint not null check(total_vnd=merchandise_subtotal_vnd+shipping_vnd+tax_vnd),
  status text not null default 'AwaitingDigitalApproval' check(status in ('AwaitingDigitalApproval','DigitalDesignApproved','SampleInPreparation','SampleShipped','PendingContract','AwaitingDeposit','Confirmed','InProduction','Shipped','DeliveredAwaitingBalance','Completed','Cancelled')),
  contract_total_vnd bigint,
  deposit_percent integer,
  accepted_deposit_vnd bigint not null default 0,
  balance_due_vnd bigint,
  digital_approved_at timestamptz,
  sample_started_at timestamptz,
  sample_carrier text,
  sample_tracking text,
  sample_dispatched_at timestamptz,
  sample_received_at timestamptz,
  sample_approved_at timestamptz,
  contract_signed_at timestamptz,
  production_started_at timestamptz,
  carrier text,
  tracking_number text,
  shipment_received_at timestamptz,
  shipped_at timestamptz,
  delivery_evidence text,
  received_at timestamptz,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  version integer not null default 1 check(version>0),
  unique(customer_id,order_id)
);
create index orders_customer_created_idx on app_private.orders(customer_id,created_at desc);

create table app_private.order_events (
  event_id uuid primary key default gen_random_uuid(),
  order_id uuid not null references app_private.orders(order_id),
  actor_user_id uuid not null references app_private.users(user_id),
  event_type text not null,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create table app_private.payment_attempts (
  payment_attempt_id uuid primary key default gen_random_uuid(),
  order_id uuid not null references app_private.orders(order_id),
  customer_id uuid not null references app_private.users(user_id),
  purpose text not null check(purpose in ('DEPOSIT','BALANCE')),
  amount_vnd bigint not null check(amount_vnd>0),
  status text not null default 'Pending' check(status in ('Pending','Succeeded','Failed')),
  created_at timestamptz not null default now(), settled_at timestamptz
);
create unique index payment_attempt_one_pending on app_private.payment_attempts(order_id,purpose) where status='Pending';
create table app_private.order_idempotency (
  actor_user_id uuid not null references app_private.users(user_id),
  idempotency_key uuid not null,
  request_hash text not null,
  response jsonb not null,
  created_at timestamptz not null default now(),
  primary key(actor_user_id,idempotency_key)
);
create table app_private.order_contracts (
 contract_id uuid primary key default gen_random_uuid(),order_id uuid not null references app_private.orders(order_id),
 version integer not null check(version>0),template_code text not null,content text not null,content_sha256 text not null,
 deposit_percent integer not null check(deposit_percent=50),contract_total_vnd bigint not null check(contract_total_vnd>0),
 consent_text_version text not null,signer_user_id uuid references app_private.users(user_id),typed_full_name text,
 generated_at timestamptz not null default now(),signed_at timestamptz,unique(order_id,version)
);

do $$ declare t text; begin
 foreach t in array array['orders','order_events','payment_attempts','order_idempotency','order_contracts'] loop
  execute format('alter table app_private.%I enable row level security',t);
  execute format('revoke all on app_private.%I from public,anon,authenticated,service_role',t);
 end loop;
end $$;
grant select,insert on app_private.orders to weavelink_orders;
grant update(status,digital_approved_at,sample_started_at,sample_carrier,sample_tracking,sample_dispatched_at,sample_received_at,sample_approved_at,contract_total_vnd,deposit_percent,accepted_deposit_vnd,contract_signed_at,balance_due_vnd,production_started_at,carrier,tracking_number,shipped_at,delivery_evidence,received_at,shipment_received_at,version,updated_at) on app_private.orders to weavelink_orders;
grant select,insert on app_private.order_events,app_private.payment_attempts,app_private.order_idempotency to weavelink_orders;
grant update(status,settled_at) on app_private.payment_attempts to weavelink_orders;
grant select,insert,update on app_private.order_contracts to weavelink_orders;
grant select,insert,update on app_private.order_number_counters to weavelink_orders;
grant select on app_private.designs,app_private.design_versions,app_private.design_placements,app_private.assets,app_private.product_versions,app_private.products,app_private.product_sizes,app_private.product_options,app_private.product_materials,app_private.volume_pricing_tiers,app_private.print_areas to weavelink_orders;
grant select on app_private.staff_accounts to weavelink_orders;
grant select on app_private.outbox_events,app_private.notifications to weavelink_orders;
create policy order_customer_rows on app_private.orders to weavelink_orders using(customer_id=nullif(current_setting('app.order_actor',true),'')::uuid or current_setting('app.order_role',true)='SalesAdmin') with check(customer_id=nullif(current_setting('app.order_actor',true),'')::uuid or current_setting('app.order_role',true)='SalesAdmin');
create policy order_event_read on app_private.order_events for select to weavelink_orders using(exists(select 1 from app_private.orders o where o.order_id=order_events.order_id));
create policy order_event_write on app_private.order_events for insert to weavelink_orders with check(actor_user_id=nullif(current_setting('app.order_actor',true),'')::uuid and exists(select 1 from app_private.orders o where o.order_id=order_events.order_id));
create policy payment_owner_read on app_private.payment_attempts for select to weavelink_orders using(customer_id=nullif(current_setting('app.order_actor',true),'')::uuid or current_setting('app.order_role',true)='SalesAdmin');
create policy payment_owner_write on app_private.payment_attempts for insert to weavelink_orders with check(customer_id=nullif(current_setting('app.order_actor',true),'')::uuid and exists(select 1 from app_private.orders o where o.order_id=payment_attempts.order_id and o.customer_id=payment_attempts.customer_id));
create policy idem_owner on app_private.order_idempotency to weavelink_orders using(actor_user_id=nullif(current_setting('app.order_actor',true),'')::uuid) with check(actor_user_id=nullif(current_setting('app.order_actor',true),'')::uuid);
create policy contract_owner on app_private.order_contracts to weavelink_orders using(exists(select 1 from app_private.orders o where o.order_id=order_contracts.order_id and o.customer_id=nullif(current_setting('app.order_actor',true),'')::uuid)) with check(exists(select 1 from app_private.orders o where o.order_id=order_contracts.order_id and o.customer_id=nullif(current_setting('app.order_actor',true),'')::uuid));
create policy order_design_owner on app_private.designs for select to weavelink_orders using(customer_id=nullif(current_setting('app.order_actor',true),'')::uuid and status in ('Saved','Delivered'));
create policy order_design_version_owner on app_private.design_versions for select to weavelink_orders using(review_state='Approved' and exists(select 1 from app_private.designs d where d.design_id=design_versions.design_id and d.customer_id=nullif(current_setting('app.order_actor',true),'')::uuid));
create policy order_catalog_products on app_private.products for select to weavelink_orders using(status='Published');
create policy order_catalog_versions on app_private.product_versions for select to weavelink_orders using(exists(select 1 from app_private.products p where p.product_id=product_versions.product_id and p.status='Published' and p.current_version=product_versions.version));
do $$ declare t text; begin foreach t in array array['product_sizes','product_options','product_materials','volume_pricing_tiers','print_areas'] loop execute format('create policy order_catalog_%I on app_private.%I for select to weavelink_orders using(exists(select 1 from app_private.product_versions v join app_private.products p using(product_id) where v.product_version_id=%I.product_version_id and p.status=''Published'' and v.version=p.current_version))',t,t,t); end loop; end $$;
create policy order_assets_read on app_private.assets for select to weavelink_orders using((ownership='User' and owner_user_id=nullif(current_setting('app.order_actor',true),'')::uuid) or ownership='Dony');
create policy order_staff_read on app_private.staff_accounts for select to weavelink_orders using(role='SalesAdmin' and status='Active');
