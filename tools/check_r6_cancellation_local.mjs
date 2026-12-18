// R6-1 local acceptance: cancellation, simulated refunds and late deposit through the real localhost APIs.
// Creates synthetic orders for the demo Customer. Usage: R6_SIGNER_NAME="<demo profile name>" node tools/check_r6_cancellation_local.mjs
import assert from "node:assert/strict";
process.loadEnvFile(new URL("../.env", import.meta.url));

const store = process.env.STOREFRONT_ORIGIN, staff = process.env.STAFF_ORIGIN, signer = process.env.R6_SIGNER_NAME;
for (const origin of [store, staff]) assert.ok(["localhost", "127.0.0.1"].includes(new URL(origin).hostname), "Local origins only");
assert.ok(signer && process.env.DEMO_CUSTOMER_PASSWORD && process.env.DEMO_STAFF_PASSWORD, "Missing signer name or demo passwords");

async function login(origin, email, password) {
  const r = await fetch(`${origin}/api/auth/login`, { method: "POST", headers: { Origin: origin, "Content-Type": "application/json" }, body: JSON.stringify({ email, password }) });
  assert.equal(r.status, 200, `login ${origin}`);
  return r.headers.get("set-cookie").split(";")[0];
}
const customer = await login(store, "demo.user07@example.invalid", process.env.DEMO_CUSTOMER_PASSWORD);
const admin = await login(staff, "demo.user01@example.invalid", process.env.DEMO_STAFF_PASSWORD);

async function call(origin, cookie, path, body) {
  const r = await fetch(`${origin}${path}`, { method: body ? "POST" : "GET", headers: { Origin: origin, Cookie: cookie, "Content-Type": "application/json", "Idempotency-Key": crypto.randomUUID() }, body: body && JSON.stringify(body) });
  return { status: r.status, body: await r.json() };
}
const ok = (res, label) => { assert.ok(res.status < 300, `${label}: ${res.status} ${JSON.stringify(res.body)}`); return res.body; };
const order = id => call(store, customer, `/api/orders/${id}`);
const act = (id, body) => call(store, customer, `/api/orders/${id}/actions`, body);
const staffOrder = async id => ok(await call(staff, admin, `/api/admin/orders/${id}`), "staff read");
const staffAct = async (id, action, extra = {}) => call(staff, admin, `/api/admin/orders/${id}/actions`, { action, expected_version: (await staffOrder(id)).order.version, ...extra });

// Synthetic order taken through deposit gate: "AwaitingDeposit" stops before paying, "Confirmed" pays the deposit.
async function orderAt(target) {
  const design = "e39a9769-153c-46e9-969d-ea34ab33172f";
  let quote;
  for (const size of ["S", "M", "L", "XL"]) {
    quote = await call(store, customer, "/api/orders/quote", { design_id: design, recipient_name: "R6 Synthetic Recipient", phone: "0900000000", address_line: "1 Synthetic Street", ward: "Phường Sài Gòn", province: "Thành phố Hồ Chí Minh", country: "VN", contact_phone: "0900000000", contact_email: "buyer@example.com", signer_position: "Director", size_quantities: { S: 0, M: 0, L: 0, XL: 0, [size]: 10 }, buyer_type: "BusinessBuyer", buyer_legal_name: "R6 Synthetic Buyer Co.", buyer_tax_id: "0000000000", billing_address: "1 Synthetic Street" });
    if (quote.status !== 422) break;
  }
  const { order_id: id } = ok(await call(store, customer, "/api/orders", { quote_id: ok(quote, "quote").quote_id }), "create");
  ok(await act(id, { action: "approve-digital" }), "approve digital");
  ok(await staffAct(id, "begin-sample"), "begin sample");
  ok(await staffAct(id, "dispatch-sample", { carrier: "Synthetic Carrier", tracking_number: `R6-${id.slice(0, 8)}` }), "dispatch sample");
  ok(await act(id, { action: "confirm-sample" }), "approve sample");
  // R6-3: generation uses an Active template; R6-4: signing needs a password-confirmed one-time challenge.
  const template = (await staffOrder(id)).templates[0];
  const contract = ok(await staffAct(id, "generate-contract", { template_id: template.template_id, template_version: template.active_version }), "generate contract");
  const bound = { consent: true, typed_full_name: signer, contract_id: contract.contract_id, content_sha256: contract.content_sha256 };
  const { signing_challenge } = ok(await call(store, customer, `/api/orders/${id}/signing-challenge`, { ...bound, password: process.env.DEMO_CUSTOMER_PASSWORD }), "signing challenge");
  ok(await act(id, { action: "sign-contract", ...bound, signing_challenge }), "sign");
  const attempt = ok(await act(id, { action: "pay", purpose: "DEPOSIT" }), "start deposit");
  if (target === "Confirmed") ok(await act(id, { action: "simulate-payment", payment_attempt_id: attempt.payment_attempt_id, outcome: "Succeeded" }), "deposit");
  return { id, attempt: attempt.payment_attempt_id };
}

