# Proposed development database access for Staff catalog

Status: **applied to the development project** as migration `20261028094904_catalog_admin_read`, after the owner explicitly approved these privileges. The first attempt was rejected by automatic review before that approval.

Purpose: allow the server-side Staff endpoint, after resolving an active SalesAdmin session, to read current product metadata in all four statuses. Draft and Hidden products must remain inaccessible to Storefront and browser database roles.

```sql
create role weavelink_catalog_admin nologin noinherit;
grant usage on schema app_private to weavelink_catalog_admin;
grant weavelink_catalog_admin to weavelink_web;
grant weavelink_catalog_admin to postgres;
grant select on app_private.products, app_private.product_versions to weavelink_catalog_admin;
create policy catalog_admin_read_products on app_private.products for select to weavelink_catalog_admin using (true);
create policy catalog_admin_read_current_version on app_private.product_versions for select to weavelink_catalog_admin using (
  exists(select 1 from app_private.products p where p.product_id=product_versions.product_id and p.current_version=product_versions.version)
);
```

This gives the shared runtime database login the ability to assume the read-only role: if runtime credentials or backend code are compromised, unpublished product metadata could be read. It grants no insert, update, or delete privileges. Application authorization must be enforced before switching roles. PostgreSQL administrator membership is for rollback-only verification. The applied migration is recorded in `supabase/migrations/20261028094904_catalog_admin_read.sql`. Rollback-only RLS/grant checks, a real local SalesAdmin list request, unauthenticated denial and the security advisor passed. Cross-portal denial for this list remains to be tested directly. Product editing and publishing require separate designs and privileges.
