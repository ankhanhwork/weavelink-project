import type {Shape} from "../../../../packages/domain/design/shapes.ts";
export const uuid = /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i;
export const englishProductFields = {name:120, description:10000, keywords:2000, sub_type:120, collar_style:60, sleeve_style:60} as const;
export type EnglishProduct = Partial<Record<keyof typeof englishProductFields, string>>;
export type ProductInput = {
  english?: EnglishProduct;
  name: string; sku: string; category: string; branch: string; sub_type: string; description: string; keywords: string;
  base_unit_price_vnd: number; min_order_quantity: number; max_units_per_order: number; unit_cost_vnd?: number|null;
  sizes: string[]; colors: string[]; materials: {material_profile_id:string;option_surcharge_vnd:number}[];
  tiers: {quantity_from:number;quantity_to:number|null;unit_price_vnd:number}[];
  options: {option_type:string;option_value:string;print_method_id:string|null;option_surcharge_vnd:number}[];
  areas: {size_label:string;side:string;width_mm:number;height_mm:number;origin_x_mm:number;origin_y_mm:number}[];
  image_asset_ids: string[];
  template_ids: string[];
  // MFG-10 BR-004/BR-005 (S19 production flexibility); optional so callers without these fields keep merge disabled.
  merge_enabled?: boolean; small_order_max_quantity?: number|null; production_type_key?: string;
  capacities?: {material_profile_id:string;daily_output_capacity:number|null;finishing_workdays?:number;version:number|null}[];
  // MFG-04 5.6 (S17/S18/S19): taxonomy, industries, style and colours per fabric; optional for older callers.
  subcategory_code?: string|null; audience?: string|null; collar_style?: string; sleeve_style?: string; industries?: string[];
  material_colors?: {material_profile_id:string;color_id:string}[];
  // S19 (owner decision 2026-12-07): drawn printable ("allow") and no-print ("block") shapes, mm from the print area's top centre.
  shapes?: Shape[];
};
export class ProductError extends Error {
  status:number; code:string; fields:Record<string,string>;
  constructor(status:number,code:string,message:string,fields:Record<string,string>={}) {super(message);this.status=status;this.code=code;this.fields=fields;}
}
export function productInput(value: unknown, allowed: {categories:string[];sizes:string[];colors:string[];materials:string[];methods:string[];templates?:{id:string;side:string;width:number;height:number}[];subcategories?:string[];industries?:string[];fabricColors?:{id:string;material_profile_id:string}[]}) : ProductInput {
  const bad=(field:string,message="Check this field."):never=>{throw new ProductError(422,"INVALID_PRODUCT","Check product fields.",{[field]:message});};
  if(!value||typeof value!=="object"||Array.isArray(value))bad("product");
  const b=value as Record<string,unknown>;
  const keys=["name","sku","category","branch","sub_type","description","keywords","base_unit_price_vnd","min_order_quantity","max_units_per_order","sizes","colors","materials","tiers","options","areas","image_asset_ids","template_ids","subcategory_code","audience","collar_style","sleeve_style","industries","material_colors","merge_enabled","small_order_max_quantity","production_type_key","capacities","shapes","unit_cost_vnd","english"];
  for(const key of Object.keys(b))if(!keys.includes(key))bad(key,"Unsupported field.");
  const text=(key:string,max:number,required=false)=>{const v=b[key];if(typeof v!=="string"||v.includes("\0")||Array.from(v.trim()).length>max||(required&&!v.trim()))bad(key,required?`Enter 1 to ${max} characters.`:`Use at most ${max} characters.`);return (v as string).trim();};
  const money=(v:unknown,field:string)=>{if(typeof v!=="number"||!Number.isSafeInteger(v)||v<0)bad(field,"Use a nonnegative integer.");return v as number;};
  const list=(key:string,max=100)=>{const v=b[key];if(!Array.isArray(v)||v.length>max)bad(key);return v as unknown[];};
  const labels=(key:string,choices:string[])=>{const v=list(key);if(v.some(x=>typeof x!=="string"||!choices.includes(x))||new Set(v).size!==v.length)bad(key,"Choose configured values without duplicates.");return v as string[];};
  let english: EnglishProduct | undefined;
  if(b.english!==undefined){
    if(!b.english||typeof b.english!=="object"||Array.isArray(b.english))bad("english");
    english={};
    for(const [key,value] of Object.entries(b.english as object)){
      const field=key as keyof EnglishProduct;
      if(!Object.hasOwn(englishProductFields,key)||typeof value!=="string"||value.includes("\0")||Array.from(value.trim()).length>englishProductFields[field])bad(`english.${key}`);
      english[field]=value.trim();
    }
  }
  const category=text("category",120);if(category&&!allowed.categories.includes(category))bad("category");
  const branch=text("branch",60);if(branch&&!["Đồng phục","Đồ bảo hộ lao động"].includes(branch))bad("branch");
  const capacity=money(b.max_units_per_order,"max_units_per_order"), moq=money(b.min_order_quantity,"min_order_quantity");
  if(capacity<1||capacity>10000)bad("max_units_per_order");if(moq<10||moq>capacity)bad("min_order_quantity");
  const sizes=labels("sizes",allowed.sizes),colors=labels("colors",allowed.colors);
  const objects=(key:string,fields:string[],max=100)=>list(key,max).map(x=>{
    if(!x||typeof x!=="object"||Array.isArray(x)||Object.keys(x).some(k=>!fields.includes(k)))bad(key);
    return x as Record<string,unknown>;
  });
  const materials=objects("materials",["material_profile_id","option_surcharge_vnd"]).map(m=>{
    if(typeof m.material_profile_id!=="string"||!allowed.materials.includes(m.material_profile_id))bad("materials");
    return {material_profile_id:m.material_profile_id as string,option_surcharge_vnd:money(m.option_surcharge_vnd,"materials")};
  });
  if(new Set(materials.map(m=>m.material_profile_id)).size!==materials.length)bad("materials");
  const tiers=objects("tiers",["quantity_from","quantity_to","unit_price_vnd"],10).map((t,i)=>{
    const from=money(t.quantity_from,"tiers"),to=t.quantity_to===null?null:money(t.quantity_to,"tiers");
    if(from<1||(i===0&&from!==moq)||(to!==null&&to<from))bad("tiers","The first tier must start at the minimum order quantity; each tier ends at or after it starts.");
    return {quantity_from:from,quantity_to:to,unit_price_vnd:money(t.unit_price_vnd,"tiers")};
  });
  for(let i=1;i<tiers.length;i++){const prev=tiers[i-1];if(prev.quantity_to===null||tiers[i].quantity_from<=prev.quantity_to)bad("tiers","Tiers must increase without overlaps.");}
  // Owner decision 2026-12-16: with a unit cost saved, no tier may earn less than MIN_MARGIN of its price.
  const cost=b.unit_cost_vnd===undefined||b.unit_cost_vnd===null?null:money(b.unit_cost_vnd,"unit_cost_vnd");
  if(cost!==null&&tiers.some(t=>t.unit_price_vnd<minTierPrice(cost)))bad("tiers",`Every tier must be at least ${minTierPrice(cost).toLocaleString("en-US")} VND to keep a 30% margin on the unit cost.`);
  const options=objects("options",["option_type","option_value","print_method_id","option_surcharge_vnd"]).map(o=>{
    if(!["Material","PrintMethod","PrintSide","Addon"].includes(String(o.option_type))||typeof o.option_value!=="string"||!o.option_value.trim()||o.option_value.length>120||
      (o.print_method_id!==null&&(typeof o.print_method_id!=="string"||!allowed.methods.includes(o.print_method_id))))bad("options");
    if(o.option_type==="PrintMethod"&&o.print_method_id===null)bad("options");
    return {option_type:o.option_type as string,option_value:o.option_value as string,print_method_id:o.print_method_id as string|null,option_surcharge_vnd:money(o.option_surcharge_vnd,"options")};
  });
  const templateIds=list("template_ids",2);
  if(templateIds.some(id=>typeof id!=="string"||!allowed.templates?.some(t=>t.id===id)))bad("template_ids","Choose a configured calibrated template.");
  const templates=templateIds.map(id=>allowed.templates!.find(t=>t.id===id)!);
  if(new Set(templates.map(t=>t.side)).size!==templates.length)bad("template_ids","Choose one template per side.");
  const areas=objects("areas",["size_label","side","width_mm","height_mm","origin_x_mm","origin_y_mm"]).map(a=>{
    if(!sizes.includes(String(a.size_label))||!["Front","Back"].includes(String(a.side)))bad("areas");
    const dimension=(v:unknown)=>{if(typeof v!=="number"||!Number.isFinite(v)||v<0)bad("areas");return v as number;};
    const w=dimension(a.width_mm),h=dimension(a.height_mm),x=dimension(a.origin_x_mm),y=dimension(a.origin_y_mm);
    const surface=templates.find(t=>t.side===a.side);
    if(!surface||w<=0||h<=0||x+w>surface.width||y+h>surface.height)bad("areas","Select a calibrated template and keep the entire print rectangle inside its surface.");
    return {size_label:a.size_label as string,side:a.side as string,width_mm:w,height_mm:h,origin_x_mm:x,origin_y_mm:y};
  });
  const images=list("image_asset_ids",5);if(images.some(x=>typeof x!=="string"||!uuid.test(x))||new Set(images).size!==images.length)bad("image_asset_ids");
  // One side may be offered through several print methods (MFG-04 5.6.4).
  if(new Set(options.map(o=>`${o.option_type}:${o.option_value}:${o.print_method_id}`)).size!==options.length)bad("options","Duplicate option.");
  const sub=b.subcategory_code===undefined||b.subcategory_code===null||b.subcategory_code===""?null:b.subcategory_code;
  if(sub!==null&&(typeof sub!=="string"||!allowed.subcategories?.includes(sub)))bad("subcategory_code","Choose a configured sub-category.");
  const audience=b.audience===undefined||b.audience===null||b.audience===""?null:b.audience;
  if(audience!==null&&!["unisex","male","female"].includes(String(audience)))bad("audience");
  const industries=b.industries===undefined?[]:labels("industries",allowed.industries??[]);
  const fabricColors=(b.material_colors===undefined?[]:objects("material_colors",["material_profile_id","color_id"],400)).map(x=>{
    if(!materials.some(m=>m.material_profile_id===x.material_profile_id)||!allowed.fabricColors?.some(c=>c.id===x.color_id&&c.material_profile_id===x.material_profile_id))bad("material_colors","Map only colours of this product's fabrics.");
    return {material_profile_id:x.material_profile_id as string,color_id:x.color_id as string};
  });
  if(new Set(fabricColors.map(x=>x.color_id)).size!==fabricColors.length)bad("material_colors","Duplicate colour.");
  if(new Set(areas.map(a=>`${a.size_label}:${a.side}`)).size!==areas.length)bad("areas","Duplicate size/side print area.");
  const shapes=(b.shapes===undefined?[]:objects("shapes",["side","mode","label","points"],40)).map(s=>{
    if(!["Front","Back"].includes(String(s.side))||!["allow","block"].includes(String(s.mode))||typeof s.label!=="string"||Array.from(s.label).length>60||!Array.isArray(s.points)||s.points.length<3||s.points.length>200||
      s.points.some(p=>!Array.isArray(p)||p.length!==2||p.some(v=>typeof v!=="number"||!Number.isFinite(v)||Math.abs(v)>3000)))bad("shapes","Each shape needs 3–200 points in millimetres.");
    if(!areas.some(a=>a.side===s.side))bad("shapes","Add a print area for this side before drawing shapes.");
    return {side:s.side,mode:s.mode,label:(s.label as string).trim(),points:(s.points as number[][]).map(p=>[Math.round(p[0]),Math.round(p[1])])} as Shape;
  });
  const merge=b.merge_enabled===undefined?false:b.merge_enabled;if(typeof merge!=="boolean")bad("merge_enabled");
  const typeKey=b.production_type_key===undefined?"":text("production_type_key",40).toUpperCase();if(typeKey&&!/^[A-Z][A-Z0-9_]{1,39}$/.test(typeKey))bad("production_type_key","Use 2–40 capital letters, digits or underscores.");
  const threshold=b.small_order_max_quantity===undefined||b.small_order_max_quantity===null?null:money(b.small_order_max_quantity,"small_order_max_quantity");
  if(threshold!==null&&(threshold<moq||threshold>capacity))bad("small_order_max_quantity","Use a quantity from the minimum order quantity through the per-order capacity.");
  const capacities=(b.capacities===undefined?[]:objects("capacities",["material_profile_id","daily_output_capacity","finishing_workdays","version"])).map(c=>{
    if(typeof c.material_profile_id!=="string"||!materials.some(m=>m.material_profile_id===c.material_profile_id))bad("capacities","Set capacity only for this product's materials.");
    const daily=c.daily_output_capacity===null?null:money(c.daily_output_capacity,"capacities"),version=c.version===null?null:money(c.version,"capacities");
    if((daily!==null&&(daily<1||daily>100000))||(version!==null&&version<1))bad("capacities","Use a positive whole number of garments per working day.");
    // Review item 3: finishing working days after sewing (print, embroidery, QC), 0–15 per shared profile.
    const finishing=c.finishing_workdays===undefined||c.finishing_workdays===null?0:money(c.finishing_workdays,"capacities");
    if(finishing>15)bad("capacities","Use 0–15 finishing working days after sewing.");
    return {material_profile_id:c.material_profile_id as string,daily_output_capacity:daily,finishing_workdays:finishing,version};
  });
  if(new Set(capacities.map(c=>c.material_profile_id)).size!==capacities.length)bad("capacities","Duplicate material capacity.");
  if(merge){if(!typeKey)bad("production_type_key","Required when flexible production is enabled.");if(threshold===null)bad("small_order_max_quantity","Required when flexible production is enabled.");
    if(!materials.length||materials.some(m=>!capacities.some(c=>c.material_profile_id===m.material_profile_id&&c.daily_output_capacity!==null)))bad("capacities","Enter daily capacity for every material before enabling flexible production.");}
  return {english,subcategory_code:sub as string|null,audience:audience as string|null,collar_style:b.collar_style===undefined?"":text("collar_style",60),sleeve_style:b.sleeve_style===undefined?"":text("sleeve_style",60),industries,material_colors:fabricColors,name:text("name",120,true),sku:text("sku",120,true),category,branch,sub_type:text("sub_type",120),description:text("description",10000),keywords:text("keywords",2000),base_unit_price_vnd:money(b.base_unit_price_vnd,"base_unit_price_vnd"),min_order_quantity:moq,max_units_per_order:capacity,sizes,colors,materials,tiers,options,areas,image_asset_ids:images as string[],template_ids:templateIds as string[],merge_enabled:merge as boolean,small_order_max_quantity:threshold,production_type_key:typeKey,capacities,shapes,unit_cost_vnd:cost};
}

/** Owner decision 2026-12-16: lowest tier price that keeps a 30% margin on price, rounded up to 1,000 VND. */
export const MIN_MARGIN=0.3;
export const minTierPrice=(unitCostVnd:number)=>Math.ceil(unitCostVnd/(1-MIN_MARGIN)/1000)*1000;
