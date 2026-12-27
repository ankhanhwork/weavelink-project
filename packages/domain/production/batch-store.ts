import "server-only";
import type {PoolClient} from "pg";
import {DesignError} from "../design/model.ts";
import {recordOrderEvent} from "../orders/events.ts";
import {standardDueDate} from "./planning.ts";
import {batchDelivery,batchFloor,batchMaximum,canConfirm,closingDate,eligibleTargets,extendedClosing,settleDecision,signingDeadline,today,sewTogether,type BatchRules,type BatchStatus} from "./batch.ts";

// MFG-10 v5.0 Batch persistence. Callers run inside the order-role transaction (Customer or Sales Admin).
type Key={product_id:string;material_profile_id:string;fabric_color:string};
type Profile={capacity_profile_id:string;daily:number;finishing:number};
const ACTIVE=["Reserved","Ready","Signed"];

/** The saved batch rules and non-working days (Production planning > Settings). */
export async function loadRules(client:PoolClient):Promise<BatchRules>{
 const s=(await client.query("select targets,floor_percent,open_days,extension_workdays,signing_workdays,sample_response_workdays,max_sewing_days,min_orders,customer_share_pct,setup_cost_vnd,cutting_cost_vnd,coordination_cost_vnd,fabric_saving_pct from app_private.batch_settings where singleton")).rows[0];
 const h=(await client.query("select holiday_on::text d from app_private.production_holidays order by 1")).rows;
 return {targets:s.targets.map(Number),floorPercent:s.floor_percent,openDays:s.open_days,extensionWorkdays:s.extension_workdays,signingWorkdays:s.signing_workdays,sampleResponseWorkdays:s.sample_response_workdays,maxSewingDays:s.max_sewing_days,holidays:h.map(x=>x.d),minOrders:s.min_orders,customerSharePct:s.customer_share_pct,setupCostVnd:Number(s.setup_cost_vnd),cuttingCostVnd:Number(s.cutting_cost_vnd),coordinationCostVnd:Number(s.coordination_cost_vnd),fabricSavingPct:Number(s.fabric_saving_pct)};
}
const plusDays=(date:string,n:number)=>{const d=new Date(`${date}T00:00:00Z`);d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10);};

/** The capacity profile of a batch-enabled product and fabric; null when batch is unavailable (BR-002). */
export async function batchProfile(client:PoolClient,productVersionId:string,materialLabel:string):Promise<(Profile&{product_id:string;material_profile_id:string})|null>{
 const r=(await client.query(`select pv.product_id,m.material_profile_id,c.capacity_profile_id,c.daily_output_capacity daily,coalesce(c.finishing_workdays,0) finishing
  from app_private.product_versions pv join app_private.product_materials m on m.product_version_id=pv.product_version_id and m.material_label_snapshot=$2
  join app_private.production_capacity_profiles c on c.active and c.production_type_key=pv.production_type_key and c.material_profile_id=m.material_profile_id
  where pv.product_version_id=$1 and pv.merge_enabled`,[productVersionId,materialLabel])).rows[0];
 return r?{product_id:r.product_id,material_profile_id:r.material_profile_id,capacity_profile_id:r.capacity_profile_id,daily:Number(r.daily),finishing:Number(r.finishing)}:null;
}

async function progress(client:PoolClient,batchId:string){
 const p=(await client.query("select reserved,ready,signed,earliest_needed_by::text from app_private.batch_progress($1)",[batchId])).rows[0];
 const n=(await client.query(`select count(*) filter (where r.state in ('Ready','Signed'))::int ready_orders,count(*) filter (where r.state in ('Ready','Signed') and o.status in ('Confirmed','InProduction','Shipped','DeliveredAwaitingBalance','Completed'))::int signed_orders
  from app_private.batch_registrations r join app_private.orders o on o.order_id=r.order_id where r.batch_id=$1`,[batchId])).rows[0];
 return {reserved:Number(p.reserved),ready:Number(p.ready),signed:Number(p.signed),ready_orders:Number(n.ready_orders),signed_orders:Number(n.signed_orders),earliest_needed_by:p.earliest_needed_by as string|null};
}

