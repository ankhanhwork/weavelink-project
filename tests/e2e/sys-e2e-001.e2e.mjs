// SYS-E2E-001 · Cancellation and refund across both sites in the browser (MFG-06, MFG-07; S35, S37, S40, S41).
// Owner approval 2026-12-18: pays simulated deposits for the UAT Customer, whose own lead becomes Closed Won. The demo Customer is not used.
//   RUN_DIR=docs/testing/test_evidence/staff/03_e2e/SYS-E2E-001_cancellation-refund/run-NNN_YYYY-MM-DD npx playwright test -c tests/e2e/playwright.config.mjs sys-e2e-001
// Reuses the design of the UAT Customer's latest order (ST-SEC-001 creates one) and opens a lead with a design request when none is open.
import { writeFileSync } from "node:fs";
import { expect, test } from "@playwright/test";
import { Run, accounts, call, code, signIn as apiSignIn, signOutAll, staff, store } from "../integration/lib.mjs";

const dir = process.env.RUN_DIR;
test.skip(!dir, "Set RUN_DIR to a new evidence folder; this journey writes to the shared database.");
test.use({ trace: "off", screenshot: "off" }); // a trace would store the typed test passwords

const spec = p => `../../../../../../../docs/spec/${p}`, uid = () => crypto.randomUUID(), vnd = n => Number(n).toLocaleString("en-US"), digits = t => t.replace(/\D/g, "");

