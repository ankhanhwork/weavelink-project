// SF-REL-003 (test plan §3 "08_reliability"): failed artwork uploads on the design tool (S20) and failed reference files on
// the design request form (S24), as the demo Customer. Contract: PNG/JPEG/WebP only, real file type checked, at most
// 10 MiB each and five files; the design and form keep their content after a refusal.
//   node tests/reliability/upload-failures.mjs <product id> <shot dir>
// Nothing is saved: the design is never saved after the aborted upload attempt, and the request form is never submitted.
import { chromium } from "@playwright/test";
import { accounts, call, signIn, signOutAll, store } from "../integration/lib.mjs";

const [product, shots] = process.argv.slice(2);
if (!shots) { console.error("Usage: <product id> <shot dir>"); process.exit(2); }
const out = (id, o) => console.log(JSON.stringify({ id, ...o }));
const browser = await chromium.launch();
const cookie = await signIn(store, accounts.customer); const [name, ...v] = cookie.split("=");
const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
await context.addCookies([{ name, value: v.join("="), url: store.replace("http:", "https:"), secure: true, httpOnly: true, sameSite: "Lax" }]);
const designs = async () => { const j = (await call(store, "GET", "/api/designs", { cookie })).json; return (j?.items ?? j?.designs ?? (Array.isArray(j) ? j : Object.values(j ?? {}).find(Array.isArray)) ?? []).length; };
// A small real PNG drawn by the browser.
const art = async (text = "ART") => { const p = await browser.newPage({ viewport: { width: 300, height: 150 } }); await p.setContent(`<body style="margin:0;display:grid;place-items:center;height:150px;background:#fff;font:700 40px sans-serif;color:#c0392b">${text}</body>`); const b = await p.screenshot(); await p.close(); return b; };
const png = await art();
const fake = { name: "fake.png", mimeType: "image/png", buffer: Buffer.from("This is a text file, not an image.") };
const huge = { name: "huge.png", mimeType: "image/png", buffer: Buffer.concat([png, Buffer.alloc(11 * 1048576)]) };
const six = await Promise.all([1, 2, 3, 4, 5, 6].map(async i => ({ name: `art-${i}.png`, mimeType: "image/png", buffer: await art(`A${i}`) })));
const errors = p => p.evaluate(() => [...document.querySelectorAll("[role=alert],[aria-live],.dt-error,.form-error")].map(e => e.innerText.trim().replace(/\s+/g, " ").slice(0, 140)).filter(Boolean));
try {
  // ---------- S20 design tool ----------
  const p = await context.newPage();
  await p.goto(`${store}/designs/new?product_id=${product}`, { waitUntil: "load" }); await p.waitForTimeout(4000);
  const input = p.locator("input[type=file][accept*='image/png']").first();
  const placed = () => p.evaluate(() => document.querySelectorAll("svg [data-asset-id], svg image").length);
  const base = await placed();
  for (const [label, files] of [["wrong type", [fake]], ["over 10 MiB", [huge]], ["six at once", six]]) {
    await input.setInputFiles(files); await p.waitForTimeout(1500);
    out(`S20 ${label}`, { errors: await errors(p), imagesOnCanvas: (await placed()) - base });
  }
  // On the front of a polo a new artwork lands on the button placket, where printing is not allowed; the back has no placket.
  await p.locator("button, [role=tab], [role=radio], label", { hasText: /^\s*Back\s*$/ }).first().click(); await p.waitForTimeout(800);
  await input.setInputFiles([{ name: "logo.png", mimeType: "image/png", buffer: png }]); await p.waitForTimeout(2000);
  out("S20 valid after refusals", { errors: await errors(p), imagesOnCanvas: (await placed()) - base });
  await p.screenshot({ path: `${shots}/s20-after-valid.jpg`, type: "jpeg", quality: 60 });
  // Save with the artwork upload to Storage cut off: the draft must stay and nothing be saved.
  const before = await designs();
  await p.route(url => !url.href.startsWith(store), route => route.request().method() === "PUT" ? route.abort("connectionreset") : route.fallback());
  // Safety net: if the upload were not cut, the final save is dropped too, so no design is ever written by this check.
  await p.route(`${store}/api/designs`, route => route.request().method() === "POST" ? route.abort("connectionreset") : route.fallback());
  const saves = [], puts = []; p.on("request", r => { if (r.method() === "POST" && new URL(r.url()).pathname === "/api/designs") saves.push(r); if (r.method() === "PUT") puts.push(new URL(r.url()).host); });
  await p.getByRole("button", { name: "Save", exact: true }).click(); await p.waitForTimeout(4000);
  out("S20 save with upload cut off", { errors: await errors(p), uploadHosts: [...new Set(puts)], designSaveCalls: saves.length, imagesOnCanvas: (await placed()) - base, designsBefore: before, designsAfter: await designs() });
  await p.screenshot({ path: `${shots}/s20-upload-cut.jpg`, type: "jpeg", quality: 60 });
  await p.close();
  // ---------- S24 reference images ----------
  const q = await context.newPage();
  await q.goto(`${store}/design-requests/new?product_id=${product}`, { waitUntil: "load" }); await q.waitForTimeout(3000);
  await q.locator("form textarea").first().fill("Upload check, not submitted (SF-REL-003).");
  const ref = q.locator("input[type=file]").first();
  const listed = () => q.locator(".dr-files li").count();
  for (const [label, files] of [["wrong type", [fake]], ["over 10 MiB", [huge]], ["six at once", six]]) {
    await ref.setInputFiles(files); await q.waitForTimeout(1200);
    out(`S24 ${label}`, { errors: await errors(q), filesListed: await listed(), textKept: await q.locator("form textarea").first().inputValue() === "Upload check, not submitted (SF-REL-003)." });
    await q.screenshot({ path: `${shots}/s24-${label.replace(/\s+/g, "-")}.jpg`, type: "jpeg", quality: 60, fullPage: true });
    for (let i = await listed(); i > 0; i--) await q.locator(".dr-files li button").first().click();
  }
  await q.close();
} finally { await browser.close(); await signOutAll(); }
