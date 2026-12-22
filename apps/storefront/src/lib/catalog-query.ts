import "server-only";
import { withCatalogConnection } from "@weavelink/auth/catalog-db";
import type { Lang } from "@weavelink/auth/language";
import { catalogInput } from "./catalog-input.ts";
import {searchProducts} from "./product-search.ts";
import type {SearchProduct} from "./product-search.ts";
import {catalogChoices,synonymSetVersion,popularityVersion,popularKeywords} from "./search-config.ts";
import {cleanDescription,cleanName,presentCatalogProduct} from "./catalog-presentation.ts";
import {CATALOG_LINES,displayName,groupStyles,materialVariants,styleName} from "./catalog-styles.ts";
import {priceSummary} from "../../../../packages/domain/catalog/pricing.ts";

function vnd(value: unknown): number {
  if (typeof value !== "string" || !/^\d+$/.test(value)) throw new Error("Invalid catalog price");
  const amount = Number(value);
  if (!Number.isSafeInteger(amount)) throw new Error("Catalog price exceeds supported range");
  return amount;
}

// S14: the card shows the price at the MOQ and the lowest price a larger order reaches (cheapest material for both).
function cardPrice(row:{base_unit_price_vnd:string;min_order_quantity:number;surcharges?:string[];tiers?:{from:number;to:number|null;unit_price_vnd:string}[]}){
  const surcharges=(row.surcharges??[]).map(vnd),p=priceSummary((row.tiers??[]).map(t=>({...t,unit_price_vnd:vnd(t.unit_price_vnd)})),surcharges,row.min_order_quantity);
  // No tiers yet: base price plus the cheapest fabric.
  const base=vnd(row.base_unit_price_vnd)+(surcharges.length?Math.min(...surcharges):0);
  return {price_from:p?.from??base,price_best:p?.best??base,best_qty:p?.best_qty??row.min_order_quantity};
}

