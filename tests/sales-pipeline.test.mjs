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
 const call=calls.find(c=>c.sql.includes('sales_pipeline_board'));assert.deepEqual(call.args.slice(1),['QUALIFIED','BusinessBuyer',null,2,null,false,false,20]);assert.match(call.args[0],/^[a-f0-9]{64}$/);
});

test('Staff plan 1.5: Board filters (Unclassified tab, owner, awaiting, due missing, page size) are allowlisted',async t=>{
 const calls=[];t.mock.method(Pool.prototype,'connect',async()=>({query:async(sql,args)=>{calls.push({sql,args});return {rows:[{result:{leads:[]}}]};},release(){}}));
 const owner=crypto.randomUUID(),get=q=>salesPipeline(new Request(`https://staff.example.invalid/api/sales/pipeline?${q}`,{headers:{cookie}}));
 assert.equal((await get(`model=Unclassified&owner=${owner}&awaiting=1&due_missing=1&page_size=100`)).status,200);
 assert.deepEqual(calls.find(c=>c.sql.includes('sales_pipeline_board')).args.slice(1),[null,'Unclassified',null,1,owner,true,true,100]);
 const before=calls.length;
 for(const q of ['awaiting=yes','owner=not-a-uuid','page_size=101','model=Other','due_missing=0'])assert.equal((await get(q)).status,422,q);
 assert.equal(calls.length,before);
});

test('Staff plan 1.5: a failed stage gate returns its code and a readable reason',async t=>{
 t.mock.method(Pool.prototype,'connect',async()=>({query:async sql=>{if(sql.includes('sales_advance'))throw Object.assign(new Error('LOST_REASON_REQUIRED'),{code:'23514'});return {rows:[]};},release(){}}));
 const r=await salesPipeline(request({action:'stage',consultation_id:crypto.randomUUID(),expected_version:1,target_stage:'CLOSED_LOST',fields:{}}));
 const b=await r.json();assert.equal(r.status,422);assert.equal(b.error.code,'LOST_REASON_REQUIRED');assert.match(b.error.message,/reason/);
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

test('Staff plan 1.6: design consultation commands pass only allowlisted payloads to the CRM RPC',async t=>{
 const calls=[];t.mock.method(Pool.prototype,'connect',async()=>({query:async(sql,args)=>{calls.push({sql,args});return {rows:[{result:{version:2}}]};},release(){}}));
 const id=crypto.randomUUID(),design=crypto.randomUUID();
 assert.equal((await salesPipeline(request({action:'drop_design',consultation_id:id,expected_version:1,design_id:design}))).status,200);
 let call=calls.find(c=>c.sql.includes('sales_design_consultation'));assert.deepEqual([call.args[1],call.args[2],call.args[3],JSON.parse(call.args[4])],['drop_design',id,1,{design_id:design}]);
 assert.equal((await salesPipeline(request({action:'set_technical',consultation_id:id,expected_version:1,required:true,reason:'Vectorise logo'}))).status,200);
 call=calls.filter(c=>c.sql.includes('sales_design_consultation')).at(-1);assert.deepEqual(JSON.parse(call.args[4]),{required:true,reason:'Vectorise logo'});
 const before=calls.length;
 for(const body of [{action:'set_technical',consultation_id:id,expected_version:1,required:'yes',reason:''},{action:'set_checklist',consultation_id:id,expected_version:1,items:['colours']},{action:'mark_ready',consultation_id:id,expected_version:1,design_id:design},{action:'link_design',consultation_id:id,expected_version:1,design_id:'not-a-uuid'}])
  assert.equal((await salesPipeline(request(body))).status,422,body.action);
 assert.equal(calls.length,before);
});
