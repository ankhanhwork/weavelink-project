// Read-only checks of the hosted sites (Production), run only when the owner asks for them:
//   node tests/e2e/hosted-readonly.mjs <run-NNN_YYYY-MM-DD> <case ID> [<case ID> ...]
// Every request other than GET and HEAD is stopped in the browser, so nothing is created, changed or tracked. For
// SF-E2E-002 (Customer), ST-E2E-001 (Sales Admin) and ST-E2E-002 (Sales) a window opens for each case and a person signs in by hand;
// the script never sees a password and signs out at the end.
// One visitor, one page at a time: this is an observation of the hosted sites, never a load test (test plan §7).
import { execSync } from "node:child_process";
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { chromium } from "@playwright/test";

const [runDir, ...cases] = process.argv.slice(2), wants = id => cases.includes(id), signedIn = ["SF-E2E-002", "ST-E2E-001", "ST-E2E-002"].some(wants);
if (!/^run-\d{3}_\d{4}-\d\d-\d\d$/.test(runDir ?? "") || !cases.length) throw new Error("Usage: hosted-readonly.mjs run-NNN_YYYY-MM-DD <case ID> ...");
const SF = "https://weavelink-storefront.vercel.app", ST = "https://weavelink-staff.vercel.app", none = "00000000-0000-4000-8000-000000000000";
const deployed = execSync("git rev-parse --short=8 origin/main").toString().trim(), sleep = ms => new Promise(r => setTimeout(r, ms));
const stamp = d => d.toLocaleString("sv-SE", { timeZone: "Asia/Ho_Chi_Minh" });
const root = "../../../../../../..", spec = n => `[${n.slice(0, 3)}](${root}/docs/spec/screens/${n}.md)`;
const browser = await chromium.launch({ channel: "chrome", headless: !signedIn });

/** A page whose writes are stopped. `seen` collects stopped writes, failed responses, script errors and broken images. */
async function open(width = 1440, context) {
  const own = context ?? await browser.newContext({ viewport: { width, height: width < 500 ? 800 : 900 }, locale: "en-US", timezoneId: "Asia/Ho_Chi_Minh" });
  const page = await own.newPage(), seen = { stopped: [], failed: [], errors: [], transitions: [] };
  await page.route("**/*", route => { const q = route.request(); if (["GET", "HEAD"].includes(q.method())) return route.continue(); seen.stopped.push(`${q.method()} ${new URL(q.url()).pathname}`); return route.abort(); });
  page.on("response", r => { if (r.status() >= 400 && !r.url().endsWith("/api/auth/session")) seen.failed.push(`${r.status()} ${new URL(r.url()).pathname}`); });
  // The browser reports "Transition was ..." when the next click cuts a page animation short.
  page.on("pageerror", e => (/^Transition was/.test(e.message) ? seen.transitions : seen.errors).push(e.message.slice(0, 120)));
  return { page, seen, context: own };
}
const settle = async page => { await page.waitForLoadState("load"); await page.waitForTimeout(1500); };

