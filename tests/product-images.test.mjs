import {test} from "node:test";
import assert from "node:assert/strict";
import sharp from "sharp";
import {createRequire} from "node:module";
import {validateImage,productImages,productImage} from "../apps/staff/src/lib/product-images.ts";
test("BR-004 actual image decoding rejects MIME mismatch, corruption and excessive size",async()=>{
 const png=await sharp({create:{width:2,height:2,channels:3,background:"white"}}).png().toBuffer();
 await assert.doesNotReject(validateImage(png,"image/png"));
 for(const [bytes,mime] of [[png,"image/jpeg"],[png.subarray(0,20),"image/png"],[Buffer.alloc(10485761),"image/png"],[Buffer.from("<svg/>"),"image/svg+xml"]])await assert.rejects(validateImage(bytes,mime),{status:422});
});

test("Signed image upload finalizes validated bytes using only Storage and rejects corrupt bytes before metadata",async t=>{
 const require=createRequire(new URL("../packages/auth/package.json",import.meta.url)),{Pool}=require("pg");
 process.env.DATABASE_URL="postgresql://weavelink_web:synthetic@db.example.invalid/postgres";
 process.env.STAFF_ORIGIN="https://staff.example.invalid";
 process.env.SUPABASE_STORAGE_URL="https://synthetic.supabase.co";
 process.env.SUPABASE_STORAGE_SECRET="sb_secret_synthetic";
 const png=await sharp({create:{width:2,height:2,channels:3,background:"white"}}).png().toBuffer();let stored=png,writes=0,network=0;
 t.mock.method(Pool.prototype,"connect",async()=>({async query(sql){if(sql.includes("insert into app_private.assets"))writes++;return {rows:sql.includes("resolve_session")?[{user_id:"synthetic",capability:"SalesAdmin"}]:[]};},release(){}}));
 t.mock.method(globalThis,"fetch",async(url,init)=>{network++;const target=new URL(url);assert.equal(target.origin,process.env.SUPABASE_STORAGE_URL);
  if(init.method==="POST")return Response.json({url:target.pathname.replace("/storage/v1","")+"?token=synthetic"});
  return new Response(new Uint8Array(stored));
 });
 const send=body=>productImages(new Request("https://staff.example.invalid/api/admin/products/images",{method:"POST",headers:{Origin:process.env.STAFF_ORIGIN,Cookie:"__Host-weavelink_staff="+"a".repeat(64),"Content-Type":"application/json"},body:JSON.stringify(body)}));
 const start=await send({action:"start",files:[{mime:"image/png",size:png.length}]});assert.equal(start.status,200);
 const {uploads}=await start.json();const finish={action:"finish",tickets:uploads.map(u=>u.ticket)};
 stored=Buffer.alloc(png.length);assert.equal((await send(finish)).status,422);assert.equal(writes,0);
 stored=png;const complete=await send(finish);assert.equal(complete.status,200);assert.equal((await complete.json()).images.length,1);assert.equal(writes,1);assert.equal(network,3);
});
test("Image upload requires same-origin Sales Admin authentication before network access",async()=>{
 process.env.STAFF_ORIGIN="https://staff.example.invalid";
 const r=await productImages(new Request("https://staff.example.invalid/api/admin/products/images",{method:"POST",headers:{Origin:process.env.STAFF_ORIGIN,"Content-Type":"application/json"},body:JSON.stringify({action:"start",files:[]})}));
 assert.equal(r.status,401);
});
test("Sales opens only images of Published products and cannot use the Sales Admin image route",async t=>{
 const require=createRequire(new URL("../packages/auth/package.json",import.meta.url)),{Pool}=require("pg");
 process.env.DATABASE_URL="postgresql://weavelink_web:synthetic@db.example.invalid/postgres";
 const calls=[];
 t.mock.method(Pool.prototype,"connect",async()=>({async query(sql){calls.push(sql);return {rows:sql.includes("resolve_session")?[{user_id:"synthetic",capability:"Sales"}]:[]};},release(){}}));
 const request=new Request("https://staff.example.invalid/api/consultant/products/images/x",{headers:{Cookie:"__Host-weavelink_staff="+"a".repeat(64)}}),id=crypto.randomUUID();
 assert.equal((await productImage(request,id)).status,403);assert.ok(!calls.some(s=>s.includes("app_private.assets")));
 assert.equal((await productImage(request,id,true)).status,404);
 const sql=calls.find(s=>s.includes("app_private.assets"));assert.equal(sql.match(/p\.status='Published'/g).length,2);
});
