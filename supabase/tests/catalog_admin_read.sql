-- S16 read-only access checks. Run after the separately approved migration; fixtures roll back.
begin;
do $test$
declare draft_id uuid := gen_random_uuid(); published_id uuid := gen_random_uuid();
begin
  assert exists(select 1 from pg_roles where rolname='weavelink_catalog_admin'), 'Catalog admin role missing';
  assert not has_table_privilege('anon','app_private.products','select');
  assert not has_table_privilege('authenticated','app_private.products','select');
  assert not has_table_privilege('weavelink_catalog_admin','app_private.products','insert');
  assert not has_table_privilege('weavelink_catalog_admin','app_private.products','update');
  assert not has_table_privilege('weavelink_catalog_admin','app_private.products','delete');
  insert into app_private.products(product_id,sku,status,current_version) values(draft_id,'ADMIN-TEST-DRAFT','Draft',1),(published_id,'ADMIN-TEST-PUBLISHED','Published',1);
  insert into app_private.product_versions(product_id,version,name) values(draft_id,1,'Draft'),(draft_id,2,'Old'),(published_id,1,'Published');
  set local role weavelink_catalog_admin;
  assert exists(select 1 from app_private.products where product_id=draft_id);
  assert (select count(*)=1 from app_private.product_versions where product_id=draft_id);
  reset role;
  set local role weavelink_catalog;
  assert not exists(select 1 from app_private.products where product_id=draft_id);
  assert exists(select 1 from app_private.products where product_id=published_id);
  reset role;
end $test$;
rollback;
