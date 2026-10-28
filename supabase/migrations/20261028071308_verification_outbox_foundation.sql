-- MFG-01 FR-002/003, BR-001/002/005/006; canonical fields from data/04-data-model.md.
create table app_private.one_time_tokens (
  token_id uuid primary key default gen_random_uuid(),
  user_id uuid not null references app_private.users(user_id),
  purpose text not null check (purpose in ('EmailVerification','PasswordReset','EmailChange','StaffInvitation')),
  portal text check (portal in ('Customer','Staff')),
  token_hash text not null unique check (token_hash ~ '^[0-9a-f]{64}$'),
  expires_at timestamptz not null,
  consumed_at timestamptz,
  created_at timestamptz not null default now(),
  check (expires_at > created_at),
  check (consumed_at is null or consumed_at >= created_at),
  check (purpose <> 'EmailVerification' or portal = 'Customer')
);
create index one_time_tokens_user_idx on app_private.one_time_tokens(user_id);
create unique index one_time_tokens_unconsumed_idx on app_private.one_time_tokens
  (user_id,purpose,coalesce(portal,'')) where consumed_at is null;

create table app_private.outbox_events (
  outbox_event_id uuid primary key default gen_random_uuid(),
  source_module text not null,
  source_entity_type text not null,
  source_entity_id uuid not null,
  event_type text not null,
  payload_json jsonb not null check (jsonb_typeof(payload_json)='object' and octet_length(payload_json::text)<=4096),
  delivery_state text not null default 'Pending' check (delivery_state in ('Pending','Delivered','Failed')),
  created_at timestamptz not null default now(),
  delivered_at timestamptz,
  unique(source_module,source_entity_type,source_entity_id,event_type),
  check ((delivery_state='Delivered')=(delivered_at is not null)),
  check (event_type <> 'VerificationQueued' or (
    source_module='MFG-01' and source_entity_type='OneTimeToken'
    and payload_json=jsonb_build_object('token_id',source_entity_id)))
);
create index outbox_events_pending_idx on app_private.outbox_events(created_at,outbox_event_id)
  where delivery_state='Pending';
alter table app_private.one_time_tokens enable row level security;
alter table app_private.outbox_events enable row level security;
revoke all on app_private.one_time_tokens,app_private.outbox_events from public,anon,authenticated,service_role;
grant select,insert on app_private.one_time_tokens,app_private.outbox_events to weavelink_auth;
grant update(consumed_at) on app_private.one_time_tokens to weavelink_auth;
create policy backend_tokens_read on app_private.one_time_tokens for select to weavelink_auth using(true);
create policy backend_tokens_insert on app_private.one_time_tokens for insert to weavelink_auth with check(true);
create policy backend_tokens_consume on app_private.one_time_tokens for update to weavelink_auth using(true) with check(true);
create policy backend_outbox_read on app_private.outbox_events for select to weavelink_auth using(true);
create policy backend_outbox_insert on app_private.outbox_events for insert to weavelink_auth with check(true);
grant insert(user_id,email,full_name,password_hash,customer_capability) on app_private.users to weavelink_auth;
grant update(verified_at,version,updated_at) on app_private.users to weavelink_auth;
create policy backend_customer_insert on app_private.users for insert to weavelink_auth
  with check(customer_capability and active and verified_at is null and closed_at is null and anonymized_at is null);
