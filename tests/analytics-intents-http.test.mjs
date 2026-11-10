import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {analyticsIntents} from '../apps/staff/src/lib/analytics-intents.ts';
const {Pool}=createRequire(new URL('../packages/auth/package.json',import.meta.url))('pg');
const id='00000000-0000-4000-8000-000000000001';
process.env.DATABASE_URL='postgresql://weavelink_web:synthetic@db.example.invalid/postgres';
const req=(query='',cookie=true)=>new Request(`http://localhost:3001/api/admin/analytics/intents${query}`,{headers:cookie?{Cookie:`__Host-weavelink_staff=${'a'.repeat(64)}`}:{}});
function db(t,role='SalesAdmin',source={}){
 const calls=[];t.mock.method(Pool.prototype,'connect',async()=>({release(){},async query(sql,args){calls.push({sql,args});return {rows:sql.includes('resolve_session')?[{user_id:id,capability:role}]:sql.startsWith('with cohort')?[{as_of:new Date(),child_count:0,first_entry:null,first_intent:null,units:[],waiting_orders:[],...source}]:sql.startsWith('insert')?[{result_id:id,generated_at:new Date(),expires_at:new Date(Date.now()+86400000)}]:[]};}}));return calls;
}
test('intent reports authorize before reading and reject unsupported/ambiguous filters',async t=>{
 assert.equal((await analyticsIntents(req('',false))).status,401);
 let calls=db(t,'Sales');assert.equal((await analyticsIntents(req())).status,403);assert.ok(!calls.some(c=>c.sql.startsWith('with cohort')));t.mock.restoreAll();calls=db(t);
 for(const q of ['?unit=product_entry&template=existing_design_checkout','?unit=journey&unit=product_entry','?buyer_type=BusinessBuyer','?follow_up_days=7','?observation_mode=fixed_follow_up&follow_up_days=0',`?result_id=${id}&unit=journey`])assert.equal((await analyticsIntents(req(q))).status,422);
 assert.ok(!calls.some(c=>c.sql.startsWith('with cohort')));
});
test('empty captured cohort pins an honest incomplete report and aggregate export',async t=>{
 const calls=db(t),response=await analyticsIntents(req('?unit=product_entry'));assert.equal(response.status,200);const body=await response.json();assert.equal(body.entries,0);assert.match(body.collection_coverage,/Incomplete/);assert.equal(body.stages[0].overall_conversion,null);
 const write=calls.find(c=>c.sql.startsWith('insert')),projection=JSON.parse(write.args[1]);assert.ok(projection.funnel.every(row=>row.unit==='product_entry'));assert.ok(!write.args[1].includes('customer_id'));assert.match(calls.find(c=>c.sql.startsWith('with cohort')).sql,/analytics_order_attribution/);
});
test('expired or incompatible saved intent report cannot query current facts',async t=>{
 const calls=db(t);assert.equal((await analyticsIntents(req(`?result_id=${id}`))).status,410);assert.ok(!calls.some(c=>c.sql.startsWith('with cohort')));
});

test('linked waiting includes immature entries and pins order-only detail with current cutoff',async t=>{
 const now=new Date().toISOString();
 const calls=db(t,'SalesAdmin',{as_of:now,child_count:1,first_intent:now,
  units:[{journey_id:id,entry_at:now,saved_at:now,checkout_at:now,orders:[{order_id:id,created_at:now}]}],
  waiting_orders:[{order_id:id,created_at:now,status:'AwaitingDigitalApproval',design_version_id:id,current_sample_cycle:1,events:[{event_type:'OrderCreated',created_at:now}]}]});
 const response=await analyticsIntents(req('?observation_mode=fixed_follow_up&follow_up_days=7'));
 assert.equal(response.status,200);const report=await response.json();
 assert.equal(report.eligible,0);assert.equal(report.immature,1);assert.equal(report.waiting.total,1);
 assert.equal(report.waiting.unit,'orders');assert.equal(report.waiting.observed_until,report.as_of);
 assert.equal(report.cohort_incomplete,true);assert.equal(report.effective_entry_end,report.as_of);
 const projection=JSON.parse(calls.find(c=>c.sql.startsWith('insert')).args[1]);
 assert.equal(projection.waiting[0].order_id,id);assert.equal(projection.waiting[0].open_wait_seconds,0);
 assert.equal(projection.funnel.find(r=>r.row_kind==='current_state').current_state_order_count,1);
 assert.ok(projection.funnel.every(r=>!('order_id' in r)));
 const sql=calls.find(c=>c.sql.startsWith('with cohort')).sql;
 assert.match(sql,/from children j join app_private.analytics_order_attribution/);
});
test('oversized linked-order inventory rejects instead of returning truncated totals',async t=>{
 const calls=db(t,'SalesAdmin',{waiting_orders:Array(10001).fill({})});
 assert.equal((await analyticsIntents(req())).status,422);
 assert.ok(!calls.some(c=>c.sql.startsWith('insert')));
});


