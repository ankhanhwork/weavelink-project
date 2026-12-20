// SYS-INT-003 · One order from quote to Completed on both sites, then in the S47 report (MFG-06, MFG-07, MFG-09, MFG-11).
// Usage: node tests/integration/SYS-INT-003.mjs <new run folder> <expected.json from SYS-INT-003.expected.sql>
// Add the ID of a finished order as a third argument to check only its money lines again, read-only.
// Owner approval 2026-12-18: the order ends Completed on the UAT Customer and stays in the revenue report.
// It has a paid sample and one revision, so it also covers the fixes of BUG-18 and BUG-19 on screen.
import { readFileSync, writeFileSync } from "node:fs";
import { chromium } from "@playwright/test";
import { Run, accounts, call, code, signIn, signOutAll, staff, store } from "./lib.mjs";

const [dir, expectedPath, recheck] = process.argv.slice(2), exp = JSON.parse(readFileSync(expectedPath, "utf8"));
const spec = p => `../../../../../../../docs/spec/${p}`, uid = () => crypto.randomUUID(), vnd = n => Number(n).toLocaleString("en-US"), digits = t => t.replace(/\D/g, "");
const vnDay = days => new Date(Date.now() + 7 * 36e5 + days * 864e5).toISOString().slice(0, 10), QTY = 49;
const fee = exp.small_tier_vnd + exp.material_surcharge_vnd, total = fee * QTY + exp.shipping_vnd + fee, deposit = Math.floor(total / 2), balance = total - deposit; // 49 is in the smallest tier
const run = new Run({ id: "SYS-INT-003", title: "Order from quote to Completed, then in the S47 report", app: "Storefront and Staff (shared)", script: "tests/integration/SYS-INT-003.mjs", revision: "2026-12-18",
  requirement: `[PRD §6](../../../../../../../docs/prd.md); [MFG-06](${spec("specs/spec-MFG-06.md")}) BR-006, BR-007, BR-013, BR-015 and owner decisions 2026-12-16; [MFG-07](${spec("specs/spec-MFG-07.md")}) US-2 criterion 4; [MFG-11](${spec("specs/spec-MFG-11.md")}) BR-001, BR-002`,
  dataset: `UAT Customer (\`customer@dony.com\`), demo Sales Admin, SALES-B (\`demo.user02\`); ${QTY} × ${exp.sku}, ${exp.material}, with a requested sample`,
  preconditions: `Migration \`20261217191055_order_sample_fee_total\` applied. Prices read by [SYS-INT-003.expected.sql](../../../../../../../tests/integration/SYS-INT-003.expected.sql) at ${exp.computed_at}, saved as [expected.json](expected.json)`,
  cleanup: recheck ? "Read-only: the money lines of the finished ORDER-F. Sessions signed out." : "ORDER-F ends Completed and stays, as approved: it counts in December revenue and cash. If the run stops earlier, the order is cancelled when the rules still allow it. Sessions signed out.",
  limits: recheck ? "- Only the money-line step of run-001 is repeated, so that no second completed order enters the revenue report." : "- Writes to the shared class database, all synthetic: one design with two versions, one order with two samples, a contract with its PDF, two payments, events and notices, and two S47 snapshots (7 days). Payments are simulated; no bank is contacted.\n- The S47 comparison is before against after, so another order completed in the same minutes would change it.\n- Automatic receipt after three days and an overdue balance are not covered; they need time to pass." });

