import "server-only";
import { withCatalogConnection } from "@weavelink/auth/catalog-db";
import { catalogInput } from "./catalog-input.ts";

const order = { name: "v.name", unit_price_vnd: "v.base_unit_price_vnd", created_at: "v.created_at" } as const;
const source = `from app_private.products p join app_private.product_versions v on v.product_id=p.product_id and v.version=p.current_version where p.status='Published' and ($1::text is null or v.category=$1)
  and ($2::text is null or position(lower($2) in lower(v.name))>0 or position(lower($2) in lower(p.sku))>0 or position(lower($2) in lower(v.category))>0)
  and ($3::text is null or exists(select 1 from app_private.product_sizes s where s.product_version_id=v.product_version_id and s.size_label=$3))
  and ($4::text is null or exists(select 1 from app_private.product_colors c where c.product_version_id=v.product_version_id and c.color_label=$4))`;
function vnd(value: unknown): number {
  if (typeof value !== "string" || !/^\d+$/.test(value)) throw new Error("Invalid catalog price");
  const amount = Number(value);
  if (!Number.isSafeInteger(amount)) throw new Error("Catalog price exceeds supported range");
  return amount;
}

export async function readCatalog(params: URLSearchParams) {
  return withCatalogConnection(async client => {
    const categoryRows = await client.query<{category: string}>("select distinct category from app_private.product_versions where category is not null order by category");
    const categories = categoryRows.rows.map(row => row.category);
    const sizes = (await client.query<{size_label:string}>("select distinct size_label from app_private.product_sizes order by size_label")).rows.map(row => row.size_label);
    const colors = (await client.query<{color_label:string}>("select distinct color_label from app_private.product_colors order by color_label")).rows.map(row => row.color_label);
    const input = catalogInput(params, categories, {sizes, colors});
    const filters = [input.category, input.q, input.size, input.color];
    const count = await client.query<{total: string}>(`select count(*)::text as total ${source}`, filters);
    const total = Number(count.rows[0].total);
    if (!Number.isSafeInteger(total)) throw new Error("Catalog count exceeds supported range");
    const page = await client.query(`select p.product_id,p.sku,v.product_version_id,v.name,v.category,v.branch,v.base_unit_price_vnd,v.min_order_quantity,v.max_units_per_order,
      (select i.asset_id from app_private.product_images i join app_private.assets a on a.asset_id=i.asset_id where i.product_version_id=v.product_version_id order by i.display_order limit 1) as image_id
      ${source} order by ${order[input.sort]},p.product_id limit $5 offset $6`,
      [...filters,input.pageSize,(input.page-1)*input.pageSize]);
    const products = page.rows.map(row => ({ ...row, base_unit_price_vnd: vnd(row.base_unit_price_vnd) }));
    return { products, total, page: input.page, pageSize: input.pageSize, categories, sizes, colors };
  });
}

export async function readProduct(productId: string) {
  if (!/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(productId)) return null;
  return withCatalogConnection(async client => {
    const result = await client.query(`select p.product_id,p.sku,v.product_version_id,v.name,v.description,v.category,v.branch,
      v.base_unit_price_vnd,v.min_order_quantity,v.max_units_per_order,
      coalesce((select jsonb_agg(s.size_label order by s.display_order,s.size_label) from app_private.product_sizes s where s.product_version_id=v.product_version_id),'[]') as sizes,
      coalesce((select jsonb_agg(c.color_label order by c.display_order,c.color_label) from app_private.product_colors c where c.product_version_id=v.product_version_id),'[]') as colors,
      coalesce((select jsonb_agg(jsonb_build_object('label',m.material_label_snapshot,'surcharge_vnd',m.option_surcharge_vnd::text) order by m.material_label_snapshot) from app_private.product_materials m where m.product_version_id=v.product_version_id),'[]') as materials,
      coalesce((select jsonb_agg(jsonb_build_object('type',o.option_type,'value',o.option_value,'surcharge_vnd',o.option_surcharge_vnd::text) order by o.option_type,o.option_value) from app_private.product_options o where o.product_version_id=v.product_version_id),'[]') as options,
      coalesce((select jsonb_agg(jsonb_build_object('from',t.quantity_from,'to',t.quantity_to,'unit_price_vnd',t.unit_price_vnd::text) order by t.quantity_from) from app_private.volume_pricing_tiers t where t.product_version_id=v.product_version_id),'[]') as tiers,
      coalesce((select jsonb_agg(i.asset_id order by i.display_order) from app_private.product_images i join app_private.assets a on a.asset_id=i.asset_id where i.product_version_id=v.product_version_id),'[]') as safe_image_ids
      from app_private.products p join app_private.product_versions v on v.product_id=p.product_id and v.version=p.current_version
      where p.status='Published' and p.product_id=$1`, [productId]);
    const row = result.rows[0];
    if (!row) return null;
    return { ...row, base_unit_price_vnd: vnd(row.base_unit_price_vnd),
      materials: row.materials.map((item: {surcharge_vnd: string}) => ({ ...item, surcharge_vnd: vnd(item.surcharge_vnd) })),
      options: row.options.map((item: {surcharge_vnd: string}) => ({ ...item, surcharge_vnd: vnd(item.surcharge_vnd) })),
      tiers: row.tiers.map((item: {unit_price_vnd: string}) => ({ ...item, unit_price_vnd: vnd(item.unit_price_vnd) })) };
  });
}
