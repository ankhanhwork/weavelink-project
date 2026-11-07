-- R4 sample revision evidence, fixed-template PDF storage and order notices.
create table app_private.order_samples (
  sample_id uuid primary key default gen_random_uuid(),
  order_id uuid not null references app_private.orders(order_id),
  cycle integer not null check(cycle>0),
  design_version_id uuid not null references app_private.design_versions(design_version_id),
  status text not null check(status in ('InPreparation','Shipped','Approved','RevisionRequested')),
  carrier text,
  tracking_number text,
  revision_reason text,
  estimated_delivery_from date,
  estimated_delivery_to date,
  started_at timestamptz not null default now(),
  dispatched_at timestamptz,
  received_at timestamptz,
  decided_at timestamptz,
  unique(order_id,cycle),
  check(estimated_delivery_to is null or estimated_delivery_from is null or estimated_delivery_to>=estimated_delivery_from),
  check(status not in ('Shipped','Approved') or (carrier is not null and tracking_number is not null and dispatched_at is not null)),
  check(status<>'Approved' or (received_at is not null and decided_at is not null)),
  check(status<>'RevisionRequested' or (received_at is not null and decided_at is not null and revision_reason is not null and char_length(btrim(revision_reason)) between 10 and 1000))
);
create index order_samples_order_cycle_idx on app_private.order_samples(order_id,cycle desc);
alter table app_private.orders
  add column current_sample_cycle integer not null default 1 check(current_sample_cycle>0),
  add column sample_estimated_delivery_from date,
  add column sample_estimated_delivery_to date,
  add column estimated_delivery_from date,
  add column estimated_delivery_to date,
  add column delivery_evidence_verified_at timestamptz,
  add column balance_due_at timestamptz,
  add column design_fee_vnd bigint not null default 0 check(design_fee_vnd=0),
  add check(sample_estimated_delivery_to is null or sample_estimated_delivery_from is null or sample_estimated_delivery_to>=sample_estimated_delivery_from),
  add check(estimated_delivery_to is null or estimated_delivery_from is null or estimated_delivery_to>=estimated_delivery_from);
alter table app_private.order_quotes add column order_id uuid references app_private.orders(order_id);
alter table app_private.order_quotes add column quote_purpose text not null default 'Initial' check(quote_purpose in ('Initial','SampleRevision'));
alter table app_private.order_quotes add column revision_cycle integer;
create index order_quotes_order_idx on app_private.order_quotes(order_id,revision_cycle) where order_id is not null;
grant update(order_id,quote_purpose,revision_cycle) on app_private.order_quotes to weavelink_orders;
alter table app_private.order_contracts add column approved_sample_id uuid references app_private.order_samples(sample_id);
alter table app_private.order_contracts add column pdf_storage_key text unique check(pdf_storage_key is null or pdf_storage_key ~ '^contracts/[a-f0-9-]{36}/[a-f0-9-]{36}\.pdf$');
alter table app_private.order_contracts add column design_fee_vnd bigint not null default 0 check(design_fee_vnd=0);
grant update(design_version_id,product_version_id,product_name_snapshot,sku_snapshot,merchandise_subtotal_vnd,total_vnd,design_fee_vnd,current_sample_cycle,sample_estimated_delivery_from,sample_estimated_delivery_to,estimated_delivery_from,estimated_delivery_to,delivery_evidence_verified_at,balance_due_at) on app_private.orders to weavelink_orders;
grant update(approved_sample_id,pdf_storage_key,design_fee_vnd,content_sha256) on app_private.order_contracts to weavelink_orders;

alter table app_private.order_samples enable row level security;
revoke all on app_private.order_samples from public,anon,authenticated,service_role;
grant select,insert,update on app_private.order_samples to weavelink_orders;
create policy order_sample_owner on app_private.order_samples to weavelink_orders using(
 exists(select 1 from app_private.orders o where o.order_id=order_samples.order_id and
  (o.customer_id=nullif(current_setting('app.order_actor',true),'')::uuid or current_setting('app.order_role',true)='SalesAdmin'))
) with check(exists(select 1 from app_private.orders o where o.order_id=order_samples.order_id and
  (o.customer_id=nullif(current_setting('app.order_actor',true),'')::uuid or current_setting('app.order_role',true)='SalesAdmin')));
grant select on app_private.order_samples,app_private.orders,app_private.staff_accounts to weavelink_notifications;
create policy notification_staff_self on app_private.staff_accounts for select to weavelink_notifications using(user_id=nullif(current_setting('app.notice_user',true),'')::uuid and role='SalesAdmin' and status='Active');
create policy notification_order_target on app_private.orders for select to weavelink_notifications using(
 customer_id=nullif(current_setting('app.notice_user',true),'')::uuid or
 ((select current_setting('app.notice_capability',true))='SalesAdmin' and exists(select 1 from app_private.staff_accounts s where s.user_id=nullif(current_setting('app.notice_user',true),'')::uuid and s.role='SalesAdmin' and s.status='Active'))
);

grant select,insert on app_private.outbox_events to weavelink_orders;
drop policy backend_outbox_read on app_private.outbox_events;
create policy backend_outbox_read on app_private.outbox_events for select to weavelink_auth using(source_module='MFG-01' and source_entity_type='OneTimeToken');
create policy order_outbox_read on app_private.outbox_events for select to weavelink_orders using(
 source_module='MFG-06' and source_entity_type='OrderEvent' and exists(select 1 from app_private.order_events e join app_private.orders o on o.order_id=e.order_id where e.event_id=source_entity_id)
);
create policy order_outbox_insert on app_private.outbox_events for insert to weavelink_orders with check(
 source_module='MFG-06' and source_entity_type='OrderEvent' and event_type ~ '^[A-Za-z][A-Za-z0-9_]{1,63}$' and
 exists(select 1 from app_private.order_events e join app_private.orders o on o.order_id=e.order_id where e.event_id=source_entity_id and
  (o.customer_id=nullif(current_setting('app.order_actor',true),'')::uuid or current_setting('app.order_role',true)='SalesAdmin'))
);
grant insert on app_private.notifications to weavelink_orders;
create policy order_notice_insert on app_private.notifications for insert to weavelink_orders with check(
 exists(select 1 from app_private.outbox_events e join app_private.order_events oe on oe.event_id=e.source_entity_id join app_private.orders o on o.order_id=oe.order_id
  where e.outbox_event_id=source_event_id and e.source_module='MFG-06' and e.source_entity_type='OrderEvent' and
   (recipient_user_id=o.customer_id or exists(select 1 from app_private.staff_accounts s where s.user_id=recipient_user_id and s.role='SalesAdmin' and s.status='Active')))
);

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('contracts','contracts',false,10485760,array['application/pdf'])
on conflict(id) do update set public=false,file_size_limit=10485760,allowed_mime_types=array['application/pdf'];
