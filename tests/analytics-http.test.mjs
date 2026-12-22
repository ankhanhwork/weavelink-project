import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {analyticsOverview} from '../apps/staff/src/lib/analytics.ts';
const require=createRequire(new URL('../packages/auth/package.json',import.meta.url));
const {Pool}=require('pg');
process.env.DATABASE_URL='postgresql://weavelink_web:synthetic@db.example.invalid/postgres';
const request=(query='',cookie=true)=>new Request(`http://localhost:3001/api/admin/analytics${query}`,{headers:cookie?{cookie:`__Host-weavelink_staff=${'a'.repeat(64)}`}:{}});
function database(t,role='SalesAdmin') {
 const calls=[];
 t.mock.method(Pool.prototype,'connect',async()=>({release(){},async query(sql,args){
  calls.push({sql,args});
  if(sql.includes('resolve_session'))return {rows:role?[{user_id:'synthetic-admin',capability:role}]:[]};
  if(sql.includes('select distinct on (v.product_id)'))return {rows:[{product_id:'00000000-0000-4000-8000-000000000020',name:'Historical synthetic product'}]};
  if(sql.includes('select distinct on (btrim(buyer_tax_id))'))return {rows:[{organization_id:'00000000-0000-4000-8000-000000000030',name:'Synthetic organization'}]};
  if(sql.includes('with first_orders'))return {rows:[{orders:2,cancellations:1,new_customers:1,series:[{date:'2026-11-01',orders:2,new_customers:1}],order_projection:[{order_id:'00000000-0000-4000-8000-000000000010'}],customer_projection:[{customer_id:'00000000-0000-4000-8000-000000000011'}],fin_orders:[],fin_payments:[],fin_refunds:[],as_of:new Date().toISOString()}]};
  if(sql.includes('insert into app_private.analytics_results'))return {rows:[{result_id:'00000000-0000-4000-8000-000000000001',generated_at:'2026-11-09T00:00:00Z',expires_at:'2026-11-16T00:00:00Z'}]};
  if(sql.includes('select result_id,generated_at,expires_at,payload'))return {rows:args[0].endsWith('1')?[{result_id:args[0],generated_at:'2026-11-09T00:00:00Z',expires_at:'2026-11-16T00:00:00Z',payload:{metrics:{orders:17},window:{start_date:'2025-11-10'},as_of:'2026-11-09T00:00:00Z'}}]:[]};
  return {rows:[]};
 }}));
 return calls;
}
test('analytics rejects missing, expired and non-commercial sessions before reading orders',async t=>{
 assert.equal((await analyticsOverview(request('',false))).status,401);
 for(const role of [null,'Sales','SystemAdmin','Customer']) {
  const calls=database(t,role);
  assert.equal((await analyticsOverview(request())).status,role?403:401);
  assert.ok(!calls.some(c=>c.sql.includes('with first_orders')));
  t.mock.restoreAll();
 }
});
test('unsupported, duplicate and partial filters never broaden the query',async t=>{
 const calls=database(t);
 for(const query of ['?product_id=unknown','?buyer_type=Unknown','?buyer_type=ResellerShop','?buyer_type=BusinessBuyer&buyer_type=Individual','?start_date=2026-01-01','?start_date=a&start_date=b&end_date=c'])
  assert.equal((await analyticsOverview(request(query))).status,422);
 assert.ok(!calls.some(c=>c.sql.includes('with first_orders')));
});
test('buyer filter is bound to immutable order type after finding global first orders',async t=>{
 const calls=database(t),response=await analyticsOverview(request('?buyer_type=Individual'));
 assert.equal(response.status,200);
 assert.equal((await response.json()).filters.buyer_type,'Individual');
 const read=calls.find(c=>c.sql.includes('with first_orders'));
 assert.equal(read.args[2],'Individual');
 assert.match(read.sql,/distinct on \(customer_id\)/);
 assert.match(read.sql,/order by customer_id,created_at,order_id/);
 assert.ok(!read.sql.split('), cohort')[0].includes('$3'));
});
test('authorized result carries financial totals, revenue projection and no public cache',async t=>{
 const calls=database(t), response=await analyticsOverview(request()),body=await response.json();
 assert.equal(response.status,200); assert.equal(body.metrics.orders,2);
 assert.equal(body.metrics.revenue_vnd,0); assert.equal(body.metrics.cash_vnd,0);
 assert.match(body.coverage.financial,/^Complete/);assert.ok(body.supported_datasets.includes('revenue'));
 assert.match(response.headers.get('cache-control'),/no-store/);
 assert.ok(calls.some(c=>c.sql.includes("set_config('app.order_role'")&&c.args[1]==='SalesAdmin'));
 assert.ok(body.result_id);assert.ok(body.expires_at);assert.equal(body.replayed,false);
 const write=calls.find(c=>c.sql.startsWith('insert into app_private.analytics_results')),persisted=JSON.parse(write.args[0]),projection=JSON.parse(write.args[1]);
 assert.deepEqual(persisted.metrics,body.metrics);assert.deepEqual(persisted.series,body.series);
 assert.deepEqual(persisted.supported_datasets,['revenue','orders','customers']);assert.ok(projection.revenue.length>=30);assert.ok(projection.revenue.every(r=>r.currency==='VND'));
 assert.equal(projection.orders[0].order_id,'00000000-0000-4000-8000-000000000010');
 assert.equal(projection.customers[0].customer_id,'00000000-0000-4000-8000-000000000011');
 assert.ok(!JSON.stringify(body).includes('00000000-0000-4000-8000-000000000010'));
});
test('saved result replays original projection without recomputation or date revalidation',async t=>{
 const calls=database(t),response=await analyticsOverview(request('?result_id=00000000-0000-4000-8000-000000000001'));
 assert.equal(response.status,200);const body=await response.json();
 assert.equal(body.metrics.orders,17);assert.equal(body.replayed,true);
 assert.equal(body.expires_at,'2026-11-16T00:00:00Z');
 assert.ok(!calls.some(c=>c.sql.includes('with first_orders')||c.sql.startsWith('insert')));
 assert.match(calls.find(c=>c.sql.startsWith('select result_id')).sql,/expires_at>statement_timestamp\(\)/);
});
test('expired, missing or malformed results never silently run a fresh query',async t=>{
 const calls=database(t);
 for(const [query,status] of [['?result_id=00000000-0000-4000-8000-000000000002',410],['?result_id=invalid',422],['?result_id=00000000-0000-4000-8000-000000000001&buyer_type=BusinessBuyer',422],['?result_id=a&result_id=b',422]])
  assert.equal((await analyticsOverview(request(query))).status,status);
 assert.ok(!calls.some(c=>c.sql.includes('with first_orders')||c.sql.startsWith('insert')));
});
test('historical product filter follows global first-order selection and rejects unknown IDs',async t=>{
 const calls=database(t),id='00000000-0000-4000-8000-000000000020';
 const response=await analyticsOverview(request(`?product_id=${id}`));assert.equal(response.status,200);assert.equal((await response.json()).filters.product_id,id);
 const query=calls.find(c=>c.sql.includes('with first_orders'));assert.equal(query.args[3],id);
 assert.ok(!query.sql.split('), selected_first')[0].includes('$4'));
 assert.match(query.sql,/from selected_first/);
 assert.equal((await analyticsOverview(request('?product_id=00000000-0000-4000-8000-000000000021'))).status,422);
});
test('organization filter uses immutable tax identity after selecting global first orders',async t=>{
 const calls=database(t),id='00000000-0000-4000-8000-000000000030',response=await analyticsOverview(request(`?organization_id=${id}`));
 assert.equal(response.status,200);assert.equal((await response.json()).filters.organization_id,id);
 const query=calls.find(c=>c.sql.includes('with first_orders'));assert.equal(query.args[4],id);assert.ok(!query.sql.split('), selected_first')[0].includes('$5'));
 assert.ok(query.sql.includes("btrim(f.buyer_tax_id)"));assert.ok(query.sql.includes("btrim(o.buyer_tax_id)"));
 assert.equal((await analyticsOverview(request('?organization_id=00000000-0000-4000-8000-000000000031'))).status,422);
});

