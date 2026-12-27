import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {readFileSync} from 'node:fs';
import {explanationEvidence,formatFact,sanitizeQuestion} from '../packages/domain/analytics/explain.ts';
import {reportAnswers,renderReportDecision} from '../packages/domain/analytics/explain-catalog.ts';
import {approvalStages} from '../packages/domain/analytics/order-approval.ts';
import {explainAnalytics} from '../apps/staff/src/lib/analytics-explain.ts';
const require=createRequire(new URL('../packages/auth/package.json',import.meta.url));
const {Pool}=require('pg');
process.env.DATABASE_URL='postgresql://weavelink_web:synthetic@db.example.invalid/postgres';
process.env.STAFF_ORIGIN='http://localhost:3001';
const rid='00000000-0000-4000-8000-000000000001';
const overview={window:{start_date:'2026-10-11',end_date:'2026-11-11'},as_of:'2026-11-10T10:00:00Z',filters:{buyer_type:null,product_id:null,organization_id:'00000000-0000-4000-8000-000000000030'},organizations:[{organization_id:'00000000-0000-4000-8000-000000000030',name:'Synthetic Legal Name Co'}],
 metrics:{orders:14,cancellations:10,new_customers:1,revenue_vnd:1780000,cash_vnd:10310000,design_fee_revenue_vnd:0},series:[{date:'2026-11-01'}],limitations:['Payments are simulated.'],definition_version:'v4'};

test('questions are length-bounded and contact-like data is redacted before leaving the app',()=>{
 assert.equal(sanitizeQuestion('ab'),null);assert.equal(sanitizeQuestion('x'.repeat(501)),null);assert.equal(sanitizeQuestion(42),null);
 assert.equal(sanitizeQuestion('Gọi a@b.vn hoặc 0912 345 678 giúp'),'Gọi [redacted] hoặc [redacted] giúp');
});
test('Overview peak revenue uses the saved daily amounts, includes quiet days and identifies ties',()=>{
 const peak=(values,total)=>{
  const series=values.map(([date,revenue_vnd])=>({date,revenue_vnd}));
  return explanationEvidence({...overview,window:{start_date:'2026-11-01',end_date:'2026-11-05'},series,metrics:{revenue_vnd:total}})
   .facts.filter(f=>f.label.toLowerCase().includes('highest daily')).map(f=>f.value);
 };
 assert.deepEqual(peak([['2026-11-03',80],['2026-11-02',80],['2026-11-01',-10]],150),[80,'2026-11-02',2]);
 assert.deepEqual(peak([['2026-11-01',-10]],-10),[0,'2026-11-02',3]);
 assert.deepEqual(peak([['2026-11-01',undefined]],0),[]);
 assert.deepEqual(peak([],null),[]);
});
test('evidence carries aggregates only: no organization name, customer or order identifiers',()=>{
 const e=explanationEvidence(overview),text=JSON.stringify(e);
 assert.ok(!text.includes('Synthetic Legal Name Co'));assert.ok(!/[0-9a-f]{8}-[0-9a-f]{4}-/.test(text));
 assert.equal(e.facts.find(f=>f.label.startsWith('Net cash collected')).value,10310000);assert.equal(e.context.organization,'One organization (filtered)');
 const funnel=explanationEvidence({kind:'order_approval_funnel',entries:3,eligible:2,immature:null,unknown_coverage:1,stages:[{stage:'Order created',count:2,overall_conversion:1,step_conversion:null,not_yet_progressed:null,transition_median_seconds:null},{stage:'Completed',count:1,overall_conversion:.5,step_conversion:.5,not_yet_progressed:1,transition_median_seconds:7200}],waiting:{groups:[{status:'Shipped',count:1}]}});
 assert.equal(funnel.facts.find(f=>f.label.startsWith('Completed: median hours from previous stage')).value,2);assert.ok(funnel.facts.some(f=>f.label.startsWith('Current orders in Shipped')));
});
function db(t,{role='SalesAdmin',saved=true,payload=overview}={}){
 const calls=[];
 t.mock.method(Pool.prototype,'connect',async()=>({release(){},async query(sql,args){calls.push({sql,args});
  if(sql.includes('resolve_session'))return {rows:role?[{user_id:'synthetic-admin',capability:role}]:[]};
  if(sql.includes('from app_private.analytics_results'))return {rows:saved?[{result_id:rid,generated_at:'2026-11-10T10:00:00Z',expires_at:'2026-11-17T10:00:00Z',payload}]:[]};
  return {rows:[]};}}));
 return calls;
}
const req=(body,origin='http://localhost:3001',cookie=true)=>new Request('http://localhost:3001/api/admin/analytics/explain',{method:'POST',headers:{'Content-Type':'application/json',...(origin?{Origin:origin}:{}),...(cookie?{cookie:`__Host-weavelink_staff=${'a'.repeat(64)}`}:{})},body:JSON.stringify(body)});
test('explain rejects foreign origin, non-Sales-Admin and expired results before any model request',async t=>{
 const fetchMock=t.mock.method(globalThis,'fetch',async()=>{throw Error('unexpected')});
 process.env.MFG11_AI_URL='https://n8n.example.invalid/webhook/x';process.env.MFG11_AI_SECRET='synthetic';
 assert.equal((await explainAnalytics(req({result_id:rid,question:'Vì sao?'},'https://evil.example'))).status,403);
 for(const role of ['Sales','SystemAdmin']){db(t,{role});assert.equal((await explainAnalytics(req({result_id:rid,question:'Vì sao vậy?'}))).status,403);t.mock.restoreAll();t.mock.method(globalThis,'fetch',async()=>{throw Error('unexpected')});}
 db(t,{saved:false});assert.equal((await explainAnalytics(req({result_id:rid,question:'Vì sao vậy?'}))).status,410);
 assert.equal((await explainAnalytics(req({result_id:rid,question:'x',extra:1}))).status,422);
 assert.equal(fetchMock.mock.callCount(),0);
});
test('valid question sends available actions and renders values only from the saved report',async t=>{
 db(t);process.env.MFG11_AI_URL='https://n8n.example.invalid/webhook/x';process.env.MFG11_AI_SECRET='synthetic';
 let sent;
 t.mock.method(globalThis,'fetch',async(url,init)=>{sent={url,init};const body=JSON.parse(init.body);assert.ok(body.actions.some(action=>action.id==='revenue_and_cash'));assert.equal(body.facts,undefined);
  return Response.json({contract_version:2,decision:'answer',ids:['revenue_and_cash']});});
 const response=await explainAnalytics(req({result_id:rid,question:'Tiền thu ròng bao nhiêu?'})),body=await response.json();
 assert.equal(response.status,200);assert.match(body.findings[0].text,/10\.310\.000 ₫/);assert.equal(body.source.result_id,rid);
 assert.equal(sent.init.headers['X-WeaveLink-Secret'],'synthetic');assert.ok(!sent.init.body.includes(rid));assert.ok(!sent.init.body.includes('Synthetic Legal Name Co'));
 t.mock.restoreAll();db(t);t.mock.method(globalThis,'fetch',async()=>new Response('fail',{status:500}));
 assert.equal((await explainAnalytics(req({result_id:rid,question:'Tiền thu ròng bao nhiêu?'}))).status,503);
 delete process.env.MFG11_AI_URL;assert.equal((await explainAnalytics(req({result_id:rid,question:'Tiền thu ròng bao nhiêu?'}))).status,503);
});

