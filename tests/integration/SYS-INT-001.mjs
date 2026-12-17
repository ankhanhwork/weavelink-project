// SYS-INT-001 · Design request lifecycle across Storefront and Staff (MFG-05, MFG-08; S24, S26, S27).
// Writes one synthetic DesignRequest on the demo Customer's lead and ends it in the terminal state Cancelled.
import { Run, accounts, call, code, signIn, signOutAll, staff, store } from "./lib.mjs";

const run = new Run({ id: "SYS-INT-001", title: "Design request lifecycle across both sites", app: "Storefront and Staff (shared)", script: "tests/integration/SYS-INT-001.mjs", revision: "2026-12-17 (buyer type declaration)",
  requirement: "[MFG-05](../../../../../../../docs/spec/specs/spec-MFG-05.md) request states, idempotency and fee proposal; [S24](../../../../../../../docs/spec/screens/S24-design-service-request.md) submit; [S27](../../../../../../../docs/spec/screens/S27-admin-sales-pipeline.md) §3.11 review and assessment; [S26](../../../../../../../docs/spec/screens/S26-design-request-detail.md) customer view, fee acceptance and cancellation",
  dataset: "Demo Customer (`DEMO_CUSTOMER_EMAIL`) and demo Sales Admin (`DEMO_STAFF_EMAIL`); the first Published catalog product; the Customer's open, classified lead (alias LEAD-C)",
  preconditions: "Both local apps running. The demo Customer has one open lead classified as Business Buyer or Reseller Shop",
  previous: process.argv[3] ?? "none",
  cleanup: "Creates one request (alias REQ-1, id prefix in step 1) with requirement text starting \"SYS-INT-001\". It ends Cancelled by the Customer (terminal, kept as history; requests are never deleted). Final checks: the lead's awaiting-assessment count is back to its starting value and REQ-1 shows Cancelled on both sites. Sessions signed out.",
  limits: "- Writes to the shared class database: one DesignRequest row with its outbox events and notifications, all synthetic." });

const customer = await signIn(store, accounts.customer), admin = await signIn(staff, accounts.salesAdmin);
const me = (await call(store, "GET", "/api/auth/session", { cookie: customer })).json;
const board = async () => (await call(staff, "GET", "/api/sales/pipeline?page_size=100", { cookie: admin })).json?.leads?.find(l => l.customer_id === me?.user_id && !l.pipeline_stage.startsWith("CLOSED_"));
const lead = await board();
const product = (await call(store, "GET", "/api/catalog")).json?.products?.[0];
if (!lead?.customer_model || !product) { await signOutAll(); run.write(process.argv[2], { blocked: `Fixture missing: ${!lead ? "no open lead for the demo Customer" : !lead.customer_model ? "LEAD-C is Unclassified" : "no Published product"}.` }); process.exit(0); }
const awaitingBefore = lead.requests_awaiting_assessment ?? 0;

const body = { buyer_type: "BusinessBuyer", product_id: product.product_id, requirements: `SYS-INT-001 synthetic integration run ${new Date().toISOString()}: one-colour logo on the left chest, 40 units.` };
const key = crypto.randomUUID();
// Owner decision 2026-12-16/17: the Customer must declare Business Buyer or Individual; Reseller Shop is retired.
const { buyer_type: _, ...undeclared } = body;
const noType = await call(store, "POST", "/api/design-requests", { cookie: customer, key: crypto.randomUUID(), body: undeclared });
const retired = await call(store, "POST", "/api/design-requests", { cookie: customer, key: crypto.randomUUID(), body: { ...body, buyer_type: "ResellerShop" } });
run.step("No buyer type, or the retired Reseller Shop → 422 INVALID_BUYER_TYPE each, nothing created", `${code(noType)}; ${code(retired)}`,
  [noType, retired].every(x => x.status === 422 && x.json?.error?.code === "INVALID_BUYER_TYPE" && !x.json?.request_id));
let r = await call(store, "POST", "/api/design-requests", { cookie: customer, key, body });
const id = r.json?.request_id;
run.step("Customer submits a request with an Idempotency-Key → success, state Submitted", `${code(r)}, request ${id?.slice(0, 8) ?? "—"}, state ${r.json?.state ?? "—"}`, r.status < 300 && !!id);
if (!id) { await signOutAll(); run.write(process.argv[2]); process.exit(1); }
r = await call(store, "POST", "/api/design-requests", { cookie: customer, key, body });
run.step("Same key and same body again → the same request, no duplicate", `${code(r)}, request ${r.json?.request_id?.slice(0, 8) ?? "—"}`, r.status < 300 && r.json?.request_id === id);
r = await call(store, "POST", "/api/design-requests", { cookie: customer, key, body: { ...body, requirements: `${body.requirements} Changed.` } });
run.step("Same key with a different body → 409 KEY_CONFLICT", code(r), r.status === 409 && r.json?.error?.code === "KEY_CONFLICT");

