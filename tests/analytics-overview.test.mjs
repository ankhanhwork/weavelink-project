import test from 'node:test';
import assert from 'node:assert/strict';
import { overviewMetrics } from '../packages/domain/analytics/overview.ts';
const order = { id:'o1', customerId:'c1', productId:'p1', createdAt:'2026-10-01T00:00:00Z', completedAt:'2026-11-02T00:00:00Z', cancelledAt:null, contractTotalVnd:1000, designFeeVnd:100 };
const period = { startAt:'2026-11-01T00:00:00Z', endAt:'2026-12-01T00:00:00Z', cutoff:'2026-11-09T00:00:00Z' };
const payment = { id:'p1', orderId:'o1', amountVnd:500, settledAt:'2026-11-01T00:00:00Z', accepted:true };
test('recognizes immutable total once, includes fee, and counts cash from older orders',()=>{
 const r=overviewMetrics(period,[order],[payment],[]);
 assert.equal(r.revenueVnd,1000); assert.equal(r.designFeeRevenueVnd,100); assert.equal(r.cashVnd,500); assert.equal(r.orders,0);
});
test('deposits do not recognize revenue; repeated settlement identity counts once',()=>{
 const r=overviewMetrics(period,[{...order,completedAt:null}],[payment,payment],[]);
 assert.equal(r.revenueVnd,0); assert.equal(r.cashVnd,500);
});
test('refunds before completion reduce only cash and retain negative values',()=>{
 const refund={id:'r1',paymentId:'p1',amountVnd:500,designFeeVnd:0,settledAt:'2026-11-03T00:00:00Z'};
 const r=overviewMetrics(period,[{...order,completedAt:null}],[{...payment,settledAt:'2026-10-02T00:00:00Z'}],[refund]);
 assert.equal(r.revenueVnd,0); assert.equal(r.cashVnd,-500);
});
test('late receipts and offsetting refunds are excluded together',()=>{
 const r=overviewMetrics(period,[order],[{...payment,accepted:false}],[{id:'r',paymentId:'p1',amountVnd:500,designFeeVnd:0,settledAt:'2026-11-03T00:00:00Z'}]);
 assert.equal(r.cashVnd,0); assert.equal(r.revenueVnd,1000);
});
test('first customer order is global before product filtering; cancellations use created cohort',()=>{
 const later={...order,id:'o2',productId:'p2',createdAt:'2026-11-02T00:00:00Z',cancelledAt:'2026-11-03T00:00:00Z',completedAt:null};
 const r=overviewMetrics({...period,productId:'p2'},[order,later],[],[]);
 assert.equal(r.orders,1); assert.equal(r.cancellations,1); assert.equal(r.newCustomers,0);
});
test('recognized refunds subtract fee component without adding it to total',()=>{
 const r=overviewMetrics(period,[{...order,completedAt:'2026-10-05T00:00:00Z'}],[payment],[{id:'r',paymentId:'p1',amountVnd:500,designFeeVnd:50,settledAt:'2026-11-03T00:00:00Z'}]);
 assert.equal(r.revenueVnd,-500); assert.equal(r.designFeeRevenueVnd,-50);
});
test('missing source and conflicting duplicate facts fail instead of inventing totals',()=>{
 assert.throws(()=>overviewMetrics(period,[],[payment],[]));
 assert.throws(()=>overviewMetrics(period,[order],[payment,{...payment,amountVnd:400}],[]));
});
