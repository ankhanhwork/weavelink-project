// Live localhost check of the design-service journey report (synthetic dev data, read + one saved snapshot).
import assert from 'node:assert/strict';
process.loadEnvFile(new URL('../.env',import.meta.url));
const origin='http://localhost:3001';
assert.equal(process.env.STAFF_ORIGIN,origin);assert.ok(process.env.DEMO_STAFF_PASSWORD);
let cookie;
const auth=(path,body)=>fetch(`${origin}/api/auth/${path}`,{method:'POST',headers:{Origin:origin,'Content-Type':'application/json',...(cookie?{Cookie:cookie}:{})},body:JSON.stringify(body)});
const read=path=>fetch(`${origin}${path}`,{headers:cookie?{Cookie:cookie}:{}});
try{
 assert.equal((await read('/api/admin/analytics/intents?template=design_service')).status,401);
 const login=await auth('login',{email:'demo.user01@example.invalid',password:process.env.DEMO_STAFF_PASSWORD});assert.equal(login.status,200);
 cookie=login.headers.get('set-cookie')?.split(';')[0];assert.ok(cookie);
 const today=new Date(Date.now()+7*3600000).toISOString().slice(0,10),start=new Date(Date.now()+7*3600000-300*86400000).toISOString().slice(0,10);
 const tomorrow=new Date(Date.now()+31*3600000).toISOString().slice(0,10);
 const response=await read(`/api/admin/analytics/intents?template=design_service&start_date=${start}&end_date=${tomorrow}`),body=await response.json();
 assert.equal(response.status,200,body.error?.message);
 assert.equal(body.template,'design_service');assert.equal(body.stages[0].stage,'Request submitted');assert.equal(body.stages.length,13);
 assert.equal(body.service_detail.requests,body.entries);assert.equal(body.entries,body.eligible+body.unknown_coverage);
 assert.ok(body.stages.every((s,i)=>!i||s.count<=body.stages[i-1].count));
 const replay=await read(`/api/admin/analytics/intents?result_id=${body.result_id}`),saved=await replay.json();
 assert.equal(replay.status,200);assert.deepEqual(saved.stages,body.stages);assert.deepEqual(saved.service_detail,body.service_detail);
 console.log(JSON.stringify({status:'PASS',today,entries:body.entries,counts:body.stages.map(s=>s.count),detail:body.service_detail,linked_orders:body.linked_orders}));
}finally{if(cookie){await auth('logout',{});assert.equal((await read('/api/admin/analytics/intents?template=design_service')).status,401);}}