/** US-3/US-4: close or mark shortfall every open batch that is due; safe to call on any read. */
export async function settleBatches(client:PoolClient,onlyBatch?:string){
 const t=today(),r=await loadRules(client);
 const open=(await client.query(`select batch_id,target,closes_on::text,status from app_private.batches where status='Open'${onlyBatch?" and batch_id=$1":""}`,onlyBatch?[onlyBatch]:[])).rows;
 for(const b of open){
  const p=await progress(client,b.batch_id),decision=settleDecision({status:b.status as BatchStatus,target:Number(b.target),closes_on:b.closes_on,ready:p.ready,ready_orders:p.ready_orders},t,r);
  if(decision)await client.query("select app_private.batch_apply($1,$2,$3,$4,$5)",[b.batch_id,decision,t,signingDeadline(t,r),plusDays(t,7)]);
 }
}

export type BatchOption={target:number;batch_id:string|null;ready:number;reserved:number;closes_on:string;estimated_delivery:string};
/** US-1: every open batch with the same key, then a new batch per target. Without a needed-by date nothing is filtered by delivery. */
export async function batchOptions(client:PoolClient,key:Key,profile:Profile,quantity:number,neededBy:string|null):Promise<BatchOption[]>{
 await settleBatches(client);
 const rules=await loadRules(client),targets=eligibleTargets(quantity,profile.daily,rules),out:BatchOption[]=[],t=today();
 for(const target of targets){
  const open=(await client.query("select batch_id,closes_on::text from app_private.batches where status='Open' and product_id=$1 and material_profile_id=$2 and fabric_color=$3 and target=$4 order by closes_on",[key.product_id,key.material_profile_id,key.fabric_color,target])).rows;
  for(const b of open){
   const p=await progress(client,b.batch_id),garments=Math.max(target,p.ready+p.reserved+quantity),eta=batchDelivery(b.closes_on,garments,profile.daily,profile.finishing,rules);
   if(p.ready+p.reserved+quantity>batchMaximum(profile.daily,rules)||(neededBy&&eta>neededBy))continue;
   out.push({target,batch_id:b.batch_id,ready:p.ready,reserved:p.reserved,closes_on:b.closes_on,estimated_delivery:eta});
  }
  const closes=neededBy?closingDate(t,neededBy,target,profile.daily,profile.finishing,rules):plusDays(t,rules.openDays);
  if(closes)out.push({target,batch_id:null,ready:0,reserved:0,closes_on:closes,estimated_delivery:batchDelivery(closes,target,profile.daily,profile.finishing,rules)});
 }
 return out;
}

/** US-2: free registration; an order with a pending sample is Reserved, otherwise Ready (BR-007/BR-008/BR-013). */
export async function registerBatch(client:PoolClient,p:{order_id:string;customer_id:string;quantity:number;needed_by:string;batch_id:string|null;target:number;key:Key;profile:Profile;batch_subtotal_vnd:number;alone_subtotal_vnd:number;sample_choice:string}){
 if(Number((await client.query("select app_private.batch_expired_count($1) n",[p.customer_id])).rows[0].n)>=2)throw new DesignError(409,"BATCH_JOIN_BLOCKED","You did not sign twice in the last 30 days, so batches are unavailable for now. Order alone instead.");
 const options=await batchOptions(client,p.key,p.profile,p.quantity,p.needed_by),pick=options.find(o=>o.target===p.target&&o.batch_id===(p.batch_id??null));
 if(!pick)throw new DesignError(409,"BATCH_UNAVAILABLE","This batch is no longer available for your quantity or date. Choose your production option again.");
 let batchId:string|null=pick.batch_id;
 if(!batchId)batchId=(await client.query("insert into app_private.batches(product_id,material_profile_id,fabric_color,capacity_profile_id,target,closes_on) values($1,$2,$3,$4,$5,$6) returning batch_id",[p.key.product_id,p.key.material_profile_id,p.key.fabric_color,p.profile.capacity_profile_id,p.target,pick.closes_on])).rows[0].batch_id;
 else await client.query("select 1 from app_private.batches where batch_id=$1 for update",[batchId]);
 await client.query("insert into app_private.batch_registrations(order_id,batch_id,customer_id,quantity,needed_by,state,batch_subtotal_vnd,alone_subtotal_vnd,ready_at) values($1,$2,$3,$4,$5,$6,$7,$8,case when $6='Ready' then now() end)",
  [p.order_id,batchId,p.customer_id,p.quantity,p.needed_by,p.sample_choice==="Skipped"?"Ready":"Reserved",p.batch_subtotal_vnd,p.alone_subtotal_vnd]);
 await settleBatches(client,batchId!);
 return batchId;
}

