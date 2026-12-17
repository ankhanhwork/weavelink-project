-- Owner decision 2026-12-12: assigned Sales read Active contract templates (only their published version).
-- Read-only: create, edit, publish and archive stay Sales Admin only through the existing policies.
create policy contract_templates_sales_read on app_private.contract_templates for select to weavelink_orders
  using (current_setting('app.order_role', true) = 'Sales' and status = 'Active');
create policy contract_template_versions_sales_read on app_private.contract_template_versions for select to weavelink_orders
  using (
    current_setting('app.order_role', true) = 'Sales'
    and exists (
      select 1 from app_private.contract_templates t
      where t.template_id = contract_template_versions.template_id and t.status = 'Active' and t.active_version = contract_template_versions.version
    )
  );
