import assert from 'node:assert/strict';
import ExcelJS from 'exceljs';
process.loadEnvFile(new URL('../.env',import.meta.url));
const origin='http://localhost:3001';
assert.equal(process.env.STAFF_ORIGIN,origin,'Configure Staff localhost origin before checking.');
assert.ok(process.env.DEMO_STAFF_PASSWORD,'Demo password required.');
let cookie,downloadUrl;
const auth=(path,body)=>fetch(`${origin}/api/auth/${path}`,{method:'POST',headers:{Origin:origin,'Content-Type':'application/json',...(cookie?{Cookie:cookie}:{})},body:JSON.stringify(body),signal:AbortSignal.timeout(30000)});
try {
 assert.equal((await fetch(`${origin}/api/admin/analytics`)).status,401);
 const login=await auth('login',{email:'demo.user01@example.invalid',password:process.env.DEMO_STAFF_PASSWORD});
 assert.equal(login.status,200,'Demo sign-in failed');
 cookie=login.headers.get('set-cookie')?.split(';')[0];assert.ok(cookie);
 const response=await fetch(`${origin}/api/admin/analytics`,{headers:{Cookie:cookie},signal:AbortSignal.timeout(30000)});
 const body=await response.json();assert.equal(response.status,200,body.error?.message);
 assert.equal(body.series.reduce((sum,row)=>sum+row.orders,0),body.metrics.orders);
 assert.equal(body.series.reduce((sum,row)=>sum+row.new_customers,0),body.metrics.new_customers);
 for(const [series,metric] of [['revenue_vnd','revenue_vnd'],['cash_vnd','cash_vnd'],['design_fee_revenue_vnd','design_fee_revenue_vnd']])assert.equal(body.series.reduce((sum,row)=>sum+(row[series]??0),0),body.metrics[metric]);
 assert.ok(body.supported_datasets.includes('revenue'),body.coverage.financial);
 assert.ok(body.result_id);
 const explanation=await fetch(origin+'/api/admin/analytics/explain',{method:'POST',headers:{Cookie:cookie,Origin:origin,'Content-Type':'application/json'},body:JSON.stringify({result_id:body.result_id,question:'What was revenue last year?'})});
 assert.equal(explanation.status,200);
 const answer=await explanation.json();assert.equal(answer.answer_status,'unsupported');assert.equal(answer.source.result_id,body.result_id);
 assert.equal(answer.source.observed_until,body.as_of);
 const recordsResponse=await fetch(`${origin}/api/admin/analytics/records?result_id=${body.result_id}`,{headers:{Cookie:cookie}});
 assert.equal(recordsResponse.status,200);const records=await recordsResponse.json();assert.equal(records.total,body.metrics.orders);
 assert.ok(records.rows.every(r=>Object.keys(r).sort().join(',')==='created_at,order_id,product_name,quantity,status,total'));
 const completedResponse=await fetch(`${origin}/api/admin/analytics/records?result_id=${body.result_id}&basis=completed`,{headers:{Cookie:cookie}});
 assert.equal(completedResponse.status,200);
 const completedRows=(await completedResponse.json()).rows;
 assert.ok(completedRows.every((row,index)=>row.status==='Completed'&&Date.parse(row.completed_at)>=Date.parse(body.window.start_at)&&Date.parse(row.completed_at)<Date.parse(body.window.end_at_exclusive)&&(!index||Date.parse(completedRows[index-1].completed_at)>=Date.parse(row.completed_at))));
 assert.equal((await fetch(`${origin}/api/admin/analytics/records?result_id=${body.result_id}`)).status,401);
 assert.ok(Array.isArray(body.products));
 assert.ok(Array.isArray(body.organizations));
 for(const organization of body.organizations){
  const response=await fetch(`${origin}/api/admin/analytics?organization_id=${organization.organization_id}`,{headers:{Cookie:cookie}});assert.equal(response.status,200);
  const filtered=await response.json();assert.equal(filtered.filters.organization_id,organization.organization_id);assert.ok(filtered.metrics.orders<=body.metrics.orders);
 }
 for(const product of body.products){
  const filtered=await fetch(`${origin}/api/admin/analytics?product_id=${product.product_id}`,{headers:{Cookie:cookie}});assert.equal(filtered.status,200);
  const selected=await filtered.json();assert.equal(selected.filters.product_id,product.product_id);assert.ok(selected.metrics.orders<=body.metrics.orders);
  assert.equal(selected.series.reduce((n,r)=>n+r.orders,0),selected.metrics.orders);
 }
 assert.equal((await fetch(`${origin}/api/admin/analytics?product_id=00000000-0000-4000-8000-000000000000`,{headers:{Cookie:cookie}})).status,422);
 for(const [dataset,format] of [['orders','csv'],['orders','xlsx'],['revenue','csv']]){
  const key=crypto.randomUUID(),payload={result_id:body.result_id,dataset,format};
  const create=()=>fetch(`${origin}/api/admin/analytics/exports`,{method:'POST',headers:{Cookie:cookie,Origin:origin,'Content-Type':'application/json','Idempotency-Key':key},body:JSON.stringify(payload)});
  const queued=await create();assert.equal(queued.status,202);const job=await queued.json();
  assert.equal((await (await create()).json()).export_id,job.export_id);
  let completed;
  for(let i=0;i<30;i++){
   const status=await fetch(`${origin}/api/admin/analytics/exports/${job.export_id}`,{headers:{Cookie:cookie}});assert.equal(status.status,200);
   completed=await status.json();if(['Succeeded','Failed'].includes(completed.state))break;
   await new Promise(resolve=>setTimeout(resolve,1000));
  }
  assert.equal(completed.state,'Succeeded',completed.error_code??'Export did not finish');if(dataset==='orders')assert.equal(completed.row_count,body.metrics.orders);
  assert.ok(completed.download_url);downloadUrl=completed.download_url;assert.equal((await fetch(downloadUrl)).status,401);const download=await fetch(completed.download_url,{headers:{Cookie:cookie}});assert.equal(download.status,200);
  const bytes=Buffer.from(await download.arrayBuffer());
  if(dataset==='revenue'){const lines=bytes.toString('utf8').replace(/^ï»¿/,'').split(/\r?\n/),cols=lines[0].split(',').map(c=>c.replace(/"/g,''));
   const rows=lines.slice(1).filter(l=>/^"?\d{4}-/.test(l)).map(l=>l.split(',').map(c=>c.replace(/"/g,'')));
   for(const [col,metric] of [['value','revenue_vnd'],['cash_collected_vnd','cash_vnd'],['design_fee_revenue_vnd','design_fee_revenue_vnd']])assert.equal(rows.reduce((n,r)=>n+Number(r[cols.indexOf(col)]),0),body.metrics[metric],col);
   console.log(JSON.stringify({metrics:body.metrics,coverage:body.coverage.financial,revenue_rows:rows.length}));}
  else if(format==='csv'){const csv=bytes.toString('utf8');assert.ok(csv.includes('accepted_settled_amount'));assert.ok(csv.includes(body.result_id));}
  else {
   const book=new ExcelJS.Workbook();await book.xlsx.load(bytes);
   const meta=Object.fromEntries(book.getWorksheet('Context').getSheetValues().filter(Boolean).map(row=>[row[1],row[2]]));
   assert.equal(meta.result_id,body.result_id);assert.equal(meta.source_watermark,body.source_watermark);
   assert.equal(book.getWorksheet('Report').rowCount-1,body.metrics.orders);
  }
  assert.equal((await fetch(`${origin}/api/admin/analytics/exports/${job.export_id}`)).status,401);
 }
 assert.equal(Date.parse(body.expires_at)-Date.parse(body.generated_at),7*86400000);
 const replay=await fetch(`${origin}/api/admin/analytics?result_id=${body.result_id}`,{headers:{Cookie:cookie}});
 assert.equal(replay.status,200);
 const saved=await replay.json();assert.equal(saved.replayed,true);
 assert.deepEqual(saved.metrics,body.metrics);assert.deepEqual(saved.series,body.series);
 assert.equal(saved.as_of,body.as_of);assert.equal(saved.expires_at,body.expires_at);
 const refreshed=await fetch(`${origin}/api/admin/analytics`,{headers:{Cookie:cookie}});
 assert.equal(refreshed.status,200);assert.notEqual((await refreshed.json()).result_id,body.result_id);
 const groups=[];
 for(const buyerType of ['BusinessBuyer','ResellerShop']) {
  const filtered=await fetch(`${origin}/api/admin/analytics?buyer_type=${buyerType}`,{headers:{Cookie:cookie}});
  assert.equal(filtered.status,200);
  const value=await filtered.json();assert.equal(value.filters.buyer_type,buyerType);
  assert.equal(value.series.reduce((sum,row)=>sum+row.orders,0),value.metrics.orders);
  groups.push(value.metrics);
 }
 for(const metric of ['orders','cancellations','new_customers']) assert.equal(groups.reduce((sum,row)=>sum+row[metric],0),body.metrics[metric]);
 assert.equal((await fetch(`${origin}/api/admin/analytics?buyer_type=unknown`,{headers:{Cookie:cookie}})).status,422);
 assert.equal((await fetch(`${origin}/api/admin/analytics?start_date=bad&end_date=bad`,{headers:{Cookie:cookie}})).status,422);
 assert.equal((await fetch(`${origin}/admin/analytics`)).status,200);
 console.log(JSON.stringify({status:'PASS',metrics:body.metrics,days:body.series.length,coverage:body.coverage}));
} finally {
 if(cookie){assert.equal((await auth('logout',{})).status,200,'Logout failed');if(downloadUrl)assert.equal((await fetch(downloadUrl,{headers:{Cookie:cookie}})).status,401);assert.equal((await fetch(`${origin}/api/admin/analytics`,{headers:{Cookie:cookie}})).status,401,'Revoked session still authorized');}
}
