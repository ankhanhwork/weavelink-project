import {test} from "node:test";
import assert from "node:assert/strict";
import {batchAction,listBatches} from "../packages/domain/production/batch-store.ts";

// MFG-10 US-1 to US-4 (FR-002 to FR-005): one batch from Open to Confirmed, or short, extended once and cancelled.
// The stand-in keeps the state of one batch between calls. The SQL function batch_apply itself is covered by SYS-E2E-002/ST-UI-004, not here.
const batch="b1",admin="sales-admin",DAY=86400000;
function world(t,{members,closes_on,needed_by="2027-03-01"}){
 t.mock.timers.enable({apis:["Date"],now:new Date("2026-12-22T03:00:00Z")});
 const s={batch:{status:"Open",closes_on,closed_on:null,signing_deadline:null,extended:false},regs:members.map((q,i)=>({order_id:`o${i+1}`,quantity:q,state:"Ready",order:"PendingContract"})),cancelled:[]};
 const live=()=>s.regs.filter(r=>["Reserved","Ready","Signed"].includes(r.state)),sum=(f)=>live().filter(f).reduce((n,r)=>n+r.quantity,0);
 const client={async query(sql,args=[]){
  if(sql.includes("batch_settings"))return {rows:[{targets:[50,100,300],floor_percent:70,open_days:14,extension_workdays:5,signing_workdays:1,sample_response_workdays:1,max_sewing_days:3,min_orders:2,customer_share_pct:50,setup_cost_vnd:0,cutting_cost_vnd:0,coordination_cost_vnd:0,fabric_saving_pct:0}]};
  if(sql.startsWith("select batch_id,target,closes_on::text,status"))return {rows:s.batch.status==="Open"?[{batch_id:batch,target:50,...s.batch}]:[]};
  if(sql.includes("batch_apply")){const [,decision,on,deadline]=args,status={close:"Signing",shortfall:"Shortfall"}[decision];Object.assign(s.batch,{status,closed_on:status==="Signing"?on:null,signing_deadline:status==="Signing"?deadline:null});return {rows:[]};}
  if(sql.includes("ready_orders"))return {rows:[{ready_orders:live().filter(r=>r.state!=="Reserved").length,signed_orders:live().filter(r=>r.order==="Confirmed").length}]};
  if(sql.includes("batch_progress"))return {rows:[{reserved:0,ready:sum(r=>r.state!=="Reserved"),signed:sum(r=>r.order==="Confirmed"),earliest_needed_by:needed_by}]};
  if(sql.includes("select b.batch_id,pv.unit_cost_vnd"))return {rows:[{batch_id:batch,unit_cost_vnd:0,target:50,...s.batch,fabric_color:"Black",product_id:"p",material_profile_id:"m",sku:"S",name:"Polo",material:"Cotton",daily:100,finishing:1}]};
  if(sql.startsWith("select r.order_id from app_private.batch_registrations"))return {rows:live().filter(r=>r.order!=="Confirmed").map(r=>({order_id:r.order_id}))};
  if(sql.startsWith("update app_private.batch_registrations set state=$2")){const r=s.regs.find(r=>r.order_id===args[0]);r.state=args[1];return {rows:[]};}
  if(sql.startsWith("update app_private.batch_registrations set state='Signed'")){for(const r of live())r.state="Signed";return {rows:[]};}
  const set=sql.match(/^update app_private\.batches set status='(\w+)'/);
  if(set){s.batch.status=set[1];if(set[1]==="Open")Object.assign(s.batch,{closes_on:args[1],extended:true});return {rows:[]};}
  return {rows:[],rowCount:0};
 }};
 return {s,list:async()=>(await listBatches(client))[0],act:a=>batchAction(client,admin,batch,a,async id=>{s.cancelled.push(id);}),later:days=>t.mock.timers.tick(days*DAY)};
}
const refused=code=>e=>{assert.equal(e.status,409);assert.equal(e.code,code);return true;};

test("A full batch closes, waits for signatures, then runs without the order that did not sign",async t=>{
 const w=world(t,{members:[20,20,15],closes_on:"2027-01-05"});
 let b=await w.list();
 assert.equal(b.status,"Signing");assert.equal(b.closed_on,"2026-12-22");
 await assert.rejects(w.act("confirm"),refused("BATCH_NOT_CONFIRMABLE"));
 w.s.regs[0].order=w.s.regs[1].order="Confirmed";w.later(3);
 b=await w.list();assert.equal(b.floor,35);assert.equal(b.can_confirm,true);
 assert.deepEqual(await w.act("confirm"),{batch_id:batch,status:"Confirmed",expired_orders:1});
 assert.deepEqual(w.s.cancelled,["o3"]);assert.deepEqual(w.s.regs.map(r=>r.state),["Signed","Signed","Expired"]);
 await assert.rejects(w.act("cancel"),refused("BATCH_NOT_CANCELLABLE"));
});
test("Signed garments below the floor never start a run",async t=>{
 const w=world(t,{members:[20,20,15],closes_on:"2027-01-05"});await w.list();
 w.s.regs[1].order="Confirmed";w.later(3);
 await assert.rejects(w.act("confirm"),refused("BATCH_NOT_CONFIRMABLE"));assert.equal(w.s.batch.status,"Signing");assert.deepEqual(w.s.cancelled,[]);
});
test("A short batch is extended once at most, then can be cancelled without touching its orders",async t=>{
 const w=world(t,{members:[10,10],closes_on:"2026-12-21"});
 assert.equal((await w.list()).status,"Shortfall");
 const r=await w.act("extend");assert.equal(r.status,"Open");assert.ok(r.closes_on>"2026-12-22");
 await assert.rejects(w.act("extend"),refused("BATCH_NOT_EXTENDABLE"));
 assert.deepEqual(await w.act("cancel"),{batch_id:batch,status:"Cancelled"});assert.deepEqual(w.s.cancelled,[]);
});
test("An extension that would deliver after a member's date is refused",async t=>{
 const w=world(t,{members:[10,10],closes_on:"2026-12-21",needed_by:"2026-12-26"});await w.list();
 await assert.rejects(w.act("extend"),refused("BATCH_NOT_EXTENDABLE"));
});
