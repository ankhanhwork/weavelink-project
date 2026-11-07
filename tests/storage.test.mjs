import {test} from "node:test";
import assert from "node:assert/strict";
import {storageRequest,writeContractPdf,readContractPdf,signedContractPdfUrl} from "../packages/auth/src/storage.ts";

test("Storage uses apikey for new secret keys and preserves legacy JWT compatibility",async t=>{
 const previous={url:process.env.SUPABASE_STORAGE_URL,key:process.env.SUPABASE_STORAGE_SECRET,fetch:globalThis.fetch};
 t.after(()=>{globalThis.fetch=previous.fetch;for(const [k,v] of [["SUPABASE_STORAGE_URL",previous.url],["SUPABASE_STORAGE_SECRET",previous.key]]){if(v===undefined)delete process.env[k];else process.env[k]=v;}});
 process.env.SUPABASE_STORAGE_URL="https://synthetic.supabase.co";
 for(const key of ["sb_secret_synthetic","synthetic-legacy-jwt"]){
  process.env.SUPABASE_STORAGE_SECRET=key;
  globalThis.fetch=async(url,init)=>{assert.equal(url,"https://synthetic.supabase.co/storage/v1/bucket");assert.equal(init.headers.get("apikey"),key);assert.equal(init.headers.get("Authorization"),key.startsWith("sb_secret_")?null:`Bearer ${key}`);assert.equal(init.headers.get("Content-Type"),"application/json");assert.equal(init.redirect,"error");return new Response("{}");};
  await storageRequest("/bucket",{headers:new Headers({"Content-Type":"application/json"})});
 }
});

test("private contract PDFs use validated immutable keys and signed five-minute downloads",async t=>{
 const previous={url:process.env.SUPABASE_STORAGE_URL,key:process.env.SUPABASE_STORAGE_SECRET,fetch:globalThis.fetch};
 t.after(()=>{globalThis.fetch=previous.fetch;for(const [k,v] of [["SUPABASE_STORAGE_URL",previous.url],["SUPABASE_STORAGE_SECRET",previous.key]]){if(v===undefined)delete process.env[k];else process.env[k]=v;}});
 process.env.SUPABASE_STORAGE_URL="https://synthetic.supabase.co";process.env.SUPABASE_STORAGE_SECRET="sb_secret_synthetic";
 const key="contracts/11111111-1111-4111-8111-111111111111/22222222-2222-4222-8222-222222222222.pdf",pdf=Buffer.from("%PDF-1.7 synthetic");const calls=[];
 globalThis.fetch=async(url,init)=>{calls.push({url,init});if(init.method==="POST"&&url.endsWith("/object/sign/"+key))return Response.json({signedURL:"/object/sign/"+key+"?token=synthetic"});if(init.method==="POST")return new Response(null,{status:200});return new Response(pdf,{status:200});};
 await writeContractPdf(key,pdf);assert.deepEqual(await readContractPdf(key),pdf);assert.equal(await signedContractPdfUrl(key),`https://synthetic.supabase.co/storage/v1/object/sign/${key}?token=synthetic`);
 assert.deepEqual(calls.map(c=>new URL(c.url).pathname),[`/storage/v1/object/contracts/${key.slice(10)}`,`/storage/v1/object/authenticated/${key}`,`/storage/v1/object/sign/${key}`]);
 assert.equal(JSON.parse(calls[2].init.body).expiresIn,300);
 await assert.rejects(writeContractPdf("contracts/foreign/file.pdf",pdf));
 await assert.rejects(writeContractPdf(key,Buffer.from("not a PDF")));
});
