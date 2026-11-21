import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {analyticsRecords} from '../apps/staff/src/lib/analytics-records.ts';
const require=createRequire(new URL('../packages/auth/package.json',import.meta.url)),{Pool}=require('pg');
process.env.DATABASE_URL='postgresql://weavelink_web:synthetic@db.example.invalid/postgres';
const id='00000000-0000-4000-8000-000000000001';
const request=(query=`result_id=${id}`,cookie=true)=>new Request(`http://localhost:3001/api/admin/analytics/records?${query}`,{headers:cookie?{cookie:`__Host-weavelink_staff=${'a'.repeat(64)}`}:{}});
function database(t,{role='SalesAdmin',row={total:26,rows:[],filters:{},as_of:'2026-11-09T00:00:00Z'}}={}){
 const calls=[];t.mock.method(Pool.prototype,'connect',async()=>({release(){},async query(sql,args){calls.push({sql,args});return {rows:sql.includes('resolve_session')?(role?[{user_id:id,capability:role}]:[]):sql.includes('jsonb_array_length')?(row?[row]:[]):[]};}}));return calls;
}
test('supporting records authorize before reading frozen projections',async t=>{
 assert.equal((await analyticsRecords(request('',false))).status,401);
 for(const role of [null,'Sales','SystemAdmin','Customer']){const calls=database(t,{role});assert.equal((await analyticsRecords(request())).status,role?403:401);assert.ok(!calls.some(c=>c.sql.includes('jsonb_array_length')));t.mock.restoreAll();}
});
test('supporting records reject invalid and duplicate paging parameters',async t=>{
 const calls=database(t);
 for(const query of ['',`result_id=${id}&page=0`,`result_id=${id}&page=-1`,`result_id=${id}&page=1.5`,`result_id=${id}&page=1000000`,`result_id=${id}&page=1&page=2`,`result_id=${id}&customer_id=${id}`])assert.equal((await analyticsRecords(request(query))).status,422);
 assert.ok(!calls.some(c=>c.sql.includes('jsonb_array_length')));
});
test('supporting records use immutable paged allowlist with expiry and no cache',async t=>{
 const calls=database(t),response=await analyticsRecords(request(`result_id=${id}&page=2`)),body=await response.json();
 assert.equal(response.status,200);assert.equal(body.page,2);assert.equal(body.page_size,25);assert.equal(body.total,26);assert.match(response.headers.get('cache-control'),/no-store/);
 const read=calls.find(c=>c.sql.includes('jsonb_array_length'));assert.deepEqual(read.args,[id,25,'orders']);assert.match(read.sql,/expires_at>statement_timestamp\(\)/);assert.match(read.sql,/source_projection->\$3::text/);assert.ok(!read.sql.includes('app_private.orders'));
});
test('completed records page only the saved completion projection',async t=>{
 const calls=database(t);
 assert.equal((await analyticsRecords(request(`result_id=${id}&basis=other`))).status,422);
 const response=await analyticsRecords(request(`result_id=${id}&basis=completed`));
 assert.equal(response.status,200);
 assert.deepEqual(calls.find(c=>c.sql.includes('jsonb_array_length')).args,[id,0,'completed_orders']);
 assert.match((await response.json()).date_basis,/Completed/);
});
test('unavailable and legacy results do not fall back to live orders',async t=>{
 for(const [row,status] of [[null,410],[{total:null,rows:[]},422]]){database(t,{row});assert.equal((await analyticsRecords(request())).status,status);t.mock.restoreAll();}
});
