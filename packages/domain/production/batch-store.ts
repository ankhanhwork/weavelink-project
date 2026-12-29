import "server-only";
import type {PoolClient} from "pg";
import {DesignError} from "../design/model.ts";
import {recordOrderEvent} from "../orders/events.ts";
import {localDate,standardDueDate} from "./planning.ts";
import {batchDelivery,batchEstimate,batchFloor,batchMaximum,canConfirm,closingDate,eligibleTargets,extendedClosing,joinDelivery,settleDecision,signBy,signingDeadline,today,sewTogether,type BatchRules,type BatchStatus} from "./batch.ts";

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
 const p=(await client.query("select reserved,ready,signed,ready_orders,signed_orders,extra,earliest_needed_by::text,ready_needed_by::text,extra_deposit_at from app_private.batch_counts($1)",[batchId])).rows[0];
 const n={reserved:Number(p.reserved),ready:Number(p.ready),signed:Number(p.signed),ready_orders:Number(p.ready_orders),signed_orders:Number(p.signed_orders)};
 // Orders staff added take room and sewing time, and keep their own due date.
 const extraDue=p.extra_deposit_at?standardDueDate(p.extra_deposit_at):null,dates=[p.earliest_needed_by as string|null,extraDue].filter((d):d is string=>!!d).sort();
 return {...n,earliest_needed_by:(p.earliest_needed_by??null) as string|null,ready_needed_by:(p.ready_needed_by??null) as string|null,extra:Number(p.extra??0),garments:n.reserved+n.ready+Number(p.extra??0),earliest:dates[0]??null};
}

type Live={batch_id:string;target:number;closes_on:string;status:BatchStatus;product_id:string;material_profile_id:string;fabric_color:string;capacity_profile_id:string;daily:number;finishing:number};
const LIVE=`select b.batch_id,b.target,b.closes_on::text,b.status,b.product_id,b.material_profile_id,b.fabric_color,b.capacity_profile_id,c.daily_output_capacity daily,coalesce(c.finishing_workdays,0) finishing
  from app_private.batches b join app_private.production_capacity_profiles c on c.capacity_profile_id=b.capacity_profile_id`;
const live=(b:any):Live=>({...b,target:Number(b.target),daily:Number(b.daily),finishing:Number(b.finishing)});

/** BR-014: the next batch that fits a waiting order, a new one, or null when none can deliver by its date. */
async function nextBatch(client:PoolClient,b:Live,w:{quantity:number;needed_by:string},rules:BatchRules):Promise<string|null>{
 const t=today();
 const open=(await client.query(`${LIVE} where b.status='Open' and b.product_id=$1 and b.material_profile_id=$2 and b.fabric_color=$3 and b.target=$4 and b.capacity_profile_id=$5 and b.batch_id<>$6 and b.closes_on>=$7 order by b.closes_on for update of b`,[b.product_id,b.material_profile_id,b.fabric_color,b.target,b.capacity_profile_id,b.batch_id,t])).rows;
 for(const o of open){const p=await progress(client,o.batch_id);if(joinDelivery({target:b.target,closes_on:o.closes_on,garments:p.garments,earliest:p.earliest},Number(w.quantity),w.needed_by,b.daily,b.finishing,rules))return o.batch_id;}
 const closes=closingDate(t,w.needed_by,b.target,b.daily,b.finishing,rules);
 return closes?createBatch(client,b,b.capacity_profile_id,b.target,closes):null;
}
async function createBatch(client:PoolClient,key:Key,capacityProfileId:string,target:number,closesOn:string):Promise<string>{
 return (await client.query("insert into app_private.batches(product_id,material_profile_id,fabric_color,capacity_profile_id,target,closes_on) values($1,$2,$3,$4,$5,$6) returning batch_id",[key.product_id,key.material_profile_id,key.fabric_color,capacityProfileId,target,closesOn])).rows[0].batch_id;
}

