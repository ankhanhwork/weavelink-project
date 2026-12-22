import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {salesCaseDetail,salesPipeline,salesPipelineFocus} from '../apps/staff/src/lib/sales-pipeline.ts';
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
 const r=await salesPipeline(new Request('https://staff.example.invalid/api/sales/pipeline?stage=SAMPLE_CONTRACT&model=BusinessBuyer&page=2&scope=sales&q=SO-2026-0060&order_status=SampleShipped&product=Polo&from=2026-11-01&to=2026-11-30',{headers:{cookie}}));assert.equal(r.status,200);
 const call=calls.find(c=>c.sql.includes('sales_pipeline_workspace'));
 assert.deepEqual(call.args.slice(1),['SAMPLE_CONTRACT','BusinessBuyer','SO-2026-0060',2,null,false,false,20,true,'SampleShipped','Polo','2026-11-01','2026-11-30',false]);
 assert.match(call.args[0],/^[a-f0-9]{64}$/);
});

test('Staff plan 1.5: Board filters (Unclassified tab, owner, awaiting, due missing, page size) are allowlisted',async t=>{
 const calls=[];t.mock.method(Pool.prototype,'connect',async()=>({query:async(sql,args)=>{calls.push({sql,args});return {rows:[{result:{leads:[]}}]};},release(){}}));
 const owner=crypto.randomUUID(),get=q=>salesPipeline(new Request(`https://staff.example.invalid/api/sales/pipeline?${q}`,{headers:{cookie}}));
 assert.equal((await get(`model=Unclassified&owner=${owner}&awaiting=1&due_missing=1&page_size=100`)).status,200);
 assert.deepEqual(calls.find(c=>c.sql.includes('sales_pipeline_workspace')).args.slice(1,9),[null,'Unclassified',null,1,owner,true,true,100]);
 const before=calls.length;
 for(const q of ['awaiting=yes','owner=not-a-uuid','page_size=101','model=Other','due_missing=0','stage=QUALIFIED','unlinked=0','order_status=Other','from=2026-12-10&to=2026-12-01'])assert.equal((await get(q)).status,422,q);
 assert.equal(calls.length,before);
});

test('a direct order link uses the Sales scope and hides rejected records',async t=>{
 const calls=[];
 t.mock.method(Pool.prototype,'connect',async()=>({query:async(sql,args)=>{
  calls.push({sql,args});
  if(sql.includes('sales_pipeline_focus'))throw Object.assign(new Error('NOT_FOUND'),{code:'P0002'});
  return {rows:[]};
 },release(){}}));
 const order=crypto.randomUUID();
 const response=await salesPipelineFocus(new Request(`https://staff.example.invalid/api/sales/pipeline/order/${order}?scope=sales`,{headers:{cookie}}),order);
 assert.equal(response.status,404);
 assert.deepEqual(calls.find(call=>call.sql.includes('sales_pipeline_focus')).args.slice(1),[true,order]);
});

test('case board sends search and model filters to the scoped case query',async t=>{
 const calls=[];
 t.mock.method(Pool.prototype,'connect',async()=>({query:async(sql,args)=>{
  calls.push({sql,args});return {rows:[{result:{cases:[],total:0}}]};
 },release(){}}));
 const response=await salesPipeline(new Request('https://staff.example.invalid/api/sales/pipeline?cases=1&scope=sales&model=BusinessBuyer&q=SO-2026-0062&page=2',{headers:{cookie}}));
 assert.equal(response.status,200);
 const call=calls.find(row=>row.sql.includes('app_private.sales_cases'));
 assert.deepEqual(call.args.slice(1,5),[true,'BusinessBuyer',2,20]);
 assert.deepEqual(JSON.parse(call.args[5]),{q:'SO-2026-0062'});
});

