// ST-INT-003 · Pipeline stage gates refuse invalid moves without changing the lead (MFG-08, S27 TR-03..TR-09).
// Every request below must be refused; the script stops before sending any move that the server could accept.
import { Run, accounts, call, code, signIn, signOutAll, staff } from "./lib.mjs";

const run = new Run({ id: "ST-INT-003", title: "Pipeline stage gates refuse invalid moves", app: "Staff", script: "tests/integration/ST-INT-003.mjs", revision: "2026-12-17 (pipeline stages since 2026-12-12, without Qualified)",
  requirement: "[S27](../../../../../../../docs/spec/screens/S27-admin-sales-pipeline.md) TR-03 forward only, TR-04 no backward moves, TR-05 Closed Won system-only, TR-06 Lost needs a reason, TR-09 stale version 409; §3.11 Mark ready gate",
  dataset: "Demo Sales Admin (`DEMO_STAFF_EMAIL`); the first open, owned B2B lead on the board (fixture alias LEAD-A)",
  preconditions: "Both local apps running. LEAD-A is open and past Lead In",
  cleanup: "No write is accepted. Final check (last step): LEAD-A has the same stage and version as before. Session signed out." });

const NEXT = { ASSIGNED: "CONTACTED", CONTACTED: "DESIGN_CONSULTATION", DESIGN_CONSULTATION: "PROPOSAL_QUOTATION" };
const admin = await signIn(staff, accounts.salesAdmin);
const board = await call(staff, "GET", "/api/sales/pipeline?model=BusinessBuyer&page_size=100", { cookie: admin });
const lead = (board.json?.leads ?? []).find(l => NEXT[l.pipeline_stage] || l.pipeline_stage === "PROPOSAL_QUOTATION");
if (!lead) { await signOutAll(); run.write(process.argv[2], { blocked: "No open, owned B2B lead available as LEAD-A." }); process.exit(0); }
const base = { consultation_id: lead.consultation_id, expected_version: Number(lead.version) };
const move = (target_stage, fields = {}, extra = {}) => call(staff, "POST", "/api/sales/pipeline", { cookie: admin, key: crypto.randomUUID(), body: { action: "stage", ...base, target_stage, fields, ...extra } });
run.step("Fixture LEAD-A selected", `Stage ${lead.pipeline_stage}, version ${lead.version}`, true);

let r = await move("CLOSED_WON");
run.step("Manual move to Closed Won → 422 CLOSED_WON_AUTOMATIC", code(r), r.status === 422 && r.json?.error?.code === "CLOSED_WON_AUTOMATIC");
r = await move("LEAD_IN");
run.step("Backward move to Lead In → 422 INVALID_STAGE_MOVE", code(r), r.status === 422 && r.json?.error?.code === "INVALID_STAGE_MOVE");
const stages = ["ASSIGNED", "CONTACTED", "DESIGN_CONSULTATION", "PROPOSAL_QUOTATION", "SAMPLE_CONTRACT"], skip = stages[stages.indexOf(lead.pipeline_stage) + 2];
if (skip) { r = await move(skip); run.step(`Skip two stages ahead to ${skip} → 422 INVALID_STAGE_MOVE`, code(r), r.status === 422 && r.json?.error?.code === "INVALID_STAGE_MOVE"); }
// Owner decision 2026-12-12 removed Qualified from the pipeline; no lead may enter it again.
r = await move("QUALIFIED");
run.step("Move to the retired Qualified stage → 422 INVALID_STAGE_MOVE", code(r), r.status === 422 && r.json?.error?.code === "INVALID_STAGE_MOVE");
r = await move("CLOSED_LOST");
run.step("Closed Lost without a reason → 422 LOST_REASON_REQUIRED", code(r), r.status === 422 && r.json?.error?.code === "LOST_REASON_REQUIRED");
r = await move("CLOSED_LOST", { lost_reason: "Other" });
run.step("Closed Lost with reason Other and no note → 422 LOST_REASON_REQUIRED", code(r), r.status === 422 && r.json?.error?.code === "LOST_REASON_REQUIRED");
r = await call(staff, "POST", "/api/sales/pipeline", { cookie: admin, key: crypto.randomUUID(), body: { action: "stage", ...base, expected_version: base.expected_version - 1, target_stage: NEXT[lead.pipeline_stage] ?? "CLOSED_LOST", fields: { lost_reason: "Other", lost_note: "ST-INT-003 stale-version probe" } } });
run.step("Any move with a stale expected_version → 409 VERSION_CONFLICT", code(r), r.status === 409 && r.json?.error?.code === "VERSION_CONFLICT");
if (lead.pipeline_stage !== "DESIGN_CONSULTATION" && lead.pipeline_stage !== "PROPOSAL_QUOTATION") {
  r = await call(staff, "POST", "/api/sales/pipeline", { cookie: admin, key: crypto.randomUUID(), body: { action: "mark_ready", ...base } });
  run.step("Mark ready for quotation before Design & Spec Alignment → 422 READY_STAGE", code(r), r.status === 422 && r.json?.error?.code === "READY_STAGE");
}
r = await call(staff, "POST", "/api/sales/pipeline", { cookie: admin, key: crypto.randomUUID(), body: { action: "stage", ...base, target_stage: "CONTACTED", fields: {}, actor_id: crypto.randomUUID() } });
run.step("Unknown field in the command (forged actor_id) → 422 before any database access", code(r), r.status === 422);

const after = await call(staff, "GET", `/api/sales/pipeline/${lead.consultation_id}`, { cookie: admin });
run.step("Final state: LEAD-A stage and version unchanged", `Stage ${lead.pipeline_stage} → ${after.json?.lead?.pipeline_stage}, version ${lead.version} → ${after.json?.lead?.version}`,
  after.json?.lead?.pipeline_stage === lead.pipeline_stage && Number(after.json?.lead?.version) === Number(lead.version));

await signOutAll();
run.write(process.argv[2]);