/** Runs the steps of one case and writes its result.md. A step returns [observed, passed, evidence?]. */
async function record(id, slug, folder, title, meta, body) {
  if (!wants(id)) return;
  const up = text => folder.split("/").length > 2 ? text.replaceAll(root, `${root}/..`) : text;
  const dir = `docs/testing/test_evidence/${folder}/${id}_${slug}/${runDir}`;
  if (existsSync(dir)) throw new Error(`Never overwrite a run: ${dir}`);
  mkdirSync(dir, { recursive: true });
  const steps = [], notes = [], started = new Date();
  const step = async (expected, fn) => { let r; try { r = await fn(); } catch (e) { r = [String(e.message).split("\n")[0].slice(0, 200), false]; } steps.push([expected, ...r]); };
  const shot = async (page, name, options = {}) => { const file = `${name}.jpg`; await page.screenshot({ path: `${dir}/${file}`, type: "jpeg", quality: 60, ...options }); return `[${file}](${file})`; };
  await body({ step, shot, notes });
  const bad = steps.findIndex(s => !s[2]);
  writeFileSync(`${dir}/result.md`, up(`# ${id} · ${runDir.slice(0, 7)} · ${title}

- Cycle / application / test type / method: outside a QA cycle / ${folder.startsWith("staff") ? "Staff" : "Storefront"} / ${process.env.PREVIOUS ? "Retest" : "Initial"} / ${folder.split("/")[1]}
- Requirement and case revision: ${meta.requirement}, revision ${meta.revision ?? 1}
- Started / finished: ${stamp(started)} to ${stamp(new Date())} (+07:00). Tester: Thanh, executed by an AI agent
- Target / app SHA: hosted Production ${folder.startsWith("staff") ? ST : SF}, \`main\` \`${deployed}\` (the latest deployment of \`main\` that Vercel reported as completed)
- Environment: Google Chrome ${browser.version()} on Windows 11, English interface, shared class database behind the site
- Dataset / role: ${meta.role}
- Preconditions: ${meta.pre ?? "Signed out, a new browser session for each screen"}. The owner asked for a run on the hosted site
- Command: \`node tests/e2e/hosted-readonly.mjs ${runDir} ${id}\` ([script](${root}/tests/e2e/hosted-readonly.mjs))
- Previous run / bug / fix reference: ${process.env.PREVIOUS ?? "None"}
- Outcome and reason: ${bad < 0 ? "**PASS**. Every step met its expectation" : `**FAIL**. First divergence at step ${bad + 1}`}

| Step | Expected | Observed | Evidence |
|---|---|---|---|
${steps.map((s, i) => `| ${i + 1} | ${s[0]} | ${s[2] ? "" : "**Mismatch:** "}${String(s[1]).replaceAll("|", "/")} | ${s[3] ?? "This file"} |`).join("\n")}
${notes.length ? `\n## Observations, not logged as defects\n\n${notes.map(n => `- ${n}`).join("\n")}\n` : ""}
## Cleanup and final data checks

Read-only. The browser stopped every request other than GET and HEAD${meta.cleanup ?? ", so no record, design, order or visit was written"}.

## Limits, service usage and follow-up

- One visitor and no load, as test plan §7 requires for hosted sites. ${meta.limits ?? "Signed-in screens are not covered here."}
- Service usage: a small number of page views on Vercel and reads of the shared Supabase through the site. No n8n, email, payment or AI call.
`));
  console.log(`${id}: ${bad < 0 ? "PASS" : "FAIL"} (${steps.filter(s => s[2]).length}/${steps.length})`);
  steps.filter(s => !s[2]).forEach(s => console.log("   ✖", s[0], "→", s[1])); notes.forEach(n => console.log("   note:", n));
}

/** Layout and accessibility facts of the current page (screen specs, section 8). */
const inspect = page => page.evaluate(async () => {
  for (let y = 0; y < document.body.scrollHeight; y += 700) { scrollTo(0, y); await new Promise(r => setTimeout(r, 60)); } scrollTo(0, 0); await Promise.race([Promise.allSettled([...document.images].filter(i => !i.naturalWidth).map(i => i.decode())), new Promise(r => setTimeout(r, 5000))]);
  const shown = e => { const r = e.getBoundingClientRect(), s = getComputedStyle(e); return r.width > 1 && r.height > 1 && s.visibility !== "hidden" && s.opacity !== "0"; };
  const name = e => (e.getAttribute("aria-label") || e.getAttribute("title") || [...(e.labels ?? [])].map(l => l.textContent).join(" ") || (e.getAttribute("aria-labelledby") ?? "").split(" ").map(i => document.getElementById(i)?.textContent ?? "").join(" ") || e.textContent || [...e.querySelectorAll("img[alt],svg title")].map(x => x.alt || x.textContent).join(" ")).trim();
  const controls = [...document.querySelectorAll("a[href],button,input:not([type=hidden]),select,textarea")].filter(shown), tag = e => `${e.tagName.toLowerCase()} "${name(e).slice(0, 24)}"`;
  return { overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth, lang: document.documentElement.lang, h1: document.querySelectorAll("h1").length,
    // Text that runs under the edge of a box that hides it: it cannot be reached by scrolling, so "overflow" stays 0.
    cut: [...document.querySelectorAll("main h1, main h2, main p, main label, main input, main button")].filter(shown).filter(e => { const range = document.createRange(); range.selectNodeContents(e); const box = e.getBoundingClientRect().right, right = e.matches("input") ? box : Math.min(box, range.getBoundingClientRect().right); for (let a = e.parentElement; a; a = a.parentElement) { const o = getComputedStyle(a).overflowX; if (o === "auto" || o === "scroll") return false; if (o !== "visible" && right > a.getBoundingClientRect().right + 2) return a.clientWidth > 40; } return false; }).map(e => (e.innerText || e.name || e.tagName).replace(/\s+/g, " ").slice(0, 30)),
    broken: [...document.images].filter(i => i.complete && !i.naturalWidth && shown(i)).map(i => i.src.slice(-60)), noAlt: [...document.images].filter(i => !i.hasAttribute("alt")).length,
    unnamed: controls.filter(e => !name(e)).map(e => e.outerHTML.slice(0, 70)), small: controls.filter(e => { const r = e.getBoundingClientRect(); return (r.width < 24 || r.height < 24) && !(e.tagName === "A" && getComputedStyle(e).display === "inline") && !["checkbox", "radio", "range"].includes(e.type); }).map(tag) };
});
async function screens(id, slug, app, title, requirement, origin, list) {
  await record(id, slug, `${app}/05_ui_accessibility`, title, { requirement, revision: 2, role: "Guest, no account" }, async ({ step, shot, notes }) => {
    const small = new Set();
    for (const [name, path] of list) for (const width of [1440, 360]) await step(`${name} at ${width}px: no sideways scrolling, no text cut off at the edge, one main heading, a page language, all images loaded with alternative text, every control named, no script error`, async () => {
      const { page, seen, context } = await open(width); await page.goto(origin + path); await settle(page);
      const f = await inspect(page), file = await shot(page, `${name.toLowerCase().replaceAll(" ", "-")}-${width}`);
      f.small.forEach(s => small.add(`${name} ${width}px ${s}`)); await context.close();
      const wrong = [f.overflow > 0 && `${f.overflow}px wider than the screen`, f.cut.length && `${f.cut.length} texts cut off, such as "${f.cut[0]}"`, f.h1 !== 1 && `${f.h1} main headings`, !f.lang && "no language", f.broken.length && `broken images: ${f.broken.join(", ")}`, f.noAlt && `${f.noAlt} images without alternative text`, f.unnamed.length && `controls without a name: ${f.unnamed.join(" ")}`, seen.errors.length && `script errors: ${seen.errors.join("; ")}`].filter(Boolean);
      return [wrong.length ? wrong.join("; ") : "As expected", !wrong.length, file];
    });
    await step("The sign-in form works with the keyboard: Tab reaches email, password and Sign in, each with a visible focus mark", async () => {
      const { page, context } = await open(); await page.goto(origin + (origin === ST ? "/staff/login" : "/login")); await settle(page);
      const order = [];
      for (let i = 0; i < 40 && !order.some(o => o.startsWith("Sign in*")); i++) { await page.keyboard.press("Tab"); const f = await page.evaluate(() => { const e = document.activeElement, s = getComputedStyle(e); return { in: !!e.closest("main,form"), n: (e.getAttribute("aria-label") || e.labels?.[0]?.textContent || e.textContent || "").trim().slice(0, 30), type: e.type, seen: (s.outlineStyle !== "none" && parseFloat(s.outlineWidth) > 0) || s.boxShadow !== "none" }; }); if (f.in) order.push(`${f.n}${f.type === "submit" ? "*" : ""}${f.seen ? "" : " (no focus mark)"}`); }
      await context.close(); const text = order.join(" → ");
      return [text, /Email/i.test(text) && /Password/i.test(text) && /Sign in\*/.test(text) && !/no focus mark/.test(text)];
    });
    if (small.size) notes.push(`${small.size} controls are smaller than 24 × 24 px: ${[...small].slice(0, 8).join("; ")}${small.size > 8 ? "; …" : ""}.`);
  });
}
async function access(id, slug, app, title, requirement, origin, pages, apis, privateText) {
  await record(id, slug, `${app}/06_security`, title, { requirement, role: "Guest, no account" }, async ({ step, shot, notes }) => {
    const stay = [];
    for (const path of pages) await step(`\`${path.replace(none, "{unknown id}")}\` shows no protected record: it opens sign-in, or says "Please sign in"`, async () => {
      const { page, seen, context } = await open(); await page.goto(origin + path); await settle(page); await page.waitForURL(/\/login/, { timeout: 2500 }).catch(() => {});
      const login = /\/login/.test(page.url()), text = await page.locator("main").first().innerText().catch(() => page.locator("body").innerText()), leak = login ? null : text.match(privateText);
      const refused = seen.failed.filter(x => x.startsWith("401")).length; let file;
      if (!login) { stay.push(path); file = await shot(page, path.slice(1).replaceAll("/", "-")); }
      await context.close();
      return [login ? "Sign-in page" : `Stays on the screen with "Please sign in" and no record; ${refused} data request refused with 401`, login || (/please sign in/i.test(text) && refused > 0 && !leak), file];
    });
    await step(`${apis.length} data addresses answer 401 without a session: ${apis.map(a => `\`${a.split("?")[0].replace(none, "{id}")}\``).join(", ")}`, async () => {
      const rows = []; for (const a of apis) { const r = await fetch(origin + a, { redirect: "manual" }), t = await r.text(); rows.push([a, r.status, t.includes("AUTHENTICATION_REQUIRED")]); }
      const wrong = rows.filter(r => r[1] !== 401 || !r[2]); return [wrong.length ? wrong.map(r => `${r[0].replace(none, "{id}")} ${r[1]}`).join(", ") : `${rows.length} of ${rows.length} answer 401 AUTHENTICATION_REQUIRED`, !wrong.length];
    });
    await step("A made-up session cookie is refused", async () => { const r = await fetch(origin + "/api/auth/session", { headers: { Cookie: `__Host-weavelink_${origin === ST ? "staff" : "customer"}=${"a".repeat(43)}` } }); return [`${r.status}`, r.status === 401]; });
    await step("The internal addresses `/metrics` and `/.env` are not served", async () => { const s = []; for (const p of ["/metrics", "/.env"]) s.push((await fetch(origin + p, { redirect: "manual" })).status); return [s.join(" and "), s.every(x => x === 404 || x === 403)]; });
    await step("Plain http is sent to https, and the browser is told to stay on https", async () => { const a = await fetch(origin.replace("https", "http") + "/", { redirect: "manual" }), b = await fetch(origin + "/", { redirect: "manual" }), h = b.headers;
      const missing = ["content-security-policy", "x-frame-options", "x-content-type-options", "referrer-policy"].filter(x => !h.get(x)); if (missing.length) notes.push(`The home response does not set ${missing.join(", ")}. No requirement asks for them; they are common hardening.`);
      return [`${a.status} to ${a.headers.get("location")?.split("/")[0]}, Strict-Transport-Security ${h.get("strict-transport-security") ? "set" : "missing"}`, [301, 308].includes(a.status) && !!h.get("strict-transport-security")]; });
    if (stay.length) notes.push(`${stay.map(p => `\`${p}\``).join(", ")} stay on the empty screen while the other screens open sign-in. Nothing is disclosed, but the visitor has to find the sign-in link. QA can decide whether to align them.`);
  });
}
async function speed(id, slug, app, title, origin, paths, page1) {
  await record(id, slug, `${app}/07_performance/latency`, title, { requirement: `[test plan](${root}/docs/testing/test_plan.md) §7, latency profile with one user. No approved target, so times are reported and not judged`, role: "Guest, no account", limits: "Times come from one connection in Viet Nam and include the network. They cannot be compared with the local runs and do not close SC-006." }, async ({ step }) => {
    for (const p of paths) await step(`\`${p}\`: 10 requests, one after another, all answered 200`, async () => {
      const t = []; let ok = 0; for (let i = 0; i < 10; i++) { const a = performance.now(), r = await fetch(origin + p, { headers: { "cache-control": "no-cache" } }); await r.arrayBuffer(); t.push(performance.now() - a); ok += r.status === 200; await sleep(200); }
      const first = t[0], s = [...t].sort((a, b) => a - b), ms = x => `${Math.round(x)} ms`; return [`${ok} of 10 answered 200. First ${ms(first)}, median ${ms((s[4] + s[5]) / 2)}, slowest ${ms(s[9])}`, ok === 10];
    });
    await step(`Browser, three visits of \`${page1}\` with an empty cache: the largest element is painted and layout shift is measured`, async () => {
      const v = []; for (let i = 0; i < 3; i++) { const { page, context } = await open();
        await page.addInitScript(() => { window.__v = { lcp: 0, cls: 0 }; new PerformanceObserver(l => l.getEntries().forEach(e => window.__v.lcp = e.startTime)).observe({ type: "largest-contentful-paint", buffered: true }); new PerformanceObserver(l => l.getEntries().forEach(e => { if (!e.hadRecentInput) window.__v.cls += e.value; })).observe({ type: "layout-shift", buffered: true }); });
        await page.goto(origin + page1); await settle(page); v.push(await page.evaluate(() => window.__v)); await context.close(); }
      return [`Largest paint ${v.map(x => `${(x.lcp / 1000).toFixed(1)} s`).join(", ")}; layout shift ${v.map(x => x.cls.toFixed(3)).join(", ")}`, v.every(x => x.lcp > 0)];
    });
  });
}

