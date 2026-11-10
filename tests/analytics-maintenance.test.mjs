import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {maintainAnalytics} from '../apps/staff/src/lib/analytics-maintenance.ts';
const require=createRequire(new URL('../packages/auth/package.json',import.meta.url)),{Pool}=require('pg');
process.env.DATABASE_URL='postgresql://weavelink_web:synthetic@db.example.invalid/postgres';
process.env.ANALYTICS_WORKER_SECRET='a'.repeat(64);
process.env.SUPABASE_STORAGE_URL='https://synthetic.supabase.co';process.env.SUPABASE_STORAGE_SECRET='sb_secret_synthetic';
const request=(auth=true)=>new Request('http://localhost/api/internal/analytics-maintenance',{method:'POST',headers:auth?{authorization:`Bearer ${process.env.ANALYTICS_WORKER_SECRET}`}:{}});
test('maintenance denies unauthenticated access without database work',async t=>{t.mock.method(Pool.prototype,'connect',()=>{throw Error('Unexpected DB');});assert.equal((await maintainAnalytics(request(false))).status,403);});
test('failed storage deletion preserves the export record; only unreferenced expired results are eligible',async t=>{
 const calls=[];t.mock.method(Pool.prototype,'connect',async()=>({release(){},async query(sql,args){calls.push(sql);if(sql.includes('select export_id,storage_key'))return {rows:[{export_id:'00000000-0000-4000-8000-000000000001',storage_key:'analytics-exports/00000000-0000-4000-8000-000000000001.csv'}]};return {rows:[],rowCount:0};}}));
 t.mock.method(globalThis,'fetch',async()=>new Response('{}',{status:503}));
 const result=await maintainAnalytics(request());assert.equal(result.status,200);assert.equal((await result.json()).removed_exports,0);
 assert.ok(!calls.some(s=>s.startsWith('delete from app_private.analytics_export_requests')));
 assert.ok(calls.some(s=>s.startsWith('delete from app_private.analytics_results')&&s.includes('not exists')&&s.includes('expires_at<=statement_timestamp()')));
});
test('maintenance retires only through the bounded retention function and reports its counts',async t=>{
 const calls=[],counts={journeys:0,product_entries:0,design_links:0,checkouts:0,quote_links:0,order_links:0};
 t.mock.method(Pool.prototype,'connect',async()=>({release(){},async query(sql){calls.push(sql);if(sql.includes('analytics_retire_journey_facts'))return {rows:[{counts}]};return {rows:[],rowCount:0};}}));
 const result=await maintainAnalytics(request());assert.equal(result.status,200);assert.deepEqual((await result.json()).retired_journey_facts,counts);
 assert.ok(calls.some(s=>s.includes('analytics_retire_journey_facts(500)')));
 assert.ok(!calls.some(s=>/delete from app_private\.(orders|order_quotes|designs|payment_attempts|order_refunds|order_contracts)/.test(s)),'business records are never deleted');
});
test('a retention failure does not stop export recovery or result cleanup',async t=>{
 t.mock.method(Pool.prototype,'connect',async()=>({release(){},async query(sql){if(sql.includes('analytics_retire_journey_facts'))throw Error('function does not exist');return {rows:[],rowCount:0};}}));
 const result=await maintainAnalytics(request());assert.equal(result.status,200);assert.equal((await result.json()).retired_journey_facts,'unavailable');
});
