import "server-only";
import {createHash} from "node:crypto";
import type {PoolClient} from "pg";
import {headers,originFor,readBody} from "@weavelink/auth/server";
import {sameOrigin} from "@weavelink/auth/security";
import {errorResponse} from "./product-admin.ts";
import {ProductError,uuid} from "./product-input.ts";
import {orderAuthorized} from "./order-operations.ts";
import {recordOrderEvent} from "../../../../packages/domain/orders/events.ts";
import {allocateRun,finishedDate,localDate,planRisk,programmeEconomics,recommend,runEconomics,standardDueDate,workingDate} from "../../../../packages/domain/production/planning.ts";

// S46 Merge Console (MFG-10 FR-004…006). Sales Admin only; recommendations reserve nothing and nothing starts automatically.
const qty=(sizes:Record<string,unknown>)=>Object.values(sizes).reduce((n:number,q)=>n+Number(q||0),0);
const localMidnight=(date:string)=>new Date(`${date}T00:00:00+07:00`).toISOString();

async function candidates(client:PoolClient){
 return (await client.query(`select o.order_id,o.order_number,o.version,o.status,o.merge_opt_in,o.merge_discount_vnd,o.size_quantities,o.product_name_snapshot,o.buyer_legal_name,
   pv.production_type_key,m.material_label_snapshot material,c.capacity_profile_id,c.daily_output_capacity,coalesce((to_jsonb(c)->>'finishing_workdays')::int,0) finishing_workdays,
   (select max(p.settled_at) from app_private.payment_attempts p where p.order_id=o.order_id and p.purpose='DEPOSIT' and p.status='Succeeded') deposit_at,
   r.production_due_date::text flexible_due,r.wait_end_exclusive_at,r.last_waiting_date::text,r.readiness_day_1::text,
   bm.batch_id active_batch,ip.individual_plan_id,ip.status plan_status
  from app_private.orders o
  join app_private.design_versions v on v.design_version_id=o.design_version_id
  join app_private.product_versions pv on pv.product_version_id=o.product_version_id
  left join app_private.product_materials m on m.product_version_id=pv.product_version_id and m.material_label_snapshot=v.configuration_json->>'material'
  left join app_private.production_capacity_profiles c on c.active and c.production_type_key=pv.production_type_key and c.material_profile_id=m.material_profile_id
  left join app_private.production_readiness r on r.order_id=o.order_id
  left join app_private.batch_memberships bm on bm.order_id=o.order_id and bm.active
  left join app_private.individual_production_plans ip on ip.order_id=o.order_id and ip.status in ('Approved','Started')
  where o.status in ('Confirmed','InProduction') order by o.created_at`)).rows;
}
// Review item 2 (owner decision 2026-11-30): an approved individual plan books slots on the shared capacity ledger.
// Until migration 20261130092801 adds the schedule columns, approvals and the board behave as before.
let planCapacityReady=false;
async function planCapacity(client:PoolClient){
 if(!planCapacityReady)planCapacityReady=(await client.query("select exists(select 1 from information_schema.columns where table_schema='app_private' and table_name='individual_production_plans' and column_name='scheduled_start_at') ok")).rows[0]?.ok===true;
 return planCapacityReady;
}
async function bookedIndividualPlans(client:PoolClient,profileId:string|null){
 if(!await planCapacity(client))return [] as {individual_plan_id:string;order_id:string;capacity_profile_id:string;start:string;finish:string|null;quantity:number;required_workdays:number;approved_at:string}[];
 return (await client.query("select individual_plan_id,order_id,capacity_profile_id,scheduled_start_at,planned_completion_at,total_quantity,required_workdays,approved_at from app_private.individual_production_plans where status in ('Approved','Started') and scheduled_start_at is not null and ($1::uuid is null or capacity_profile_id=$1) order by approved_at",[profileId])).rows
  .map(r=>({individual_plan_id:r.individual_plan_id,order_id:r.order_id,capacity_profile_id:r.capacity_profile_id,start:localDate(r.scheduled_start_at),finish:r.planned_completion_at?localDate(r.planned_completion_at):null,quantity:Number(r.total_quantity),required_workdays:Number(r.required_workdays),approved_at:new Date(r.approved_at).toISOString()}));
}
const dueOf=(o:Record<string,any>)=>o.merge_opt_in&&o.flexible_due?o.flexible_due as string:standardDueDate(o.deposit_at);
async function runs(client:PoolClient){
 const batches=(await client.query(`select b.*,c.production_type_key,c.daily_output_capacity current_capacity,coalesce((to_jsonb(c)->>'finishing_workdays')::int,0) finishing_workdays,(select pm.material_label_snapshot from app_private.product_materials pm where pm.material_profile_id=c.material_profile_id limit 1) material
  from app_private.production_batches b join app_private.production_capacity_profiles c using(capacity_profile_id) order by b.approved_at`)).rows;
 const members=(await client.query(`select m.batch_id,m.order_id,m.active,m.assigned_at,m.released_at,m.started_at,o.order_number,o.version,o.status,o.merge_opt_in,o.merge_discount_vnd,o.size_quantities,o.buyer_legal_name,
   r.production_due_date::text flexible_due,(select max(p.settled_at) from app_private.payment_attempts p where p.order_id=o.order_id and p.purpose='DEPOSIT' and p.status='Succeeded') deposit_at
  from app_private.batch_memberships m join app_private.orders o using(order_id) left join app_private.production_readiness r on r.order_id=o.order_id order by m.assigned_at`)).rows;
 return batches.map(b=>({...b,start:localDate(b.scheduled_start_at),members:members.filter(m=>m.batch_id===b.batch_id).map(m=>({...m,quantity:qty(m.size_quantities),due_date:dueOf(m)}))}));
}