test('product filtering rejects invalid/unknown products and keeps saved context isolated',async t=>{
 const calls=db(t);
 for(const query of ['?product_id=', '?product_id=invalid', `?product_id=${id}`, `?product_id=${id}&product_id=${id}`, `?result_id=${id}&product_id=${id}`])assert.equal((await analyticsIntents(req(query))).status,422);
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
 const response=await analyticsIntents(req(`?product_id=${id}`));assert.equal(response.status,200);
 const report=await response.json();assert.equal(report.filters.product_id,id);assert.equal(report.products[0].name,'Archived synthetic shirt');
 const source=calls.find(c=>c.sql.startsWith('with cohort'));assert.equal(source.args.at(-1),id);
 assert.match(source.sql,/product_id=\$[35]/);
 const write=calls.find(c=>c.sql.startsWith('insert'));assert.equal(JSON.parse(write.args[0]).filters.product_id,id);
 assert.ok(JSON.parse(write.args[1]).funnel.every(r=>r.product_label==='Archived synthetic shirt'));
});
test('design-service journeys use request lineage facts, convert only the first order and expose detail beside the funnel',async t=>{
 const calls=[],at=d=>`2026-11-0${d}T03:00:00+00:00`,order=(oid,d)=>({order_id:oid,created_at:at(d)});
 const facts=[
  {journey_id:'00000000-0000-4000-8000-0000000000a1',entry_at:at(1),complexity:'Complex',state:'Delivered',assigned:true,fee_accepted:true,approved_at:at(2),delivered_at:at(3),checkout_at:at(4),orders:[order('00000000-0000-4000-8000-0000000000b1',5),order('00000000-0000-4000-8000-0000000000b2',6)]},
  {journey_id:'00000000-0000-4000-8000-0000000000a2',entry_at:at(1),complexity:null,state:'Rejected',assigned:false,fee_accepted:false,approved_at:null,delivered_at:null,checkout_at:null,orders:[]},
  {journey_id:'00000000-0000-4000-8000-0000000000a3',entry_at:at(1),complexity:'Simple',state:'Assigned',assigned:true,fee_accepted:false,approved_at:at(2),delivered_at:null,checkout_at:null,orders:[]}];
 t.mock.method(Pool.prototype,'connect',async()=>({release(){},async query(sql,args){
  calls.push({sql,args});
  if(sql.includes('resolve_session'))return {rows:[{user_id:id,capability:'SalesAdmin'}]};
  if(sql.startsWith('select distinct on'))return {rows:[{product_id:id,name:'Synthetic shirt'}]};
  if(sql.startsWith('with svc'))return {rows:[{as_of:'2026-11-09T00:00:00Z',units:facts,waiting_orders:[{order_id:'00000000-0000-4000-8000-0000000000b1',created_at:at(5),status:'AwaitingDigitalApproval',design_version_id:'v1',current_sample_cycle:1,events:[{event_type:'OrderCreated',created_at:at(5),design_version_id:null}]}],child_count:3,first_entry:null,first_intent:at(1)}]};
  if(sql.startsWith('insert'))return {rows:[{result_id:id,generated_at:new Date(),expires_at:new Date(Date.now()+86400000)}]};
  return {rows:[]};
 }}));
 assert.equal((await analyticsIntents(req('?unit=product_entry&template=design_service'))).status,422);
 const response=await analyticsIntents(req('?template=design_service&start_date=2026-11-01&end_date=2026-11-09'));assert.equal(response.status,200);
 const report=await response.json();
 assert.deepEqual(report.stages.slice(0,5).map(s=>s.stage),['Request submitted','Request approved','Design delivered','Checkout started','Order created']);
 assert.deepEqual(report.stages.slice(0,5).map(s=>s.count),[3,2,1,1,1]);assert.equal(report.linked_orders,1);
 assert.deepEqual(report.service_detail,{requests:3,simple:1,complex:1,unassessed:1,fee_accepted:1,assigned:2,rejected:1,cancelled:0,repeat_orders:1});
 assert.ok(calls.some(c=>c.sql.includes('app_private.analytics_service_journeys(')));assert.ok(!calls.some(c=>c.sql.includes('from app_private.design_requests')));
 const write=calls.find(c=>c.sql.startsWith('insert'));assert.ok(!/requirements|journey_id|order_id/.test(JSON.stringify(JSON.parse(write.args[1]).funnel)));assert.ok(!/requirements/.test(write.args[1]));
});
