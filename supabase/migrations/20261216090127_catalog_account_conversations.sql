create table app_private.catalog_account_conversations (
  user_id uuid primary key references app_private.users(user_id) on delete cascade,
  selection uuid[] not null default '{}',
  exchanges jsonb not null default '[]' check (jsonb_typeof(exchanges) = 'array'),
  version integer not null default 1 check (version > 0)
);
alter table app_private.catalog_account_conversations enable row level security;
revoke all on app_private.catalog_account_conversations from public, anon, authenticated, service_role;
grant select, insert, update on app_private.catalog_account_conversations to weavelink_auth;
create policy backend_account_conversation on app_private.catalog_account_conversations
  for all to weavelink_auth using (true) with check (true);
