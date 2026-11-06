create role weavelink_catalog_admin nologin noinherit;
grant usage on schema app_private to weavelink_catalog_admin;
grant weavelink_catalog_admin to weavelink_web;
grant weavelink_catalog_admin to postgres;
grant select on app_private.products, app_private.product_versions to weavelink_catalog_admin;
create policy catalog_admin_read_products on app_private.products for select to weavelink_catalog_admin using (true);
create policy catalog_admin_read_current_version on app_private.product_versions for select to weavelink_catalog_admin using (
  exists(select 1 from app_private.products p where p.product_id=product_versions.product_id and p.current_version=product_versions.version)
);