export async function planningBoard(request:Request){try{return await orderAuthorized(request,async(client,actor,role)=>{
 if(role!=="SalesAdmin")throw new ProductError(403,"FORBIDDEN","Sales Admin access is required.");
 const now=new Date(),today=localDate(now),orders=await candidates(client),all=await runs(client),booked=await bookedIndividualPlans(client,null);
 const open=orders.filter(o=>o.status==="Confirmed"&&!o.active_batch&&!o.individual_plan_id);
 const rec=recommend({today,now:now.toISOString(),runs:all.map(b=>({batch_id:b.batch_id,profile_id:b.capacity_profile_id,kind:b.kind,status:b.status,start:b.start,quantity:Number(b.total_quantity),
   members:b.members.filter((m:any)=>m.active).map((m:any)=>({order_id:m.order_id,due_date:m.due_date,flexible:m.merge_opt_in,incentive_vnd:Number(m.merge_discount_vnd)}))})).concat(
   // Booked individual plans take capacity but never accept additions (not ScheduledOpen).
   booked.map(p=>({batch_id:`individual:${p.individual_plan_id}`,profile_id:p.capacity_profile_id,kind:"BaseRun" as const,status:"Individual",start:p.start,quantity:p.quantity,members:[]}))),
  candidates:open.map(o=>({order_id:o.order_id,quantity:qty(o.size_quantities),flexible:o.merge_opt_in,incentive_vnd:Number(o.merge_discount_vnd),profile_id:o.capacity_profile_id,capacity:o.daily_output_capacity===null?null:Number(o.daily_output_capacity),finishing_workdays:Number(o.finishing_workdays??0),due_date:dueOf(o),wait_end_exclusive_at:o.wait_end_exclusive_at?new Date(o.wait_end_exclusive_at).toISOString():null}))});
 // BR-009: programme net counts only runs and individual plans that actually reached production.
 const started=[...all.filter(b=>["InProduction","Completed"].includes(b.status)).map(b=>{const m=b.members.filter((x:any)=>x.started_at);return {kind:b.kind,members:Math.max(m.length,b.kind==="NewSewingGroup"?2:1),incentives:m.map((x:any)=>Number(x.merge_discount_vnd))};}),
  ...orders.filter(o=>o.plan_status==="Started").map(o=>({kind:"Individual" as const,members:1,incentives:[Number(o.merge_discount_vnd)]}))];
 // shortcut: late-risk uses each plan's own required workdays, not slots shared with other runs; switch to allocateRun if runs overlap often.
 // BR-010: the latest saved warning lead drives the advance-warning date; notices are audit rows sent by the scheduler.
 const setting=(await client.query("select setting_version,warning_lead_workdays,saved_at from app_private.production_notice_settings order by setting_version desc limit 1")).rows[0]??null;
 const notices=(await client.query("select order_id,notice_kind,created_at from app_private.production_wait_notices order by created_at")).rows;
 const warnings=setting?Object.fromEntries((await client.query("select order_id,app_private.warning_date(last_waiting_date,$1)::text d from app_private.production_readiness",[setting.warning_lead_workdays])).rows.map(r=>[r.order_id,r.d])):{};
 return Response.json({today,notice_setting:setting&&{version:setting.setting_version,warning_lead_workdays:setting.warning_lead_workdays,saved_at:setting.saved_at},orders:orders.map(o=>({order_id:o.order_id,order_number:o.order_number,version:o.version,status:o.status,flexible:o.merge_opt_in,incentive_vnd:Number(o.merge_discount_vnd),quantity:qty(o.size_quantities),
   product:o.product_name_snapshot,buyer:o.buyer_legal_name,production_type_key:o.production_type_key,material:o.material,daily_output_capacity:o.daily_output_capacity===null?null:Number(o.daily_output_capacity),
   due_date:o.deposit_at||o.flexible_due?dueOf(o):null,readiness_day_1:o.readiness_day_1,last_waiting_date:o.last_waiting_date,wait_end_exclusive_at:o.wait_end_exclusive_at,active_batch:o.active_batch,individual_plan_id:o.individual_plan_id,plan_status:o.plan_status,warning_date:warnings[o.order_id]??null,booked_start:booked.find(p=>p.order_id===o.order_id)?.start??null,booked_finish:booked.find(p=>p.order_id===o.order_id)?.finish??null,booked_finished:(f=>f?finishedDate(f,Number(o.finishing_workdays??0)):null)(booked.find(p=>p.order_id===o.order_id)?.finish),risk:o.plan_status==="Approved"&&o.daily_output_capacity&&(o.deposit_at||o.flexible_due)?(p=>planRisk({today,start:p?.start??null,started:false,workdays:p?.required_workdays??Math.ceil(qty(o.size_quantities)/Number(o.daily_output_capacity)),dues:[dueOf(o)],finishing:Number(o.finishing_workdays??0)}))(booked.find(p=>p.order_id===o.order_id)):null,finishing_workdays:Number(o.finishing_workdays??0),notices:notices.filter(n=>n.order_id===o.order_id).map(n=>({kind:n.notice_kind,sent_at:n.created_at}))})),
  runs:all.map(b=>({batch_id:b.batch_id,kind:b.kind,status:b.status,version:b.version,start:b.start,planned_completion:localDate(b.planned_completion_at),finishing_workdays:Number(b.finishing_workdays??0),finished:finishedDate(localDate(b.planned_completion_at),Number(b.finishing_workdays??0)),total_quantity:Number(b.total_quantity),required_workdays:b.required_workdays,daily_capacity:b.daily_capacity_snapshot,
   production_type_key:b.production_type_key,material:b.material,locked_at:b.locked_at,started_at:b.started_at,risk:["ScheduledOpen","Locked"].includes(b.status)?planRisk({today,start:b.start,started:false,workdays:b.required_workdays,finishing:Number(b.finishing_workdays??0),dues:b.members.filter((m:any)=>m.active&&m.due_date).map((m:any)=>m.due_date)}):null,members:b.members.map((m:any)=>({order_id:m.order_id,order_number:m.order_number,active:m.active,quantity:m.quantity,flexible:m.merge_opt_in,incentive_vnd:Number(m.merge_discount_vnd),due_date:m.due_date,assigned_at:m.assigned_at,released_at:m.released_at,started_at:m.started_at})),
   economics:runEconomics({kind:b.kind,members:Math.max(b.members.filter((m:any)=>m.active).length,b.kind==="NewSewingGroup"?2:1),incentives:b.members.filter((m:any)=>m.active).map((m:any)=>Number(m.merge_discount_vnd))})})),
  recommendations:rec,programme:programmeEconomics(started)},{headers});
});}catch(e){return errorResponse(e);}}

