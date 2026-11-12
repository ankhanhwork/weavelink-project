import test from 'node:test';
import assert from 'node:assert/strict';
import {journeyFunnel} from '../packages/domain/analytics/journey-funnel.ts';
const at=n=>`2026-11-${String(n).padStart(2,'0')}T00:00:00Z`;
const observation={mode:'as_of',observed_until:at(10)};
const journey=(id,extra={})=>({journey_id:id,entry_at:at(2),saved_at:null,checkout_at:null,orders:[],...extra});
test('view-only entries remain denominators and sibling journeys never combine stages',()=>{
 const result=journeyFunnel('product_entry','self_design',[
  {product_entry_id:'a',entry_at:at(1),journeys:[]},
  {product_entry_id:'b',entry_at:at(1),journeys:[journey('j1',{saved_at:at(3)}),journey('j2',{saved_at:at(4),checkout_at:at(5),orders:[{order_id:'o',created_at:at(6)}]})]},
 ],observation);
 assert.deepEqual(result.stages.map(s=>s.count),[2,1,1,1,1]);assert.equal(result.linked_intents,2);assert.equal(result.linked_orders,1);assert.equal(result.stages.at(-1).overall_conversion,.5);
});
test('one intent with several orders converts once, distinct reorders remain distinct',()=>{
 const result=journeyFunnel('journey','existing_design_checkout',[journey('a',{checkout_at:at(2),orders:[{order_id:'a1',created_at:at(3)},{order_id:'a2',created_at:at(4)}]}),journey('b')],observation);
 assert.deepEqual(result.stages.map(s=>s.count),[2,1,1]);assert.equal(result.linked_orders,2);
});
test('fixed follow-up preserves immature and missing prerequisite coverage',()=>{
 const result=journeyFunnel('journey','self_design',[journey('late',{saved_at:at(3),checkout_at:at(4),orders:[{order_id:'o',created_at:at(8)}]}),journey('young',{entry_at:at(9)}),journey('gap',{checkout_at:at(3)})],{...observation,mode:'fixed_follow_up',follow_up_days:3});
 assert.equal(result.eligible,1);assert.equal(result.immature,1);assert.equal(result.unknown_coverage,1);assert.deepEqual(result.stages.map(s=>s.count),[1,1,1,0]);
});
test('duplicate links and incompatible units are rejected',()=>{
 assert.throws(()=>journeyFunnel('product_entry','existing_design_checkout',[],observation),/UNSUPPORTED/);
 assert.throws(()=>journeyFunnel('journey','self_design',[journey('a'),journey('a')],observation),/DUPLICATE/);
});


const order=(id,events=[])=>({order_id:id,created_at:at(5),events:[{event_type:'OrderCreated',created_at:at(5),design_version_id:null},...events]});
const approval=(event_type,day,version='v1')=>({event_type,created_at:at(day),design_version_id:version});
test('linked approvals count journeys once and use the earliest complete same-order chain',()=>{
 const facts=[journey('a',{saved_at:at(3),checkout_at:at(4),orders:[order('o1'),order('o2')]}),journey('nonbuyer')];
 const orders=[order('o1',[approval('DigitalDesignApproved',6)]),order('o2',[approval('DigitalDesignApproved',7),approval('SampleApproved',9)])];
 const result=journeyFunnel('journey','self_design',facts,observation,orders);
 assert.deepEqual(result.stages.map(s=>s.count),[2,1,1,1,1,1,0,0,0,0,0,0]);
 assert.equal(result.stages[5].transition_median_seconds,2*86400);
 assert.equal(result.linked_orders,2);
 const fixed=journeyFunnel('journey','self_design',facts,{...observation,mode:'fixed_follow_up',follow_up_days:5},orders);
 assert.deepEqual(fixed.stages.map(s=>s.count),[2,1,1,1,1,0,0,0,0,0,0,0]);
});
test('sample evidence cannot borrow a digital approval from another order or version',()=>{
 const facts=[journey('a',{saved_at:at(3),checkout_at:at(4),orders:[order('o1'),order('o2')]})];
 for(const samples of [[approval('SampleApproved',8)],[approval('DigitalDesignApproved',6,'v1'),approval('SampleApproved',8,'v2')]]){
  const result=journeyFunnel('journey','self_design',facts,observation,[order('o1',[approval('DigitalDesignApproved',6)]),order('o2',samples)]);
  assert.equal(result.unknown_coverage,1);assert.equal(result.stages[5].count,0);
 }
});
test('view-only entries survive downstream expansion and missing order evidence stays unknown',()=>{
 const report=journeyFunnel('product_entry','self_design',[{product_entry_id:'view',entry_at:at(1),journeys:[]}],observation,[]);
 assert.deepEqual(report.stages.map(s=>s.count),[1,0,0,0,0,0,0,0,0,0,0,0,0]);
 const gap=journeyFunnel('journey','self_design',[journey('a',{saved_at:at(3),checkout_at:at(4),orders:[order('missing')]})],observation,[]);
 assert.equal(gap.unknown_coverage,1);
});
