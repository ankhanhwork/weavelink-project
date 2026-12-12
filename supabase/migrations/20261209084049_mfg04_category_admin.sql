-- MFG-04 5.6.1 (owner request 2026-12-09): Sales Admin creates categories and sub-categories and edits their names,
-- order, compare group and reference price key from Staff. Codes never change and rows are never deleted, because
-- product versions, model photos and print rules refer to them.
grant insert on app_private.catalog_categories to weavelink_catalog_writer;
grant update(name_vi,name_en,sort_order,compare_group,price_key) on app_private.catalog_categories to weavelink_catalog_writer;
create policy weavelink_catalog_writer_insert_catalog_categories on app_private.catalog_categories for insert to weavelink_catalog_writer with check(true);
create policy weavelink_catalog_writer_update_catalog_categories on app_private.catalog_categories for update to weavelink_catalog_writer using(true) with check(true);
