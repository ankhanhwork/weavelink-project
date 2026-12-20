-- SYS-INT-003 reference data: stored prices only; the script derives every expected amount from the written rules. Read-only.
with v as (select pr.sku, v.* from app_private.products pr join app_private.product_versions v on v.product_id = pr.product_id and v.version = pr.current_version where pr.sku = 'WL-POLO-002')
select jsonb_build_object('computed_at', now(), 'sku', v.sku, 'product_id', v.product_id, 'shipping_vnd', app_private.quote_shipping_vnd(), 'material', '65/35 cotton-polyester',
  'small_tier_vnd', (select t.unit_price_vnd from app_private.volume_pricing_tiers t where t.product_version_id = v.product_version_id order by t.quantity_from limit 1),
  'material_surcharge_vnd', (select m.option_surcharge_vnd from app_private.product_materials m where m.product_version_id = v.product_version_id and m.material_label_snapshot = '65/35 cotton-polyester')) expected
from v;
