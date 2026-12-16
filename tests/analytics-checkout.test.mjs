import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {recordCheckout} from '../apps/storefront/src/lib/analytics-checkout.ts';
const {Pool}=createRequire(new URL('../packages/auth/package.json',import.meta.url))('pg');
const id='00000000-0000-4000-8000-000000000001';
process.env.DATABASE_URL='postgresql://weavelink_web:synthetic@db.example.invalid/postgres';process.env.STOREFRONT_ORIGIN='http://localhost:3000';process.env.ANALYTICS_CHECKOUT_TRACKING_ENABLED='true';
const request=(body={journey_id:id,design_id:id},actor=id)=>new Request('http://localhost:3000/api/analytics/checkout',{method:'POST',headers:{origin:process.env.STOREFRONT_ORIGIN,cookie:`__Host-weavelink_customer=${'a'.repeat(64)}`,'X-WeaveLink-Customer':actor,'Content-Type':'application/json'},body:JSON.stringify(body)});
function db(t,valid=true){const calls=[];t.mock.method(Pool.prototype,'connect',async()=>({release(){},async query(sql,args){calls.push({sql,args});return {rows:sql.includes('resolve_session')?[{user_id:id,capability:'Customer'}]:sql.startsWith('select j.journey_id')?(valid?[{journey_id:id}]:[]):sql.startsWith('select journey_id,design_id')?[{journey_id:id,design_id:id,occurred_at:'2026-11-10T00:00:00Z'}]:[]};}}));return calls;}
test('checkout events reject client milestones, switched accounts and unverified design links',async t=>{
 const calls=db(t,false);assert.equal((await recordCheckout(request({journey_id:id,design_id:id,order_id:id}))).status,422);assert.equal((await recordCheckout(request(undefined,'other'))).status,409);assert.equal((await recordCheckout(request())).status,409);assert.ok(!calls.some(c=>c.sql.startsWith('insert')));
});
test('eligible checkout replays its original timestamp and requires current product rules',async t=>{
 const calls=db(t);const a=await recordCheckout(request()),b=await recordCheckout(request());assert.equal(a.status,200);assert.deepEqual(await a.json(),await b.json());
 const check=calls.find(c=>c.sql.startsWith('select j.journey_id'));assert.match(check.sql,/pv.version=p.current_version/);assert.match(check.sql,/v.source<>'CustomerUploaded' or v.product_version_id=pv.product_version_id/);assert.match(check.sql,/v.review_state='Approved'/);assert.match(check.sql,/analytics_design_attribution/);
 assert.ok(calls.filter(c=>c.sql.startsWith('insert')).every(c=>c.sql.includes('on conflict(journey_id) do nothing')));
});
test('checkout tracking remains off until explicitly activated',async t=>{
 const calls=db(t);process.env.ANALYTICS_CHECKOUT_TRACKING_ENABLED='false';try{assert.equal((await recordCheckout(request())).status,503);assert.ok(!calls.some(c=>c.sql.startsWith('insert')));}finally{process.env.ANALYTICS_CHECKOUT_TRACKING_ENABLED='true';}
});
