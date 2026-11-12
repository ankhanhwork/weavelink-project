import test from 'node:test';
import assert from 'node:assert/strict';
import {conversionFunnel} from '../packages/domain/analytics/funnel.ts';
const at=day=>`2026-11-${String(day).padStart(2,'0')}T00:00:00Z`;
const stages=['entry','saved','checkout','order'];
const unit=(id,chains=[],extra={})=>({id,entry_at:at(1),coverage:'complete',chains:chains.map(milestones=>({milestones})),...extra});
const asOf={mode:'as_of',observed_until:at(9)};
test('nonconverters remain eligible and sibling journeys/orders never form a combined chain',()=>{
 const result=conversionFunnel(stages,[unit('a',[[at(2),null,null],[null,at(3),at(4)]]),unit('b'),unit('c',[[at(2),null,null]])],asOf);
 assert.equal(result.entries,3);assert.equal(result.eligible,2);assert.equal(result.immature,null);assert.equal(result.unknown_coverage,1);
 assert.deepEqual(result.stages.map(s=>s.count),[2,1,0,0]);assert.equal(result.stages[1].overall_conversion,.5);
 assert.equal(result.stages[3].step_conversion,null);assert.equal(result.stages[1].not_yet_progressed,1);
});
test('multiple linked orders count one unit and transition time uses the earliest same-chain prefix',()=>{
 const result=conversionFunnel(stages,[unit('a',[[at(2),at(4),at(8)],[at(3),at(5),at(6)]])],asOf);
 assert.deepEqual(result.stages.map(s=>s.count),[1,1,1,1]);
 assert.equal(result.stages[3].transition_median_seconds,86400);assert.equal(result.stages[3].transition_sample_size,1);
});
test('fixed follow-up excludes immature and unknown coverage separately and ignores late successes',()=>{
 const result=conversionFunnel(stages,[unit('mature',[[at(2),at(3),at(5)]]),unit('young',[],{entry_at:at(8)}),unit('gap',[],{coverage:'unknown'}),unit('future',[],{entry_at:at(10)})],{...asOf,mode:'fixed_follow_up',follow_up_days:3});
 assert.equal(result.entries,3);assert.equal(result.eligible,1);assert.equal(result.immature,1);assert.equal(result.unknown_coverage,1);
 assert.equal(result.eligible_entry_from,new Date(at(1)).toISOString());assert.equal(result.eligible_entry_through,new Date(at(1)).toISOString());
 assert.deepEqual(result.stages.map(s=>s.count),[1,1,1,0]);
});
test('as-of boundary is inclusive; zero denominator remains unavailable',()=>{
 assert.equal(conversionFunnel(stages,[unit('a',[[at(2),at(3),at(9)]])],asOf).stages[3].count,1);
 const empty=conversionFunnel(stages,[],asOf);assert.equal(empty.stages[0].overall_conversion,null);
 const unknown=conversionFunnel(stages,[unit('a',[],{coverage:'unknown'})],asOf);assert.equal(unknown.eligible,0);assert.equal(unknown.stages[3].step_conversion,null);
});
test('invalid evidence is disclosed as unknown rather than repaired into progression',()=>{
 const result=conversionFunnel(stages,[unit('a',[[at(3),at(2),at(4)]])],asOf);
 assert.equal(result.unknown_coverage,1);assert.equal(result.eligible,0);
 assert.throws(()=>conversionFunnel(stages,[unit('a'),unit('a')],asOf),/DUPLICATE/);
 assert.throws(()=>conversionFunnel(stages,[unit('a',[[at(2)]])],asOf),/CHAIN/);
 for(const follow_up_days of [0,367,1.5])assert.throws(()=>conversionFunnel(stages,[],{...asOf,mode:'fixed_follow_up',follow_up_days}),/FOLLOW_UP/);
});