let l = await board(), d = (await call(staff, "GET", `/api/sales/pipeline/${lead.consultation_id}`, { cookie: admin })).json;
let mine = d?.design_requests?.find(x => x.request_id === id);
run.step("Staff: REQ-1 appears on the Customer's lead as Submitted and the awaiting count rises by one", `state ${mine?.state ?? "not on the lead"}, awaiting ${awaitingBefore} → ${l?.requests_awaiting_assessment}`,
  mine?.state === "Submitted" && l?.requests_awaiting_assessment === awaitingBefore + 1);

const assess = (b, k = crypto.randomUUID()) => call(staff, "POST", "/api/admin/design-requests", { cookie: admin, key: k, headers: { "x-design-request-id": id }, body: b });
r = await assess({ action: "assess", complexity: "Complex", rationale: "SYS-INT-001", fee_vnd: 150000, expected_version: 1 });
run.step("Assess while still Submitted → 409 REQUEST_CONFLICT", code(r), r.status === 409 && r.json?.error?.code === "REQUEST_CONFLICT");
const reviewKey = crypto.randomUUID();
r = await assess({ action: "review", expected_version: 1 }, reviewKey);
const r2 = await assess({ action: "review", expected_version: 1 }, reviewKey);
run.step("Start review → UnderReview version 2; replaying the same key returns the same result", `${code(r)} ${r.json?.state} v${r.json?.version}; replay ${code(r2)} ${r2.json?.state} v${r2.json?.version}`,
  r.json?.state === "UnderReview" && r.json?.version === 2 && r2.json?.version === 2);
r = await assess({ action: "assess", complexity: "Complex", rationale: "Artwork needs rebuilding (SYS-INT-001).", fee_vnd: 150000, expected_version: 2 });
run.step("Assess Complex with a 150,000 VND fee → FeeProposed, proposal v1", `${code(r)} ${r.json?.state} v${r.json?.version}, fee ${r.json?.fee_vnd}, proposal v${r.json?.proposal_version}`,
  r.json?.state === "FeeProposed" && Number(r.json?.fee_vnd) === 150000 && r.json?.proposal_version === 1);
const v3 = r.json?.version;
r = await assess({ action: "assess", complexity: "Simple", rationale: "Second admin", fee_vnd: 0, expected_version: 2 });
run.step("A second assessment with the old version → 409 VERSION_CONFLICT", code(r), r.status === 409 && r.json?.error?.code === "VERSION_CONFLICT");

r = await call(store, "GET", `/api/design-requests/${id}`, { cookie: customer });
const req = r.json?.request;
const crm = ["consultation_id", "owner_staff_id", "assignee_staff_id", "customer_model", "pipeline_stage"].filter(k => req && k in req);
run.step("Customer sees FeeProposed with the proposed fee and no CRM fields", `${code(r)}, state ${req?.state}, fee ${req?.fee_vnd}, CRM fields exposed: ${crm.join(", ") || "none"}`,
  req?.state === "FeeProposed" && Number(req?.fee_vnd) === 150000 && crm.length === 0);
r = await call(store, "POST", `/api/design-requests/${id}/accept-fee`, { cookie: customer, key: crypto.randomUUID(), body: { expected_version: v3 - 1 } });
run.step("Customer accepts with a stale version → 409, nothing accepted", code(r), r.status === 409);
const cancelKey = crypto.randomUUID();
r = await call(store, "POST", `/api/design-requests/${id}/cancel`, { cookie: customer, key: cancelKey, body: { expected_version: v3 } });
run.step("Customer cancels while FeeProposed → Cancelled", `${code(r)}, state ${r.json?.state ?? r.json?.request?.state ?? "—"}`, r.status < 300);
r = await assess({ action: "review", expected_version: v3 + 1 });
run.step("After cancellation, staff review is refused (409)", code(r), r.status === 409);
// MFG-05 FR-013 / S26 #15: a repeated cancellation is a no-op that returns the Cancelled result (corrected after run-001).
const again = await call(store, "POST", `/api/design-requests/${id}/cancel`, { cookie: customer, key: crypto.randomUUID(), body: { expected_version: v3 + 1 } });
const still = (await call(store, "GET", `/api/design-requests/${id}`, { cookie: customer })).json?.request;
run.step("A repeated cancel → 200 Cancelled as a no-op: version unchanged", `${code(again)} ${again.json?.state} v${again.json?.version}; stored version ${still?.version}`,
  again.status === 200 && again.json?.state === "Cancelled" && again.json?.version === v3 + 1 && still?.version === v3 + 1);

l = await board(); d = (await call(staff, "GET", `/api/sales/pipeline/${lead.consultation_id}`, { cookie: admin })).json;
mine = d?.design_requests?.find(x => x.request_id === id);
const view = (await call(store, "GET", `/api/design-requests/${id}`, { cookie: customer })).json?.request;
run.step("Final state: Cancelled on both sites and the awaiting count is back to its start", `Staff ${mine?.state}, Customer ${view?.state}, awaiting ${awaitingBefore} → ${l?.requests_awaiting_assessment}`,
  mine?.state === "Cancelled" && view?.state === "Cancelled" && l?.requests_awaiting_assessment === awaitingBefore);

await signOutAll();
run.write(process.argv[2]);