// --prepare: only create one Confirmed and one AwaitingDeposit order for manual UAT, then sign out.
if (process.argv.includes("--prepare")) {
  const confirmed = await orderAt("Confirmed"), awaiting = await orderAt("AwaitingDeposit");
  console.log(`UAT Confirmed order: ${confirmed.id}\nUAT AwaitingDeposit order (pending deposit): ${awaiting.id}`);
  for (const [origin, cookie] of [[store, customer], [staff, admin]]) await fetch(`${origin}/api/auth/logout`, { method: "POST", headers: { Origin: origin, Cookie: cookie } });
  process.exit(0);
}

// A. Customer cancels a Confirmed order; Sales Admin records a failed refund, retries, then succeeds.
const a = await orderAt("Confirmed");
let data = ok(await order(a.id), "read A");
assert.equal(data.order.status, "Confirmed");
assert.equal((await act(a.id, { action: "cancel", reason: " ", expected_version: data.order.version })).status, 422, "blank reason rejected");
assert.equal((await act(a.id, { action: "cancel", reason: "Stale", expected_version: data.order.version - 1 })).status, 409, "stale version rejected");
ok(await act(a.id, { action: "cancel", reason: "Synthetic R6 check: budget changed", expected_version: data.order.version }), "customer cancel");
data = ok(await order(a.id), "read A cancelled");
assert.equal(data.order.status, "Cancelled");
assert.equal(data.order.cancelled_from_status, "Confirmed");
assert.equal(data.contract.status, "Voided");
assert.equal(data.refunds.length, 1);
assert.equal(data.refunds[0].status, "Pending");
assert.equal(Number(data.refunds[0].amount_vnd), Number(data.payments.find(p => p.status === "Succeeded").amount_vnd), "refund equals captured deposit");
assert.equal((await act(a.id, { action: "cancel", reason: "Again", expected_version: data.order.version })).status, 409, "cancel twice rejected");
assert.equal((await staffAct(a.id, "start-production")).status, 409, "no production after cancellation");
assert.equal((await staffAct(a.id, "settle-refund", { refund_id: data.refunds[0].refund_id, outcome: "Failed" })).status, 422, "failure needs a reason");
ok(await staffAct(a.id, "settle-refund", { refund_id: data.refunds[0].refund_id, outcome: "Failed", failure_reason: "Simulated bank decline" }), "refund failed");
assert.equal((await staffAct(a.id, "settle-refund", { refund_id: data.refunds[0].refund_id, outcome: "Succeeded" })).status, 409, "settled refund is final");
ok(await staffAct(a.id, "request-refunds"), "retry refund");
assert.equal((await staffAct(a.id, "request-refunds")).status, 409, "no duplicate open refund");
let refunds = (await staffOrder(a.id)).refunds;
ok(await staffAct(a.id, "settle-refund", { refund_id: refunds.find(r => r.status === "Pending").refund_id, outcome: "Succeeded" }), "refund succeeded");
refunds = ok(await order(a.id), "read A refunds").refunds;
assert.deepEqual(refunds.map(r => r.status), ["Failed", "Succeeded"]);
console.log(`PASS A ${a.id}: Confirmed → Cancelled, contract Voided, refund Failed → retried → Succeeded`);

// B. Sales Admin cancels before deposit; the pending deposit then succeeds late and is refunded without reopening.
const b = await orderAt("AwaitingDeposit");
assert.equal((await staffAct(b.id, "cancel-order")).status, 422, "staff reason required");
ok(await staffAct(b.id, "cancel-order", { reason: "Synthetic R6 check: duplicate order" }), "staff cancel");
data = ok(await order(b.id), "read B");
assert.equal(data.order.status, "Cancelled");
assert.equal(data.refunds.length, 0, "nothing captured, nothing refunded");
const late = ok(await act(b.id, { action: "simulate-payment", payment_attempt_id: b.attempt, outcome: "Succeeded" }), "late deposit");
assert.equal(late.order_status, "Cancelled");
data = ok(await order(b.id), "read B late");
assert.equal(data.order.status, "Cancelled", "late deposit does not reopen the order");
assert.equal(data.refunds.length, 1);
assert.equal(data.refunds[0].status, "Pending");
assert.ok(data.events.some(e => e.event_type === "LateDepositReceived"));
console.log(`PASS B ${b.id}: Sales Admin pre-deposit cancel; late deposit recorded and refund requested`);

// C. A Completed order cannot be cancelled.
const done = ok(await call(store, customer, "/api/orders?status=Completed"), "list completed").orders[0];
if (done) { assert.equal((await act(done.order_id, { action: "cancel", reason: "Too late", expected_version: done.version })).status, 409); console.log("PASS C: Completed order cancellation rejected with 409"); }

for (const [origin, cookie] of [[store, customer], [staff, admin]]) await fetch(`${origin}/api/auth/logout`, { method: "POST", headers: { Origin: origin, Cookie: cookie } });
console.log("Signed out both demo sessions.");
