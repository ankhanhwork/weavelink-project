import assert from "node:assert/strict";
import {performance} from "node:perf_hooks";
// Read-only catalogue load only. Never calls n8n or sends production credentials.
const origin=process.env.MFG04_STAGING_ORIGIN;
assert.ok(origin&&new URL(origin).protocol==="https:"&&new URL(origin).origin===origin,"Configure the exact HTTPS staging origin.");
const baseline=await fetch(`${origin}/api/catalog?page_size=100`);assert.equal(baseline.status,200,"Staging must expose the actual catalog API.");
assert.ok((await baseline.json()).total>=50,"SC-006 requires at least 50 Published staging fixtures; this script never inserts data.");
const samples=[];let next=0;
const keywords=["polo","ao so mi","aothun","polp","somi trang","kaki","polo den"];
await Promise.all(Array.from({length:20},async()=>{for(;;){const i=next++;if(i>=1000)return;const start=performance.now();const r=await fetch(`${origin}/api/catalog?q=${encodeURIComponent(keywords[i%keywords.length])}`,{signal:AbortSignal.timeout(15000)});assert.equal(r.status,200);await r.json();samples.push(performance.now()-start);}}));
samples.sort((a,b)=>a-b);const p95=samples[Math.ceil(samples.length*.95)-1];
console.log(JSON.stringify({origin,requests:samples.length,concurrency:20,p95_end_to_end_ms:p95,panel_latency:"Requires separate real-browser measurement"},null,2));
assert.ok(p95<500,"SC-006 end-to-end p95 must be below 500ms.");
