import assert from 'node:assert/strict';
process.loadEnvFile(new URL('../.env',import.meta.url));
const origin='http://localhost:3001';assert.equal(process.env.STAFF_ORIGIN,origin);let cookie;
const post=(path,body)=>fetch(origin+path,{method:'POST',headers:{Origin:origin,'Content-Type':'application/json',...(cookie?{Cookie:cookie}:{})},body:JSON.stringify(body),signal:AbortSignal.timeout(30000)});
const get=async path=>{const response=await fetch(origin+path,{headers:{Cookie:cookie},signal:AbortSignal.timeout(30000)});return {status:response.status,body:await response.json()};};
try{
 const login=await post('/api/auth/login',{email:'demo.user01@example.invalid',password:process.env.DEMO_STAFF_PASSWORD});assert.equal(login.status,200);cookie=login.headers.get('set-cookie')?.split(';')[0];assert.ok(cookie);
 const report=await get('/api/admin/analytics/funnel');assert.equal(report.status,200);
 const id=report.body.result_id;
 const paths=['/api/auth/session',`/api/admin/analytics/waiting?result_id=${id}`,`/api/admin/analytics/waiting?result_id=${id}&state=Shipped`];
 for(const round of ['concurrent','after-idle']){
  if(round==='after-idle')await new Promise(resolve=>setTimeout(resolve,12000));
  const results=await Promise.all(paths.map(get));
  console.log(JSON.stringify({round,results:results.map((r,i)=>({endpoint:i,status:r.status,...(r.status!==200?{error:r.body.error}:{})}))}));
  assert.ok(results.every(r=>r.status===200));
 }
 console.log('PASS: concurrent and post-idle authenticated reads; one synthetic snapshot, no exports.');
}finally{if(cookie)await post('/api/auth/logout',{}).catch(()=>{});}