/** US-2.2: an approved sample makes the registration Ready; the batch may then close early. */
export async function markBatchReady(client:PoolClient,orderId:string){
 const r=(await client.query("update app_private.batch_registrations set state='Ready',ready_at=now(),updated_at=now() where order_id=$1 and state='Reserved' returning batch_id",[orderId])).rows[0];
 if(r)await settleBatches(client,r.batch_id);
}

export async function leaveBatch(client:PoolClient,orderId:string,state:"Left"|"Expired"="Left"){
 await client.query("update app_private.batch_registrations set state=$2,updated_at=now() where order_id=$1 and state = any($3)",[orderId,state,ACTIVE]);
}

async function activeRegistration(client:PoolClient,orderId:string){
 return (await client.query("select r.state,r.batch_id,b.status,b.signing_deadline::text from app_private.batch_registrations r join app_private.batches b on b.batch_id=r.batch_id where r.order_id=$1 and r.state = any($2)",[orderId,ACTIVE])).rows[0] as {state:string;batch_id:string;status:BatchStatus;signing_deadline:string|null}|undefined;
}
/** The date promised once a batch has closed; null while the order is not in a closed batch. A signed contract keeps its date. */
export async function officialDelivery(client:PoolClient,orderId:string):Promise<string|null>{
 const signed=(await client.query("select content from app_private.order_contracts where order_id=$1 and status='Signed' order by version desc limit 1",[orderId])).rows[0];
 if(signed)try{const date=JSON.parse(signed.content).productionTerms?.officialDate;if(date)return date;}catch{/* older contracts are plain text */}
 const b=(await client.query(`select b.batch_id,b.closed_on::text,c.daily_output_capacity daily,coalesce(c.finishing_workdays,0) finishing
  from app_private.batch_registrations r join app_private.batches b on b.batch_id=r.batch_id join app_private.production_capacity_profiles c on c.capacity_profile_id=b.capacity_profile_id
  where r.order_id=$1 and r.state in ('Ready','Signed') and b.status in ('Signing','Confirmed','Completed') and b.closed_on is not null`,[orderId])).rows[0];
 if(!b)return null;
 // Paid orders that staff added to the run take sewing time too (C-29).
 const p=await progress(client,b.batch_id),extra=Number((await client.query("select app_private.batch_extra_quantity($1) as n",[b.batch_id])).rows[0].n);
 return batchDelivery(b.closed_on,p.ready+extra,Number(b.daily),Number(b.finishing),await loadRules(client));
}

/** BR-007: no contract before the batch closes, and only for a Ready registration. */
export async function assertBatchContract(client:PoolClient,orderId:string){
 const r=await activeRegistration(client,orderId);
 if(r&&(!["Signing","Confirmed"].includes(r.status)||r.state==="Reserved"))throw new DesignError(409,"BATCH_NOT_CLOSED","This order is in a batch that has not closed yet. Generate the contract after the batch closes.");
}
/** BR-009: batch orders start production only after Sales Admin confirms the run. */
export async function assertBatchProduction(client:PoolClient,orderId:string){
 const r=await activeRegistration(client,orderId)??(await client.query("select b.status from app_private.batch_ship_together s join app_private.batches b on b.batch_id=s.batch_id where s.order_id=$1 and s.removed_at is null and b.status<>'Completed'",[orderId])).rows[0];
 if(r&&r.status!=="Confirmed")throw new DesignError(409,"BATCH_NOT_CONFIRMED","This order is in a batch that is not confirmed yet. Confirm the batch from Batches first.");
}

