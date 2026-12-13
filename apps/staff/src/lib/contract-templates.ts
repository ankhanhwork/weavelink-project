import "server-only";
import type {PoolClient} from "pg";
import {headers,originFor,readBody} from "@weavelink/auth/server";
import {sameOrigin} from "@weavelink/auth/security";
import {errorResponse} from "./product-admin.ts";
import {ProductError,uuid} from "./product-input.ts";
import {orderAuthorized} from "./order-operations.ts";
import {replay,remember} from "./production-planning.ts";
import {templateValues} from "./contract-terms.ts";
import {renderTemplate,validateTemplate} from "../../../../packages/domain/orders/contract-template.ts";

// S43–S45 / S39 (MFG-09 FR-001/002/006/007). Sales Admin only; every save is a new immutable template version.
const contractStatuses=["Ready","Signed","Superseded","Voided"],templateStatuses=["Draft","Active","Archived"];
const admin=(role:string)=>{if(role!=="SalesAdmin")throw new ProductError(403,"FORBIDDEN","Sales Admin access is required.");};
const notFound=()=>new ProductError(404,"NOT_FOUND","Template not found.");

export async function contractsBoard(request:Request){try{return await orderAuthorized(request,async(client,_actor,role)=>{admin(role);
 const q=new URL(request.url).searchParams,status=q.get("status"),text=q.get("q")?.trim().slice(0,80)||null,page=Math.max(1,Math.min(500,Number(q.get("page"))||1));
 if(status&&![...contractStatuses,...templateStatuses].includes(status))throw new ProductError(422,"INVALID_FILTER","Choose a listed status.");
 const [templates,contracts,counts,orders]=await Promise.all([
  client.query(`select t.template_id,t.name,t.status,t.latest_version,t.active_version,t.version,t.updated_at,t.published_at,t.archived_at,(select count(*)::integer from app_private.order_contracts c where c.template_id=t.template_id) used_by
   from app_private.contract_templates t where ($1::text is null or t.status=$1) and ($2::text is null or t.name ilike '%'||$2||'%') order by t.updated_at desc`,[templateStatuses.includes(status??"")?status:null,text]),
  client.query(`select c.contract_id,c.version,c.status,c.generated_at,c.signed_at,c.template_version,t.name template_name,o.order_id,o.order_number,o.buyer_legal_name
   from app_private.order_contracts c join app_private.orders o using(order_id) left join app_private.contract_templates t on t.template_id=c.template_id
   where ($1::text is null or c.status=$1) and ($2::text is null or o.order_number ilike '%'||$2||'%' or c.contract_id::text ilike $2||'%') order by c.generated_at desc,c.version desc limit 20 offset $3`,[contractStatuses.includes(status??"")?status:null,text,(page-1)*20]),
  client.query("select (select count(*)::integer from app_private.contract_templates) templates,(select count(*)::integer from app_private.order_contracts) contracts"),
  client.query("select order_id,order_number,buyer_legal_name from app_private.orders order by created_at desc limit 20")]);
 return Response.json({templates:templates.rows,contracts:contracts.rows,counts:counts.rows[0],page,preview_orders:orders.rows},{headers});
});}catch(e){return errorResponse(e);}}

export async function contractTemplate(request:Request,id:string){try{if(!uuid.test(id))throw notFound();return await orderAuthorized(request,async(client,_actor,role)=>{admin(role);
 const t=(await client.query("select template_id,name,status,latest_version,active_version,version,updated_at,published_at,archived_at from app_private.contract_templates where template_id=$1",[id])).rows[0];if(!t)throw notFound();
 const versions=(await client.query("select version,name,body,created_at from app_private.contract_template_versions where template_id=$1 order by version desc",[id])).rows;
 return Response.json({template:t,versions},{headers});
});}catch(e){return errorResponse(e);}}

