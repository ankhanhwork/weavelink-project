// Test plan §2 row C: maps every tests/*.test.mjs file to exactly one automated case (SF/ST/SYS-AUT) and runs each
// case on its own. `node tools/aut_cases.mjs --check` only validates the mapping; without it, every case runs and a
// Markdown table of exit code and test counts is printed. Build both apps first: tests/scaffold.test.mjs starts them.
import { spawnSync } from "node:child_process";
import { readdirSync } from "node:fs";

export const cases = [
  { id: "SYS-AUT-002", title: "Identity, sessions, verification and notifications", req: "MFG-01, MFG-02 · S04–S13", files: ["auth", "auth-http", "auth-recovery-http", "account-activation", "auth-session-change", "registration-http", "verification", "notifications", "database", "storage"] },
  { id: "SYS-AUT-003", title: "App shells and route isolation", req: "Test plan §4 · S01, S08", files: ["scaffold", "telemetry", "sequential-queries", "staff-proxy"] },
  { id: "SF-AUT-002", title: "Catalog, product detail, Finder and pricing", req: "MFG-04 · S14–S15, SC-006", files: ["catalog-http", "catalog-input", "catalog-query", "catalog-structure", "catalog-pricing", "product-search", "product-entry-client", "finder-staging", "showroom-assets"] },
  { id: "SF-AUT-003", title: "Product Copilot", req: "MFG-04 · S14–S15", files: ["copilot-budget", "copilot-contract", "copilot-http", "copilot-response", "copilot-workflow"] },
  { id: "SF-AUT-004", title: "Design tool, mockups, try-on and background removal", req: "MFG-05 · S20–S23, S25", files: ["design-http", "design-images", "design-geometry", "design-template-loading", "design-journey-client", "design-model", "design-print-surface", "design-calibration", "design-segmentation", "design-segmentation-http", "design-tryon-http", "design-spin-section", "design-model-3d", "design-sleeve-pilot", "design-cutout", "design-vector", "print-quality"] },
  { id: "SF-AUT-005", title: "Storefront analytics capture and attribution", req: "MFG-11 · S14, S30–S33", files: ["analytics-attribution", "analytics-checkout-attribution", "analytics-checkout", "analytics-entry", "analytics-journey", "storefront-web-analytics"] },
  { id: "SF-AUT-006", title: "Customer order display", req: "MFG-06 · S34–S35", files: ["order-format"] },
  { id: "SYS-AUT-004", title: "Design requests, assessment and committed due", req: "MFG-05, MFG-08 · S24, S26, S27", files: ["design-requests", "design-assessment", "design-assessment-access"] },
  { id: "SYS-AUT-005", title: "Order, contract and payment domain rules", req: "MFG-06, MFG-07, MFG-09 · S30–S45", files: ["order-domain", "order-emails", "payment-reconciliation", "contract-signing", "contract-template", "order-options", "order-buyer-input", "sample-terms", "cancellation-refund", "order-owner-answers", "order-already-placed", "problem"] },
  { id: "ST-AUT-002", title: "Product administration and design rules", req: "MFG-04 · S16–S19", files: ["product-admin", "product-input", "product-images", "staff-catalog", "category-input", "design-shapes"] },
  { id: "ST-AUT-003", title: "Sales pipeline and design workspace", req: "MFG-08, MFG-05 · S27–S29", files: ["sales-pipeline", "design-workspace", "quote-requests"] },
  { id: "ST-AUT-004", title: "Staff orders and contract documents", req: "MFG-07, MFG-09 · S36–S39", files: ["staff-order-scope", "contract-pdf", "contract-regeneration"] },
  { id: "ST-AUT-005", title: "Production planning", req: "MFG-10 · S46", files: ["production-planning", "batch-policy", "batch-panel", "batch-run-orders", "batch-lifecycle"] },
  { id: "ST-AUT-006", title: "Analytics reports, exports and AI explanation", req: "MFG-11 · S47", files: ["analytics-explain", "analytics-explain-query", "analytics-export-http", "analytics-export-request", "analytics-export", "analytics-funnel-export", "analytics-funnel-http", "analytics-funnel", "analytics-http", "analytics-intents-http", "analytics-journey-funnel", "analytics-maintenance", "analytics-order-approval", "analytics-overview", "analytics-records", "analytics-reporting-window", "analytics-waiting-http", "analytics-waiting", "analytics-worker", "analytics-xlsx"] },
  { id: "ST-AUT-007", title: "Staff accounts, profile and menu", req: "MFG-02, MFG-03 · S11, S12, S48", files: ["staff-accounts", "staff-profile", "staff-menu", "customer-accounts"] },
  { id: "ST-AUT-008", title: "System operations", req: "MFG-12 · S49–S50", files: ["system-ops"] },
  { id: "ST-AUT-009", title: "Customer CRM profile totals", req: "MFG-08 · Staff customer profile", files: ["customer-summary"] },
];

const onDisk = readdirSync(new URL("../tests/", import.meta.url)).filter(f => f.endsWith(".test.mjs")).map(f => f.slice(0, -9)).sort();
const mapped = cases.flatMap(c => c.files);
const missing = onDisk.filter(f => !mapped.includes(f)), unknown = mapped.filter(f => !onDisk.includes(f)), twice = mapped.filter((f, i) => mapped.indexOf(f) !== i);
if (missing.length || unknown.length || twice.length) {
  console.error(`Mapping invalid. Unmapped: ${missing.join(", ") || "none"}. Not on disk: ${unknown.join(", ") || "none"}. Mapped twice: ${twice.join(", ") || "none"}.`);
  process.exit(1);
}
if (process.argv.includes("--check")) { console.log(`Mapping valid: ${onDisk.length} files in ${cases.length} cases.`); process.exit(0); }

console.log("| Case | Files | Tests | Pass | Fail | Exit |\n|---|---|---|---|---|---|");
let failed = 0;
for (const c of cases) {
  const run = spawnSync(process.execPath, ["--conditions=react-server", "--test", ...c.files.map(f => `tests/${f}.test.mjs`)], { cwd: new URL("..", import.meta.url), encoding: "utf8" });
  const count = k => Number((run.stdout.match(new RegExp(`^ℹ ${k} (\\d+)`, "m")) ?? [])[1] ?? NaN);
  if (run.status !== 0) failed++;
  console.log(`| ${c.id} | ${c.files.length} | ${count("tests")} | ${count("pass")} | ${count("fail")} | ${run.status} |`);
}
process.exit(failed ? 1 : 0);
