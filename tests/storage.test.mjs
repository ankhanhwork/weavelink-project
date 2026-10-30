import {test} from "node:test";
import assert from "node:assert/strict";
import {storageRequest} from "../packages/auth/src/storage.ts";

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
