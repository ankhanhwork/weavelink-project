-- R6-4 (MFG-09 FR-008 full system, US-2; S38 #8/#9/#12): password reauthentication issues a one-time signing challenge
-- bound to one contract id/version/hash. Only its SHA-256 is stored; it expires after 10 minutes and can be used once.
create table app_private.contract_signing_challenges (
  challenge_id uuid primary key default gen_random_uuid(),
  user_id uuid not null references app_private.users(user_id),
  contract_id uuid not null references app_private.order_contracts(contract_id),
  contract_version integer not null check (contract_version > 0),
  content_sha256 text not null check (content_sha256 ~ '^[a-f0-9]{64}$'),
  challenge_sha256 text not null unique check (challenge_sha256 ~ '^[a-f0-9]{64}$'),
  reauthenticated_at timestamptz not null,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null,
  used_at timestamptz,
  check (created_at - reauthenticated_at <= interval '5 minutes' and reauthenticated_at <= created_at),
  check (expires_at = created_at + interval '10 minutes'),
  check (used_at is null or (used_at >= created_at and used_at < expires_at))
);
create index contract_signing_challenges_contract on app_private.contract_signing_challenges(contract_id, user_id);

alter table app_private.contract_signing_challenges enable row level security;
-- The Customer reads and consumes only their own challenges; nothing else can change and nothing is deleted.
grant select, insert on app_private.contract_signing_challenges to weavelink_orders;
grant update (used_at) on app_private.contract_signing_challenges to weavelink_orders;
create policy contract_signing_challenge_owner on app_private.contract_signing_challenges to weavelink_orders
  using (user_id = nullif(current_setting('app.order_actor', true), '')::uuid)
  with check (user_id = nullif(current_setting('app.order_actor', true), '')::uuid
    and exists (select 1 from app_private.order_contracts c join app_private.orders o on o.order_id = c.order_id
      where c.contract_id = contract_signing_challenges.contract_id and o.customer_id = contract_signing_challenges.user_id));
