import {test} from "node:test";
import assert from "node:assert/strict";
import {createRequire} from "node:module";
import {quoteRequests} from "../apps/staff/src/lib/quote-requests.ts";

// MFG-08 FR-011: large-order quote requests on the pipeline; only the Sales Admin prices them.
const {Pool}=createRequire(new URL("../packages/auth/package.json",import.meta.url))("pg");
process.env.DATABASE_URL="postgresql://weavelink_web:synthetic@db.example.invalid/postgres";process.env.STAFF_ORIGIN="https://staff.example.invalid";
const id="00000000-0000-4000-8000-000000000021";
const request=(method,{body,query="",cookie=true,origin=process.env.STAFF_ORIGIN}={})=>new Request(`${process.env.STAFF_ORIGIN}/api/sales/quote-requests${query}`,{method,headers:{Origin:origin,"Content-Type":"application/json",...(cookie?{Cookie:`__Host-weavelink_staff=${"b".repeat(64)}`}:{})},...(body?{body:JSON.stringify(body)}:{})});
function mock(t,{code}={}){const calls=[];t.mock.method(Pool.prototype,"connect",async()=>({release(){},async query(sql,values=[]){calls.push({sql,values});if(!sql.includes("app_private.s"))return {rows:[]};if(code)throw Object.assign(new Error("db"),{code});return {rows:[{result:{can_price:true,requests:[]}}]};}}));return calls;}
const used=(calls,name)=>calls.filter(c=>c.sql.includes(name));

test("The list and one lead's quote history read through the signed-in staff session",async t=>{
 const calls=mock(t);
 assert.equal((await quoteRequests(request("GET"))).status,200);assert.equal(used(calls,"staff_quote_requests").length,1);
 assert.equal((await quoteRequests(request("GET",{query:`?lead=${id}`}))).status,200);assert.equal(used(calls,"sales_quote_history")[0].values[1],id);
 assert.match(calls.find(c=>c.values[0])?.values[0],/^[a-f0-9]{64}$/);
});
test("Pricing passes the request and the whole-VND total to the database rule",async t=>{
 const calls=mock(t),r=await quoteRequests(request("POST",{body:{quote_request_id:id,total_vnd:45_000_000}}));
 assert.equal(r.status,200);assert.deepEqual(used(calls,"staff_price_quote")[0].values.slice(1),[id,45_000_000]);
});
test("Signed-out, cross-origin and malformed requests never reach the database",async t=>{
 const calls=mock(t);
 assert.equal((await quoteRequests(request("GET",{cookie:false}))).status,401);
 assert.equal((await quoteRequests(request("POST",{origin:"https://other.example.invalid",body:{quote_request_id:id,total_vnd:1_000_000}}))).status,403);
 for(const body of [{quote_request_id:"x",total_vnd:1_000_000},{quote_request_id:id,total_vnd:1.5},{quote_request_id:id,total_vnd:"1000000"}])assert.equal((await quoteRequests(request("POST",{body}))).status,422);
 assert.equal((await quoteRequests(request("GET",{query:"?lead=x"}))).status,422);
 assert.equal(calls.length,0);
});
test("Database refusals become clear answers",async t=>{
 for(const [code,status,name] of [["42501",403,"FORBIDDEN"],["22023",422,"INVALID_PRICE"],["23514",409,"ALREADY_ORDERED"],["P0002",404,"NOT_FOUND"],["28000",401,"AUTHENTICATION_REQUIRED"],["XX000",503,"QUOTE_UNAVAILABLE"]]){
  mock(t,{code});const r=await quoteRequests(request("POST",{body:{quote_request_id:id,total_vnd:1_000_000}}));
  assert.equal(r.status,status);assert.equal((await r.json()).error.code,name);t.mock.restoreAll();
 }
});