/** S35: the Customer's batch view for one order. */
export async function orderBatch(client:PoolClient,orderId:string){
 const r=(await client.query(`select r.state,r.quantity,r.needed_by::text,r.batch_subtotal_vnd,r.alone_subtotal_vnd,b.batch_id,b.target,b.status,b.closes_on::text,b.signing_deadline::text,b.extended
  from app_private.batch_registrations r join app_private.batches b on b.batch_id=r.batch_id where r.order_id=$1`,[orderId])).rows[0];
 if(!r)return null;
 await settleBatches(client,r.batch_id);
 const b=(await client.query("select status,closes_on::text,signing_deadline::text from app_private.batches where batch_id=$1",[r.batch_id])).rows[0],p=await progress(client,r.batch_id),rules=await loadRules(client);
 return {...r,official_delivery:await officialDelivery(client,orderId),status:b.status,closes_on:b.closes_on,signing_deadline:b.signing_deadline,floor:batchFloor(Number(r.target),rules),ready:p.ready,reserved:p.reserved,signed:p.signed,
  can_order_alone:ACTIVE.includes(r.state)&&["Shortfall","Cancelled"].includes(b.status)};
}

/** US-4: leave a short or cancelled batch before signing and order alone at the own-quantity tier price. */
export async function orderAlone(client:PoolClient,actor:string,orderId:string){
 const info=await orderBatch(client,orderId);
 if(!info?.can_order_alone)throw new DesignError(409,"ORDER_ALONE_UNAVAILABLE","You can switch to ordering alone only when your batch is short or cancelled.");
 const o=(await client.query("select status from app_private.orders where order_id=$1 for update",[orderId])).rows[0];
 const contract=(await client.query("select 1 from app_private.order_contracts where order_id=$1 and status in ('Ready','Signed')",[orderId])).rows[0];
 if(!o||contract||!["AwaitingDigitalApproval","DigitalDesignApproved","SampleInPreparation","SampleShipped","PendingContract"].includes(o.status))throw new DesignError(409,"ORDER_ALONE_UNAVAILABLE","This order already has a contract. Contact Sales to change it.");
 const diff=Number(info.alone_subtotal_vnd)-Number(info.batch_subtotal_vnd);
 await client.query("update app_private.orders set merchandise_subtotal_vnd=merchandise_subtotal_vnd+$2,total_vnd=total_vnd+$2,version=version+1,updated_at=now() where order_id=$1",[orderId,diff]);
 await leaveBatch(client,orderId);
 await recordOrderEvent(client,actor,orderId,"BatchLeftOrderAlone",{batch_id:info.batch_id,price_difference_vnd:diff});
 return {order_id:orderId,price_difference_vnd:diff};
}

