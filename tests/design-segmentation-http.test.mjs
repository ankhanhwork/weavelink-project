import {test} from "node:test";
import assert from "node:assert/strict";
import {createRequire} from "node:module";
import {segmentArtwork} from "../apps/storefront/src/lib/design-segmentation.ts";
const require=createRequire(new URL("../packages/auth/package.json",import.meta.url)),{Pool}=require("pg");
const sharp=createRequire(new URL("../apps/storefront/package.json",import.meta.url))("sharp");
process.env.DATABASE_URL="postgresql://weavelink_web:synthetic@db.example.invalid/postgres";
process.env.STOREFRONT_ORIGIN="https://store.example.invalid";
const cookie="__Host-weavelink_customer="+"a".repeat(64);
const req=(body,{origin=process.env.STOREFRONT_ORIGIN,type="image/png",auth=true}={})=>new Request(`${process.env.STOREFRONT_ORIGIN}/api/designs/segment`,{method:"POST",headers:{...(auth?{Cookie:cookie}:{}),Origin:origin,"Content-Type":type},body});
const png=(w,h)=>sharp({create:{width:w,height:h,channels:4,background:{r:255,g:255,b:255,alpha:1}}}).png().toBuffer();
function db(t,{customer=true,used=0}={}){
 const calls=[];
 t.mock.method(Pool.prototype,"connect",async()=>({release(){},async query(sql,args){calls.push({sql,args});
  if(sql.includes("resolve_session"))return {rows:customer?[{user_id:crypto.randomUUID(),capability:"Customer"}]:[]};
  if(sql.includes("select used from"))return {rows:[{used}]};
  if(sql.includes("count(*)::integer as n"))return {rows:[{n:0}]};
  return {rows:[]};}}));
 return calls;
}
test("S21 segmentation rejects foreign origin, signed-out users, non-PNG and unsupported sizes before any provider call",async t=>{
 const fetchMock=t.mock.method(globalThis,"fetch",async()=>{throw Error("unexpected provider call")});
 process.env.MFG05_SEGMENT_URL="https://n8n.example.invalid/webhook/s";process.env.MFG05_SEGMENT_SECRET="synthetic";process.env.MFG05_SEGMENT_REQUEST_BUDGET="5";
 const good=await png(1024,1024);
 assert.equal((await segmentArtwork(req(good,{origin:"https://evil.example"}))).status,403);
 db(t,{customer:false});assert.equal((await segmentArtwork(req(good))).status,401);
 t.mock.restoreAll();t.mock.method(globalThis,"fetch",async()=>{throw Error("unexpected provider call")});db(t);
 assert.equal((await segmentArtwork(req(good,{type:"image/jpeg"}))).status,415);
 assert.equal((await segmentArtwork(req(await png(800,600)))).status,422);
 assert.equal((await segmentArtwork(req(Buffer.alloc(4194305)))).status,413);
 assert.equal(fetchMock.mock.callCount(),0);
});
test("S21 segmentation honours the durable allowance and returns only a validated same-size PNG",async t=>{
 process.env.MFG05_SEGMENT_URL="https://n8n.example.invalid/webhook/s";process.env.MFG05_SEGMENT_SECRET="synthetic";
 const input=await png(1536,1024),output=await png(1536,1024);
 process.env.MFG05_SEGMENT_REQUEST_BUDGET="0";db(t);
 assert.equal((await segmentArtwork(req(input))).status,429);
 process.env.MFG05_SEGMENT_REQUEST_BUDGET="5";t.mock.restoreAll();const calls=db(t);
 let sent;t.mock.method(globalThis,"fetch",async(url,init)=>{sent=init;return Response.json({contract_version:1,mime:"image/png",image_base64:output.toString("base64")});});
 const ok=await segmentArtwork(req(input));assert.equal(ok.status,200);assert.equal(ok.headers.get("content-type"),"image/png");
 assert.deepEqual(Buffer.from(await ok.arrayBuffer()),output);assert.equal(sent.headers["X-WeaveLink-Secret"],"synthetic");assert.equal(JSON.parse(sent.body).size,"1536x1024");
 assert.ok(calls.some(c=>c.sql.includes("catalog_ai_leases")&&c.sql.startsWith("delete from app_private.catalog_ai_leases where request_id")),"lease released");
 t.mock.restoreAll();db(t);t.mock.method(globalThis,"fetch",async()=>Response.json({contract_version:1,image_base64:(await png(1024,1024)).toString("base64")}));
 assert.equal((await segmentArtwork(req(input))).status,503);
 delete process.env.MFG05_SEGMENT_URL;assert.equal((await segmentArtwork(req(input))).status,503);
});