test("SYS-E2E-001 cancellation and refund", async ({ browser }) => {
  test.setTimeout(420_000);
  const wait = expect.configure({ timeout: 30_000 });
  const run = new Run({ id: "SYS-E2E-001", title: "Cancellation and refund across both sites", app: "Storefront and Staff (shared)", script: "tests/e2e/sys-e2e-001.e2e.mjs", method: "03_e2e", revision: "2026-12-18",
    command: "`RUN_DIR=<this run folder> npx playwright test -c tests/e2e/playwright.config.mjs sys-e2e-001`",
    requirement: `[MFG-06](${spec("specs/spec-MFG-06.md")}) BR-006, BR-013 and US-5; [MFG-07](${spec("specs/spec-MFG-07.md")}) US-2; [MFG-09](${spec("specs/spec-MFG-09.md")}) BR-001; [S27](${spec("screens/S27-admin-sales-pipeline.md")}) TR-05; [S35](${spec("screens/S35-customer-order-detail.md")}); [S37](${spec("screens/S37-staff-order-detail.md")}). Full-system rules: the MVP rule BR-019 (no cancellation after the deposit) does not apply to this build`,
    dataset: "UAT Customer (`customer@dony.com`) and demo Sales Admin in separate browser sessions; SALES-B (`demo.user02`) through the API for one refusal",
    preconditions: `Both local apps running. The Customer has an earlier order whose design is still orderable. Chromium ${browser.version()}, 1440 × 900, English interface. Orders are created, contracted and signed through the same local APIs; payment, cancellation and refund are done on screen`,
    cleanup: "ORDER-P and ORDER-L end Cancelled with every captured deposit refunded (simulated). Their contracts are Voided. The Customer's lead ends Closed Won and stays so, as TR-05 requires. Nothing is deleted. Sessions signed out.",
    limits: "- Writes to the shared class database, all synthetic: two orders with contracts and PDFs, a design request with its lead when none was open, three deposit attempts, three refunds, and the related events and notices. No bank or VNPay is contacted.\n- A refusal to cancel from InProduction onward is not run here, because it would leave an order in production. C3-11 covers it.\n- Desktop Chromium only." });
  const shots = [], contexts = [];
  const open = async () => { const c = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: "en-US", timezoneId: "Asia/Ho_Chi_Minh" }); contexts.push(c); const p = await c.newPage(); p.setDefaultTimeout(30_000); return p; };
  const shot = async (page, name) => { const file = `${String(shots.length + 1).padStart(2, "0")}_${name}.png`; shots.push([file, await page.screenshot()]); return `[${file}](${file})`; };
  // A step returns [observed, pass]: a mismatch is recorded and the journey goes on; a thrown error (a broken page) ends it.
  const step = async (expected, page, name, fn) => { await test.step(expected, async () => {
    try { const [observed, pass = true] = await fn(); run.step(expected, observed, pass, name ? await shot(page, name) : undefined); }
    catch (e) { run.step(expected, String(e.message).replace(/\u001b\[[0-9;]*m/g, "").split("\n").slice(0, 3).join(" ").replaceAll("|", "/").slice(0, 400), false, await shot(page, "failure")); throw e; } }); };
  const signIn = async (page, [email, password]) => { await page.getByLabel("Email address").fill(email); await page.getByLabel("Password", { exact: true }).fill(password); await page.getByRole("button", { name: "Sign in", exact: true }).click(); await wait(page).not.toHaveURL(/login/); };

  const customer = await open(), admin = await open(), salesB = await apiSignIn(staff, accounts.salesB), openOrders = new Set();
  const api = async (page, origin, method, path, data) => { const r = await page.request.fetch(`${origin}${path}`, { method, headers: { Origin: origin, "Idempotency-Key": uid() }, ...(data ? { data } : {}) }); return { status: r.status(), json: await r.json().catch(() => null) }; };
  const shop = (method, path, data) => api(customer, store, method, path, data), desk = (method, path, data) => api(admin, staff, method, path, data);
  const mine = async id => (await shop("GET", `/api/orders/${id}`)).json, theirs = async id => (await desk("GET", `/api/admin/orders/${id}`)).json;
  const staffAct = async (id, body) => desk("POST", `/api/admin/orders/${id}/actions`, { expected_version: Number((await theirs(id)).order.version), ...body });
  const ok = (r, what) => { if (r.status >= 300) throw new Error(`${what}: ${code(r)}`); return r.json; };
  const money = async id => { const d = await theirs(id), sum = (xs, s) => xs.filter(x => x.status === s).reduce((n, x) => n + Number(x.amount_vnd), 0); return { captured: sum(d.payments, "Succeeded"), refunded: sum(d.refunds, "Succeeded"), payments: d.payments.map(p => p.status).sort().join(), refunds: d.refunds.map(r => r.status).sort().join(), contract: d.contracts[0]?.status, status: d.order.status, from: d.order.cancelled_from_status }; };
  const casePage = async id => { await admin.goto(`${staff}/admin/pipeline/case/${id}?by=order`); await wait(admin.locator(".case-head h1")).toHaveText(/^SO-/); await admin.locator("summary", { hasText: /^Payment$/ }).click(); };
  const refundRows = () => admin.locator(".staff-order-refund"), ledger = () => customer.locator(".order-ledger li");

  let design, lead, request, P, L, deposit;
  // An order of the smallest quantity without a sample, taken to a signed contract.
  const signedOrder = async () => {
    const form = ok(await shop("GET", `/api/orders/new?design_id=${design}`), "order form").design;
    const q = ok(await shop("POST", "/api/orders/quote", { design_id: design, buyer_type: "BusinessBuyer", buyer_legal_name: "Công ty Mẫu", buyer_tax_id: "0000000000", billing_address: "1 Đường Mẫu", recipient_name: "Người nhận mẫu", phone: "0900000000", address_line: "1 Đường Mẫu", ward: "Phường Sài Gòn", province: "Thành phố Hồ Chí Minh", country: "VN", contact_phone: "0900000000", contact_email: "buyer@example.com", signer_position: "Giám đốc", size_quantities: Object.fromEntries(form.sizes.map((s, i) => [s, i === 1 ? form.min_order_quantity : 0])) }), "quote");
    const o = ok(await shop("POST", "/api/orders", { quote_id: q.quote_id }), "order"); openOrders.add(o.order_id);
    ok(await shop("POST", `/api/orders/${o.order_id}/actions`, { action: "approve-digital" }), "approve design");
    const t = (await theirs(o.order_id)).templates.find(x => x.language === "vi" && !/cá nhân/i.test(x.name));
    ok(await staffAct(o.order_id, { action: "generate-contract", template_id: t.template_id, template_version: Number(t.active_version) }), "contract");
    const c = (await mine(o.order_id)).contract, who = (await shop("GET", "/api/auth/session")).json.full_name, bound = { consent: true, typed_full_name: who, contract_id: c.contract_id, content_sha256: c.content_sha256 };
    const { signing_challenge } = ok(await shop("POST", `/api/orders/${o.order_id}/signing-challenge`, { ...bound, password: accounts.customerB[1] }), "signing code");
    const s = ok(await shop("POST", `/api/orders/${o.order_id}/actions`, { action: "sign-contract", ...bound, signing_challenge }), "signature");
    return { id: o.order_id, number: o.order_number, total: Number(o.total_vnd), deposit: s.deposit_due_vnd, status: s.order_status };
  };

  try {
    await step("Customer and Sales Admin sign in. ORDER-P: 10 garments, contract signed → AwaitingDeposit with a 50% deposit due", customer, "awaiting-deposit", async () => {
      await customer.goto(`${store}/login`); await signIn(customer, accounts.customerB); await admin.goto(`${staff}/staff/login`); await signIn(admin, accounts.salesAdmin);
      const me = (await shop("GET", "/api/auth/session")).json, last = (await shop("GET", "/api/orders")).json.orders[0];
      design = (await mine(last.order_id)).order.design_id;
      lead = (await desk("GET", "/api/sales/pipeline?page_size=100")).json.leads.find(l => l.customer_id === me.user_id && !l.pipeline_stage.startsWith("CLOSED_"));
      if (!lead) {
        const product = (await customer.request.get(`${store}/api/catalog?page_size=100`).then(r => r.json())).products.find(p => p.category === "Polo");
        request = ok(await shop("POST", "/api/design-requests", { buyer_type: "BusinessBuyer", product_id: product.product_id, requirements: "In logo một màu lên ngực trái, 40 áo polo (SYS-E2E-001)." }), "request").request_id;
        lead = (await desk("GET", "/api/sales/pipeline?page_size=100")).json.leads.find(l => l.customer_id === me.user_id && !l.pipeline_stage.startsWith("CLOSED_"));
      }
      P = await signedOrder(); deposit = Math.floor(P.total * 0.5);
      await customer.goto(`${store}/orders/${P.id}`); await wait(customer.getByText("Pay your deposit")).toBeVisible();
      return [`${P.number} ${P.status}, total ${vnd(P.total)}, deposit ${vnd(P.deposit)} (expected ${vnd(deposit)}); open lead at ${lead?.pipeline_stage}`, P.status === "AwaitingDeposit" && P.deposit === deposit && !!lead];
    });
    await step("A failed deposit payment takes no money: the order stays AwaitingDeposit, the lead is not won, and a retry is offered", customer, "deposit-failed", async () => {
      await customer.goto(`${store}/orders/${P.id}/payment?purpose=DEPOSIT`); await customer.getByRole("button", { name: "Start demo payment" }).click(); await customer.getByRole("button", { name: "Simulate failure" }).click();
      await wait(customer.getByRole("button", { name: "Retry demo payment" })).toBeVisible(); const m = await money(P.id), l = (await desk("GET", `/api/sales/pipeline/${lead.consultation_id}`)).json.lead;
      return [`${m.status}; captured ${vnd(m.captured)}; attempts ${m.payments}; lead ${l.pipeline_stage}; "Retry demo payment" shown`, m.status === "AwaitingDeposit" && m.captured === 0 && l.pipeline_stage === lead.pipeline_stage];
    });
    await step("The retry succeeds → ORDER-P is Confirmed on both sites and the open lead becomes Closed Won by itself (S27 D-05)", customer, "deposit-paid", async () => {
      await customer.getByRole("button", { name: "Retry demo payment" }).click(); await customer.getByRole("button", { name: "Simulate success" }).click(); await wait(customer).toHaveURL(`${store}/orders/${P.id}`); await wait(customer.getByText("Deposit received", { exact: true }).first()).toBeVisible();
      const m = await money(P.id), l = (await desk("GET", `/api/sales/pipeline/${lead.consultation_id}`)).json.lead;
      return [`Customer "Deposit received"; Staff ${m.status}; captured ${vnd(m.captured)}; attempts ${m.payments}; lead ${l.pipeline_stage}`, m.status === "Confirmed" && m.captured === deposit && m.payments === "Failed,Succeeded" && l.pipeline_stage === "CLOSED_WON"];
    });
    await step("Cancel panel states a full refund without a fee and needs a reason; a blank reason or a stale version is refused by the server (422, 409)", customer, "cancel-panel", async () => {
      await customer.locator("#cancel summary").click(); const text = await customer.locator("#cancel p").innerText(), button = customer.getByRole("button", { name: "Confirm cancellation" }); await wait(button).toBeDisabled(); await customer.locator("#cancel").scrollIntoViewIfNeeded();
      const v = Number((await mine(P.id)).order.version), blank = await shop("POST", `/api/orders/${P.id}/actions`, { action: "cancel", reason: "  ", expected_version: v }), stale = await shop("POST", `/api/orders/${P.id}/actions`, { action: "cancel", reason: "Stale", expected_version: v - 1 });
      return [`"${text.slice(0, 120)}…"; button disabled without a reason; ${code(blank)}; ${code(stale)}`, digits(text) === String(deposit) && /refunded in full/.test(text) && /No cancellation fee/.test(text) && blank.status === 422 && stale.status === 409];
    });
    const reason = "Khách đổi kế hoạch, không cần áo nữa.";
    await step("Customer confirms → back to My orders; ORDER-P is Cancelled with one Pending refund of the whole deposit", customer, "customer-cancelled", async () => {
      await customer.locator("#cancel textarea").fill(reason); await customer.getByRole("button", { name: "Confirm cancellation" }).click(); await wait(customer).toHaveURL(`${store}/orders`); openOrders.delete(P.id);
      await customer.goto(`${store}/orders/${P.id}`); await wait(customer.getByText("Order cancelled").first()).toBeVisible(); const rows = await ledger().allInnerTexts(), refund = rows.filter(r => /Refund/.test(r));
      await customer.locator(".order-ledger").scrollIntoViewIfNeeded(); await expect(customer.locator("#cancel")).toHaveCount(0);
      return [`Reason shown ${(await customer.locator("main").innerText()).includes(reason)}; ${refund.map(r => r.replace(/\s+/g, " ")).join("; ")}; no cancel or pay action`, refund.length === 1 && /Pending/i.test(refund[0]) && digits(refund[0]) === String(deposit)];
    });
    await step("After cancellation: a second cancel, a new deposit and starting production → 409; a Sales cannot settle the refund (403); a failure needs a reason (422)", admin, null, async () => {
      const d = await theirs(P.id), v = Number(d.order.version), refund_id = d.refunds[0].refund_id;
      const xs = [["cancel again", 409, await shop("POST", `/api/orders/${P.id}/actions`, { action: "cancel", reason: "Again", expected_version: v })], ["pay", 409, await shop("POST", `/api/orders/${P.id}/actions`, { action: "pay", purpose: "DEPOSIT" })], ["start production", 409, await staffAct(P.id, { action: "start-production" })], ["second refund request", 409, await staffAct(P.id, { action: "request-refunds" })],
        ["Sales settles", 403, await call(staff, "POST", `/api/admin/orders/${P.id}/actions`, { cookie: salesB, key: uid(), body: { action: "settle-refund", refund_id, outcome: "Succeeded", expected_version: v } })], ["failure without reason", 422, await staffAct(P.id, { action: "settle-refund", refund_id, outcome: "Failed" })]];
      const m = await money(P.id); return [`${xs.map(([n, , r]) => `${n} ${code(r)}`).join("; ")}; refunds ${m.refunds}`, xs.every(([, s, r]) => r.status === s) && m.refunds === "Pending"];
    });
    await step("Staff sees the cancellation with its reason and the same Pending amount, then records a refund failure → Failed with the cause", admin, "refund-failed", async () => {
      await casePage(P.id); const banner = await admin.locator(".staff-order-banner").innerText(), before = (await refundRows().first().innerText()).replace(/\s+/g, " ");
      await wait(admin.getByRole("button", { name: "Record refund failure" })).toBeDisabled(); await admin.getByLabel("Failure reason").fill("Ngân hàng mô phỏng từ chối."); await admin.getByRole("button", { name: "Record refund failure" }).click();
      await wait(admin.getByRole("button", { name: "Retry failed refund" })).toBeVisible(); const after = (await refundRows().first().innerText()).replace(/\s+/g, " "); await refundRows().first().scrollIntoViewIfNeeded();
      return [`${banner.replace(/^Cancelled .*? from/, "Cancelled from")}; ${after}`, banner.includes("from Confirmed") && banner.includes(reason) && before.includes("Pending") && after.includes("Failed") && after.includes("Ngân hàng mô phỏng từ chối.")];
    });
    await step("Staff retries → one new Pending refund; recording success leaves nothing more to do, and a settled refund is final (409)", admin, "refund-succeeded", async () => {
      await admin.getByRole("button", { name: "Retry failed refund" }).click(); await wait(admin.getByRole("button", { name: "Record refund success" })).toBeVisible(); const pending = await money(P.id);
      await admin.getByRole("button", { name: "Record refund success" }).click(); await wait(admin.getByRole("button", { name: "Record refund success" })).toHaveCount(0); await wait(refundRows().filter({ hasText: "Succeeded" })).toHaveCount(1); await expect(admin.getByRole("button", { name: "Retry failed refund" })).toHaveCount(0); await refundRows().last().scrollIntoViewIfNeeded();
      const d = await theirs(P.id), again = await staffAct(P.id, { action: "settle-refund", refund_id: d.refunds.find(r => r.status === "Succeeded").refund_id, outcome: "Failed", failure_reason: "Late" }), more = await staffAct(P.id, { action: "request-refunds" });
      return [`${pending.refunds} → ${(await money(P.id)).refunds}; settle again ${code(again)}; request again ${code(more)}`, pending.refunds === "Failed,Pending" && (await money(P.id)).refunds === "Failed,Succeeded" && again.status === 409 && more.status === 409];
    });
    await step("Both sites agree on ORDER-P: Cancelled from Confirmed, refunded equals captured, contract Voided, and the lead stays Closed Won (TR-05)", customer, "customer-refunded", async () => {
      await customer.goto(`${store}/orders/${P.id}`); await wait(ledger().first()).toBeVisible(); const own = await mine(P.id), m = await money(P.id), l = (await desk("GET", `/api/sales/pipeline/${lead.consultation_id}`)).json.lead, rows = (await ledger().allInnerTexts()).map(r => r.replace(/\s+/g, " ")); await customer.locator(".order-ledger").scrollIntoViewIfNeeded();
      return [`Customer: ${rows.join("; ")}. Staff: ${m.status} from ${m.from}, captured ${vnd(m.captured)}, refunded ${vnd(m.refunded)}, contract ${m.contract}; lead ${l.pipeline_stage}`,
        own.order.status === "Cancelled" && m.from === "Confirmed" && m.captured === deposit && m.refunded === deposit && m.contract === "Voided" && own.contract.status === "Voided" && own.refunds.map(r => r.status).sort().join() === m.refunds && l.pipeline_stage === "CLOSED_WON"];
    });
    await step("Payment transactions list both deposit attempts of ORDER-P; only the captured one carries a Succeeded refund", admin, "transactions", async () => {
      await admin.goto(`${staff}/admin/payments?q=${P.number}`); await wait(admin.locator("tbody tr")).toHaveCount(2); const rows = (await admin.locator("tbody tr").allInnerTexts()).map(r => r.replace(/\s+/g, " "));
      return [rows.map(r => r.slice(9, 130)).join("; "), rows.every(r => r.includes(P.number) && digits(r).includes(String(deposit))) && rows.filter(r => r.includes("Failed") && !r.includes("Succeeded")).length === 1 && rows.filter(r => (r.match(/Succeeded/g) ?? []).length === 2).length === 1];
    });

    await step("ORDER-L: the Customer starts a deposit and leaves it pending; Sales Admin cancels with a reason → Cancelled, no refund because nothing was captured", admin, "staff-cancelled", async () => {
      L = await signedOrder(); await customer.goto(`${store}/orders/${L.id}/payment?purpose=DEPOSIT`); await customer.getByRole("button", { name: "Start demo payment" }).click(); await wait(customer.getByRole("button", { name: "Simulate success" })).toBeVisible();
      await casePage(L.id); await admin.getByRole("button", { name: "Cancel order" }).click(); const text = await admin.locator(".staff-order-cancel p").first().innerText(), confirm = admin.getByRole("button", { name: "Confirm cancellation" }); await wait(confirm).toBeDisabled(); await admin.getByLabel("Cancellation reason").fill("Đơn tạo trùng."); await confirm.click();
      await wait(admin.locator(".staff-order-banner")).toContainText(/from Awaiting ?deposit/i); openOrders.delete(L.id); await admin.locator(".staff-order-banner").scrollIntoViewIfNeeded(); const m = await money(L.id);
      return [`${L.number}: "${text}"; ${m.status} from ${m.from}; attempts ${m.payments}; refunds ${m.refunds || "none"}; contract ${m.contract}`, /no refund is needed/.test(text) && m.status === "Cancelled" && m.payments === "Pending" && m.refunds === "" && m.contract === "Voided"];
    });
    await step("The pending deposit then succeeds late → the money is recorded, ORDER-L stays Cancelled and a full refund is requested by itself (BR-006)", customer, "late-deposit", async () => {
      await customer.goto(`${store}/orders/${L.id}`); await customer.getByRole("link", { name: /Continue demo payment/ }).click(); await customer.getByRole("button", { name: "Simulate success" }).click(); await wait(customer).toHaveURL(`${store}/orders/${L.id}`); await wait(ledger()).toHaveCount(2); await customer.locator(".order-ledger").scrollIntoViewIfNeeded();
      const m = await money(L.id), own = await mine(L.id); return [`Customer ${own.order.status}, Staff ${m.status}; captured ${vnd(m.captured)}; refunds ${m.refunds} ${vnd(own.refunds[0]?.amount_vnd)}; late deposit event ${own.events.some(e => e.event_type === "LateDepositReceived")}`, own.order.status === "Cancelled" && m.status === "Cancelled" && m.captured === L.deposit && m.refunds === "Pending" && Number(own.refunds[0].amount_vnd) === L.deposit];
    });
    await step("Staff records that refund as successful → ORDER-L: refunded equals captured", admin, "late-refunded", async () => {
      await casePage(L.id); await admin.getByRole("button", { name: "Record refund success" }).click(); await wait(refundRows().filter({ hasText: "Succeeded" })).toHaveCount(1); await refundRows().first().scrollIntoViewIfNeeded();
      const m = await money(L.id); return [`captured ${vnd(m.captured)}, refunded ${vnd(m.refunded)}, ${m.status}`, m.refunded === m.captured && m.captured === L.deposit && m.status === "Cancelled"];
    });
  } finally {
    for (const id of openOrders) { // a stopped journey leaves no open order; its captured deposit is refunded too
      const r = await staffAct(id, { action: "cancel-order", reason: "SYS-E2E-001 cleanup" }), pending = (await theirs(id)).refunds.find(x => x.status === "Pending"); if (pending) await staffAct(id, { action: "settle-refund", refund_id: pending.refund_id, outcome: "Succeeded" });
      run.step("Cleanup after a stopped journey", `${id.slice(0, 8)} ${r.json?.status ?? code(r)}`, false);
    }
    if (request) { const r = await shop("POST", `/api/design-requests/${request}/cancel`, { expected_version: 1 }); run.step("Cleanup: the design request that opened the lead ends Cancelled", r.json?.state ?? code(r), r.json?.state === "Cancelled"); }
    for (const [page, origin] of [[customer, store], [admin, staff]]) await page.request.post(`${origin}/api/auth/logout`, { headers: { Origin: origin } });
    await signOutAll(); run.write(dir); for (const [file, data] of shots) writeFileSync(`${dir}/${file}`, data);
    for (const c of contexts) await c.close();
  }
  expect(run.passed).toBe(true);
});
