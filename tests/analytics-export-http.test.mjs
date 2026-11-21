import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {createAnalyticsExport,analyticsExportStatus} from '../apps/staff/src/lib/analytics-export.ts';
import {approvalExportRows} from '../packages/domain/analytics/funnel-export.ts';
import {orderApprovalFunnel} from '../packages/domain/analytics/order-approval.ts';
const require=createRequire(new URL('../packages/auth/package.json',import.meta.url));
const {Pool}=require('pg');
process.env.DATABASE_URL='postgresql://weavelink_web:synthetic@db.example.invalid/postgres';
process.env.STAFF_ORIGIN='http://localhost:3001';
const id='00000000-0000-4000-8000-000000000001';
const body={result_id:id,dataset:'customers',format:'csv'};
const job={export_id:id,...body,state:'Queued',safe_error_code:null,row_count:null,created_at:'2026-11-09T00:00:00Z',finished_at:null,file_expires_at:null};
const source={result_id:id,generated_at:'2026-11-09T00:00:00Z',expires_at:'2099-01-01T00:00:00Z',payload:{supported_datasets:['customers'],source_watermark:'2026-11-09T00:00:00Z',definition_version:'v1',window:{start_date:'2026-11-01',end_date:'2026-11-10'},filters:{buyer_type:null},coverage:{orders:'Synthetic history'}},projection:[{customer_id:id,display_name:'Synthetic buyer',masked_email:'b***@example.invalid',first_order_date:'2026-11-01',order_count:1}]};
function request(value=body,extra={}){return new Request('http://localhost:3001/api/admin/analytics/exports',{method:'POST',headers:{origin:process.env.STAFF_ORIGIN,cookie:`__Host-weavelink_staff=${'a'.repeat(64)}`,'content-type':'application/json','idempotency-key':id,...extra},body:JSON.stringify(value)});}
function db(t,{role='SalesAdmin',existing,stored=source}={}){
 const calls=[];t.mock.method(Pool.prototype,'connect',async()=>({release(){},async query(sql,args){
  calls.push({sql,args});
  if(sql.includes('resolve_session'))return {rows:role?[{user_id:id,capability:role}]:[]};
  if(sql.includes('from app_private.analytics_results'))return {rows:stored?[stored]:[]};
  if(sql.includes('insert into app_private.analytics_export_requests'))return {rows:[job]};
  if(sql.includes('from app_private.analytics_export_requests'))return {rows:existing?[existing]:[]};
  return {rows:[]};
 }}));return calls;
}
test('export denies foreign origins and non-admin sessions before accessing snapshots',async t=>{
 const calls=db(t,{role:'Sales'});
 assert.equal((await createAnalyticsExport(request(body,{origin:'https://foreign.invalid'}))).status,403);
 assert.equal((await createAnalyticsExport(request())).status,403);
 assert.equal((await createAnalyticsExport(request(body,{cookie:''}))).status,401);
 assert.ok(!calls.some(c=>c.sql.includes('analytics_results')));
});
test('export pins validated rows privately and returns only job metadata',async t=>{
 const calls=db(t),r=await createAnalyticsExport(request());assert.equal(r.status,202);
 const result=await r.json();assert.equal(result.export_id,id);assert.ok(!JSON.stringify(result).includes('example.invalid'));
 const insert=calls.find(c=>c.sql.startsWith('insert into'));assert.deepEqual(JSON.parse(insert.args[6]).rows,source.projection);
 assert.match(insert.args[5],/^[a-f0-9]{64}$/);assert.equal(r.headers.get('cache-control'),'no-store');
});
test('export replays original job after source expiry and rejects changed payload',async t=>{
 const calls=db(t,{existing:job,stored:null});
 assert.equal((await createAnalyticsExport(request())).status,200);
 assert.equal((await createAnalyticsExport(request({...body,format:'xlsx'}))).status,409);
 assert.ok(!calls.some(c=>c.sql.includes('analytics_results')||c.sql.startsWith('insert')));
});
test('missing source and malformed request fail explicitly',async t=>{
 db(t,{stored:null});assert.equal((await createAnalyticsExport(request())).status,410);
 assert.equal((await createAnalyticsExport(request({...body,columns:['email']}))).status,422);
 assert.equal((await createAnalyticsExport(request(body,{'content-type':'text/plain'}))).status,422);
});
test('status only discloses an authorized job and never storage or source fields',async t=>{
 db(t,{existing:{...job,storage_key:'private',source_projection:source.projection}});
 const r=await analyticsExportStatus(request(),id);assert.equal(r.status,200);const {safe_error_code,...expected}=job;assert.deepEqual(await r.json(),{...expected,error_code:null,download_url:null,expired:false});
});

test('funnel exports pin only saved aggregates and refuse incompatible snapshots',async t=>{
 const projection=approvalExportRows(orderApprovalFunnel([],{mode:'as_of',observed_until:source.generated_at}));
 const calls=db(t,{stored:{...source,projection,payload:{...source.payload,supported_datasets:['funnel'],limitations:['Partial approval only']}}});
 assert.equal((await createAnalyticsExport(request({...body,dataset:'funnel'}))).status,202);
 const pinned=JSON.parse(calls.find(c=>c.sql.startsWith('insert')).args[6]);
 assert.deepEqual(pinned.rows,projection);assert.equal(pinned.context.coverage,'Partial approval only');
 assert.equal((await createAnalyticsExport(request())).status,422);
 t.mock.restoreAll();db(t);
 assert.equal((await createAnalyticsExport(request({...body,dataset:'funnel'}))).status,422);
});

test('download rechecks session, role, signed expiry and file lifetime before delivering bytes',async t=>{
 process.env.SUPABASE_STORAGE_URL='https://test.supabase.co';
 process.env.SUPABASE_STORAGE_SECRET='synthetic-test-key';
 const file={...job,state:'Succeeded',storage_key:`analytics-exports/${id}.csv`,file_expires_at:new Date(Date.now()+60000).toISOString()};
 db(t,{existing:file});
 const signed=(await (await analyticsExportStatus(request(),id)).json()).download_url;
 const get=(url,cookie=request().headers.get('cookie'))=>analyticsExportStatus(new Request(url,{headers:{cookie}}),id);
 assert.equal((await get(signed,'')).status,401);
 assert.equal((await get(signed,`__Host-weavelink_staff=${'b'.repeat(64)}`)).status,410);
 const changed=new URL(signed);changed.searchParams.set('download',String(Date.now()+1000));
 assert.equal((await get(changed)).status,410);
 let reads=0;t.mock.method(globalThis,'fetch',async()=>{reads++;return new Response('sample');});
 assert.equal(await (await get(signed)).text(),'sample');assert.equal(reads,1);
 file.file_expires_at=new Date(Date.now()-1).toISOString();
 assert.equal((await get(signed)).status,410);assert.equal(reads,1);
 t.mock.restoreAll();db(t,{role:'Sales',existing:file});
 assert.equal((await get(signed)).status,403);
});
