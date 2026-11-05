import test from "node:test";
import assert from "node:assert/strict";
import {assessmentInput} from "../packages/domain/design/assessment.ts";
const base={action:"assess",complexity:"Complex",rationale:" Existing artwork needs rebuilding. ",fee_vnd:200000,expected_version:2};
test("assessment preserves explicit amount/version and keeps review/rejection separate",()=>{
  assert.deepEqual(assessmentInput(base),{...base,rationale:base.rationale.trim()});
  assert.equal(assessmentInput({...base,complexity:"Simple",fee_vnd:0}).fee_vnd,0);
  assert.deepEqual(assessmentInput({action:"review",expected_version:1}),{action:"review",expected_version:1});
  assert.equal(assessmentInput({action:"reject",rejection_reason:" Unsupported work ",expected_version:1}).rejection_reason,"Unsupported work");
});
test("assessment rejects forged authority, fractional money, absent proposal and unrelated action fields",()=>{
  for(const patch of [{customer_id:crypto.randomUUID()},{assignee_staff_id:crypto.randomUUID()},{fee_vnd:1.5},{fee_vnd:0},{fee_vnd:10000000000},{fee_vnd:undefined},{expected_version:0},{expected_version:1.5},{rationale:" "},{rationale:"x".repeat(501)},{complexity:"Other"},{rejection_reason:"mixed"},{action:"approve"},{complexity:"Simple",fee_vnd:1}])assert.throws(()=>assessmentInput({...base,...patch}),e=>e.status===422);
  assert.throws(()=>assessmentInput({...base,action:"review"}));
  assert.throws(()=>assessmentInput({action:"reject",rejection_reason:" ",expected_version:1}));
});
