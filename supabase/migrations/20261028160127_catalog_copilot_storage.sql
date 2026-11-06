-- MFG-04 section 5.5: five exchanges bound to the existing first-party session.
create table app_private.catalog_conversations (
  session_id uuid primary key references app_private.sessions(session_id),
  selection uuid[] not null default '{}',
  exchanges jsonb not null default '[]' check(jsonb_typeof(exchanges)='array' and jsonb_array_length(exchanges)<=5),
  version integer not null default 1 check(version>0),
  expires_at timestamptz not null default now()+interval '30 minutes'
);
create index catalog_conversations_expiry_idx on app_private.catalog_conversations(expires_at);
alter table app_private.catalog_conversations enable row level security;
revoke all on app_private.catalog_conversations from public,anon,authenticated,service_role;
grant select,insert,update,delete on app_private.catalog_conversations to weavelink_auth;
create policy backend_conversation on app_private.catalog_conversations to weavelink_auth using(true) with check(true);
create function app_private.clear_catalog_conversation() returns trigger
language plpgsql security invoker set search_path='' as $$
begin
  if new.revoked_at is not null then delete from app_private.catalog_conversations where session_id=new.session_id; end if;
  return new;
end $$;
revoke all on function app_private.clear_catalog_conversation() from public,anon,authenticated,service_role;
create trigger clear_catalog_on_logout after update of revoked_at on app_private.sessions
 for each row execute function app_private.clear_catalog_conversation();

-- Storage remains private; browser API roles receive no upload or download policy.
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('product-images','product-images',false,10485760,array['image/png','image/jpeg','image/webp']);
grant insert on app_private.assets to weavelink_catalog_writer;
create policy writer_insert_scanned_images on app_private.assets for insert to weavelink_catalog_writer
 with check(ownership='Dony' and owner_user_id is null and scan_status='Safe'
   and mime_type in ('PNG','JPEG','WebP') and size_bytes between 1 and 10485760
   and storage_key ~ '^product-images/[a-f0-9-]{36}\.(png|jpg|webp)$');