test('BR-001: late and duplicate receipts and their refunds never reach cash; revenue waits for completion',async()=>{
 const {financials}=await import('../apps/staff/src/lib/analytics.ts');
 const day=d=>`2026-11-0${d}T03:00:00Z`,window={start_at:'2026-10-31T17:00:00.000Z',end_at_exclusive:'2026-11-09T17:00:00.000Z'};
 const order=(id,extra={})=>({id,customer_id:'c',product_id:'p',created_at:day(1),status:'Confirmed',completed_at:null,cancelled_at:null,contract_total_vnd:null,design_fee_vnd:0,...extra});
 const orders=[order('done',{status:'Completed',completed_at:day(6),contract_total_vnd:2000,design_fee_vnd:300}),order('late',{status:'Cancelled',cancelled_at:day(2)}),order('normal',{status:'Cancelled',cancelled_at:day(3)}),order('dup')];
 const pay=(id,order_id,d,amount,accepted=true)=>({id,order_id,amount_vnd:amount,settled_at:day(d),accepted});
 const payments=[pay('d1','done',2,1000),pay('b1','done',6,1000),pay('l1','late',3,500,false),pay('n1','normal',2,700),pay('x1','dup',2,400),pay('x2','dup',3,400,false)];
 const refunds=[{id:'r1',payment_id:'l1',amount_vnd:500,settled_at:day(4)},{id:'r2',payment_id:'n1',amount_vnd:700,settled_at:day(5)}];
 const f=financials(window,day(9),orders,payments,refunds);
 assert.equal(f.available,true);assert.deepEqual(f.totals,{revenue_vnd:2000,cash_vnd:1000+1000+700+400-700,design_fee_revenue_vnd:300});
 assert.equal(f.rows.reduce((s,r)=>s+r.cash_collected_vnd,0),f.totals.cash_vnd);assert.equal(f.rows.find(r=>r.date==='2026-11-04').cash_collected_vnd,0);
 assert.equal(f.rows.find(r=>r.date==='2026-11-05').cash_collected_vnd,-700);assert.equal(f.rows.find(r=>r.date==='2026-11-06').value,2000);
 const gap=financials(window,day(9),[order('seed',{status:'Completed'})],[],[]);assert.match(gap.coverage,/^Incomplete: 1/);assert.equal(gap.totals.revenue_vnd,0);
 const refund={id:'completed-refund',payment_id:'b1',amount_vnd:1000,settled_at:day(7)};
 const earlier=financials({...window,end_at_exclusive:day(7)},day(9),orders,payments,[refund]);
 assert.equal(earlier.available,true);assert.equal(earlier.totals.revenue_vnd,2000);
 const beforeRefund=financials(window,day(6),orders,payments,[refund]);assert.equal(beforeRefund.available,true);
 const duplicate=pay('duplicate-balance','done',6,1000,false);
 const ignored=financials(window,day(9),orders,[...payments,duplicate],[{...refund,payment_id:duplicate.id}]);
 assert.deepEqual(ignored.totals,financials(window,day(9),orders,payments,[]).totals);
 const after=financials(window,day(9),orders,payments,[{id:'r3',payment_id:'b1',amount_vnd:1000,settled_at:day(7)}]);assert.equal(after.available,false);assert.equal(after.totals,null);
});
test('overview never holds the auth and orders connections at the same time',async t=>{
 let open=0,peak=0;
 t.mock.method(Pool.prototype,'connect',async()=>{open++;peak=Math.max(peak,open);return {release(){open--;},async query(sql){
  if(sql.includes('resolve_session'))return {rows:[{user_id:'synthetic-admin',capability:'SalesAdmin'}]};
  if(sql.includes('with first_orders'))return {rows:[{orders:0,cancellations:0,new_customers:0,series:[],order_projection:[],customer_projection:[],fin_orders:[],fin_payments:[],fin_refunds:[],as_of:new Date().toISOString()}]};
  if(sql.includes('insert into app_private.analytics_results'))return {rows:[{result_id:'00000000-0000-4000-8000-000000000001',generated_at:'2026-11-09T00:00:00Z',expires_at:'2026-11-16T00:00:00Z'}]};
  return {rows:[]};}};});
 assert.equal((await analyticsOverview(request())).status,200);assert.equal(peak,1);assert.equal(open,0);
});
