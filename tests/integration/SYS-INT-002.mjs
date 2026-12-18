// SYS-INT-002 · Order flow across both sites up to, not including, the deposit (MFG-06, MFG-07, MFG-09).
// Usage: node tests/integration/SYS-INT-002.mjs <new run folder> <expected.json from SYS-INT-002.expected.sql>
// Owner decision 2026-12-16: stop before the deposit. A paid deposit would move the demo Customer's open lead to Closed Won,
// so this script never sends a payment in a state that could accept one. Every order it creates ends Cancelled and is kept.
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { Run, accounts, call, code, signIn, signOutAll, staff, store } from "./lib.mjs";

const [dir, expectedPath] = process.argv.slice(2);
const exp = JSON.parse(readFileSync(expectedPath, "utf8"));
const spec = p => `../../../../../../../docs/spec/${p}`;
const run = new Run({ id: "SYS-INT-002", title: "Order flow up to the deposit across both sites", app: "Storefront and Staff (shared)", script: "tests/integration/SYS-INT-002.mjs", revision: "2026-12-17",
  requirement: `[MFG-06](${spec("specs/spec-MFG-06.md")}) BR-001 to BR-004, BR-013, BR-015 and owner decisions 2026-12-16; [MFG-07](${spec("specs/spec-MFG-07.md")}) US-2; [MFG-09](${spec("specs/spec-MFG-09.md")}) FR-003, FR-007, FR-008; [S33](${spec("screens/S33-order-summary.md")}) #7; [S35](${spec("screens/S35-customer-order-detail.md")}) #10 to #12; [PRD §6](../../../../../../../docs/prd.md) gates`,
  dataset: `Demo Customer (\`DEMO_CUSTOMER_EMAIL\`), demo Sales Admin (\`DEMO_STAFF_EMAIL\`), UAT Sales (\`SUPABASE_UAT_SALES_EMAIL\`); product ${exp.sku}, ${exp.material}`,
  preconditions: `Both local apps running. Prices and limits read by [SYS-INT-002.expected.sql](../../../../../../../tests/integration/SYS-INT-002.expected.sql) at ${exp.computed_at}, saved as [expected.json](expected.json); expected totals are derived from them by the written rules. The design is new and has no design request, so no Sales case is linked`,
  cleanup: "ORDER-A (Individual), ORDER-B (Business Buyer), ORDER-C (requested sample, when created) and any order created by a failed check end Cancelled (terminal, kept). Their contracts are Voided. No payment attempt exists. The synthetic design and its versions stay in the demo Customer's gallery. Sessions signed out.",
  limits: "- Writes to the shared class database, all synthetic: one design, quotes (expire after 30 minutes), the orders above with samples, contracts and PDFs in Storage, order events and in-app notifications. Cancelled orders count in the December S47 report.\n- One read of each generated contract PDF from Storage through the app's signed link; the link is not recorded." });

const customer = await signIn(store, accounts.customer), admin = await signIn(staff, accounts.salesAdmin), sales = await signIn(staff, accounts.sales);
const uid = () => crypto.randomUUID(), vnd = n => Number(n).toLocaleString("en-US");
const shop = (method, path, body, key = uid()) => call(store, method, path, { cookie: customer, ...(body === undefined ? {} : { body, key }) });
const order = async id => (await shop("GET", `/api/orders/${id}`)).json;
const act = async (id, body, key) => shop("POST", `/api/orders/${id}/actions`, body, key);
const staffAct = async (id, body, cookie = admin) => call(staff, "POST", `/api/admin/orders/${id}/actions`, { cookie, key: uid(), body });
const staffOrder = async id => (await call(staff, "GET", `/api/admin/orders/${id}`, { cookie: admin })).json;
const version = async id => Number((await order(id)).order.version);
const refused = (r, status, name) => r.status === status && r.json?.error?.code === name;
const opened = new Set();
// Expected money, from the written rules: tier price plus fabric surcharge; the sample fee is one garment at the smallest tier.
const garment = n => exp.tiers.find(t => n >= t.from && (t.to === null || n <= t.to)).price + exp.material_surcharge_vnd;
const sampleFee = garment(exp.tiers[0].from), total = (n, fee = 0) => garment(n) * n + exp.shipping_vnd + fee;

