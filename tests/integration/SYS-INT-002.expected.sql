-- SYS-INT-002 reference data for the order flow (MFG-04 BR-008 tiers, MFG-06 owner decisions 2026-12-16). Read-only.
-- Returns stored prices and limits only; the script derives each expected total from the written rules, not from app code.
-- Run it (e.g. Supabase MCP execute_sql) and save the JSON row as expected.json.
select jsonb_build_object('computed_at', now(), 'sku', p.sku, 'product_id', p.product_id,
  'moq', v.min_order_quantity, 'max', v.max_units_per_order, 'shipping_vnd', app_private.quote_shipping_vnd(),
  'sizes', (select jsonb_agg(s.size_label order by s.display_order) from app_private.product_sizes s where s.product_version_id = v.product_version_id),
  'tiers', (select jsonb_agg(jsonb_build_object('from', t.quantity_from, 'to', t.quantity_to, 'price', t.unit_price_vnd) order by t.quantity_from)
            from app_private.volume_pricing_tiers t where t.product_version_id = v.product_version_id),
  'material', '65/35 cotton-polyester',
  'material_surcharge_vnd', (select m.option_surcharge_vnd from app_private.product_materials m where m.product_version_id = v.product_version_id and m.material_label_snapshot = '65/35 cotton-polyester')) expected
from app_private.products p join app_private.product_versions v on v.product_id = p.product_id and v.version = p.current_version
where p.sku = 'WL-POLO-002';