/** US-3/US-4: close or mark shortfall every batch that is due, finish shipped runs and drop empty batches; safe to call on any read. */
export async function settleBatches(client:PoolClient,onlyBatch?:string){
 const t=today(),rules=await loadRules(client);
 await client.query("select app_private.batch_tidy($1,$2)",[t,onlyBatch??null]);
 const decide=async(b:Live)=>{const p=await progress(client,b.batch_id);
  return settleDecision({status:b.status,target:b.target,closes_on:b.closes_on,ready:p.ready,ready_orders:p.ready_orders,in_time:!!p.ready_needed_by&&batchDelivery(t,p.ready+p.extra,b.daily,b.finishing,rules)<=p.ready_needed_by},t,rules);};
 const due=(await client.query(`${LIVE} where b.status in ('Open','Shortfall')${onlyBatch?" and b.batch_id=$1":""} order by b.batch_id`,onlyBatch?[onlyBatch]:[])).rows;
 for(const row of due){
  if(!await decide(live(row)))continue;
  // Decide again under the lock: somebody may have joined, left or settled it meanwhile.
  const locked=(await client.query(`${LIVE} where b.batch_id=$1 for update of b`,[row.batch_id])).rows[0],b=locked&&live(locked),decision=b&&await decide(b);
  if(decision==="shortfall")await client.query("update app_private.batches set status='Shortfall',version=version+1 where batch_id=$1",[b.batch_id]);
  if(decision!=="close")continue;
  const waiting=(await client.query("select order_id,quantity,needed_by::text from app_private.batch_waiting($1)",[b.batch_id])).rows;
  await client.query("select app_private.batch_close($1,$2,$3)",[b.batch_id,t,signingDeadline(t,rules)]);
  for(const w of waiting)await client.query("select app_private.batch_move($1,$2,$3)",[w.order_id,b.batch_id,await nextBatch(client,b,w,rules)]);
 }
}

export type BatchOption={target:number;batch_id:string|null;ready:number;reserved:number;closes_on:string;estimated_delivery:string};
/** US-1: every open batch with the same key, then a new batch per target. Without a needed-by date nothing is filtered by it. */
export async function batchOptions(client:PoolClient,key:Key,profile:Profile,quantity:number,neededBy:string|null):Promise<BatchOption[]>{
 await settleBatches(client);
 return currentOptions(client,key,profile,quantity,neededBy);
}
async function currentOptions(client:PoolClient,key:Key,profile:Profile,quantity:number,neededBy:string|null):Promise<BatchOption[]>{
 const rules=await loadRules(client),targets=eligibleTargets(quantity,profile.daily,rules),out:BatchOption[]=[],t=today();
 for(const target of targets){
  const open=(await client.query("select batch_id,closes_on::text from app_private.batches where status='Open' and product_id=$1 and material_profile_id=$2 and fabric_color=$3 and target=$4 order by closes_on",[key.product_id,key.material_profile_id,key.fabric_color,target])).rows;
  for(const b of open){
   const p=await progress(client,b.batch_id),eta=joinDelivery({target,closes_on:b.closes_on,garments:p.garments,earliest:p.earliest},quantity,neededBy,profile.daily,profile.finishing,rules);
   if(eta)out.push({target,batch_id:b.batch_id,ready:p.ready,reserved:p.reserved,closes_on:b.closes_on,estimated_delivery:eta});
  }
  const closes=neededBy?closingDate(t,neededBy,target,profile.daily,profile.finishing,rules):plusDays(t,rules.openDays);
  if(closes)out.push({target,batch_id:null,ready:0,reserved:0,closes_on:closes,estimated_delivery:batchEstimate(closes,target,profile.daily,profile.finishing,rules)});
 }
 return out;
}

/** US-2: free registration; an order with a pending sample is Reserved, otherwise Ready (BR-007/BR-008/BR-013).
 *  `reached_prices` are the subtotals the order gets if the batch closes at a larger batch size (BR-010). */
