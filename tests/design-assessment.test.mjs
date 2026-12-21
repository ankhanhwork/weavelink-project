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

test("Staff plan 1.3 / S27 §3.11: review, assess and reject follow MFG-05 states and need a classified lead", async () => {
  const { assessmentBlocked } = await import("../packages/domain/design/assessment.ts");
  // Unclassified leads are triaged first: no review, assessment or rejection yet.
  for (const action of ["review", "assess", "reject"]) assert.equal(assessmentBlocked("Submitted", action, false), "LEAD_UNCLASSIFIED");
  assert.equal(assessmentBlocked("Submitted", "review", true), null);
  assert.equal(assessmentBlocked("UnderReview", "review", true), "REQUEST_CONFLICT");
  assert.equal(assessmentBlocked("UnderReview", "assess", true), null);
  assert.equal(assessmentBlocked("Submitted", "assess", true), null); // no separate Start review step (2026-12-22)
  assert.equal(assessmentBlocked("FeeProposed", "assess", true), null);
  assert.equal(assessmentBlocked("Approved", "assess", true), "REQUEST_CONFLICT");
  // Reject from Submitted or UnderReview.
  assert.equal(assessmentBlocked("UnderReview", "reject", true), null);
  assert.equal(assessmentBlocked("Submitted", "reject", true), null);
  for (const state of ["FeeProposed", "Approved", "Assigned", "Cancelled"]) assert.equal(assessmentBlocked(state, "reject", true), "REQUEST_CONFLICT");
});

test("Staff plan 1.4 / S27 §3.11: committed due date is absolute, in the future and only for assigned requests", async () => {
  const { assessmentBlocked, dueInput } = await import("../packages/domain/design/assessment.ts");
  const now = new Date("2026-11-28T10:00:00Z");
  assert.equal(dueInput("2026-12-01T17:00:00+07:00", now), "2026-12-01T10:00:00.000Z");
  for (const v of ["2026-11-28T10:00:00Z", "2026-11-01T00:00:00Z", "2026-12-01", "2026-12-01T17:00", "soon", 1, null]) assert.throws(() => dueInput(v, now), e => e.status === 422);
  const future = new Date(Date.now() + 86400000).toISOString();
  assert.deepEqual(assessmentInput({ action: "set_due", committed_due_at: future, expected_version: 3 }), { action: "set_due", committed_due_at: future, expected_version: 3 });
  assert.equal(assessmentInput({ ...base, complexity: "Simple", fee_vnd: 0, committed_due_at: future }).committed_due_at, future);
  for (const bad of [{ ...base, committed_due_at: future }, { action: "set_due", committed_due_at: future, fee_vnd: 0, expected_version: 3 }, { action: "review", committed_due_at: future, expected_version: 1 }]) assert.throws(() => assessmentInput(bad), e => e.status === 422);
  for (const state of ["Assigned", "InProgress"]) assert.equal(assessmentBlocked(state, "set_due", true), null);
  for (const state of ["Submitted", "UnderReview", "FeeProposed", "Approved", "Delivered", "Cancelled", "Rejected"]) assert.equal(assessmentBlocked(state, "set_due", true), "REQUEST_CONFLICT");
});
