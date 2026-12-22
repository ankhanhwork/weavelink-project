import test from 'node:test';
import assert from 'node:assert/strict';
import {orderApprovalFunnel} from '../packages/domain/analytics/order-approval.ts';
const time=d=>`2026-11-0${d}T00:00:00Z`;
const event=(event_type,d,design_version_id=null)=>({event_type,created_at:time(d),design_version_id});
const order=(events)=>({order_id:'synthetic',created_at:time(1),events:[event('OrderCreated',1),...events]});
const asOf={mode:'as_of',observed_until:time(9)};
test('order approval uses matching immutable versions and counts each order once',()=>{
 const result=orderApprovalFunnel([order([event('DigitalDesignApproved',2,'v1'),event('DigitalDesignApproved',3,'v2'),event('SampleApproved',4,'v2')])],asOf);
 assert.deepEqual(result.stages.slice(0,3).map(s=>s.count),[1,1,1]);assert.equal(result.stages[2].transition_median_seconds,86400);
});
test('orphan samples and missing creation evidence are unknown, not fabricated predecessors',()=>{
 for(const row of [order([event('DigitalDesignApproved',2,'v1'),event('SampleApproved',4,'v2')]),{...order([]),events:[]}]){
  const result=orderApprovalFunnel([row],asOf);assert.equal(result.eligible,0);assert.equal(result.unknown_coverage,1);
 }
});
test('orders without later approvals remain eligible; cancellation does not erase historical approval',()=>{
 const result=orderApprovalFunnel([order([event('DigitalDesignApproved',2,'v1'),event('OrderCancelled',4)])],asOf);
 assert.deepEqual(result.stages.slice(0,3).map(s=>s.count),[1,1,0]);assert.equal(result.eligible,1);
 assert.equal(orderApprovalFunnel([order([])],asOf).eligible,1);
});
test('late and future evidence cannot improve fixed-follow-up or historical as-of conversion',()=>{
 const row=order([event('DigitalDesignApproved',2,'v1'),event('SampleApproved',5,'v1')]);
 assert.equal(orderApprovalFunnel([row],{...asOf,mode:'fixed_follow_up',follow_up_days:2}).stages[2].count,0);
 assert.equal(orderApprovalFunnel([row],{mode:'as_of',observed_until:time(3)}).stages[2].count,0);
});
const full=(extra=[])=>order([event('DigitalDesignApproved',2,'v1'),event('SampleApproved',3,'v1'),event('ContractGenerated',4),event('ContractSigned',4),...extra]);
const paid=(purpose,d)=>({...event('DemoPaymentSucceeded',d),purpose});
test('lifecycle continues on the same order through contract, accepted deposit, production, receipt and completion',()=>{
 const done=orderApprovalFunnel([{...full([paid('DEPOSIT',5),event('ProductionStarted',6),event('CustomerReceiptConfirmed',7),paid('BALANCE',8)]),status:'Completed'}],asOf);
 assert.deepEqual(done.stages.map(s=>s.count),[1,1,1,1,1,1,1,1,1]);
 const auto=orderApprovalFunnel([{...full([paid('DEPOSIT',5),event('ProductionStarted',6),event('ReceiptAutoConfirmed',7),event('ZeroBalanceCompleted',7)]),status:'Completed'}],asOf);
 assert.equal(auto.stages[8].count,1);
 const zero=orderApprovalFunnel([full([paid('DEPOSIT',5),event('ProductionStarted',6),{...event('CustomerReceiptConfirmed',7),status:'Completed'}])],asOf);
 assert.equal(zero.stages[8].count,1);
});
test('a deposit after cancellation is a late receipt and a failed or balance payment is not a deposit',()=>{
 for(const extra of [[event('OrderCancelled',5),paid('DEPOSIT',6)],[paid('BALANCE',5)]])assert.deepEqual(orderApprovalFunnel([full(extra)],asOf).stages.map(s=>s.count),[1,1,1,1,1,0,0,0,0]);
});
test('status beyond the recorded timeline is unknown coverage, not nonconversion',()=>{
 assert.equal(orderApprovalFunnel([{...full(),status:'Completed'}],asOf).unknown_coverage,1);
 assert.equal(orderApprovalFunnel([{...full(),status:'AwaitingDeposit'}],asOf).eligible,1);
 assert.equal(orderApprovalFunnel([{...full(),status:'Cancelled'}],asOf).eligible,1);
});
test('an order without a physical sample passes the sample stage and can reach the contract',()=>{
 const result=orderApprovalFunnel([order([event('DigitalDesignApproved',2,'v1'),event('SampleSkipped',2),event('ContractGenerated',3)])],asOf);
 assert.deepEqual(result.stages.slice(0,4).map(s=>s.count),[1,1,1,1]);assert.equal(result.unknown_coverage,0);
});
