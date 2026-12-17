-- Owner decisions 2026-12-17:
-- 1. The design request form also takes an expected quantity, a phone/Zalo number and (for a company) the company name.
--    Staff see them with the declared buyer type; S30 pre-fills from the request that produced the design.
-- 2. A Dony proof has two files: the image the Customer reviews (mockup) and the print file for production, which stays
--    the version's placement. Versions without a mockup keep showing their placement image.
-- 3. Staff see when an order's buyer type differs from the type declared on its source design request.

alter table app_private.design_requests
  add column estimated_quantity integer check (estimated_quantity between 1 and 100000),
  add column contact_phone text check (contact_phone ~ '^\+?[0-9]{8,15}$'),
  add column company_name text check (char_length(company_name) between 1 and 200);

-- A separate table: design_versions rows are immutable (guard_design_content).
create table app_private.design_version_mockups (
  design_version_id uuid primary key references app_private.design_versions(design_version_id),
  asset_id uuid not null references app_private.assets(asset_id)
);
create index design_version_mockups_asset on app_private.design_version_mockups(asset_id);
alter table app_private.design_version_mockups enable row level security;
revoke all on app_private.design_version_mockups from public,anon,authenticated,service_role;
grant select on app_private.design_version_mockups to weavelink_design;
create policy design_version_mockups_read on app_private.design_version_mockups for select to weavelink_design using (
  exists(select 1 from app_private.design_versions v join app_private.designs d on d.design_id=v.design_id
    where v.design_version_id=design_version_mockups.design_version_id
      and d.customer_id=(select nullif(current_setting('app.design_customer',true),'')::uuid)
      and v.review_state in ('SharedForReview','Approved','Superseded'))
);

create or replace function app_private.customer_can_read_dony_design_asset(p_asset_id uuid)
returns boolean language sql stable security definer set search_path='' as $$
  select exists(
    select 1 from app_private.design_versions v
    join app_private.designs d on d.design_id=v.design_id
    where d.customer_id=(select nullif(current_setting('app.design_customer',true),'')::uuid)
      and v.source in ('DonyDesign','DonyTechnicalAdjustment')
      and v.review_state in ('SharedForReview','Approved','Superseded')
      and (exists(select 1 from app_private.design_placements p where p.design_version_id=v.design_version_id and p.asset_id=p_asset_id)
        or exists(select 1 from app_private.design_version_mockups m where m.design_version_id=v.design_version_id and m.asset_id=p_asset_id))
  );
$$;

-- Called in the same transaction as staff_design_workspace 'create_version', which has already checked the lead scope.
create function app_private.staff_set_design_mockup(p_token text, p_design_version_id uuid, p_asset_id uuid)
returns void language plpgsql security definer set search_path='' as $$
declare ident record;
begin
  select * into ident from app_private.resolve_session(p_token,'Staff');
  if ident.user_id is null or ident.capability not in ('Sales','SalesAdmin') then raise exception 'AUTHENTICATION_REQUIRED' using errcode='28000'; end if;
  if not exists(select 1 from app_private.design_versions v where v.design_version_id=p_design_version_id
      and v.source='DonyDesign' and v.review_state='Draft' and v.uploader_user_id=ident.user_id) then raise exception 'NOT_FOUND' using errcode='P0002'; end if;
  if not exists(select 1 from app_private.assets a where a.asset_id=p_asset_id and a.ownership='Dony' and a.scan_status='Safe'
      and a.mime_type in ('PNG','JPEG','WebP') and a.size_bytes<=10485760) then raise exception 'INVALID_ASSET' using errcode='22023'; end if;
  insert into app_private.design_version_mockups(design_version_id,asset_id) values(p_design_version_id,p_asset_id)
    on conflict (design_version_id) do nothing;
  if not exists(select 1 from app_private.design_version_mockups where design_version_id=p_design_version_id and asset_id=p_asset_id) then raise exception 'VERSION_CONFLICT' using errcode='40001'; end if;
end $$;
revoke all on function app_private.staff_set_design_mockup(text,uuid,uuid) from public,anon,authenticated,service_role;
grant execute on function app_private.staff_set_design_mockup(text,uuid,uuid) to weavelink_auth;

-- The orders role cannot read design_requests; it only learns the declared type of this order's source request.
create function app_private.order_declared_buyer_type(p_order_id uuid)
returns text language sql stable security definer set search_path='' as $$
  select r.buyer_type from app_private.orders o
  join app_private.designs d on d.design_id=o.design_id
  join app_private.design_requests r on r.design_request_id=d.source_design_request_id
  where o.order_id=p_order_id;
$$;
revoke all on function app_private.order_declared_buyer_type(uuid) from public,anon,authenticated,service_role;
grant execute on function app_private.order_declared_buyer_type(uuid) to weavelink_orders;

do $$
declare def text; patched text;
begin
  def := pg_get_functiondef('app_private.sales_lead_detail(text,uuid)'::regprocedure);
  patched := replace(def, $a$'requested_deadline',r.requested_deadline,$a$,
    $b$'requested_deadline',r.requested_deadline,'buyer_type',r.buyer_type,'estimated_quantity',r.estimated_quantity,'contact_phone',r.contact_phone,'company_name',r.company_name,$b$);
  if patched = def then raise exception 'sales_lead_detail anchor not found'; end if;
  execute patched;

  def := pg_get_functiondef('app_private.staff_customer_design_read(text,uuid,uuid)'::regprocedure);
  patched := replace(def, $a$or exists(select 1 from app_private.design_feedback f$a$,
    $b$or exists(select 1 from app_private.design_version_mockups m join app_private.design_versions v using(design_version_id) where v.design_id=d.design_id and m.asset_id=p_asset_id)
       or exists(select 1 from app_private.design_feedback f$b$);
  if patched = def then raise exception 'staff_customer_design_read asset anchor not found'; end if;
  def := patched;
  patched := replace(def, $a$'change_note',v.change_note,$a$,
    $b$'change_note',v.change_note,'mockup_asset_id',(select m.asset_id from app_private.design_version_mockups m where m.design_version_id=v.design_version_id),$b$);
  if patched = def then raise exception 'staff_customer_design_read version anchor not found'; end if;
  execute patched;
end $$;
