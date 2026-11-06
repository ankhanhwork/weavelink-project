-- Operational quota only: no question, product, user, guest identifier or search telemetry.
create table app_private.catalog_ai_budgets (
  endpoint_hash text primary key check(endpoint_hash ~ '^[a-f0-9]{64}$'),
  used integer not null default 0 check(used between 0 and 1000)
);
create table app_private.catalog_ai_leases (
  request_id uuid primary key,
  endpoint_hash text not null references app_private.catalog_ai_budgets(endpoint_hash),
  expires_at timestamptz not null
);
create index catalog_ai_leases_endpoint_expiry_idx on app_private.catalog_ai_leases(endpoint_hash,expires_at);
alter table app_private.catalog_ai_budgets enable row level security;
alter table app_private.catalog_ai_leases enable row level security;
revoke all on app_private.catalog_ai_budgets,app_private.catalog_ai_leases from public,anon,authenticated,service_role;
grant select,insert,update on app_private.catalog_ai_budgets to weavelink_auth;
grant select,insert,delete on app_private.catalog_ai_leases to weavelink_auth;
create policy backend_ai_budget on app_private.catalog_ai_budgets to weavelink_auth using(true) with check(true);
create policy backend_ai_lease on app_private.catalog_ai_leases to weavelink_auth using(true) with check(true);