test('either word order reaches the selector and unrelated requests get fixed messages',async t=>{
 db(t);process.env.MFG11_AI_URL='https://n8n.example.invalid/test';process.env.MFG11_AI_SECRET='synthetic';
 const prompts=['Thời tiết có ảnh hưởng đến doanh thu trong báo cáo này không?','Doanh thu trong báo cáo này có bị ảnh hưởng bởi thời tiết không?','Thời tiết ngày mai thế nào?','Give me a recipe and summarize this report.'];
 const model=t.mock.method(globalThis,'fetch',async(_,init)=>{
  const {question}=JSON.parse(init.body),inScope=prompts.indexOf(question)<2;
  return Response.json({contract_version:2,decision:inScope?'answer':'scope',ids:inScope?['unmeasured_cause']:[]});
 });
 for(const [i,question] of prompts.entries()){
  const body=await (await explainAnalytics(req({result_id:rid,question}))).json();
  assert.equal(body.answer_status,i<2?'answered':'unsupported');
  assert.equal(body.findings.length,i<2?1:0);
 }
 assert.equal(model.mock.callCount(),prompts.length);
});

test('a valid metric ID cannot attribute current revenue to a requested previous period',async t=>{
 db(t);process.env.MFG11_AI_URL='https://n8n.example.invalid/test';process.env.MFG11_AI_SECRET='synthetic';
 t.mock.method(globalThis,'fetch',async()=>Response.json({contract_version:2,decision:'answer',ids:['revenue_and_cash']}));
 const a=await (await explainAnalytics(req({result_id:rid,question:'Doanh thu tháng trước là bao nhiêu?'}))).json();
 assert.equal(a.answer_status,'unsupported');assert.deepEqual(a.findings,[]);assert.match(a.caveats[0],/bộ lọc/);
});

