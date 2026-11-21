import assert from 'node:assert/strict';
import ExcelJS from 'exceljs';
process.loadEnvFile(new URL('../.env',import.meta.url));
const origin='http://localhost:3001';
assert.equal(process.env.STAFF_ORIGIN,origin);assert.ok(process.env.DEMO_STAFF_PASSWORD);
let cookie;
const auth=(path,body)=>fetch(`${origin}/api/auth/${path}`,{method:'POST',headers:{Origin:origin,'Content-Type':'application/json',...(cookie?{Cookie:cookie}:{})},body:JSON.stringify(body),signal:AbortSignal.timeout(30000)});
const read=path=>fetch(`${origin}${path}`,{headers:cookie?{Cookie:cookie}:{},signal:AbortSignal.timeout(30000)});
try{
 assert.equal((await read('/api/admin/analytics/funnel')).status,401);
 const login=await auth('login',{email:'demo.user01@example.invalid',password:process.env.DEMO_STAFF_PASSWORD});assert.equal(login.status,200);cookie=login.headers.get('set-cookie')?.split(';')[0];assert.ok(cookie);
 const reports=[];
 for(const query of ['', '?observation_mode=fixed_follow_up&follow_up_days=7']){
  const response=await read(`/api/admin/analytics/funnel${query}`),body=await response.json();assert.equal(response.status,200,body.error?.message);
  assert.equal(body.unit,'order');assert.equal(body.stages.length,9);assert.equal(body.stages[0].count,body.eligible);
  assert.equal(body.entries,body.eligible+body.unknown_coverage+(body.immature??0));
  assert.ok(body.stages.every((s,i)=>s.count<=body.eligible&&(!i||s.count<=body.stages[i-1].count)));
  const replay=await read(`/api/admin/analytics/funnel?result_id=${body.result_id}`);assert.equal(replay.status,200);const restored=await replay.json();
  assert.deepEqual(restored.stages,body.stages);assert.equal(restored.as_of,body.as_of);assert.equal(restored.expires_at,body.expires_at);assert.equal(restored.replayed,true);
  assert.equal((await read(`/api/admin/analytics?result_id=${body.result_id}`)).status,422);
  assert.equal(body.waiting.total,body.entries);assert.equal(body.waiting.groups.reduce((sum,g)=>sum+g.count,0),body.entries);
  assert.deepEqual(restored.waiting,body.waiting);
  for(const group of body.waiting.groups){
   const response=await read(`/api/admin/analytics/waiting?result_id=${body.result_id}&state=${group.status}`);assert.equal(response.status,200);
   const records=await response.json();assert.equal(records.total,group.count);assert.equal(records.as_of,body.as_of);assert.ok(records.rows.every(r=>r.status===group.status));
  }
  if(body.observation.mode==='as_of')for(const format of ['csv','xlsx']){
   const key=crypto.randomUUID(),payload={result_id:body.result_id,dataset:'funnel',format};
   const create=()=>fetch(`${origin}/api/admin/analytics/exports`,{method:'POST',headers:{Cookie:cookie,Origin:origin,'Content-Type':'application/json','Idempotency-Key':key},body:JSON.stringify(payload),signal:AbortSignal.timeout(30000)});
   const queued=await create();assert.equal(queued.status,202);const job=await queued.json();
   assert.equal((await (await create()).json()).export_id,job.export_id);
   let completed;
   for(let i=0;i<30;i++){
    const status=await read(`/api/admin/analytics/exports/${job.export_id}`);assert.equal(status.status,200);completed=await status.json();
    if(['Succeeded','Failed'].includes(completed.state))break;
    await new Promise(resolve=>setTimeout(resolve,1000));
   }
   assert.equal(completed.state,'Succeeded',completed.error_code??'Export did not finish');assert.equal(completed.row_count,body.stages.length+body.waiting.groups.length);
   const download=await fetch(completed.download_url,{headers:{Cookie:cookie},signal:AbortSignal.timeout(30000)});assert.equal(download.status,200);const bytes=Buffer.from(await download.arrayBuffer());
   if(format==='csv'){const csv=bytes.toString('utf8');assert.ok(csv.includes(body.result_id));assert.ok(csv.includes('overall_conversion'));assert.ok(!csv.includes('order_id'));}
   else{
    const book=new ExcelJS.Workbook();await book.xlsx.load(bytes);const sheet=book.getWorksheet('Report');
    const columns=sheet.getRow(1).values;const countColumn=columns.indexOf('count');
    assert.deepEqual(body.stages.map((_,i)=>sheet.getCell(i+2,countColumn).value),body.stages.map(s=>s.count));
    assert.deepEqual(body.waiting.groups.map((_,i)=>sheet.getCell(i+2+body.stages.length,columns.indexOf('current_state_order_count')).value),body.waiting.groups.map(g=>g.count));
    const metadata={};book.getWorksheet('Context').eachRow(row=>{metadata[row.getCell(1).value]=row.getCell(2).value;});
    assert.equal(metadata.result_id,body.result_id);assert.equal(metadata.source_watermark,body.source_watermark);
   }
   assert.equal((await fetch(`${origin}/api/admin/analytics/exports/${job.export_id}`)).status,401);
  }
  reports.push({mode:body.observation.mode,entries:body.entries,eligible:body.eligible,immature:body.immature,unknown:body.unknown_coverage,counts:body.stages.map(s=>s.count)});
 }
 assert.equal((await read('/api/admin/analytics/funnel?buyer_type=BusinessBuyer')).status,422);
 assert.equal((await read('/admin/analytics/journey')).status,200);
 assert.equal((await auth('logout',{})).status,200);
 assert.equal((await read('/api/admin/analytics/funnel')).status,401);
 console.log(JSON.stringify({status:'PASS',reports}));
}finally{if(cookie)await auth('logout',{}).catch(()=>{});}