const orderRef = /SO-\d{4}-\d+|YC-[0-9a-f]{8}|KH-[0-9a-f]{8}|@(?!weavelink)[a-z-]+\.[a-z]{2,}/i;
if (!signedIn) {
  await record("SF-E2E-001", "guest-browses-to-sign-in", "storefront/03_e2e", "A guest finds a product and is asked to sign in", { requirement: `${spec("S01-home-page")}, ${spec("S14-product-catalog")}, ${spec("S15-product-detail")}, ${spec("S05-customer-login")}`, role: "Guest; 12 Published styles", pre: "Signed out, one new browser session" }, async ({ step, shot, notes }) => {
      const { page, seen, context } = await open(), nav = page.getByRole("navigation", { name: "Main navigation" }), cards = page.locator('main h3 a[href^="/products/"]'); let api, item;
      await step("Home opens with the main navigation, Sign in and Sign up", async () => { const r = await page.goto(SF); await settle(page); return [`${r.status()}, ${await nav.getByRole("link").count()} navigation links`, r.status() === 200 && await nav.isVisible() && await page.getByRole("link", { name: "Sign in" }).first().isVisible() && await page.getByRole("link", { name: "Sign up" }).first().isVisible(), await shot(page, "01_home")]; });
      await step("Catalog in the navigation shows as many products as the catalog data", async () => { api = await (await fetch(`${SF}/api/catalog`)).json(); await nav.getByRole("link", { name: "Catalog" }).click(); await page.waitForURL(/\/catalog/); await cards.first().waitFor(); await settle(page); const n = await cards.count(); return [`${n} cards, ${api.total} in the data`, n === Math.min(api.total, api.pageSize), await shot(page, "02_catalog")]; });
      await step("Sorting by price, low to high, puts the cards in price order", async () => { await page.getByRole("combobox", { name: "Sort by" }).selectOption({ label: "Price: low to high" }); await page.waitForTimeout(2500); await settle(page); const p = await page.locator("main li:has(h3)").evaluateAll(x => x.map(e => Number((e.innerText.match(/([\d.]+)\s*₫\s*\/\s*garment/) ?? [])[1]?.replaceAll(".", ""))).filter(Boolean)); return [p.join(", "), p.length > 1 && p.every((x, i) => !i || p[i - 1] <= x)]; });
      await step("The Headwear category shows only its own styles", async () => { await page.goto(`${SF}/catalog`); await settle(page); const link = page.getByRole("link", { name: /^Headwear/ }), want = Number((await link.innerText()).match(/(\d+)\s*style/)[1]); await link.click(); await page.waitForURL(/cat=/); await page.waitForTimeout(2000); const n = await cards.count(); return [`${n} shown, ${want} announced`, n === want]; });
      await step("The Finder finds a product by its SKU", async () => { item = api.products[0]; await page.goto(`${SF}/catalog`); await settle(page); await page.getByRole("combobox", { name: "Search" }).fill(item.sku); await page.waitForTimeout(2000); const file = await shot(page, "03_finder"); const hit = page.getByRole("option").filter({ hasText: item.sku }); return [`${await hit.count()} suggestion for ${item.sku}`, await hit.count() > 0, file]; });
      await step("The product page shows the name, the SKU price and the photos, and survives a reload", async () => { await page.goto(`${SF}/products/${item.product_id}`); await settle(page); await page.reload(); await settle(page); const price = item.base_unit_price_vnd.toLocaleString("de-DE"), text = await page.locator("main").innerText(); return [`"${await page.locator("h1").innerText()}", ${price} ₫ ${text.includes(price) ? "shown" : "missing"}`, text.includes(price), await shot(page, "04_product")]; });
      await step("Customize asks the guest to sign in and remembers the product", async () => { const go = page.getByRole("link", { name: /customi[sz]e|design/i }).or(page.getByRole("button", { name: /customi[sz]e/i })).first(), label = (await go.innerText()).trim(); await go.click(); await page.waitForURL(/\/login/, { timeout: 15000 }); await settle(page); const back = new URL(page.url()).searchParams.get("return_to") ?? ""; return [`"${label}" opens sign-in, return address ${back.split("?")[0]}`, back.startsWith("/") && back.includes(item.product_id), await shot(page, "05_sign-in")]; });
      await step("An unknown product answers 404 with a way back", async () => { const r = await page.goto(`${SF}/products/${none}`); await settle(page); return [`${r.status()}`, r.status() === 404 && await page.locator('main a[href^="/catalog"]').count() > 0, await shot(page, "06_not-found")]; });
      await step("No page of the journey raised a script error or a server error", async () => { const e = [...seen.errors, ...seen.failed.filter(x => x.startsWith("5"))]; return [e.length ? e.join("; ") : "None", !e.length]; });
      if (seen.stopped.length) notes.push(`The site tried to send ${[...new Set(seen.stopped)].join(", ")}; the browser stopped them.`);
      if (seen.transitions.length) notes.push("The browser logged an animation between two pages that the next click cut short. Nothing is visible to the visitor.");
      await context.close();
    });
  await screens("SF-UI-002", "public-screens-hosted", "storefront", "Public Storefront screens on a computer and a phone", `${spec("S01-home-page")}, ${spec("S14-product-catalog")}, ${spec("S05-customer-login")}, section 8`, SF, [["Home", "/"], ["Catalog", "/catalog"], ["Contact", "/contact"], ["Sign in", "/login"], ["Sign up", "/sign-up"]]);
  await screens("ST-UI-001", "sign-in-screens-hosted", "staff", "Staff sign-in screens on a computer and a phone", `${spec("S08-staff-login")}, section 8`, ST, [["Sign in", "/staff/login"], ["Forgot password", "/staff/forgot-password"]]);
  await access("SF-SEC-001", "signed-out-access-hosted", "storefront", "A signed-out visitor cannot reach customer data", `${spec("S05-customer-login")}, SR-001 of the customer screens`, SF, ["/orders", `/orders/${none}`, "/orders/new?design_id=" + none, "/designs", `/design-requests/${none}`, "/profile", "/notifications"], ["/api/auth/session", "/api/auth/profile", "/api/orders", `/api/orders/${none}`, "/api/designs", "/api/designs/workspace", `/api/design-requests/${none}`, "/api/notifications"], orderRef);
  await access("ST-SEC-002", "signed-out-access-hosted", "staff", "A signed-out visitor cannot reach Staff data", `${spec("S08-staff-login")}, SR-001 of the Staff screens`, ST, ["/", "/admin/orders", `/admin/orders/${none}`, "/admin/pipeline", "/admin/products", "/admin/customers", "/admin/contracts", "/admin/payments", "/admin/analytics", "/admin/production-planning", "/consultant/pipeline", "/consultant/design-workspace", "/system/staff", "/system/logs", "/system/configuration", "/profile", "/notifications"], ["/api/auth/session", "/api/admin/orders", `/api/admin/orders/${none}`, "/api/sales/pipeline", "/api/admin/products", "/api/admin/contracts", "/api/admin/payments", "/api/admin/analytics", "/api/admin/batches", "/api/system/staff", "/api/system/logs", "/api/system/configuration", "/api/notifications"], orderRef);
  await speed("SF-PERF-004", "storefront-hosted-latency", "storefront", "Storefront speed for one visitor", SF, ["/", "/catalog", "/api/catalog", "/login"], "/catalog");
  await speed("ST-PERF-001", "staff-hosted-latency", "staff", "Staff sign-in speed for one visitor", ST, ["/staff/login", "/admin/pipeline"], "/staff/login");
} else {
  const people = [["SF-E2E-002", SF, "Customer"], ["ST-E2E-001", ST, "SalesAdmin"], ["ST-E2E-002", ST, "Sales"]].filter(([id]) => wants(id)).map(([id, origin, role]) => ({ id, origin, role }));
  for (const p of people) {
    p.context = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: "en-US", timezoneId: "Asia/Ho_Chi_Minh" });
    p.tab = await p.context.newPage(); await p.tab.goto(p.origin + (p.origin === SF ? "/login" : "/staff/login"));
    await p.tab.evaluate(role => { const b = document.createElement("div"); b.textContent = `Test window: sign in as ${role}`; b.style.cssText = "position:fixed;left:0;right:0;bottom:0;z-index:99999;padding:14px;background:#b91c1c;color:#fff;font:700 20px sans-serif;text-align:center"; document.body.append(b); }, p.role);
    console.log(`WAITING: ${p.id}, sign in as ${p.role}`);
  }
  const has = async p => { const r = await p.context.request.get(`${p.origin}/api/auth/session`).catch(() => null), j = r?.ok() ? await r.json() : null; return j && (j.capability === p.role || j.roles?.includes(p.role)); };
  for (const end = Date.now() + 25 * 60_000; Date.now() < end && people.some(p => !p.ready); await sleep(4000)) for (const p of people) if (!p.ready && await has(p)) { p.ready = true; console.log(`SIGNED IN: ${p.role}`); await p.tab.goto("about:blank"); }
  for (const p of people) if (!p.ready) console.log(`NOT SIGNED IN as ${p.role}: ${p.id} was not run`);
  const tour = async (id, slug, folder, title, requirement, list) => { const who = people.find(p => p.id === id && p.ready); if (!who) return; const { origin, context, role } = who; await record(id, slug, folder, title, { requirement, role, pre: "The owner signed in by hand in a separate Chrome window", cleanup: ". The only exception is the sign-out at the end", limits: "Screens are opened, not operated: no form was sent. No screenshot is kept, because signed-in screens show names, email addresses and uploaded files. Saving, ordering, paying and approving stay covered by the local cases." }, async ({ step, notes }) => { // no screenshots and no record names: these screens show names, email addresses and uploaded files
    const { page, seen } = await open(1440, context);
    for (const [name, path, open1] of list) await step(`${name} opens with its own content, no sign-in page, no refused or failed request and no script error`, async () => {
      seen.failed.length = seen.errors.length = 0; await page.goto(origin + path); await settle(page);
      if (open1) { const link = page.locator(open1).first(); if (!await link.count()) return ["No record to open for this account", true]; await page.goto(new URL(await link.getAttribute("href"), page.url()).href); await settle(page); }
      await page.getByText(/^Loading/).first().waitFor({ state: "hidden", timeout: 10000 }).catch(() => {});
      const h = (await page.locator("h1").first().innerText().catch(() => "")).replace(/\s+/g, " ").slice(0, 60), wrong = [/\/login/.test(page.url()) && "sign-in page", !h && "no main heading", ...seen.failed, ...seen.errors].filter(Boolean);
      return [wrong.length ? wrong.join("; ") : open1 ? "One record opened" : `"${h}"`, !wrong.length];
    });
    if (seen.stopped.length) notes.push(`The screens tried to send ${[...new Set(seen.stopped)].join(", ")}; the browser stopped them.`);
    await page.close();
  }); };
  await tour("SF-E2E-002", "customer-screens-hosted", "storefront/03_e2e", "A signed-in Customer opens their screens", `${spec("S05-customer-login")}, S11, S25, S34, S35`, [["Catalog", "/catalog"], ["My designs", "/designs"], ["My orders", "/orders"], ["Order detail", "/orders", 'main a[href^="/orders/"]:not([href*="new"]):not([href*="merge"])'], ["Profile", "/profile"], ["Notifications", "/notifications"]]);
  await tour("ST-E2E-001", "sales-admin-screens-hosted", "staff/03_e2e", "A signed-in Sales Admin opens their screens", `${spec("S08-staff-login")}, S16, S27, S39, S41, S46, S47`, [["Pipeline", "/admin/pipeline"], ["Case detail", "/admin/pipeline", 'main a[href*="/admin/pipeline/case/"]'], ["Products", "/admin/products"], ["Customers", "/admin/customers"], ["Customer detail", "/admin/customers", 'main a[href^="/admin/customers/"]'], ["Contracts", "/admin/contracts"], ["Payments", "/admin/payments"], ["Payment detail", "/admin/payments", 'main a[href^="/admin/payments/"]'], ["Analytics", "/admin/analytics"], ["Production planning", "/admin/production-planning"], ["Profile", "/profile"], ["Notifications", "/notifications"]]);
  await tour("ST-E2E-002", "sales-screens-hosted", "staff/03_e2e", "A signed-in Sales employee opens their screens", `${spec("S08-staff-login")}, S28, S36`, [["Pipeline", "/consultant/pipeline"], ["Customers", "/consultant/customers"], ["Products", "/consultant/products"], ["Contracts", "/consultant/contracts"], ["Profile", "/profile"], ["Notifications", "/notifications"]]);
  for (const p of people) if (p.ready) { const r = await p.context.request.post(`${p.origin}/api/auth/logout`, { headers: { Origin: p.origin } }); console.log(`signed out ${p.role}: ${r.status()}, session now ${(await p.context.request.get(`${p.origin}/api/auth/session`)).status()}`); }
  console.log("DONE");
}
await browser.close();
