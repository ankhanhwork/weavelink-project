import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {recordProductEntry} from '../apps/storefront/src/lib/analytics-entry.ts';
const require=createRequire(new URL('../packages/auth/package.json',import.meta.url)),{Pool}=require('pg');
process.env.DATABASE_URL='postgresql://weavelink_web:synthetic@db.example.invalid/postgres';
process.env.STOREFRONT_ORIGIN='http://localhost:3000';process.env.ANALYTICS_ENTRY_TRACKING_ENABLED='true';
const id='00000000-0000-4000-8000-000000000001',product='00000000-0000-4000-8000-000000000002',actor='00000000-0000-4000-8000-000000000003';
const input={product_entry_id:id,product_id:product};
const request=(body=input,cookie=true,origin='http://localhost:3000')=>new Request('http://localhost:3000/api/analytics/product-entry',{method:'POST',headers:{origin,'Content-Type':'application/json','X-WeaveLink-Customer':actor,...(cookie?{Cookie:`__Host-weavelink_customer=${'a'.repeat(64)}`}:{})},body:JSON.stringify(body)});
function db(t,{role='Customer',published=true,saved={product_entry_id:id,product_id:product,occurred_at:'2026-11-10T00:00:00Z'}}={}){const calls=[];t.mock.method(Pool.prototype,'connect',async()=>({release(){},async query(sql,args){calls.push({sql,args});return {rows:sql.includes('resolve_session')?(role?[{user_id:actor,capability:role}]:[]):sql.startsWith('select product_id')?(published?[{product_id:product}]:[]):sql.startsWith('select product_entry_id')?(saved?[saved]:[]):[]};}}));return calls;}
test('guest, expired and Staff contexts never create customer behavior',async t=>{
 assert.equal((await recordProductEntry(request(input,false))).status,401);
 for(const role of [null,'SalesAdmin','Sales']){const calls=db(t,{role});assert.equal((await recordProductEntry(request())).status,role?403:401);assert.ok(!calls.some(c=>c.sql.startsWith('insert')));t.mock.restoreAll();}
});
test('interaction input cannot assert identity, event time or business milestones',async t=>{
 const calls=db(t);assert.equal((await recordProductEntry(request(input,true,'https://foreign.invalid'))).status,403);
 for(const field of ['customer_id','occurred_at','event_name','order_id','metadata'])assert.equal((await recordProductEntry(request({...input,[field]:'forged'}))).status,422);
 assert.ok(!calls.some(c=>c.sql.startsWith('insert')));
});
test('accepted entry uses server identity/time and reload replays its existing timestamp',async t=>{
 const calls=db(t);const a=await recordProductEntry(request()),b=await recordProductEntry(request());assert.equal(a.status,200);assert.deepEqual(await a.json(),await b.json());
 const write=calls.find(c=>c.sql.startsWith('insert'));assert.deepEqual(write.args,[id,actor,product]);assert.ok(!write.sql.includes('occurred_at'));assert.match(write.sql,/on conflict\(product_entry_id\) do nothing/);
});
test('foreign entries and hidden products fail without remapping ownership',async t=>{
 db(t,{saved:null});assert.equal((await recordProductEntry(request())).status,409);t.mock.restoreAll();
 const calls=db(t,{published:false});assert.equal((await recordProductEntry(request())).status,404);assert.ok(!calls.some(c=>c.sql.startsWith('insert')));
});
test('collector stays disabled until the coordinated migration and client lifecycle are ready',async t=>{
 const calls=db(t);process.env.ANALYTICS_ENTRY_TRACKING_ENABLED='false';try{assert.equal((await recordProductEntry(request())).status,503);assert.ok(!calls.some(c=>c.sql.startsWith('insert')));}finally{process.env.ANALYTICS_ENTRY_TRACKING_ENABLED='true';}
});
test('an account switch between page display and submission does not relabel the entry',async t=>{
 const calls=db(t),r=request();r.headers.set('X-WeaveLink-Customer',product);assert.equal((await recordProductEntry(r)).status,409);assert.ok(!calls.some(c=>c.sql.startsWith('insert')));
});