/** S46 Batch console. */
export async function listBatches(client:PoolClient){
 await settleBatches(client);
 const rules=await loadRules(client);
 const rows=(await client.query(`select b.batch_id,pv.unit_cost_vnd,b.target,b.status,b.closes_on::text,b.closed_on::text,b.signing_deadline::text,b.extended,b.fabric_color,b.product_id,b.material_profile_id,p.sku,pv.name,m.material_label_snapshot material,c.daily_output_capacity daily,coalesce(c.finishing_workdays,0) finishing
  from app_private.batches b join app_private.products p on p.product_id=b.product_id join app_private.product_versions pv on pv.product_id=p.product_id and pv.version=p.current_version
  left join app_private.product_materials m on m.product_version_id=pv.product_version_id and m.material_profile_id=b.material_profile_id
  join app_private.production_capacity_profiles c on c.capacity_profile_id=b.capacity_profile_id
  order by case b.status when 'Shortfall' then 0 when 'Signing' then 1 when 'Open' then 2 else 3 end,b.closes_on`)).rows;
 const t=today();
 const members=(await client.query(`select r.batch_id,r.order_id,o.order_number,o.status order_status,r.quantity,r.state,r.needed_by::text,r.batch_subtotal_vnd,r.alone_subtotal_vnd from app_private.batch_registrations r join app_private.orders o on o.order_id=r.order_id where r.state=any($1) order by r.registered_at`,[ACTIVE])).rows;
 const toOrder=(o:{order_id:string;order_number:string;size_quantities:unknown;deposit_at:Date|null})=>({order_id:o.order_id,order_number:o.order_number,quantity:Object.values(o.size_quantities as Record<string,number>).reduce((n,q)=>n+Number(q||0),0),due:o.deposit_at?standardDueDate(o.deposit_at):t});
 // Orders staff added to a run without the Customer joining the batch (silent merge).
 const added:any[]=(await client.query(`select s.batch_id,o.order_id,o.order_number,o.status order_status,o.size_quantities,
   (select max(a.settled_at) from app_private.payment_attempts a where a.order_id=o.order_id and a.purpose='DEPOSIT' and a.status='Succeeded') deposit_at
  from app_private.batch_ship_together s join app_private.orders o on o.order_id=s.order_id where s.removed_at is null and o.status<>'Cancelled' order by s.added_at`)).rows;
 // Paid orders still waiting to be sewn alone: in no batch, run or individual plan.
 const lone=(await client.query(`select o.order_id,o.order_number,o.size_quantities,pv.product_id,m.material_profile_id,v.configuration_json->>'color' color,
   (select max(a.settled_at) from app_private.payment_attempts a where a.order_id=o.order_id and a.purpose='DEPOSIT' and a.status='Succeeded') deposit_at
  from app_private.orders o join app_private.design_versions v on v.design_version_id=o.design_version_id
  join app_private.product_versions pv on pv.product_version_id=o.product_version_id
  join app_private.product_materials m on m.product_version_id=pv.product_version_id and m.material_label_snapshot=v.configuration_json->>'material'
  where o.status='Confirmed' and not exists(select 1 from app_private.batch_registrations r where r.order_id=o.order_id and r.state=any($1))
   and not exists(select 1 from app_private.batch_memberships x where x.order_id=o.order_id and x.active)
   and not exists(select 1 from app_private.batch_ship_together s where s.order_id=o.order_id and s.removed_at is null)
   and not exists(select 1 from app_private.individual_production_plans i where i.order_id=o.order_id and i.status in ('Approved','Started'))
  order by o.created_at`,[ACTIVE])).rows.filter(o=>o.deposit_at).map(o=>({...toOrder(o),key:`${o.product_id}|${o.material_profile_id}|${o.color}`}));
 const list=[];
 for(const b of rows){const p=await progress(client,b.batch_id),floor=batchFloor(Number(b.target),rules);
  const key=`${b.product_id}|${b.material_profile_id}|${b.fabric_color}`,mine=added.filter(o=>o.batch_id===b.batch_id).map(o=>({...toOrder(o),key,order_status:o.order_status as string}));
  // Added orders take room and sewing time, but never count towards the Customers' target or floor.
  const garments=p.ready+p.reserved+mine.reduce((n,o)=>n+o.quantity,0);
  const run={key,status:b.status,committed:p.ready+p.reserved,closes_on:b.closes_on,closed_on:b.closed_on,daily:Number(b.daily),finishing:Number(b.finishing),maximum:batchMaximum(Number(b.daily),rules),earliest_needed_by:p.earliest_needed_by};
  list.push({...b,target:Number(b.target),floor,maximum:batchMaximum(Number(b.daily),rules),...p,members:members.filter(m=>m.batch_id===b.batch_id).map(m=>({order_id:m.order_id,order_number:m.order_number,order_status:m.order_status as string,quantity:Number(m.quantity),state:m.state,needed_by:m.needed_by,batch_subtotal_vnd:Number(m.batch_subtotal_vnd),alone_subtotal_vnd:Number(m.alone_subtotal_vnd)})),
   can_confirm:canConfirm({status:b.status,target:Number(b.target),signing_deadline:b.signing_deadline,signed:p.signed,signed_orders:p.signed_orders},t,rules),
   can_extend:!b.extended&&["Open","Shortfall"].includes(b.status)&&!!p.earliest_needed_by&&!!extendedClosing(b.closes_on<t?t:b.closes_on,Math.max(Number(b.target),p.ready+p.reserved),Number(b.daily),Number(b.finishing),p.earliest_needed_by,rules),
   can_cancel:["Open","Shortfall","Signing"].includes(b.status),
   sew_together:sewTogether({...run,garments},lone,t,rules),
   added:mine.map(o=>{const x=sewTogether({...run,garments:garments-o.quantity,maximum:Infinity},[o],t,rules)[0];return {order_id:o.order_id,order_number:o.order_number,order_status:o.order_status,quantity:o.quantity,due:o.due,run_delivery:x?.run_delivery??null,fits:x?.fits??true,delays_batch:x?.delays_batch??false};})});}
 return list;
}