test('case board accepts multiple order statuses and the Today period together',async t=>{
 const calls=[];
 t.mock.method(Pool.prototype,'connect',async()=>({query:async(sql,args)=>{
  calls.push({sql,args});return {rows:[{result:{cases:[],total:0}}]};
 },release(){}}));
 const get=q=>salesPipeline(new Request(`https://staff.example.invalid/api/sales/pipeline?${q}`,{headers:{cookie}}));
 assert.equal((await get('cases=1&period=today&order_status=PendingContract,SampleShipped,AwaitingDeposit')).status,200);
 const call=calls.find(row=>row.sql.includes('app_private.sales_cases'));
 assert.deepEqual(JSON.parse(call.args[5]),{order_status:'PendingContract,SampleShipped,AwaitingDeposit',period:'today'});
 for(const q of [
  'cases=1&period=tomorrow',
  'cases=1&order_status=PendingContract,Unknown',
  'cases=1&order_status=PendingContract,PendingContract',
  'order_status=PendingContract,SampleShipped',
 ])assert.equal((await get(q)).status,422,q);
});

test('a legacy order link resolves to its stable case reference',async t=>{
 const order=crypto.randomUUID(),caseId=crypto.randomUUID(),calls=[];
 t.mock.method(Pool.prototype,'connect',async()=>({query:async(sql,args)=>{
  calls.push({sql,args});return {rows:[{result:{order_id:order,case_id:caseId,reference:'SO-2026-0062'}}]};
 },release(){}}));
 const request=new Request(`https://staff.example.invalid/api/sales/pipeline/case/${order}?scope=sales&by=order`,{headers:{cookie}});
 const response=await salesCaseDetail(request,order);
 assert.equal((await response.json()).case_id,caseId);
 assert.deepEqual(calls.find(row=>row.sql.includes('sales_case_detail')).args.slice(1),[true,order,true]);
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

test('Removed CRM commands are refused before querying the database',async t=>{
 let connected=false;t.mock.method(Pool.prototype,'connect',async()=>{connected=true;return {query:async()=>({rows:[]}),release(){}};});
 const consultation_id=crypto.randomUUID(),id=crypto.randomUUID();
 for(const body of [{action:'review',consultation_id,body:'x',request_type:'Other'},{action:'review_decide',consultation_id,review_id:id,decision:'Approved',decision_note:''},{action:'link_design',consultation_id,expected_version:1,design_id:id}])
  assert.equal((await salesPipeline(request(body))).status,422,body.action);
 assert.equal(connected,false);
});

test('Staff plan 1.6: design consultation commands pass only allowlisted payloads to the CRM RPC',async t=>{
 const calls=[];t.mock.method(Pool.prototype,'connect',async()=>({query:async(sql,args)=>{calls.push({sql,args});return {rows:[{result:{version:2}}]};},release(){}}));
 const id=crypto.randomUUID(),design=crypto.randomUUID();
 assert.equal((await salesPipeline(request({action:'drop_design',consultation_id:id,expected_version:1,design_id:design}))).status,200);
 let call=calls.find(c=>c.sql.includes('sales_design_consultation'));assert.deepEqual([call.args[1],call.args[2],call.args[3],JSON.parse(call.args[4])],['drop_design',id,1,{design_id:design}]);
 assert.equal((await salesPipeline(request({action:'set_technical',consultation_id:id,expected_version:1,required:true,reason:'Vectorise logo'}))).status,200);
 call=calls.filter(c=>c.sql.includes('sales_design_consultation')).at(-1);assert.deepEqual(JSON.parse(call.args[4]),{required:true,reason:'Vectorise logo'});
 const before=calls.length;
 for(const body of [{action:'set_technical',consultation_id:id,expected_version:1,required:'yes',reason:''},{action:'set_checklist',consultation_id:id,expected_version:1,items:['colours']},{action:'mark_ready',consultation_id:id,expected_version:1,design_id:design},{action:'drop_design',consultation_id:id,expected_version:1,design_id:'not-a-uuid'}])
  assert.equal((await salesPipeline(request(body))).status,422,body.action);
 assert.equal(calls.length,before);
});

test('pipeline card shows one design badge by priority and short ages', async () => {
  const {designBadge,age}=await import('../apps/staff/src/lib/pipeline-card.ts');
  const now=Date.parse('2026-12-21T12:00:00Z');
  assert.equal(designBadge({stage:'ASSIGNED',design_due_at:'2026-12-20T00:00:00Z',design_readiness:'InReview'},now).label,'Overdue');
  assert.equal(designBadge({stage:'ASSIGNED',design_readiness:'InReview',design_source:'CustomerProvided'},now).label,'In review');
  assert.equal(designBadge({stage:'ASSIGNED',design_source:'DonySupportRequired'},now).label,'Dony design');
  assert.equal(designBadge({stage:'PROPOSAL_QUOTATION',order_id:'x',design_readiness:'ReadyForQuotation'},now),null);
  assert.equal(designBadge({stage:'CLOSED_LOST',design_due_at:'2020-01-01T00:00:00Z'},now),null);
  const {noSalesYet}=await import('../apps/staff/src/lib/pipeline-card.ts');
  assert.equal(noSalesYet({stage:'SAMPLE_CONTRACT',order_id:'o',order_date:'2026-12-20T11:00:00Z'},now),true);
  assert.equal(noSalesYet({stage:'SAMPLE_CONTRACT',order_id:'o',order_date:'2026-12-21T11:00:00Z'},now),false);
  assert.equal(noSalesYet({stage:'SAMPLE_CONTRACT',order_id:'o',order_date:'2026-12-01T00:00:00Z',owner_name:'A'},now),false);
  assert.equal(noSalesYet({stage:'CLOSED_WON',order_id:'o',order_date:'2026-12-01T00:00:00Z'},now),false);
  assert.deepEqual(['2026-12-21T11:30:00Z','2026-12-21T07:00:00Z','2026-12-18T12:00:00Z',null].map(t=>age(t,now)),['30m','5h','3d','']);
});

test('a board card moves only forward through the allowed gates, and order cards never move by hand', async () => {
  const {dropOn,canDrag}=await import('../apps/staff/src/lib/pipeline-move.ts');
  const lead=stage=>({stage,kind:'consultation',version:3});
  assert.deepEqual(dropOn(lead('LEAD_IN'),'ASSIGNED',true),{ok:true,via:'assign'});
  assert.equal(dropOn(lead('LEAD_IN'),'CONTACTED',true).ok,false);
  assert.equal(canDrag(lead('LEAD_IN'),false),false);
  assert.deepEqual(dropOn(lead('ASSIGNED'),'CONTACTED',false),{ok:true,via:'gates'});
  assert.deepEqual(dropOn(lead('CONTACTED'),'DESIGN_CONSULTATION',false),{ok:true,via:'gates'});
  assert.deepEqual(dropOn(lead('ASSIGNED'),'PROPOSAL_QUOTATION',false),{ok:true,via:'gates'});
  assert.equal(dropOn(lead('DESIGN_CONSULTATION'),'CONTACTED',true).ok,false);
  assert.deepEqual(dropOn(lead('CONTACTED'),'CLOSED_LOST',false),{ok:true,via:'lost'});
  for(const to of ['SAMPLE_CONTRACT','CLOSED_WON','LEAD_IN'])assert.equal(dropOn(lead('CONTACTED'),to,true).ok,false);
  assert.equal(canDrag({stage:'PROPOSAL_QUOTATION',kind:'order',order_id:'o1',version:2},true),false);
  assert.equal(canDrag(lead('CLOSED_LOST'),true),false);
});

test('pipeline card sits in the mockup column and says the next step', async () => {
  const {nextStep,place}=await import('../apps/staff/src/lib/pipeline-card.ts');
  const owned={owner_name:'Sales A'};
  assert.deepEqual(place({stage:'LEAD_IN'}),{col:'lead',sub:'Not contacted'});
  assert.deepEqual(place({stage:'LEAD_IN',request_status:'Submitted'}),{col:'design',sub:'To assess'});
  assert.deepEqual(place({stage:'PROPOSAL_QUOTATION'}),{col:'quote',sub:'No price requested yet'});
  assert.deepEqual(place({stage:'PROPOSAL_QUOTATION',order_id:'x',order_status:'AwaitingDigitalApproval'}),{col:'closing',sub:'Sample'});
  assert.equal(place({stage:'CLOSED_WON',order_id:'x',order_status:'InProduction'}).col,'production');
  assert.equal(place({stage:'CLOSED_WON',order_id:'x',order_status:'Cancelled'}).col,'lost');
  assert.deepEqual(nextStep({stage:'LEAD_IN'}),{who:'dony',label:'Assign a Sales'});
  assert.equal(nextStep({...owned,stage:'SAMPLE_CONTRACT',order_id:'x',order_status:'SampleShipped'}).who,'customer');
  assert.equal(nextStep({...owned,stage:'CLOSED_WON',order_id:'x',order_status:'Completed'}),null);
});
