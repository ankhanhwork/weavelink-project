// ST-REL-002 (test plan §3 "08_reliability"): the Staff case page refreshes every 15 s (PR 133). While "Edit lead" holds
// unsaved input, the refresh fails (500, then a cut connection), recovers, and another session changes the same lead.
// Expected (S27 TR-09, build log 2026-12-18 23:32): unsaved input stays, refreshing resumes, and saving after the other
// change reports a version conflict instead of overwriting it.
//   node tests/reliability/pipeline-refresh.mjs <consultation id> <case id> <shot dir>
// Writes: the "other session" changes the lead's product interest once; the script then restores all four lead fields
// to their values from before the run (two extra versions on the lead). Never prints cookies or passwords.
import { chromium } from "@playwright/test";
import { accounts, call, signIn, signOutAll, staff } from "../integration/lib.mjs";

const [consultation, caseId, shots] = process.argv.slice(2);
if (!shots) { console.error("Usage: <consultation id> <case id> <shot dir>"); process.exit(2); }
const out = (id, o) => console.log(JSON.stringify({ id, ...o }));
const other = await signIn(staff, accounts.salesAdmin);
const lead = async () => (await call(staff, "GET", `/api/sales/pipeline/${consultation}`, { cookie: other })).json?.lead;
const fields = l => ({ requirement_summary: l.requirement_summary ?? "", product_interest: l.product_interest ?? "", estimated_quantity: l.estimated_quantity ?? null, requested_deadline: l.requested_deadline?.slice(0, 10) ?? "" });
const edit = async (version, f) => call(staff, "POST", "/api/sales/pipeline", { cookie: other, key: crypto.randomUUID(), body: { action: "edit", consultation_id: consultation, expected_version: version, fields: f } });
const original = await lead(); if (!original) { console.error("Lead not found"); process.exit(1); }
const before = fields(original);
out("lead before", { version: original.version, stage: original.pipeline_stage, filled: Object.fromEntries(Object.entries(before).map(([k, v]) => [k, v !== "" && v !== null])) });
const UNSAVED = "ST-REL-002 unsaved edit, synthetic test text";
const browser = await chromium.launch();
try {
  const [name, ...v] = (await signIn(staff, accounts.salesAdmin)).split("=");
  const c = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  await c.addCookies([{ name, value: v.join("="), url: staff.replace("http:", "https:"), secure: true, httpOnly: true, sameSite: "Lax" }]);
  const p = await c.newPage();
  const gets = []; p.on("response", r => { const u = new URL(r.url()); if (r.request().method() === "GET" && u.pathname.startsWith("/api/sales/pipeline")) gets.push({ t: Date.now(), s: r.status() }); });
  p.on("requestfailed", r => { const u = new URL(r.url()); if (u.pathname.startsWith("/api/sales/pipeline")) gets.push({ t: Date.now(), s: "failed" }); });
  await p.goto(`${staff}/admin/pipeline/case/${caseId}`, { waitUntil: "load" }); await p.waitForTimeout(3500);
  await p.locator("summary", { hasText: "Lead profile" }).first().click(); await p.waitForTimeout(500);
  await p.getByRole("button", { name: "Edit lead", exact: true }).click(); await p.waitForTimeout(500);
  const box = p.getByLabel(/Requirement summary/); await box.fill(UNSAVED);
  // Keep the page "active" so the 5-minute idle pause never applies during the run.
  const nudge = () => p.mouse.move(400 + Math.random() * 50, 400);
  const state = async () => ({ unsavedKept: (await box.inputValue().catch(() => null)) === UNSAVED, formOpen: await box.count(), alerts: await p.evaluate(() => [...document.querySelectorAll("[role=alert],[role=status],[aria-live]")].map(e => e.innerText.trim().replace(/\s+/g, " ").slice(0, 120)).filter(Boolean)), path: new URL(p.url()).pathname });
  const windowOf = async (label, handler, ms) => {
    const start = Date.now();
    const match = u => u.pathname.startsWith("/api/sales/pipeline");
    await p.route(match, route => route.request().method() === "GET" ? handler(route) : route.fallback());
    for (let t = 0; t < ms; t += 5000) { await nudge(); await p.waitForTimeout(5000); }
    await p.unroute(match);
    out(label, { refreshAttempts: gets.filter(g => g.t >= start).length, ...(await state()) });
    await p.screenshot({ path: `${shots}/${label.replace(/\W+/g, "-")}.jpg`, type: "jpeg", quality: 60 });
  };
  await windowOf("refresh answers 500", r => r.fulfill({ status: 500, contentType: "application/json", body: JSON.stringify({ error: { code: "INTERNAL", message: "Simulated server error", field_errors: {}, request_id: "simulated" } }) }), 35000);
  await windowOf("refresh connection cut", r => r.abort("connectionreset"), 35000);
  { const start = Date.now(); for (let t = 0; t < 20000; t += 5000) { await nudge(); await p.waitForTimeout(5000); } out("recovered", { okRefreshes: gets.filter(g => g.t >= start && g.s === 200).length, ...(await state()) }); }
  // Another session changes the same lead while the form is still open.
  const now = await lead();
  const r = await edit(Number(now.version), { ...fields(now), product_interest: "ST-REL-002 other session" });
  out("other session edit", { status: r.status, versionNow: (await lead()).version });
  for (let t = 0; t < 20000; t += 5000) { await nudge(); await p.waitForTimeout(5000); }
  out("after refresh with other change", await state());
  const saves = []; p.on("response", async x => { if (x.request().method() === "POST" && new URL(x.url()).pathname === "/api/sales/pipeline") saves.push({ s: x.status(), code: (await x.json().catch(() => ({}))).error?.code }); });
  await p.getByRole("button", { name: /^save/i }).first().click(); await p.waitForTimeout(3000);
  const after = await lead();
  out("save after other change", { saves, ...(await state()), leadRequirementIsUnsavedText: after.requirement_summary === UNSAVED, leadProductInterestFromOther: after.product_interest === "ST-REL-002 other session", version: after.version });
  await p.screenshot({ path: `${shots}/save-after-other-change.jpg`, type: "jpeg", quality: 60 });
  await c.close();
} finally {
  // Restore the four lead fields exactly as they were before the run.
  const now = await lead();
  const changed = JSON.stringify(fields(now)) !== JSON.stringify(before);
  const r = changed ? await edit(Number(now.version), before) : null;
  const final = await lead();
  out("restore", { needed: changed, status: r?.status ?? "not needed", restored: JSON.stringify(fields(final)) === JSON.stringify(before), version: final.version, stage: final.pipeline_stage });
  await browser.close(); await signOutAll();
}
