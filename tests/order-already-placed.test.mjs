import {test} from "node:test";
import assert from "node:assert/strict";
import {createRequire} from "node:module";
import {createOrder,readOrderQuote} from "../apps/storefront/src/lib/orders.ts";

// BUG-42: the answer to Place order was lost, but the order exists.
const {Pool}=createRequire(new URL("../packages/auth/package.json",import.meta.url))("pg");
process.env.DATABASE_URL="postgresql://weavelink_web:synthetic@db.example.invalid/postgres";process.env.STOREFRONT_ORIGIN="https://shop.example.invalid";
const actor="8a406b9e-570d-56f2-b283-a17f635ac846",quoteId="a891a766-f811-41c4-b2b0-14b5a00cc553",order={order_id:"b891a766-f811-41c4-b2b0-14b5a00cc553",order_number:"SO-2026-0001"};
const headers={Cookie:`__Host-weavelink_customer=${"a".repeat(64)}`,Origin:process.env.STOREFRONT_ORIGIN,"Content-Type":"application/json"};
const place=()=>createOrder(new Request(`${process.env.STOREFRONT_ORIGIN}/api/orders`,{method:"POST",headers:{...headers,"Idempotency-Key":crypto.randomUUID()},body:JSON.stringify({quote_id:quoteId})}));
function mock(t,{consumed=true,found=true}={}){
 const calls=[],quote={quote_id:quoteId,customer_id:actor,consumed_at:consumed?new Date():null,expires_at:new Date(Date.now()-1000),quote_purpose:"Initial",request_json:{}};
 t.mock.method(Pool.prototype,"connect",async()=>({release(){},async query(sql,args=[]){calls.push({sql,args});
  if(sql.includes("resolve_session"))return {rows:[{user_id:actor,capability:"Customer"}]};
  if(sql.startsWith("select full_name,email"))return {rows:[{full_name:"Synthetic",email:"customer@example.invalid"}]};
  if(sql.includes("join app_private.orders o"))return {rows:found?[order]:[]};
  if(sql.includes("from app_private.order_quotes where quote_id=$1")&&!sql.includes("design_id' id"))return {rows:[quote]};
  return {rows:[],rowCount:0};}}));
 return calls;
}
test("Placing or reopening a used quote names the order that was created from it",async t=>{
 const calls=mock(t);
 for(const response of [await place(),await readOrderQuote(new Request(`${process.env.STOREFRONT_ORIGIN}/api/orders/quote/${quoteId}`,{headers}),quoteId)]){
  const {error}=await response.json();
  assert.equal(response.status,409);assert.equal(error.code,"ORDER_ALREADY_PLACED");assert.deepEqual(error.fields??error.field_errors,order);
 }
 const lookup=calls.find(c=>c.sql.includes("join app_private.orders o"));
 assert.deepEqual(lookup.args,[quoteId,actor]);assert.match(lookup.sql,/o\.customer_id=q\.customer_id/);
 assert.ok(!calls.some(c=>c.sql.startsWith("insert into app_private.orders")));
});
test("An expired quote without an order still asks for a new quote",async t=>{
 mock(t,{consumed:false});const r=await place();
 assert.equal(r.status,409);assert.equal((await r.json()).error.code,"QUOTE_UNAVAILABLE");
});