async function staffId(client:PoolClient,actor:string){const s=(await client.query("select staff_account_id from app_private.staff_accounts where user_id=$1 and 'SalesAdmin'=any(roles) and status='Active'",[actor])).rows[0]?.staff_account_id;if(!s)throw new ProductError(403,"FORBIDDEN","Sales Admin access is required.");return s as string;}
export async function replay(client:PoolClient,actor:string,key:string,payload:unknown){await client.query("select pg_advisory_xact_lock(hashtextextended($1,0))",[`${actor}:${key}`]);const row=(await client.query("select request_hash,response from app_private.order_idempotency where actor_user_id=$1 and idempotency_key=$2",[actor,key])).rows[0];if(row&&row.request_hash!==createHash("sha256").update(JSON.stringify(payload)).digest("hex"))throw new ProductError(409,"KEY_CONFLICT","This retry key was used with different content.");return row?.response;}
export async function remember(client:PoolClient,actor:string,key:string,payload:unknown,result:unknown){await client.query("insert into app_private.order_idempotency(actor_user_id,idempotency_key,request_hash,response) values($1,$2,$3,$4)",[actor,key,createHash("sha256").update(JSON.stringify(payload)).digest("hex"),JSON.stringify(result)]);}
const conflict=(message:string)=>new ProductError(409,"VERSION_CONFLICT",message);
const infeasible=(message:string)=>new ProductError(422,"PLAN_INFEASIBLE",message);