try {
  // --- Design and quote rules (no order yet)
  const rules = (await shop("GET", `/api/designs/workspace?product_id=${exp.product_id}`)).json.rules;
  const colors = rules.material_colors?.[exp.material] ?? rules.colors, fabric = rules.fabrics.find(f => f.label === exp.material);
  // A print method the fabric supports on every colour (MFG-04 5.6.4); corrected after run-001 picked an unsupported one.
  const method = rules.methods.find(m => !m.light_only && Number(m.min_cotton_pct ?? 0) <= Number(fabric.cotton_pct) && Number(m.min_polyester_pct ?? 0) <= Number(fabric.polyester_pct) && !rules.overrides.some(o => o.material === exp.material && o.method_id === m.id && !o.allowed));
  let design;
  const saveDesign = async color => { const r = await shop("POST", "/api/designs", { product_id: exp.product_id, product_version_id: rules.product_version_id, ...(design ? { design_id: design.design_id } : {}), expected_version: design?.version ?? 0, configuration: { color, material: exp.material, print_method: method.id, placements: [] } }); if (r.status === 200) design = r.json; return r; };
  let r = await saveDesign(colors[0]);
  run.step("Customer saves a new design without artwork → version 1, not linked to a design request", `${code(r)}, version ${r.json?.version}, request ${r.json?.source_design_request_id ?? "none"}`, r.status === 200 && r.json.version === 1 && r.json.source_design_request_id === null);
  if (!design) throw new Error("No design, cannot continue");
  const options = (await shop("GET", `/api/orders/new?design_id=${design.design_id}`)).json?.design, last = options?.last_order_details ?? {};
  run.step("The order form offers this design with the stored limits and tiers", `minimum ${options?.min_order_quantity}, maximum ${options?.max_units_per_order}, ${options?.tiers?.length} tiers`,
    options?.min_order_quantity === exp.moq && options?.max_units_per_order === exp.max && options.tiers.every((t, i) => t.from === exp.tiers[i].from && Number(t.unit_price_vnd) === exp.tiers[i].price));
  const delivery = { recipient_name: last.recipient_name || "Nguyễn Văn An", phone: last.phone || "0900000000", address_line: last.address_line || "1 Đường Mẫu", ward: "Phường Sài Gòn", province: "Thành phố Hồ Chí Minh", country: "VN", contact_phone: "0900000000", contact_email: "buyer@example.com", buyer_legal_name: last.buyer_legal_name || "Khách hàng mẫu", billing_address: last.billing_address || "1 Đường Mẫu" };
  const sizes = n => Object.fromEntries(exp.sizes.map((s, i) => [s, i === 1 ? n : 0]));
  const business = { ...delivery, signer_position: "Giám đốc", buyer_type: "BusinessBuyer", buyer_tax_id: last.buyer_tax_id || "0000000000" }, individual = { ...delivery, buyer_type: "Individual", buyer_tax_id: "" };
  const quote = (who, n, extra = {}, key) => shop("POST", "/api/orders/quote", { design_id: design.design_id, ...who, size_quantities: sizes(n), ...extra }, key);
  const low = await quote(business, exp.moq - 1), high = await quote(business, exp.max + 1);
  run.step(`${exp.moq - 1} garments → 422 MOQ_NOT_MET; ${exp.max + 1} → 422 CAPACITY_EXCEEDED`, `${code(low)}; ${code(high)}`, refused(low, 422, "MOQ_NOT_MET") && refused(high, 422, "CAPACITY_EXCEEDED"));
  const noTax = await quote({ ...business, buyer_tax_id: "" }, 50), reseller = await quote({ ...business, buyer_type: "ResellerShop" }, 50);
  run.step("Business Buyer without a tax ID, and the retired Reseller Shop → 422 naming the field", `${code(noTax)} [${Object.keys(noTax.json?.error?.field_errors ?? {})}]; ${code(reseller)} [${Object.keys(reseller.json?.error?.field_errors ?? {})}]`,
    noTax.status === 422 && !!noTax.json.error.field_errors.buyer_tax_id && reseller.status === 422 && !!reseller.json.error.field_errors.buyer_type);
  const cases = [["49, no sample", await quote(business, 49), "Skipped", 49, 0], ["49, sample requested", await quote(business, 49, { sample_requested: true }), "Requested", 49, sampleFee], [`${exp.max}`, await quote(business, exp.max), "Required", exp.max, 0]];
  const quoteKey = uid(), q50 = await quote(business, 50, {}, quoteKey); cases.push(["50", q50, "Required", 50, 0]);
  const same = (q, choice, n, fee) => q.status === 201 && q.json.sample_choice === choice && Number(q.json.sample_fee_vnd) === fee && Number(q.json.merchandise_subtotal_vnd) === garment(n) * n && Number(q.json.total_vnd) === total(n, fee);
  run.step(`Quotes follow the tiers and the sample rule: optional below 50 for a fee of ${vnd(sampleFee)}, required and free from 50`,
    cases.map(([name, q, , n, fee]) => `${name}: ${q.json?.sample_choice} fee ${vnd(q.json?.sample_fee_vnd)}, total ${vnd(q.json?.total_vnd)} (expected ${vnd(total(n, fee))})`).join("; "), cases.every(([, q, c, n, fee]) => same(q, c, n, fee)));
  const again = await quote(business, 50, {}, quoteKey), changed = await quote(business, 60, {}, quoteKey);
  run.step("Same quote key and body → the same quote; same key with another quantity → 409 KEY_CONFLICT", `${again.json?.quote_id === q50.json?.quote_id ? "same quote" : "different quote"}; ${code(changed)}`, again.json?.quote_id === q50.json?.quote_id && refused(changed, 409, "KEY_CONFLICT"));

  // --- ORDER-A: Individual, below 50, no sample
  r = await quote(individual, 10);
  const a = await shop("POST", "/api/orders", { quote_id: r.json?.quote_id, buyer_citizen_id: "000000000000" }), A = a.json?.order_id; if (A) opened.add(A);
  run.step("ORDER-A: Individual without a tax ID, 10 garments, no sample → created as AwaitingDigitalApproval", `${code(a)} ${a.json?.order_number} ${a.json?.status}, total ${vnd(a.json?.total_vnd)} (expected ${vnd(total(10))})`, a.status === 201 && a.json.status === "AwaitingDigitalApproval" && Number(a.json.total_vnd) === total(10));
  r = await act(A, { action: "approve-digital" });
  const beginA = await staffAct(A, { action: "begin-sample", expected_version: await version(A) });
  run.step("ORDER-A: digital approval skips the sample and goes straight to PendingContract; staff cannot start a sample (409)", `${r.json?.status}; ${code(beginA)}`, r.json?.status === "PendingContract" && refused(beginA, 409, "ORDER_ACTION_NOT_ALLOWED"));
  let detail = await staffOrder(A);
  const tplA = detail.templates.find(t => t.language === "vi" && /cá nhân/i.test(t.name));
  r = await staffAct(A, { action: "generate-contract", expected_version: Number(detail.order.version), template_id: tplA?.template_id, template_version: Number(tplA?.active_version) });
  detail = await staffOrder(A);
  run.step("ORDER-A: Sales Admin generates the contract for individuals; it binds no sample and equals the order total", `${code(r)}, template "${tplA?.name}", contract total ${vnd(detail.contracts[0]?.contract_total_vnd)}`, r.status === 200 && detail.contracts[0]?.status === "Ready" && Number(detail.contracts[0]?.contract_total_vnd) === total(10));
  r = await staffAct(A, { action: "cancel-order", expected_version: Number(detail.order.version), reason: "SYS-INT-002 integration run" }); if (r.json?.status === "Cancelled") opened.delete(A);
  detail = await staffOrder(A);
  run.step("ORDER-A: Sales Admin cancels with a reason → Cancelled, contract Voided, nothing to refund", `${code(r)} ${r.json?.status}, contract ${detail.contracts[0]?.status}, refunds ${detail.refunds.length}`, r.json?.status === "Cancelled" && detail.contracts[0]?.status === "Voided" && detail.refunds.length === 0);

  // --- ORDER-C: below 50 with a requested sample, so the order carries a sample fee
  const c = await shop("POST", "/api/orders", { quote_id: cases[1][1].json?.quote_id }), C = c.json?.order_id; if (C) opened.add(C);
  run.step("ORDER-C: 49 garments with a requested sample → created, the sample fee is part of the total", `${code(c)} ${c.json?.order_number ?? "no order"}, total ${vnd(c.json?.total_vnd ?? 0)} (expected ${vnd(total(49, sampleFee))})`, c.status === 201 && Number(c.json.total_vnd) === total(49, sampleFee));
  if (C && (await act(C, { action: "cancel", expected_version: 1, reason: "SYS-INT-002 integration run" })).json?.status === "Cancelled") opened.delete(C);

  // --- ORDER-B: Business Buyer, 50 garments, full path
  const chosen = await shop("POST", `/api/orders/quote/${q50.json.quote_id}/production-choice`, { merge_opt_in: false });
  run.step("Choosing standard production issues a replacement quote with the same total", `${code(chosen)}, total ${vnd(chosen.json?.total_vnd)}`, chosen.status === 201 && chosen.json.quote_id !== q50.json.quote_id && Number(chosen.json.total_vnd) === total(50));
  const stale = await shop("POST", "/api/orders", { quote_id: q50.json.quote_id }); if (stale.json?.order_id) opened.add(stale.json.order_id);
  run.step("Submitting the superseded quote → refused, no order created (S33 #7)", `${code(stale)}${stale.json?.order_number ? `, created ${stale.json.order_number} from the superseded quote` : ""}`, stale.status === 409 && !stale.json?.order_id);
  const key = uid(), b = await shop("POST", "/api/orders", { quote_id: chosen.json.quote_id }, key), B = b.json?.order_id; if (B) opened.add(B);
  const replay = await shop("POST", "/api/orders", { quote_id: chosen.json.quote_id }, key), reuse = await shop("POST", "/api/orders", { quote_id: chosen.json.quote_id }); if (reuse.json?.order_id) opened.add(reuse.json.order_id);
  run.step("ORDER-B: Business Buyer, 50 garments → created once: a retry returns the same order and the used quote → 409 QUOTE_UNAVAILABLE", `${code(b)} ${b.json?.order_number}, total ${vnd(b.json?.total_vnd)}; retry ${replay.json?.order_id === B ? "same order" : "different"}; ${code(reuse)}`,
    b.status === 201 && Number(b.json.total_vnd) === total(50) && replay.json?.order_id === B && refused(reuse, 409, "QUOTE_UNAVAILABLE"));
  const gates = [["start sample", await staffAct(B, { action: "begin-sample", expected_version: 1 })], ["generate contract", await staffAct(B, { action: "generate-contract", expected_version: 1 })], ["start production", await staffAct(B, { action: "start-production", expected_version: 1 })], ["approve sample", await act(B, { action: "confirm-sample" })], ["pay deposit", await act(B, { action: "pay", purpose: "DEPOSIT" })], ["pay balance", await act(B, { action: "pay", purpose: "BALANCE" })]];
  run.step("Before digital approval no later gate opens: sample, contract, production, sample approval, deposit and balance → 409 each, version unchanged", `${gates.map(([n, g]) => `${n} ${code(g)}`).join("; ")}; version ${await version(B)}`, gates.every(([, g]) => g.status === 409) && await version(B) === 1);
  const other = await call(staff, "POST", `/api/admin/orders/${B}/actions`, { cookie: sales, key: uid(), body: { action: "begin-sample", expected_version: 1 } });
  run.step("A Sales (not Sales Admin) cannot operate the order → 403", code(other), other.status === 403);

  const dispatch = async () => { // digital approval → sample started → dispatched
    const s1 = await act(B, { action: "approve-digital" }), s2 = await staffAct(B, { action: "begin-sample", expected_version: await version(B) }), s3 = await staffAct(B, { action: "dispatch-sample", expected_version: await version(B), carrier: "GHN", tracking_number: `SAMPLE-${uid().slice(0, 8)}` });
    return [s1, s2, s3].map(x => x.json?.status ?? code(x)); };
  const path = ["DigitalDesignApproved", "SampleInPreparation", "SampleShipped"], onPath = s => s.join() === path.join();
  let states = await dispatch();
  run.step("Sample cycle 1: approval → sample started → dispatched", states.join(" → "), onPath(states));
  const early = await staffAct(B, { action: "generate-contract", expected_version: await version(B) }), staleV = await staffAct(B, { action: "dispatch-sample", expected_version: 1, carrier: "GHN", tracking_number: "X" });
  run.step("Contract before sample approval → 409; a stale order version → 409 VERSION_CONFLICT", `${code(early)}; ${code(staleV)}`, early.status === 409 && refused(staleV, 409, "VERSION_CONFLICT"));

  const revisionQuote = (n = 50) => shop("POST", "/api/orders/quote", { design_id: design.design_id, order_id: B, ...business, size_quantities: sizes(n) });
  const revise = async (color, fee) => { // new design version → replacement quote → accepted on the same order
    await saveDesign(color); const q = await revisionQuote(), s = await shop("POST", "/api/orders", { quote_id: q.json?.quote_id }), o = (await order(B)).order;
    return { accepted: s.status === 200, text: `quote ${code(q)} fee ${vnd(q.json?.sample_fee_vnd)}, total ${vnd(q.json?.total_vnd)} (expected ${vnd(total(50, fee))}); accepting it ${code(s)}; order ${o.status}, cycle ${o.current_sample_cycle}, design version ${o.design_version_id === design.design_version_id ? "new" : "old"}`,
      ok: q.status === 201 && Number(q.json.sample_fee_vnd) === fee && Number(q.json.total_vnd) === total(50, fee) && s.json?.order_id === B && o.status === "AwaitingDigitalApproval" && o.design_version_id === design.design_version_id && Number(o.total_vnd) === total(50, fee) }; };
  const short = await act(B, { action: "request-sample-revision", reason: "Too big" });
  r = await act(B, { action: "request-sample-revision", reason: "SYS-INT-002: please change the garment colour of the sample." });
  run.step("Sample revision needs a reason of at least 10 characters (422); a valid one returns the order to AwaitingDigitalApproval, cycle 2", `${code(short)}; ${r.json?.status}, next cycle ${r.json?.next_sample_cycle}`, short.status === 422 && r.json?.status === "AwaitingDigitalApproval" && r.json?.next_sample_cycle === 2);
  const unchanged = await revisionQuote(), resized = await revisionQuote(60);
  run.step("A replacement quote for the unchanged design → 409 REVISED_DESIGN_REQUIRED; with another quantity → 409 REVISION_SNAPSHOT_MISMATCH", `${code(unchanged)}; ${code(resized)}`, refused(unchanged, 409, "REVISED_DESIGN_REQUIRED") && refused(resized, 409, "REVISION_SNAPSHOT_MISMATCH"));
  let fee = 0; // the sample fee the order has actually accepted, so later totals are judged on their own
  let v = await revise(colors[1], 0); run.step("First revision is free and keeps the order number", v.text, v.ok);
  states = await dispatch(); await act(B, { action: "request-sample-revision", reason: "SYS-INT-002: second revision of the sample colour." });
  v = await revise(colors[2 % colors.length], sampleFee); if (v.accepted) fee = sampleFee; run.step(`Sample cycle 2 dispatched, then the second revision adds one garment fee of ${vnd(sampleFee)}`, `${states.join(" → ")}; ${v.text}`, onPath(states) && v.ok);
  states = await dispatch(); await act(B, { action: "request-sample-revision", reason: "SYS-INT-002: third revision, design not revised yet." });
  const bypass = await act(B, { action: "approve-digital" });
  run.step("With a revision requested but no new design and quote, approving the rejected design again → refused (BR-015)", `${code(bypass)}${bypass.json?.status ? `, order moved to ${bypass.json.status} on the rejected design` : ""}`, bypass.status === 409);
  if (bypass.status === 409) { v = await revise(colors[0], 2 * sampleFee); if (v.accepted) fee = 2 * sampleFee; run.step("Third revision adds another garment fee", v.text, v.ok); states = await dispatch(); }
  else { const s2 = await staffAct(B, { action: "begin-sample", expected_version: await version(B) }), s3 = await staffAct(B, { action: "dispatch-sample", expected_version: await version(B), carrier: "GHN", tracking_number: `SAMPLE-${uid().slice(0, 8)}` }); states = [bypass.json.status, s2.json?.status, s3.json?.status]; }
  r = await act(B, { action: "confirm-sample" });
  run.step("Final sample dispatched; the Customer approves it → PendingContract", `${states.join(" → ")} → ${r.json?.status}`, onPath(states) && r.json?.status === "PendingContract");

  // --- Contract and signature
  const typed = { consent: true, typed_full_name: "Wrong Name" }, unsigned = await act(B, { action: "sign-contract", ...typed });
  detail = await staffOrder(B);
  const noTpl = await staffAct(B, { action: "generate-contract", expected_version: Number(detail.order.version) });
  run.step("Signing before a contract exists → 409 CONTRACT_NOT_READY; generating without a template → 422 TEMPLATE_REQUIRED", `${code(unsigned)}; ${code(noTpl)}`, refused(unsigned, 409, "CONTRACT_NOT_READY") && refused(noTpl, 422, "TEMPLATE_REQUIRED"));
  const tplB = detail.templates.find(t => t.language === "vi" && !/cá nhân/i.test(t.name)), generate = async () => staffAct(B, { action: "generate-contract", expected_version: await version(B), template_id: tplB.template_id, template_version: Number(tplB.active_version) });
  const first = await generate(), second = await generate(); detail = await staffOrder(B);
  run.step("Sales Admin generates the contract, then regenerates it: version 2 is Ready and version 1 Superseded, total equals the order", `${code(first)} v${first.json?.contract_version}; ${code(second)} v${second.json?.contract_version}; ${detail.contracts.map(c => `v${c.version} ${c.status}`).join(", ")}; total ${vnd(detail.contracts[0]?.contract_total_vnd)}`,
    second.json?.contract_version === 2 && detail.contracts.map(c => c.status).join() === "Ready,Superseded" && Number(detail.contracts[0].contract_total_vnd) === total(50, fee));
  const contract = (await order(B)).contract, link = (await call(store, "GET", `/api/orders/${B}/contracts/${contract.contract_id}/pdf`, { cookie: customer })).headers.get("location");
  const pdf = link ? Buffer.from(await (await fetch(link)).arrayBuffer()) : Buffer.alloc(0), hash = createHash("sha256").update(pdf).digest("hex");
  run.step("The Customer downloads the contract PDF and its SHA-256 equals the stored hash", `${pdf.length} bytes, ${pdf.subarray(0, 5)} header, hash ${hash === contract.content_sha256 ? "equal" : "different"}`, pdf.subarray(0, 5).toString() === "%PDF-" && hash === contract.content_sha256);
  const name = (await shop("GET", "/api/auth/session")).json?.full_name;
  const sign = { contract_id: contract.contract_id, content_sha256: contract.content_sha256 }, challenge = b => call(store, "POST", `/api/orders/${B}/signing-challenge`, { cookie: customer, body: { consent: true, ...sign, ...b } });
  const badPass = await challenge({ typed_full_name: name, password: `wrong-${uid()}` }), badName = await challenge({ typed_full_name: "Wrong Name", password: accounts.customer[1] });
  const noCode = await act(B, { action: "sign-contract", consent: true, typed_full_name: name, ...sign }), oldOne = await act(B, { action: "sign-contract", consent: true, typed_full_name: name, contract_id: first.json?.contract_id, content_sha256: first.json?.content_sha256 });
  run.step("Signing is refused with a wrong password (403), another name (422), no signing code (422) or the superseded version (409)", [badPass, badName, noCode, oldOne].map(code).join("; "),
    refused(badPass, 403, "REAUTH_FAILED") && refused(badName, 422, "NAME_MISMATCH") && refused(noCode, 422, "CHALLENGE_REQUIRED") && refused(oldOne, 409, "CONTRACT_CHANGED"));
  const ok = await challenge({ typed_full_name: name, password: accounts.customer[1] });
  r = await act(B, { action: "sign-contract", consent: true, typed_full_name: name, ...sign, signing_challenge: ok.json?.signing_challenge });
  const due = Math.floor(total(50, fee) * 0.5);
  run.step("With password and matching name the contract is Signed → AwaitingDeposit; deposit 50% rounded down plus balance equals the total", `challenge ${code(ok)}; ${code(r)} ${r.json?.order_status}, deposit ${vnd(r.json?.deposit_due_vnd)} + balance ${vnd(r.json?.balance_due_vnd)} = ${vnd(total(50, fee))}`,
    r.json?.order_status === "AwaitingDeposit" && r.json.deposit_due_vnd === due && r.json.deposit_due_vnd + r.json.balance_due_vnd === total(50, fee));
  const mine = await order(B); detail = await staffOrder(B);
  const fields = ["order_number", "status", "total_vnd", "current_sample_cycle", "sample_fee_vnd", "version", "design_version_id"];
  run.step("Customer and Staff show the same order; no payment exists and the balance cannot be paid yet (409)", `${fields.filter(f => String(mine.order[f]) !== String(detail.order[f])).join(", ") || "all compared fields equal"}; status ${detail.order.status}, cycle ${detail.order.current_sample_cycle}, payments ${detail.payments.length}; ${code(r = await act(B, { action: "pay", purpose: "BALANCE" }))}`,
    fields.every(f => String(mine.order[f]) === String(detail.order[f])) && detail.payments.length === 0 && refused(r, 409, "PAYMENT_NOT_AVAILABLE"));

  // --- Cancellation before the deposit
  const now = Number(mine.order.version), noReason = await act(B, { action: "cancel", expected_version: now }), oldV = await act(B, { action: "cancel", expected_version: now - 1, reason: "SYS-INT-002 stale" });
  r = await act(B, { action: "cancel", expected_version: now, reason: "SYS-INT-002 integration run, stopped before the deposit" }); if (r.json?.status === "Cancelled") opened.delete(B);
  const twice = await act(B, { action: "cancel", expected_version: now + 1, reason: "SYS-INT-002 repeat" }), late = await act(B, { action: "pay", purpose: "DEPOSIT" });
  run.step("The Customer cancels before the deposit: no reason → 422, stale version → 409, then Cancelled with no refund; a second cancel and a deposit → 409", `${code(noReason)}; ${code(oldV)}; ${r.json?.status}, refunds ${r.json?.refund_requests}; ${code(twice)}; ${code(late)}`,
    noReason.status === 422 && refused(oldV, 409, "VERSION_CONFLICT") && r.json?.status === "Cancelled" && r.json.refund_requests === 0 && refused(twice, 409, "CANCEL_NOT_ALLOWED") && refused(late, 409, "PAYMENT_NOT_AVAILABLE"));
  const endMine = await order(B), endStaff = await staffOrder(B);
  run.step("Final state: Cancelled on both sites, signed contract Voided, earlier contract still on record, no payments", `Customer ${endMine.order.status}, Staff ${endStaff.order.status}; ${endStaff.contracts.map(c => `v${c.version} ${c.status}`).join(", ")}; payments ${endStaff.payments.length}`,
    endMine.order.status === "Cancelled" && endStaff.order.status === "Cancelled" && endStaff.contracts.map(c => c.status).join() === "Voided,Superseded" && endStaff.payments.length === 0);
} catch (e) {
  run.step("The flow runs to the end", `Stopped: ${e.message}`, false);
} finally {
  const extra = [...opened], done = [];
  for (const id of extra) { const o = (await order(id))?.order; const r = o && await act(id, { action: "cancel", expected_version: Number(o.version), reason: "SYS-INT-002 cleanup" }); done.push(`${o?.order_number ?? id.slice(0, 8)} ${r?.json?.status ?? code(r ?? { status: "?" })}`); }
  if (extra.length) run.step("Cleanup: orders left open by a failed check are cancelled", done.join("; "), done.every(d => d.endsWith("Cancelled")));
  await signOutAll();
}
run.write(dir);
writeFileSync(`${dir}/expected.json`, JSON.stringify(exp, null, 2) + "\n");
