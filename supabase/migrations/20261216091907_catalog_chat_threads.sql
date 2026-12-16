alter table app_private.catalog_account_conversations
  add column conversation_id uuid not null default gen_random_uuid(),
  add column updated_at timestamptz not null default now();

alter table app_private.catalog_account_conversations
  drop constraint catalog_account_conversations_pkey,
  add primary key (user_id, conversation_id);

create index catalog_account_conversations_recent_idx
  on app_private.catalog_account_conversations (user_id, updated_at desc, conversation_id);
