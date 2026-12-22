import "server-only";
import {headers,originFor,readBody} from "@weavelink/auth/server";
import {sameOrigin} from "@weavelink/auth/security";
import {errorResponse} from "./product-admin.ts";
import {ProductError,uuid} from "./product-input.ts";
import {orderAuthorized} from "./order-operations.ts";
import {DesignError} from "../../../../packages/domain/design/model.ts";
import {batchAction,listBatches,loadRules} from "../../../../packages/domain/production/batch-store.ts";
import type {BatchRules} from "../../../../packages/domain/production/batch.ts";
import {cancelOrder} from "../../../../packages/domain/orders/cancellation.ts";

// MFG-10 v5.0 S46 Batch console: Sales Admin lists batches and confirms, extends once or cancels them.
function fail(e:unknown){if(e instanceof ProductError)return errorResponse(e);if(e instanceof DesignError)return errorResponse(new ProductError(e.status,e.code,e.message));console.error(e);return errorResponse(new ProductError(500,"INTERNAL_ERROR","Something went wrong. Try again."));}
const admin=(role:string)=>{if(role!=="SalesAdmin")throw new ProductError(403,"FORBIDDEN","Only Sales Admin manages batches.");};

type M={quantity:number;batch_subtotal_vnd:number;alone_subtotal_vnd:number};
type Listed=Awaited<ReturnType<typeof listBatches>>;
/** What batching is worth (spec MFG-10 §5.4): Dony saves (orders − 1) × (setup + cutting) plus the fabric lot saving, minus one coordination cost per batch. */
type Item=Listed[number];
/** One batch's economics, the same formula for the batch page and the programme total. */
function batchValue(b:Item,r:BatchRules){
 // Added (silent) orders save Dony a setup too; they give the Customer no discount and are not batch revenue.
 const n=b.members.length+b.added.length,garments=b.members.reduce((a:number,m:M)=>a+m.quantity,0)+b.added.reduce((a:number,m:{quantity:number})=>a+m.quantity,0),fabric=Math.round(r.fabricSavingPct/100*Number(b.unit_cost_vnd??0)*garments),setups=Math.max(0,n-1)*(r.setupCostVnd+r.cuttingCostVnd),coordination=n>1?r.coordinationCostVnd:0;
 return {orders:n,revenue_vnd:b.members.reduce((a:number,m:M)=>a+m.batch_subtotal_vnd,0),customer_saving_vnd:b.members.reduce((a:number,m:M)=>a+m.alone_subtotal_vnd-m.batch_subtotal_vnd,0),
  avoided_setups:Math.max(0,n-1),setup_saving_vnd:setups,fabric_saving_vnd:fabric,coordination_cost_vnd:coordination,dony_saving_vnd:setups+fabric-coordination};
}
function valueOf(batches:Listed,r:BatchRules){
 const t={revenue_vnd:0,customer_saving_vnd:0,orders:0,avoided_setups:0,dony_saving_vnd:0,fabric_saving_vnd:0};
 for(const b of batches.filter(x=>["Open","Signing","Confirmed"].includes(x.status)&&x.members.length)){
  const v=batchValue(b,r);
  t.revenue_vnd+=v.revenue_vnd;t.customer_saving_vnd+=v.customer_saving_vnd;t.orders+=v.orders;t.avoided_setups+=v.avoided_setups;t.fabric_saving_vnd+=v.fabric_saving_vnd;t.dony_saving_vnd+=v.dony_saving_vnd;
 }
 return t;
}

export async function staffBatches(request:Request){try{return await orderAuthorized(request,async(client,_actor,role)=>{admin(role);const batches=await listBatches(client),rules=await loadRules(client);return Response.json({batches:batches.map(b=>({...b,value:batchValue(b,rules)})),value:valueOf(batches,rules)},{headers});});}catch(e){return fail(e);}}

export async function staffBatchAction(request:Request,id:string){try{
 if(!sameOrigin(request.headers.get("origin"),originFor("Staff")))throw new ProductError(403,"ORIGIN_DENIED","This request is not allowed.");
 if(!uuid.test(id))throw new ProductError(404,"NOT_FOUND","Batch not found.");
 const b=await readBody(request) as Record<string,unknown>;
 return await orderAuthorized(request,async(client,actor,role)=>{admin(role);
  const result=await batchAction(client,actor,id,b.action,async orderId=>{
   const o=(await client.query("select order_id,status,version from app_private.orders where order_id=$1 for update",[orderId])).rows[0];
   if(o)await cancelOrder(client,actor,o,"Batch signing window ended without a signed contract.");
  },b.order_id);
  return Response.json(result,{headers});});
}catch(e){return fail(e);}}

