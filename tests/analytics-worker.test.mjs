import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {runAnalyticsExport} from '../apps/staff/src/lib/analytics-export-worker.ts';
const require=createRequire(new URL('../packages/auth/package.json',import.meta.url)),{Pool}=require('pg');
process.env.DATABASE_URL='postgresql://weavelink_web:synthetic@db.example.invalid/postgres';
process.env.SUPABASE_STORAGE_URL='https://synthetic.supabase.co';process.env.SUPABASE_STORAGE_SECRET='sb_secret_synthetic';
const id='00000000-0000-4000-8000-000000000001';
const job={actor_user_id:id,dataset:'customers',format:'csv',source_projection:{rows:[],context:{result_id:id,generated_at:'2026-11-09T00:00:00Z',source_watermark:'2026-11-09T00:00:00Z',definition_version:'v1',start_date:'2026-11-01',end_date:'2026-11-10',buyer_type:null,product_id:null,coverage:'Synthetic'}}};
function db(t,claim,allowed=true){const calls=[];t.mock.method(Pool.prototype,'connect',async()=>({release(){},async query(sql,args){calls.push({sql,args});if(sql.includes("set state='Running'"))return {rows:claim?[job]:[]};if(sql.includes('join app_private.staff_accounts'))return {rows:[],rowCount:allowed?1:0};return {rows:[]};}}));return calls;}
test('worker does nothing when another worker owns the lease',async t=>{const calls=db(t,false);t.mock.method(globalThis,'fetch',()=>{throw Error('Unexpected upload');});await runAnalyticsExport(id);assert.ok(!calls.some(c=>c.sql.includes("set state='Succeeded'")));});
test('worker rechecks commercial role and does not upload for revoked users',async t=>{const calls=db(t,true,false);t.mock.method(globalThis,'fetch',()=>{throw Error('Unexpected upload');});await runAnalyticsExport(id);assert.equal(calls.find(c=>c.sql.includes("set state='Failed'")).args[2],'SOURCE_UNAVAILABLE');});
test('successful upload commits only its own lease and releases pinned rows',async t=>{const calls=db(t,true);let uploads=0;t.mock.method(globalThis,'fetch',async()=>{uploads++;return new Response('{}');});await runAnalyticsExport(id);assert.equal(uploads,1);const done=calls.find(c=>c.sql.includes("set state='Succeeded'"));assert.match(done.sql,/lease_id=\$2/);assert.match(done.sql,/source_projection=null/);assert.equal(done.args[3],0);});
