import "server-only";
import { withCatalogConnection } from "@weavelink/auth/catalog-db";
import { catalogInput } from "./catalog-input.ts";
import {searchProducts} from "./product-search.ts";
import type {SearchProduct} from "./product-search.ts";
import {catalogChoices,synonymSetVersion,popularityVersion,popularKeywords} from "./search-config.ts";
import {presentCatalogProduct} from "./catalog-presentation.ts";
import {CATALOG_LINES,displayName,groupStyles,materialVariants,styleName} from "./catalog-styles.ts";

function vnd(value: unknown): number {
  if (typeof value !== "string" || !/^\d+$/.test(value)) throw new Error("Invalid catalog price");
  const amount = Number(value);
  if (!Number.isSafeInteger(amount)) throw new Error("Catalog price exceeds supported range");
  return amount;
}

export async function readCatalog(params: URLSearchParams) {
  const input=catalogInput(params,catalogChoices.categories,catalogChoices);
  return withCatalogConnection(async client => {
    // shortcut: request-local index is sized for the specified 50-product classroom catalogue; profile before scaling.
    const rows=await client.query(`select p.product_id,p.sku,p.current_version,v.product_version_id,v.name,v.category,v.branch,v.keywords,v.created_at,v.base_unit_price_vnd,v.min_order_quantity,v.max_units_per_order,
      coalesce((select jsonb_agg(s.size_label order by s.display_order) from app_private.product_sizes s where s.product_version_id=v.product_version_id),'[]') as sizes,
      coalesce((select jsonb_agg(c.color_label order by c.display_order) from app_private.product_colors c where c.product_version_id=v.product_version_id),'[]') as colors,
      coalesce((select jsonb_agg(m.material_label_snapshot) from app_private.product_materials m where m.product_version_id=v.product_version_id),'[]') as materials,
      (select i.asset_id from app_private.product_images i join app_private.assets a on a.asset_id=i.asset_id where i.product_version_id=v.product_version_id order by i.display_order limit 1) as image_id,
      (select a.storage_key like 'demo-assets/%' or p.sku like 'DEMO-MFG04-%' from app_private.product_images i join app_private.assets a on a.asset_id=i.asset_id where i.product_version_id=v.product_version_id order by i.display_order limit 1) as image_is_demo
      from app_private.products p join app_private.product_versions v on v.product_id=p.product_id and v.version=p.current_version where p.status='Published'`);
    const all=rows.rows.map(row=>presentCatalogProduct({...row,base_unit_price_vnd:vnd(row.base_unit_price_vnd)})) as (SearchProduct & {base_unit_price_vnd:number;sizes:string[];created_at:string;image_id:string|null;image_is_demo:boolean;catalog_image_url?:string;min_order_quantity:number;max_units_per_order:number;branch:string;current_version:number;product_version_id:string})[];
    const {matches,corrections}=searchProducts(all,input.q??"");
    const eligible=matches.filter(({product:p})=>(!input.category||p.category===input.category)&&(!input.size||p.sizes.includes(input.size))&&(!input.color||p.colors.includes(input.color))&&(!input.material||p.materials.includes(input.material))&&(input.minPrice===null||p.base_unit_price_vnd>=input.minPrice)&&(input.maxPrice===null||p.base_unit_price_vnd<=input.maxPrice));
    const suggestions=eligible.slice(0,input.q?10:4).map(m=>({...m.product,match_reasons:m.match_reasons}));
    if(input.sort!=="relevance")eligible.sort((a,b)=>input.sort==="unit_price_vnd"?a.product.base_unit_price_vnd-b.product.base_unit_price_vnd||a.product.product_id.localeCompare(b.product.product_id):input.sort==="created_at"?String(a.product.created_at).localeCompare(String(b.product.created_at))||a.product.product_id.localeCompare(b.product.product_id):a.product.name.localeCompare(b.product.name,"vi")||a.product.product_id.localeCompare(b.product.product_id));
    // Catalog view (`view=styles`): one card per garment style of the three demo lines; other callers keep the full product list.
    const cards=input.styles?groupStyles(eligible.filter(m=>(CATALOG_LINES as readonly string[]).includes(m.product.category)).map(m=>({...m.product,match_reasons:m.match_reasons}))):null;
    const listed=cards??eligible.map(m=>({...m.product,match_reasons:m.match_reasons}));
    // Offer only categories and keywords that currently reach at least one Published product.
    const categories=catalogChoices.categories.filter(c=>(!input.styles||(CATALOG_LINES as readonly string[]).includes(c))&&all.some(p=>p.category===c));
    const keywords=popularKeywords.filter(k=>searchProducts(all,k).matches.length>0);
    const tally=(pick:(p:(typeof all)[number])=>string[])=>{const n:Record<string,number>={};for(const p of all)for(const v of new Set(pick(p)))n[v]=(n[v]??0)+1;return n;};
    const styleCount=(()=>{const n:Record<string,number>={};for(const s of groupStyles(all))n[s.category]=(n[s.category]??0)+1;return n;})();
    const facets={categories:input.styles?styleCount:tally(p=>[p.category]),sizes:tally(p=>p.sizes),colors:tally(p=>p.colors),materials:tally(p=>p.materials)};
    return {products:listed.slice((input.page-1)*input.pageSize,input.page*input.pageSize),total:listed.length,page:input.page,pageSize:input.pageSize,...catalogChoices,categories,facets,suggestions,corrections:listed.length?[]:corrections,synonym_set_version:synonymSetVersion,popularity_version:popularityVersion,popular_keywords:keywords};
  });
}

