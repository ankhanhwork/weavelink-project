import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {analyticsWaiting} from '../apps/staff/src/lib/analytics-waiting.ts';
const require=createRequire(new URL('../packages/auth/package.json',import.meta.url)),{Pool}=require('pg');
process.env.DATABASE_URL='postgresql://weavelink_web:synthetic@db.example.invalid/postgres';
const id='00000000-0000-4000-8000-000000000001';
const request=(query=`result_id=${id}`,cookie=true)=>new Request(`http://localhost:3001/api/admin/analytics/waiting?${query}`,{headers:cookie?{cookie:`__Host-weavelink_staff=${'a'.repeat(64)}`}:{}});
function db(t,{role='SalesAdmin',row={supported:true,total:26,rows:[],as_of:'2026-11-10T00:00:00Z'}}={}){const calls=[];t.mock.method(Pool.prototype,'connect',async()=>({release(){},async query(sql,args){calls.push({sql,args});return {rows:sql.includes('resolve_session')?(role?[{user_id:id,capability:role}]:[]):sql.includes('source_projection')?(row?[row]:[]):[]};}}));return calls;}
test('waiting records deny non-admins before accessing projections',async t=>{
 assert.equal((await analyticsWaiting(request('',false))).status,401);
 for(const role of [null,'Sales','SystemAdmin','Customer']){const calls=db(t,{role});assert.equal((await analyticsWaiting(request())).status,role?403:401);assert.ok(!calls.some(c=>c.sql.includes('source_projection')));t.mock.restoreAll();}
});
test('waiting filter and pagination read only the saved allowlisted projection',async t=>{
 const calls=db(t);for(const q of [`result_id=${id}&state=invalid`,`result_id=${id}&page=0`,`result_id=${id}&state=Completed&state=Cancelled`,`result_id=${id}&customer_id=${id}`])assert.equal((await analyticsWaiting(request(q))).status,422);
 const response=await analyticsWaiting(request(`result_id=${id}&state=SampleShipped&page=2`));assert.equal(response.status,200);assert.match(response.headers.get('cache-control'),/no-store/);
 const read=calls.find(c=>c.sql.includes('source_projection'));assert.deepEqual(read.args,[id,25,'SampleShipped']);assert.ok(!read.sql.includes('app_private.orders'));assert.match(read.sql,/expires_at>statement_timestamp/);
 calls.length=0;assert.equal((await analyticsWaiting(request(`result_id=${id}&state=`))).status,200);assert.deepEqual(calls.find(c=>c.sql.includes('source_projection')).args,[id,0,null]);
});
test('expired and legacy snapshots do not reconstruct current waiting state',async t=>{
 for(const [row,status] of [[null,410],[{supported:false},422]]){db(t,{row});assert.equal((await analyticsWaiting(request())).status,status);t.mock.restoreAll();}
});

test('waiting failures expose a correlation ID but never log query, credentials or records',async t=>{
 const logged=[];t.mock.method(console,'error',(...args)=>logged.push(args));
 t.mock.method(Pool.prototype,'connect',async()=>{throw Object.assign(new Error('connection timed out: password=secret customer record'),{code:'ETIMEDOUT',detail:'private SQL'});});
 const response=await analyticsWaiting(request());assert.equal(response.status,503);const body=await response.json();
 const lines=logged.map(([line])=>JSON.parse(line));assert.deepEqual(lines.map(l=>l.message),['database connection failed','analytics.waiting.failed']);
 assert.equal(lines[1].request_id,body.error.request_id);assert.equal(lines[1].category,'ETIMEDOUT');assert.doesNotMatch(JSON.stringify(logged),/secret|private SQL|customer record/);
 assert.ok(!JSON.stringify(body).includes('secret'));
});