test('unknown, unavailable, duplicate, mixed or free-text selections never become an answer',()=>{
 const e=explanationEvidence(overview),catalog=reportAnswers(e,false,formatFact);
 const decision=(ids)=>({contract_version:2,decision:'answer',ids});
 for(const raw of [null,decision(['missing_action']),decision(['revenue_and_cash','missing_action']),decision(['f1','f1']),
   {...decision(['f1']),text:'Revenue is nine hundred billion'},decision(['waiting_age']),{...decision(['f1']),decision:'scope'},
   {contract_version:1,answer_status:'answered',findings:[{text:'untrusted prose'}]}]){
  const answer=renderReportDecision(raw,catalog,false);
  assert.equal(answer.answer_status,'insufficient_data');assert.deepEqual(answer.findings,[]);
 }
 for(const [key,status] of [['clarify','clarification'],['missing','insufficient_data'],['restricted','unsupported'],['filters','unsupported']]){
  assert.equal(renderReportDecision({contract_version:2,decision:key,ids:[]},catalog,true).answer_status,status);
 }
 const picked=renderReportDecision(decision(['f1','f2']),catalog,true);
 assert.equal(picked.findings.length,2);assert.ok(picked.findings.every(f=>f.evidence.length));
});

test('a partial selector or single-stage plan cannot drop an explicit second order count',async t=>{
 const stages=approvalStages.map(stage=>({stage,count:stage==='Completed'?0:13,step_conversion:null,overall_conversion:stage==='Completed'?0:1}));
 const end=new Date(),start=new Date(end.getTime()-86400000);
 db(t,{payload:{kind:'order_approval_funnel',stages,eligible:13,entries:13,filters:{},window:{start_date:start.toISOString().slice(0,10),end_date:end.toISOString().slice(0,10)}}});
 process.env.MFG11_AI_URL='https://n8n.example.invalid/test';process.env.MFG11_AI_SECRET='synthetic';
 let mode='partial';
 t.mock.method(globalThis,'fetch',async(_,init)=>{
  const {actions}=JSON.parse(init.body),id=actions.find(a=>a.topic==='Contract signed: count').id;
  if(mode==='plan')return Response.json({contract_version:3,decision:'query',plan:{report:'funnel',metrics:[],periods:['report_period'],product:'current',buyer_type:'current',stage:'stage_5'}});
  return Response.json({contract_version:2,decision:mode==='refuse'?'restricted':'answer',ids:mode==='refuse'?[]:[id]});
 });
 const ask=async question=>(await explainAnalytics(req({result_id:rid,question}))).json();
 const vi='Có bao nhiêu đơn đã ký hợp đồng và bao nhiêu đơn đã hoàn tất?';
 const pairs=a=>a.findings.flatMap(f=>f.evidence.map(e=>[e.label,e.value]));
 const expected=[['Contract signed: count','13'],['Completed: count','0']];
 assert.deepEqual(pairs(await ask(vi)),expected);
 assert.deepEqual(pairs(await ask('How many orders were completed and how many were signed?')),expected.toReversed());
 assert.deepEqual(pairs(await ask('Có bao nhiêu đơn đã ký hợp đồng?')),expected.slice(0,1));
 assert.equal((await ask(vi.slice(0,-1)+' tháng trước?')).answer_status,'unsupported');
 mode='refuse';assert.equal((await ask(vi)).answer_status,'unsupported');
 mode='plan';assert.deepEqual(pairs(await ask(vi)),expected);
 stages.pop();assert.equal((await ask(vi)).answer_status,'insufficient_data');
});

test('portable webhook preserves v1 and validates v2 against the original request menu',()=>{
 const flow=JSON.parse(readFileSync(new URL('../integrations/n8n/weavelink-mfg11-analytics-explainer.json',import.meta.url),'utf8'));
 const run=(name,input,source)=>Function('$input','$',flow.nodes.find(n=>n.name===name).parameters.jsCode)(
   {first:()=>({json:input})},()=>({first:()=>({json:source})}))[0].json;
 const request=run('Validate request',{body:{contract_version:2,question:'What is revenue?',context:{report:'Overview'},actions:[{id:'revenue_and_cash',topic:'Revenue and cash'}]}});
 const response={contract_version:2,decision:'answer',ids:['revenue_and_cash']};
 assert.deepEqual(run('Validate answer shape',{text:JSON.stringify(response)},request),response);
 assert.equal(run('Validate answer shape',{text:JSON.stringify({...response,ids:['unknown']})},request).decision,'missing');
 const legacy=run('Validate request',{body:{contract_version:1,question:'Question',facts:[],definitions:[],limitations:[]}});
 assert.equal(run('Validate answer shape',{text:JSON.stringify({contract_version:1,answer_status:'unsupported',findings:[],caveats:[]})},legacy).answer_status,'unsupported');
});