export async function readProduct(productId: string) {
  if (!/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(productId)) return null;
  return withCatalogConnection(async client => {
    const result = await client.query(`select p.product_id,p.sku,p.current_version,v.product_version_id,v.name,v.description,v.category,v.branch,
      v.base_unit_price_vnd,v.min_order_quantity,v.max_units_per_order,
      coalesce((select jsonb_agg(s.size_label order by s.display_order,s.size_label) from app_private.product_sizes s where s.product_version_id=v.product_version_id),'[]') as sizes,
      coalesce((select jsonb_agg(c.color_label order by c.display_order,c.color_label) from app_private.product_colors c where c.product_version_id=v.product_version_id),'[]') as colors,
      coalesce((select jsonb_agg(jsonb_build_object('label',m.material_label_snapshot,'surcharge_vnd',m.option_surcharge_vnd::text) order by m.material_label_snapshot) from app_private.product_materials m where m.product_version_id=v.product_version_id),'[]') as materials,
      coalesce((select jsonb_agg(jsonb_build_object('type',o.option_type,'value',o.option_value,'surcharge_vnd',o.option_surcharge_vnd::text) order by o.option_type,o.option_value) from app_private.product_options o where o.product_version_id=v.product_version_id),'[]') as options,
      coalesce((select jsonb_agg(jsonb_build_object('from',t.quantity_from,'to',t.quantity_to,'unit_price_vnd',t.unit_price_vnd::text) order by t.quantity_from) from app_private.volume_pricing_tiers t where t.product_version_id=v.product_version_id),'[]') as tiers,
      coalesce((select jsonb_agg(i.asset_id order by i.display_order) from app_private.product_images i join app_private.assets a on a.asset_id=i.asset_id where i.product_version_id=v.product_version_id),'[]') as safe_image_ids,
      coalesce((select jsonb_agg(i.asset_id order by i.display_order) from app_private.product_images i join app_private.assets a on a.asset_id=i.asset_id where i.product_version_id=v.product_version_id and (a.storage_key like 'demo-assets/%' or p.sku like 'DEMO-MFG04-%')),'[]') as demo_image_ids
      from app_private.products p join app_private.product_versions v on v.product_id=p.product_id and v.version=p.current_version
      where p.status='Published' and p.product_id=$1`, [productId]);
    const row = result.rows[0];
    if (!row) return null;
    return { ...presentCatalogProduct(row), base_unit_price_vnd: vnd(row.base_unit_price_vnd),
      materials: row.materials.map((item: {surcharge_vnd: string}) => ({ ...item, surcharge_vnd: vnd(item.surcharge_vnd) })),
      options: row.options.map((item: {surcharge_vnd: string}) => ({ ...item, surcharge_vnd: vnd(item.surcharge_vnd) })),
      tiers: row.tiers.map((item: {unit_price_vnd: string}) => ({ ...item, unit_price_vnd: vnd(item.unit_price_vnd) })) };
  });
}

// Published products of the same garment style as `productId`, used to offer every material of the style on the product page and in Customize.
export async function readStyleMaterials(productId: string) {
  if (!/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(productId)) return [];
  return withCatalogConnection(async client => {
    const rows = await client.query(`select p.product_id,v.name,v.category,v.base_unit_price_vnd,
      coalesce((select jsonb_agg(m.material_label_snapshot order by m.material_label_snapshot) from app_private.product_materials m where m.product_version_id=v.product_version_id),'[]') as materials
      from app_private.products p join app_private.product_versions v on v.product_id=p.product_id and v.version=p.current_version where p.status='Published'`);
    const all = rows.rows.map(row => ({ ...row, base_unit_price_vnd: vnd(row.base_unit_price_vnd) })) as { product_id: string; name: string; category: string; base_unit_price_vnd: number; materials: string[] }[];
    const current = all.find(p => p.product_id.toLowerCase() === productId.toLowerCase());
    if (!current) return [];
    return materialVariants(all.filter(p => p.category === current.category && displayName(styleName(p.name)) === displayName(styleName(current.name))));
  });
}
