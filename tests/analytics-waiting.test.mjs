import test from 'node:test';
import assert from 'node:assert/strict';
import {orderWaiting} from '../packages/domain/analytics/waiting.ts';
const time=day=>`2026-11-${String(day).padStart(2,'0')}T00:00:00Z`;
const base={order_id:'one',created_at:time(1),status:'AwaitingDigitalApproval',design_version_id:'v2',current_sample_cycle:1,events:[{event_type:'OrderCreated',created_at:time(1)}]};
test('inventory includes immature orders and labels unsupported/terminal timing separately',()=>{
 const report=orderWaiting([base,{...base,order_id:'two',created_at:time(9),status:'Completed'},{...base,order_id:'three',status:'Overdue'}],time(10));
 assert.equal(report.summary.total,3);assert.equal(report.rows[0].open_wait_seconds,9*86400);
 assert.equal(report.rows[1].open_wait_seconds,null);assert.equal(report.rows[2].coverage,'Timing unavailable for this state');
 assert.equal(report.summary.groups.find(g=>g.status==='Completed').unknown_wait_count,0);
 const paid=orderWaiting([{...base,status:'Confirmed',events:[...base.events,{event_type:'DemoPaymentSucceeded',created_at:time(4)}]}],time(10));
 assert.equal(paid.rows[0].open_wait_seconds,6*86400);
});
test('rework resets open age and cannot borrow a prior version or sample cycle',()=>{
 const revised={...base,current_sample_cycle:2,events:[...base.events,{event_type:'SampleRevisionRequested',cycle:1,created_at:time(8)}]};
 const detail=orderWaiting([revised],time(10)).rows[0];
 assert.equal(detail.open_wait_seconds,2*86400);
 assert.equal(detail.source,'SampleRevisionRequested');
 assert.deepEqual(detail.revisions,[{cycle:1,requested_at:time(8),cycle_seconds:7*86400}]);
 for(const [status,event_type,party] of [['SampleShipped','SampleDispatched','Carrier'],['SampleInPreparation','SampleStarted','Dony'],['PendingContract','ContractGenerated','Customer']]){
  const row=orderWaiting([{...base,status,events:[{event_type,created_at:time(4)}]}],time(10)).rows[0];
  assert.ok(row.responsible.startsWith(party));assert.equal(row.source,event_type);
 }
 assert.equal(orderWaiting([{...revised,status:'DigitalDesignApproved',events:[...revised.events,{event_type:'DigitalDesignApproved',design_version_id:'v1',created_at:time(9)}]}],time(10)).rows[0].open_wait_seconds,null);
 assert.equal(orderWaiting([{...revised,status:'SampleShipped',events:[...revised.events,{event_type:'SampleDispatched',created_at:time(5)}]}],time(10)).rows[0].open_wait_seconds,null);
});
test('contract replacement preserves state age and automatic receipt starts a balance wait',()=>{
 const contract={...base,status:'PendingContract',events:[['SampleApproved',3],['ContractGenerated',5],['ContractGenerated',8]].map(([event_type,day])=>({event_type,created_at:time(day)}))};
 const [row]=orderWaiting([contract],time(10)).rows;
 assert.equal(row.open_wait_seconds,7*86400);assert.equal(row.source,'ContractGenerated');
 const onlyReady={...contract,events:contract.events.slice(1)};
 assert.equal(orderWaiting([onlyReady],time(10)).rows[0].open_wait_seconds,null);
 const auto={...base,status:'DeliveredAwaitingBalance',events:[{event_type:'ReceiptAutoConfirmed',created_at:time(8)}]};
 assert.equal(orderWaiting([auto],time(10)).rows[0].open_wait_seconds,2*86400);
});
test('future evidence and missing reset do not create a wait age; duplicate orders fail',()=>{
 assert.equal(orderWaiting([{...base,current_sample_cycle:2}],time(10)).rows[0].open_wait_seconds,null);
 assert.equal(orderWaiting([{...base,status:'SampleShipped',events:[{event_type:'SampleDispatched',created_at:time(11)}]}],time(10)).rows[0].open_wait_seconds,null);
 assert.throws(()=>orderWaiting([base,base],time(10)),/INVALID_WAIT_ORDER/);
});
test('sample approval includes rework and cycle timing requires its own start',()=>{
 const approved={...base,current_sample_cycle:2,events:[
  {event_type:'SampleRevisionRequested',cycle:1,created_at:time(4)},
  {event_type:'SampleApproved',cycle:2,design_version_id:'v2',created_at:time(9)}
 ]};
 const {rows,summary}=orderWaiting([approved, {...base,order_id:'open'}],time(10));
 assert.equal(rows[0].approved_cycle_seconds,5*86400);
 assert.equal(summary.approval_sample_size,1);
 assert.equal(summary.approval_median_seconds,8*86400);
 assert.equal(orderWaiting([approved],time(6)).rows[0].approval_seconds,null);
 const missing=orderWaiting([{...approved,events:approved.events.slice(1)}],time(10)).rows[0];
 assert.equal(missing.approved_cycle_seconds,null);
 assert.equal(missing.approval_seconds,8*86400);
});