/** S46 actions: confirm the run (unsigned Ready orders expire and are cancelled), extend once, or cancel. */
export async function batchAction(client:PoolClient,actor:string,batchId:string,action:unknown,cancel:(orderId:string)=>Promise<void>,orderId?:unknown){
 // Serialize changes to one run so two additions cannot both pass the capacity check.
 await client.query("select 1 from app_private.batches where batch_id=$1 for update",[batchId]);
 const list=await listBatches(client),b=list.find(x=>x.batch_id===batchId),rules=await loadRules(client);
 if(!b)throw new DesignError(404,"NOT_FOUND","Batch not found.");
 if(action==="add-order"){
  const fit=b.sew_together.find((o:{order_id:string;fits:boolean})=>o.order_id===orderId&&o.fits);
  if(!fit)throw new DesignError(409,"ORDER_DOES_NOT_FIT","This order no longer fits this run. Refresh and check again.");
  const added=await client.query("insert into app_private.batch_ship_together(batch_id,order_id,added_by_user_id) values($1,$2,$3) on conflict do nothing",[batchId,fit.order_id,actor]);
  if(!added.rowCount)throw new DesignError(409,"ORDER_ALREADY_ADDED","This order is already in a run.");
  return {batch_id:batchId,order_id:fit.order_id};
 }
 if(action==="remove-order"){
  const entry=b.added.find((o:{order_id:string})=>o.order_id===orderId);
  if(!entry||entry.order_status!=="Confirmed")throw new DesignError(409,"ORDER_NOT_REMOVABLE","Remove an order only before its production starts.");
  await client.query("update app_private.batch_ship_together set removed_at=now() where batch_id=$1 and order_id=$2 and removed_at is null",[batchId,entry.order_id]);
  return {batch_id:batchId,order_id:entry.order_id};
 }
 if(action==="confirm"){
  if(!b.can_confirm)throw new DesignError(409,"BATCH_NOT_CONFIRMABLE","Confirm only after the signing window, with signed garments at or above the floor.");
  const unsigned=(await client.query(`select r.order_id from app_private.batch_registrations r join app_private.orders o on o.order_id=r.order_id where r.batch_id=$1 and r.state in ('Ready','Signed')
   and o.status not in ('Confirmed','InProduction','Shipped','DeliveredAwaitingBalance','Completed')`,[batchId])).rows;
  for(const u of unsigned){await leaveBatch(client,u.order_id,"Expired");await cancel(u.order_id);}
  await client.query("update app_private.batch_registrations set state='Signed',updated_at=now() where batch_id=$1 and state='Ready'",[batchId]);
  await client.query("update app_private.batches set status='Confirmed',confirmed_by_user_id=$2,confirmed_at=now(),version=version+1 where batch_id=$1",[batchId,actor]);
  return {batch_id:batchId,status:"Confirmed",expired_orders:unsigned.length};
 }
 if(action==="extend"){
  if(!b.can_extend)throw new DesignError(409,"BATCH_NOT_EXTENDABLE","A batch can be extended once, only while every member still receives by their date.");
  const t=today(),closes=extendedClosing(b.closes_on<t?t:b.closes_on,Math.max(b.target,b.ready+b.reserved),Number(b.daily),Number(b.finishing),b.earliest_needed_by!,rules)!;
  await client.query("update app_private.batches set status='Open',closes_on=$2,extended=true,version=version+1 where batch_id=$1",[batchId,closes]);
  return {batch_id:batchId,status:"Open",closes_on:closes};
 }
 if(action==="cancel"){
  if(!b.can_cancel)throw new DesignError(409,"BATCH_NOT_CANCELLABLE","This batch can no longer be cancelled.");
  await client.query("update app_private.batches set status='Cancelled',version=version+1 where batch_id=$1",[batchId]);
  await client.query("update app_private.batch_ship_together set removed_at=now() where batch_id=$1 and removed_at is null",[batchId]);
  return {batch_id:batchId,status:"Cancelled"};
 }
 throw new DesignError(422,"INVALID_ACTION","Choose confirm, extend or cancel.");
}
