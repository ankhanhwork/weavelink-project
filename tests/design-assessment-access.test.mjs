import {test} from "node:test";
import assert from "node:assert/strict";
import {createRequire} from "node:module";
import {assessDesignRequest} from "../apps/staff/src/lib/design-request-triage.ts";

// MFG-05: the lead's Sales owner or the Sales Admin assesses a design request.
// Regression 2026-12-22: the lookup read staff_accounts.user_id as weavelink_design_admin, which has no right to that column, so every assessment returned 503.
const {Pool}=createRequire(new URL("../packages/auth/package.json",import.meta.url))("pg");
process.env.DATABASE_URL="postgresql://weavelink_web:synthetic@db.example.invalid/postgres";
process.env.STAFF_ORIGIN="https://staff.example.invalid";
const actor="8a406b9e-570d-56f2-b283-a17f635ac846",id="a891a766-f811-41c4-b2b0-14b5a00cc553",mine="5d0f6c8e-0b51-4a53-9f0c-1f1f5f0f7a11",other="0f4b7f0c-7f0e-4a55-8d43-2f7f3b8f4b22";
function database(t,capability,owner){
 let role="";const calls=[];
 t.mock.method(Pool.prototype,"connect",async()=>({release(){},async query(sql,args=[]){
  role=sql.match(/set local role (\w+)/)?.[1]??(sql.includes("reset role")?"":role);calls.push({sql,args,role});
  if(role==="weavelink_design_admin"&&/staff_accounts/.test(sql)&&/user_id/.test(sql))throw Object.assign(new Error("permission denied for table staff_accounts"),{code:"42501"});
  if(sql.includes("resolve_session"))return {rows:[{user_id:actor,capability}]};
  if(sql.startsWith("select staff_account_id from app_private.staff_accounts"))return {rows:[{staff_account_id:mine}]};
  if(sql.startsWith("select * from app_private.design_requests"))return {rows:[{design_request_id:id,state:"Submitted",version:1,consultation_id:id}]};
  if(sql.includes("from app_private.sales_consultations"))return {rows:[{customer_model:"BusinessBuyer",owner}]};
  if(sql.includes("returning outbox_event_id"))return {rows:[{outbox_event_id:id}]};
  if(sql.startsWith("select design_request_id as request_id"))return {rows:[{request_id:id,state:"FeeProposed"}]};
  return {rows:[]};
 }}));
 return calls;
}
const assess=()=>assessDesignRequest(new Request(`${process.env.STAFF_ORIGIN}/api/admin/design-requests`,{method:"PATCH",headers:{Cookie:`__Host-weavelink_staff=${"a".repeat(64)}`,Origin:process.env.STAFF_ORIGIN,"Content-Type":"application/json","X-Design-Request-Id":id,"Idempotency-Key":crypto.randomUUID()},
 body:JSON.stringify({action:"assess",complexity:"Complex",rationale:"Redraw the logo.",fee_vnd:150000,expected_version:1})}));

test("Sales Admin and the lead's own Sales can propose a design fee with the rights the database role has",async t=>{
 for(const [capability,owner] of [["SalesAdmin",other],["Sales",mine]]){
  const calls=database(t,capability,owner),response=await assess();assert.equal(response.status,200,await response.clone().text());
  const update=calls.find(c=>c.sql.includes("set state=$2,complexity=$3"));assert.equal(update.args[1],"FeeProposed");assert.equal(update.role,"weavelink_design_admin");t.mock.restoreAll();
 }
});
test("Another Sales cannot assess the request",async t=>{
 const calls=database(t,"Sales",other);assert.equal((await assess()).status,403);assert.ok(!calls.some(c=>c.sql.startsWith("update")));
});
