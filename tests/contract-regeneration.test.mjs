import {test} from "node:test";
import assert from "node:assert/strict";
import {createRequire} from "node:module";
import {staffOrderAction} from "../apps/staff/src/lib/order-operations.ts";

// MFG-09 FR-007: Sales Admin replaces an unsigned contract. The PDF is really rendered; only the database and Storage are faked.
const {Pool}=createRequire(new URL("../packages/auth/package.json",import.meta.url))("pg");
const actor="8a406b9e-570d-56f2-b283-a17f635ac846",orderId="a891a766-f811-41c4-b2b0-14b5a00cc553",templateId="5d0f6c8e-0b51-4a53-9f0c-1f1f5f0f7a11",sampleId="0f4b7f0c-7f0e-4a55-8d43-2f7f3b8f4b22",designVersion="b7a4c1de-2d59-4a7c-8a16-6a4b1f3f9c33";
process.env.DATABASE_URL="postgresql://weavelink_web:synthetic@db.example.invalid/postgres";
process.env.STAFF_ORIGIN="https://staff.example.invalid";
process.env.SUPABASE_STORAGE_URL="https://example.supabase.co";process.env.SUPABASE_STORAGE_SECRET="synthetic";
const order={order_id:orderId,customer_id:actor,order_number:"SO-2026-0001",status:"PendingContract",version:7,buyer_legal_name:"Synthetic Uniform Co.",buyer_type:"BusinessBuyer",buyer_tax_id:"0000000000",billing_address:"1 Sample Street",
 recipient_name:"Sample Person",phone:"0900000000",address_line:"1 Sample Street",ward:"Sample Ward",province:"Ho Chi Minh City",country:"Vietnam",product_name_snapshot:"Polo",sku_snapshot:"DEMO-POLO",design_version_id:designVersion,current_sample_cycle:1,
 sample_choice:"Required",sample_approved_at:"2026-12-20T00:00:00Z",size_quantities:{M:50},merchandise_subtotal_vnd:5000000,design_fee_vnd:150000,sample_fee_vnd:0,shipping_vnd:30000,merge_discount_vnd:0,tax_vnd:0,total_vnd:5180000,merge_opt_in:false};
const action=(extra={})=>staffOrderAction(new Request(`${process.env.STAFF_ORIGIN}/api/admin/orders/${orderId}`,{method:"POST",headers:{Cookie:`__Host-weavelink_staff=${"a".repeat(64)}`,Origin:process.env.STAFF_ORIGIN,"Content-Type":"application/json","Idempotency-Key":crypto.randomUUID()},
 body:JSON.stringify({action:"generate-contract",expected_version:7,template_id:templateId,template_version:2,...extra})}),orderId);
function world(t,{row=order,sample={sample_id:sampleId,cycle:1,design_version_id:designVersion,status:"Approved"},failInsert=false}={}){
 const calls=[],stored=[];
 t.mock.method(globalThis,"fetch",async(url,init)=>{stored.push({method:init.method,url:String(url),size:init.body?.length});calls.push({sql:`storage ${init.method}`});return new Response("{}",{status:200});});
 t.mock.method(Pool.prototype,"connect",async()=>({release(){},async query(sql,args=[]){calls.push({sql,args});
  if(sql.includes("resolve_session"))return {rows:[{user_id:actor,capability:"SalesAdmin",full_name:"Synthetic"}]};
  if(sql.startsWith("select * from app_private.orders"))return {rows:[row]};
  if(sql.startsWith("select sample_id,cycle"))return {rows:sample?[sample]:[]};
  if(sql.includes("max(version)"))return {rows:[{v:1}]};
  if(sql.includes("contract_templates t"))return {rows:[{template_id:templateId,status:"Active",active_version:2,language:"vi",name:"Mẫu chuẩn",body:"Hợp đồng {{order.id}}"}]};
  if(sql.includes("public_company_contacts"))return {rows:[{c:{phone:"+84900000009",address:"1 Seller Street, Ho Chi Minh City"}}]};
  if(sql.startsWith("select full_name"))return {rows:[{full_name:"Sample Person"}]};
  if(sql.startsWith("insert into app_private.order_contracts")&&failInsert)throw Object.assign(new Error("synthetic"),{code:"23514"});
  if(sql.includes("returning event_id"))return {rows:[{event_id:orderId}]};
  if(sql.includes("returning outbox_event_id"))return {rows:[{outbox_event_id:orderId}]};
  return {rows:[],rowCount:0};
 }}));
 return {calls,stored,at:text=>calls.findIndex(c=>c.sql.startsWith(text))};
}

