// ST-UI-002 dialog check (test plan §3 "05_ui_accessibility"): on a Sales Admin case page, open each dialog by keyboard,
// read where focus goes, close it with Escape and read where focus returns. Nothing is saved.
//   node tests/ui/staff-dialog-checks.mjs <case id>
import { chromium } from "@playwright/test";
import { accounts, signIn, signOutAll, staff } from "../integration/lib.mjs";
const id = process.argv[2]; if (!id) { console.error("Usage: <case id>"); process.exit(2); }
const [n, ...v] = (await signIn(staff, accounts.salesAdmin)).split("=");
const b = await chromium.launch(); const c = await b.newContext({ viewport: { width: 1440, height: 900 } });
await c.addCookies([{ name: n, value: v.join("="), url: staff.replace("http:", "https:"), secure: true, httpOnly: true, sameSite: "Lax" }]);
const p = await c.newPage();
const url = `${staff}/admin/pipeline/case/${id}`;
await p.goto(url, { waitUntil: "load" }); await p.waitForTimeout(3000);
const names = await p.evaluate(() => [...document.querySelectorAll("main button:not([disabled])")].map(x => (x.innerText || x.getAttribute("aria-label") || "").trim().replace(/\s+/g, " ")).filter(t => /^(edit|assign|reassign|log|add|change|reject|approve|mark)/i.test(t)));
console.log(JSON.stringify({ openers: names }));
for (const name of names.filter(t => /^(edit|assign|reassign|log|add|change)/i.test(t)).slice(0, 4)) {
  await p.goto(url, { waitUntil: "load" }); await p.waitForTimeout(2500);
  const btn = p.getByRole("button", { name, exact: true }).first();
  await btn.focus(); await p.keyboard.press("Enter"); await p.waitForTimeout(800);
  const opened = await p.evaluate(() => { const d = document.querySelector("[role=dialog],dialog[open]"); return { dialog: !!d, modal: d?.getAttribute("aria-modal") ?? (d?.tagName === "DIALOG" ? "native" : null), labelled: !!(d?.getAttribute("aria-labelledby") || d?.getAttribute("aria-label")), focusInside: !!d && d.contains(document.activeElement) }; });
  await p.keyboard.press("Escape"); await p.waitForTimeout(500);
  const after = await p.evaluate(() => ({ dialogOpen: !!document.querySelector("[role=dialog],dialog[open]"), focus: (document.activeElement?.innerText || document.activeElement?.getAttribute("aria-label") || document.activeElement?.tagName || "").trim().replace(/\s+/g, " ").slice(0, 30) }));
  console.log(JSON.stringify({ opener: name, ...opened, closedByEscape: !after.dialogOpen, focusReturnedTo: after.focus }));
}
await b.close(); await signOutAll();
