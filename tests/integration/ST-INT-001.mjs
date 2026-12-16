// ST-INT-001 · S47 Overview totals against an independent oracle (MFG-11 BR-001/BR-002/BR-003).
// Usage: node tests/integration/ST-INT-001.mjs <new run folder> <expected.json from ST-INT-001.expected.sql> [previous run]
// Reads only, but every successful Overview request saves a 7-day result snapshot (app_private.analytics_results).
import { readFileSync, writeFileSync } from "node:fs";
import { Run, accounts, call, code, signIn, signOutAll, staff } from "./lib.mjs";

const [dir, expectedPath, previous] = process.argv.slice(2);
const expected = JSON.parse(readFileSync(expectedPath, "utf8"));
const run = new Run({ id: "ST-INT-001", title: "S47 Overview totals match an independent oracle", app: "Staff", script: "tests/integration/ST-INT-001.mjs", previous: previous ?? "none",
  requirement: "[MFG-11](../../../../../../../docs/spec/specs/spec-MFG-11.md) BR-001 revenue and cash, BR-002 orders, cancellations and new customers, BR-003 Sales Admin only; [S47](../../../../../../../docs/spec/screens/S47-analytics.md) Apply, product filter, 7-day result snapshot",
  dataset: `Synthetic orders, payments and refunds already in the class database. Period ${expected.period.start_date} to ${expected.period.end_date} (exclusive), Asia/Ho_Chi_Minh; product filter P = \`${expected.cases.find(c => c.label === "product").product_id}\` (most orders in the period)`,
  preconditions: `Expected values computed independently from the spec definitions by [ST-INT-001.expected.sql](../../../../../../../tests/integration/ST-INT-001.expected.sql) at ${expected.computed_at} (read-only), saved as [expected.json](expected.json). The period is closed, so the facts should not change between the oracle and the API call`,
  cleanup: "No business data is changed. Each successful Overview request stores one result snapshot in `analytics_results` (expires after 7 days); this run creates two. Sessions signed out." });

let admin, sales;
try { admin = await signIn(staff, accounts.salesAdmin); sales = await signIn(staff, accounts.sales); }
catch (e) { await signOutAll(); run.write(dir, { blocked: e.message }); process.exit(0); }

const q = `start_date=${expected.period.start_date}&end_date=${expected.period.end_date}`;
const metrics = ["orders", "cancellations", "new_customers", "revenue_vnd", "cash_vnd", "design_fee_revenue_vnd"];
const compare = (got, want) => metrics.map(m => `${m} ${got?.[m]}${Number(got?.[m]) === Number(want[m]) ? "" : ` ≠ ${want[m]}`}`).join(", ");
const same = (got, want) => metrics.every(m => got?.[m] !== null && got?.[m] !== undefined && Number(got[m]) === Number(want[m]));

const all = expected.cases.find(c => c.label === "all"), prod = expected.cases.find(c => c.label === "product");
let r = await call(staff, "GET", `/api/admin/analytics?${q}`, { cookie: admin });
const first = r.json;
run.step("Apply the period (all products) → 200 with the requested window, a result ID and financial data available", `${code(r)}, window ${first?.window?.start_date} → ${first?.window?.end_date} (exclusive end), result ${first?.result_id?.slice(0, 8) ?? "—"}, datasets ${first?.supported_datasets?.join("/") ?? "—"}`,
  r.status === 200 && first?.window?.start_date === expected.period.start_date && first?.window?.end_date === expected.period.end_date && !!first?.result_id && first?.supported_datasets?.includes("revenue"));
run.step("KPIs (all products) equal the independent oracle", compare(first?.metrics, all), same(first?.metrics, all));
const hours = (Date.parse(first?.expires_at) - Date.parse(first?.generated_at)) / 36e5;
run.step("The saved result expires 7 days after it was generated", `${hours.toFixed(2)} hours`, Math.abs(hours - 168) < 0.1);

r = await call(staff, "GET", `/api/admin/analytics?${q}&product_id=${prod.product_id}`, { cookie: admin });
run.step("Apply with product P → 200 and KPIs equal the oracle for P", `${code(r)}, ${compare(r.json?.metrics, prod)}`, r.status === 200 && same(r.json?.metrics, prod));

r = await call(staff, "GET", `/api/admin/analytics?result_id=${first?.result_id}`, { cookie: admin });
run.step("Reopen the first result by its ID → the same snapshot, marked replayed, same as_of and KPIs", `${code(r)}, replayed ${r.json?.replayed}, as_of ${r.json?.as_of === first?.as_of ? "same" : "different"}, KPIs ${metrics.every(m => r.json?.metrics?.[m] === first?.metrics?.[m]) ? "identical" : "different"}`,
  r.status === 200 && r.json?.replayed === true && r.json?.as_of === first?.as_of && metrics.every(m => r.json?.metrics?.[m] === first?.metrics?.[m]));
const mixed = await call(staff, "GET", `/api/admin/analytics?result_id=${first?.result_id}&product_id=${prod.product_id}`, { cookie: admin });
const unknown = await call(staff, "GET", `/api/admin/analytics?result_id=${crypto.randomUUID()}`, { cookie: admin });
run.step("A result ID combined with a filter → 422; an unknown result ID → 410", `${code(mixed)}; ${code(unknown)}`, mixed.status === 422 && unknown.status === 410);

const reversed = await call(staff, "GET", `/api/admin/analytics?start_date=2026-11-30&end_date=2026-11-01`, { cookie: admin });
const tooOld = await call(staff, "GET", `/api/admin/analytics?start_date=2024-01-01&end_date=2024-02-01`, { cookie: admin });
const oneSided = await call(staff, "GET", `/api/admin/analytics?start_date=2026-11-01`, { cookie: admin });
const badProduct = await call(staff, "GET", `/api/admin/analytics?${q}&product_id=${crypto.randomUUID()}`, { cookie: admin });
run.step("Reversed range, range outside the last 12 months, start without end, and a product with no orders → 422 each", `${code(reversed)}; ${code(tooOld)}; ${code(oneSided)}; ${code(badProduct)}`,
  [reversed, tooOld, oneSided, badProduct].every(x => x.status === 422));

const asSales = await call(staff, "GET", `/api/admin/analytics?${q}`, { cookie: sales });
const asNobody = await call(staff, "GET", `/api/admin/analytics?${q}`);
const replayAsSales = await call(staff, "GET", `/api/admin/analytics?result_id=${first?.result_id}`, { cookie: sales });
run.step("A Sales (not Sales Admin) → 403, also when reopening the saved result; no session → 401", `${code(asSales)}; reopen ${code(replayAsSales)}; ${code(asNobody)}`,
  asSales.status === 403 && replayAsSales.status === 403 && asNobody.status === 401 && !asSales.json?.metrics && !replayAsSales.json?.metrics);

await signOutAll();
run.write(dir);
writeFileSync(`${dir}/expected.json`, JSON.stringify(expected, null, 2) + "\n");
