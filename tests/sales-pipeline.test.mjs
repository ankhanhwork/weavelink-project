import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {salesPipeline} from '../apps/staff/src/lib/sales-pipeline.ts';
const require=createRequire(new URL('../packages/auth/package.json',import.meta.url));
const {Pool}=require('pg');
process.env.DATABASE_URL='postgresql://weavelink_web:synthetic@db.example.invalid/postgres';
process.env.STAFF_ORIGIN='https://staff.example.invalid';
const cookie='__Host-weavelink_staff='+'a'.repeat(64);
const request=(body,extra={})=>new Request('https://staff.example.invalid/api/sales/pipeline',{method:'POST',headers:{cookie,origin:process.env.STAFF_ORIGIN,'content-type':'application/json','idempotency-key':crypto.randomUUID(),...extra},body:JSON.stringify(body)});
test('Sales API rejects CSRF, invalid keys, forged identity and unsafe versions before database access',async()=>{
 const body={action:'assign',consultation_id:crypto.randomUUID(),sales_user_id:crypto.randomUUID(),expected_version:1};
 assert.equal((await salesPipeline(request(body,{origin:'https://evil.example.invalid'}))).status,403);
 assert.equal((await salesPipeline(request(body,{'idempotency-key':'invalid'}))).status,422);
 assert.equal((await salesPipeline(request({...body,actor_id:crypto.randomUUID()}))).status,422);
 assert.equal((await salesPipeline(request({...body,expected_version:0}))).status,422);
 assert.equal((await salesPipeline(new Request('https://staff.example.invalid/api/sales/pipeline'))).status,401);
});
test('Sales API passes only a hashed session and validated command; database rejection rolls back',async t=>{
 const calls=[];
 t.mock.method(Pool.prototype,'connect',async()=>({query:async(sql,args)=>{calls.push({sql,args});if(sql.includes('sales_pipeline'))throw Object.assign(new Error('synthetic denied'),{code:'42501'});return {rows:[]};},release(){}}));
 const response=await salesPipeline(request({action:'classify',consultation_id:crypto.randomUUID(),expected_version:1,customer_model:'BusinessBuyer'}));
 assert.equal(response.status,403);
 const call=calls.find(c=>c.sql.includes('sales_pipeline'));
 assert.match(call.args[0],/^[a-f0-9]{64}$/);
 assert.notEqual(call.args[0],'a'.repeat(64));
 assert.ok(calls.some(c=>c.sql==='rollback'));
});

test('CRM filters call the scoped paginated read RPC',async t=>{
 const calls=[];t.mock.method(Pool.prototype,'connect',async()=>({query:async(sql,args)=>{calls.push({sql,args});return {rows:[{result:{leads:[],page:2}}]};},release(){}}));
 const r=await salesPipeline(new Request('https://staff.example.invalid/api/sales/pipeline?stage=QUALIFIED&model=BusinessBuyer&page=2',{headers:{cookie}}));assert.equal(r.status,200);
 const call=calls.find(c=>c.sql.includes('sales_pipeline_search'));assert.deepEqual(call.args.slice(1),['QUALIFIED','BusinessBuyer',null,2]);assert.match(call.args[0],/^[a-f0-9]{64}$/);
});

test('CRM rejects the retired Negotiation stage before querying the database',async t=>{
 let connected=false;t.mock.method(Pool.prototype,'connect',async()=>{connected=true;return {query:async()=>({rows:[{result:{leads:[]}}]}),release(){}};});
 const r=await salesPipeline(new Request('https://staff.example.invalid/api/sales/pipeline?stage=NEGOTIATION',{headers:{cookie}}));
 assert.equal(r.status,422);assert.equal(connected,false);
});

test('CRM review decisions validate Staff origin and call the locked review decision RPC',async t=>{
 const calls=[];t.mock.method(Pool.prototype,'connect',async()=>({query:async(sql,args)=>{calls.push({sql,args});return {rows:[{result:{status:'Approved'}}]};},release(){}}));
 const body={action:'review_decide',consultation_id:crypto.randomUUID(),review_id:crypto.randomUUID(),decision:'Approved',decision_note:''};
 const r=await salesPipeline(request(body));assert.equal(r.status,200);const call=calls.find(c=>c.sql.includes('sales_notes_reviews'));assert.equal(call.args[2],body.review_id);assert.equal(call.args[3],'Approved');
});
