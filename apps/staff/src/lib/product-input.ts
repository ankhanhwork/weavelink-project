export const uuid = /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i;
export type ProductInput = {
  name: string; sku: string; category: string; branch: string; sub_type: string; description: string; keywords: string;
  base_unit_price_vnd: number; min_order_quantity: number; max_units_per_order: number;
  sizes: string[]; colors: string[]; materials: {material_profile_id:string;option_surcharge_vnd:number}[];
  tiers: {quantity_from:number;quantity_to:number|null;unit_price_vnd:number}[];
  options: {option_type:string;option_value:string;print_method_id:string|null;option_surcharge_vnd:number}[];
  areas: {size_label:string;side:string;width_mm:number;height_mm:number;origin_x_mm:number;origin_y_mm:number}[];
  image_asset_ids: string[];
  template_ids: string[];
};
export class ProductError extends Error {
  status:number; code:string; fields:Record<string,string>;
  constructor(status:number,code:string,message:string,fields:Record<string,string>={}) {super(message);this.status=status;this.code=code;this.fields=fields;}
}
export function productInput(value: unknown, allowed: {categories:string[];sizes:string[];colors:string[];materials:string[];methods:string[];templates?:{id:string;side:string;width:number;height:number}[]}) : ProductInput {
  const bad=(field:string,message="Check this field."):never=>{throw new ProductError(422,"INVALID_PRODUCT","Check product fields.",{[field]:message});};
  if(!value||typeof value!=="object"||Array.isArray(value))bad("product");
  const b=value as Record<string,unknown>;
  const keys=["name","sku","category","branch","sub_type","description","keywords","base_unit_price_vnd","min_order_quantity","max_units_per_order","sizes","colors","materials","tiers","options","areas","image_asset_ids","template_ids"];
  for(const key of Object.keys(b))if(!keys.includes(key))bad(key,"Unsupported field.");
  const text=(key:string,max:number,required=false)=>{const v=b[key];if(typeof v!=="string"||v.includes("\0")||Array.from(v.trim()).length>max||(required&&!v.trim()))bad(key,required?`Enter 1 to ${max} characters.`:`Use at most ${max} characters.`);return (v as string).trim();};
  const money=(v:unknown,field:string)=>{if(typeof v!=="number"||!Number.isSafeInteger(v)||v<0)bad(field,"Use a nonnegative integer.");return v as number;};
  const list=(key:string,max=100)=>{const v=b[key];if(!Array.isArray(v)||v.length>max)bad(key);return v as unknown[];};
  const labels=(key:string,choices:string[])=>{const v=list(key);if(v.some(x=>typeof x!=="string"||!choices.includes(x))||new Set(v).size!==v.length)bad(key,"Choose configured values without duplicates.");return v as string[];};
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
    if(from<1||(i===0&&from!==1)||(to!==null&&to<from))bad("tiers");
    return {quantity_from:from,quantity_to:to,unit_price_vnd:money(t.unit_price_vnd,"tiers")};
  });
  for(let i=1;i<tiers.length;i++){const prev=tiers[i-1];if(prev.quantity_to===null||tiers[i].quantity_from<=prev.quantity_to)bad("tiers","Tiers must increase without overlaps.");}
  const options=objects("options",["option_type","option_value","print_method_id","option_surcharge_vnd"]).map(o=>{
    if(!["Material","PrintMethod","PrintSide"].includes(String(o.option_type))||typeof o.option_value!=="string"||!o.option_value.trim()||o.option_value.length>120||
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
  if(new Set(options.map(o=>`${o.option_type}:${o.option_value}`)).size!==options.length)bad("options","Duplicate option.");
  if(new Set(areas.map(a=>`${a.size_label}:${a.side}`)).size!==areas.length)bad("areas","Duplicate size/side print area.");
  return {name:text("name",120,true),sku:text("sku",120,true),category,branch,sub_type:text("sub_type",120),description:text("description",10000),keywords:text("keywords",2000),base_unit_price_vnd:money(b.base_unit_price_vnd,"base_unit_price_vnd"),min_order_quantity:moq,max_units_per_order:capacity,sizes,colors,materials,tiers,options,areas,image_asset_ids:images as string[],template_ids:templateIds as string[]};
}
