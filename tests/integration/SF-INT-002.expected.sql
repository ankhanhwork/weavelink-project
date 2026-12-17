-- SF-INT-002 independent oracle for the public catalog (MFG-04 BR-008/BR-010, S14, S15). Read-only.
-- Written from the pricing rule (tier containing the MOQ, else the lowest reachable tier, plus the cheapest fabric),
-- not from the app code. Run it (e.g. Supabase MCP execute_sql) and save the JSON row as expected.json.
with pub as (
  select p.product_id, v.product_version_id, v.category, v.base_unit_price_vnd, v.min_order_quantity moq,
    coalesce((select min(m.option_surcharge_vnd) from app_private.product_materials m where m.product_version_id=v.product_version_id), 0) fabric
  from app_private.products p join app_private.product_versions v on v.product_id=p.product_id and v.version=p.current_version
  where p.status='Published'),
priced as (
  select pub.*, coalesce(
    (select t.unit_price_vnd from app_private.volume_pricing_tiers t where t.product_version_id=pub.product_version_id and pub.moq >= t.quantity_from and (t.quantity_to is null or pub.moq <= t.quantity_to) limit 1),
    (select t.unit_price_vnd from app_private.volume_pricing_tiers t where t.product_version_id=pub.product_version_id and (t.quantity_to is null or t.quantity_to >= pub.moq) order by t.quantity_from limit 1),
    pub.base_unit_price_vnd) + pub.fabric price_from from pub),
hidden as (select distinct on (status) status, product_id from app_private.products where status <> 'Published' order by status, product_id)
select jsonb_build_object('computed_at', now(),
  'published', (select jsonb_agg(jsonb_build_object('product_id', product_id, 'category', category, 'price_from', price_from,
      'sizes', (select coalesce(jsonb_agg(s.size_label), '[]') from app_private.product_sizes s where s.product_version_id=priced.product_version_id)) order by product_id) from priced),
  'unpublished', (select jsonb_agg(jsonb_build_object('status', status, 'product_id', product_id) order by status) from hidden)) expected;