export async function readCatalog(params: URLSearchParams) {
  const input=catalogInput(params,catalogChoices.categories,catalogChoices);
  return withCatalogConnection(async client => {
    // shortcut: request-local index is sized for the specified 50-product classroom catalogue; profile before scaling.
    const rows=await client.query(`select p.product_id,p.sku,p.current_version,v.product_version_id,v.name,v.category,e.copy->>'name' as name_en,e.copy->>'keywords' as keywords_en,coalesce(g.name_vi,v.branch) as branch,cc.compare_group,v.keywords,v.created_at,v.base_unit_price_vnd,v.min_order_quantity,v.max_units_per_order,
      v.subcategory_code,cc.name_vi as subcategory,cc.name_en as subcategory_en,cc.parent_code as category_code,v.audience,array_remove(array[v.collar_style,v.sleeve_style],null) as styles,
      coalesce((select jsonb_agg(m.option_surcharge_vnd::text) from app_private.product_materials m where m.product_version_id=v.product_version_id),'[]') as surcharges,
      coalesce((select jsonb_agg(jsonb_build_object('from',t.quantity_from,'to',t.quantity_to,'unit_price_vnd',t.unit_price_vnd::text)) from app_private.volume_pricing_tiers t where t.product_version_id=v.product_version_id),'[]') as tiers,
      coalesce((select jsonb_agg(i.name_vi order by i.sort_order) from app_private.product_industries pi join app_private.industries i on i.code=pi.industry_code where pi.product_id=p.product_id),'[]') as industries,
      coalesce((select jsonb_agg(pi.industry_code) from app_private.product_industries pi where pi.product_id=p.product_id),'[]') as industry_codes,
      coalesce((select jsonb_agg(distinct pm.code) from app_private.product_options o join app_private.print_methods pm on pm.print_method_id=o.print_method_id where o.product_version_id=v.product_version_id and pm.code is not null),'[]') as print_codes,
      coalesce((select jsonb_agg(s.size_label order by s.display_order) from app_private.product_sizes s where s.product_version_id=v.product_version_id),'[]') as sizes,
      coalesce((select jsonb_agg(c.color_label order by c.display_order) from app_private.product_colors c where c.product_version_id=v.product_version_id),'[]') as colors,
      coalesce((select jsonb_agg(m.material_label_snapshot) from app_private.product_materials m where m.product_version_id=v.product_version_id),'[]') as materials,
      (select vi.asset_id from app_private.product_variant_images vi where vi.product_id=p.product_id order by vi.side<>'Front',vi.color_name<>'White',vi.color_name limit 1) as cover_image_id,
      (select i.asset_id from app_private.product_images i join app_private.assets a on a.asset_id=i.asset_id where i.product_version_id=v.product_version_id order by i.display_order limit 1) as image_id,
      (select a.storage_key like 'demo-assets/%' or p.sku ~ '^WL-[A-Z]+-1[0-9]{2}$' from app_private.product_images i join app_private.assets a on a.asset_id=i.asset_id where i.product_version_id=v.product_version_id order by i.display_order limit 1) as image_is_demo
      from app_private.products p join app_private.product_versions v on v.product_id=p.product_id and v.version=p.current_version
      left join app_private.product_english_copy e using(product_version_id)
      left join app_private.catalog_categories cc on cc.code=v.subcategory_code left join app_private.compare_groups g on g.code=cc.compare_group
      where p.status='Published'`);
    const tree=(await client.query(`select c.code,c.parent_code,c.name_vi,c.name_en,c.sort_order from app_private.catalog_categories c order by c.parent_code nulls first,c.sort_order`)).rows as {code:string;parent_code:string|null;name_vi:string;name_en:string}[];
    const industryList=(await client.query(`select code,name_vi,name_en from app_private.industries order by sort_order`)).rows as {code:string;name_vi:string;name_en:string}[];
    const materialNames = Object.fromEntries((await client.query(`select material_label,english->>'label' as label from app_private.material_profiles where english ? 'label'`)).rows.map(row=>[row.material_label,row.label]));
    const all=rows.rows.map(row=>presentCatalogProduct({...row,base_unit_price_vnd:vnd(row.base_unit_price_vnd),...cardPrice(row)})) as (SearchProduct & {base_unit_price_vnd:number;price_from:number;price_best:number;best_qty:number;sizes:string[];created_at:string;image_id:string|null;image_is_demo:boolean;catalog_image_url?:string;min_order_quantity:number;max_units_per_order:number;branch:string;compare_group:string|null;current_version:number;product_version_id:string;subcategory_code:string|null;category_code:string|null;industry_codes:string[];print_codes:string[]})[];
    // Unknown taxonomy codes are rejected rather than broadening the query (MFG-04 BR-010).
    if((input.cat&&!tree.some(c=>c.code===input.cat&&!c.parent_code))||(input.sub&&!tree.some(c=>c.code===input.sub&&c.parent_code))||(input.industry&&!industryList.some(i=>i.code===input.industry)))throw Object.assign(new Error("Invalid catalog category"),{status:422});
    const {matches,corrections,ignored}=searchProducts(all,input.q??"");
    const eligible=matches.filter(({product:p})=>(!input.category||p.category===input.category)&&(!input.cat||p.category_code===input.cat)&&(!input.sub||p.subcategory_code===input.sub)&&(!input.industry||p.industry_codes.includes(input.industry))&&(!input.audience||p.audience===input.audience||p.audience==="unisex")&&(!input.print||p.print_codes.includes(input.print))&&(!input.size||p.sizes.includes(input.size))&&(!input.color||p.colors.includes(input.color))&&(!input.material||p.materials.includes(input.material))&&(input.minPrice===null||p.base_unit_price_vnd>=input.minPrice)&&(input.maxPrice===null||p.base_unit_price_vnd<=input.maxPrice));
    // Search suggestions list each garment style once (best match first, at most ten), like catalogue cards; colours are the style's union.
    const suggestionStyles=groupStyles(eligible.map(m=>({...m.product,match_reasons:m.match_reasons}))).map(s=>({...s,name:s.style_name,materials:s.style_materials,base_unit_price_vnd:s.price_from,
      colors:[...new Set(eligible.filter(m=>m.product.category===s.category&&displayName(styleName(m.product.name))===s.style_name).flatMap(m=>m.product.colors))]}));
    const suggestions=suggestionStyles.slice(0,input.q?10:4);
    const byPrice=(a:{price_from?:number;base_unit_price_vnd:number;product_id:string},b:typeof a)=>input.sort==="unit_price_vnd"||input.sort==="price_desc"?((a.price_from??a.base_unit_price_vnd)-(b.price_from??b.base_unit_price_vnd))*(input.sort==="price_desc"?-1:1)||a.product_id.localeCompare(b.product_id):null;
    if(input.sort!=="relevance")eligible.sort((a,b)=>byPrice(a.product,b.product)??(input.sort==="created_at"?String(b.product.created_at).localeCompare(String(a.product.created_at))||a.product.product_id.localeCompare(b.product.product_id):a.product.name.localeCompare(b.product.name,"vi")||a.product.product_id.localeCompare(b.product.product_id)));
    // Catalog view (`view=styles`): one card per garment style of the three demo lines; other callers keep the full product list.
    const cards=input.styles?groupStyles(eligible.filter(m=>(CATALOG_LINES as readonly string[]).includes(m.product.category)).map(m=>({...m.product,match_reasons:m.match_reasons}))):null;
    if(cards&&(input.sort==="unit_price_vnd"||input.sort==="price_desc"))cards.sort((a,b)=>byPrice(a,b)??0);
    const listed=cards??eligible.map(m=>({...m.product,match_reasons:m.match_reasons}));
    // Offer only categories and keywords that currently reach at least one Published product.
    const categories=catalogChoices.categories.filter(c=>(!input.styles||(CATALOG_LINES as readonly string[]).includes(c))&&all.some(p=>p.category===c));
    const keywords=popularKeywords.filter(k=>searchProducts(all,k).matches.length>0);
    const tally=(pick:(p:(typeof all)[number])=>string[])=>{const n:Record<string,number>={};for(const p of all)for(const v of new Set(pick(p)))n[v]=(n[v]??0)+1;return n;};
    const styleCount=(()=>{const n:Record<string,number>={};for(const s of groupStyles(all))n[s.category]=(n[s.category]??0)+1;return n;})();
    const facets={categories:input.styles?styleCount:tally(p=>[p.category]),sizes:tally(p=>p.sizes),colors:tally(p=>p.colors),materials:tally(p=>p.materials),
      // Style view counts garment styles (one card each), so the tree matches the "All (n)" total.
      taxonomy:input.styles?(()=>{const n:Record<string,number>={};for(const s of groupStyles(all))for(const c of [s.category_code,s.subcategory_code])if(c)n[c]=(n[c]??0)+1;return n;})():tally(p=>[p.category_code??"",p.subcategory_code??""].filter(Boolean)),industries:tally(p=>p.industry_codes),prints:tally(p=>p.print_codes)};
    // The tree lists only nodes that currently reach a Published product (MFG-04 5.6.1).
    const tax=tree.filter(c=>facets.taxonomy[c.code]).map(c=>({...c,count:facets.taxonomy[c.code]}));
    return {materialNames,products:listed.slice((input.page-1)*input.pageSize,input.page*input.pageSize).map(p=>({...p,name:cleanName(p.name)})),total:listed.length,page:input.page,pageSize:input.pageSize,...catalogChoices,categories,facets,suggestions,corrections:listed.length?[]:corrections,ignored_terms:ignored,suggestion_total:suggestionStyles.length,
      tree:tax,industries:industryList.filter(i=>facets.industries[i.code]).map(i=>({...i,count:facets.industries[i.code]})),synonym_set_version:synonymSetVersion,popularity_version:popularityVersion,popular_keywords:keywords};
  });
}

