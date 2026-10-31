import assert from "node:assert/strict";
import {performance} from "node:perf_hooks";
// Read-only catalogue load only. Never calls n8n or sends production credentials.
const origin=process.env.MFG04_STAGING_ORIGIN;
assert.ok(origin&&new URL(origin).protocol==="https:"&&new URL(origin).origin===origin,"Configure the exact HTTPS staging origin.");
const headers=process.env.MFG04_STAGING_BYPASS_SECRET?{"x-vercel-protection-bypass":process.env.MFG04_STAGING_BYPASS_SECRET}:{};
const baseline=await fetch(`${origin}/api/catalog?page_size=100`,{headers,redirect:"error",signal:AbortSignal.timeout(15000)});assert.equal(baseline.status,200,"Staging must expose the actual catalog API.");
assert.ok(baseline.headers.get("content-type")?.includes("application/json"),"Staging returned an authentication page instead of catalogue JSON.");
const catalog=await baseline.json();
assert.ok(catalog.total>=50,"SC-006 requires at least 50 Published staging fixtures; this script never inserts data.");
assert.ok(Array.isArray(catalog.suggestions)&&typeof catalog.synonym_set_version==="string","Deploy the current Product Finder before benchmarking.");
const samples=[],statusCounts={};let next=0,firstFailure;
const keywords=["polo","ao so mi","aothun","polp","somi trang","kaki","polo den"];
await Promise.all(Array.from({length:20},async()=>{while(!firstFailure&&next<1000){
  const i=next++,start=performance.now();
  try{
    const r=await fetch(`${origin}/api/catalog?q=${encodeURIComponent(keywords[i%keywords.length])}`,{headers,redirect:"error",signal:AbortSignal.timeout(15000)});
    statusCounts[r.status]=(statusCounts[r.status]??0)+1;
    const body=await r.json();
    if(r.status!==200){firstFailure??={status:r.status,code:/^[A-Z_]{1,64}$/.test(body.error?.code??"")?body.error.code:"UNEXPECTED_RESPONSE"};continue;}
    samples.push(performance.now()-start);
  }catch{firstFailure??={code:"REQUEST_FAILED"};}
}}));
samples.sort((a,b)=>a-b);const p95=samples.length?samples[Math.ceil(samples.length*.95)-1]:null;
console.log(JSON.stringify({origin,attempted:next,requests:samples.length,concurrency:20,status_counts:statusCounts,first_failure:firstFailure??null,p95_end_to_end_ms:p95,panel_latency:"Requires separate real-browser measurement"},null,2));
assert.equal(samples.length,1000,"SC-006 requires 1000 successful reads; scheduling stops after the first failure.");
assert.ok(p95<500,"SC-006 end-to-end p95 must be below 500ms.");
