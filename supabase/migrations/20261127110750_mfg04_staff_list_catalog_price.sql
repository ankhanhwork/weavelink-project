-- Staff Products list shows the same "From" price as the catalog card (MOQ tier + cheapest fabric surcharge),
-- so its read-only role may read fabric surcharges and quantity tiers of current product versions.
grant select on app_private.product_materials, app_private.volume_pricing_tiers to weavelink_catalog_admin;
create policy catalog_admin_read_current_materials on app_private.product_materials for select to weavelink_catalog_admin using (
  exists(select 1 from app_private.product_versions v join app_private.products p on p.product_id=v.product_id and p.current_version=v.version where v.product_version_id=product_materials.product_version_id)
);
create policy catalog_admin_read_current_tiers on app_private.volume_pricing_tiers for select to weavelink_catalog_admin using (
  exists(select 1 from app_private.product_versions v join app_private.products p on p.product_id=v.product_id and p.current_version=v.version where v.product_version_id=volume_pricing_tiers.product_version_id)
);
