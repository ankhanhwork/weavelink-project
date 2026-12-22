import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {readFileSync} from 'node:fs';
import {proposeQuery,queryPeriods,renderQuery,resolvePlan} from '../packages/domain/analytics/explain-query.ts';
import {explainAnalytics} from '../apps/staff/src/lib/analytics-explain.ts';
const require=createRequire(new URL('../packages/auth/package.json',import.meta.url));
const {Pool}=require('pg');
process.env.DATABASE_URL='postgresql://weavelink_web:synthetic@db.example.invalid/postgres';
process.env.STAFF_ORIGIN='http://localhost:3001';
const now=new Date('2026-12-22T09:00:00Z'),product='00000000-0000-4000-8000-000000000020',org='00000000-0000-4000-8000-000000000030';
const report={start_date:'2026-11-23',end_date:'2026-12-23'};
const context={now,periods:queryPeriods(now,report),products:[{id:'p1',product_id:product}],filters:{buyer_type:'Individual',product_id:null,organization_id:org},kind:'overview',window:report};
const open={...context,filters:{}};
const plan=(extra={})=>({report:'overview',metrics:['revenue'],periods:['last_month'],buyer_type:'current',product:'current',...extra});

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
   plan({buyer_type:'VIP'}),plan({buyer_type:undefined}),plan({product:'p2'}),plan({product:product}),plan({report:'orders'}),plan({report:undefined}),plan({stage:'stage_1'}),plan({state:'state_1'}),
   plan({report:'funnel',stage:'stage_99'}),plan({report:'waiting',state:'Shipped'}),plan({report:'ranking',metrics:['new_customers']}),plan({report:'ranking',metrics:[]})])assert.equal(resolvePlan(bad,context),null,JSON.stringify(bad));
 for(const dates of [{start:'2024-01-01',end:'2024-01-31'},{start:'2026-12-01',end:'2027-01-31'},{start:'2026-11-30',end:'2026-11-01'}])assert.equal(resolvePlan(plan({periods:[dates]}),context),'range');
});
test('only the exact open context runs without confirmation, and a confirmed plan resolves to the same query',()=>{
 assert.equal(resolvePlan(plan({periods:['report_period']}),context).sameContext,true);
 for(const extra of [{},{periods:['report_period'],buyer_type:'all'},{periods:['report_period'],product:'p1'},{periods:['report_period','last_month']}])assert.equal(resolvePlan(plan(extra),context).sameContext,false);
 assert.equal(resolvePlan(plan({report:'funnel',metrics:[],periods:['report_period']}),open).sameContext,false);
 assert.equal(resolvePlan(plan({report:'funnel',metrics:[],periods:['report_period']}),{...open,kind:'funnel'}).sameContext,true);
 const first=resolvePlan(plan({product:'p1',periods:['this_month','last_month']}),context),again=resolvePlan(JSON.parse(JSON.stringify(first.plan)),context);
 assert.deepEqual(again.queries.map(String),first.queries.map(String));assert.ok(!JSON.stringify(first.plan).includes(product));
 const offer=proposeQuery(first,[{product_id:product,name:'Synthetic polo'}],false);
 assert.equal(offer.answer_status,'proposal');assert.deepEqual(offer.findings,[]);assert.deepEqual(offer.proposal.periods,['01/11/2026 – 30/11/2026','01/12/2026 – 22/12/2026']);assert.match(offer.proposal.applied,/Synthetic polo · Khách cá nhân · Một tổ chức/);
});
test('order journey plans never drop an unsupported filter and keep the open follow-up mode',()=>{
 const funnel=plan({report:'funnel',metrics:[],stage:'stage_5'});
 assert.equal(resolvePlan(funnel,context),'filter');assert.equal(resolvePlan({...funnel,buyer_type:'ResellerShop'},open),'filter');
 assert.equal(resolvePlan(plan({report:'waiting',periods:['this_month','last_month']}),open),'one_period');assert.equal(resolvePlan(plan({report:'ranking',periods:['this_month','last_month']}),open),'one_period');
 const fixed=resolvePlan(funnel,{...open,kind:'funnel',observation:{mode:'fixed_follow_up',follow_up_days:14}});
 assert.deepEqual(Object.fromEntries(fixed.queries[0]),{start_date:'2026-11-01',end_date:'2026-12-01',observation_mode:'fixed_follow_up',follow_up_days:'14'});assert.equal(fixed.stage,4);
});
const result=(start,end,metrics,extra={})=>({result_id:start,as_of:'2026-12-22T09:00:00Z',expires_at:'2026-12-29T09:00:00Z',window:{start_date:start,end_date:end,available_end_exclusive:'2026-12-23'},filters:{buyer_type:null,product_id:null,organization_id:null},products:[],metrics,coverage:{financial:'Complete for the available records.'},...extra});
test('comparison arithmetic is computed from both reports and avoids misleading percentages',()=>{
 const text=(before,after,id='revenue',field='revenue_vnd')=>renderQuery({report:'overview',metrics:[id],filters:{},queries:[]},[result('2026-11-01','2026-12-01',{[field]:before}),result('2026-12-01','2026-12-23',{[field]:after})],false).findings[0].text;
 assert.match(text(1000000,1250000),/01\/12\/2026 – 22\/12\/2026\): 1\.250\.000 ₫\..*01\/11\/2026 – 30\/11\/2026\): 1\.000\.000 ₫\. Tăng 250\.000 ₫ \(25%\)\.$/);
 assert.match(text(200,150),/Giảm 50 ₫ \(25%\)\.$/);assert.match(text(0,5),/Tăng 5 ₫\.$/);assert.match(text(-10,5),/Tăng 15 ₫\.$/);
 assert.match(text(3,3,'orders','orders'),/Không đổi\.$/);
 const missing=text(null,5);assert.match(missing,/không có dữ liệu/);assert.ok(!/Tăng|Giảm/.test(missing));
 const answer=renderQuery({report:'overview',metrics:['cash'],filters:{},queries:[]},[result('2026-11-01','2026-12-01',{cash_vnd:1}),result('2026-12-01','2026-12-23',{cash_vnd:2},{coverage:{financial:'Incomplete: 1 order'}})],true);
 assert.equal(answer.caveats.length,3);assert.match(answer.caveats[0],/30 and 22 days/);assert.deepEqual(answer.queried.map(q=>q.result_id),['2026-11-01','2026-12-01']);
});

