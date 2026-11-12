import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {recordJourney} from '../apps/storefront/src/lib/analytics-journey.ts';
const {Pool}=createRequire(new URL('../packages/auth/package.json',import.meta.url))('pg');
process.env.DATABASE_URL='postgresql://weavelink_web:synthetic@db.example.invalid/postgres';
process.env.STOREFRONT_ORIGIN='http://localhost:3000';process.env.ANALYTICS_JOURNEY_TRACKING_ENABLED='true';
const id='00000000-0000-4000-8000-000000000001',product='00000000-0000-4000-8000-000000000002',actor='00000000-0000-4000-8000-000000000003';
const input={journey_id:id,product_id:product,template:'self_design'};
function request(b=input,cookie=true){return new Request('http://localhost:3000/api/analytics/journey',{method:'POST',headers:{origin:process.env.STOREFRONT_ORIGIN,'Content-Type':'application/json','X-WeaveLink-Customer':actor,...(cookie?{cookie:`__Host-weavelink_customer=${'a'.repeat(64)}`}:{})},body:JSON.stringify(b)});}
function db(t,{role='Customer',entry=true,design=true,existing=null}={}){
 const calls=[];let row=existing;
 t.mock.method(Pool.prototype,'connect',async()=>({release(){},async query(sql,args){calls.push({sql,args});
  if(sql.includes('resolve_session'))return {rows:role?[{user_id:actor,capability:role}]:[]};
  if(sql.startsWith('select journey_id'))return {rows:row?[row]:[]};
  if(sql.startsWith('select product_id'))return {rows:[{product_id:product}]};
  if(sql.startsWith('select product_entry_id'))return {rows:entry?[{product_entry_id:id}]:[]};
  if(sql.startsWith('select design_id'))return {rows:design?[{design_id:id}]:[]};
  if(sql.startsWith('insert into app_private.analytics_journeys'))row={journey_id:args[0],product_id:args[2],template:args[3],product_entry_id:args[4],origin_design_id:args[5],occurred_at:'2026-11-10T08:00:00Z'};
  return {rows:[]};
 }}));return calls;
}
test('intent creation uses authenticated identity and retries preserve first accepted timestamp',async t=>{
 const calls=db(t);const a=await recordJourney(request()),b=await recordJourney(request());assert.equal(a.status,200);assert.deepEqual(await a.json(),await b.json());
 const writes=calls.filter(c=>c.sql.startsWith('insert'));assert.equal(writes.length,1);assert.deepEqual(writes[0].args,[id,actor,product,'self_design',null,null]);
});
test('unauthenticated, wrong-role and switched-account requests never create intents',async t=>{
 assert.equal((await recordJourney(request(input,false))).status,401);
 for(const role of [null,'SalesAdmin']){const calls=db(t,{role});assert.equal((await recordJourney(request())).status,role?403:401);assert.ok(!calls.some(c=>c.sql.startsWith('insert')));t.mock.restoreAll();}
 const calls=db(t);const r=request();r.headers.set('X-WeaveLink-Customer',product);assert.equal((await recordJourney(r)).status,409);assert.ok(!calls.some(c=>c.sql.startsWith('insert')));
});
test('forged milestones, timestamps and invalid template combinations are rejected',async t=>{
 const calls=db(t);
 for(const b of [{...input,occurred_at:'2020-01-01'}, {...input,customer_id:actor},{...input,order_id:id},{...input,origin_design_id:id},{...input,template:'existing_design_checkout'},{...input,template:'existing_design_checkout',origin_design_id:id,product_entry_id:id}])assert.equal((await recordJourney(request(b))).status,422);
 assert.ok(!calls.some(c=>c.sql.startsWith('insert')));
});
test('unverified product entry and foreign saved design do not become attributed journeys',async t=>{
 let calls=db(t,{entry:false});assert.equal((await recordJourney(request({...input,product_entry_id:id}))).status,409);assert.ok(!calls.some(c=>c.sql.startsWith('insert')));t.mock.restoreAll();
 calls=db(t,{design:false});assert.equal((await recordJourney(request({...input,template:'existing_design_checkout',origin_design_id:id}))).status,404);assert.ok(!calls.some(c=>c.sql.startsWith('insert')));
});
test('existing intent context is immutable and collection is off until enabled',async t=>{
 const calls=db(t,{existing:{journey_id:id,product_id:actor,template:'self_design',product_entry_id:null,origin_design_id:null}});
 assert.equal((await recordJourney(request())).status,409);
 process.env.ANALYTICS_JOURNEY_TRACKING_ENABLED='false';try{assert.equal((await recordJourney(request())).status,503);}finally{process.env.ANALYTICS_JOURNEY_TRACKING_ENABLED='true';}
 assert.ok(!calls.some(c=>c.sql.startsWith('insert')));
});
