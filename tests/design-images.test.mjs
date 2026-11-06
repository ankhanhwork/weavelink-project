import {test} from "node:test";
import assert from "node:assert/strict";
import {createRequire} from "node:module";
import {designImages,designImage} from "../apps/storefront/src/lib/design-images.ts";
import {scanArtwork,registerUploads} from "../apps/storefront/src/lib/design-upload.ts";
const require=createRequire(new URL("../packages/auth/package.json",import.meta.url)),{Pool}=require("pg");
const sharp=createRequire(new URL("../apps/storefront/package.json",import.meta.url))("sharp");
process.env.DATABASE_URL="postgresql://weavelink_web:synthetic@db.example.invalid/postgres";
process.env.STOREFRONT_ORIGIN="https://store.example.invalid";
process.env.SUPABASE_STORAGE_URL="https://synthetic.supabase.co";
process.env.SUPABASE_STORAGE_SECRET="synthetic-test-only";
const actor=crypto.randomUUID(),cookie="__Host-weavelink_customer="+"a".repeat(64);
function req(body){return new Request(`${process.env.STOREFRONT_ORIGIN}/api/designs/images`,{method:"POST",headers:{Cookie:cookie,Origin:process.env.STOREFRONT_ORIGIN,"Content-Type":"application/json"},body:JSON.stringify(body)});}
test("Artwork scanning decodes real pixels, rejects mislabeled/corrupt/oversized images and accepts transparency",async()=>{
 const png=await sharp({create:{width:3,height:3,channels:4,background:{r:1,g:2,b:3,alpha:0}}}).png().toBuffer();
 await scanArtwork(png,"image/png");
 await assert.rejects(scanArtwork(png,"image/jpeg"),{code:"INVALID_IMAGE"});
 await assert.rejects(scanArtwork(Buffer.from("<svg/>"),"image/png"));
 await assert.rejects(scanArtwork(Buffer.alloc(10485761),"image/png"));
 const enormous=await sharp({create:{width:4001,height:4000,channels:3,background:"white"}}).png().toBuffer();
 await assert.rejects(scanArtwork(enormous,"image/png"));
});
test("Private signed uploads bind the owner; forged tickets fail before Safe metadata; all files scan before any insert",async t=>{
 const png=await sharp({create:{width:2,height:2,channels:4,background:"transparent"}}).png().toBuffer();
 const calls=[];let identity=actor,corrupt=false,fetches=0,reads=0;
 t.mock.method(Pool.prototype,"connect",async()=>({async query(sql,args){calls.push({sql,args});return {rows:sql.includes("resolve_session")?[{user_id:identity,capability:"Customer"}]:[]};},release(){}}));
 t.mock.method(globalThis,"fetch",async(url)=>{fetches++;if(url.includes("/upload/sign/"))return Response.json({url:new URL(url).pathname.replace("/storage/v1","")+"?token=synthetic"});reads++;return new Response(corrupt&&reads%2===0?Buffer.alloc(png.length):png);});
 const start=await designImages(req({action:"start",files:Array(2).fill({mime:"image/png",size:png.length})}));assert.equal(start.status,200);
 const {uploads}=await start.json();
 const client={async query(sql,args){calls.push({sql,args});return {rows:[]};}};
 const register=()=>registerUploads(client,identity,uploads.map(u=>u.ticket),uploads.map(u=>u.id));
 const before=fetches;await assert.rejects(registerUploads(client,actor,[uploads[0].ticket+"x"],uploads.map(u=>u.id)),{code:"INVALID_UPLOAD"});assert.equal(fetches,before);
 identity=crypto.randomUUID();await assert.rejects(register(),{code:"INVALID_UPLOAD"});assert.equal(fetches,before);
 identity=actor;corrupt=true;await assert.rejects(register(),{code:"INVALID_IMAGE"});assert.ok(!calls.some(c=>c.sql.startsWith("insert into app_private.assets")));
 corrupt=false;await register();assert.ok(calls.some(c=>c.sql.startsWith("insert into app_private.assets")&&c.args[1]===actor));
 assert.equal((await designImages(req({action:"finish",tickets:uploads.map(u=>u.ticket)}))).status,422);
 assert.equal((await designImages(req({action:"start",files:Array(6).fill({mime:"image/png",size:1})}))).status,422);
 const count=fetches;assert.equal((await designImage(new Request(process.env.STOREFRONT_ORIGIN,{headers:{Cookie:cookie}}),crypto.randomUUID())).status,404);assert.equal(fetches,count);
});