export async function activeContractTemplates(request: Request) {
  try {
    return await orderAuthorized(request, async client => {
      const { rows } = await client.query(
        `select t.template_id, t.name, t.active_version, v.body
         from app_private.contract_templates t
         join app_private.contract_template_versions v
           on v.template_id = t.template_id and v.version = t.active_version
         where t.status = 'Active' order by t.name, t.template_id`,
      );
      return Response.json({ templates: rows }, { headers });
    });
  } catch (error) {
    return errorResponse(error);
  }
}

// S39: one contract with its order terms, approved sample and the template version it was rendered from.
export async function contractDetail(request:Request,id:string){try{if(!uuid.test(id))throw new ProductError(404,"NOT_FOUND","Contract not found.");return await orderAuthorized(request,async(client,_actor,role)=>{admin(role);
 const c=(await client.query(`select c.contract_id,c.order_id,c.version,c.status,c.content_sha256,c.generated_at,c.signed_at,c.voided_at,c.template_version,c.template_id,c.contract_total_vnd,c.deposit_percent,c.design_fee_vnd,c.approved_sample_id,c.sample_cycle,c.pdf_storage_key is not null has_pdf,t.name template_name
  from app_private.order_contracts c left join app_private.contract_templates t on t.template_id=c.template_id where c.contract_id=$1`,[id])).rows[0];if(!c)throw new ProductError(404,"NOT_FOUND","Contract not found.");
 const [order,sample,history,templates]=await Promise.all([
  client.query("select order_id,order_number,status,version,buyer_legal_name,buyer_type,merchandise_subtotal_vnd,shipping_vnd,tax_vnd,design_fee_vnd,merge_discount_vnd,total_vnd,design_version_id,created_at from app_private.orders where order_id=$1",[c.order_id]),
  client.query("select sample_id,cycle,status,design_version_id,decided_at from app_private.order_samples where sample_id=$1",[c.approved_sample_id]),
  client.query("select c.contract_id,c.version,c.status,c.generated_at,c.template_version,t.name template_name from app_private.order_contracts c left join app_private.contract_templates t on t.template_id=c.template_id where c.order_id=$1 order by c.version desc",[c.order_id]),
  client.query("select template_id,name,active_version from app_private.contract_templates where status='Active' order by published_at desc nulls last,name")]);
 return Response.json({contract:c,order:order.rows[0],sample:sample.rows[0]??null,history:history.rows,templates:templates.rows},{headers});
});}catch(e){return errorResponse(e);}}

async function lockTemplate(client:PoolClient,b:Record<string,unknown>){
 if(typeof b.template_id!=="string"||!uuid.test(b.template_id)||!Number.isSafeInteger(b.expected_version))throw new ProductError(422,"INVALID_INPUT","Choose a template and its current version.");
 const t=(await client.query("select * from app_private.contract_templates where template_id=$1 for update",[b.template_id])).rows[0];if(!t)throw notFound();
 if(Number(t.version)!==Number(b.expected_version))throw new ProductError(409,"VERSION_CONFLICT","The template changed. Reload before continuing.");
 return t;
}
const checked=(name:unknown,body:unknown)=>{const f=validateTemplate(name,body);if(Object.keys(f).length)throw new ProductError(422,"INVALID_TEMPLATE","Fix the highlighted template fields.",f);return {name:String(name).trim(),body:String(body)};};
const duplicate=(e:unknown)=>{if((e as {code?:string}).code==="23505")throw new ProductError(409,"DUPLICATE_NAME","A template with this name already exists.",{name:"Choose a different name."});throw e;};