// Locks the chosen Confirmed, unassigned orders and returns their planning facts (expected versions must match).
async function lockOrders(client:PoolClient,versions:Record<string,unknown>){
 const ids=Object.keys(versions);if(!ids.length||ids.some(id=>!uuid.test(id)||!Number.isSafeInteger(versions[id])))throw new ProductError(422,"INVALID_INPUT","Choose orders with their current versions.");
 await client.query("select order_id from app_private.orders where order_id=any($1::uuid[]) order by order_id for update",[ids]);
 const rows=(await candidates(client)).filter(o=>ids.includes(o.order_id));
 if(rows.length!==ids.length)throw conflict("An order is no longer ready for planning. Refresh recommendations.");
 for(const o of rows){if(Number(o.version)!==Number(versions[o.order_id])||o.status!=="Confirmed")throw conflict(`${o.order_number} changed. Refresh recommendations.`);if(o.active_batch||o.individual_plan_id)throw conflict(`${o.order_number} already has a production plan.`);if(!o.capacity_profile_id)throw infeasible(`${o.order_number} has no shared capacity profile.`);}
 return rows;
}
// Recomputes a run's allocation against every other active run on the same profile (its own prior allocation is credited back once).
async function feasibility(client:PoolClient,profileId:string,batchId:string|null,start:string,quantity:number,dues:string[],flexibleWindow:boolean){
 // Serialize competing approvals on one capacity ledger so two plans cannot book the same daily slots (US-2a.3).
 await client.query("select pg_advisory_xact_lock(hashtextextended($1,0))",[`capacity:${profileId}`]);
 const profile=(await client.query("select daily_output_capacity,coalesce((to_jsonb(c)->>'finishing_workdays')::int,0) finishing_workdays from app_private.production_capacity_profiles c where capacity_profile_id=$1 and active",[profileId])).rows[0];
 if(!profile)throw infeasible("The shared capacity profile is no longer active.");
 const runRows=(await client.query("select scheduled_start_at,total_quantity,approved_at from app_private.production_batches where capacity_profile_id=$1 and status<>'Completed' and ($2::uuid is null or batch_id<>$2) order by approved_at",[profileId,batchId])).rows.map(r=>({start:localDate(r.scheduled_start_at),quantity:Number(r.total_quantity),approved_at:new Date(r.approved_at).toISOString()}));
 const others=[...runRows,...(await bookedIndividualPlans(client,profileId))].sort((a,b)=>a.approved_at.localeCompare(b.approved_at)).map(r=>({start:r.start,quantity:r.quantity})).filter(r=>r.quantity>0);
 const capacity=Number(profile.daily_output_capacity),a=allocateRun(capacity,others,start,quantity),finishing=Number(profile.finishing_workdays??0),finished=finishedDate(a.finish_date,finishing);
 // Review item 3: the committed date is checked against the finished date (sewing + the profile's finishing days).
 if(dues.some(d=>finished>d))throw infeasible(finishing?`Finished on ${finished} (sewing ${a.finish_date} + ${finishing} finishing days) misses a member's committed date. Choose another start or members.`:`The sewing finish ${a.finish_date} misses a member's committed date. Choose another start or members.`);
 if(flexibleWindow&&Math.max(8,a.workday_span)>14)throw infeasible("The estimate exceeds the 14-working-day flexible production window.");
 return {...a,capacity,finishing,finished,required_workdays:Math.ceil(quantity/capacity)};
}

