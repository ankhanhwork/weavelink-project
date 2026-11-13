-- Immutable aggregate projections; no customer labels or raw events are stored.
create table app_private.analytics_results (
  result_id uuid primary key default gen_random_uuid(),
  generated_at timestamptz not null default statement_timestamp(),
  expires_at timestamptz not null default (statement_timestamp() + interval '168 hours'),
  payload jsonb not null check (jsonb_typeof(payload) = 'object'),
  check (expires_at - generated_at = interval '168 hours')
);
create index analytics_results_expiry on app_private.analytics_results(expires_at);
alter table app_private.analytics_results enable row level security;
alter table app_private.analytics_results force row level security;
revoke all on app_private.analytics_results from public, anon, authenticated;
grant select on app_private.analytics_results to weavelink_orders;
grant insert (payload) on app_private.analytics_results to weavelink_orders;
create policy analytics_results_read on app_private.analytics_results
  for select to weavelink_orders using (
    current_setting('app.order_role', true) = 'SalesAdmin'
    and nullif(current_setting('app.order_actor', true), '') is not null
    and expires_at > statement_timestamp()
  );
create policy analytics_results_create on app_private.analytics_results
  for insert to weavelink_orders with check (
    current_setting('app.order_role', true) = 'SalesAdmin'
    and nullif(current_setting('app.order_actor', true), '') is not null
  );
-- Runtime has no UPDATE/DELETE grant: replay cannot renew or rewrite a result.
