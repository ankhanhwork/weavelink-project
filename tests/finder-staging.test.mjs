import {test} from "node:test";
import assert from "node:assert/strict";

test("Staging runner rejects stale catalogue before load and never follows auth redirects",async t=>{
  process.env.MFG04_STAGING_ORIGIN="https://staging.example.invalid";
  let calls=0;
  t.mock.method(globalThis,"fetch",async(_url,options)=>{
    calls++;assert.equal(options.redirect,"error");
    return Response.json({total:50});
  });
  await assert.rejects(import("../tools/check_finder_staging.mjs?stale"),/current Product Finder/);
  assert.equal(calls,1);
});

test("Staging runner uses only supplied automation access and sends 1000 catalogue reads",async t=>{
  process.env.MFG04_STAGING_ORIGIN="https://staging.example.invalid";
  process.env.MFG04_STAGING_BYPASS_SECRET="synthetic-bypass";
  t.after(()=>{delete process.env.MFG04_STAGING_BYPASS_SECRET;delete process.env.MFG04_STAGING_ORIGIN;});
  let calls=0,report="";
  t.mock.method(console,"log",value=>{report=value;});
  t.mock.method(globalThis,"fetch",async(url,options)=>{
    calls++;assert.ok(url.startsWith("https://staging.example.invalid/api/catalog?"));
    assert.deepEqual(options.headers,{"x-vercel-protection-bypass":"synthetic-bypass"});
    assert.equal(options.redirect,"error");
    return Response.json({total:50,suggestions:[],synonym_set_version:"test"});
  });
  await import("../tools/check_finder_staging.mjs?current");
  assert.equal(calls,1001);
  assert.equal(JSON.parse(report).requests,1000);
  assert.equal(JSON.parse(report).concurrency,20);
  assert.ok(!report.includes("synthetic-bypass"));
});

test("Staging runner stops new scheduling after failure and emits a credential-free partial report",async t=>{
  process.env.MFG04_STAGING_ORIGIN="https://staging.example.invalid";
  t.after(()=>{delete process.env.MFG04_STAGING_ORIGIN;});
  let calls=0,report="";
  t.mock.method(console,"log",value=>{report=value;});
  t.mock.method(globalThis,"fetch",async()=>{
    if(++calls===1)return Response.json({total:50,suggestions:[],synonym_set_version:"test"});
    return Response.json({error:{code:"CATALOG_UNAVAILABLE"}},{status:503});
  });
  await assert.rejects(import("../tools/check_finder_staging.mjs?failed"),/1000 successful reads/);
  const result=JSON.parse(report);
  assert.ok(result.attempted<=20);assert.equal(calls,result.attempted+1);
  assert.equal(result.requests,0);assert.equal(result.p95_end_to_end_ms,null);
  assert.equal(result.first_failure.code,"CATALOG_UNAVAILABLE");
});