test("Replacing an unsigned contract stores version 2 first, then supersedes version 1 and notifies the Customer",async t=>{
 const {calls,stored,at}=world(t),response=await action(),body=await response.json();
 assert.equal(response.status,200,JSON.stringify(body));assert.equal(body.contract_version,2);assert.equal(body.status,"PendingContract");
 assert.equal(stored.length,1);assert.equal(stored[0].method,"POST");assert.ok(stored[0].url.includes(`${orderId}/${body.contract_id}.pdf`));assert.ok(stored[0].size>1000);
 const insert=calls[at("insert into app_private.order_contracts")],replaced=calls[at("update app_private.order_contracts set status='Superseded'")];
 assert.ok(at("storage POST")<at("insert into app_private.order_contracts")&&at("insert into app_private.order_contracts")<at("update app_private.order_contracts set status='Superseded'"));
 assert.match(replaced.sql,/status='Ready' and contract_id<>\$2/);assert.deepEqual(replaced.args,[orderId,body.contract_id]);
 // BUG-74: Party B follows System configuration, and the orders role is back before anything is written.
 assert.deepEqual(JSON.parse(insert.args[3]).seller,{address:"1 Seller Street, TP. Hồ Chí Minh",phone:"090 000 0009"});
 assert.ok(at("set local role weavelink_orders")>at("set local role weavelink_catalog")&&at("set local role weavelink_orders")<at("storage POST"));
 // The amounts come from the order, not from the request, and stay as agreed.
 assert.equal(insert.args[2],2);for(const amount of [5180000,150000])assert.ok(insert.args.includes(amount));assert.ok(insert.args.includes(sampleId));
 assert.ok(!/_fee_vnd|total_vnd=total/.test(calls[at("update app_private.orders set contract_total_vnd")].sql));
 assert.ok(calls.some(c=>c.sql.includes("insert into app_private.notifications")));
});

test("A signed contract, an unapproved sample or an old order version cannot be replaced",async t=>{
 for(const [setup,extra,code] of [[{row:{...order,status:"AwaitingDeposit"}},{},null],[{sample:{sample_id:sampleId,cycle:1,design_version_id:designVersion,status:"Shipped"}},{},"SAMPLE_NOT_APPROVED"],[{sample:{sample_id:sampleId,cycle:1,design_version_id:orderId,status:"Approved"}},{},"SAMPLE_NOT_APPROVED"],[{},{expected_version:6},"VERSION_CONFLICT"],[{},{template_version:1},"TEMPLATE_CHANGED"]]){
  const {calls,stored}=world(t,setup),response=await action(extra),body=await response.json();
  assert.equal(response.status,409,JSON.stringify(body));if(code)assert.equal(body.error.code,code);
  assert.equal(stored.length,0);assert.ok(!calls.some(c=>/^(insert into|update) app_private\.order_contracts/.test(c.sql)));t.mock.restoreAll();
 }
});

test("When the new version cannot be saved, its PDF is removed and the old contract stays",async t=>{
 const {stored,at}=world(t,{failInsert:true}),response=await action();
 assert.equal(response.status,409);assert.deepEqual(stored.map(s=>s.method),["POST","DELETE"]);
 assert.ok(at("rollback to savepoint order_contract_pdf")>0);assert.equal(at("update app_private.order_contracts set status='Superseded'"),-1);
});
