// SYS-REL-001 (test plan §3 "08_reliability"): every AI service is unreachable. Start both apps with the launch configs
// "storefront-ai-down" and "staff-ai-down" (.claude/launch.json), which point MFG04/MFG05/MFG11 AI addresses to a closed
// local port. PRD §3: "If an AI service is unavailable, the feature shows a safe error and the Must path is unaffected."
//   node tests/reliability/ai-down.mjs <design id> <shot dir>
// No AI call can leave the machine. Writes one synthetic quote (expires by itself); nothing else.
import { chromium } from "@playwright/test";
import { accounts, call, signIn, signOutAll, staff, store } from "../integration/lib.mjs";

const [design, shots] = process.argv.slice(2);
if (!shots) { console.error("Usage: <design id> <shot dir>"); process.exit(2); }
const out = (id, o) => console.log(JSON.stringify({ id, ...o }));
const P = { polo7: "35f37346-e794-57d5-b077-84d35fa8d11f", polo8: "235c792d-1c3a-457a-88a1-547000f234a1" };
// A safe error names no host, port, stack or secret.
const leak = j => /127\.0\.0\.1|ai-down|ECONNREFUSED|fetch failed|stack|at \w+ \(|n8n|webhook|secret/i.test(JSON.stringify(j ?? ""));
const summary = r => ({ status: r.status, code: r.json?.error?.code, message: r.json?.error?.message?.slice(0, 120), leaksDetail: leak(r.json) });
const browser = await chromium.launch();
try {
  // ---------- Storefront AI entry points ----------
  const guestCmp = await call(store, "POST", "/api/catalog/copilot", { body: { mode: "compare", product_ids: [P.polo7, P.polo8], question: "Compare these two polos.", language: "en" } });
  out("AI compare (guest)", summary(guestCmp));
  const customer = await signIn(store, accounts.customer);
  const adv = await call(store, "POST", "/api/catalog/copilot", { cookie: customer, body: { mode: "advisory", question: "Which polo suits a sales team?", language: "en" } });
  out("AI shopping assistant (Customer)", summary(adv));
  // A small real PNG for background removal and try-on.
  // 1024 × 1024 is one of the sizes the design tool prepares for background removal (design-segmentation.ts).
  const pg = await browser.newPage({ viewport: { width: 1024, height: 1024 } }); await pg.setContent('<body style="margin:0;background:#fff"><div style="margin:312px;width:400px;height:400px;background:#c0392b"></div></body>'); const png = await pg.screenshot(); await pg.close();
  const seg = await fetch(`${store}/api/designs/segment`, { method: "POST", headers: { Origin: store, Cookie: customer, "Content-Type": "image/png" }, body: png });
  out("Background removal", { status: seg.status, ...(await seg.json().then(j => ({ code: j.error?.code, message: j.error?.message?.slice(0, 120), leaksDetail: leak(j) })).catch(() => ({ body: "not JSON" }))) });
  const tryon = await call(store, "POST", "/api/designs/try-on", { cookie: customer, body: { consent: true, revision: 1, person_base64: png.toString("base64"), garment_base64: png.toString("base64") } });
  out("Personal try-on", summary(tryon));
  // ---------- Storefront Must path without AI ----------
  const catalog = await call(store, "GET", "/api/catalog?page=1");
  const detail = await fetch(`${store}/products/${P.polo7}`);
  const form = (await call(store, "GET", `/api/orders/new?design_id=${design}`, { cookie: customer })).json?.design, last = form?.last_order_details ?? {};
  const q = await call(store, "POST", "/api/orders/quote", { cookie: customer, key: crypto.randomUUID(), body: { design_id: design, recipient_name: last.recipient_name || "Nguyễn Văn An", phone: last.phone || "0900000000", address_line: last.address_line || "1 Đường Mẫu", ward: "Phường Sài Gòn", province: "Thành phố Hồ Chí Minh", country: "VN", contact_phone: "0900000000", contact_email: "buyer@example.com", buyer_legal_name: last.buyer_legal_name || "Khách hàng mẫu", billing_address: last.billing_address || "1 Đường Mẫu", signer_position: "Giám đốc", buyer_type: "BusinessBuyer", buyer_tax_id: last.buyer_tax_id || "0000000000", size_quantities: Object.fromEntries((form?.sizes ?? ["M"]).map((s, i) => [s, i === 1 ? 50 : 0])) } });
  out("Must path (Storefront)", { catalog: catalog.status, products: catalog.json?.products?.length, productPage: detail.status, orderForm: form ? 200 : "missing", quote: q.status });
  // UI: the assistant panel and the design tool's background removal show a safe message; the page keeps working.
  const [n, ...v] = customer.split("=");
  const c = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  await c.addCookies([{ name: n, value: v.join("="), url: store.replace("http:", "https:"), secure: true, httpOnly: true, sameSite: "Lax" }]);
  const p = await c.newPage();
  await p.goto(`${store}/catalog`, { waitUntil: "load" }); await p.waitForTimeout(3000);
  await p.getByRole("button", { name: /Dony AI/i }).first().click(); await p.waitForTimeout(800);
  // The panel first loads saved chats from the app's own database (no AI); wait for that, then ask.
  await p.getByRole("dialog").getByText(/Loading your chat/).waitFor({ state: "detached", timeout: 20000 }).catch(() => {});
  const box = p.getByPlaceholder(/Ask about|Hỏi về/i).first();
  const asked = await box.count();
  if (asked) { await box.fill("Which polo suits a sales team?"); await box.press("Enter"); await p.waitForTimeout(8000); }
  out("AI panel input", { found: asked });
  out("AI panel (UI)", { panel: await p.getByRole("dialog").count(), text: (await p.getByRole("dialog").innerText().catch(() => "")).replace(/\s+/g, " ").slice(-260), questionKept: (await box.inputValue().catch(() => "")) === "Which polo suits a sales team?", leaksDetail: leak(await p.getByRole("dialog").innerText().catch(() => "")), catalogCards: await p.locator("main a[href^='/products/']").count() });
  await p.screenshot({ path: `${shots}/storefront-ai-panel.jpg`, type: "jpeg", quality: 60 });
  await c.close();
  // ---------- Staff S47 ----------
  const admin = await signIn(staff, accounts.salesAdmin);
  const report = await call(staff, "GET", "/api/admin/analytics", { cookie: admin });
  const explain = report.json?.result_id ? await call(staff, "POST", "/api/admin/analytics/explain", { cookie: admin, body: { result_id: report.json.result_id, question: "Why did revenue change?" } }) : null;
  out("S47 report and AI explanation", { report: report.status, hasMetrics: !!report.json?.metrics, explain: explain && summary(explain) });
  const [an, ...av] = admin.split("=");
  const sc = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  await sc.addCookies([{ name: an, value: av.join("="), url: staff.replace("http:", "https:"), secure: true, httpOnly: true, sameSite: "Lax" }]);
  const sp = await sc.newPage(); await sp.goto(`${staff}/admin/analytics`, { waitUntil: "load" }); await sp.waitForTimeout(4000);
  out("S47 page (UI)", { heading: await sp.locator("main h1").first().innerText().catch(() => "?"), charts: await sp.locator("main svg[role=img]").count() });
  await sc.close();
} finally { await browser.close(); await signOutAll(); }
