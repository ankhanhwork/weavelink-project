import {test} from "node:test";
import assert from "node:assert/strict";
import {spawn} from "node:child_process";
import {once} from "node:events";
import {mkdtemp,mkdir,rm,writeFile} from "node:fs/promises";
import {tmpdir} from "node:os";
import path from "node:path";
import {logServerError,routeNames} from "../packages/auth/src/metrics.ts";

const manifest={staticRoutes:[{page:"/catalog",regex:"^/catalog(?:/)?$"},{page:"/api/slow",regex:"^/api/slow$"}],dynamicRoutes:[{page:"/products/[id]",regex:"^/products/([^/]+?)(?:/)?$"}]};

test("route names never contain IDs, search terms or unknown paths",()=>{
  const name=routeNames(manifest);
  assert.equal(name("/products/5c164018-f3c8-5a17-a8ac-71770c0d0e75?from=mail"),"/products/[id]");
  assert.equal(name("/catalog?q=someone@example.invalid"),"/catalog");
  assert.equal(name("/reset/secret-token"),"unmatched");
});

test("uncaught errors are logged without their message",t=>{
  const lines=[];t.mock.method(console,"error",line=>lines.push(line));
  logServerError(Object.assign(new Error("duplicate key someone@example.invalid"),{code:"23505"}),"/catalog");
  const entry=JSON.parse(lines[0]);
  assert.equal(entry.code,"23505");assert.equal(entry.route,"/catalog");assert.ok(entry.stack.length);
  assert.doesNotMatch(lines[0],/someone@example|duplicate key/);
});

// A real process: the hooks are global and the metrics port must be separate from the app.
test("requests get their own ID, a safe log line and bounded metrics",{timeout:20_000},async t=>{
  const dir=await mkdtemp(path.join(tmpdir(),"wl-telemetry-"));
  await mkdir(path.join(dir,".next"));
  await writeFile(path.join(dir,".next","routes-manifest.json"),JSON.stringify(manifest));
  const module=name=>JSON.stringify(new URL(`../packages/auth/src/${name}`,import.meta.url).href);
  const app=`import {createServer} from "node:http";import {setTimeout as wait} from "node:timers/promises";
    const {startTelemetry}=await import(${module("metrics.ts")});const {requestId}=await import(${module("telemetry.ts")});
    startTelemetry("fixture");
    const server=createServer(async(q,r)=>{if(q.url==="/api/health/ready"){r.end();return;}await wait(q.url.includes("slow")?60:5);r.statusCode=q.url.includes("slow")?503:200;r.end(requestId());});
    server.listen(Number(process.env.PORT),"127.0.0.1",()=>process.stdout.write("listening\\n"));`;
  const port=20000+Math.floor(Math.random()*20000),metricsPort=port+1;
  const child=spawn(process.execPath,["--input-type=module","-e",app],{cwd:dir,env:{...process.env,PORT:String(port),METRICS_PORT:String(metricsPort)},stdio:["ignore","pipe","inherit"]});
  let output="";child.stdout.on("data",chunk=>{output+=chunk;});
  t.after(async()=>{
    if(child.exitCode===null){child.kill();await once(child,"exit");}
    await rm(dir,{recursive:true,force:true,maxRetries:5});
  });
  while(!output.includes("listening"))await Promise.race([once(child.stdout,"data"),once(child,"exit").then(()=>{throw new Error("fixture stopped");})]);

  const base=`http://127.0.0.1:${port}`,given="11111111-2222-4333-8444-555555555555";
  const responses=await Promise.all([fetch(`${base}/catalog?q=secret`,{headers:{"x-request-id":given}}),fetch(`${base}/api/slow`),fetch(`${base}/products/42`),fetch(`${base}/catalog`,{headers:{"x-request-id":"bad\tid"}})]);
  const ids=responses.map(r=>r.headers.get("x-request-id"));
  assert.deepEqual(await Promise.all(responses.map(r=>r.text())),ids,"handlers see the ID of their own request");
  assert.equal(ids[0],given);assert.equal(new Set(ids).size,4);assert.match(ids[3],/^[a-f0-9-]{36}$/);

  const metrics=await (await fetch(`http://127.0.0.1:${metricsPort}/metrics`)).text();
  assert.match(metrics,/http_request_duration_seconds_count\{route="\/catalog",method="GET",status_class="2xx"\} 2/);
  assert.match(metrics,/http_request_duration_seconds_bucket\{route="\/api\/slow",method="GET",status_class="5xx",le="0\.05"\} 0/);
  assert.match(metrics,/weavelink_ready 1/);
  assert.doesNotMatch(metrics,/secret|42"|health/);
  assert.match(output,new RegExp(`"request_id":"${given}"`));assert.doesNotMatch(output,/secret/);
  assert.equal((await fetch(`${base}/metrics`)).headers.get("content-type"),null,"the app port does not serve metrics");
});