const answer=(report,reports,extra={})=>renderQuery({report,metrics:[],stage:null,state:null,filters:{},queries:[],...extra},reports,false);
test('rankings order products by the stated metric, name ties and never rank unavailable money',()=>{
 const rows=[['A',2,5],['B',9,5],['C',0,0]].map(([name,orders,revenue_vnd])=>({name,orders,revenue_vnd}));
 const a=answer('ranking',[result('2026-11-01','2026-12-01',{},{by_product:rows})],{metrics:['orders','revenue']});
 assert.match(a.findings[0].text,/dẫn đầu là B với 9/);assert.deepEqual(a.findings[0].evidence.map(e=>e.label),['1. B','2. A']);assert.match(a.findings[1].text,/2 sản phẩm cùng dẫn đầu với 5 ₫/);
 const none=answer('ranking',[result('2026-11-01','2026-12-01',{},{by_product:rows.map(r=>({...r,revenue_vnd:null,orders:0}))})],{metrics:['orders','revenue']});
 assert.match(none.findings[0].text,/không sản phẩm nào/);assert.match(none.findings[1].text,/không có dữ liệu/);
});
const funnelReport=(start,end,counts)=>result(start,end,undefined,{observation:{mode:'as_of'},eligible:counts[0],unknown_coverage:1,stages:['Order created','Digital design approved','Physical sample approved','Contract ready','Contract signed','Deposit accepted','Production started','Receipt recorded','Completed'].map((stage,i)=>({stage,count:counts[i],previous_denominator:i?counts[i-1]:null,overall_conversion:counts[0]?counts[i]/counts[0]:null,step_conversion:i&&counts[i-1]?counts[i]/counts[i-1]:null,transition_median_seconds:i?7200:null,transition_sample_size:counts[i]}))});
test('journey answers state counts, denominators and percentage points, and disclose unequal follow-up',()=>{
 const one=funnelReport('2026-11-01','2026-12-01',[10,8,8,8,4,4,4,4,3]),two=funnelReport('2026-12-01','2026-12-23',[20,10,10,10,10,2,2,2,2]);
 const whole=answer('funnel',[one]);assert.match(whole.findings[0].text,/“Hoàn tất”.*30% \(3\/10 đơn\)/);assert.match(whole.findings[1].text,/“Hợp đồng sẵn sàng” → “Hợp đồng đã ký” 50% \(4\/8\)/);
 const stage=answer('funnel',[one],{stage:4});assert.match(stage.findings[0].text,/40% \(4\/10 đơn\)\. Từ bước “Hợp đồng sẵn sàng”: 50%\. .*2 giờ \(4 đơn\)/);
 const both=answer('funnel',[one,two],{stage:4});assert.match(both.findings[0].text,/50% \(10\/20 đơn\).*40% \(4\/10 đơn\)\. Tăng 10 điểm phần trăm/);
 assert.ok(both.caveats.some(c=>/ít thời gian hơn/.test(c)));assert.ok(both.caveats.some(c=>/^2 đơn thiếu bằng chứng/.test(c)));assert.match(both.queried[0].href,/^\/admin\/analytics\/journey\?result_id=/);
 assert.match(answer('funnel',[funnelReport('2026-11-01','2026-12-01',Array(9).fill(0))]).findings[0].text,/N\/A \(0\/0/);
});
test('waiting answers use open states only and separate unmeasured orders',()=>{
 const group=(status,count,timed_count,median_seconds,terminal=false)=>({status,count,timed_count,median_seconds,min_seconds:60,max_seconds:864000,terminal,unknown_wait_count:terminal?0:count-timed_count});
 const r=result('2026-12-01','2026-12-23',undefined,{waiting:{groups:[group('AwaitingDeposit',5,4,172800),group('InProduction',1,1,259200),group('Shipped',2,0,null),group('Completed',90,0,null,true)]}});
 const all=answer('waiting',[r]);assert.match(all.findings[0].text,/đang chờ: 8\./);assert.match(all.findings[0].evidence[0].value,/^5 đơn · trung vị 2 ngày \(đo được 4 đơn\)$/);assert.match(all.findings[1].text,/“Đang sản xuất”, 3 ngày \(1 đơn/);assert.ok(all.caveats.some(c=>/Có 3 đơn chưa đủ/.test(c)));
 const one=answer('waiting',[r],{state:'AwaitingDeposit'});assert.match(one.findings[1].text,/ngắn nhất 1 phút, trung vị 2 ngày, dài nhất 10 ngày \(4 đơn/);
 assert.equal(answer('waiting',[r],{state:'SampleShipped'}).findings.length,1);
});

const rid='00000000-0000-4000-8000-000000000001';
function db(t,roles=['SalesAdmin']){
 const reads=[];let session=0;
 t.mock.method(Pool.prototype,'connect',async()=>({release(){},async query(sql,args){
  if(sql.includes('resolve_session'))return {rows:[{user_id:'synthetic-admin',capability:roles[Math.min(session++,roles.length-1)]}]};
  if(sql.includes('from app_private.analytics_results'))return {rows:[{result_id:rid,generated_at:'2026-12-22T09:00:00Z',expires_at:'2026-12-29T09:00:00Z',payload:{window:report,filters:{buyer_type:null,product_id:null,organization_id:org},products:[{product_id:product,name:'Synthetic polo'}],organizations:[{organization_id:org,name:'Synthetic Legal Name Co'}],metrics:{orders:1},by_product:[{product_id:product,name:'Synthetic polo',orders:1}],series:[]}}]};
  if(sql.includes('select distinct on (v.product_id)'))return {rows:[{product_id:product,name:'Synthetic polo'}]};
  if(sql.includes('select distinct on (btrim(buyer_tax_id))'))return {rows:[{organization_id:org,name:'Synthetic Legal Name Co'}]};
  if(sql.startsWith('with cohort')){reads.push(args);return {rows:[{orders:[],as_of:new Date().toISOString()}]};}
  if(sql.includes('with first_orders')){reads.push(args);return {rows:[{orders:7,cancellations:0,new_customers:0,series:[],order_projection:[],customer_projection:[],fin_orders:[],fin_payments:[],fin_refunds:[],as_of:new Date().toISOString()}]};}
  if(sql.includes('insert into app_private.analytics_results'))return {rows:[{result_id:`00000000-0000-4000-8000-00000000009${reads.length}`,generated_at:'x',expires_at:'y'}]};
  return {rows:[]};}}));
 return reads;
}
const ask=(question,extra={})=>explainAnalytics(new Request('http://localhost:3001/api/admin/analytics/explain',{method:'POST',headers:{'Content-Type':'application/json',Origin:'http://localhost:3001',cookie:`__Host-weavelink_staff=${'a'.repeat(64)}`},body:JSON.stringify({result_id:rid,question,...extra})}));
const planned=extra=>({report:'overview',metrics:['orders'],periods:['last_month'],buyer_type:'current',product:'current',stage:null,state:null,...extra});
const model=(t,p,seen=[])=>{process.env.MFG11_AI_URL='https://n8n.example.invalid/webhook/x';process.env.MFG11_AI_SECRET='synthetic';return t.mock.method(globalThis,'fetch',async(_,init)=>{seen.push(init.body);return Response.json({contract_version:3,decision:'query',ids:[],plan:p});});};
test('another context is proposed first, then runs once confirmed without a second model call',async t=>{
 const reads=db(t),seen=[],fetchMock=model(t,planned({periods:['this_month','last_month'],buyer_type:'BusinessBuyer',product:'p1'}),seen),question='So sánh đơn tháng này với tháng trước';
 const offer=await (await ask(question,{history:['Đơn của a@b.vn tháng này?']})).json();
 assert.equal(offer.answer_status,'proposal');assert.equal(offer.proposal.periods.length,2);assert.equal(reads.length,0);
 for(const secret of [rid,product,org,'Synthetic Legal Name Co','a@b.vn'])assert.ok(!seen[0].includes(secret));assert.deepEqual(JSON.parse(seen[0]).history,['Đơn của [redacted] tháng này?']);
 const body=await (await ask(question,{plan:offer.proposal.plan})).json();
 assert.equal(body.answer_status,'answered');assert.match(body.findings[0].text,/: 7\./);assert.equal(body.queried.length,2);assert.equal(body.source.result_id,rid);
 assert.equal(reads.length,2);assert.deepEqual(reads[0].slice(2),['BusinessBuyer',product,org]);assert.equal(fetchMock.mock.callCount(),1);
});
test('the open context answers from the saved report without refreshing it',async t=>{
 const reads=db(t);model(t,planned({report:'ranking',periods:['report_period'],product:'all'}));
 const body=await (await ask('Sản phẩm nào nhiều đơn nhất?')).json();
 assert.equal(body.answer_status,'answered');assert.match(body.findings[0].text,/dẫn đầu là Synthetic polo với 1/);assert.equal(body.queried[0].result_id,rid);assert.equal(reads.length,0);
});
test('invalid plans, long histories and roles lost during the model call read no new data',async t=>{
 const start=(p,roles)=>{t.mock.restoreAll();const reads=db(t,roles);model(t,p);return reads;};
 let reads=start(planned({metrics:['profit']}));assert.equal((await (await ask('Lợi nhuận tháng trước?')).json()).answer_status,'insufficient_data');
 for(const extra of [{plan:planned({metrics:['profit']})},{plan:'select 1'},{plan:null},{history:'x'},{history:['a','b','c','d']}])assert.equal((await ask('Đơn tháng trước?',extra)).status,422);assert.equal(reads.length,0);
 reads=start(planned({periods:[{start:'2020-01-01',end:'2020-01-31'}]}));assert.match((await (await ask('Đơn tháng 1/2020?')).json()).caveats[0],/12 tháng/);assert.equal(reads.length,0);
 reads=start(planned({report:'funnel',metrics:[]}));assert.match((await (await ask('Tỷ lệ hoàn tất tháng trước?')).json()).caveats[0],/nhóm khách hoặc tổ chức/);assert.equal(reads.length,0);
 reads=start(planned(),['SalesAdmin','Sales']);assert.equal((await ask('Đơn tháng trước?')).status,403);
 reads=start(planned(),['Sales']);assert.equal((await ask('Đơn tháng trước?',{plan:planned()})).status,403);assert.equal(reads.length,0);
});
test('answers are saved to the asker\'s own chat; proposals are not, and a failed save still answers',async t=>{
 const {analyticsConversations}=await import('../apps/staff/src/lib/analytics-conversations.ts'),chat='00000000-0000-4000-8000-0000000000aa',saves=[];let broken=false;
 const start=p=>{t.mock.restoreAll();db(t);const connect=Pool.prototype.connect;t.mock.method(Pool.prototype,'connect',async()=>{const c=await connect();return {release(){},async query(sql,args){
  if(sql.includes('analytics_conversations')){if(broken)throw Error('missing table');if(sql.startsWith('insert')){saves.push(args);return {rows:[]};}
   assert.equal(args[0],'synthetic-admin');return {rows:sql.includes('title')?[{conversation_id:chat,title:'Q',updated_at:'x'}]:args[1]&&args[1]!==chat?[]:[{conversation_id:chat,exchanges:[{question:'Q'}]}]};}
  return c.query(sql,args);}};});model(t,p);};
 start(planned());const question='Đơn tháng trước của a@b.vn?',offer=await (await ask(question,{conversation_id:chat})).json();
 assert.equal(offer.answer_status,'proposal');assert.equal(saves.length,0);
 const body=await (await ask(question,{conversation_id:chat,plan:offer.proposal.plan})).json();
 assert.equal(body.saved,true);assert.deepEqual(saves[0].slice(0,2),['synthetic-admin',chat]);
 const [stored]=JSON.parse(saves[0][2]);assert.equal(stored.question,'Đơn tháng trước của [redacted]');assert.equal(stored.answer.source.href,`/admin/analytics?result_id=${rid}`);assert.deepEqual(stored.answer.findings,body.findings);
 broken=true;const unsaved=await (await ask(question,{conversation_id:chat,plan:offer.proposal.plan})).json();assert.equal(unsaved.answer_status,'answered');assert.equal(unsaved.saved,false);
 assert.equal((await ask(question,{conversation_id:'x'})).status,422);
 const get=(query='',cookie=`__Host-weavelink_staff=${'a'.repeat(64)}`)=>analyticsConversations(new Request(`http://localhost:3001/api/admin/analytics/explain${query}`,{headers:{cookie}}));
 assert.equal((await get()).status,503);broken=false;
 assert.deepEqual(await (await get()).json(),{conversation_id:chat,exchanges:[{question:'Q'}],conversations:[{conversation_id:chat,title:'Q',updated_at:'x'}]});
 const fresh='00000000-0000-4000-8000-0000000000bb';assert.deepEqual((({conversation_id,exchanges})=>({conversation_id,exchanges}))(await (await get(`?conversation_id=${fresh}`)).json()),{conversation_id:fresh,exchanges:[]});
 assert.equal((await get('?conversation_id=x')).status,422);assert.equal((await get('','')).status,401);
 t.mock.restoreAll();db(t,['Sales']);assert.equal((await get()).status,403);
});
test('portable workflow routes contract v3 to its own planner and checks the response shape',()=>{
 const flow=JSON.parse(readFileSync(new URL('../integrations/n8n/weavelink-mfg11-analytics-explainer.json',import.meta.url),'utf8'));
 const run=(name,input,source)=>Function('$input','$',flow.nodes.find(n=>n.name===name).parameters.jsCode)({first:()=>({json:input})},()=>({first:()=>({json:source})}))[0].json;
 const request=run('Validate request',{body:{contract_version:3,history:['Q0?'],question:'Q?',context:{},actions:[{id:'f1',topic:'Orders'}],query:{report:'overview',metrics:[{id:'orders'}],periods:[{id:'today'}],products:[],stages:[{id:'stage_1'}],states:[{id:'state_1'}]}}});
 assert.equal(request.contract_version,3);assert.deepEqual(request.history,['Q0?']);
 const check=r=>run('Validate answer shape',{text:JSON.stringify(r)},request);
 assert.equal(check({decision:'query',ids:[],plan:{metrics:['orders']}}).decision,'query');assert.deepEqual(check({decision:'answer',ids:['f1'],plan:null}).ids,['f1']);
 for(const bad of [{decision:'query',ids:[]},{decision:'answer',ids:['f2']},{decision:'drop',ids:[]},null])assert.equal(check(bad).decision,'missing');
 assert.throws(()=>run('Validate request',{body:{contract_version:3,question:'Q?',actions:[]}}));
 assert.deepEqual(flow.connections['Is query request'].main.map(b=>b[0].node),['Plan analytics query','Grounded analytics answer']);assert.notEqual(flow.active,true);
});
