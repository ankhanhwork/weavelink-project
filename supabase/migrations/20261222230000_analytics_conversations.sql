-- Analytics AI chats, saved per Sales Admin account like the Storefront Dony AI chats.
create table app_private.analytics_conversations (
  user_id uuid not null references app_private.users(user_id) on delete cascade,
  conversation_id uuid not null,
  exchanges jsonb not null check (jsonb_typeof(exchanges) = 'array'),
  updated_at timestamptz not null default now(),
  primary key (user_id, conversation_id)
);
create index analytics_conversations_recent_idx on app_private.analytics_conversations (user_id, updated_at desc, conversation_id);
alter table app_private.analytics_conversations enable row level security;
revoke all on app_private.analytics_conversations from public, anon, authenticated, service_role;
grant select, insert, update (exchanges, updated_at) on app_private.analytics_conversations to weavelink_orders;
create policy analytics_conversations_own on app_private.analytics_conversations
  for all to weavelink_orders
  using (current_setting('app.order_role', true) = 'SalesAdmin' and user_id = nullif(current_setting('app.order_actor', true), '')::uuid)
  with check (current_setting('app.order_role', true) = 'SalesAdmin' and user_id = nullif(current_setting('app.order_actor', true), '')::uuid);
