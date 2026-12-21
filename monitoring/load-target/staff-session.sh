#!/bin/sh
# Synthetic Sales Admin with a fresh 30-minute session, for k6 only. Sign-in needs Supabase Auth, which is not here.
set -eu
psql -v ON_ERROR_STOP=1 -q -U postgres -d postgres -v hash="$STAFF_TOKEN_HASH" >/dev/null <<'SQL'
begin;
insert into app_private.users(user_id,email,full_name,customer_capability,verified_at)
  values('00000000-0000-4000-8000-000000000001','monitor@example.invalid','Monitoring Probe',false,now()) on conflict do nothing;
insert into app_private.staff_accounts(user_id,role,roles,status,activated_at)
  values('00000000-0000-4000-8000-000000000001','SalesAdmin',array['SalesAdmin'],'Active',now()) on conflict do nothing;
delete from app_private.sessions where token_hash='Staff:'||:'hash';
select app_private.issue_session('00000000-0000-4000-8000-000000000001',:'hash','Staff');
commit;
SQL
