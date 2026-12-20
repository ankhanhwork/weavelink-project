-- MFG-10 v5.0 Batch production (owner decision 2026-12-17). Replaces flexible merge for new orders;
-- v4.2 production_batches / batch_memberships / flexible_preferences stay for existing orders.
create table app_private.batches (
  batch_id uuid primary key default gen_random_uuid(),
  product_id uuid not null references app_private.products(product_id),
  material_profile_id uuid not null,
  fabric_color text not null,
  capacity_profile_id uuid not null references app_private.production_capacity_profiles(capacity_profile_id),
  target integer not null check (target in (50,100,300)),
  status text not null default 'Open' check (status in ('Open','Shortfall','Signing','Confirmed','Cancelled','Completed')),
  opened_at timestamptz not null default now(),
  closes_on date not null,
  extended boolean not null default false,
  closed_on date,
  signing_deadline date,
  confirmed_by_user_id uuid,
  confirmed_at timestamptz,
  version integer not null default 1
);
create index batches_open_key on app_private.batches(product_id, material_profile_id, fabric_color, target) where status = 'Open';

create table app_private.batch_registrations (
  order_id uuid primary key references app_private.orders(order_id),
  batch_id uuid not null references app_private.batches(batch_id),
  customer_id uuid not null,
  quantity integer not null check (quantity between 10 and 299),
  needed_by date not null,
  state text not null check (state in ('Reserved','Ready','Signed','Left','Expired')),
  batch_subtotal_vnd bigint not null check (batch_subtotal_vnd > 0),
  alone_subtotal_vnd bigint not null check (alone_subtotal_vnd >= batch_subtotal_vnd),
  registered_at timestamptz not null default now(),
  ready_at timestamptz,
  updated_at timestamptz not null default now()
);
create index batch_registrations_batch on app_private.batch_registrations(batch_id);
create index batch_registrations_customer on app_private.batch_registrations(customer_id, state, updated_at);

-- Classroom capacity for polo (MFG-10 §5.3): 120 garments per working day, 1 finishing day.
update app_private.production_capacity_profiles set daily_output_capacity = 120, finishing_workdays = 1, version = version + 1, updated_at = now()
 where production_type_key = 'POLO';
