// ST-UI-004 chart check (test plan §3 "05_ui_accessibility"): every chart on the S47 analytics pages should have a text
// or table alternative. Reads the pages as the demo Sales Admin and prints counts only (no figures or names).
//   node tests/ui/staff-chart-checks.mjs
import { chromium } from "@playwright/test";
import { accounts, signIn, signOutAll, staff } from "../integration/lib.mjs";
const [n, ...v] = (await signIn(staff, accounts.salesAdmin)).split("=");
const b = await chromium.launch(); const c = await b.newContext({ viewport: { width: 1440, height: 900 } });
await c.addCookies([{ name: n, value: v.join("="), url: staff.replace("http:", "https:"), secure: true, httpOnly: true, sameSite: "Lax" }]);
const p = await c.newPage();
for (const path of ["/admin/analytics", "/admin/analytics/intents", "/admin/analytics/journey", "/admin/production-planning"]) {
  await p.goto(staff + path, { waitUntil: "load" }); await p.waitForTimeout(4000);
  console.log(JSON.stringify({ path, ...(await p.evaluate(() => {
    const charts = [...document.querySelectorAll("main svg, main canvas")].filter(e => { const r = e.getBoundingClientRect(); return r.width > 120 && r.height > 80; });
    const named = e => !!(e.getAttribute("aria-label") || e.getAttribute("aria-labelledby") || e.querySelector?.("title")?.textContent.trim() || e.closest("figure")?.querySelector("figcaption"));
    const hidden = e => e.getAttribute("aria-hidden") === "true" || !!e.closest("[aria-hidden=true]");
    const tableNear = e => { const box = e.closest("section, article, figure, div[class*=card], div[class*=panel]") ?? e.parentElement; return !!box?.querySelector("table, dl, [role=table], details"); };
    return { charts: charts.length, named: charts.filter(named).length, hiddenFromAT: charts.filter(hidden).length, withTableOrListNearby: charts.filter(tableNear).length, tables: document.querySelectorAll("main table").length };
  })) }));
}
await b.close(); await signOutAll();
