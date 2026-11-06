import {test} from "node:test";
import assert from "node:assert/strict";
import {createRequire} from "node:module";
import {copilot} from "../apps/storefront/src/lib/copilot.ts";
const require=createRequire(new URL("../packages/auth/package.json",import.meta.url)),{Pool}=require("pg");
process.env.DATABASE_URL="postgresql://weavelink_web:synthetic@db.example.invalid/postgres";
process.env.STOREFRONT_ORIGIN="https://store.example.invalid";
const ids=["00000000-0000-4000-8000-000000000001","00000000-0000-4000-8000-000000000002"];
const products=ids.map(product_id=>({product_id,product_version:1,branch:"Đồng phục",facts:{name:"Synthetic",materials:[{label:"Cotton",profile:{breathability:"High"}}]}}));
const request=(b,cookie="")=>new Request(`${process.env.STOREFRONT_ORIGIN}/api/catalog/copilot`,{method:"POST",headers:{"Content-Type":"application/json",Origin:process.env.STOREFRONT_ORIGIN,Cookie:cookie},body:JSON.stringify(b)});
function db(t,rows=products,member=false){const calls=[];t.mock.method(Pool.prototype,"connect",async()=>({async query(sql,values=[]){calls.push({sql,values});
 if(sql.includes("resolve_session"))return {rows:member?[{user_id:ids[0]}]:[]};
 if(sql.includes("left join app_private.catalog_conversations"))return {rows:[{session_id:ids[0],selection:ids,exchanges:Array.from({length:5},(_,i)=>({question:`old${i}`,answer:"synthetic"})),version:2}]};
 if(sql.includes("insert into app_private.catalog_conversations"))return {rows:[{version:3}]};
 return {rows:sql.includes("as facts")?rows:[]};},release(){}}));return calls;}
test("Guest chat/advisory and malformed compare requests never call a workflow",async t=>{
 db(t);t.mock.method(globalThis,"fetch",()=>{throw new Error("Unexpected workflow execution");});
 for(const b of [{mode:"compare",product_ids:ids,question:"Hi"},{mode:"advisory",question:"polo"}])assert.equal((await copilot(request(b))).status,401);
 for(const product_ids of [[ids[0],ids[0]],ids.slice(0,1),[...ids,...ids,...ids]])assert.equal((await copilot(request({mode:"compare",product_ids}))).status,422);
});
test("Server revalidates same branch/current eligibility and handles unconfigured workflow safely",async t=>{
 t.mock.method(globalThis,"fetch",()=>{throw new Error("Unexpected workflow execution");});
 db(t,[products[0],{...products[1],branch:"Đồ bảo hộ lao động"}]);assert.equal((await copilot(request({mode:"compare",product_ids:ids}))).status,422);
 db(t,[products[0]]);assert.equal((await copilot(request({mode:"compare",product_ids:ids}))).status,404);
 delete process.env.MFG04_AI_URL;db(t);assert.equal((await copilot(request({mode:"compare",product_ids:ids}))).status,503);
});
test("Authenticated technical follow-up uses stored fields and keeps exactly five exchanges without provider execution",async t=>{
 const calls=db(t,products,true);t.mock.method(globalThis,"fetch",()=>{throw new Error("Unexpected workflow execution");});
 const r=await copilot(request({mode:"compare",product_ids:ids,question:"breathability"},"__Host-weavelink_customer="+"b".repeat(64)));
 assert.equal(r.status,200);assert.match((await r.json()).answer,/Cotton: High/);
 const history=JSON.parse(calls.find(c=>c.sql.includes("insert into app_private.catalog_conversations")).values[2]);
 assert.equal(history.length,5);assert.equal(history[0].question,"old1");assert.equal(history.at(-1).question,"breathability");
 assert.ok(calls.some(c=>c.sql.includes("expires_at<=now()")));
});
