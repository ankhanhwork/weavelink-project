-- MFG-04 FR-001/002, BR-001/002/009. All fixtures roll back.
begin;
-- include: catalog-fixture.sql
do $test$
declare
  published uuid := gen_random_uuid();
  hidden uuid := gen_random_uuid();
  draft uuid := gen_random_uuid();
begin
  assert to_regclass('app_private.products') is not null, 'Catalog migration is missing';
  assert to_regclass('app_private.product_versions') is not null, 'Catalog version migration is missing';
  assert not has_table_privilege('anon','app_private.products','SELECT');
  assert not has_table_privilege('authenticated','app_private.product_versions','SELECT');
  assert not has_table_privilege('weavelink_catalog','app_private.products','INSERT');
  perform pg_temp.catalog_fixture(published,'FIXTURE-PUBLISHED','Published');
  perform pg_temp.catalog_fixture(hidden,'FIXTURE-HIDDEN','Hidden');
  perform pg_temp.catalog_fixture(draft,'FIXTURE-DRAFT','Draft');
  begin
    insert into app_private.products(sku,status,current_version) values('FIXTURE-PUBLISHED','Draft',1);
    raise exception 'Duplicate SKU accepted';
  exception when unique_violation then null; end;
  begin
    insert into app_private.product_versions(product_id,version,name,category,branch,base_unit_price_vnd,min_order_quantity,max_units_per_order)
      values(draft,3,'Synthetic Invalid','Fixture','Đồng phục',-1,10,100);
    raise exception 'Negative price accepted';
  exception when check_violation then null; end;
  set local role weavelink_catalog;
  assert exists(select 1 from app_private.products where product_id=published);
  assert not exists(select 1 from app_private.products where product_id in (hidden,draft));
  assert (select count(*)=1 from app_private.product_versions where product_id=published);
  assert not exists(select 1 from app_private.product_versions where product_id in (hidden,draft));
  reset role;
  insert into app_private.product_versions(product_id,version,name) values(published,3,'Synthetic Hidden');
  update app_private.products set status='Hidden',current_version=3 where product_id=published;
  set local role weavelink_catalog;
  assert not exists(select 1 from app_private.products where product_id=published), 'Hidden product remained visible';
  assert not exists(select 1 from app_private.product_versions where product_id=published), 'Hidden version remained visible';
  reset role;
end;
$test$;
select 'PASS catalog identity, price constraints and current Published-only visibility' as result;
rollback;
