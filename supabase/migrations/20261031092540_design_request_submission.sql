-- MFG-05 S24/S26: standalone unclassified submissions, no fee or assignment.
create table app_private.design_requests (
  design_request_id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references app_private.users(user_id),
  product_id uuid not null references app_private.products(product_id),
  product_version_id uuid not null references app_private.product_versions(product_version_id),
  requirements text not null check(requirements=btrim(requirements) and char_length(requirements) between 20 and 5000),
  requested_deadline date, committed_due_at timestamptz,
  complexity text check(complexity in ('Simple','Complex')), rationale text, rejection_reason text,
  fee_vnd bigint check(fee_vnd between 0 and 9999999999),
  proposal_version integer, accepted_fee_version integer, accepted_fee_vnd bigint,
  assignee_staff_id uuid references app_private.staff_accounts(staff_account_id),
  state text not null default 'Submitted' check(state in ('Submitted','UnderReview','FeeProposed','Approved','Assigned','InProgress','Delivered','Cancelled','Rejected')),
  version integer not null default 1 check(version>0),
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  creation_tx bigint not null default txid_current(),
  check(requested_deadline is null or requested_deadline>=(created_at at time zone 'Asia/Ho_Chi_Minh')::date+3),
  check(state not in ('Submitted','UnderReview') or (fee_vnd is null and complexity is null and assignee_staff_id is null))
);
create index design_requests_customer_idx on app_private.design_requests(customer_id,created_at desc,design_request_id);
create index design_requests_product_idx on app_private.design_requests(product_id);
create index design_requests_product_version_idx on app_private.design_requests(product_version_id);
create index design_requests_assignee_idx on app_private.design_requests(assignee_staff_id);
create table app_private.design_request_assets (
  design_request_asset_id uuid primary key default gen_random_uuid(),
  design_request_id uuid not null references app_private.design_requests(design_request_id),
  asset_id uuid not null references app_private.assets(asset_id),
  display_order integer not null check(display_order between 0 and 4),
  unique(design_request_id,display_order),unique(design_request_id,asset_id)
);
create index design_request_assets_asset_idx on app_private.design_request_assets(asset_id);
alter table app_private.designs add foreign key(source_design_request_id) references app_private.design_requests(design_request_id);
create index designs_source_request_idx on app_private.designs(source_design_request_id);

create table app_private.notifications (
  notification_id uuid primary key default gen_random_uuid(),
  recipient_user_id uuid not null references app_private.users(user_id),
  source_event_id uuid not null references app_private.outbox_events(outbox_event_id),
  type text not null, title text not null, body text not null,
  target_route text, email_delivery_state text not null default 'Pending',
  created_at timestamptz not null default now(),read_at timestamptz,
  unique(source_event_id,recipient_user_id)
);
create index notifications_recipient_idx on app_private.notifications(recipient_user_id,created_at desc,notification_id);
do $$ declare t text; begin
  foreach t in array array['design_requests','design_request_assets','notifications'] loop
    execute format('alter table app_private.%I enable row level security',t);
    execute format('revoke all on app_private.%I from public,anon,authenticated,service_role',t);
  end loop;
end $$;
grant select,insert on app_private.design_requests,app_private.design_request_assets to weavelink_design;
grant update(state,version,updated_at) on app_private.design_requests to weavelink_design;
create policy request_owner_read on app_private.design_requests for select to weavelink_design
 using(customer_id=(select nullif(current_setting('app.design_customer',true),'')::uuid));
create policy request_owner_insert on app_private.design_requests for insert to weavelink_design
 with check(customer_id=(select nullif(current_setting('app.design_customer',true),'')::uuid) and state='Submitted' and version=1
 and complexity is null and fee_vnd is null and proposal_version is null and accepted_fee_version is null and accepted_fee_vnd is null and assignee_staff_id is null and committed_due_at is null);
create policy request_owner_cancel on app_private.design_requests for update to weavelink_design
 using(customer_id=(select nullif(current_setting('app.design_customer',true),'')::uuid))
 with check(customer_id=(select nullif(current_setting('app.design_customer',true),'')::uuid) and state='Cancelled' and assignee_staff_id is null);
create policy request_assets_owner on app_private.design_request_assets for select to weavelink_design
 using(exists(select 1 from app_private.design_requests r where r.design_request_id=design_request_assets.design_request_id));
