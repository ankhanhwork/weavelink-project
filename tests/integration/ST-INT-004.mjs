// ST-INT-004 · Staff order scope (S36/S37, MFG-07). Read-only: the one write attempt uses a role that must be refused
// and a deliberately stale version, so it cannot change anything even if the role check failed.
// Usage: node tests/integration/ST-INT-004.mjs <new run folder> <expected.json from ST-INT-004.expected.sql>
import { readFileSync, writeFileSync } from "node:fs";
import { Run, accounts, call, code, signIn, signOutAll, staff } from "./lib.mjs";

const [dir, expectedPath] = process.argv.slice(2);
const exp = JSON.parse(readFileSync(expectedPath, "utf8")), foreign = exp.foreign_order;
const run = new Run({ id: "ST-INT-004", title: "Staff order scope", app: "Staff", script: "tests/integration/ST-INT-004.mjs",
  requirement: "[S36](../../../../../../../docs/spec/screens/S36-staff-orders.md) acceptance 3 and the shared Sales / Sales Admin view; [S37](../../../../../../../docs/spec/screens/S37-staff-order-detail.md) Sales sees only assigned-customer orders, read-only; MFG-07 F-ORD-005",
  dataset: `Demo Sales Admin and UAT Sales; ${exp.total} synthetic orders, of which ${exp.sales_total} belong to customers assigned to the UAT Sales; a sample order outside their scope (alias ORDER-F)`,
  preconditions: `Expected totals computed by [ST-INT-004.expected.sql](../../../../../../../tests/integration/ST-INT-004.expected.sql) at ${exp.computed_at} (read-only), saved as [expected.json](expected.json). The shared database has migrations that are not in \`dev\` (see the QA tracker)`,
  cleanup: "Read-only; no write is accepted. ORDER-F's version is checked unchanged. Sessions signed out.",
  limits: exp.sales_total === 0 ? "- The UAT Sales has no assigned customer, so \"a Sales sees their own orders\" is not exercised here." : "" });

let admin, sales;
try { admin = await signIn(staff, accounts.salesAdmin); sales = await signIn(staff, accounts.sales); }
catch (e) { await signOutAll(); run.write(dir, { blocked: e.message }); process.exit(0); }
const list = (q, cookie) => call(staff, "GET", `/api/admin/orders${q}`, { cookie });

let r = await list("?page_size=100", admin);
run.step("Sales Admin list → 200 with every order and operate rights", `${code(r)}, total ${r.json?.total} (expected ${exp.total}), can_operate ${r.json?.can_operate}`, r.status === 200 && r.json?.total === exp.total && r.json?.can_operate === true);
const status = Object.keys(exp.by_status)[0];
r = await list(`?status=${status}`, admin);
run.step(`Status filter ${status} matches the oracle`, `total ${r.json?.total} (expected ${exp.by_status[status]})`, r.json?.total === exp.by_status[status]);
r = await list(`?q=${encodeURIComponent(foreign.order_number)}`, admin);
run.step("Exact order number search returns that one order", `total ${r.json?.total}, match ${r.json?.orders?.[0]?.order_id === foreign.order_id}`, r.json?.total === 1 && r.json?.orders?.[0]?.order_id === foreign.order_id);

r = await list("?page_size=100", sales);
run.step("Sales list → 200 with only assigned-customer orders, no operate rights", `${code(r)}, total ${r.json?.total} (expected ${exp.sales_total}), ${r.json?.orders?.length} rows, ${r.json?.products?.length} product options, can_operate ${r.json?.can_operate}`,
  r.status === 200 && r.json?.total === exp.sales_total && r.json?.can_operate === false && (exp.sales_total > 0 || (r.json?.orders?.length === 0 && r.json?.products?.length === 0)));
r = await list(`?q=${encodeURIComponent(foreign.order_number)}`, sales);
run.step("Sales searching ORDER-F by number finds nothing", `total ${r.json?.total}`, r.json?.total === 0);
r = await call(staff, "GET", `/api/admin/orders/${foreign.order_id}`, { cookie: sales });
const asAdmin = await call(staff, "GET", `/api/admin/orders/${foreign.order_id}`, { cookie: admin });
run.step("Sales opening ORDER-F → 404 (existence not disclosed); Sales Admin → 200", `Sales ${code(r)}; Admin ${code(asAdmin)}`, r.status === 404 && !r.json?.order && asAdmin.status === 200);
r = await call(staff, "POST", `/api/admin/orders/${foreign.order_id}/actions`, { cookie: sales, key: crypto.randomUUID(), body: { action: "cancel-order", reason: "ST-INT-004 refusal probe", expected_version: Number(foreign.version) + 1000 } });
const after = await call(staff, "GET", `/api/admin/orders/${foreign.order_id}`, { cookie: admin });
run.step("Sales attempting an order action → 403, order unchanged", `${code(r)}; version ${foreign.version} → ${after.json?.order?.version}, status ${after.json?.order?.status}`,
  r.status === 403 && Number(after.json?.order?.version) === Number(foreign.version) && after.json?.order?.status === foreign.status);
r = await call(staff, "GET", `/api/admin/orders/${foreign.order_id}/contracts/${crypto.randomUUID()}/pdf`, { cookie: sales });
run.step("Sales downloading a contract PDF → 403", code(r), r.status === 403);

r = await list("", undefined);
const d = await call(staff, "GET", `/api/admin/orders/${foreign.order_id}`);
run.step("No session → 401 for list and detail", `${code(r)}; ${code(d)}`, r.status === 401 && d.status === 401);
const bad = [await list("?status=Nope", admin), await list("?page_size=101", admin), await list("?from=2026-12-02&to=2026-12-01", admin), await list("?owner=x", admin)];
run.step("Unsupported status, page size, reversed dates and unknown filter → 422 each", bad.map(code).join("; "), bad.every(x => x.status === 422 && !x.json?.orders));

await signOutAll();
run.write(dir);
writeFileSync(`${dir}/expected.json`, JSON.stringify(exp, null, 2) + "\n");