export async function registerBatch(client:PoolClient,p:{order_id:string;customer_id:string;quantity:number;needed_by:string;batch_id:string|null;target:number;key:Key;profile:Profile;batch_subtotal_vnd:number;alone_subtotal_vnd:number;reached_prices?:{target:number;subtotal_vnd:number}[];sample_choice:string}){
 if(Number((await client.query("select app_private.batch_expired_count($1) n",[p.customer_id])).rows[0].n)>=2)throw new DesignError(409,"BATCH_JOIN_BLOCKED","You did not sign twice in the last 30 days, so batches are unavailable for now. Order alone instead.");
 await settleBatches(client);
 // Lock before checking the room, so two orders cannot both take the last places.
 if(p.batch_id)await client.query("select 1 from app_private.batches where batch_id=$1 for update",[p.batch_id]);
 const options=await currentOptions(client,p.key,p.profile,p.quantity,p.needed_by),pick=options.find(o=>o.target===p.target&&o.batch_id===(p.batch_id??null));
 if(!pick)throw new DesignError(409,"BATCH_UNAVAILABLE","This batch is no longer available for your quantity or date. Choose your production option again.");
 const batchId=pick.batch_id??await createBatch(client,p.key,p.profile.capacity_profile_id,p.target,pick.closes_on);
 await client.query("insert into app_private.batch_registrations(order_id,batch_id,customer_id,quantity,needed_by,state,batch_subtotal_vnd,alone_subtotal_vnd,reached_prices,ready_at) values($1,$2,$3,$4,$5,$6,$7,$8,$9,case when $6='Ready' then now() end)",
  [p.order_id,batchId,p.customer_id,p.quantity,p.needed_by,p.sample_choice==="Skipped"?"Ready":"Reserved",p.batch_subtotal_vnd,p.alone_subtotal_vnd,JSON.stringify(p.reached_prices??[])]);
 await settleBatches(client,batchId);
 return batchId;
}

/** US-2.2: an approved sample makes the registration Ready; the batch may then close early. */
export async function markBatchReady(client:PoolClient,orderId:string){
 const waiting=async()=>(await client.query("select batch_id,quantity,needed_by::text from app_private.batch_registrations where order_id=$1 and state='Reserved'",[orderId])).rows[0];
 const lock=async(id:string)=>live((await client.query(`${LIVE} where b.batch_id=$1 for update of b`,[id])).rows[0]);
 let w=await waiting();if(!w)return;
 // The batch may be closing right now and moving this order on: take its lock, then look again.
 let b=await lock(w.batch_id);const now=await waiting();
 if(now.batch_id!==w.batch_id)b=await lock(now.batch_id);
 w=now;let batchId=w.batch_id as string;
 // Its batch closed without it and no batch fitted then: try once more, otherwise the Customer orders alone.
 if(["Signing","Confirmed","Completed"].includes(b.status)){const next=await nextBatch(client,b,w,await loadRules(client));if(!next)return;await client.query("select app_private.batch_move($1,$2,$3)",[orderId,batchId,next]);batchId=next;}
 await client.query("update app_private.batch_registrations set state='Ready',ready_at=now(),updated_at=now() where order_id=$1 and state='Reserved'",[orderId]);
 await settleBatches(client,batchId);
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
 const p=await progress(client,b.batch_id);
 return batchDelivery(b.closed_on,p.ready+p.extra,Number(b.daily),Number(b.finishing),await loadRules(client));
}

/** BR-007: no contract before the batch closes, and only for a Ready registration. */
export async function assertBatchContract(client:PoolClient,orderId:string){
 const r=await activeRegistration(client,orderId);
 if(r&&(!["Signing","Confirmed"].includes(r.status)||r.state==="Reserved"))throw new DesignError(409,"BATCH_NOT_CLOSED","This order is in a batch that has not closed yet. Generate the contract after the batch closes.");
}
/** Nobody signs or pays for a batch that is no longer closing. */
export async function assertBatchSigning(client:PoolClient,orderId:string){
 const r=await activeRegistration(client,orderId);
 if(r&&!["Signing","Confirmed"].includes(r.status))throw new DesignError(409,"BATCH_NOT_SIGNING","Your batch is not open for signing. Reload the order to see your options.");
}
/** BR-009: batch orders start production only after Sales Admin confirms the run. */
export async function assertBatchProduction(client:PoolClient,orderId:string){
 const r=await activeRegistration(client,orderId)??(await client.query("select b.status from app_private.batch_ship_together s join app_private.batches b on b.batch_id=s.batch_id where s.order_id=$1 and s.removed_at is null and b.status<>'Completed'",[orderId])).rows[0];
 if(r&&r.status!=="Confirmed")throw new DesignError(409,"BATCH_NOT_CONFIRMED","This order is in a batch that is not confirmed yet. Confirm the batch from Batches first.");
}

