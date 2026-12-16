// ST-INT-002 · Sales pipeline data scope (MFG-08, S27/S28). Read-only: every write attempt below is expected to be refused.
import { Run, accounts, call, code, signIn, signOutAll, staff } from "./lib.mjs";

const run = new Run({ id: "ST-INT-002", title: "Sales pipeline data scope", app: "Staff", script: "tests/integration/ST-INT-002.mjs",
  requirement: "[MFG-08](../../../../../../../docs/spec/specs/spec-MFG-08.md) visibility; [S27](../../../../../../../docs/spec/screens/S27-admin-sales-pipeline.md) Sales Admin sees every lead; [S28](../../../../../../../docs/spec/screens/S28-sales-pipeline.md) a Sales sees only leads they own, from Assigned",
  dataset: "Demo Sales Admin (`DEMO_STAFF_EMAIL`) and UAT Sales (`SUPABASE_UAT_SALES_EMAIL`), synthetic leads already in the class database",
  preconditions: "Both local apps running. At least one open lead owned by someone other than the UAT Sales",
  previous: process.argv[3] ?? "none",
  cleanup: process.argv.includes("--own-lead")
    ? "With `--own-lead`: the lead is reassigned to the UAT Sales and then back to its original owner (two assignment records, Sales assignment notifications to both Sales and the Customer; stage unchanged; lead version +2). All other write attempts must be refused. Both sessions are signed out at the end."
    : "No writes succeed: the one write attempt (step 6) must be refused. Both sessions are signed out at the end." });

let admin, sales;
try { admin = await signIn(staff, accounts.salesAdmin); sales = await signIn(staff, accounts.sales); }
catch (e) { await signOutAll(); run.write(process.argv[2], { blocked: `A fixture account could not sign in, so no scope check ran: ${e.message} Check the UAT Sales password in \`.env\`.` }); process.exit(0); }
const me = (await call(staff, "GET", "/api/auth/session", { cookie: sales })).json;

let r = await call(staff, "GET", "/api/sales/pipeline?model=BusinessBuyer&page_size=100", { cookie: admin });
const adminLeads = r.json?.leads ?? [], other = adminLeads.find(l => l.owner_user_id && l.owner_user_id !== me?.user_id && l.pipeline_stage !== "LEAD_IN");
run.step("Sales Admin board → 200, can assign, sees leads of several owners", `${code(r)}, can_assign ${r.json?.can_assign}, ${adminLeads.length} B2B leads, owners: ${[...new Set(adminLeads.map(l => l.owner_name ?? "none"))].length}`,
  r.status === 200 && r.json?.can_assign === true && adminLeads.length > 0);

r = await call(staff, "GET", "/api/sales/pipeline?model=BusinessBuyer&page_size=100", { cookie: sales });
const salesLeads = r.json?.leads ?? [];
run.step("Sales board → 200, cannot assign, every lead is owned by this Sales and none is Lead In", `${code(r)}, can_assign ${r.json?.can_assign}, ${salesLeads.length} leads, foreign or Lead In: ${salesLeads.filter(l => l.owner_user_id !== me?.user_id || l.pipeline_stage === "LEAD_IN").length}`,
  r.status === 200 && r.json?.can_assign === false && salesLeads.every(l => l.owner_user_id === me?.user_id && l.pipeline_stage !== "LEAD_IN"));

const u = await call(staff, "GET", "/api/sales/pipeline?model=Unclassified", { cookie: sales }), li = await call(staff, "GET", "/api/sales/pipeline?stage=LEAD_IN", { cookie: sales });
run.step("Sales asks for the Admin-only Unclassified tab or the Lead In stage → 403 each", `Unclassified ${code(u)}; Lead In ${code(li)}`, u.status === 403 && li.status === 403);