export async function contractTemplateAction(request:Request){try{
 if(!sameOrigin(request.headers.get("origin"),originFor("Staff")))throw new ProductError(403,"ORIGIN_DENIED","This request is not allowed.");
 return await orderAuthorized(request,async(client,actor,role)=>{admin(role);
  const b=await readBody(request,16384);
  // FR-002: a preview renders a draft body with one order's stored snapshot and saves nothing.
  if(b.action==="preview"){const {body}=checked(b.name??"Preview",b.template_body);if(typeof b.order_id!=="string"||!uuid.test(b.order_id))throw new ProductError(422,"INVALID_INPUT","Choose an order to preview.");
   const o=(await client.query("select * from app_private.orders where order_id=$1",[b.order_id])).rows[0];if(!o)throw new ProductError(404,"NOT_FOUND","Order not found.");
   const sample=(await client.query("select sample_id,cycle from app_private.order_samples where order_id=$1 and status='Approved' order by cycle desc limit 1",[o.order_id])).rows[0]??null;
   return Response.json({text:renderTemplate(body,await templateValues(client,o,sample?{sample_id:sample.sample_id,cycle:Number(sample.cycle)}:null))},{headers});}
  const key=request.headers.get("Idempotency-Key");if(!key||!uuid.test(key))throw new ProductError(422,"INVALID_KEY","Supply a UUID Idempotency-Key.");
  const payload={action:b.action,body:b},old=await replay(client,actor,key,payload);if(old)return Response.json(old,{headers});
  let result:Record<string,unknown>;
  if(b.action==="create"){const {name,body}=checked(b.name,b.template_body),publish=b.publish===true;
   const t=(await client.query("insert into app_private.contract_templates(name,status,active_version,published_at,created_by_user_id) values($1,$2,$3,$4,$5) returning template_id",[name,publish?"Active":"Draft",publish?1:null,publish?new Date():null,actor]).catch(duplicate)).rows[0];
   await client.query("insert into app_private.contract_template_versions(template_id,version,name,body,created_by_user_id) values($1,1,$2,$3,$4)",[t.template_id,name,body,actor]);
   result={template_id:t.template_id,status:publish?"Active":"Draft",latest_version:1,version:1};}
  else if(b.action==="save_version"){const t=await lockTemplate(client,b);if(t.status==="Archived")throw new ProductError(409,"TEMPLATE_ARCHIVED","An archived template cannot get new versions.");const {name,body}=checked(b.name,b.template_body);
   const next=Number(t.latest_version)+1;
   await client.query("update app_private.contract_templates set name=$2,latest_version=$3,version=version+1,updated_at=now() where template_id=$1",[t.template_id,name,next]).catch(duplicate);
   await client.query("insert into app_private.contract_template_versions(template_id,version,name,body,created_by_user_id) values($1,$2,$3,$4,$5)",[t.template_id,next,name,body,actor]);
   result={template_id:t.template_id,status:t.status,latest_version:next,active_version:t.active_version,version:Number(t.version)+1};}
  else if(b.action==="publish"){const t=await lockTemplate(client,b);if(t.status==="Archived")throw new ProductError(409,"TEMPLATE_ARCHIVED","An archived template cannot be published.");
   if(Number(t.active_version)===Number(t.latest_version))throw new ProductError(409,"ALREADY_PUBLISHED","The latest version is already active.");
   const v=(await client.query("select name,body from app_private.contract_template_versions where template_id=$1 and version=$2",[t.template_id,t.latest_version])).rows[0];checked(v.name,v.body);
   await client.query("update app_private.contract_templates set status='Active',active_version=latest_version,published_at=now(),version=version+1,updated_at=now() where template_id=$1",[t.template_id]);
   result={template_id:t.template_id,status:"Active",active_version:t.latest_version,version:Number(t.version)+1};}
  else if(b.action==="archive"){const t=await lockTemplate(client,b);if(t.status==="Archived")throw new ProductError(409,"TEMPLATE_ARCHIVED","This template is already archived.");
   await client.query("update app_private.contract_templates set status='Archived',archived_at=now(),version=version+1,updated_at=now() where template_id=$1",[t.template_id]);
   result={template_id:t.template_id,status:"Archived",version:Number(t.version)+1};}
  else throw new ProductError(422,"INVALID_ACTION","Choose a supported template action.");
  await remember(client,actor,key,payload,result);return Response.json(result,{headers});
 });
}catch(e){return errorResponse(e);}}
