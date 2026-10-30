-- S16 read-only access checks. Run after the separately approved migration; fixtures roll back.
begin;
-- include: catalog-fixture.sql
do $test$
declare draft_id uuid := gen_random_uuid(); published_id uuid := gen_random_uuid();
begin
  assert exists(select 1 from pg_roles where rolname='weavelink_catalog_admin'), 'Catalog admin role missing';
  assert not has_table_privilege('anon','app_private.products','select');
  assert not has_table_privilege('authenticated','app_private.products','select');
  assert not has_table_privilege('weavelink_catalog_admin','app_private.products','insert');
  assert not has_table_privilege('weavelink_catalog_admin','app_private.products','update');
  assert not has_table_privilege('weavelink_catalog_admin','app_private.products','delete');
  perform pg_temp.catalog_fixture(draft_id,'ADMIN-TEST-DRAFT','Draft');
  perform pg_temp.catalog_fixture(published_id,'ADMIN-TEST-PUBLISHED','Published');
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
