import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {readFileSync} from 'node:fs';
import {queryPeriods,renderQuery,resolvePlan} from '../packages/domain/analytics/explain-query.ts';
import {explainAnalytics} from '../apps/staff/src/lib/analytics-explain.ts';
const require=createRequire(new URL('../packages/auth/package.json',import.meta.url));
const {Pool}=require('pg');
process.env.DATABASE_URL='postgresql://weavelink_web:synthetic@db.example.invalid/postgres';
process.env.STAFF_ORIGIN='http://localhost:3001';
const now=new Date('2026-12-22T09:00:00Z'),product='00000000-0000-4000-8000-000000000020',org='00000000-0000-4000-8000-000000000030';
const report={start_date:'2026-11-23',end_date:'2026-12-23'};
const context={now,periods:queryPeriods(now,report),products:[{id:'p1',product_id:product}],filters:{buyer_type:'Individual',product_id:null,organization_id:org}};
const plan=(extra={})=>({metrics:['revenue'],periods:['last_month'],buyer_type:'current',product:'current',...extra});

test('named periods follow the Vietnam calendar, end today and stay inside the reporting history',()=>{
 const p=Object.fromEntries(context.periods.map(x=>[x.id,[x.start,x.end]]));
 assert.deepEqual(p.this_month,['2026-12-01','2026-12-22']);assert.deepEqual(p.last_month,['2026-11-01','2026-11-30']);
 assert.deepEqual(p.this_week,['2026-12-21','2026-12-22']);assert.deepEqual(p.last_week,['2026-12-14','2026-12-20']);
 assert.deepEqual(p.last_quarter,['2026-07-01','2026-09-30']);assert.deepEqual(p.month_2026_02,['2026-02-01','2026-02-28']);
 assert.deepEqual(p.report_period,['2026-11-23','2026-12-22']);assert.deepEqual(p.before_report_period,['2026-10-24','2026-11-22']);
 assert.ok(!('month_2025_12' in p));
 // 23:30 UTC is already the next morning in Vietnam, here a Monday in a new year.
 const y=Object.fromEntries(queryPeriods(new Date('2027-01-31T17:30:00Z'),report).map(x=>[x.id,[x.start,x.end]]));
 assert.deepEqual(y.this_week,['2027-02-01','2027-02-01']);assert.deepEqual(y.last_month,['2027-01-01','2027-01-31']);
});
test('a plan becomes the same query as Apply and keeps filters the question did not change',()=>{
 const one=resolvePlan(plan({product:'p1'}),context);
 assert.deepEqual(Object.fromEntries(one.queries[0]),{start_date:'2026-11-01',end_date:'2026-12-01',buyer_type:'Individual',product_id:product,organization_id:org});
 const two=resolvePlan(plan({periods:['this_month','last_month'],buyer_type:'all'}),context);
 assert.deepEqual(two.queries.map(q=>q.get('start_date')),['2026-11-01','2026-12-01']);assert.equal(two.queries[0].get('buyer_type'),null);
 assert.equal(resolvePlan(plan({periods:[{start:'2026-11-05',end:'2026-11-05'}]}),context).queries[0].get('end_date'),'2026-11-06');
});
test('anything outside the allowlist is rejected before a query runs',()=>{
 for(const bad of [null,'x',{...plan(),sql:'select 1'},plan({metrics:[]}),plan({metrics:['profit']}),plan({metrics:['constructor']}),plan({metrics:['revenue','revenue']}),
   plan({periods:[]}),plan({periods:['last_month','this_month','today']}),plan({periods:['last_month','month_2026_11']}),plan({periods:['someday']}),plan({periods:[{start:'2026-11-01'}]}),
   plan({periods:[{start:"2026-11-01' or 1=1",end:'2026-11-02'}]}),plan({periods:[{start:'2026-13-01',end:'2026-13-02'}]}),
   plan({buyer_type:'VIP'}),plan({buyer_type:undefined}),plan({product:'p2'}),plan({product:product})])assert.equal(resolvePlan(bad,context),null,JSON.stringify(bad));
 for(const dates of [{start:'2024-01-01',end:'2024-01-31'},{start:'2026-12-01',end:'2027-01-31'},{start:'2026-11-30',end:'2026-11-01'}])assert.equal(resolvePlan(plan({periods:[dates]}),context),'range');
});
const result=(start,end,metrics,extra={})=>({result_id:start,as_of:'2026-12-22T09:00:00Z',expires_at:'2026-12-29T09:00:00Z',window:{start_date:start,end_date:end,available_end_exclusive:'2026-12-23'},filters:{buyer_type:null,product_id:null,organization_id:null},products:[],metrics,coverage:{financial:'Complete for the available records.'},...extra});
test('comparison arithmetic is computed from both reports and avoids misleading percentages',()=>{
 const text=(before,after,id='revenue',field='revenue_vnd')=>renderQuery({metrics:[id],queries:[]},[result('2026-11-01','2026-12-01',{[field]:before}),result('2026-12-01','2026-12-23',{[field]:after})],false).findings[0].text;
 assert.match(text(1000000,1250000),/01\/12\/2026 – 22\/12\/2026\): 1\.250\.000 ₫\..*01\/11\/2026 – 30\/11\/2026\): 1\.000\.000 ₫\. Tăng 250\.000 ₫ \(25%\)\.$/);
 assert.match(text(200,150),/Giảm 50 ₫ \(25%\)\.$/);assert.match(text(0,5),/Tăng 5 ₫\.$/);assert.match(text(-10,5),/Tăng 15 ₫\.$/);
 assert.match(text(3,3,'orders','orders'),/Không đổi\.$/);
 const missing=text(null,5);assert.match(missing,/không có dữ liệu/);assert.ok(!/Tăng|Giảm/.test(missing));
 const answer=renderQuery({metrics:['cash'],queries:[]},[result('2026-11-01','2026-12-01',{cash_vnd:1}),result('2026-12-01','2026-12-23',{cash_vnd:2},{coverage:{financial:'Incomplete: 1 order'}})],true);
 assert.equal(answer.caveats.length,3);assert.match(answer.caveats[0],/30 and 22 days/);assert.deepEqual(answer.queried.map(q=>q.result_id),['2026-11-01','2026-12-01']);
});

