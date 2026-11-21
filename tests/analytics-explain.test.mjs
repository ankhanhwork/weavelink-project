import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {explanationEvidence,renderExplanation,sanitizeQuestion} from '../packages/domain/analytics/explain.ts';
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
test('numbers render only from cited facts; free digits, uncited or unknown ids drop the finding',()=>{
 const e=explanationEvidence(overview),cash=e.facts.find(f=>f.label.startsWith('Net cash collected')).id,rev=e.facts.find(f=>f.label.startsWith('Recognized revenue')).id;
 const out=renderExplanation({contract_version:1,answer_status:'answered',findings:[
  {text:`Tiền thu ròng là {{${cash}}}, doanh thu là {{${rev}}}.`,evidence:[cash,rev]},
  {text:'Doanh thu tăng 20%.',evidence:[rev]},
  {text:`Sai nguồn {{${cash}}}.`,evidence:[rev]},
  {text:'Không tồn tại {{f999}}.',evidence:['f999']}],caveats:['Thanh toán là mô phỏng.','Có 3 lỗi.'],clarification:null},e);
 assert.equal(out.findings.length,1);assert.match(out.findings[0].text,/10\.310\.000 ₫/);assert.match(out.findings[0].text,/1\.780\.000 ₫/);
 assert.deepEqual(out.caveats,['Thanh toán là mô phỏng.','Một số nhận định đã bị loại vì không khớp với số liệu của báo cáo.']);
 assert.equal(renderExplanation({contract_version:1,answer_status:'answered',findings:[{text:'Tăng 5 lần',evidence:[]}],caveats:[]},e).answer_status,'insufficient_data');
 assert.throws(()=>renderExplanation({contract_version:2},e));
});

function db(t,{role='SalesAdmin',saved=true}={}){
 const calls=[];
 t.mock.method(Pool.prototype,'connect',async()=>({release(){},async query(sql,args){calls.push({sql,args});
  if(sql.includes('resolve_session'))return {rows:role?[{user_id:'synthetic-admin',capability:role}]:[]};
  if(sql.includes('from app_private.analytics_results'))return {rows:saved?[{result_id:rid,generated_at:'2026-11-10T10:00:00Z',expires_at:'2026-11-17T10:00:00Z',payload:overview}]:[]};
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
test('valid question sends aggregate evidence with the secret header and returns a validated answer',async t=>{
 db(t);process.env.MFG11_AI_URL='https://n8n.example.invalid/webhook/x';process.env.MFG11_AI_SECRET='synthetic';
 let sent;
 t.mock.method(globalThis,'fetch',async(url,init)=>{sent={url,init};const body=JSON.parse(init.body);const cash=body.facts.find(f=>f.label.startsWith('Net cash collected')).id;
  return Response.json({contract_version:1,answer_status:'answered',findings:[{text:`Tiền thu ròng {{${cash}}}.`,evidence:[cash]}],caveats:[],clarification:null});});
 const response=await explainAnalytics(req({result_id:rid,question:'Tiền thu ròng bao nhiêu?'})),body=await response.json();
 assert.equal(response.status,200);assert.match(body.findings[0].text,/10\.310\.000 ₫/);assert.equal(body.source.result_id,rid);
 assert.equal(sent.init.headers['X-WeaveLink-Secret'],'synthetic');assert.ok(!sent.init.body.includes(rid));assert.ok(!sent.init.body.includes('Synthetic Legal Name Co'));
 t.mock.restoreAll();db(t);t.mock.method(globalThis,'fetch',async()=>new Response('fail',{status:500}));
 assert.equal((await explainAnalytics(req({result_id:rid,question:'Tiền thu ròng bao nhiêu?'}))).status,503);
 delete process.env.MFG11_AI_URL;assert.equal((await explainAnalytics(req({result_id:rid,question:'Tiền thu ròng bao nhiêu?'}))).status,503);
});
test('US-4.4: speculation is always labelled as a hypothesis, garment words are not mistaken for hedges',()=>{
 const e=explanationEvidence(overview),rev=e.facts.find(f=>f.label.startsWith('Recognized revenue')).id;
 const out=renderExplanation({contract_version:1,answer_status:'answered',findings:[
  {kind:'fact',text:`Doanh thu là {{${rev}}}.`,evidence:[rev]},
  {kind:'fact',text:'Hủy đơn có thể làm lệch doanh thu và tiền thu.',evidence:[rev]},
  {kind:'hypothesis',text:'Thanh toán và hoàn tất diễn ra vào các ngày khác nhau.',evidence:[rev]},
  {text:'Giả thuyết: khách chờ duyệt mẫu lâu.',evidence:[rev]},
  {kind:'fact',text:'Đơn hàng may áo thun được tính theo ngày tạo.',evidence:[rev]}],caveats:[]},e);
 assert.deepEqual(out.findings.map(f=>f.kind),['fact','hypothesis','hypothesis','hypothesis','fact']);
 assert.ok(out.findings.filter(f=>f.kind==='hypothesis').every(f=>f.text.startsWith('Giả thuyết: ')&&!f.text.startsWith('Giả thuyết: Giả thuyết')));
});

test('US-4.2: another or relative period is answered without the model; findings naming another period are dropped',async t=>{
 const {asksOtherPeriod}=await import('../packages/domain/analytics/explain.ts');
 for(const q of ['Doanh thu tháng trước?','Revenue last month?','Tiền thu tháng 10?','Số đơn năm 2025','Hôm qua có bao nhiêu đơn?'])assert.equal(asksOtherPeriod(q),true,q);
 for(const q of ['Vì sao tiền thu ròng khác doanh thu?','Quý khách hủy bao nhiêu đơn?','Đơn may áo thun có bao nhiêu?'])assert.equal(asksOtherPeriod(q),false,q);
 const e=explanationEvidence(overview),rev=e.facts.find(f=>f.label.startsWith('Recognized revenue'));assert.match(rev.label,/kỳ báo cáo 2026-10-11 đến trước 2026-11-11/);
 const out=renderExplanation({contract_version:1,answer_status:'answered',findings:[{kind:'fact',text:`Doanh thu tháng trước là {{${rev.id}}}.`,evidence:[rev.id]}],caveats:[]},e);
 assert.equal(out.findings.length,0);assert.equal(out.answer_status,'insufficient_data');
 db(t);process.env.MFG11_AI_URL='https://n8n.example.invalid/webhook/x';process.env.MFG11_AI_SECRET='synthetic';
 const fetchMock=t.mock.method(globalThis,'fetch',async()=>{throw Error('unexpected')});
 const response=await explainAnalytics(req({result_id:rid,question:'Doanh thu của tháng trước là bao nhiêu?'})),body=await response.json();
 assert.equal(response.status,200);assert.equal(body.answer_status,'unsupported');assert.match(body.caveats[0],/2026-10-11/);assert.equal(fetchMock.mock.callCount(),0);
});
test('displayed sources omit the model-only period suffix',()=>{
 const e=explanationEvidence(overview),rev=e.facts.find(f=>f.label.startsWith('Recognized revenue'));
 const out=renderExplanation({contract_version:1,answer_status:'answered',findings:[{kind:'fact',text:`Doanh thu {{${rev.id}}}.`,evidence:[rev.id]}],caveats:[]},e);
 assert.equal(out.findings[0].evidence[0].label,'Recognized revenue');
});
