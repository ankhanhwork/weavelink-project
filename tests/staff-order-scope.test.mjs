import {test} from "node:test";
import assert from "node:assert/strict";
import {createRequire} from "node:module";
import {staffCancellation,staffOrders,staffOrderAction} from "../apps/staff/src/lib/order-operations.ts";
import {contractsBoard} from "../apps/staff/src/lib/contract-templates.ts";

const require=createRequire(new URL("../packages/auth/package.json",import.meta.url)),{Pool}=require("pg");
const actor="8a406b9e-570d-56f2-b283-a17f635ac846",orderId="a891a766-f811-41c4-b2b0-14b5a00cc553";
process.env.DATABASE_URL="postgresql://weavelink_web:synthetic@db.example.invalid/postgres";
process.env.STAFF_ORIGIN="https://staff.example.invalid";
const request=(path="/api/admin/orders",body)=>new Request(process.env.STAFF_ORIGIN+path,{method:body?"POST":"GET",headers:{Cookie:`__Host-weavelink_staff=${"a".repeat(64)}`,Origin:process.env.STAFF_ORIGIN,"Content-Type":"application/json"},...(body?{body:JSON.stringify(body)}:{})});

function mockDb(t,role="Sales"){
 const calls=[];let connection=0;
 t.mock.method(Pool.prototype,"connect",async()=>{const client=connection++;return{async query(sql,args){calls.push({connection:client,sql,args});if(sql.includes("resolve_session"))return{rows:[{user_id:actor,capability:role}]};if(sql.startsWith("select count(*)"))return{rows:[{n:1}]};if(sql.startsWith("select o.order_id,o.order_number"))return{rows:[{order_id:orderId,order_number:"SO-2026-0001",product_name_snapshot:"Demo polo",status:"Completed",total_vnd:1780000,version:8,delivery_evidence:"DEMO-POD-2026-0001"}]};return{rows:[]};},release(){}};});return calls;
}

test("Contracts reports a service outage without catalog wording or database details",async t=>{
 t.mock.method(Pool.prototype,"connect",async()=>{throw new Error("synthetic database failure");});
 const response=await contractsBoard(request("/api/admin/contracts"));
 assert.equal(response.status,503);
 const {error}=await response.json();
 assert.equal(error.code,"CONTRACTS_UNAVAILABLE");
 assert.equal(error.message,"Contracts are temporarily unavailable.");
 assert.ok(error.request_id);
});

test("assigned Sales list runs under Sales RLS scope and exposes no operational controls",async t=>{
 const calls=mockDb(t),response=await staffOrders(request()),body=await response.json();
 assert.equal(response.status,200);assert.equal(body.can_operate,false);assert.deepEqual(body.orders.map(o=>o.order_id),[orderId]);
 assert.ok(calls.some(c=>c.sql.includes("set_config('app.order_actor'")&&c.args[1]==="Sales"));
});

test("assigned Sales cannot mutate an order through the Staff action API",async t=>{
 const calls=mockDb(t),response=await staffOrderAction(request(`/api/admin/orders/${orderId}/actions`,{action:"start-production",expected_version:8}),orderId),body=await response.json();
 assert.equal(response.status,403);assert.equal(body.error.code,"FORBIDDEN");assert.ok(!calls.some(c=>c.sql.includes("for update")));
});

test("S36 date, product and customer filters stay inside the viewer's scoped query",async t=>{
 const calls=mockDb(t),response=await staffOrders(request("/api/admin/orders?from=2026-11-01&to=2026-11-20&product=Demo%20polo&customer=%20Dony%20&page=2")),body=await response.json();
 assert.equal(response.status,200);assert.deepEqual(body.products,[]);
 const list=calls.find(c=>c.sql.startsWith("select o.order_id,o.order_number"));
 assert.deepEqual(list.args,[null,null,"2026-11-01","2026-11-20","Demo polo","Dony",20,20]);
 assert.match(list.sql,/Asia\/Ho_Chi_Minh/);assert.match(list.sql,/buyer_legal_name/);
 assert.ok(calls.some(c=>c.sql.includes("set_config('app.order_actor'")&&c.args[1]==="Sales"));
});

test("S36 rejects malformed or unsupported list filters before reading orders",async t=>{
 for(const q of ["from=2026-13-40","from=2026-11-20&to=2026-11-01","customer_id=x","status=Unknown","product="+"x".repeat(201),"from=2026-11-01&from=2026-11-02"]){
  const calls=mockDb(t),response=await staffOrders(request(`/api/admin/orders?${q}`));
  assert.equal(response.status,422,q);assert.equal(calls.length,0,q);t.mock.restoreAll();
 }
});

test("the Sales view refuses a Sales Admin without the Sales role instead of reporting an outage",async t=>{
 const view=()=>contractsBoard(request("/api/admin/contracts?scope=sales"));
 const mock=session=>t.mock.method(Pool.prototype,"connect",async()=>({release(){},async query(sql){
  if(sql.includes("sales_pipeline_actor"))throw Object.assign(new Error("AUTHENTICATION_REQUIRED"),{code:"28000"});
  return {rows:sql.includes("resolve_session")?session:[]};
 }}));
 mock([{user_id:actor,capability:"SalesAdmin"}]);let response=await view();
 assert.equal(response.status,403);assert.equal((await response.json()).error.code,"FORBIDDEN");
 t.mock.restoreAll();mock([]);response=await view();
 assert.equal(response.status,401);
});

test("a Sales Admin without the Sales role still sees that the customer cancelled a design request",async t=>{
 const calls=[],cancellation={reason:"Changed plans",fee_vnd:0,decided_at:"2026-12-21T00:00:00Z"};
 t.mock.method(Pool.prototype,"connect",async()=>({release(){},async query(sql,args){calls.push({sql,args});
  if(sql.includes("sales_pipeline_actor"))throw Object.assign(new Error("AUTHENTICATION_REQUIRED"),{code:"28000"});
  if(sql.includes("resolve_session"))return {rows:[{user_id:actor,capability:"SalesAdmin"}]};
  return {rows:sql.includes("cancellation_staff_view")?[{v:cancellation}]:[]};
 }}));
 const response=await staffCancellation(request(`/api/admin/cancellations?request_id=${orderId}`));
 assert.equal(response.status,200);assert.deepEqual((await response.json()).cancellation,cancellation);
 assert.ok(calls.some(c=>c.sql.includes("set_config('app.order_actor'")&&c.args[1]==="SalesAdmin"));
});
