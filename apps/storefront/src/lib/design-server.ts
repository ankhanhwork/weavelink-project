import "server-only";
import {cleanName} from "./catalog-presentation.ts";
import {randomUUID} from "node:crypto";
import type {PoolClient} from "pg";
import {withAuthConnection} from "@weavelink/auth/catalog-db";
import {failure,headers,originFor,readBody} from "@weavelink/auth/server";
import {readSessionToken,sameOrigin,tokenHash} from "@weavelink/auth/security";
import {requestId} from "@weavelink/auth/telemetry";
import {readStorageImage} from "@weavelink/auth/storage";
import {configuration,DesignError,isSleeve,object,poloSleeve,uuid,validateConfiguration,withPilotAreas} from "../../../../packages/domain/design/model.ts";
import type {Rules} from "../../../../packages/domain/design/model.ts";
import {savedStates} from "../../../../packages/domain/design/request.ts";
import {registerUploads} from "./design-upload.ts";
import {attributeFirstDesign} from './analytics-attribution.ts';

export function designFailure(error:unknown):Response {
  if(error instanceof DesignError)return Response.json({error:{code:error.code,message:error.message,field_errors:error.fields,request_id:requestId()}},{status:error.status,headers});
  return failure(503,"DESIGN_UNAVAILABLE","Design services are temporarily unavailable. Your draft has not been discarded.");
}
export async function designOwner<T>(request:Request,operation:(client:PoolClient,actor:string)=>Promise<T>):Promise<T> {
  const token=readSessionToken(request.headers.get("cookie"),"Customer");
  if(!token)throw new DesignError(401,"AUTHENTICATION_REQUIRED","Please sign in as a Customer.");
  return withAuthConnection(async client=>{
    const actor=(await client.query("select user_id,capability from app_private.resolve_session($1,'Customer')",[tokenHash(token)])).rows[0];
    if(!actor)throw new DesignError(401,"AUTHENTICATION_REQUIRED","Your session has ended. Sign in again.");
    if(actor.capability!=="Customer")throw new DesignError(403,"CUSTOMER_REQUIRED","A Customer session is required.");
    await client.query("set local role weavelink_design");
    await client.query("select set_config('app.design_customer',$1,true)",[actor.user_id]);
    return operation(client,actor.user_id);
  });
}
export function designOrigin(request:Request){if(!sameOrigin(request.headers.get("origin"),originFor("Customer")))throw new DesignError(403,"ORIGIN_DENIED","This request is not allowed.");}
export async function designBody(request:Request){try{return await readBody(request,32768);}catch{throw new DesignError(400,"INVALID_REQUEST","Use a bounded JSON object.");}}
export async function designRules(client:PoolClient,id:string):Promise<Rules> {
  if(!uuid.test(id))throw new DesignError(404,"NOT_FOUND","Product not found.");
  const p=(await client.query(`select p.product_id,v.product_version_id,p.current_version as version,v.name,v.subcategory_code as style from app_private.products p
    join app_private.product_versions v on v.product_id=p.product_id and v.version=p.current_version
    where p.product_id=$1 and p.status='Published' for share of p`,[id])).rows[0];
  if(!p)throw new DesignError(409,"PRODUCT_UNAVAILABLE","This product is no longer Published. Keep your draft and choose an available product.");
  const values=(await client.query(`select
    coalesce((select jsonb_agg(size_label order by display_order) from app_private.product_sizes where product_version_id=$1),'[]') as sizes,
    coalesce((select jsonb_agg(color_label order by display_order) from app_private.product_colors where product_version_id=$1),'[]') as colors,
    coalesce((select jsonb_agg(material_label_snapshot) from app_private.product_materials where product_version_id=$1),'[]') as materials,
    coalesce((select jsonb_agg(jsonb_build_object('id',m.print_method_id,'name',m.name,'compatible_materials',m.compatible_materials_json,'incompatible_materials',m.incompatible_materials_json,
      'code',m.code,'min_cotton_pct',m.min_cotton_pct,'min_polyester_pct',m.min_polyester_pct,'light_only',m.light_only,'max_colors',m.max_colors,'gradient_support',m.gradient_support,'recommended_min_qty',m.recommended_min_qty,'recommended_max_qty',m.recommended_max_qty,
      'sides',coalesce((select jsonb_agg(o.option_value) from app_private.product_options o where o.product_version_id=$1 and o.print_method_id=m.print_method_id and o.option_type='PrintSide'),'[]')))
      from app_private.print_methods m where exists(select 1 from app_private.product_options o where o.product_version_id=$1 and o.print_method_id=m.print_method_id)),'[]') as methods,
    coalesce((select jsonb_agg(jsonb_build_object('label',pm.material_label_snapshot,'cotton_pct',mp.cotton_pct,'polyester_pct',mp.polyester_pct)) from app_private.product_materials pm join app_private.material_profiles mp using(material_profile_id) where pm.product_version_id=$1),'[]') as fabrics,
    coalesce((select jsonb_object_agg(x.label,x.colors) from (select pm.material_label_snapshot label,jsonb_agg(c.name order by c.name) colors from app_private.product_material_colors pmc join app_private.product_materials pm on pm.product_version_id=pmc.product_version_id and pm.material_profile_id=pmc.material_profile_id join app_private.fabric_colors c using(color_id) where pmc.product_version_id=$1 group by pm.material_label_snapshot) x),'{}') as material_colors,
    coalesce((select jsonb_agg(distinct c.name) from app_private.product_material_colors pmc join app_private.fabric_colors c using(color_id) where pmc.product_version_id=$1 and c.is_light),'[]') as light_colors,
    coalesce((select jsonb_agg(jsonb_build_object('material',pm.material_label_snapshot,'method_id',o.print_method_id,'allowed',o.allowed,'reason',o.reason)) from app_private.material_print_overrides o join app_private.product_materials pm on pm.material_profile_id=o.material_profile_id and pm.product_version_id=$1),'[]') as overrides,
    coalesce((select jsonb_agg(jsonb_build_object('size',size_label,'side',side,'width_mm',width_mm,'height_mm',height_mm,'origin_x_mm',origin_x_mm,'origin_y_mm',origin_y_mm)) from app_private.print_areas where product_version_id=$1),'[]') as areas,
    coalesce((select jsonb_agg(jsonb_build_object('id',mockup_template_id,'side',view_id,'asset_id',base_asset_id,'surface',surface_grid_json)) from app_private.product_mockup_templates where product_version_id=$1),'[]') as templates,
    coalesce((select jsonb_agg(jsonb_build_object('material',pm.material_label_snapshot,'color',vi.color_name,'side',vi.side,'asset_id',vi.asset_id,'frame',vi.print_frame)) from app_private.product_variant_images vi join app_private.product_materials pm on pm.material_profile_id=vi.material_profile_id and pm.product_version_id=$1 where vi.product_id=$2 and vi.print_frame is not null),'[]') as photos,
    coalesce((select jsonb_agg(jsonb_build_object('label',mi.label,'color',mi.color_name,'asset_id',mi.asset_id,'frame',mi.print_frame,'side',mi.side) order by mi.side desc,mi.label desc) from app_private.subcategory_model_images mi join app_private.product_versions pv on pv.subcategory_code=mi.subcategory_code where pv.product_version_id=$1 and mi.print_frame is not null),'[]') as models,
    coalesce((select jsonb_agg(jsonb_build_object('side',side,'mode',mode,'label',label,'points',points) order by side,display_order) from app_private.print_shapes where product_version_id=$1),'[]') as shapes`,[p.product_version_id,p.product_id])).rows[0];
  return withPilotAreas({...p,name:cleanName(p.name),...values});
}
export async function workspace(request:Request) {
  try{return await designOwner(request,async client=>Response.json({rules:await designRules(client,new URL(request.url).searchParams.get("product_id")??"")},{headers}));}catch(error){return designFailure(error);}
}
export async function saveDesign(request:Request) {
  try{
    designOrigin(request);
    return await designOwner(request,async(client,actor)=>{
      const body=object(await designBody(request),["product_id","product_version_id","design_id","expected_version","configuration","upload_tickets"]);
      const key=request.headers.get("Idempotency-Key");
      if(!key||!uuid.test(key)||typeof body.product_id!=="string"||!uuid.test(body.product_id)||typeof body.product_version_id!=="string"||!uuid.test(body.product_version_id)||
        (body.design_id!==undefined&&(typeof body.design_id!=="string"||!uuid.test(body.design_id)))||!Number.isSafeInteger(body.expected_version)||Number(body.expected_version)<0)throw new DesignError(422,"INVALID_INPUT","Supply UUIDs, an expected version and an Idempotency-Key.");
      const config=configuration(body.configuration);
      await client.query("select pg_advisory_xact_lock(hashtextextended($1,0))",[`${actor}:${key}`]);
      const replay=(await client.query("select payload=$2::jsonb as same,result from app_private.design_mutations where actor_id=$1 and key=$3",[actor,JSON.stringify(body),key])).rows[0];
      if(replay){if(!replay.same)throw new DesignError(409,"KEY_CONFLICT","This retry key was used with different content.");return Response.json(replay.result,{headers});}
      const rules=await designRules(client,body.product_id);
      if(rules.product_version_id!==body.product_version_id)throw new DesignError(409,"STALE_PRODUCT","Product rules changed. Reload rules and review your draft before saving.");
      let designId=body.design_id as string|undefined;
      if(designId){
        const d=(await client.query("select product_id,current_version,source_design_request_id,(select source from app_private.design_versions v where v.design_id=d.design_id and v.version=d.current_version) as source from app_private.designs d where design_id=$1 and customer_id=$2 for update",[designId,actor])).rows[0];
        if(!d)throw new DesignError(404,"NOT_FOUND","Design not found.");
        if(d.current_version!==body.expected_version)throw new DesignError(409,"STALE_DESIGN","Another version was saved. Reopen the saved design before continuing.");
        // Service lineage cannot be relabelled as self-created work.
        if(d.product_id!==body.product_id||d.source_design_request_id||d.source!=="CustomerUploaded")throw new DesignError(422,"INCOMPATIBLE_DESIGN","Use the original product and design workflow.");
      }else if(body.expected_version!==0)throw new DesignError(409,"STALE_DESIGN","A new design starts with expected version zero.");
      validateConfiguration(config,rules);
      await registerUploads(client,actor,body.upload_tickets??[],config.placements.flatMap(p=>p.original_asset_id?[p.asset_id,p.original_asset_id]:[p.asset_id]));
      for(const p of config.placements){
        for(const id of p.original_asset_id?[p.asset_id,p.original_asset_id]:[p.asset_id]){
          const asset=(await client.query("select asset_id from app_private.assets where asset_id=$1 and owner_user_id=$2 and ownership='User' and scan_status='Safe' and mime_type in ('PNG','JPEG','WebP') and size_bytes<=10485760",[id,actor])).rows[0];
          if(!asset)throw new DesignError(422,"INVALID_ASSET","Artwork and its original must be owned, checked PNG/JPEG/WebP images.");
        }
      }
      const version=Number(body.expected_version)+1,versionId=randomUUID();
      if(!designId){designId=randomUUID();await client.query("insert into app_private.designs(design_id,customer_id,product_id,status,current_version) values($1,$2,$3,'Saved',$4)",[designId,actor,body.product_id,version]);}
      else await client.query("update app_private.designs set current_version=$2,status='Saved',updated_at=now() where design_id=$1",[designId,version]);
      // Keep pilot sleeves outside order pricing and snapshot the restrictions for checkout geometry.
      const {placements:all,...rest}=config,placements=all.filter(p=>!isSleeve(p.side)),sleeves=all.filter(p=>isSleeve(p.side));
      const options={...rest,print_geometry:{style:rules.style,shapes:rules.shapes?.filter(s=>s.mode==="block")??[]},...(sleeves.length?{sleeve_placements:sleeves}:{})};
      await client.query(`insert into app_private.design_versions(design_version_id,design_id,version,product_version_id,source,review_state,uploader_user_id,original_channel,configuration_json)
        values($1,$2,$3,$4,'CustomerUploaded','Approved',$5,'Website',$6)`,[versionId,designId,version,body.product_version_id,actor,JSON.stringify(options)]);
      for(const p of placements)await client.query(`insert into app_private.design_placements(design_version_id,asset_id,original_asset_id,side,x_mm,y_mm,width_mm,height_mm,processing_method) values($1,$2,$3,$4,$5,$6,$7,$8,$9)`,[versionId,p.asset_id,p.original_asset_id??null,p.side,p.x_mm,p.y_mm,p.width_mm,p.height_mm,p.processing_method]);
      const result={design_id:designId,design_version_id:versionId,version,product_version_id:rules.product_version_id,status:"Saved",source_design_request_id:null};
      if(version===1)await attributeFirstDesign(client,actor,request.headers.get('x-weavelink-journey'),designId,versionId);
      await client.query("insert into app_private.design_mutations(actor_id,key,payload,result) values($1,$2,$3,$4)",[actor,key,JSON.stringify(body),JSON.stringify(result)]);
      return Response.json(result,{headers});
    });
  }catch(error){return designFailure(error);}
}
export async function readDesign(request:Request,id:string) {
  try{
    if(!uuid.test(id))throw new DesignError(404,"NOT_FOUND","Design not found.");
    const raw=new URL(request.url).searchParams.get("version"),version=raw===null?null:Number(raw);
    if(version!==null&&(!Number.isSafeInteger(version)||version<1))throw new DesignError(422,"INVALID_VERSION","Choose a positive design version.");
    return await designOwner(request,async(client,actor)=>{
      const d=(await client.query(`select d.design_id,d.product_id,d.current_version,d.status,d.source_design_request_id,v.design_version_id,v.product_version_id,v.configuration_json,v.version,v.source,v.review_state,v.change_note,
        coalesce((select jsonb_agg(jsonb_build_object('side',pa.side,'width_mm',pa.width_mm)) from app_private.print_areas pa where pa.product_version_id=v.product_version_id),'[]') as areas
        from app_private.designs d join app_private.design_versions v on v.design_id=d.design_id and v.version=coalesce($3,d.current_version)
        where d.design_id=$1 and d.customer_id=$2 and ((v.source in ('CustomerUploaded','CustomerProvidedImport') and v.review_state='Approved') or (v.source='DonyTechnicalAdjustment' and v.review_state in ('SharedForReview','Approved','Superseded')))` ,[id,actor,version])).rows[0];
      if(!d)throw new DesignError(404,"NOT_FOUND","Design not found.");
      const placements=(await client.query(`select asset_id,original_asset_id,side,x_mm::float8,y_mm::float8,width_mm::float8,height_mm::float8,processing_method from app_private.design_placements where design_version_id=$1 order by placement_id`,[d.design_version_id])).rows.map(({original_asset_id,...p})=>original_asset_id?{...p,original_asset_id}:p);
      const versions=(await client.query(`select v.design_version_id,v.version,v.product_version_id,v.source,v.review_state,v.change_note,v.created_at,
        (select jsonb_build_object('decision',f.decision,'change_request_text',f.change_request_text,'preferred_colour',f.preferred_colour,'additional_notes',f.additional_notes,'created_at',f.created_at,'attachment_ids',f.attachment_ids) from app_private.design_feedback f where f.design_version_id=v.design_version_id) as feedback,
        coalesce((select jsonb_agg(jsonb_build_object('staff_reply_id',s.staff_reply_id,'reply_text',s.reply_text,'created_at',s.created_at) order by s.created_at) from app_private.staff_replies s where s.design_version_id=v.design_version_id),'[]') as replies
        from app_private.design_versions v where v.design_id=$1 and ((v.source in ('CustomerUploaded','CustomerProvidedImport') and v.review_state='Approved') or (v.source='DonyTechnicalAdjustment' and v.review_state in ('SharedForReview','Approved','Superseded'))) order by v.version desc`,[id])).rows;
      const {sleeve_placements:sleeves=[],print_geometry:geometry,...options}=d.configuration_json;
      // Older sleeves used a smaller coordinate frame centred on the same physical print surface.
      const aligned=geometry?sleeves:sleeves.map((p:{x_mm:number;y_mm:number})=>({...p,x_mm:p.x_mm+poloSleeve.legacy_dx_mm,y_mm:p.y_mm+poloSleeve.legacy_dy_mm}));
      return Response.json({design:{...d,configuration:{...options,placements:[...placements,...aligned]}},versions},{headers});
    });
  }catch(error){return designFailure(error);}
}
export async function readDesignVersionImage(request:Request,id:string,versionId:string,assetId:string){
  try{
    if(![id,versionId,assetId].every(value=>uuid.test(value)))throw new DesignError(404,"NOT_FOUND","Image not found.");
    return await designOwner(request,async(client,actor)=>{
      const asset=(await client.query(`select a.storage_key,a.size_bytes,a.mime_type from app_private.designs d join app_private.design_versions v on v.design_id=d.design_id join app_private.design_placements p on p.design_version_id=v.design_version_id join app_private.assets a on a.asset_id=p.asset_id
        where d.design_id=$1 and d.customer_id=$2 and v.design_version_id=$3 and p.asset_id=$4 and ((v.source in ('CustomerUploaded','CustomerProvidedImport') and v.review_state='Approved' and (v.source<>'CustomerProvidedImport' or exists(select 1 from app_private.customer_provided_confirmations c where c.design_version_id=v.design_version_id))) or (v.source in ('DonyDesign','DonyTechnicalAdjustment') and v.review_state in ('SharedForReview','Approved','Superseded')))` ,[id,actor,versionId,assetId])).rows[0];
      if(!asset)throw new DesignError(404,"NOT_FOUND","Image not found.");
      const bytes=await readStorageImage(asset.storage_key);if(bytes.length!==Number(asset.size_bytes))throw new Error("Stored image mismatch");
      const mime=({PNG:"image/png",JPEG:"image/jpeg",WebP:"image/webp"} as Record<string,string>)[asset.mime_type];if(!mime)throw new DesignError(404,"NOT_FOUND","Image not found.");
      return new Response(new Uint8Array(bytes),{headers:{...headers,"Content-Type":mime,"X-Content-Type-Options":"nosniff","Cache-Control":"private, no-store"}});
    });
  }catch(error){return designFailure(error);}
}
export async function gallery(request:Request) {
  try{
    const params=new URL(request.url).searchParams;
    if([...params.keys()].some(k=>!["tab","page","page_size","product_id","status"].includes(k))||[...params.keys()].some(k=>params.getAll(k).length>1))throw new DesignError(422,"INVALID_FILTER","Unsupported gallery filters.");
    if(params.has("tab")&&params.get("tab")!=="saved")throw new DesignError(404,"NOT_RELEASED","Requested designs are not available yet.");
    const page=Number(params.get("page")??1),size=Number(params.get("page_size")??20),product=params.get("product_id"),status=params.get("status");
    if(!Number.isInteger(page)||page<1||page>10000||![10,20,50].includes(size)||(product&&!uuid.test(product))||(status&&!Object.hasOwn(savedStates,status)))throw new DesignError(422,"INVALID_FILTER","Choose a valid page, product and status.");
    return await designOwner(request,async(client,actor)=>{
      const filters=[actor,product,status];
      const visible="((v.source='CustomerUploaded' and v.review_state='Approved') or (v.source='CustomerProvidedImport' and v.review_state='Approved' and exists(select 1 from app_private.customer_provided_confirmations c where c.design_version_id=v.design_version_id)))";
      // Owner decision 2026-12-17: a design Dony made for a request joins My designs once the Customer has approved it.
      const listed=`((d.source_design_request_id is null and d.status='Saved' and ${visible}) or (d.source_design_request_id is not null and d.status='Delivered' and v.source in ('DonyDesign','DonyTechnicalAdjustment') and v.review_state='Approved'))`;
      // Same order as the card's action: a product not on sale (Hidden or Archived) comes first, then a design its current version cannot take.
      const state="case when not exists(select 1 from app_private.products sp where sp.product_id=d.product_id and sp.status='Published') then 'Unavailable' when app_private.orderable_product_version(v.design_version_id) is null then 'Updated' else 'Ready' end";
      const matches=`($2::uuid is null or d.product_id=$2) and ($3::text is null or ${state}=$3)`;
      const count=(await client.query(`select count(*)::integer as total from app_private.designs d join app_private.design_versions v on v.design_id=d.design_id and v.version=d.current_version where d.customer_id=$1 and ${listed} and ${matches}`,filters)).rows[0].total;
      const designs=(await client.query(`select d.design_id,d.source_design_request_id,
        coalesce((select m.asset_id from app_private.design_version_mockups m where m.design_version_id=v.design_version_id),(select pl.asset_id from app_private.design_placements pl where pl.design_version_id=v.design_version_id order by pl.placement_id limit 1)) as cover_asset_id,
        d.product_id,d.current_version,d.status,d.updated_at,v.design_version_id,v.product_version_id,v.source,p.name,v.configuration_json,
        coalesce((select jsonb_agg(jsonb_build_object('asset_id',a.asset_id,'side',a.side,'x_mm',a.x_mm,'y_mm',a.y_mm,'width_mm',a.width_mm,'height_mm',a.height_mm,'processing_method',a.processing_method) order by a.placement_id) from app_private.design_placements a where a.design_version_id=v.design_version_id),'[]') as placements,
        (select m.name from app_private.print_methods m where m.print_method_id::text=v.configuration_json->>'print_method') as print_method_name,
        (select m.code from app_private.print_methods m where m.print_method_id::text=v.configuration_json->>'print_method') as print_method_code,
        coalesce((select jsonb_agg(jsonb_build_object('side',pa.side,'width_mm',pa.width_mm,'height_mm',pa.height_mm)) from app_private.print_areas pa where pa.product_version_id=v.product_version_id),'[]') as areas,
        coalesce((select jsonb_agg(jsonb_build_object('material',pm.material_label_snapshot,'color',vi.color_name,'side',vi.side,'asset_id',vi.asset_id,'frame',vi.print_frame)) from app_private.product_variant_images vi join app_private.product_materials pm on pm.material_profile_id=vi.material_profile_id and pm.product_version_id=v.product_version_id where vi.product_id=d.product_id and vi.print_frame is not null and pm.material_label_snapshot=v.configuration_json->>'material' and vi.color_name=v.configuration_json->>'color'),'[]') as photos,
        -- Same test as S30 orderOptions: approved and still valid on the product's current published version.
        (v.review_state='Approved' and app_private.orderable_product_version(v.design_version_id) is not null) as orderable,
        exists(select 1 from app_private.products cp where cp.product_id=d.product_id and cp.status='Published') as product_available
        from app_private.designs d join app_private.design_versions v on v.design_id=d.design_id and v.version=d.current_version
        join app_private.product_versions p on p.product_version_id=v.product_version_id
        where d.customer_id=$1 and ${listed}
        and ${matches}
        order by d.updated_at desc,d.design_id limit $5 offset $4`,[...filters,(page-1)*size,size])).rows;
      const products=(await client.query(`select distinct on (d.product_id) d.product_id,p.name from app_private.designs d
        join app_private.design_versions v on v.design_id=d.design_id and v.version=d.current_version
        join app_private.product_versions p on p.product_version_id=v.product_version_id
        where d.customer_id=$1 and ${listed}
        order by d.product_id,d.updated_at desc`,[actor])).rows;
      return Response.json({designs:designs.map((d:{name:string})=>({...d,name:cleanName(d.name)})),total:count,page,page_size:size,products:products.map((x:{name:string})=>({...x,name:cleanName(x.name)}))},{headers});
    });
  }catch(error){return designFailure(error);}
}