if (!other) run.step("Fixture: an open lead owned by another Sales exists", "None found on the Sales Admin board", false);
else {
  r = await call(staff, "GET", `/api/sales/pipeline/${other.consultation_id}`, { cookie: sales });
  run.step("Sales opens another owner's lead detail → 404 (existence not disclosed)", code(r), r.status === 404);
  r = await call(staff, "GET", `/api/sales/pipeline/${other.consultation_id}`, { cookie: admin });
  run.step("Sales Admin opens the same lead → 200 with its owner", `${code(r)}, owner ${r.json?.lead?.owner_name ?? "—"}`, r.status === 200 && r.json?.lead?.consultation_id === other.consultation_id);
  r = await call(staff, "POST", "/api/sales/pipeline", { cookie: sales, key: crypto.randomUUID(), body: { action: "stage", consultation_id: other.consultation_id, expected_version: Number(other.version), target_stage: "CONTACTED", fields: {} } });
  const after = await call(staff, "GET", `/api/sales/pipeline/${other.consultation_id}`, { cookie: admin });
  run.step("Sales tries to move that lead → refused (404) and the lead's stage and version are unchanged", `${code(r)}; stage ${other.pipeline_stage} → ${after.json?.lead?.pipeline_stage}, version ${other.version} → ${after.json?.lead?.version}`,
    r.status === 404 && after.json?.lead?.pipeline_stage === other.pipeline_stage && Number(after.json?.lead?.version) === Number(other.version));
}

r = await call(staff, "GET", "/api/sales/pipeline?model=BusinessBuyer");
run.step("No session → 401", code(r), r.status === 401);
r = await call(staff, "GET", "/api/sales/pipeline?model=Other", { cookie: admin });
run.step("Unsupported filter value → 422 before any data is returned", code(r), r.status === 422 && !r.json?.leads);

// --own-lead (owner approval 2026-12-16): temporarily assign that lead to the UAT Sales, check it is visible and
// usable within Sales scope, then give it back to its original owner and check access ends at once.
if (process.argv.includes("--own-lead") && other) {
  const assign = async userId => { const now = (await call(staff, "GET", `/api/sales/pipeline/${other.consultation_id}`, { cookie: admin })).json?.lead;
    return call(staff, "POST", "/api/sales/pipeline", { cookie: admin, key: crypto.randomUUID(), body: { action: "assign", consultation_id: other.consultation_id, expected_version: Number(now?.version), sales_user_id: userId } }); };
  r = await assign(me.user_id);
  run.step("Fixture: Sales Admin reassigns that lead to the UAT Sales → 200, stage unchanged", `${code(r)}, stage ${other.pipeline_stage} → ${r.json?.pipeline_stage}`, r.status === 200 && r.json?.pipeline_stage === other.pipeline_stage);
  const mineNow = (await call(staff, "GET", "/api/sales/pipeline?model=BusinessBuyer&page_size=100", { cookie: sales })).json?.leads ?? [];
  const detail = await call(staff, "GET", `/api/sales/pipeline/${other.consultation_id}`, { cookie: sales });
  run.step("Sales now sees exactly its own lead on the board and can open its detail", `board ${mineNow.length} lead(s), includes it ${mineNow.some(l => l.consultation_id === other.consultation_id)}; detail ${code(detail)}`,
    mineNow.length >= 1 && mineNow.every(l => l.owner_user_id === me.user_id) && mineNow.some(l => l.consultation_id === other.consultation_id) && detail.status === 200);
  const reassignBySales = await call(staff, "POST", "/api/sales/pipeline", { cookie: sales, key: crypto.randomUUID(), body: { action: "assign", consultation_id: other.consultation_id, expected_version: Number(detail.json?.lead?.version), sales_user_id: other.owner_user_id } });
  run.step("Even on its own lead, a Sales cannot use the Admin-only reassign → 403", code(reassignBySales), reassignBySales.status === 403);
  r = await assign(other.owner_user_id);
  const gone = await call(staff, "GET", `/api/sales/pipeline/${other.consultation_id}`, { cookie: sales });
  const restored = (await call(staff, "GET", `/api/sales/pipeline/${other.consultation_id}`, { cookie: admin })).json?.lead;
  run.step("Cleanup: the lead goes back to its original owner and the Sales loses access at once (404)", `restore ${code(r)}, owner ${restored?.owner_name}, stage ${restored?.pipeline_stage}; Sales detail ${code(gone)}`,
    r.status === 200 && restored?.owner_staff_id === other.owner_staff_id && restored?.pipeline_stage === other.pipeline_stage && gone.status === 404);
}

await signOutAll();
run.write(process.argv[2]);
