import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {orderAlone,orderBatch} from "../packages/domain/production/batch-store.ts";
import {DEFAULT_RULES} from "../packages/domain/production/batch.ts";

// MFG-10 FR-006 (US-4): a short or cancelled batch on the order page, and switching to order alone.
const orderId="a891a766-f811-41c4-b2b0-14b5a00cc553",actor="8a406b9e-570d-56f2-b283-a17f635ac846";
function client({status="Shortfall",state="Ready",order="PendingContract",contract=false,member=true}={}){
 const calls=[];
 return {calls,async query(sql,args=[]){calls.push({sql,args});
  if(sql.includes("select r.state,r.quantity"))return {rows:member?[{state,quantity:20,needed_by:"2027-01-30",batch_subtotal_vnd:"2000000",alone_subtotal_vnd:"2400000",batch_id:"b",target:100,status,closes_on:"2026-12-20",signing_deadline:null,extended:false}]:[]};
  if(sql.startsWith("select status,closes_on::text"))return {rows:[{status,closes_on:"2026-12-20",signing_deadline:null}]};
  if(sql.includes("batch_settings"))return {rows:[{targets:DEFAULT_RULES.targets,floor_percent:70,open_days:14,extension_workdays:5,signing_workdays:1,sample_response_workdays:1,max_sewing_days:3}]};
  if(sql.includes("batch_progress"))return {rows:[{reserved:0,ready:40,signed:0}]};
  if(sql.includes("ready_orders"))return {rows:[{ready_orders:2,signed_orders:0}]};
  if(sql.startsWith("select status from app_private.orders"))return {rows:[{status:order}]};
  if(sql.startsWith("select 1 from app_private.order_contracts"))return {rows:contract?[{}]:[]};
  if(sql.includes("returning event_id"))return {rows:[{event_id:orderId}]};
  if(sql.includes("returning outbox_event_id"))return {rows:[{outbox_event_id:orderId}]};
  return {rows:[],rowCount:0};
 }};
}
const changed=c=>c.calls.filter(x=>/^update app_private\.(orders|batch_registrations) /.test(x.sql));

test("The order page offers Order alone only while the batch is short or cancelled and the place is still active",async()=>{
 for(const [setup,offered] of [[{status:"Shortfall"},true],[{status:"Cancelled"},true],[{status:"Open"},false],[{status:"Signing"},false],[{status:"Confirmed"},false],[{status:"Cancelled",state:"Left"},false]]){
  const batch=await orderBatch(client(setup),orderId);assert.equal(batch.can_order_alone,offered,JSON.stringify(setup));assert.equal(batch.status,setup.status);
 }
 assert.equal(await orderBatch(client({member:false}),orderId),null);
});

test("Ordering alone adds the price difference, leaves the batch and records the event",async()=>{
 const c=client();assert.deepEqual(await orderAlone(c,actor,orderId),{order_id:orderId,price_difference_vnd:400000});
 const [order,registration]=changed(c);
 assert.match(order.sql,/total_vnd=total_vnd\+\$2/);assert.deepEqual(order.args,[orderId,400000]);assert.deepEqual(registration.args.slice(0,2),[orderId,"Left"]);
 assert.ok(c.calls.some(x=>x.sql.includes("insert into app_private.order_events")&&x.args.includes("BatchLeftOrderAlone")));
});

test("Ordering alone is refused for a running batch, after a contract exists or after the deposit stage",async()=>{
 for(const setup of [{status:"Signing"},{contract:true},{order:"AwaitingDeposit"},{order:"Cancelled"}]){
  const c=client(setup);await assert.rejects(orderAlone(c,actor,orderId),e=>e.status===409&&e.code==="ORDER_ALONE_UNAVAILABLE");assert.deepEqual(changed(c),[]);
 }
});

test("The panel explains each batch status in words the Customer can act on",()=>{
 const source=readFileSync(new URL("../apps/storefront/src/app/orders/[id]/batch-panel.tsx",import.meta.url),"utf8");
 for(const status of ["Open","Signing","Confirmed","Shortfall","Cancelled"])assert.ok(source.includes(`case "${status}":return`));
 assert.match(source,/b\.can_order_alone&&<button/);assert.match(source,/Order alone instead/);
});