export async function readProduct(productId: string, lang: Lang = "vi") {
  if (!/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(productId)) return null;
  return withCatalogConnection(async client => {
    const result = await client.query(`select p.product_id,p.sku,p.current_version,v.product_version_id,v.name,v.description,v.category,v.branch,v.subcategory_code,e.copy as english,
      v.base_unit_price_vnd,v.min_order_quantity,v.max_units_per_order,
      coalesce((select jsonb_agg(s.size_label order by s.display_order,s.size_label) from app_private.product_sizes s where s.product_version_id=v.product_version_id),'[]') as sizes,
      coalesce((select jsonb_agg(c.color_label order by c.display_order,c.color_label) from app_private.product_colors c where c.product_version_id=v.product_version_id),'[]') as colors,
      v.collar_style,v.sleeve_style,v.audience,
      coalesce((select jsonb_agg(jsonb_build_object('material',mp2.material_label,'color',vi.color_name,'asset_id',vi.asset_id,'generated',vi.generated,'side',vi.side) order by vi.side desc) from app_private.product_variant_images vi join app_private.material_profiles mp2 using(material_profile_id) where vi.product_id=p.product_id),'[]') as variant_images,
      coalesce((select jsonb_agg(jsonb_build_object('asset_id',mi.asset_id,'label',mi.label) order by mi.sort_order,mi.label desc) from app_private.subcategory_model_images mi where mi.subcategory_code=v.subcategory_code and mi.color_name='White' and mi.side='Front'),'[]') as model_images,
      coalesce((select jsonb_agg(jsonb_build_object('label',m.material_label_snapshot,'surcharge_vnd',m.option_surcharge_vnd::text,'grade',mp.price_grade,'cotton_pct',mp.cotton_pct,'polyester_pct',mp.polyester_pct,'gsm',mp.gsm,
        'weave',mp.weave,'pros',mp.pros_json,'cons',mp.cons_json,'english',mp.english,'seasons',mp.suited_seasons_json,'scores',jsonb_build_object('breathability',mp.score_breathability,'wash_durability',mp.score_wash_durability,'wrinkle_resistance',mp.score_wrinkle_resistance,'abrasion_resistance',mp.score_abrasion_resistance,'stretch',mp.score_stretch,'shape_retention',mp.score_shape_retention),
        'colors',coalesce((select jsonb_agg(jsonb_build_object('name',fc.name,'hex',fc.hex,'is_light',fc.is_light) order by fc.name) from app_private.product_material_colors x join app_private.fabric_colors fc using(color_id) where x.product_version_id=v.product_version_id and x.material_profile_id=m.material_profile_id),'[]'))
        order by m.option_surcharge_vnd,m.material_label_snapshot) from app_private.product_materials m left join app_private.material_profiles mp using(material_profile_id) where m.product_version_id=v.product_version_id),'[]') as materials,
      coalesce((select jsonb_agg(jsonb_build_object('type',o.option_type,'value',o.option_value,'surcharge_vnd',o.option_surcharge_vnd::text,'method',pm.name,'code',pm.code) order by o.option_type,pm.code,o.option_value) from app_private.product_options o left join app_private.print_methods pm using(print_method_id) where o.product_version_id=v.product_version_id),'[]') as options,
      coalesce((select jsonb_agg(distinct jsonb_build_object('id',pm.print_method_id,'name',pm.name,'code',pm.code,'min_cotton_pct',pm.min_cotton_pct,'min_polyester_pct',pm.min_polyester_pct,'light_only',pm.light_only,'max_colors',pm.max_colors,'gradient_support',pm.gradient_support,'recommended_min_qty',pm.recommended_min_qty,'recommended_max_qty',pm.recommended_max_qty))
        from app_private.product_options o join app_private.print_methods pm using(print_method_id) where o.product_version_id=v.product_version_id and pm.code is not null),'[]') as print_rules,
      (select row_to_json(sc) from app_private.size_charts sc where sc.product_version_id=v.product_version_id) as size_chart,
      (select case when $2='en' then cc.name_en else cc.name_vi end from app_private.catalog_categories cc where cc.code=v.subcategory_code) as subcategory,
      coalesce((select jsonb_agg(case when $2='en' then i.name_en else i.name_vi end order by i.sort_order) from app_private.product_industries pi join app_private.industries i on i.code=pi.industry_code where pi.product_id=p.product_id),'[]') as industries,
      (select g.name_vi from app_private.catalog_categories cc join app_private.compare_groups g on g.code=cc.compare_group where cc.code=v.subcategory_code) as compare_group_name,
      coalesce((select jsonb_agg(jsonb_build_object('from',t.quantity_from,'to',t.quantity_to,'unit_price_vnd',t.unit_price_vnd::text) order by t.quantity_from) from app_private.volume_pricing_tiers t where t.product_version_id=v.product_version_id),'[]') as tiers,
      (select vi.asset_id from app_private.product_variant_images vi where vi.product_id=p.product_id order by vi.side<>'Front',vi.color_name<>'White',vi.color_name limit 1) as cover_image_id,
      coalesce((select jsonb_agg(i.asset_id order by i.display_order) from app_private.product_images i join app_private.assets a on a.asset_id=i.asset_id where i.product_version_id=v.product_version_id),'[]') as safe_image_ids,
      coalesce((select jsonb_agg(i.asset_id order by i.display_order) from app_private.product_images i join app_private.assets a on a.asset_id=i.asset_id where i.product_version_id=v.product_version_id and (a.storage_key like 'demo-assets/%' or p.sku ~ '^WL-[A-Z]+-1[0-9]{2}$')),'[]') as demo_image_ids
      from app_private.products p join app_private.product_versions v on v.product_id=p.product_id and v.version=p.current_version
      left join app_private.product_english_copy e using(product_version_id)
      where p.status='Published' and p.product_id=$1`, [productId,lang]);
    const row = result.rows[0];
    if (!row) return null;
    const prices = cardPrice({
      ...row,
      surcharges: row.materials.map((item: {surcharge_vnd: string}) => item.surcharge_vnd),
    });
    const {english, ...product} = row;
    const copy = lang === "en" ? english : undefined;
    return { ...presentCatalogProduct(product), ...prices, name: cleanName(copy?.name || row.name),
      description: cleanDescription(copy?.description ?? row.description), collar_style:copy?.collar_style ?? row.collar_style,
      sleeve_style:copy?.sleeve_style ?? row.sleeve_style, branch: row.compare_group_name ?? row.branch, base_unit_price_vnd: vnd(row.base_unit_price_vnd),
      materials: row.materials.map(({english, ...item}: {english?:{label?:string;weave?:string;pros?:string[];cons?:string[]};label:string;weave:string;pros:string[];cons:string[];surcharge_vnd:string}) => {
        const copy = lang === "en" ? english : undefined;
        return {...item, display_label:copy?.label ?? item.label, weave:copy?.weave ?? item.weave,
          pros:copy?.pros ?? item.pros, cons:copy?.cons ?? item.cons, surcharge_vnd:vnd(item.surcharge_vnd)};
      }),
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
