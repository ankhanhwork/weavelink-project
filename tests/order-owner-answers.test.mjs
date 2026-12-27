import {test} from "node:test";
import assert from "node:assert/strict";
import {createRequire} from "node:module";
import {staffOrderAction} from "../apps/staff/src/lib/order-operations.ts";
import {actOnOrder} from "../apps/storefront/src/lib/orders.ts";
import {officialDelivery} from "../packages/domain/production/batch-store.ts";
import {batchDelivery,DEFAULT_RULES} from "../packages/domain/production/batch.ts";

// Owner answers 2026-12-22: C-29 (extra orders in the official date) and C-42 (Sales Admin makes a new sample).
const {Pool}=createRequire(new URL("../packages/auth/package.json",import.meta.url))("pg");
const actor="8a406b9e-570d-56f2-b283-a17f635ac846",orderId="a891a766-f811-41c4-b2b0-14b5a00cc553",reason="The collar must be navy, not black.";
process.env.DATABASE_URL="postgresql://weavelink_web:synthetic@db.example.invalid/postgres";
process.env.STAFF_ORIGIN="https://staff.example.invalid";process.env.STOREFRONT_ORIGIN="https://shop.example.invalid";
const request=(origin,cookie,body)=>new Request(`${origin}/api/orders/${orderId}/actions`,{method:"POST",headers:{Cookie:`__Host-weavelink_${cookie}=${"a".repeat(64)}`,Origin:origin,"Content-Type":"application/json","Idempotency-Key":crypto.randomUUID()},body:JSON.stringify(body)});
function mockDb(t,role,order){
 const calls=[];
 t.mock.method(Pool.prototype,"connect",async()=>({release(){},async query(sql,args){calls.push({sql,args});
  if(sql.includes("resolve_session"))return {rows:[{user_id:actor,capability:role,full_name:"Synthetic"}]};
  if(sql.startsWith("select full_name,email"))return {rows:[{full_name:"Synthetic",email:"customer@example.invalid"}]};
  if(sql.startsWith("select * from app_private.orders"))return {rows:[order]};
  if(sql.startsWith("update app_private.order_samples"))return {rows:[{sample_id:orderId,cycle:1}]};
  if(sql.includes("returning event_id"))return {rows:[{event_id:orderId}]};
  if(sql.includes("returning outbox_event_id"))return {rows:[{outbox_event_id:orderId}]};
  return {rows:[],rowCount:0};
 }}));return calls;
}
const sample={order_id:orderId,status:"SampleShipped",version:4,current_sample_cycle:1,sample_delivered_at:"2026-12-22T00:00:00Z"};
const remake=(extra={})=>staffOrderAction(request(process.env.STAFF_ORIGIN,"staff",{action:"remake-sample",expected_version:4,reason,...extra}),orderId);

test("Sales Admin sends a delivered sample back to preparation without changing any fee",async t=>{
 const calls=mockDb(t,"SalesAdmin",sample),response=await remake(),body=await response.json();
 assert.equal(response.status,200);assert.deepEqual(body,{order_id:orderId,status:"DigitalDesignApproved",version:5});
 const order=calls.find(c=>c.sql.startsWith("update app_private.orders"));
 assert.match(order.sql,/current_sample_cycle=current_sample_cycle\+1/);assert.doesNotMatch(order.sql,/_vnd/);
 assert.equal(calls.find(c=>c.sql.startsWith("update app_private.order_samples")).args[2],reason);
 // The same design stays approved, recorded for reporting only (MFG-11 waiting time) without a second notice.
 assert.deepEqual(calls.filter(c=>c.sql.includes("insert into app_private.order_events")).map(c=>c.args[2]),["SampleRevisionRequested","DigitalDesignApproved"]);
 assert.equal(calls.filter(c=>c.sql.includes("insert into app_private.notifications")).length,1);
});

test("A new sample needs a recorded delivery, a clear reason and the Sales Admin role",async t=>{
 for(const [role,order,extra,status] of [["SalesAdmin",{...sample,sample_delivered_at:null},{},409],["SalesAdmin",sample,{reason:"Too big"},422],["SalesAdmin",{...sample,status:"PendingContract"},{},409],["Sales",sample,{},403]]){
  const calls=mockDb(t,role,order);assert.equal((await remake(extra)).status,status);
  assert.ok(!calls.some(c=>c.sql.startsWith("update ")));t.mock.restoreAll();
 }
});

test("The Customer revision command no longer exists",async t=>{
 const calls=mockDb(t,"Customer",sample),response=await actOnOrder(request(process.env.STOREFRONT_ORIGIN,"customer",{action:"request-sample-revision",reason}),orderId);
 assert.equal(response.status,422);assert.equal((await response.json()).error.code,"INVALID_ACTION");
 assert.ok(!calls.some(c=>c.sql.startsWith("update ")));
});

const client=(content,extra)=>({async query(sql){
 if(sql.includes("order_contracts"))return {rows:content?[{content}]:[]};
 if(sql.includes("closed_on::text"))return {rows:[{batch_id:"b",closed_on:"2026-12-25",daily:100,finishing:1}]};
 if(sql.includes("batch_extra_quantity"))return {rows:[{n:extra}]};
 if(sql.includes("batch_progress"))return {rows:[{reserved:0,ready:90,signed:0}]};
 if(sql.includes("ready_orders"))return {rows:[{ready_orders:3,signed_orders:0}]};
 if(sql.includes("batch_settings"))return {rows:[{targets:DEFAULT_RULES.targets,floor_percent:70,open_days:14,extension_workdays:5,signing_workdays:1,sample_response_workdays:1,max_sewing_days:3}]};
 return {rows:[]};
}});
test("The official batch date counts extra orders, and a signed contract keeps its own date",async()=>{
 const day=n=>batchDelivery("2026-12-25",n,100,1,{...DEFAULT_RULES,signingWorkdays:1,holidays:[]});
 assert.equal(await officialDelivery(client(null,0),orderId),day(90));
 assert.equal(await officialDelivery(client(null,20),orderId),day(110));assert.notEqual(day(110),day(90));
 assert.equal(await officialDelivery(client(JSON.stringify({productionTerms:{kind:"Batch",officialDate:"2026-12-29"}}),20),orderId),"2026-12-29");
 assert.equal(await officialDelivery(client("Plain text contract",20),orderId),day(110));
});
