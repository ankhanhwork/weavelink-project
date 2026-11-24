import assert from 'node:assert/strict';
import ExcelJS from 'exceljs';
process.loadEnvFile(new URL('../.env',import.meta.url));
const origin='http://localhost:3001';assert.equal(process.env.STAFF_ORIGIN,origin);let cookie;
const post=(path,body,extra={})=>fetch(origin+path,{method:'POST',headers:{Origin:origin,'Content-Type':'application/json',...(cookie?{Cookie:cookie}:{}),...extra},body:JSON.stringify(body),signal:AbortSignal.timeout(30000)});
const get=path=>fetch(origin+path,{headers:cookie?{Cookie:cookie}:{},signal:AbortSignal.timeout(30000)});
async function json(response,status=200){const body=await response.json();assert.equal(response.status,status,body.error?.code);return body;}
try{
 assert.equal((await get('/api/admin/analytics/intents')).status,401);
 const login=await post('/api/auth/login',{email:'demo.user01@example.invalid',password:process.env.DEMO_STAFF_PASSWORD});await json(login);cookie=login.headers.get('set-cookie')?.split(';')[0];assert.ok(cookie);
 const reports=[];
 for(const endpoint of ['intents','funnel']){
  const base=await json(await get(`/api/admin/analytics/${endpoint}`));
  let total=0;
  for(const product of base.products){
   const filtered=await json(await get(`/api/admin/analytics/${endpoint}?product_id=${product.product_id}`));
   assert.equal(filtered.filters.product_id,product.product_id);total+=filtered.entries;
   const replay=await json(await get(`/api/admin/analytics/${endpoint}?result_id=${filtered.result_id}`));
   assert.deepEqual(replay.filters,filtered.filters);assert.deepEqual(replay.stages,filtered.stages);
   assert.equal((await get(`/api/admin/analytics/${endpoint}?product_id=00000000-0000-4000-8000-000000000099`)).status,422);
  }
  assert.equal(total,base.entries);
 }

 for(const query of ['unit=journey&template=self_design','unit=product_entry&template=self_design','unit=journey&template=existing_design_checkout','unit=journey&template=self_design&observation_mode=fixed_follow_up&follow_up_days=7']){
  const report=await json(await get(`/api/admin/analytics/intents?${query}`));reports.push(report);
  assert.equal(report.entries,report.eligible+report.unknown_coverage+(report.immature??0));assert.ok(report.stages.every((s,i)=>!i||s.count<=report.stages[i-1].count));
  assert.equal(typeof report.cohort_incomplete,'boolean');assert.ok(Number.isFinite(Date.parse(report.effective_entry_end)));
  assert.equal(report.waiting.total,report.linked_orders);
  const waiting=await json(await get(`/api/admin/analytics/waiting?result_id=${report.result_id}`));
  assert.equal(waiting.total,report.waiting.total);assert.equal(waiting.as_of,report.as_of);
  for(const group of report.waiting.groups){
   const filtered=await json(await get(`/api/admin/analytics/waiting?result_id=${report.result_id}&state=${group.status}`));
   assert.equal(filtered.total,group.count);assert.ok(filtered.rows.every(row=>row.status===group.status));
  }
  const replay=await json(await get(`/api/admin/analytics/intents?result_id=${report.result_id}`));assert.deepEqual(replay.stages,report.stages);assert.equal(replay.as_of,report.as_of);assert.equal(replay.replayed,true);assert.deepEqual(replay.waiting,report.waiting);
  assert.equal((await get(`/api/admin/analytics/funnel?result_id=${report.result_id}`)).status,410);
 }
 for(const [index,format] of (process.argv.includes('--no-export')?[]:['csv','xlsx']).entries()){
  const report=reports[index],job=await json(await post('/api/admin/analytics/exports',{result_id:report.result_id,dataset:'funnel',format},{'Idempotency-Key':crypto.randomUUID()}),202);
  let status;for(let i=0;i<20;i++){
   status=await json(await get(`/api/admin/analytics/exports/${job.export_id}`));if(['Succeeded','Failed'].includes(status.state))break;
   await new Promise(resolve=>setTimeout(resolve,1000));
  }
  assert.equal(status.state,'Succeeded',status.error_code);const download=await fetch(status.download_url,{headers:{Cookie:cookie},signal:AbortSignal.timeout(30000)});assert.equal(download.status,200);const bytes=Buffer.from(await download.arrayBuffer());
  if(format==='csv'){assert.ok(bytes.toString('utf8').includes(report.unit));assert.ok(!bytes.toString('utf8').includes('customer_id'));}
  else{const book=new ExcelJS.Workbook();await book.xlsx.load(bytes);const sheet=book.getWorksheet('Report'),columns=sheet.getRow(1).values;assert.deepEqual(report.stages.map((_,i)=>sheet.getCell(i+2,columns.indexOf('count')).value),report.stages.map(s=>s.count));assert.ok(report.stages.every((_,i)=>sheet.getCell(i+2,columns.indexOf('unit')).value===report.unit));}
 }
 await json(await post('/api/auth/logout',{}));assert.equal((await get(`/api/admin/analytics/intents?result_id=${reports[0].result_id}`)).status,401);
 console.log(JSON.stringify({status:'PASS',reports:reports.map(r=>({unit:r.unit,template:r.template,mode:r.observation.mode,entries:r.entries,eligible:r.eligible,counts:r.stages.map(s=>s.count)})),exports:process.argv.includes('--no-export')?0:2}));
}finally{if(cookie)await post('/api/auth/logout',{}).catch(()=>{});}
