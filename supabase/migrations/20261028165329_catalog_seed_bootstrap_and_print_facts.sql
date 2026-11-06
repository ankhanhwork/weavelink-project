-- Preserve canonical seed UUIDs/versions during administrator-only empty-catalog bootstrap.
-- Runtime roles cannot assume postgres; the application never enables this setting.
create or replace function app_private.guard_catalog_product() returns trigger
language plpgsql security invoker set search_path='' as $$
begin
  if TG_OP='INSERT' and current_user='postgres' and current_setting('weavelink.catalog_bootstrap',true)='on' then
    new.ever_published := new.status<>'Draft'; return new;
  end if;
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
create or replace function app_private.guard_catalog_snapshot() returns trigger
language plpgsql security invoker set search_path='' as $$
declare p app_private.products; v integer;
begin
  if TG_OP='INSERT' and current_user='postgres' and current_setting('weavelink.catalog_bootstrap',true)='on' then return new; end if;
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
-- MFG-04 section 9 explicitly supports Direct print for these two classroom materials.
alter table app_private.print_methods add column compatible_materials_json jsonb check(compatible_materials_json is null or jsonb_typeof(compatible_materials_json)='array');
alter table app_private.print_methods add column incompatible_materials_json jsonb check(incompatible_materials_json is null or jsonb_typeof(incompatible_materials_json)='array');
update app_private.print_methods set compatible_materials_json='["100% cotton","65/35 cotton-polyester"]' where name='Direct print';
