import assert from "node:assert/strict";
import {readFile,readdir} from "node:fs/promises";
import {createHash} from "node:crypto";
process.loadEnvFile(new URL("../.env",import.meta.url));
const staff=process.env.STAFF_ORIGIN,store=process.env.STOREFRONT_ORIGIN;
for(const origin of [staff,store])assert.ok(["localhost","127.0.0.1"].includes(new URL(origin).hostname),"Use explicit local review origins.");
assert.equal(process.env.SUPABASE_STORAGE_URL,"https://teuzimpjbapkmovepmlc.supabase.co","Use development Storage only.");
let cookie="",fixture,stage="sign-in";
const evidence={storage:false,publication:false,visibility:false,ai_requested:false,ai:false};
const send=(path,body)=>fetch(`${staff}${path}`,{method:body===undefined?"GET":"POST",headers:{Origin:staff,"Content-Type":"application/json",...(cookie?{Cookie:cookie}:{})},...(body===undefined?{}:{body:JSON.stringify(body)}),signal:AbortSignal.timeout(20000)});
const read=async r=>{const b=await r.json();assert.equal(r.status,200,`${stage}: ${r.status} ${b.error?.code??"unexpected response"}`);return b;};
const mutation=async(action,model,product)=>read(await send(`/api/admin/products/${fixture}`,{key:crypto.randomUUID(),action,expected_version:model.version,confirmed:true,...(product?{product}:{})}));
try{
 const login=await send("/api/auth/login",{email:"demo.user01@example.invalid",password:process.env.DEMO_STAFF_PASSWORD});assert.equal(login.status,200,"Synthetic Staff sign-in failed");cookie=login.headers.get("set-cookie").split(";")[0];
 stage="image constraints";
 assert.equal((await send("/api/admin/products/images",{action:"start",files:[{mime:"image/png",size:10485761}]})).status,422);
 const directory=new URL("../apps/storefront/demo-assets/",import.meta.url),file=(await readdir(directory)).find(f=>f.endsWith(".png"));assert.ok(file);
 const bytes=await readFile(new URL(file,directory));
 stage="signed upload";
 const started=await read(await send("/api/admin/products/images",{action:"start",files:[{mime:"image/png",size:bytes.length}]}));assert.equal(started.uploads.length,1);
 const upload=started.uploads[0];assert.equal(new URL(upload.url).origin,process.env.SUPABASE_STORAGE_URL);
 const transfer=await fetch(upload.url,{method:"PUT",headers:{"Content-Type":"image/png","x-upsert":"false"},body:new Uint8Array(bytes),signal:AbortSignal.timeout(20000)});assert.ok(transfer.ok,`Storage transfer: ${transfer.status}`);
 stage="image finalization";
 const complete=await read(await send("/api/admin/products/images",{action:"finish",tickets:[upload.ticket]}));assert.equal(complete.images.length,1);const asset=complete.images[0].id;
 const privateImage=await fetch(`${process.env.SUPABASE_STORAGE_URL}/storage/v1/object/public/${complete.images[0].label}`);assert.notEqual(privateImage.status,200,"Bucket became public");
 evidence.storage=true;console.log("PASS actual private Storage signed upload and image finalization.");
 stage="product creation";
 const source=await read(await send("/api/admin/products/5c164018-f3c8-5a17-a8ac-71770c0d0e75"));
 const product={...source.product,name:"Storage integration demo",sku:`DEMO-STORAGE-${crypto.randomUUID()}`,image_asset_ids:[asset]};
 const created=await read(await send("/api/admin/products",{key:crypto.randomUUID(),action:"save",product}));fixture=created.id;evidence.product_id=fixture;evidence.asset_id=asset;
 assert.equal((await fetch(`${store}/api/catalog/${fixture}`)).status,404);
 let model=await read(await send(`/api/admin/products/${fixture}`));await mutation("publish",model);
 stage="public image delivery";
 assert.equal((await fetch(`${store}/api/catalog/${fixture}`)).status,200);
 const delivered=await fetch(`${store}/api/catalog/images/${asset}`);assert.equal(delivered.status,200);assert.equal(delivered.headers.get("content-type"),"image/png");
 assert.equal(createHash("sha256").update(Buffer.from(await delivered.arrayBuffer())).digest("hex"),createHash("sha256").update(bytes).digest("hex"));evidence.publication=true;
 model=await read(await send(`/api/admin/products/${fixture}`));await mutation("hide",model);
 assert.equal((await fetch(`${store}/api/catalog/${fixture}`)).status,404);assert.equal((await fetch(`${store}/api/catalog/images/${asset}`)).status,404);evidence.visibility=true;
 console.log("PASS actual Staff Draft → Published → Hidden with matching Storefront image bytes and immediate 404 after hiding.");
 if(process.env.MFG04_RUN_AI==="1"){
  stage="one authenticated n8n application request";
  assert.equal(new URL(process.env.MFG04_AI_URL).origin,"https://group-2-new.app.n8n.cloud");assert.ok(Number(process.env.MFG04_AI_REQUEST_BUDGET)>0);
  evidence.ai_requested=true;
  const response=await fetch(`${store}/api/catalog/copilot`,{method:"POST",headers:{Origin:store,"Content-Type":"application/json"},body:JSON.stringify({mode:"compare",product_ids:["5c164018-f3c8-5a17-a8ac-71770c0d0e75","35f37346-e794-57d5-b077-84d35fa8d11f"],question:""}),signal:AbortSignal.timeout(45000)});
  const answer=await read(response);assert.equal(answer.contract_version,1);assert.equal(answer.products.length,2);assert.ok(answer.answer.trim());assert.ok(answer.evidence.length);evidence.ai=true;
  console.log("PASS one real application → authenticated production n8n → validated comparison response.");
 }
}catch(error){console.error(`FAIL ${stage}: ${error.message}`);process.exitCode=1;}
finally{
 if(fixture){stage="fixture archival";try{const model=await read(await send(`/api/admin/products/${fixture}`));await mutation(model.status==="Draft"?"delete":"archive",model);}catch{console.error("Fixture cleanup needs review; existing catalogue products were not changed.");process.exitCode=1;}}
 if(cookie){try{await send("/api/auth/logout",{});}catch{console.error("Test session cleanup needs review.");process.exitCode=1;}}
 console.log(JSON.stringify(evidence));
}
