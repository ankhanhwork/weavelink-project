import {test} from "node:test";
import assert from "node:assert/strict";
import {createRequire} from "node:module";
import {gallery,readDesign,readDesignVersionImage,saveDesign,workspace} from "../apps/storefront/src/lib/design-server.ts";
import {ticket} from "../apps/storefront/src/lib/design-upload.ts";
const require=createRequire(new URL("../packages/auth/package.json",import.meta.url)),{Pool}=require("pg");
process.env.DATABASE_URL="postgresql://weavelink_web:synthetic@db.example.invalid/postgres";
process.env.STOREFRONT_ORIGIN="https://store.example.invalid";
const actor=crypto.randomUUID(),product=crypto.randomUUID(),productVersion=crypto.randomUUID(),method=crypto.randomUUID(),asset=crypto.randomUUID(),design=crypto.randomUUID();
const cookie="__Host-weavelink_customer="+"a".repeat(64);
const config={color:"Black",material:"Cotton",print_method:method,placements:[{asset_id:asset,side:"Front",x_mm:0,y_mm:0,width_mm:70,height_mm:90,processing_method:"Original"}]};
const body={product_id:product,product_version_id:productVersion,expected_version:0,configuration:config};
const req=(body,path="/api/designs",session=cookie,key=crypto.randomUUID(),origin=process.env.STOREFRONT_ORIGIN)=>new Request(`${process.env.STOREFRONT_ORIGIN}${path}`,{method:body?"POST":"GET",headers:{Cookie:session,Origin:origin,"Content-Type":"application/json","Idempotency-Key":key},...(body?{body:JSON.stringify(body)}:{})});
function database(t,overrides={}){
 const calls=[];
 t.mock.method(Pool.prototype,"connect",async()=>({async query(sql,args){
  calls.push({sql,args});
  const result=overrides.query?.(sql,args);if(result!==undefined)return {rows:result};
  if(sql.includes("resolve_session"))return {rows:[{user_id:actor,capability:"Customer"}]};
  if(sql.includes("for share of p"))return {rows:[{product_id:product,product_version_id:productVersion,version:1,name:"Synthetic"}]};
  if(sql.includes("as colors"))return {rows:[{colors:["Black"],materials:["Cotton"],methods:[{id:method,name:"Print",compatible_materials:["Cotton"],incompatible_materials:[],sides:["Front"]}],sizes:["M"],areas:[{size:"M",side:"Front",width_mm:300,height_mm:400,origin_x_mm:0,origin_y_mm:0}],templates:[]}]};
  if(sql.startsWith("select asset_id"))return {rows:[{asset_id:asset}]};
  if(sql.includes("count(*)"))return {rows:[{total:0}]};
  return {rows:[]};
 },release(){}}));
 return calls;
}
test("Design endpoints reject guest, wrong portal, revoked sessions and foreign origins before writer access",async t=>{
 const calls=database(t,{query:sql=>sql.includes("resolve_session")?[]:undefined});
 for(const session of ["","__Host-weavelink_staff="+"a".repeat(64),cookie])assert.equal((await saveDesign(req(body,"/api/designs",session))).status,401);
 assert.equal((await saveDesign(req(body,"/api/designs",cookie,crypto.randomUUID(),"https://foreign.invalid"))).status,403);
 assert.equal((await workspace(req(null,`/api/designs/workspace?product_id=${product}`,""))).status,401);
 assert.equal((await gallery(req(null,"/api/designs",""))).status,401);
 assert.ok(!calls.some(c=>c.sql.includes("set local role weavelink_design")));
});
test("Immutable save derives ownership, serializes retry, locks current product and writes a new version/placements in one transaction",async t=>{
 const calls=database(t),response=await saveDesign(req(body));assert.equal(response.status,200);
 const saved=await response.json();assert.equal(saved.version,1);assert.equal(saved.product_version_id,productVersion);assert.equal(saved.source_design_request_id,null);
 const insert=calls.find(c=>c.sql.startsWith("insert into app_private.designs"));assert.equal(insert.args[1],actor);
 assert.ok(calls.findIndex(c=>c.sql.includes("pg_advisory_xact_lock"))<calls.findIndex(c=>c.sql.includes("for share of p")));
 assert.ok(calls.some(c=>c.sql.startsWith("insert into app_private.design_placements")));
 assert.equal(calls.at(-1).sql,"commit");
});
test("Stale rules, foreign assets, forged ownership and invalid bounds persist no design",async t=>{
 const calls=database(t,{query:sql=>sql.startsWith("select asset_id")?[]:undefined});
 for(const candidate of [{...body,product_version_id:crypto.randomUUID()},{...body,customer_id:actor},{...body,configuration:{...config,placements:[{...config.placements[0],x_mm:299}]}},body]){
  const response=await saveDesign(req(candidate));assert.ok([409,422].includes(response.status));
 }
 assert.ok(!calls.some(c=>c.sql.startsWith("insert into app_private.designs")));
 assert.equal(calls.at(-1).sql,"rollback");
});
test("Replay returns exact committed IDs before checking changed product; a changed retry is 409",async t=>{
 let same=true;const result={design_id:design,design_version_id:crypto.randomUUID(),version:1};
 const calls=database(t,{query:sql=>sql.includes("select payload=")?[{same,result}]:undefined});
 assert.deepEqual(await (await saveDesign(req(body))).json(),result);
 same=false;assert.equal((await saveDesign(req(body))).status,409);
 assert.ok(!calls.some(c=>c.sql.includes("for share of p")||c.sql.startsWith("insert into")));
});
test("Editing uses locked expected design version and cannot clear assisted provenance",async t=>{
 let current=2,source=null,versionSource="CustomerUploaded";const calls=database(t,{query:sql=>sql.startsWith("select product_id,current_version")?[{product_id:product,current_version:current,source_design_request_id:source,source:versionSource}]:undefined});
 assert.equal((await saveDesign(req({...body,design_id:design,expected_version:1}))).status,409);
 source=crypto.randomUUID();assert.equal((await saveDesign(req({...body,design_id:design,expected_version:2}))).status,422);
 source=null;versionSource="CustomerProvidedImport";assert.equal((await saveDesign(req({...body,design_id:design,expected_version:2}))).status,422);
 versionSource="CustomerUploaded";const saved=await (await saveDesign(req({...body,design_id:design,expected_version:2}))).json();assert.equal(saved.version,3);
 assert.ok(calls.some(c=>c.sql.includes("for update")));assert.ok(!calls.some(c=>/update app_private.design_versions|delete from/.test(c.sql)));
});
test("Empty gallery pages succeed; unavailable Requested is distinct; owner reads hide foreign IDs and invalid versions",async t=>{
 const calls=database(t);
 const empty=await gallery(req(null,"/api/designs?tab=saved&page=20"));assert.equal(empty.status,200);assert.equal((await empty.json()).total,0);
 assert.equal((await gallery(req(null,"/api/designs?tab=requested"))).status,404);
 assert.equal((await gallery(req(null,"/api/designs?page=-1"))).status,422);
 assert.equal((await gallery(req(null,"/api/designs?role=Admin"))).status,422);
 assert.equal((await gallery(req(null,"/api/designs?page_size=50"))).status,200);
 assert.equal((await gallery(req(null,"/api/designs?page_size=13"))).status,422);
 assert.equal((await gallery(req(null,"/api/designs?status=Updated"))).status,200);
 const filtered=calls.findLast(c=>c.sql.includes("limit $5 offset $4"));assert.deepEqual(filtered.args.slice(2),["Updated",0,20]);
 assert.equal((await gallery(req(null,"/api/designs?status=Draft"))).status,422);
 assert.equal((await readDesign(req(null),design)).status,404);
 assert.equal((await readDesign(req(null,"/api/designs?version=bad"),design)).status,422);
 assert.ok(calls.some(c=>c.sql.includes("d.customer_id=$2")&&c.args[1]===actor));
});
test("Customer design detail projects only version-bound feedback and staff replies",async t=>{
 const versionId=crypto.randomUUID(),feedback={decision:"RevisionRequested",change_request_text:"Move the artwork toward the center."},reply={staff_reply_id:crypto.randomUUID(),reply_text:"We will center it in the next version."};
 const calls=database(t,{query:sql=>sql.includes("select d.design_id,d.product_id,d.current_version")?[{design_id:design,product_id:product,current_version:2,status:"ProofDelivered",source_design_request_id:null,design_version_id:versionId,product_version_id:productVersion,configuration_json:{},version:2,source:"DonyTechnicalAdjustment",review_state:"SharedForReview",change_note:"Center the artwork"}]:sql.includes("from app_private.design_placements")?[]:sql.includes("from app_private.design_versions v where v.design_id")?[{design_version_id:versionId,version:2,source:"DonyTechnicalAdjustment",review_state:"SharedForReview",feedback,replies:[reply]}]:undefined});
 const result=await readDesign(req(null,`/api/designs/${design}`),design);assert.equal(result.status,200);const data=await result.json();assert.deepEqual(data.versions[0].feedback,feedback);assert.deepEqual(data.versions[0].replies,[reply]);
 const projection=calls.find(c=>c.sql.includes("from app_private.design_versions v where v.design_id"));assert.match(projection.sql,/app_private\.design_feedback/);assert.match(projection.sql,/app_private\.staff_replies/);
});
test("Customer artwork reads allow only safe assets attached to shared Dony versions",async t=>{
 process.env.SUPABASE_STORAGE_URL="https://synthetic.supabase.co";process.env.SUPABASE_STORAGE_SECRET="synthetic-test-only";
 const versionId=crypto.randomUUID(),calls=database(t,{query:sql=>sql.includes("select a.storage_key")?[{storage_key:`design-images/${asset}.png`,size_bytes:4,mime_type:"PNG"}]:undefined});
 t.mock.method(globalThis,"fetch",async()=>new Response(Uint8Array.from([137,80,78,71])));
 const result=await readDesignVersionImage(req(null,`/api/designs/${design}/versions/${versionId}/images/${asset}`),design,versionId,asset);
 assert.equal(result.status,200);assert.equal(result.headers.get("Content-Type"),"image/png");
 assert.match(calls.find(c=>c.sql.includes("select a.storage_key")).sql,/v\.source in \('DonyDesign','DonyTechnicalAdjustment'\)/);
});
test("Stale rules are rejected before scanning; Safe metadata and design writes roll back together on commit failure",async t=>{
 process.env.SUPABASE_STORAGE_URL="https://synthetic.supabase.co";process.env.SUPABASE_STORAGE_SECRET="synthetic-test-only";
 const sharp=createRequire(new URL("../apps/storefront/package.json",import.meta.url))("sharp");
 const bytes=await sharp({create:{width:2,height:2,channels:4,background:"transparent"}}).png().toBuffer();
 const upload=ticket({id:asset,actor,mime:"image/png",size:bytes.length,key:`design-images/${asset}.png`,expires:Date.now()+60000});
 let fetches=0; t.mock.method(globalThis,"fetch",async()=>{fetches++;return new Response(bytes);});
 const calls=database(t,{query:sql=>{if(sql==="commit")throw new Error("Synthetic commit failure");}});
 assert.equal((await saveDesign(req({...body,product_version_id:crypto.randomUUID(),upload_tickets:[upload]}))).status,409);assert.equal(fetches,0);
 const response=await saveDesign(req({...body,upload_tickets:[upload]}));assert.equal(response.status,503);
 assert.equal(fetches,1);assert.ok(calls.some(c=>c.sql.startsWith("insert into app_private.assets")));assert.ok(calls.some(c=>c.sql.startsWith("insert into app_private.designs")));
 assert.equal(calls.at(-1).sql,"rollback");
 assert.ok(calls.findIndex(c=>c.sql.startsWith("insert into app_private.assets"))<calls.findIndex(c=>c.sql.startsWith("insert into app_private.designs")));
});
test("Processed save checks and snapshots the exact original; foreign originals leave no design",async t=>{
 const original=crypto.randomUUID();let visible=false;
 const calls=database(t,{query:(sql,args)=>sql.startsWith("select asset_id")&&args[0]===original?(visible?[{asset_id:original}]:[]):undefined});
 const candidate={...body,configuration:{...config,placements:[{...config.placements[0],processing_method:"SolidBackgroundRemoval",original_asset_id:original}]}};
 assert.equal((await saveDesign(req(candidate))).status,422);
 assert.ok(!calls.some(c=>c.sql.startsWith("insert into app_private.designs")));
 visible=true;assert.equal((await saveDesign(req(candidate))).status,200);
 const saved=calls.find(c=>c.sql.startsWith("insert into app_private.design_placements"));
 assert.equal(saved.args[2],original);
 assert.match(saved.sql,/original_asset_id/);
});
