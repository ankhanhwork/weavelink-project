// SF-REL-001 and ST-REL-001 (test plan §3 "08_reliability"): the session ends (signed out from another tab) while a form
// is open; the user then submits. Expected: 401, nothing written, a clear message, and a way back after signing in.
//   node tests/reliability/session-revoked.mjs storefront <design id> <product id> <shot dir>
//   node tests/reliability/session-revoked.mjs staff <consultation id> <shot dir> <case id (request or order of that lead)>
// Writes only if the app wrongly accepts the submit; the script then reports it and the run records the cleanup.
// Never prints cookies or passwords; the demo passwords are typed into the local sign-in form from .env.
import { chromium } from "@playwright/test";
import { accounts, call, signIn, signOutAll, staff, store } from "../integration/lib.mjs";

const [app, ...rest] = process.argv.slice(2);
const out = (id, o) => console.log(JSON.stringify({ id, ...o }));
const browser = await chromium.launch();
const context = async (origin, who, width = 1440) => {
  const cookie = await signIn(origin, accounts[who]); const [name, ...v] = cookie.split("=");
  const c = await browser.newContext({ viewport: { width, height: width < 768 ? 800 : 900 } });
  await c.addCookies([{ name, value: v.join("="), url: origin.replace("http:", "https:"), secure: true, httpOnly: true, sameSite: "Lax" }]);
  return { c, cookie };
};
// The other tab: sign out with the same session; the browser keeps its now-revoked cookie.
const revoke = async (origin, cookie) => (await call(origin, "POST", "/api/auth/logout", { cookie })).status;
const watch = page => { const seen = []; page.on("response", r => { const u = new URL(r.url()); if (u.pathname.startsWith("/api/") && r.request().method() !== "GET") seen.push(`${r.request().method()} ${u.pathname} ${r.status()}`); }); return seen; };
const screen = page => page.evaluate(() => ({ alerts: [...document.querySelectorAll("[role=alert],[role=status],[aria-live]")].map(e => e.innerText.trim().replace(/\s+/g, " ").slice(0, 140)).filter(Boolean), signInLink: [...document.querySelectorAll("a")].filter(a => /sign in|đăng nhập|login/i.test(a.innerText + a.getAttribute("href"))).map(a => a.getAttribute("href")).slice(0, 3) }));
try {
  if (app === "storefront") {
    const [design, product, shots] = rest;
    // Fresh session for reading counts before and after.
    const reader = await signIn(store, accounts.customer);
    const counts = async () => ({ orders: (await call(store, "GET", "/api/orders?page=1", { cookie: reader })).json?.total ?? null, designs: ((await call(store, "GET", "/api/designs", { cookie: reader })).json?.items ?? []).length });
    // 1. Design request form (S24).
    {
      const { c, cookie } = await context(store, "customer");
      const page = await c.newPage(); const posts = watch(page);
      await page.goto(`${store}/design-requests/new?product_id=${product}`, { waitUntil: "load" }); await page.waitForTimeout(3000);
      const filled = await page.evaluate(() => {
        const done = [];
        for (const s of document.querySelectorAll("form select[required]")) { const o = [...s.options].find(x => x.value); if (o) { s.value = o.value; s.dispatchEvent(new Event("change", { bubbles: true })); done.push("select"); } }
        for (const i of document.querySelectorAll("form input[required]:not([type=file]):not([type=checkbox]), form textarea[required]")) {
          const set = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(i), "value").set;
          set.call(i, i.type === "number" ? "50" : i.type === "date" ? new Date(Date.now() + 30 * 864e5).toISOString().slice(0, 10) : "Session expiry check, synthetic request for testing.");
          i.dispatchEvent(new Event("input", { bubbles: true })); done.push(i.type || i.tagName);
        }
        return done;
      });
      out("S24 before", { filled, revokeStatus: await revoke(store, cookie) });
      await page.getByRole("button", { name: /submit request/i }).click(); await page.waitForTimeout(3000);
      out("S24 after submit", { url: new URL(page.url()).pathname, posts: posts.splice(0), ...(await screen(page)), inputKept: await page.evaluate(() => [...document.querySelectorAll("form textarea, form input[type=text]")].some(i => i.value.includes("Session expiry check"))) });
      await page.screenshot({ path: `${shots}/s24-after-submit.jpg`, type: "jpeg", quality: 60, fullPage: true });
      // Sign in again from where the app sends the user, and see where it lands.
      const link = page.locator("a[href*='login']:visible").first(), visible = await link.count();
      out("S24 visible sign-in link", { visible, header: await page.evaluate(() => document.querySelector("header")?.innerText.replace(/\s+/g, " ").slice(0, 120)) });
      if (visible) { await link.click(); await page.waitForURL(/login/, { timeout: 10000 }).catch(() => {}); }
      else await page.goto(`${store}/login?return_to=${encodeURIComponent(`/design-requests/new?product_id=${product}`)}`);
      const loginUrl = new URL(page.url()); out("S24 sign-in page", { path: loginUrl.pathname, return_to: loginUrl.searchParams.get("return_to") ?? loginUrl.searchParams.get("next") });
      await page.getByLabel("Email address").fill(accounts.customer[0]); await page.getByLabel("Password", { exact: true }).fill(accounts.customer[1]);
      await page.getByRole("button", { name: "Sign in", exact: true }).click(); await page.waitForTimeout(4000);
      out("S24 after sign-in", { landed: new URL(page.url()).pathname + new URL(page.url()).search.replace(/[0-9a-f-]{36}/g, "<id>"), inputKept: await page.evaluate(() => [...document.querySelectorAll("form textarea, form input[type=text]")].some(i => i.value.includes("Session expiry check"))) });
      await call(store, "POST", "/api/auth/logout", { cookie: (await c.cookies()).map(k => `${k.name}=${k.value}`).find(k => k.startsWith("__Host-")) });
      await c.close();
    }
    // 2. Order summary (S33): place an order from a fresh quote after the session ended.
    {
      const before = await counts();
      const { c, cookie } = await context(store, "customer");
      const form = (await call(store, "GET", `/api/orders/new?design_id=${design}`, { cookie })).json?.design, last = form?.last_order_details ?? {};
      const body = { design_id: design, recipient_name: last.recipient_name || "Nguyễn Văn An", phone: last.phone || "0900000000", address_line: last.address_line || "1 Đường Mẫu", ward: "Phường Sài Gòn", province: "Thành phố Hồ Chí Minh", country: "VN", contact_phone: "0900000000", contact_email: "buyer@example.com", buyer_legal_name: last.buyer_legal_name || "Khách hàng mẫu", billing_address: last.billing_address || "1 Đường Mẫu", signer_position: "Giám đốc", buyer_type: "BusinessBuyer", buyer_tax_id: last.buyer_tax_id || "0000000000", size_quantities: Object.fromEntries((form?.sizes ?? ["M"]).map((s, i) => [s, i === 1 ? 50 : 0])) };
      const q = await call(store, "POST", "/api/orders/quote", { cookie, body, key: crypto.randomUUID() });
      const page = await c.newPage(); const posts = watch(page);
      await page.goto(`${store}/orders/summary?quote_id=${q.json?.quote_id}`, { waitUntil: "load" }); await page.waitForTimeout(3000);
      out("S33 before", { quote: q.status, revokeStatus: await revoke(store, cookie) });
      await page.getByRole("button", { name: /place order/i }).click(); await page.waitForTimeout(3000);
      out("S33 after submit", { url: new URL(page.url()).pathname, posts: posts.splice(0), ...(await screen(page)) });
      await page.screenshot({ path: `${shots}/s33-after-submit.jpg`, type: "jpeg", quality: 60, fullPage: true });
      out("S33 data", { before, after: await counts() });
      await c.close();
    }
  } else if (app === "staff") {
    const [consultation, shots] = rest;
    const reader = await signIn(staff, accounts.salesAdmin);
    const version = async () => { const r = await call(staff, "GET", "/api/sales/pipeline", { cookie: reader }); const arr = Object.values(r.json ?? {}).find(Array.isArray) ?? r.json; const l = arr.find(x => x.consultation_id === consultation); return l ? { version: l.version, stage: l.pipeline_stage } : null; };
    const before = await version();
    // Find a case page for this lead: its latest request or order (the board links cases by those ids).
    const { c, cookie } = await context(staff, "salesAdmin");
    const page = await c.newPage(); const posts = watch(page);
    await page.goto(`${staff}/admin/pipeline/case/${rest[2]}`, { waitUntil: "load" }); await page.waitForTimeout(3500);
    // "Edit lead" sits in the folded "Lead profile" card beside the case.
    const edit = page.getByRole("button", { name: "Edit lead", exact: true }).first();
    const fold = page.locator("summary", { hasText: "Lead profile" }).first();
    if (await fold.count() && !(await edit.isVisible().catch(() => false))) { await fold.click(); await page.waitForTimeout(600); }
    const hasEdit = await edit.count(); if (hasEdit) { await edit.click(); await page.waitForTimeout(800); }
    out("Edit lead before", { hasEdit, before, revokeStatus: await revoke(staff, cookie) });
    if (hasEdit) { await page.getByRole("button", { name: /^save/i }).first().click(); await page.waitForTimeout(3000); }
    out("Edit lead after save", { url: new URL(page.url()).pathname, posts: posts.splice(0), ...(await screen(page)), editFormStillOpen: await page.getByLabel(/Requirement summary/).count() });
    await page.screenshot({ path: `${shots}/edit-lead-after-save.jpg`, type: "jpeg", quality: 60 });
    // A refresh after the session ended (the board refreshes every 15 s): does the page tell the user?
    await page.waitForTimeout(16000);
    out("Edit lead after refresh", { url: new URL(page.url()).pathname + new URL(page.url()).search.replace(/[0-9a-f-]{36}/g, "<id>"), ...(await screen(page)) });
    out("Lead data", { before, after: await version() });
    await c.close();
  }
} finally { await browser.close(); await signOutAll(); }
