-- Pin the allowlisted projection separately so replay responses never send export rows to the browser.
alter table app_private.analytics_results
  add column source_projection jsonb not null default '{}'::jsonb
  check (jsonb_typeof(source_projection)='object');
grant insert(source_projection) on app_private.analytics_results to weavelink_orders;

-- Sales Admin analytics may resolve immutable products referenced by historical orders.
create policy analytics_historical_product_versions on app_private.product_versions
  for select to weavelink_orders using (
    current_setting('app.order_role',true)='SalesAdmin'
    and exists(select 1 from app_private.orders o where o.product_version_id=product_versions.product_version_id)
  );
-- Raw email remains server-only and is masked before entering a snapshot or file.
grant select(email) on app_private.users to weavelink_orders;

create role weavelink_analytics_worker nologin noinherit;
grant usage on schema app_private to weavelink_analytics_worker;
grant weavelink_analytics_worker to weavelink_web,postgres;

create table app_private.analytics_export_requests (
  export_id uuid primary key default gen_random_uuid(),
  actor_user_id uuid not null references app_private.users(user_id),
  idempotency_key uuid not null,
  result_id uuid not null references app_private.analytics_results(result_id),
  dataset text not null check(dataset in ('revenue','orders','customers','funnel')),
  format text not null check(format in ('csv','xlsx')),
  request_hash text not null check(request_hash ~ '^[a-f0-9]{64}$'),
  state text not null default 'Queued' check(state in ('Queued','Running','Succeeded','Failed')),
  source_projection jsonb check(source_projection is null or jsonb_typeof(source_projection)='object'),
  storage_key text unique check(storage_key is null or storage_key ~ '^analytics-exports/[a-f0-9-]{36}\.(csv|xlsx)$'),
  row_count integer check(row_count is null or row_count between 0 and 100000),
  safe_error_code text check(safe_error_code is null or safe_error_code in ('TRANSIENT','ROW_LIMIT','SOURCE_UNAVAILABLE','INVALID_PROJECTION','STORAGE_FAILED')),
  attempt integer not null default 0 check(attempt between 0 and 5),
  lease_id uuid,
  lease_expires_at timestamptz,
  created_at timestamptz not null default statement_timestamp(),
  started_at timestamptz,
  finished_at timestamptz,
  file_expires_at timestamptz,
  unique(actor_user_id,idempotency_key),
  check((state='Queued' and lease_id is null and lease_expires_at is null and finished_at is null and storage_key is null and file_expires_at is null)
    or (state='Running' and lease_id is not null and lease_expires_at is not null and started_at is not null and finished_at is null and storage_key is null and file_expires_at is null)
    or (state='Succeeded' and lease_id is null and lease_expires_at is null and finished_at is not null and storage_key is not null and row_count is not null and safe_error_code is null and file_expires_at=finished_at+interval '168 hours')
    or (state='Failed' and lease_id is null and lease_expires_at is null and finished_at is not null and storage_key is null and safe_error_code is not null and file_expires_at is null))
);
create index analytics_exports_queue on app_private.analytics_export_requests(created_at) where state='Queued';
create index analytics_exports_expiry on app_private.analytics_export_requests(file_expires_at) where state='Succeeded';
alter table app_private.analytics_export_requests enable row level security;
alter table app_private.analytics_export_requests force row level security;
revoke all on app_private.analytics_export_requests from public,anon,authenticated;
grant select on app_private.analytics_export_requests to weavelink_orders;
grant insert(actor_user_id,idempotency_key,result_id,dataset,format,request_hash,source_projection) on app_private.analytics_export_requests to weavelink_orders;
create policy analytics_export_owner_read on app_private.analytics_export_requests
  for select to weavelink_orders using (
    current_setting('app.order_role',true)='SalesAdmin'
    and actor_user_id=nullif(current_setting('app.order_actor',true),'')::uuid
  );
create policy analytics_export_owner_create on app_private.analytics_export_requests
  for insert to weavelink_orders with check (
    current_setting('app.order_role',true)='SalesAdmin'
    and actor_user_id=nullif(current_setting('app.order_actor',true),'')::uuid
    and exists(select 1 from app_private.analytics_results r
      where r.result_id=analytics_export_requests.result_id
      and r.expires_at>statement_timestamp()
      and r.payload->'supported_datasets' ? analytics_export_requests.dataset
      and r.source_projection ? analytics_export_requests.dataset)
  );

grant select,update on app_private.analytics_export_requests to weavelink_analytics_worker;
create policy analytics_export_worker_read on app_private.analytics_export_requests
  for select to weavelink_analytics_worker using(true);
create policy analytics_export_worker_update on app_private.analytics_export_requests
  for update to weavelink_analytics_worker using(true) with check(true);

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('analytics-exports','analytics-exports',false,52428800,array[
  'text/csv','application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
]) on conflict(id) do update set public=false,file_size_limit=52428800,
  allowed_mime_types=excluded.allowed_mime_types;
-- Browser roles receive no Storage policy; files are written server-side and served only by fresh signed URLs.
