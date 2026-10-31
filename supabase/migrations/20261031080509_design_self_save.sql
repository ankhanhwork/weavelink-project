-- MFG-05 FR-001..004; additive self-design slice, no existing snapshot changes.
create role weavelink_design nologin noinherit;
grant usage on schema app_private to weavelink_design;
grant weavelink_design to weavelink_web, postgres;

create table app_private.designs (
  design_id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references app_private.users(user_id),
  product_id uuid not null references app_private.products(product_id),
  -- FK is added with the service-request slice; no fabricated requests for self-design.
  source_design_request_id uuid,
  status text not null check(status in ('Draft','Saved','ProofDelivered','Delivered')),
  current_version integer not null check(current_version>0),
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create index designs_customer_updated_idx on app_private.designs(customer_id,updated_at desc,design_id);
create index designs_product_idx on app_private.designs(product_id);
create table app_private.design_versions (
  design_version_id uuid primary key default gen_random_uuid(),
  design_id uuid not null references app_private.designs(design_id),
  version integer not null check(version>0),
  product_version_id uuid not null references app_private.product_versions(product_version_id),
  source text not null check(source in ('CustomerUploaded','CustomerProvidedImport','DonyTechnicalAdjustment','DonyDesign')),
  review_state text not null check(review_state in ('Draft','SharedForReview','Approved','Superseded')),
  uploader_user_id uuid not null references app_private.users(user_id),
  original_channel text not null, change_note text,
  configuration_json jsonb not null check(jsonb_typeof(configuration_json)='object'),
  created_at timestamptz not null default now(), creation_tx bigint not null default txid_current(),
  unique(design_id,version)
);
create index design_versions_product_idx on app_private.design_versions(product_version_id);
create index design_versions_uploader_idx on app_private.design_versions(uploader_user_id);
create table app_private.design_placements (
  placement_id uuid primary key default gen_random_uuid(),
  design_version_id uuid not null references app_private.design_versions(design_version_id),
  asset_id uuid not null references app_private.assets(asset_id),
  original_asset_id uuid references app_private.assets(asset_id),
  side text not null check(side in ('Front','Back')),
  x_mm numeric not null check(x_mm>=0), y_mm numeric not null check(y_mm>=0),
  width_mm numeric not null check(width_mm>0), height_mm numeric not null check(height_mm>0),
  processing_method text not null check(processing_method in ('Original','SolidBackgroundRemoval')),
  check((processing_method='Original' and original_asset_id is null) or
    (processing_method='SolidBackgroundRemoval' and original_asset_id is not null and original_asset_id<>asset_id)),
  unique(design_version_id,asset_id)
);
create index design_placements_asset_idx on app_private.design_placements(asset_id);
create index design_placements_original_idx on app_private.design_placements(original_asset_id);
create table app_private.design_mutations (
  actor_id uuid not null references app_private.users(user_id), key uuid not null,
  payload jsonb not null, result jsonb not null, created_at timestamptz not null default now(),
  primary key(actor_id,key)
);
do $$ declare t text; begin
  foreach t in array array['designs','design_versions','design_placements','design_mutations'] loop
    execute format('alter table app_private.%I enable row level security',t);
    execute format('revoke all on app_private.%I from public,anon,authenticated,service_role',t);
    execute format('grant select,insert on app_private.%I to weavelink_design',t);
  end loop;
  foreach t in array array['products','product_versions','product_sizes','product_colors','product_materials','product_options','print_areas','product_mockup_templates','print_methods'] loop
    execute format('grant select on app_private.%I to weavelink_design',t);
    execute format('create policy design_rules_read on app_private.%I for select to weavelink_design using(true)',t);
  end loop;
end $$;
grant update(current_version,status,updated_at) on app_private.designs to weavelink_design;
-- Row lock only; catalog identity trigger prevents changing this key.
grant update(product_id) on app_private.products to weavelink_design;
create policy design_product_lock on app_private.products for update to weavelink_design using(status='Published') with check(false);
create policy design_owner on app_private.designs to weavelink_design
 using(customer_id=nullif(current_setting('app.design_customer',true),'')::uuid)
 with check(customer_id=nullif(current_setting('app.design_customer',true),'')::uuid and source_design_request_id is null);
create policy design_version_owner on app_private.design_versions to weavelink_design
 using(source='CustomerUploaded' and review_state='Approved' and exists(select 1 from app_private.designs d where d.design_id=design_versions.design_id))
 with check(source='CustomerUploaded' and review_state='Approved' and uploader_user_id=nullif(current_setting('app.design_customer',true),'')::uuid
   and exists(select 1 from app_private.designs d where d.design_id=design_versions.design_id and d.source_design_request_id is null));
create policy design_placement_owner on app_private.design_placements to weavelink_design
 using(exists(select 1 from app_private.design_versions v where v.design_version_id=design_placements.design_version_id))
 with check(exists(select 1 from app_private.design_versions v where v.design_version_id=design_placements.design_version_id and v.creation_tx=txid_current())
   and exists(select 1 from app_private.assets a where a.asset_id=design_placements.asset_id and a.owner_user_id=nullif(current_setting('app.design_customer',true),'')::uuid and a.scan_status='Safe')
   and (original_asset_id is null or exists(select 1 from app_private.assets a where a.asset_id=design_placements.original_asset_id and a.owner_user_id=nullif(current_setting('app.design_customer',true),'')::uuid and a.scan_status='Safe')));
create policy design_mutation_owner on app_private.design_mutations to weavelink_design
 using(actor_id=nullif(current_setting('app.design_customer',true),'')::uuid)
 with check(actor_id=nullif(current_setting('app.design_customer',true),'')::uuid);
grant select,insert on app_private.assets to weavelink_design;
create policy design_assets_read on app_private.assets for select to weavelink_design
 using((ownership='User' and owner_user_id=nullif(current_setting('app.design_customer',true),'')::uuid)
   or (ownership='Dony' and exists(select 1 from app_private.product_mockup_templates t where t.base_asset_id=assets.asset_id))) ;
create policy design_assets_insert on app_private.assets for insert to weavelink_design
 with check(ownership='User' and owner_user_id=nullif(current_setting('app.design_customer',true),'')::uuid
   and scan_status='Safe' and mime_type in ('PNG','JPEG','WebP') and size_bytes between 1 and 10485760
   and storage_key ~ '^design-images/[a-f0-9-]{36}\.(png|jpg|webp)$');

create function app_private.guard_design_content() returns trigger language plpgsql security invoker set search_path='' as $$
begin
  if TG_OP='INSERT' and TG_TABLE_NAME='design_placements' then
    if exists(select 1 from app_private.design_versions v where v.design_version_id=new.design_version_id and v.creation_tx=txid_current()) then return new; end if;
  end if;
  raise exception 'IMMUTABLE_DESIGN_CONTENT' using errcode='23514';
end $$;
revoke all on function app_private.guard_design_content() from public,anon,authenticated,service_role;
create trigger design_version_immutable before update or delete on app_private.design_versions for each row execute function app_private.guard_design_content();
create trigger design_placement_immutable before insert or update or delete on app_private.design_placements for each row execute function app_private.guard_design_content();
create trigger design_mutation_immutable before update or delete on app_private.design_mutations for each row execute function app_private.guard_design_content();

create function app_private.guard_self_design_version() returns trigger language plpgsql security invoker set search_path='' as $$
begin
  if new.customer_id is distinct from old.customer_id or new.product_id is distinct from old.product_id
    or new.source_design_request_id is distinct from old.source_design_request_id or new.current_version<>old.current_version+1 then
    raise exception 'INVALID_DESIGN_VERSION' using errcode='23514';
  end if;
  return new;
end $$;
revoke all on function app_private.guard_self_design_version() from public,anon,authenticated,service_role;
create trigger self_design_next_version before update on app_private.designs for each row execute function app_private.guard_self_design_version();

create function app_private.check_self_design_version() returns trigger language plpgsql security invoker set search_path='' as $$
begin
  if not exists(select 1 from app_private.design_versions v join app_private.product_versions p using(product_version_id)
    where v.design_id=new.design_id and v.version=new.current_version and p.product_id=new.product_id) then
    raise exception 'DESIGN_VERSION_REQUIRED' using errcode='23514';
  end if;
  return null;
end $$;
revoke all on function app_private.check_self_design_version() from public,anon,authenticated,service_role;
create constraint trigger self_design_current_version after insert or update on app_private.designs
 deferrable initially deferred for each row execute function app_private.check_self_design_version();

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
 values('design-images','design-images',false,10485760,array['image/png','image/jpeg','image/webp']);
