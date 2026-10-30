-- MFG-04 FR-006..011: backend-only writes, append-only versions and retry ledger.
create role weavelink_catalog_writer nologin noinherit;
grant usage on schema app_private to weavelink_catalog_writer;
grant weavelink_catalog_writer to weavelink_web, postgres;
alter table app_private.products add column ever_published boolean not null default false;
update app_private.products set ever_published=true where status<>'Draft';

create table app_private.catalog_mutations (
  actor_id uuid not null references app_private.users(user_id),
  key uuid not null, payload jsonb not null, result jsonb not null,
  created_at timestamptz not null default now(), primary key(actor_id,key)
);
alter table app_private.catalog_mutations enable row level security;
revoke all on app_private.catalog_mutations from public,anon,authenticated,service_role;
grant select,insert on app_private.catalog_mutations to weavelink_catalog_writer;
create policy writer_mutations on app_private.catalog_mutations to weavelink_catalog_writer using(true) with check(true);

do $roles$
declare t text;
begin
  foreach t in array array['products','product_versions','product_sizes','product_colors','product_materials',
    'volume_pricing_tiers','product_options','print_areas','product_images'] loop
    execute format('grant select,insert,delete on app_private.%I to weavelink_catalog_writer',t);
    execute format('create policy writer_catalog on app_private.%I to weavelink_catalog_writer using(true) with check(true)',t);
  end loop;
end $roles$;
grant update on app_private.products to weavelink_catalog_writer;
grant select on app_private.assets,app_private.material_profiles,app_private.print_methods to weavelink_catalog_writer;
create policy writer_safe_assets on app_private.assets for select to weavelink_catalog_writer
 using(ownership='Dony' and scan_status='Safe' and mime_type in ('PNG','JPEG','WebP') and size_bytes<=10485760);
create policy writer_materials on app_private.material_profiles for select to weavelink_catalog_writer using(true);
create policy writer_methods on app_private.print_methods for select to weavelink_catalog_writer using(true);

create function app_private.guard_catalog_product() returns trigger
language plpgsql security invoker set search_path='' as $$
begin
  if TG_OP='DELETE' then
    if old.status<>'Draft' or old.ever_published then raise exception 'HARD_DELETE_FORBIDDEN' using errcode='23514'; end if;
    return old;
  end if;
  if TG_OP='UPDATE' then
    if old.status='Archived' or new.current_version<>old.current_version+1 or
      (old.status='Draft' and new.status not in ('Draft','Published')) or
      (old.status in ('Published','Hidden') and new.status not in ('Published','Hidden','Archived')) then
      raise exception 'INVALID_TRANSITION_OR_VERSION' using errcode='23514';
    end if;
    new.ever_published := old.ever_published or new.status='Published';
  else
    if new.status<>'Draft' or new.current_version<>1 then raise exception 'CREATE_DRAFT_REQUIRED' using errcode='23514'; end if;
    new.ever_published := false;
  end if;
  new.updated_at := now();
  return new;
end $$;
revoke all on function app_private.guard_catalog_product() from public,anon,authenticated,service_role;
create trigger guard_catalog_product before insert or update or delete on app_private.products
 for each row execute function app_private.guard_catalog_product();

-- Child rows can only be appended to a new version, never to a committed current snapshot.
create function app_private.guard_catalog_snapshot() returns trigger
language plpgsql security invoker set search_path='' as $$
declare p app_private.products; v integer;
begin
  if TG_TABLE_NAME='product_versions' then
    select * into p from app_private.products where product_id=coalesce(new.product_id,old.product_id);
    v := coalesce(new.version,old.version);
  else
    select x.* into p from app_private.products x join app_private.product_versions y using(product_id)
     where y.product_version_id=coalesce(new.product_version_id,old.product_version_id);
    select version into v from app_private.product_versions where product_version_id=coalesce(new.product_version_id,old.product_version_id);
  end if;
  if TG_OP='DELETE' and p.status='Draft' and not p.ever_published then return old; end if;
  if TG_OP<>'INSERT' or (v<=p.current_version and not (p.current_version=1 and p.status='Draft' and p.created_at=now())) then
    raise exception 'IMMUTABLE_PRODUCT_VERSION' using errcode='23514';
  end if;
  return new;
end $$;
revoke all on function app_private.guard_catalog_snapshot() from public,anon,authenticated,service_role;
do $snapshots$
declare t text;
begin
  foreach t in array array['product_versions','product_sizes','product_colors','product_materials',
    'volume_pricing_tiers','product_options','print_areas','product_images'] loop
    execute format('create trigger guard_snapshot before insert or update or delete on app_private.%I for each row execute function app_private.guard_catalog_snapshot()',t);
  end loop;
end $snapshots$;

create function app_private.validate_catalog_publication() returns trigger
language plpgsql security invoker set search_path='' as $$
declare v app_private.product_versions; n integer; first_quantity integer; invalid boolean;
begin
  -- Read final transaction state, including options inserted after the product row.
  if not exists(select 1 from app_private.products where product_id=new.product_id and status='Published') then return null; end if;
  select x.* into v from app_private.product_versions x join app_private.products p using(product_id)
    where p.product_id=new.product_id and x.version=p.current_version;
  if v.name is null or v.category is null or v.branch is null or v.base_unit_price_vnd is null or
    v.min_order_quantity is null or v.min_order_quantity<10 or v.max_units_per_order is null or
    not exists(select 1 from app_private.product_sizes where product_version_id=v.product_version_id) or
    not exists(select 1 from app_private.product_colors where product_version_id=v.product_version_id) or
    not exists(select 1 from app_private.product_materials where product_version_id=v.product_version_id) or
    not exists(select 1 from app_private.product_images i join app_private.assets a using(asset_id)
     where i.product_version_id=v.product_version_id and a.ownership='Dony' and a.scan_status='Safe'
       and a.mime_type in ('PNG','JPEG','WebP') and a.size_bytes<=10485760) then
    raise exception 'PUBLICATION_INCOMPLETE' using errcode='23514';
  end if;
  select count(*),min(quantity_from) into n,first_quantity from app_private.volume_pricing_tiers where product_version_id=v.product_version_id;
  select exists(select 1 from (
    select quantity_from,lag(quantity_to,1,0) over(order by quantity_from) previous_to,
      row_number() over(order by quantity_from) row_num
    from app_private.volume_pricing_tiers where product_version_id=v.product_version_id
  ) t where row_num>1 and (previous_to is null or previous_to>=quantity_from)) into invalid;
  if n not between 1 and 10 or first_quantity<>1 or invalid then raise exception 'INVALID_TIERS' using errcode='23514'; end if;
  return null;
end $$;
revoke all on function app_private.validate_catalog_publication() from public,anon,authenticated,service_role;
create constraint trigger validate_catalog_publication after insert or update on app_private.products
 deferrable initially deferred for each row execute function app_private.validate_catalog_publication();