const int=(v:unknown,lo:number,hi:number,what:string)=>{if(!Number.isSafeInteger(v)||(v as number)<lo||(v as number)>hi)throw new ProductError(422,"INVALID_INPUT",`${what} must be a whole number from ${lo} to ${hi}.`);return v as number;};

const dec=(v:unknown,lo:number,hi:number,what:string)=>{if(typeof v!=="number"||!Number.isFinite(v)||v<lo||v>hi)throw new ProductError(422,"INVALID_INPUT",`${what} must be from ${lo} to ${hi}.`);return Math.round(v*10)/10;};

/** S46 Settings: the saved batch rules, non-working days and capacity profiles. */
export async function staffBatchSettings(request:Request){try{return await orderAuthorized(request,async(client,_actor,role)=>{admin(role);
 const rules=await loadRules(client),version=Number((await client.query("select version from app_private.batch_settings where singleton")).rows[0].version);
 const holidays=(await client.query("select holiday_on::text d,label from app_private.production_holidays order by 1")).rows.map(h=>({date:h.d,label:h.label}));
 const capacity=(await client.query(`select c.capacity_profile_id id,c.production_type_key type,m.material_label material,c.daily_output_capacity daily,coalesce(c.finishing_workdays,0) finishing
  from app_private.production_capacity_profiles c join app_private.material_profiles m on m.material_profile_id=c.material_profile_id where c.active order by 2,3`)).rows.map(r=>({...r,daily:Number(r.daily),finishing:Number(r.finishing)}));
 return Response.json({version,rules,holidays,capacity},{headers});});}catch(e){return fail(e);}}

export async function staffBatchSettingsSave(request:Request){try{
 if(!sameOrigin(request.headers.get("origin"),originFor("Staff")))throw new ProductError(403,"ORIGIN_DENIED","This request is not allowed.");
 const b=await readBody(request) as Record<string,any>;
 return await orderAuthorized(request,async(client,_actor,role)=>{admin(role);
  try{
   if(b.kind==="capacity"){
    if(typeof b.profile_id!=="string"||!uuid.test(b.profile_id))throw new ProductError(404,"NOT_FOUND","Capacity profile not found.");
    await client.query("select app_private.save_capacity_profile($1,$2,$3)",[b.profile_id,int(b.daily,1,100000,"Daily output"),int(b.finishing,0,30,"Finishing days")]);
    return Response.json({saved:true},{headers});
   }
   if(b.kind!=="rules")throw new ProductError(422,"INVALID_INPUT","Nothing to save.");
   const r=b.rules??{},targets=Array.isArray(r.targets)?r.targets:[];
   if(targets.length<1||targets.length>6)throw new ProductError(422,"INVALID_INPUT","Use 1 to 6 batch sizes.");
   targets.forEach((t:unknown)=>int(t,11,300,"Batch size"));
   const holidays=(Array.isArray(b.holidays)?b.holidays:[]).slice(0,400).map((h:any)=>{if(typeof h?.date!=="string"||!/^\d{4}-\d{2}-\d{2}$/.test(h.date)||Number.isNaN(Date.parse(h.date)))throw new ProductError(422,"INVALID_INPUT","Use valid holiday dates.");return {date:h.date,label:String(h.label??"").trim().slice(0,80)||"Day off"};});
   const version=(await client.query("select app_private.save_batch_rules($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15) v",[int(b.expected_version,1,1e9,"Version"),targets,int(r.floor_percent,1,100,"Minimum share"),int(r.open_days,1,30,"Open days"),int(r.extension_workdays,1,15,"Extension"),int(r.signing_workdays,1,5,"Signing window"),int(r.sample_response_workdays,1,5,"Sample response"),int(r.max_sewing_days,1,14,"Sewing days"),int(r.min_orders,1,20,"Minimum orders"),int(r.customer_share_pct,0,100,"Customer share"),int(r.setup_cost_vnd,0,1e8,"Setup cost"),int(r.cutting_cost_vnd,0,1e8,"Cutting cost"),int(r.coordination_cost_vnd,0,1e8,"Coordination cost"),dec(r.fabric_saving_pct,0,50,"Fabric saving"),JSON.stringify(holidays)])).rows[0].v;
   return Response.json({version:Number(version)},{headers});
  }catch(e){if((e as {code?:string}).code==="40001")throw new ProductError(409,"VERSION_CONFLICT","Someone else changed the settings. Reload and try again.");throw e;}
 });
}catch(e){return fail(e);}}