create policy request_assets_insert on app_private.design_request_assets for insert to weavelink_design
 with check(exists(select 1 from app_private.design_requests r where r.design_request_id=design_request_assets.design_request_id and r.creation_tx=txid_current())
 and exists(select 1 from app_private.assets a where a.asset_id=design_request_assets.asset_id and a.owner_user_id=(select nullif(current_setting('app.design_customer',true),'')::uuid) and a.ownership='User' and a.scan_status='Safe'));

grant select on app_private.staff_accounts to weavelink_design;
create policy request_notice_admins on app_private.staff_accounts for select to weavelink_design using(role='SalesAdmin' and status='Active');
grant select,insert on app_private.outbox_events to weavelink_design;
create policy request_event_owner on app_private.outbox_events for select to weavelink_design using(source_module='MFG-05' and source_entity_type='DesignRequest' and exists(select 1 from app_private.design_requests r where r.design_request_id=source_entity_id));
create policy request_event_insert on app_private.outbox_events for insert to weavelink_design with check(source_module='MFG-05' and source_entity_type='DesignRequest' and event_type in ('DesignRequestSubmitted','DesignRequestCancelled')
 and payload_json=jsonb_build_object('request_id',source_entity_id) and exists(select 1 from app_private.design_requests r where r.design_request_id=source_entity_id and ((event_type='DesignRequestSubmitted' and r.state='Submitted') or (event_type='DesignRequestCancelled' and r.state='Cancelled'))));
grant insert on app_private.notifications to weavelink_design;
create policy request_notice_insert on app_private.notifications for insert to weavelink_design with check(
 exists(select 1 from app_private.outbox_events e where e.outbox_event_id=source_event_id and e.source_module='MFG-05' and e.event_type in ('DesignRequestSubmitted','DesignRequestCancelled'))
 and exists(select 1 from app_private.staff_accounts s where s.user_id=recipient_user_id and s.role='SalesAdmin' and s.status='Active'));

create function app_private.guard_request_snapshot() returns trigger language plpgsql security invoker set search_path='' as $$
begin
  if current_user='weavelink_design' and (old.assignee_staff_id is not null or old.state not in ('Submitted','UnderReview','FeeProposed','Approved') or new.state<>'Cancelled') then
    raise exception 'REQUEST_STATE_CONFLICT' using errcode='23514';
  end if;
  if new.customer_id is distinct from old.customer_id or new.product_id is distinct from old.product_id or new.product_version_id is distinct from old.product_version_id
    or new.requirements is distinct from old.requirements or new.requested_deadline is distinct from old.requested_deadline
    or new.created_at is distinct from old.created_at or new.creation_tx is distinct from old.creation_tx or new.version<>old.version+1 then
    raise exception 'IMMUTABLE_REQUEST_SNAPSHOT' using errcode='23514';
  end if;
  return new;
end $$;
revoke all on function app_private.guard_request_snapshot() from public,anon,authenticated,service_role;
create trigger request_snapshot_immutable before update on app_private.design_requests for each row execute function app_private.guard_request_snapshot();
create function app_private.guard_request_reference() returns trigger language plpgsql security invoker set search_path='' as $$
begin
  if TG_OP='INSERT' and exists(select 1 from app_private.design_requests r where r.design_request_id=new.design_request_id and r.creation_tx=txid_current()) then return new; end if;
  raise exception 'IMMUTABLE_REQUEST_REFERENCE' using errcode='23514';
end $$;
revoke all on function app_private.guard_request_reference() from public,anon,authenticated,service_role;
create trigger request_reference_immutable before insert or update or delete on app_private.design_request_assets for each row execute function app_private.guard_request_reference();

-- Read-only Admin triage. Assessment/assignment require the MFG-08 classification slice.
create role weavelink_design_admin nologin noinherit;
grant usage on schema app_private to weavelink_design_admin;
grant weavelink_design_admin to weavelink_web,postgres;
grant select on app_private.design_requests,app_private.notifications to weavelink_design_admin;
create policy request_admin_read on app_private.design_requests for select to weavelink_design_admin using(true);
create policy request_admin_notices on app_private.notifications for select to weavelink_design_admin using(recipient_user_id=(select nullif(current_setting('app.design_admin',true),'')::uuid));