/** S35: the Customer's batch view for one order. */
export async function orderBatch(client:PoolClient,orderId:string){
 const r=(await client.query(`select r.state,r.quantity,r.needed_by::text,r.batch_subtotal_vnd,r.alone_subtotal_vnd,r.price_target,b.batch_id,b.target,b.status,b.closes_on::text,b.signing_deadline::text,b.extended
  from app_private.batch_registrations r join app_private.batches b on b.batch_id=r.batch_id where r.order_id=$1`,[orderId])).rows[0];
 if(!r)return null;
 await settleBatches(client,r.batch_id);
 // Closing may have moved this order to another batch or lowered its price: read it again.
 const now=(await client.query("select batch_id,batch_subtotal_vnd,price_target from app_private.batch_registrations where order_id=$1",[orderId])).rows[0]??r;
 const b=(await client.query("select target,status,closes_on::text,signing_deadline::text,extended from app_private.batches where batch_id=$1",[now.batch_id])).rows[0],p=await progress(client,now.batch_id),rules=await loadRules(client);
 const contract=(await client.query("select max(generated_at) at from app_private.order_contracts where order_id=$1 and status in ('Ready','Signed')",[orderId])).rows[0]?.at;
 const unplaced=r.state==="Reserved"&&["Signing","Confirmed","Completed"].includes(b.status);
 return {...r,...now,...b,unplaced,contract_ready:!!contract,official_delivery:await officialDelivery(client,orderId),signing_deadline:b.signing_deadline&&signBy(b.signing_deadline,contract?localDate(contract):null,rules),floor:batchFloor(Number(r.target),rules),ready:p.ready,reserved:p.reserved,signed:p.signed,
  can_order_alone:ACTIVE.includes(r.state)&&(unplaced||["Shortfall","Cancelled"].includes(b.status))};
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
 const members=(await client.query(`select r.batch_id,r.order_id,o.order_number,o.status order_status,r.quantity,r.state,r.needed_by::text,r.batch_subtotal_vnd,r.alone_subtotal_vnd,o.digital_approved_at,
   (select max(c.generated_at) from app_private.order_contracts c where c.order_id=r.order_id and c.status in ('Ready','Signed')) contract_at from app_private.batch_registrations r join app_private.orders o on o.order_id=r.order_id where r.state=any($1) order by r.registered_at`,[ACTIVE])).rows;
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
  const garments=p.ready+p.reserved+mine.reduce((n,o)=>n+o.quantity,0),joined=members.filter(m=>m.batch_id===b.batch_id);
  // BR-009: a member who has not paid keeps a full signing window from their contract. Dony owes one only to a member who has not signed.
  const unpaid=joined.filter(m=>m.state!=="Reserved"&&["PendingContract","AwaitingDeposit"].includes(m.order_status)),deadline=b.signing_deadline as string|null;
  const missing_contracts:string[]=b.status!=="Signing"||!deadline?[]:unpaid.filter(m=>m.order_status==="PendingContract"&&!m.contract_at&&(!m.digital_approved_at||localDate(m.digital_approved_at)<=deadline)).map(m=>m.order_number);
  const signing_deadline=deadline&&b.status==="Signing"?unpaid.reduce((d:string,m)=>signBy(d,m.contract_at?localDate(m.contract_at):null,rules),deadline):deadline;
  const run={key,status:b.status,committed:p.ready+p.reserved,closes_on:b.closes_on,closed_on:b.closed_on,daily:Number(b.daily),finishing:Number(b.finishing),maximum:batchMaximum(Number(b.daily),rules),earliest_needed_by:p.earliest_needed_by};
  list.push({...b,signing_deadline,missing_contracts,target:Number(b.target),floor,maximum:batchMaximum(Number(b.daily),rules),...p,members:joined.map(m=>({order_id:m.order_id,order_number:m.order_number,order_status:m.order_status as string,quantity:Number(m.quantity),state:m.state,needed_by:m.needed_by,batch_subtotal_vnd:Number(m.batch_subtotal_vnd),alone_subtotal_vnd:Number(m.alone_subtotal_vnd)})),
   can_confirm:!missing_contracts.length&&canConfirm({status:b.status,target:Number(b.target),signing_deadline,signed:p.signed,signed_orders:p.signed_orders},t,rules),
   can_extend:!b.extended&&["Open","Shortfall"].includes(b.status)&&!!p.earliest_needed_by&&!!extendedClosing(b.closes_on<t?t:b.closes_on,Math.max(Number(b.target),p.garments),Number(b.daily),Number(b.finishing),p.earliest!,rules),
   can_cancel:["Open","Shortfall","Signing"].includes(b.status),
   sew_together:sewTogether({...run,garments,earliest_needed_by:p.earliest},lone,t,rules),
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
  if(b.missing_contracts.length)throw new DesignError(409,"CONTRACTS_MISSING",`Make the contract first for ${b.missing_contracts.join(", ")}. The customer then has the full signing time.`);
  if(!b.can_confirm)throw new DesignError(409,"BATCH_NOT_CONFIRMABLE","Confirm only after the signing window, with signed garments at or above the floor.");
  const unsigned=(await client.query(`select r.order_id from app_private.batch_registrations r join app_private.orders o on o.order_id=r.order_id where r.batch_id=$1 and r.state in ('Ready','Signed')
   and o.status not in ('Confirmed','InProduction','Shipped','DeliveredAwaitingBalance','Completed') for update of o`,[batchId])).rows;
  for(const u of unsigned){await leaveBatch(client,u.order_id,"Expired");await cancel(u.order_id);}
  await client.query("update app_private.batch_registrations set state='Signed',updated_at=now() where batch_id=$1 and state='Ready'",[batchId]);
  await client.query("update app_private.batches set status='Confirmed',confirmed_by_user_id=$2,confirmed_at=now(),version=version+1 where batch_id=$1",[batchId,actor]);
  return {batch_id:batchId,status:"Confirmed",expired_orders:unsigned.length};
 }
 if(action==="extend"){
  if(!b.can_extend)throw new DesignError(409,"BATCH_NOT_EXTENDABLE","A batch can be extended once, only while every member still receives by their date.");
  const t=today(),closes=extendedClosing(b.closes_on<t?t:b.closes_on,Math.max(b.target,b.garments),Number(b.daily),Number(b.finishing),b.earliest!,rules)!;
  await client.query("update app_private.batches set status='Open',closes_on=$2,extended=true,version=version+1 where batch_id=$1",[batchId,closes]);
  return {batch_id:batchId,status:"Open",closes_on:closes};
 }
 if(action==="cancel"){
  if(!b.can_cancel)throw new DesignError(409,"BATCH_NOT_CANCELLABLE","This batch can no longer be cancelled.");
  await client.query("update app_private.batches set status='Cancelled',version=version+1 where batch_id=$1",[batchId]);
  await client.query("update app_private.batch_ship_together set removed_at=now() where batch_id=$1 and removed_at is null",[batchId]);
  // US-4.2: an unpaid contract of this batch is withdrawn, so its Customer cannot pay for a run that never happens and can order alone.
  const orders=(await client.query("select o.order_id from app_private.batch_registrations r join app_private.orders o on o.order_id=r.order_id where r.batch_id=$1 and r.state=any($2) order by o.order_id for update of o",[batchId,ACTIVE])).rows;
  for(const o of orders){
   const voided=(await client.query("select app_private.batch_withdraw_contract($1) v",[o.order_id]).catch((e:Error)=>{throw e.message==="CANCELLATION_PENDING"?new DesignError(409,"CANCEL_REQUEST_OPEN","An order in this batch has an open cancellation request. Decide it first, then cancel the batch."):e;})).rows[0]?.v??[];
   // The batch notice already tells the Customer; this only keeps the trace.
   if(voided.length)await recordOrderEvent(client,actor,o.order_id,"BatchContractWithdrawn",{batch_id:batchId,voided_contract_ids:voided,auto:true});
  }
  return {batch_id:batchId,status:"Cancelled"};
 }
 throw new DesignError(422,"INVALID_ACTION","Choose confirm, extend or cancel.");
}