const cust = await signIn(store, accounts.customerB), admin = await signIn(staff, accounts.salesAdmin), salesB = await signIn(staff, accounts.salesB);
const shop = (method, path, body, key = uid()) => call(store, method, path, { cookie: cust, ...(body === undefined ? {} : { body, key }) });
const ok = (r, what) => { if (r.status >= 300) throw new Error(`${what}: ${code(r)}`); return r.json; };
let F = recheck, browser;
const order = async () => (await shop("GET", `/api/orders/${F}`)).json, desk = async () => (await call(staff, "GET", `/api/admin/orders/${F}`, { cookie: admin })).json;
const act = (body, key) => shop("POST", `/api/orders/${F}/actions`, body, key), staffAct = async (body, cookie = admin) => call(staff, "POST", `/api/admin/orders/${F}/actions`, { cookie, key: uid(), body: { expected_version: Number((await desk()).order.version), ...body } });
const report = async () => ok(await call(staff, "GET", `/api/admin/analytics?start_date=${vnDay(0)}&end_date=${vnDay(1)}`, { cookie: admin }), "S47");
const shots = [], shot = async (page, name) => { const file = `${String(shots.length + 1).padStart(2, "0")}_${name}.png`; shots.push([file, await page.screenshot({ fullPage: true })]); return `[${file}](${file})`; };
// Every money line on the page, summed: the lines must add up to the total the Customer pays.
const lines = async (page, box) => (await page.locator(`${box} > div`).evaluateAll(xs => xs.map(x => [x.querySelector("dt")?.textContent ?? "", x.querySelector("dd")?.textContent ?? ""]))).filter(([, v]) => /\d/.test(v));
const addsUp = rows => { const n = v => Number(digits(v)) * (v.includes("−") ? -1 : 1), t = rows.find(([k]) => /^(Order )?total$/i.test(k)), parts = rows.slice(0, rows.indexOf(t)).filter(([k]) => k !== "Order number"); // deposit and balance may follow the total
  return { ok: !!t && n(t[1]) === total && parts.reduce((s, [, v]) => s + n(v), 0) === total && parts.some(([k, v]) => k === "Sample fee" && n(v) === fee), text: rows.filter(([k]) => /fee|total/i.test(k)).map(r => r.join(" ")).join("; ") }; };

