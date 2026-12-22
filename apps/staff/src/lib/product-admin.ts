import "server-only";
import type { PoolClient } from "pg";
import { withAuthConnection } from "@weavelink/auth/catalog-db";
import { readSessionToken, tokenHash, sameOrigin } from "@weavelink/auth/security";
import {requestId} from "@weavelink/auth/telemetry";
import { failure, headers, originFor,readBody } from "@weavelink/auth/server";
import { ProductError, productInput, uuid } from "./product-input.ts";
import type { Lang } from "@weavelink/auth/language";
import {catalogLabel} from "../../../../packages/domain/catalog/labels.ts";
import type { ProductInput } from "./product-input.ts";

export async function authorized<T>(request:Request, operation:(client:PoolClient,actor:string,capability:string)=>Promise<T>, allow:string[]=["SalesAdmin"]) {
  const token=readSessionToken(request.headers.get("cookie"),"Staff");
  if(!token)throw new ProductError(401,"AUTHENTICATION_REQUIRED","Please sign in.");
  return withAuthConnection(async client=>{
    const {rows}=await client.query("select user_id,capability from app_private.resolve_session($1,'Staff')",[tokenHash(token)]);
    if(!rows[0])throw new ProductError(401,"AUTHENTICATION_REQUIRED","Please sign in.");
    if(!allow.includes(rows[0].capability))throw new ProductError(403,"FORBIDDEN",`${allow.includes("Sales")?"Sales":"Sales Admin"} access is required.`);
    await client.query("reset role");await client.query("set local role weavelink_catalog_writer");
    return operation(client,rows[0].user_id,rows[0].capability);
  });
}
async function choices(client:PoolClient) {
  const labels=async(table:string,column:string)=>(await client.query(`select distinct ${column} as label from app_private.${table} where ${column} is not null order by label`)).rows.map(r=>r.label as string);
  return {categories:await labels("product_versions","category"),sizes:await labels("product_sizes","size_label"),colors:await labels("product_colors","color_label"),
    materials:(await client.query("select material_profile_id as id,material_label as label,english->>'label' as label_en from app_private.material_profiles order by material_label")).rows as {id:string;label:string;label_en?:string}[],
    methods:(await client.query("select print_method_id as id,name as label from app_private.print_methods order by name")).rows as {id:string;label:string}[],
    images:(await client.query("select asset_id as id,case when storage_key like 'demo-assets/%' then 'Demo illustration' else 'Validated product image' end || ' · ' || mime_type as label from app_private.assets order by created_at desc limit 100")).rows as {id:string;label:string}[],
    subcategories:(await client.query("select c.code as id,p.name_vi||' › '||c.name_vi as label,p.name_en||' › '||c.name_en as label_en,g.name_vi as compare_group,g.name_en as compare_group_en from app_private.catalog_categories c join app_private.catalog_categories p on p.code=c.parent_code join app_private.compare_groups g on g.code=c.compare_group order by p.sort_order,c.sort_order")).rows as {id:string;label:string;label_en:string;compare_group:string;compare_group_en:string}[],
    industries:(await client.query("select code as id,name_vi as label,name_en as label_en from app_private.industries order by sort_order")).rows as {id:string;label:string;label_en:string}[],
    fabric_colors:(await client.query("select color_id as id,material_profile_id,name as label,hex,is_light from app_private.fabric_colors where status<>'inactive' order by name")).rows as {id:string;material_profile_id:string;label:string;hex:string;is_light:boolean}[],
    profiles:(await client.query("select production_type_key,material_profile_id,daily_output_capacity,coalesce((to_jsonb(c)->>'finishing_workdays')::int,0) finishing_workdays,version from app_private.production_capacity_profiles c where active order by production_type_key")).rows.map(r=>({production_type_key:r.production_type_key as string,material_profile_id:r.material_profile_id as string,daily_output_capacity:Number(r.daily_output_capacity),finishing_workdays:Number(r.finishing_workdays),version:Number(r.version)})),
    templates:(await client.query(`select t.mockup_template_id as id,v.name||' · '||t.view_id||' · '||(t.surface_grid_json->>'width_mm')||'×'||(t.surface_grid_json->>'height_mm')||' mm' as label,t.view_id as side,t.base_asset_id as asset_id,(t.surface_grid_json->>'width_mm')::float8 as width,(t.surface_grid_json->>'height_mm')::float8 as height from app_private.product_mockup_templates t join app_private.product_versions v using(product_version_id) join app_private.products p on p.product_id=v.product_id and p.current_version=v.version join app_private.assets a on a.asset_id=t.base_asset_id order by v.name,t.view_id,t.mockup_template_id`)).rows as {id:string;label:string;side:string;asset_id:string;width:number;height:number}[]};
}
// MFG-10 BR-005: daily output is one shared profile per garment type/material, not a per-product copy.
async function shared(client:PoolClient,typeKey:string|null,materials:string[]) {
  const rows=typeKey?(await client.query("select material_profile_id,daily_output_capacity,coalesce((to_jsonb(c)->>'finishing_workdays')::int,0) finishing_workdays,version from app_private.production_capacity_profiles c where active and production_type_key=$1 and material_profile_id=any($2::uuid[])",[typeKey,materials])).rows:[];
  return materials.map(id=>{const r=rows.find(x=>x.material_profile_id===id);return {material_profile_id:id,daily_output_capacity:r?Number(r.daily_output_capacity):null,finishing_workdays:r?Number(r.finishing_workdays):0,version:r?Number(r.version):null};});
}
async function saveCapacities(client:PoolClient,actor:string,p:ProductInput) {
  if(!p.production_type_key)return;
  const staff=(await client.query("select staff_account_id from app_private.staff_accounts where user_id=$1 and 'SalesAdmin'=any(roles) and status='Active'",[actor])).rows[0]?.staff_account_id;
  if(!staff)throw new ProductError(403,"FORBIDDEN","Sales Admin access is required.");
  // finishing_workdays arrives with migration 20261130092818; until it is applied, finishing days are not stored.
  const hasFinishing=(await client.query("select 1 from information_schema.columns where table_schema='app_private' and table_name='production_capacity_profiles' and column_name='finishing_workdays'")).rowCount!==0;
  for(const c of p.capacities??[]){
    if(c.daily_output_capacity===null)continue;
    const finishing=hasFinishing?c.finishing_workdays??0:0;
    const current=(await client.query("select capacity_profile_id,daily_output_capacity,coalesce((to_jsonb(c)->>'finishing_workdays')::int,0) finishing_workdays,version from app_private.production_capacity_profiles c where active and production_type_key=$1 and material_profile_id=$2 for update",[p.production_type_key,c.material_profile_id])).rows[0];
    if(current?Number(current.version)!==c.version:c.version!==null)throw new ProductError(409,"CAPACITY_CHANGED","A shared capacity profile changed. Reload the rules before saving.",{capacities:"Reload to see the current shared daily capacity."});
    if(!current)await client.query(hasFinishing?"insert into app_private.production_capacity_profiles(production_type_key,material_profile_id,daily_output_capacity,updated_by_staff_id,finishing_workdays) values($1,$2,$3,$4,$5)":"insert into app_private.production_capacity_profiles(production_type_key,material_profile_id,daily_output_capacity,updated_by_staff_id) values($1,$2,$3,$4)",hasFinishing?[p.production_type_key,c.material_profile_id,c.daily_output_capacity,staff,finishing]:[p.production_type_key,c.material_profile_id,c.daily_output_capacity,staff]);
    else if(Number(current.daily_output_capacity)!==c.daily_output_capacity||Number(current.finishing_workdays)!==finishing)await client.query(hasFinishing?"update app_private.production_capacity_profiles set daily_output_capacity=$2,finishing_workdays=$4,version=version+1,updated_by_staff_id=$3,updated_at=now() where capacity_profile_id=$1":"update app_private.production_capacity_profiles set daily_output_capacity=$2,version=version+1,updated_by_staff_id=$3,updated_at=now() where capacity_profile_id=$1",hasFinishing?[current.capacity_profile_id,c.daily_output_capacity,staff,finishing]:[current.capacity_profile_id,c.daily_output_capacity,staff]);
  }
}
async function model(client:PoolClient,id:string) {
  const {rows}=await client.query(`select p.*,v.*,e.copy as english from app_private.products p join app_private.product_versions v on v.product_id=p.product_id and v.version=p.current_version left join app_private.product_english_copy e using(product_version_id) where p.product_id=$1`,[id]);
  const row=rows[0];if(!row)throw new ProductError(404,"PRODUCT_NOT_FOUND","Product not found.");
  const children=async(table:string,columns:string)=>(await client.query(`select ${columns} from app_private.${table} where product_version_id=$1`,[row.product_version_id])).rows;
  const money=(n:unknown)=>{const v=Number(n);if(!Number.isSafeInteger(v)||v<0)throw new Error("Invalid stored money");return v;};
  const materials=await children("product_materials","material_profile_id,option_surcharge_vnd");
  const tiers=await children("volume_pricing_tiers","quantity_from,quantity_to,unit_price_vnd");
  const options=await children("product_options","option_type,option_value,print_method_id,option_surcharge_vnd");
  return {id:row.product_id,version:row.current_version,status:row.status,ever_published:row.ever_published,product:{
    english:row.english??{},name:row.name??"",sku:row.sku,category:row.category??"",branch:row.branch??"",sub_type:row.sub_type??"",description:row.description??"",keywords:row.keywords??"",
    base_unit_price_vnd:money(row.base_unit_price_vnd??0),min_order_quantity:row.min_order_quantity??10,max_units_per_order:row.max_units_per_order??499,unit_cost_vnd:row.unit_cost_vnd===null||row.unit_cost_vnd===undefined?null:money(row.unit_cost_vnd),
    sizes:(await children("product_sizes","size_label,display_order")).sort((a,b)=>a.display_order-b.display_order).map(r=>r.size_label),
    colors:(await children("product_colors","color_label,display_order")).sort((a,b)=>a.display_order-b.display_order).map(r=>r.color_label),
    materials:materials.map(m=>({...m,option_surcharge_vnd:money(m.option_surcharge_vnd)})),
    tiers:tiers.sort((a,b)=>a.quantity_from-b.quantity_from).map(t=>({...t,unit_price_vnd:money(t.unit_price_vnd)})),
    options:options.map(o=>({...o,option_surcharge_vnd:money(o.option_surcharge_vnd)})),
    areas:(await children("print_areas","size_label,side,width_mm,height_mm,origin_x_mm,origin_y_mm")).map(a=>({...a,width_mm:Number(a.width_mm),height_mm:Number(a.height_mm),origin_x_mm:Number(a.origin_x_mm),origin_y_mm:Number(a.origin_y_mm)})),
    // Match the image endpoint's asset policy before choosing a cover or counting validated images.
    image_asset_ids:(await client.query("select asset_id from app_private.product_images join app_private.assets using(asset_id) where product_version_id=$1 order by display_order",[row.product_version_id])).rows.map(r=>r.asset_id),
    template_ids:(await client.query("select t.mockup_template_id from app_private.product_mockup_templates t join app_private.assets a on a.asset_id=t.base_asset_id where t.product_version_id=$1 order by t.view_id",[row.product_version_id])).rows.map(r=>r.mockup_template_id),
    merge_enabled:row.merge_enabled===true,small_order_max_quantity:row.small_order_max_quantity??null,production_type_key:row.production_type_key??"",
    capacities:await shared(client,row.production_type_key,materials.map(m=>m.material_profile_id)),
    subcategory_code:row.subcategory_code??null,audience:row.audience??null,collar_style:row.collar_style??"",sleeve_style:row.sleeve_style??"",
    industries:(await client.query("select industry_code from app_private.product_industries where product_id=$1 order by industry_code",[id])).rows.map(r=>r.industry_code),
    material_colors:await children("product_material_colors","material_profile_id,color_id"),
    shapes:(await children("print_shapes","side,mode,label,points,display_order")).sort((a,b)=>a.display_order-b.display_order).map(s=>({side:s.side,mode:s.mode,label:s.label,points:s.points}))
  } as ProductInput,
  // The photos customers see on the storefront (material × colour × side), in the storefront's cover order: front first, white first.
  photos:(await client.query("select mp.material_label as material,vi.color_name as color,vi.side,vi.asset_id,vi.print_frame as frame from app_private.product_variant_images vi join app_private.assets using(asset_id) join app_private.material_profiles mp using(material_profile_id) where vi.product_id=$1 order by vi.side<>'Front',vi.color_name<>'White',vi.color_name,mp.material_label",[id])).rows as {material:string;color:string;side:string;asset_id:string;frame:{origin:number[];u:number[];v:number[]}|null}[]};
}
export async function productModel(request:Request,id?:string) {
  try{return await authorized(request,async client=>{
    if(id&&!uuid.test(id))throw new ProductError(404,"PRODUCT_NOT_FOUND","Product not found.");
    return Response.json({choices:await choices(client),...(id?await model(client,id):{})},{headers});
  });}catch(error){return errorResponse(error);}
}
// Sales reads one Published product. Every field is listed here on purpose: unit cost, production settings and version data stay on the server.
export async function salesProduct(request:Request,id:string,lang:Lang="en") {
  try{return await authorized(request,async client=>{
    if(!uuid.test(id))throw new ProductError(404,"PRODUCT_NOT_FOUND","Product not found.");
    await client.query("set transaction read only");
    const {status,product:p,photos}=await model(client,id);
    if(status!=="Published")throw new ProductError(404,"PRODUCT_NOT_FOUND","Product not found.");
    const c=await choices(client);
    const display=(choice?:{label:string;label_en?:string})=>choice?(lang==="en"?(choice.label_en||choice.label):choice.label):null;
    const label=(list:{id:string;label:string;label_en?:string}[],key:string|null|undefined)=>display(list.find(x=>x.id===key));
    const copy=lang==="en"?p.english:undefined;
    const photosForDisplay=photos.map(photo=>({...photo,material:display(c.materials.find(material=>material.label===photo.material))??photo.material}));
    return Response.json({status,photos:photosForDisplay,product:{
      name:copy?.name||p.name,sku:p.sku,category:catalogLabel(p.category,lang),branch:catalogLabel(p.branch,lang),sub_type:copy?.sub_type||p.sub_type,description:copy?.description||p.description,keywords:copy?.keywords||p.keywords,
      subcategory_code:p.subcategory_code??null,subcategory:label(c.subcategories,p.subcategory_code),audience:p.audience??null,collar_style:copy?.collar_style||p.collar_style||"",sleeve_style:copy?.sleeve_style||p.sleeve_style||"",
      industries:(p.industries??[]).map(i=>label(c.industries,i)??i),
      min_order_quantity:p.min_order_quantity,max_units_per_order:p.max_units_per_order,tiers:p.tiers,sizes:p.sizes,colors:p.colors,
      materials:p.materials.map(m=>({id:m.material_profile_id,label:label(c.materials,m.material_profile_id)??"Material",option_surcharge_vnd:m.option_surcharge_vnd,
        colors:c.fabric_colors.filter(f=>(p.material_colors??[]).some(x=>x.material_profile_id===m.material_profile_id&&x.color_id===f.id)).map(f=>({label:f.label,hex:f.hex}))})),
      options:p.options.map(o=>({option_type:o.option_type,option_value:o.option_value,method:label(c.methods,o.print_method_id),option_surcharge_vnd:o.option_surcharge_vnd})),
      areas:p.areas,shapes:p.shapes??[],image_asset_ids:p.image_asset_ids
    }},{headers});
  },["Sales","SalesAdmin"]);}catch(error){return errorResponse(error);}
}
export function errorResponse(error:unknown) {
  if(error instanceof ProductError)return Response.json({error:{code:error.code,message:error.message,field_errors:error.fields,request_id:requestId()}},{status:error.status,headers});
  const code=(error as {code?:string}).code;
  if(code==="23505")return failure(409,"DUPLICATE_PRODUCT","SKU or option already exists.");
  if(code==="23514"||code==="23503")return failure(422,"INVALID_PRODUCT","Check product fields, images and lifecycle.");
  if(code==="40001"||code==="40P01")return failure(409,"VERSION_CONFLICT","Reload the current product before saving.");
  return failure(503,"CATALOG_UNAVAILABLE","Products are temporarily unavailable.");
}
async function insertVersion(client:PoolClient,id:string,version:number,p:ProductInput) {
  const {rows}=await client.query(`insert into app_private.product_versions(product_id,version,name,description,category,branch,base_unit_price_vnd,min_order_quantity,max_units_per_order,keywords,sub_type,merge_enabled,small_order_max_quantity,production_type_key,subcategory_code,audience,collar_style,sleeve_style,unit_cost_vnd)
    values($1,$2,nullif($3,''),$4,nullif($5,''),nullif($6,''),$7,$8,$9,$10,$11,$12,$13,nullif($14,''),$15,$16,nullif($17,''),nullif($18,''),$19) returning product_version_id`,[id,version,p.name,p.description,p.category,p.branch,p.base_unit_price_vnd,p.min_order_quantity,p.max_units_per_order,p.keywords,p.sub_type,p.merge_enabled??false,p.small_order_max_quantity??null,p.production_type_key??"",p.subcategory_code??null,p.audience??null,p.collar_style??"",p.sleeve_style??"",p.unit_cost_vnd??null]);
  const vid=rows[0].product_version_id;
  if(p.english&&Object.keys(p.english).length)await client.query(
    "insert into app_private.product_english_copy(product_version_id,copy) values($1,$2)",[vid,p.english]);
  const insert=async(table:string,cols:string[],values:unknown[])=>client.query(`insert into app_private.${table}(product_version_id,${cols.join(",")}) values($1,${values.map((_,i)=>`$${i+2}`).join(",")})`,[vid,...values]);
  for(const [i,label] of p.sizes.entries())await insert("product_sizes",["size_label","display_order"],[label,i]);
  // MFG-04 5.6.3: with fabric colour mappings, the product colour list is their union so search and older readers stay consistent.
  const mapped=p.material_colors?.length?(await client.query("select distinct name from app_private.fabric_colors where color_id=any($1::uuid[])",[p.material_colors.map(c=>c.color_id)])).rows.map(r=>r.name as string):[];
  for(const [i,label] of (mapped.length?[...p.colors.filter(c=>mapped.includes(c)),...mapped.filter(c=>!p.colors.includes(c))]:p.colors).entries())await insert("product_colors",["color_label","display_order"],[label,i]);
  for(const m of p.materials)await client.query(`insert into app_private.product_materials(product_version_id,material_profile_id,material_label_snapshot,option_surcharge_vnd) select $1,material_profile_id,material_label,$3 from app_private.material_profiles where material_profile_id=$2`,[vid,m.material_profile_id,m.option_surcharge_vnd]);
  for(const c of p.material_colors??[])await insert("product_material_colors",["material_profile_id","color_id"],[c.material_profile_id,c.color_id]);
  if(p.industries){await client.query("delete from app_private.product_industries where product_id=$1",[id]);for(const code of p.industries)await client.query("insert into app_private.product_industries(product_id,industry_code) values($1,$2)",[id,code]);}
  for(const t of p.tiers)await insert("volume_pricing_tiers",["quantity_from","quantity_to","unit_price_vnd"],[t.quantity_from,t.quantity_to,t.unit_price_vnd]);
  for(const o of p.options)await insert("product_options",["option_type","option_value","print_method_id","option_surcharge_vnd"],[o.option_type,o.option_value,o.print_method_id,o.option_surcharge_vnd]);
  for(const a of p.areas)await insert("print_areas",["size_label","side","width_mm","height_mm","origin_x_mm","origin_y_mm"],[a.size_label,a.side,a.width_mm,a.height_mm,a.origin_x_mm,a.origin_y_mm]);
  for(const side of ["Front","Back"])for(const [i,s] of (p.shapes??[]).filter(s=>s.side===side).entries())await insert("print_shapes",["side","mode","label","points","display_order"],[s.side,s.mode,s.label,JSON.stringify(s.points),i]);
  for(const [i,asset] of p.image_asset_ids.entries())await insert("product_images",["asset_id","display_order"],[asset,i]);
  for(const template of p.template_ids){const copied=await client.query(`insert into app_private.product_mockup_templates(product_version_id,view_id,base_asset_id,surface_grid_json,masks_json,material_color_support_json) select $1,view_id,base_asset_id,surface_grid_json,masks_json,material_color_support_json from app_private.product_mockup_templates where mockup_template_id=$2 returning mockup_template_id`,[vid,template]);if(!copied.rows[0])throw new ProductError(409,"TEMPLATE_CHANGED","The selected template is no longer available.");}
}
export async function mutateProduct(request:Request,id?:string) {
  try {
    if(!sameOrigin(request.headers.get("origin"),originFor("Staff")))return failure(403,"ORIGIN_DENIED","This request is not allowed.");
    return await authorized(request,async(client,actor)=>{
      if(id&&!uuid.test(id))throw new ProductError(404,"PRODUCT_NOT_FOUND","Product not found.");
      let body:Record<string,unknown>;try{body=await readBody(request,65536);}catch{throw new ProductError(400,"INVALID_REQUEST","Use valid JSON up to 64 KiB.");}
      if(!body||typeof body!=="object"||Array.isArray(body)||Object.keys(body).some(k=>!["key","expected_version","action","product","confirmed"].includes(k))||typeof body.key!=="string"||!uuid.test(body.key))throw new ProductError(422,"INVALID_REQUEST","Supply an idempotency key and allowed fields.");
      const payload={id:id??null,...body};
      await client.query("select pg_advisory_xact_lock(hashtextextended($1,0))",[`${actor}:${body.key}`]);
      const prior=await client.query("select result,payload=$3::jsonb as identical from app_private.catalog_mutations where actor_id=$1 and key=$2",[actor,body.key,JSON.stringify(payload)]);
      if(prior.rows[0]){if(!prior.rows[0].identical)throw new ProductError(409,"IDEMPOTENCY_CONFLICT","Use the original payload with this key.");return Response.json(prior.rows[0].result,{headers});}
      let current:Awaited<ReturnType<typeof model>>|undefined;
      if(id){await client.query("select product_id from app_private.products where product_id=$1 for update",[id]);current=await model(client,id);}
      const action=body.action;
      if(!["save","publish","hide","archive","delete"].includes(String(action)))throw new ProductError(422,"INVALID_ACTION","Choose an explicit action.");
      if(current?.status==="Archived"&&action!=="archive")throw new ProductError(409,"ARCHIVED","Archived products cannot change.");
      const repeatArchive=current?.status==="Archived"&&action==="archive";
      if(current&&!repeatArchive&&body.expected_version!==current.version)throw new ProductError(409,"VERSION_CONFLICT","Product changed. Reload before saving.");
      if((action==="archive"||action==="delete")&&body.confirmed!==true)throw new ProductError(422,"CONFIRMATION_REQUIRED","Confirm this action.");
      if(!id&&!["save","publish"].includes(String(action)))throw new ProductError(422,"INVALID_ACTION","Create a Draft first.");
      let result:Record<string,unknown>;
      if(repeatArchive)result={id,version:current!.version,status:"Archived"};
      else if(action==="delete"){
        if(current!.status!=="Draft"||current!.ever_published)throw new ProductError(409,"HARD_DELETE_FORBIDDEN","Only never-published Drafts can be deleted.");
        for(const table of ["print_shapes","size_charts","product_material_colors","product_mockup_templates","product_images","print_areas","product_options","volume_pricing_tiers","product_materials","product_colors","product_sizes"])await client.query(`delete from app_private.${table} where product_version_id in(select product_version_id from app_private.product_versions where product_id=$1)`,[id]);
        await client.query("delete from app_private.product_industries where product_id=$1",[id]);await client.query("delete from app_private.product_versions where product_id=$1",[id]);await client.query("delete from app_private.products where product_id=$1",[id]);result={id,deleted:true};
      }else{
        const config=await choices(client);
        const p=productInput(body.product??current?.product,{...config,materials:config.materials.map(m=>m.id),methods:config.methods.map(m=>m.id),subcategories:config.subcategories.map(s=>s.id),industries:config.industries.map(i=>i.id),fabricColors:config.fabric_colors});
        p.english ??= current?.product.english;
        const safe=await client.query("select asset_id from app_private.assets where asset_id=any($1::uuid[])",[p.image_asset_ids]);
        if(safe.rows.length!==p.image_asset_ids.length)throw new ProductError(422,"UNSAFE_IMAGE","Choose validated Dony images.");
        const next=action==="publish"?"Published":action==="hide"?"Hidden":action==="archive"?"Archived":current?.status??"Draft";
        if(current?.status==="Draft"&&["Hidden","Archived"].includes(next))throw new ProductError(409,"INVALID_TRANSITION","Drafts may be published or permanently deleted.");
        if(next==="Published"&&(!p.name||!p.category||!p.branch||!p.subcategory_code||!p.sizes.length||!p.colors.length||!p.materials.length||!p.tiers.length||!p.image_asset_ids.length))throw new ProductError(422,"PUBLICATION_INCOMPLETE","Add name, category, sub-category, branch, sizes, colours, materials, tiers and a safe image.");
        const productId=id??crypto.randomUUID();let version=(current?.version??0)+1;
        if(!id)await client.query("insert into app_private.products(product_id,sku,status,current_version) values($1,$2,'Draft',1)",[productId,p.sku]);
        await insertVersion(client,productId,version,p);await saveCapacities(client,actor,p);
        if(id)await client.query("update app_private.products set sku=$2,status=$3,current_version=$4 where product_id=$1",[productId,p.sku,next,version]);
        else if(next==="Published"){
          // Publication is a second version so every lifecycle change retains its prior snapshot.
          version=2;await insertVersion(client,productId,version,p);await client.query("update app_private.products set status='Published',current_version=2 where product_id=$1",[productId]);
        }
        result={id:productId,version,status:next};
      }
      await client.query("set constraints all immediate");
      await client.query("insert into app_private.catalog_mutations(actor_id,key,payload,result) values($1,$2,$3,$4)",[actor,body.key,JSON.stringify(payload),JSON.stringify(result)]);
      return Response.json(result,{headers});
    });
  }catch(error){return errorResponse(error);}
}