export async function planningAction(request:Request){try{
 if(!sameOrigin(request.headers.get("origin"),originFor("Staff")))throw new ProductError(403,"ORIGIN_DENIED","This request is not allowed.");
 return await orderAuthorized(request,async(client,actor,role)=>{
  if(role!=="SalesAdmin")throw new ProductError(403,"FORBIDDEN","Sales Admin access is required.");
  const key=request.headers.get("Idempotency-Key");if(!key||!uuid.test(key))throw new ProductError(422,"INVALID_KEY","Supply a UUID Idempotency-Key.");
  const b=await readBody(request,8192),payload={action:b.action,body:b},old=await replay(client,actor,key,payload);if(old)return Response.json(old,{headers});
  const staff=await staffId(client,actor);let result:Record<string,unknown>;
  const batchRow=async()=>{if(typeof b.batch_id!=="string"||!uuid.test(b.batch_id)||!Number.isSafeInteger(b.expected_version))throw new ProductError(422,"INVALID_INPUT","Choose a run and its current version.");const r=(await client.query("select * from app_private.production_batches where batch_id=$1 for update",[b.batch_id])).rows[0];if(!r)throw new ProductError(404,"NOT_FOUND","Run not found.");if(Number(r.version)!==Number(b.expected_version))throw conflict("The run changed. Refresh before continuing.");return r;};
  const activeMembers=async(batchId:string)=>(await client.query("select m.order_id,o.version,o.status,o.size_quantities from app_private.batch_memberships m join app_private.orders o using(order_id) where m.batch_id=$1 and m.active for update of o",[batchId])).rows;

  if(b.action==="schedule"){
   if(b.kind!=="BaseRun"&&b.kind!=="NewSewingGroup")throw new ProductError(422,"INVALID_INPUT","Choose a base run or a new flexible sewing group.");
   const rows=await lockOrders(client,(b.order_versions??{}) as Record<string,unknown>);
   if(b.kind==="BaseRun"&&rows.length!==1)throw infeasible("A base run starts with exactly one order.");
   if(b.kind==="NewSewingGroup"&&(rows.length<2||rows.some(o=>!o.merge_opt_in)))throw infeasible("A new sewing group needs at least two flexible orders.");
   if(new Set(rows.map(o=>o.capacity_profile_id)).size!==1)throw infeasible("Members must share the same garment type and material profile.");
   const today=localDate(new Date()),start=typeof b.start_date==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(b.start_date)?workingDate(b.start_date,1):workingDate(today,1);
   if(start<today)throw infeasible("The scheduled start cannot be in the past.");
   const q=rows.reduce((n,o)=>n+qty(o.size_quantities),0),f=await feasibility(client,rows[0].capacity_profile_id,null,start,q,rows.map(dueOf),b.kind==="NewSewingGroup");
   const batch=(await client.query("insert into app_private.production_batches(capacity_profile_id,kind,scheduled_start_at,planned_completion_at,daily_capacity_snapshot,total_quantity,required_workdays,approved_by_staff_id) values($1,$2,$3,$4,$5,$6,$7,$8) returning batch_id",[rows[0].capacity_profile_id,b.kind,localMidnight(start),localMidnight(f.finish_date),f.capacity,q,f.required_workdays,staff])).rows[0];
   for(const o of rows){await client.query("insert into app_private.batch_memberships(batch_id,order_id) values($1,$2)",[batch.batch_id,o.order_id]);await recordOrderEvent(client,actor,o.order_id,"ProductionScheduled",{batch_id:batch.batch_id,kind:b.kind,scheduled_start:start,planned_sewing_finish:f.finish_date});}
   result={batch_id:batch.batch_id,status:"ScheduledOpen",version:1,start,finish_date:f.finish_date};
  }
  else if(b.action==="add"){
   const r=await batchRow();if(r.status!=="ScheduledOpen")throw conflict("Only a ScheduledOpen run accepts new members.");if(localDate(r.scheduled_start_at)<localDate(new Date()))throw conflict("This run's scheduled start has passed. Schedule a new run instead.");
   const rows=await lockOrders(client,{[String(b.order_id)]:b.expected_order_version});const o=rows[0];
   if(o.capacity_profile_id!==r.capacity_profile_id)throw infeasible("The order uses a different garment type or material profile.");
   const members=(await client.query(`select o.merge_opt_in,r.production_due_date::text flexible_due,(select max(p.settled_at) from app_private.payment_attempts p where p.order_id=o.order_id and p.purpose='DEPOSIT' and p.status='Succeeded') deposit_at
     from app_private.batch_memberships m join app_private.orders o using(order_id) left join app_private.production_readiness r on r.order_id=o.order_id where m.batch_id=$1 and m.active`,[r.batch_id])).rows;
   const q=Number(r.total_quantity)+qty(o.size_quantities),start=localDate(r.scheduled_start_at),f=await feasibility(client,r.capacity_profile_id,r.batch_id,start,q,[...members.map(dueOf),dueOf(o)],r.kind==="NewSewingGroup");
   await client.query("update app_private.production_batches set total_quantity=$2,planned_completion_at=$3,required_workdays=$4,version=version+1 where batch_id=$1",[r.batch_id,q,localMidnight(f.finish_date),f.required_workdays]);
   await client.query("insert into app_private.batch_memberships(batch_id,order_id) values($1,$2)",[r.batch_id,o.order_id]);await recordOrderEvent(client,actor,o.order_id,"ProductionScheduled",{batch_id:r.batch_id,kind:r.kind,scheduled_start:start,planned_sewing_finish:f.finish_date,added_to_existing_run:true});
   result={batch_id:r.batch_id,status:"ScheduledOpen",version:Number(r.version)+1,finish_date:f.finish_date};
  }
  else if(b.action==="lock"){
   const r=await batchRow();if(r.status!=="ScheduledOpen")throw conflict("Only a ScheduledOpen run can be locked.");
   const m=await activeMembers(r.batch_id);if(m.length<(r.kind==="NewSewingGroup"?2:1)||m.some(x=>x.status!=="Confirmed"))throw infeasible(r.kind==="NewSewingGroup"?"A sewing group needs at least two Confirmed members to lock.":"The run has no Confirmed member to lock.");
   // Locking revalidates the current membership (e.g. after a cancellation released a member) against capacity and every due date.
   const dues=(await client.query(`select o.merge_opt_in,r.production_due_date::text flexible_due,(select max(p.settled_at) from app_private.payment_attempts p where p.order_id=o.order_id and p.purpose='DEPOSIT' and p.status='Succeeded') deposit_at
     from app_private.batch_memberships bm join app_private.orders o using(order_id) left join app_private.production_readiness r on r.order_id=o.order_id where bm.batch_id=$1 and bm.active`,[r.batch_id])).rows.map(dueOf);
   const q=m.reduce((n,x)=>n+qty(x.size_quantities),0),f=await feasibility(client,r.capacity_profile_id,r.batch_id,localDate(r.scheduled_start_at),q,dues,r.kind==="NewSewingGroup");
   for(const x of m)await client.query("update app_private.batch_memberships set lock_start_version=$3 where batch_id=$1 and order_id=$2 and active",[r.batch_id,x.order_id,x.version]);
   await client.query("update app_private.production_batches set status='Locked',locked_at=now(),total_quantity=$2,planned_completion_at=$3,required_workdays=$4,version=version+1 where batch_id=$1",[r.batch_id,q,localMidnight(f.finish_date),f.required_workdays]);
   for(const x of m)await recordOrderEvent(client,actor,x.order_id,"ProductionRunLocked",{batch_id:r.batch_id});
   result={batch_id:r.batch_id,status:"Locked",version:Number(r.version)+1};
  }
  else if(b.action==="start"){
   const r=await batchRow();if(r.status!=="Locked")throw conflict("Lock the run before starting production.");
   const m=(await client.query("select m.order_id,m.lock_start_version,o.version,o.status from app_private.batch_memberships m join app_private.orders o using(order_id) where m.batch_id=$1 and m.active for update of o",[r.batch_id])).rows;
   if(!m.length||m.some(x=>x.status!=="Confirmed"||Number(x.version)!==Number(x.lock_start_version)))throw conflict("A member changed after the run was locked. Revalidate the run.");
   for(const x of m){await client.query("update app_private.orders set status='InProduction',production_started_at=now(),version=version+1,updated_at=now() where order_id=$1",[x.order_id]);await client.query("update app_private.batch_memberships set started_at=now() where batch_id=$1 and order_id=$2 and active",[r.batch_id,x.order_id]);await recordOrderEvent(client,actor,x.order_id,"ProductionStarted",{status:"InProduction",batch_id:r.batch_id});}
   await client.query("update app_private.production_batches set status='InProduction',started_at=now(),version=version+1 where batch_id=$1",[r.batch_id]);
   result={batch_id:r.batch_id,status:"InProduction",version:Number(r.version)+1,started_orders:m.length};
  }
  else if(b.action==="complete"){
   const r=await batchRow();if(r.status!=="InProduction")throw conflict("Only a run in production can be completed.");
   // Batch completion never ships, receives, pays or completes its orders (MFG-10 edge case).
   await client.query("update app_private.production_batches set status='Completed',version=version+1 where batch_id=$1",[r.batch_id]);result={batch_id:r.batch_id,status:"Completed",version:Number(r.version)+1};
  }
  else if(b.action==="approve_individual"){
   const rows=await lockOrders(client,{[String(b.order_id)]:b.expected_order_version});const o=rows[0];if(!o.merge_opt_in)throw infeasible("Standard orders start individually from the order detail page.");
   // Approval books the next free slots from the next working day. A late plan is still approvable (S46 §4:
   // late approval stays visible as risk and never moves the promise), so the committed date is not enforced here.
   const booking=await planCapacity(client)&&o.capacity_profile_id?await (async()=>{const start=workingDate(localDate(new Date()),1),q=qty(o.size_quantities),f=await feasibility(client,o.capacity_profile_id,null,start,q,[],false);return {start,finish:f.finish_date,finished:f.finished,quantity:q,required_workdays:f.required_workdays};})():null;
   const plan=(booking?await client.query("insert into app_private.individual_production_plans(order_id,approved_by_staff_id,retained_incentive_vnd,capacity_profile_id,scheduled_start_at,planned_completion_at,total_quantity,required_workdays) values($1,$2,$3,$4,$5,$6,$7,$8) returning individual_plan_id",[o.order_id,staff,o.merge_discount_vnd,o.capacity_profile_id,localMidnight(booking.start),localMidnight(booking.finish),booking.quantity,booking.required_workdays])
    :await client.query("insert into app_private.individual_production_plans(order_id,approved_by_staff_id,retained_incentive_vnd) values($1,$2,$3) returning individual_plan_id",[o.order_id,staff,o.merge_discount_vnd])).rows[0];
   await recordOrderEvent(client,actor,o.order_id,"IndividualPlanApproved",{individual_plan_id:plan.individual_plan_id,retained_incentive_vnd:Number(o.merge_discount_vnd),...(booking?{scheduled_start:booking.start,planned_sewing_finish:booking.finish}:{})});
   const due=o.flexible_due||o.deposit_at?dueOf(o):null;
   result={individual_plan_id:plan.individual_plan_id,status:"Approved",order_id:o.order_id,...(booking?{scheduled_start:booking.start,finish_date:booking.finish,at_risk:!!due&&booking.finished>due}:{})};
  }
  else if(b.action==="start_individual"){
   if(typeof b.order_id!=="string"||!uuid.test(b.order_id)||!Number.isSafeInteger(b.expected_order_version))throw new ProductError(422,"INVALID_INPUT","Choose an order and its current version.");
   const o=(await client.query("select order_id,version,status from app_private.orders where order_id=$1 for update",[b.order_id])).rows[0];
   const plan=(await client.query("select individual_plan_id,status from app_private.individual_production_plans where order_id=$1 and status='Approved' for update",[b.order_id])).rows[0];
   if(!o||!plan)throw new ProductError(404,"NOT_FOUND","No approved individual plan for this order.");
   if(o.status!=="Confirmed"||Number(o.version)!==Number(b.expected_order_version))throw conflict("The order changed. Refresh before starting.");
   await client.query("update app_private.individual_production_plans set status='Started',started_by_staff_id=$2,started_at=now(),version=version+1 where individual_plan_id=$1",[plan.individual_plan_id,staff]);
   await client.query("update app_private.orders set status='InProduction',production_started_at=now(),version=version+1,updated_at=now() where order_id=$1",[o.order_id]);
   await recordOrderEvent(client,actor,o.order_id,"ProductionStarted",{status:"InProduction",individual_plan_id:plan.individual_plan_id});
   result={individual_plan_id:plan.individual_plan_id,status:"Started",order_id:o.order_id};
  }
  else if(b.action==="save_warning_lead"){
   const lead=b.warning_lead_workdays;
   if(!Number.isSafeInteger(lead)||(lead as number)<1||(lead as number)>6)throw new ProductError(422,"INVALID_INPUT","Warning lead must be a whole number of working days from 1 to 6.");
   if(!Number.isSafeInteger(b.expected_version))throw new ProductError(422,"INVALID_INPUT","Supply the current setting version (0 if none).");
   const current=Number((await client.query("select coalesce(max(setting_version),0) v from app_private.production_notice_settings")).rows[0].v);
   if(current!==b.expected_version)throw conflict("The warning setting changed. Refresh before saving.");
   // A concurrent save hits the primary key and rolls back, so versions stay gap-free and auditable.
   await client.query("insert into app_private.production_notice_settings(setting_version,warning_lead_workdays,saved_by_user_id) values($1,$2,$3)",[current+1,lead,actor]).catch(e=>{if(e.code==="23505")throw conflict("The warning setting changed. Refresh before saving.");throw e;});
   result={version:current+1,warning_lead_workdays:lead};
  }
  else throw new ProductError(422,"INVALID_ACTION","Choose a supported planning action.");
  await remember(client,actor,key,payload,result);return Response.json(result,{headers});
 });
}catch(e){return errorResponse(e);}}