const rid='00000000-0000-4000-8000-000000000001';
function db(t,roles=['SalesAdmin']){
 const reads=[];let session=0;
 t.mock.method(Pool.prototype,'connect',async()=>({release(){},async query(sql,args){
  if(sql.includes('resolve_session'))return {rows:[{user_id:'synthetic-admin',capability:roles[Math.min(session++,roles.length-1)]}]};
  if(sql.includes('from app_private.analytics_results'))return {rows:[{result_id:rid,generated_at:'2026-12-22T09:00:00Z',expires_at:'2026-12-29T09:00:00Z',payload:{window:report,filters:{buyer_type:null,product_id:null,organization_id:org},products:[{product_id:product,name:'Synthetic polo'}],organizations:[{organization_id:org,name:'Synthetic Legal Name Co'}],metrics:{orders:1},series:[]}}]};
  if(sql.includes('select distinct on (v.product_id)'))return {rows:[{product_id:product,name:'Synthetic polo'}]};
  if(sql.includes('select distinct on (btrim(buyer_tax_id))'))return {rows:[{organization_id:org,name:'Synthetic Legal Name Co'}]};
  if(sql.includes('with first_orders')){reads.push(args);return {rows:[{orders:7,cancellations:0,new_customers:0,series:[],order_projection:[],customer_projection:[],fin_orders:[],fin_payments:[],fin_refunds:[],as_of:new Date().toISOString()}]};}
  if(sql.includes('insert into app_private.analytics_results'))return {rows:[{result_id:`00000000-0000-4000-8000-00000000009${reads.length}`,generated_at:'x',expires_at:'y'}]};
  return {rows:[]};}}));
 return reads;
}
const ask=question=>explainAnalytics(new Request('http://localhost:3001/api/admin/analytics/explain',{method:'POST',headers:{'Content-Type':'application/json',Origin:'http://localhost:3001',cookie:`__Host-weavelink_staff=${'a'.repeat(64)}`},body:JSON.stringify({result_id:rid,question})}));
test('Overview questions run the planned query, cite the new report and send no identifiers to the model',async t=>{
 process.env.MFG11_AI_URL='https://n8n.example.invalid/webhook/x';process.env.MFG11_AI_SECRET='synthetic';
 const reads=db(t);let sent;
 t.mock.method(globalThis,'fetch',async(_,init)=>{sent=init.body;return Response.json({contract_version:3,decision:'query',ids:[],plan:{metrics:['orders'],periods:['this_month','last_month'],buyer_type:'BusinessBuyer',product:'p1'}});});
 const body=await (await ask('So sánh đơn tháng này với tháng trước')).json();
 assert.equal(body.answer_status,'answered');assert.match(body.findings[0].text,/: 7\./);assert.equal(body.queried.length,2);assert.equal(body.source.result_id,rid);
 assert.equal(reads.length,2);assert.deepEqual(reads[0].slice(2),['BusinessBuyer',product,org]);
 for(const secret of [rid,product,org,'Synthetic Legal Name Co'])assert.ok(!sent.includes(secret));
});
test('an invalid plan, an out-of-history period or a role lost during the model call reads no new data',async t=>{
 const answer=(p,roles)=>{t.mock.restoreAll();const reads=db(t,roles);t.mock.method(globalThis,'fetch',async()=>Response.json({contract_version:3,decision:'query',ids:[],plan:p}));return reads;};
 const good={metrics:['orders'],periods:['last_month'],buyer_type:'current',product:'current'};
 let reads=answer({...good,metrics:['profit']});assert.equal((await (await ask('Lợi nhuận tháng trước?')).json()).answer_status,'insufficient_data');assert.equal(reads.length,0);
 reads=answer({...good,periods:[{start:'2020-01-01',end:'2020-01-31'}]});assert.match((await (await ask('Đơn tháng 1/2020?')).json()).caveats[0],/12 tháng/);assert.equal(reads.length,0);
 reads=answer(good,['SalesAdmin','Sales']);assert.equal((await ask('Đơn tháng trước?')).status,403);assert.equal(reads.length,0);
});
test('portable workflow routes contract v3 to its own planner and checks the response shape',()=>{
 const flow=JSON.parse(readFileSync(new URL('../integrations/n8n/weavelink-mfg11-analytics-explainer.json',import.meta.url),'utf8'));
 const run=(name,input,source)=>Function('$input','$',flow.nodes.find(n=>n.name===name).parameters.jsCode)({first:()=>({json:input})},()=>({first:()=>({json:source})}))[0].json;
 const request=run('Validate request',{body:{contract_version:3,question:'Q?',context:{},actions:[{id:'f1',topic:'Orders'}],query:{metrics:[{id:'orders'}],periods:[{id:'today'}],products:[]}}});
 assert.equal(request.contract_version,3);
 const check=r=>run('Validate answer shape',{text:JSON.stringify(r)},request);
 assert.equal(check({decision:'query',ids:[],plan:{metrics:['orders']}}).decision,'query');assert.deepEqual(check({decision:'answer',ids:['f1'],plan:null}).ids,['f1']);
 for(const bad of [{decision:'query',ids:[]},{decision:'answer',ids:['f2']},{decision:'drop',ids:[]},null])assert.equal(check(bad).decision,'missing');
 assert.throws(()=>run('Validate request',{body:{contract_version:3,question:'Q?',actions:[]}}));
 assert.deepEqual(flow.connections['Is query request'].main.map(b=>b[0].node),['Plan analytics query','Grounded analytics answer']);assert.notEqual(flow.active,true);
});