try {
  browser = await chromium.launch();
  const open = async (origin, cookie) => { const c = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: "en-US", timezoneId: "Asia/Ho_Chi_Minh" }), [name, ...value] = cookie.split("="); await c.addCookies([{ name, value: value.join("="), url: origin.replace("http:", "https:"), secure: true, httpOnly: true, sameSite: "Lax" }]); const p = await c.newPage(); p.setDefaultTimeout(30_000); return p; };
  const page = await open(store, cust), staffPage = await open(staff, admin);

  const moneyPages = async contractId => {
    await page.goto(`${store}/orders/${F}`); await page.locator(".order-detail-side .order-money").first().waitFor(); const m1 = addsUp(await lines(page, ".order-detail-side .order-money")), f1 = await shot(page, "customer-order");
    await page.goto(`${store}/orders/${F}/payment?purpose=DEPOSIT`); await page.locator(".order-money").waitFor(); const m2 = addsUp(await lines(page, ".order-money")), f2 = await shot(page, "payment-page");
    await staffPage.goto(`${staff}/admin/pipeline/case/${F}?by=order`); await staffPage.locator("summary", { hasText: /^Order items$/ }).click(); const m3 = addsUp(await lines(staffPage, ".staff-order-money")), f3 = await shot(staffPage, "staff-order");
    await staffPage.goto(`${staff}/admin/contracts/${contractId}`); await staffPage.locator(".staff-order-money").waitFor(); const m4 = addsUp(await lines(staffPage, ".staff-order-money")), f4 = await shot(staffPage, "staff-contract");
    run.step("On the order, payment, Staff order and Staff contract pages the money lines show the sample fee and add up to the total", [m1, m2, m3, m4].map((m, i) => `${["order", "payment", "Staff order", "contract"][i]}: ${m.text}${m.ok ? "" : " (does not add up)"}`).join(". "), [m1, m2, m3, m4].every(m => m.ok), [f1, f2, f3, f4].join(", "));
  };
  if (recheck) { await moneyPages((await order()).contract.contract_id); throw null; }
  const before = await report();

  // --- Quote, order and one sample revision
  const rules = ok(await shop("GET", `/api/designs/workspace?product_id=${exp.product_id}`), "rules").rules, colors = rules.material_colors?.[exp.material] ?? rules.colors, fabric = rules.fabrics.find(f => f.label === exp.material);
  const method = rules.methods.find(m => !m.light_only && Number(m.min_cotton_pct ?? 0) <= Number(fabric.cotton_pct) && Number(m.min_polyester_pct ?? 0) <= Number(fabric.polyester_pct) && !rules.overrides.some(o => o.material === exp.material && o.method_id === m.id && !o.allowed));
  let design; const save = async color => { design = ok(await shop("POST", "/api/designs", { product_id: exp.product_id, product_version_id: rules.product_version_id, ...(design ? { design_id: design.design_id } : {}), expected_version: design?.version ?? 0, configuration: { color, material: exp.material, print_method: method.id, placements: [] } }), "design"); };
  await save(colors[0]);
  const form = ok(await shop("GET", `/api/orders/new?design_id=${design.design_id}`), "form").design;
  const buyer = { design_id: design.design_id, buyer_type: "BusinessBuyer", buyer_legal_name: "Công ty Mẫu", buyer_tax_id: "0000000000", billing_address: "1 Đường Mẫu", recipient_name: "Người nhận mẫu", phone: "0900000000", address_line: "1 Đường Mẫu", ward: "Phường Sài Gòn", province: "Thành phố Hồ Chí Minh", country: "VN", contact_phone: "0900000000", contact_email: "buyer@example.com", signer_position: "Giám đốc", size_quantities: Object.fromEntries(form.sizes.map((s, i) => [s, i === 1 ? QTY : 0])) };
  const q = ok(await shop("POST", "/api/orders/quote", { ...buyer, sample_requested: true }), "quote");
  let r = await shop("POST", "/api/orders", { quote_id: q.quote_id }); F = r.json?.order_id;
  run.step(`ORDER-F: ${QTY} garments with a requested sample → created; the total includes one garment as sample fee (BUG-19)`, `${code(r)} ${r.json?.order_number}, total ${vnd(r.json?.total_vnd ?? 0)} (expected ${vnd(total)}), fee ${vnd(q.sample_fee_vnd)}`, r.status === 201 && Number(r.json.total_vnd) === total && Number(q.sample_fee_vnd) === fee);
  if (!F) throw new Error("No order");
  const number = r.json.order_number, sample = async () => { for (const x of [await act({ action: "approve-digital" }), await staffAct({ action: "begin-sample" }), await staffAct({ action: "dispatch-sample", carrier: "GHN", tracking_number: `SAMPLE-${uid().slice(0, 8)}` })]) ok(x, "sample"); };
  await sample(); ok(await act({ action: "request-sample-revision", reason: "Cho áo mẫu màu khác giúp em nhé." }), "revision");
  const approve = page.getByRole("button", { name: "Approve digital design" }), revise = page.getByRole("link", { name: "Revise design" });
  await page.goto(`${store}/orders/${F}`); await revise.waitFor(); const hidden = await approve.count();
  await save(colors[1]); const rq = ok(await shop("POST", "/api/orders/quote", { ...buyer, order_id: F }), "revision quote"); r = await shop("POST", "/api/orders", { quote_id: rq.quote_id });
  await page.reload(); await approve.waitFor().catch(() => {}); const shown = await approve.count(), stillRevise = await revise.count(), shot1 = await shot(page, "revision-accepted");
  if (shown) { await approve.click(); await page.getByText("Dony is preparing your sample").waitFor(); }
  const s1 = (await order()).order;
  run.step("Revision on screen: the page first offers only Revise design; after the replacement quote is accepted it offers approval, and approving moves the order on (BUG-18)", `Before: approve button ${hidden}. Accepting ${code(r)}, total ${vnd(r.json?.total_vnd ?? 0)}. After: approve button ${shown}, revise link ${stillRevise}; then ${s1.status}`, hidden === 0 && r.status === 200 && Number(r.json.total_vnd) === total && shown === 1 && stillRevise === 0 && s1.status === "DigitalDesignApproved", shot1);
  ok(await staffAct({ action: "begin-sample" }), "sample 2"); ok(await staffAct({ action: "dispatch-sample", carrier: "GHN", tracking_number: `SAMPLE-${uid().slice(0, 8)}` }), "dispatch 2"); ok(await act({ action: "confirm-sample" }), "approve sample");

  // --- Contract and deposit
  const t = (await desk()).templates.find(x => x.language === "vi" && !/cá nhân/i.test(x.name)); ok(await staffAct({ action: "generate-contract", template_id: t.template_id, template_version: Number(t.active_version) }), "contract");
  const c = (await order()).contract, who = (await shop("GET", "/api/auth/session")).json.full_name, bound = { consent: true, typed_full_name: who, contract_id: c.contract_id, content_sha256: c.content_sha256 };
  const { signing_challenge } = ok(await call(store, "POST", `/api/orders/${F}/signing-challenge`, { cookie: cust, body: { ...bound, password: accounts.customerB[1] } }), "signing code"), signed = ok(await act({ action: "sign-contract", ...bound, signing_challenge }), "signature");
  run.step("The signed contract carries the same total; 50% deposit plus balance equals it", `contract ${vnd(c.contract_total_vnd)}, deposit ${vnd(signed.deposit_due_vnd)} + balance ${vnd(signed.balance_due_vnd)}`, Number(c.contract_total_vnd) === total && signed.deposit_due_vnd === deposit && signed.balance_due_vnd === balance);
  await moneyPages(c.contract_id);
  const early = await staffAct({ action: "start-production" }), pay = ok(await act({ action: "pay", purpose: "DEPOSIT" }), "deposit"), settleKey = uid(), settle = { action: "simulate-payment", payment_attempt_id: pay.payment_attempt_id, outcome: "Succeeded" };
  const paid = await act(settle, settleKey), same = await act(settle, settleKey), twice = await act(settle), more = await act({ action: "pay", purpose: "DEPOSIT" }), bal = await act({ action: "pay", purpose: "BALANCE" });
  let d = await desk();
  run.step("Production before the deposit → 409. The deposit settles once: the same request replays, a new one and a second deposit → 409; the balance is not open yet (409)", `${code(early)}; deposit ${vnd(pay.amount_vnd)} ${code(paid)} → ${paid.json?.order_status}; replay ${code(same)}; again ${code(twice)}; second deposit ${code(more)}; balance ${code(bal)}; payments ${d.payments.length}`,
    early.status === 409 && Number(pay.amount_vnd) === deposit && paid.json?.order_status === "Confirmed" && same.status === 200 && [twice, more, bal].every(x => x.status === 409) && d.payments.length === 1 && Number(d.order.accepted_deposit_vnd) === deposit);

  // --- Production, delivery, receipt
  const bySales = await staffAct({ action: "start-production" }, salesB), start = await staffAct({ action: "start-production" }), v = Number((await order()).order.version);
  const cancels = [await act({ action: "cancel", reason: "SYS-INT-003 refusal probe", expected_version: v }), await staffAct({ action: "cancel-order", reason: "SYS-INT-003 refusal probe" })];
  d = await desk();
  run.step("A Sales cannot start production (403); Sales Admin can. From InProduction neither the Customer nor Sales Admin can cancel (409) and no refund appears (BR-013)", `${code(bySales)}; ${start.json?.status}; Customer ${code(cancels[0])}, Sales Admin ${code(cancels[1])}; order ${d.order.status}, refunds ${d.refunds.length}`, bySales.status === 403 && start.json?.status === "InProduction" && cancels.every(x => x.status === 409) && d.order.status === "InProduction" && d.refunds.length === 0);
  const bare = await staffAct({ action: "ship-order", carrier: "GHN", tracking_number: "" }), past = await staffAct({ action: "ship-order", carrier: "GHN", tracking_number: "GOODS-1", estimated_delivery_from: vnDay(-3), estimated_delivery_to: vnDay(2) }), ship = await staffAct({ action: "ship-order", carrier: "GHN", tracking_number: `GOODS-${uid().slice(0, 8)}`, estimated_delivery_from: vnDay(2), estimated_delivery_to: vnDay(4) });
  run.step("Shipping needs a tracking number and a delivery range from today on; then Shipped", `no tracking ${code(bare)}; past range ${code(past)}; ${ship.json?.status}`, bare.status >= 400 && bare.status < 500 && past.status === 422 && ship.json?.status === "Shipped");
  const soon = await act({ action: "confirm-receipt" }), staffSoon = await staffAct({ action: "confirm-receipt" }), proof = await staffAct({ action: "record-delivery-evidence", evidence: "Biên bản giao hàng mẫu số 01" }), proof2 = await staffAct({ action: "record-delivery-evidence", evidence: "Khác" });
  const got = await act({ action: "confirm-receipt" }), got2 = await act({ action: "confirm-receipt" }), o = (await order()).order, due = (Date.parse(o.balance_due_at) - Date.parse(o.received_at)) / 864e5;
  run.step("Receipt needs recorded delivery proof (409 before it); proof is recorded once; the Customer confirms once → DeliveredAwaitingBalance, balance due in 7 days", `before proof: Customer ${code(soon)}, Staff ${code(staffSoon)}; proof ${code(proof)}, again ${code(proof2)}; ${got.json?.status}, again ${code(got2)}; due in ${due} days`, soon.status === 409 && staffSoon.status === 409 && proof.status === 200 && proof2.status === 409 && got.json?.status === "DeliveredAwaitingBalance" && got2.status === 409 && due === 7);

  // --- Balance and completion
  const b = ok(await act({ action: "pay", purpose: "BALANCE" }), "balance"), failed = await act({ action: "simulate-payment", payment_attempt_id: b.payment_attempt_id, outcome: "Failed" }), mid = (await order()).order.status, b2 = ok(await act({ action: "pay", purpose: "BALANCE" }), "balance retry");
  const done = await act({ action: "simulate-payment", payment_attempt_id: b2.payment_attempt_id, outcome: "Succeeded" }), again = await act({ action: "simulate-payment", payment_attempt_id: b2.payment_attempt_id, outcome: "Succeeded" }), extra = await act({ action: "pay", purpose: "BALANCE" }), late = await act({ action: "cancel", reason: "SYS-INT-003 refusal probe", expected_version: Number((await order()).order.version) });
  run.step("A failed balance payment changes nothing; the retry completes the order; paying again or cancelling → 409", `${vnd(b.amount_vnd)} ${code(failed)} → ${mid}; retry ${done.json?.order_status}; again ${code(again)}; another payment ${code(extra)}; cancel ${code(late)}`, Number(b.amount_vnd) === balance && mid === "DeliveredAwaitingBalance" && done.json?.order_status === "Completed" && [again, extra, late].every(x => x.status === 409));
  const mine = await order(); d = await desk(); const captured = d.payments.filter(p => p.status === "Succeeded").reduce((n, p) => n + Number(p.amount_vnd), 0), want = ["OrderCreated", "SampleRevisionAccepted", "ContractSigned", "CustomerReceiptConfirmed"], events = d.events.map(e => e.event_type);
  await page.goto(`${store}/orders/${F}`); await page.getByText("Order completed").first().waitFor(); const f5 = await shot(page, "completed");
  run.step("Final state on both sites: Completed, deposit plus balance equals the contract total, no refund, contract Signed, history kept", `Customer ${mine.order.status}, Staff ${d.order.status}; captured ${vnd(captured)} = contract ${vnd(d.order.contract_total_vnd)}; payments ${d.payments.map(p => `${p.purpose} ${p.status}`).join(", ")}; refunds ${d.refunds.length}; contract ${d.contracts[0].status}; ${events.length} events`, mine.order.status === "Completed" && d.order.status === "Completed" && captured === total && Number(d.order.contract_total_vnd) === total && d.refunds.length === 0 && d.contracts[0].status === "Signed" && want.every(e => events.includes(e)), f5);

  // --- The same order in S47
  const after = await report(), keys = { orders: 1, cancellations: 0, revenue_vnd: total, cash_vnd: total, design_fee_revenue_vnd: 0 }, delta = k => Number(after.metrics[k]) - Number(before.metrics[k]);
  run.step("S47 for today, before against after: one more order, revenue and cash up by exactly the order total", Object.keys(keys).map(k => `${k} ${vnd(before.metrics[k])} → ${vnd(after.metrics[k])} (${delta(k) === keys[k] ? "as expected" : `expected +${vnd(keys[k])}`})`).join("; "), Object.entries(keys).every(([k, n]) => delta(k) === n));
  const rec = ok(await call(staff, "GET", `/api/admin/analytics/records?result_id=${after.result_id}&basis=completed`, { cookie: admin }), "records"), row = JSON.stringify(rec).includes(F), list = Object.values(rec).find(Array.isArray) ?? [], item = list.find(x => x.order_id === F);
  run.step("The S47 completed-orders table lists ORDER-F with its contract total", `${number}: listed ${row}, ${item?.status}, ${item?.quantity} garments, ${vnd(item?.total ?? 0)}`, !!item && Number(item.total) === total && Number(item.quantity) === QTY);
} catch (e) { if (e) run.step("The flow runs to the end", `Stopped: ${e.message}`.replace(/\u001b\[[0-9;]*m/g, "").replaceAll("|", "/").replaceAll("\n", " ").slice(0, 400), false); }
finally {
  await browser?.close();
  const o = F && (await order())?.order;
  if (o && !["Completed", "Cancelled"].includes(o.status)) { const x = await act({ action: "cancel", reason: "SYS-INT-003 stopped early", expected_version: Number(o.version) }), refund = (await desk()).refunds.find(z => z.status === "Pending"); if (refund) await staffAct({ action: "settle-refund", refund_id: refund.refund_id, outcome: "Succeeded" }); run.step("Cleanup after a stopped run", `${o.order_number} was ${o.status}; cancel ${x.json?.status ?? code(x)}`, false); }
  await signOutAll();
}
run.write(dir);
writeFileSync(`${dir}/expected.json`, JSON.stringify(exp, null, 2) + "\n");
for (const [file, data] of shots) writeFileSync(`${dir}/${file}`, data);
