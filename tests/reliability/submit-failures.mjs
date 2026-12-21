// SF-REL-002 (test plan §3 "08_reliability"): the connection drops, the server fails, or the answer is lost while the demo
// Customer places an order (S33) or submits a design request (S24); then the user retries or double-clicks.
// Expected (§8 of S24/S30/S33): a visible error and no false success, input kept, the button disabled while pending,
// and exactly one order or request in the end.
//   node tests/reliability/submit-failures.mjs <design id> <product id> <shot dir>
// Writes, all synthetic and reported line by line: two quotes, the orders and requests the app accepts (each cancelled at
// the end through the Customer's own cancel action). Never prints cookies or passwords.
import { chromium } from "@playwright/test";
import { accounts, call, signIn, signOutAll, store } from "../integration/lib.mjs";

const [design, product, shots] = process.argv.slice(2);
if (!shots) { console.error("Usage: <design id> <product id> <shot dir>"); process.exit(2); }
const out = (id, o) => console.log(JSON.stringify({ id, ...o }));
const browser = await chromium.launch();
const reader = await signIn(store, accounts.customer);
const orderCount = async () => (await call(store, "GET", "/api/orders?page=1", { cookie: reader })).json?.total;
const created = { orders: new Set(), requests: new Set() };
const quote = async () => {
  const form = (await call(store, "GET", `/api/orders/new?design_id=${design}`, { cookie: reader })).json?.design, last = form?.last_order_details ?? {};
  const body = { design_id: design, recipient_name: last.recipient_name || "Nguyễn Văn An", phone: last.phone || "0900000000", address_line: last.address_line || "1 Đường Mẫu", ward: "Phường Sài Gòn", province: "Thành phố Hồ Chí Minh", country: "VN", contact_phone: "0900000000", contact_email: "buyer@example.com", buyer_legal_name: last.buyer_legal_name || "Khách hàng mẫu", billing_address: last.billing_address || "1 Đường Mẫu", signer_position: "Giám đốc", buyer_type: "BusinessBuyer", buyer_tax_id: last.buyer_tax_id || "0000000000", size_quantities: Object.fromEntries((form?.sizes ?? ["M"]).map((s, i) => [s, i === 1 ? 50 : 0])) };
  return (await call(store, "POST", "/api/orders/quote", { cookie: reader, body, key: crypto.randomUUID() })).json?.quote_id;
};
const page = async () => {
  const [name, ...v] = reader.split("=");
  const c = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  await c.addCookies([{ name, value: v.join("="), url: store.replace("http:", "https:"), secure: true, httpOnly: true, sameSite: "Lax" }]);
  return c.newPage();
};
const seen = p => p.evaluate(() => ({ alerts: [...document.querySelectorAll("[role=alert],[role=status],[aria-live]")].map(e => e.innerText.trim().replace(/\s+/g, " ").slice(0, 160)).filter(Boolean), path: location.pathname }));
// Route helpers for one POST path: drop it before the server, answer 500 without the server, or let the server act and lose the answer.
const failNext = async (p, path, mode) => {
  let used = false;
  await p.route(`**${path}`, async route => {
    if (route.request().method() !== "POST" || used) return route.fallback();
    used = true;
    if (mode === "offline") return route.abort("internetdisconnected");
    if (mode === "500") return route.fulfill({ status: 500, contentType: "application/json", body: JSON.stringify({ error: { code: "INTERNAL", message: "Simulated server error", field_errors: {}, request_id: "simulated" } }) });
    const r = await route.fetch(); const j = await r.json().catch(() => ({}));
    if (j.order_id) created.orders.add(j.order_id); if (j.request_id ?? j.design_request_id) created.requests.add(j.request_id ?? j.design_request_id);
    out("lost answer (server side)", { status: r.status(), order: j.order_number ?? null, request: !!(j.request_id ?? j.design_request_id) });
    return route.abort("connectionreset");
  }, { times: 1 });
};
const posts = (p, path) => { const list = []; p.on("request", r => { if (r.method() === "POST" && new URL(r.url()).pathname === path) list.push(r); }); return list; };
try {
  // ---------- S33 Place order ----------
  {
    const p = await page(), sent = posts(p, "/api/orders"), before = await orderCount();
    p.on("response", async r => { if (r.request().method() === "POST" && new URL(r.url()).pathname === "/api/orders") { const j = await r.json().catch(() => ({})); if (j.order_id) created.orders.add(j.order_id); } });
    const q = await quote(); await p.goto(`${store}/orders/summary?quote_id=${q}`, { waitUntil: "load" }); await p.waitForTimeout(3000);
    const place = p.getByRole("button", { name: /place order/i });
    for (const mode of ["offline", "500", "lost"]) {
      await failNext(p, "/api/orders", mode); await place.click(); await p.waitForTimeout(3000);
      out(`S33 ${mode}`, { ...(await seen(p)), buttonEnabled: await place.isEnabled().catch(() => null), orders: (await orderCount()) - before });
      await p.screenshot({ path: `${shots}/s33-${mode}.jpg`, type: "jpeg", quality: 60, fullPage: true });
    }
    await place.click(); await p.waitForTimeout(4000);
    out("S33 retry after lost answer", { ...(await seen(p)), orders: (await orderCount()) - before, posts: sent.length });
    await p.screenshot({ path: `${shots}/s33-retry.jpg`, type: "jpeg", quality: 60, fullPage: true });
    await p.context().close();
  }
  {
    // Slow server and a double click: the button must be disabled while pending; one order in the end.
    const p = await page(), sent = posts(p, "/api/orders"), before = await orderCount();
    p.on("response", async r => { if (r.request().method() === "POST" && new URL(r.url()).pathname === "/api/orders") { const j = await r.json().catch(() => ({})); if (j.order_id) created.orders.add(j.order_id); } });
    const q = await quote(); await p.goto(`${store}/orders/summary?quote_id=${q}`, { waitUntil: "load" }); await p.waitForTimeout(3000);
    await p.route("**/api/orders", async route => { if (route.request().method() !== "POST") return route.continue(); await new Promise(r => setTimeout(r, 3000)); return route.continue(); });
    const place = p.getByRole("button", { name: /place order/i });
    await place.dblclick(); await p.waitForTimeout(500);
    const pending = { text: (await p.locator("button.order-primary").innerText().catch(() => "?")).trim(), disabled: await p.locator("button.order-primary").isDisabled().catch(() => null) };
    await place.click({ timeout: 1000 }).catch(() => {}); await p.waitForTimeout(6000);
    out("S33 slow + double click", { pending, posts: sent.length, orders: (await orderCount()) - before, ...(await seen(p)) });
    await p.context().close();
  }
  // ---------- S24 design request ----------
  const fill = async p => {
    await p.goto(`${store}/design-requests/new?product_id=${product}`, { waitUntil: "load" }); await p.waitForTimeout(3000);
    await p.evaluate(() => {
      for (const s of document.querySelectorAll("form select[required]")) { const o = [...s.options].find(x => x.value); if (o) { s.value = o.value; s.dispatchEvent(new Event("change", { bubbles: true })); } }
      for (const i of document.querySelectorAll("form input[required]:not([type=file]):not([type=checkbox]), form textarea[required]")) { const set = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(i), "value").set; set.call(i, i.type === "tel" ? "0900000000" : "Reliability check, synthetic request for testing (SF-REL-002)."); i.dispatchEvent(new Event("input", { bubbles: true })); }
    });
  };
  const kept = p => p.evaluate(() => [...document.querySelectorAll("form textarea")].some(t => t.value.includes("SF-REL-002")));
  {
    const p = await page(), sent = posts(p, "/api/design-requests");
    p.on("response", async r => { if (r.request().method() === "POST" && new URL(r.url()).pathname === "/api/design-requests") { const j = await r.json().catch(() => ({})); const id = j.request_id ?? j.design_request_id ?? j.request?.request_id; if (id) created.requests.add(id); } });
    await fill(p); const submit = p.getByRole("button", { name: /submit request/i });
    for (const mode of ["offline", "500", "lost"]) {
      await failNext(p, "/api/design-requests", mode); await submit.click(); await p.waitForTimeout(3000);
      out(`S24 ${mode}`, { ...(await seen(p)), inputKept: await kept(p), buttonEnabled: await submit.isEnabled().catch(() => null) });
      await p.screenshot({ path: `${shots}/s24-${mode}.jpg`, type: "jpeg", quality: 60, fullPage: true });
    }
    await submit.click(); await p.waitForTimeout(4000);
    const keys = sent.map(r => r.headers()["idempotency-key"]);
    out("S24 retry after lost answer", { ...(await seen(p)), posts: sent.length, sameKeyEveryTime: new Set(keys).size === 1, requestsCreated: created.requests.size });
    await p.screenshot({ path: `${shots}/s24-retry.jpg`, type: "jpeg", quality: 60, fullPage: true });
    await p.context().close();
  }
  {
    const p = await page(), sent = posts(p, "/api/design-requests");
    p.on("response", async r => { if (r.request().method() === "POST" && new URL(r.url()).pathname === "/api/design-requests") { const j = await r.json().catch(() => ({})); const id = j.request_id ?? j.design_request_id ?? j.request?.request_id; if (id) created.requests.add(id); } });
    await fill(p);
    await p.route("**/api/design-requests", async route => { if (route.request().method() !== "POST") return route.continue(); await new Promise(r => setTimeout(r, 3000)); return route.continue(); });
    const submit = p.getByRole("button", { name: /submit request/i });
    await submit.dblclick(); await p.waitForTimeout(500);
    const pending = { disabled: await submit.isDisabled().catch(() => null) };
    await p.waitForTimeout(6000);
    out("S24 slow + double click", { pending, posts: sent.length, requestsCreated: created.requests.size, ...(await seen(p)) });
    await p.context().close();
  }
} finally {
  // Cleanup through the Customer's own cancel actions.
  for (const id of created.orders) {
    const o = (await call(store, "GET", `/api/orders/${id}`, { cookie: reader })).json?.order;
    const r = o && o.status !== "Cancelled" ? await call(store, "POST", `/api/orders/${id}/actions`, { cookie: reader, key: crypto.randomUUID(), body: { action: "cancel", expected_version: Number(o.version), reason: "SF-REL-002 reliability check" } }) : null;
    out("cleanup order", { order: o?.order_number, cancel: r?.status ?? "not needed", status: r?.json?.status ?? o?.status });
  }
  for (const id of created.requests) {
    const d = (await call(store, "GET", `/api/design-requests/${id}`, { cookie: reader })).json;
    const v = d?.version ?? d?.request?.version;
    const r = await call(store, "POST", `/api/design-requests/${id}/cancel`, { cookie: reader, key: crypto.randomUUID(), body: { expected_version: Number(v) } });
    out("cleanup request", { cancel: r.status, status: r.json?.status ?? r.json?.error?.code });
  }
  await browser.close(); await signOutAll();
}
