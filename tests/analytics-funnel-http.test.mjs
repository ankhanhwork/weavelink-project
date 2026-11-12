import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {analyticsFunnel} from '../apps/staff/src/lib/analytics-funnel.ts';
const require=createRequire(new URL('../packages/auth/package.json',import.meta.url)),{Pool}=require('pg');
process.env.DATABASE_URL='postgresql://weavelink_web:synthetic@db.example.invalid/postgres';
const id='00000000-0000-4000-8000-000000000001';
const request=(query='',cookie=true)=>new Request(`http://localhost:3001/api/admin/analytics/funnel${query}`,{headers:cookie?{cookie:`__Host-weavelink_staff=${'a'.repeat(64)}`}:{}});
function db(t,role='SalesAdmin',orders=[]){const calls=[];t.mock.method(Pool.prototype,'connect',async()=>({release(){},async query(sql,args){calls.push({sql,args});
 if(sql.includes('resolve_session'))return {rows:role?[{user_id:id,capability:role}]:[]};
 if(sql.startsWith('with cohort'))return {rows:[{orders,as_of:new Date().toISOString()}]};
 if(sql.startsWith('insert into app_private.analytics_results'))return {rows:[{result_id:id,generated_at:new Date().toISOString(),expires_at:new Date(Date.now()+604800000).toISOString()}]};
 return {rows:[]};
 }}));return calls;}
test('conversion denies missing/revoked and noncommercial identities before source reads',async t=>{
 assert.equal((await analyticsFunnel(request('',false))).status,401);
 for(const role of [null,'Sales','Customer','SystemAdmin']){const calls=db(t,role);assert.equal((await analyticsFunnel(request())).status,role?403:401);assert.ok(!calls.some(c=>c.sql.startsWith('with cohort')));t.mock.restoreAll();}
});
test('conversion rejects unsupported filters and invalid observation horizons without broadening',async t=>{
 const calls=db(t);
 for(const query of ['?buyer_type=BusinessBuyer','?observation_mode=unknown','?follow_up_days=7','?observation_mode=fixed_follow_up','?observation_mode=fixed_follow_up&follow_up_days=0','?observation_mode=fixed_follow_up&follow_up_days=367','?start_date=x','?result_id=','?result_id=x','?observation_mode=as_of&observation_mode=as_of'])assert.equal((await analyticsFunnel(request(query))).status,422);
 assert.ok(!calls.some(c=>c.sql.startsWith('with cohort')));
});
test('conversion persists aggregates only, returns empty-denominator N/A and pins source cutoff',async t=>{
 const calls=db(t),response=await analyticsFunnel(request('?observation_mode=fixed_follow_up&follow_up_days=7')),body=await response.json();
 assert.equal(response.status,200);assert.match(response.headers.get('cache-control'),/no-store/);assert.equal(body.unit,'order');assert.equal(body.eligible,0);assert.equal(body.stages[2].overall_conversion,null);
 const insert=calls.find(c=>c.sql.startsWith('insert')),stored=JSON.parse(insert.args[0]);assert.equal(stored.kind,'order_approval_funnel');assert.equal(stored.source_watermark,body.as_of);assert.equal(stored.observation.follow_up_days,7);assert.ok(!('orders' in stored));assert.deepEqual(stored.supported_datasets,['funnel']);
 const projection=JSON.parse(insert.args[1]);assert.equal(projection.funnel.length,9);assert.equal(projection.funnel[2].overall_conversion,null);assert.equal(projection.funnel[0].observed_until,body.as_of);assert.ok(!JSON.stringify(projection).includes('order_id'));
});
test('expired or wrong-kind snapshot never silently recalculates',async t=>{
 const calls=db(t);assert.equal((await analyticsFunnel(request(`?result_id=${id}`))).status,410);assert.ok(!calls.some(c=>c.sql.startsWith('with cohort')));assert.match(calls.find(c=>c.sql.startsWith('select result_id')).sql,/payload->>'kind'='order_approval_funnel'/);
});


test('product filtering rejects invalid/unknown products and keeps saved context isolated',async t=>{
 const calls=db(t);
 for(const query of ['?product_id=', '?product_id=invalid', `?product_id=${id}`, `?product_id=${id}&product_id=${id}`, `?result_id=${id}&product_id=${id}`])assert.equal((await analyticsFunnel(request(query))).status,422);
 assert.ok(!calls.some(c=>c.sql.startsWith('with cohort')));
});
test('product selection scopes the source cohort and pins chart/export context',async t=>{
 const calls=[];
 t.mock.method(Pool.prototype,'connect',async()=>({release(){},async query(sql,args){
  calls.push({sql,args});
  if(sql.includes('resolve_session'))return {rows:[{user_id:id,capability:'SalesAdmin'}]};
  if(sql.startsWith('select p.product_id')||sql.startsWith('select distinct on'))return {rows:[{product_id:id,name:'Archived synthetic shirt'}]};
  if(sql.startsWith('with cohort'))return {rows:[{as_of:new Date(),orders:[],units:[],waiting_orders:[],child_count:0,first_entry:null,first_intent:null}]};
  if(sql.startsWith('insert'))return {rows:[{result_id:id,generated_at:new Date(),expires_at:new Date(Date.now()+86400000)}]};
  return {rows:[]};
 }}));
 const response=await analyticsFunnel(request(`?product_id=${id}`));assert.equal(response.status,200);
 const report=await response.json();assert.equal(report.filters.product_id,id);assert.equal(report.products[0].name,'Archived synthetic shirt');
 const source=calls.find(c=>c.sql.startsWith('with cohort'));assert.equal(source.args.at(-1),id);
 assert.match(source.sql,/product_id=\$[35]/);
 const write=calls.find(c=>c.sql.startsWith('insert'));assert.equal(JSON.parse(write.args[0]).filters.product_id,id);
 assert.ok(JSON.parse(write.args[1]).funnel.every(r=>r.product_label==='Archived synthetic shirt'));
});
test('an ended session asks to sign in again; a non-Sales-Admin is told the role is required',async t=>{
 const signedOut=await analyticsFunnel(request('',false));assert.equal(signedOut.status,401);assert.match((await signedOut.json()).error.message,/sign in again/);
 db(t,'Sales');const forbidden=await analyticsFunnel(request());assert.equal(forbidden.status,403);assert.match((await forbidden.json()).error.message,/Sales Admin/);
});
