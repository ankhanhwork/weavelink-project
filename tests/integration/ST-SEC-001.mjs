// ST-SEC-001 · Two Sales users with different assigned customers (MFG-08, MFG-07; S27, S28, S36, S37).
// Usage: node tests/integration/ST-SEC-001.mjs <new run folder> <expected.json from ST-SEC-001.expected.sql>
// Owner approval 2026-12-18: sign in the second synthetic Sales, move the demo Customer's lead to the UAT Sales for the run and
// back, and create a lead and an order for the UAT Customer. The lead always returns to its first owner, even after a failure.
import { readFileSync, writeFileSync } from "node:fs";
import { chromium } from "@playwright/test";
import { Run, accounts, call, code, signIn, signOutAll, staff, store } from "./lib.mjs";

const [dir, expectedPath] = process.argv.slice(2), exp = JSON.parse(readFileSync(expectedPath, "utf8"));
const spec = p => `../../../../../../../docs/spec/${p}`, uid = () => crypto.randomUUID();
const run = new Run({ id: "ST-SEC-001", title: "Two Sales users, each limited to their own customer", app: "Staff", method: "06_security", script: "tests/integration/ST-SEC-001.mjs", revision: "2026-12-18",
  requirement: `[S28](${spec("screens/S28-sales-pipeline.md")}) §3.1 to §3.3; [S27](${spec("screens/S27-admin-sales-pipeline.md")}) TR-08; [S36](${spec("screens/S36-staff-orders.md")}) and [S37](${spec("screens/S37-staff-order-detail.md")}) assigned-customer orders, read-only; [MFG-07](${spec("specs/spec-MFG-07.md")}) F-ORD-005`,
  dataset: "SALES-A = UAT Sales (`SUPABASE_UAT_SALES_EMAIL`) with CUSTOMER-A = demo Customer; SALES-B = synthetic `demo.user02` with CUSTOMER-B = UAT Customer (`customer@dony.com`); demo Sales Admin",
  preconditions: `Both local apps running. Order counts and the first owner of LEAD-A read by [ST-SEC-001.expected.sql](../../../../../../../tests/integration/ST-SEC-001.expected.sql) at ${exp.computed_at}, saved as [expected.json](expected.json)`,
  cleanup: "LEAD-A returns to its first owner at the same stage (version +2, two assignment records and their notices). REQUEST-B and ORDER-B end Cancelled (kept). LEAD-B stays open with SALES-B for SYS-E2E-001. Sessions signed out.",
  limits: "- Writes to the shared class database, all synthetic: two reassignments of LEAD-A, one design request with the lead it opens, its assignment, one order, and the related events and notices.\n- Covers the Sales role with one customer each. Team members who hold several roles were not signed in." });

const admin = await signIn(staff, accounts.salesAdmin), A = { name: "SALES-A", cookie: await signIn(staff, accounts.sales) }, B = { name: "SALES-B", cookie: await signIn(staff, accounts.salesB) };
const custA = await signIn(store, accounts.customer), custB = await signIn(store, accounts.customerB);
const get = (path, cookie) => call(staff, "GET", path, { cookie });
const lead = (body, cookie = admin) => call(staff, "POST", "/api/sales/pipeline", { cookie, key: uid(), body });
const who = async (origin, cookie) => (await call(origin, "GET", "/api/auth/session", { cookie })).json;
for (const s of [A, B]) s.user = (await who(staff, s.cookie)).user_id;
A.customer = await who(store, custA); B.customer = await who(store, custB);
const openLead = async id => (await get("/api/sales/pipeline?page_size=100", admin)).json.leads.find(l => l.customer_id === id && !l.pipeline_stage.startsWith("CLOSED_"));
const detail = async id => (await get(`/api/sales/pipeline/${id}`, admin)).json.lead;
const assign = async (id, user) => lead({ action: "assign", consultation_id: id, expected_version: Number((await detail(id)).version), sales_user_id: user });
const first = exp.lead_a; A.lead = first.consultation_id;
let request, order, moved = false, browser;

try {
  // --- Fixture: one open lead per Sales. An open LEAD-B from an earlier run is closed first, so each run starts from Lead In.
  const left = await openLead(B.customer.user_id);
  if (left) await lead({ action: "stage", consultation_id: left.consultation_id, expected_version: Number(left.version), target_stage: "CLOSED_LOST", fields: { lost_reason: "Duplicate" } });
  const product = (await call(store, "GET", "/api/catalog?page_size=100")).json.products.find(p => p.category === "Polo");
  const r = await call(store, "POST", "/api/design-requests", { cookie: custB, key: uid(), body: { buyer_type: "BusinessBuyer", product_id: product.product_id, requirements: "In logo một màu lên ngực trái, 40 áo polo (ST-SEC-001)." } });
  request = r.json?.request_id;
  const opened = await openLead(B.customer.user_id); B.lead = opened?.consultation_id;
  const before = [await get(`/api/sales/pipeline/${B.lead}`, A.cookie), await get(`/api/sales/pipeline/${B.lead}`, B.cookie)];
  run.step("CUSTOMER-B sends a design request → a lead opens in Lead In; neither Sales can open it yet (404 each)", `${code(r)}; LEAD-B ${opened?.pipeline_stage}, ${opened?.customer_model}; ${before.map(code).join("; ")}`,
    r.status === 200 && opened?.pipeline_stage === "LEAD_IN" && before.every(x => x.status === 404));
  // The other Sales writes check the owner with "is distinct from"; the interaction function compares with "<>", which a missing owner passes.
  const unowned = { consultation_id: B.lead }, early = [["interaction", await lead({ action: "interaction", ...unowned, interaction_type: "General", channel: "Other", summary: "ST-SEC-001 refusal probe on a lead without an owner", occurred_at: new Date().toISOString() }, A.cookie)], ["note", await lead({ action: "note", ...unowned, body: "ST-SEC-001 refusal probe", pinned: false }, A.cookie)], ["stage", await lead({ action: "stage", ...unowned, expected_version: Number(opened.version), target_stage: "CONTACTED", fields: {} }, A.cookie)]];
  const stored = (await get(`/api/sales/pipeline/${B.lead}`, admin)).json, saved = JSON.stringify(stored).includes("refusal probe on a lead without an owner");
  run.step("A Sales cannot write to a Lead In lead that has no owner yet → 404 each, nothing stored (S28 §3.1)", `${early.map(([n, x]) => `${n} ${code(x)}`).join("; ")}; interaction stored on the lead: ${saved}`, early.every(([, x]) => x.status === 404) && !saved);
  const toB = await assign(B.lead, B.user), toA = await assign(A.lead, A.user); moved = toA.status === 200;
  run.step("Sales Admin assigns LEAD-B to SALES-B and reassigns LEAD-A to SALES-A; LEAD-A keeps its stage", `LEAD-B ${code(toB)} ${toB.json?.pipeline_stage}; LEAD-A ${code(toA)} ${first.stage} → ${toA.json?.pipeline_stage}`, toB.json?.pipeline_stage === "ASSIGNED" && toA.json?.pipeline_stage === first.stage);
  if (!moved || toB.status !== 200) throw new Error("Fixture assignment failed");

  // ORDER-B, so that each Sales has an own and a foreign order
  const rules = (await call(store, "GET", `/api/designs/workspace?product_id=${product.product_id}`, { cookie: custB })).json.rules, fabric = rules.fabrics[0];
  const method = rules.methods.find(m => !m.light_only && Number(m.min_cotton_pct ?? 0) <= Number(fabric.cotton_pct) && Number(m.min_polyester_pct ?? 0) <= Number(fabric.polyester_pct) && !rules.overrides.some(o => o.material === fabric.label && o.method_id === m.id && !o.allowed));
  const design = (await call(store, "POST", "/api/designs", { cookie: custB, key: uid(), body: { product_id: product.product_id, product_version_id: rules.product_version_id, expected_version: 0, configuration: { color: (rules.material_colors?.[fabric.label] ?? rules.colors)[0], material: fabric.label, print_method: method.id, placements: [] } } })).json;
  const form = (await call(store, "GET", `/api/orders/new?design_id=${design.design_id}`, { cookie: custB })).json.design;
  const quote = await call(store, "POST", "/api/orders/quote", { cookie: custB, key: uid(), body: { design_id: design.design_id, buyer_type: "BusinessBuyer", buyer_legal_name: "Công ty Mẫu", buyer_tax_id: "0000000000", billing_address: "1 Đường Mẫu", recipient_name: "Người nhận mẫu", phone: "0900000000", address_line: "1 Đường Mẫu", ward: "Phường Sài Gòn", province: "Thành phố Hồ Chí Minh", country: "VN", contact_phone: "0900000000", contact_email: "buyer@example.com", signer_position: "Giám đốc", size_quantities: Object.fromEntries(form.sizes.map((s, i) => [s, i === 1 ? form.min_order_quantity : 0])) } });
  order = (await call(store, "POST", "/api/orders", { cookie: custB, key: uid(), body: { quote_id: quote.json?.quote_id } })).json;
  const ordersA = (await call(store, "GET", "/api/orders", { cookie: custA })).json;
  A.order = ordersA.orders[0]; B.order = order; A.total = exp.orders_a; B.total = exp.orders_b + 1; A.cases = exp.cases_a; B.cases = exp.cases_b + 2;
  A.design = (await get(`/api/admin/orders/${A.order.order_id}`, admin)).json.order.design_id; B.design = design.design_id;
  run.step("Fixture: each customer has an order; CUSTOMER-B's is new", `ORDER-A ${A.order.order_number}; ORDER-B ${order?.order_number ?? code(quote)}, ${order?.status}`, !!order?.order_id && ordersA.total === exp.orders_a);
  if (!order?.order_id) throw new Error("No ORDER-B");

  // --- The same checks from both sides
  for (const [me, other] of [[A, B], [B, A]]) {
    const own = [], all = async (paths, want) => { const out = []; for (const [name, path] of paths) { const x = await get(path, me.cookie); out.push([name, x.status, want(x)]); } return out; };
    const show = xs => xs.map(([n, s]) => `${n} ${s}`).join("; ");
    const board = (await get("/api/sales/pipeline?page_size=100", me.cookie)).json; board.leads = board.leads.filter(l => !l.pipeline_stage.startsWith("CLOSED_"));
    const cases = (await get("/api/sales/pipeline?cases=1&period=all&page_size=100", me.cookie)).json;
    run.step(`${me.name}: the pipeline shows the own open lead only, and exactly the own customer's cases`, `${board.leads.length} open lead(s), own: ${board.leads.every(l => l.consultation_id === me.lead)}; ${cases.total} cases (expected ${me.cases}), other order listed: ${cases.cases.some(c => c.order_id === other.order.order_id)}; can_assign ${board.can_assign}`,
      board.leads.length === 1 && board.leads[0].consultation_id === me.lead && cases.total === me.cases && cases.cases.some(c => c.order_id === me.order.order_id) && !cases.cases.some(c => c.order_id === other.order.order_id) && board.can_assign === false && cases.can_assign === false);
    const orders = (await get("/api/admin/orders?page_size=100", me.cookie)).json, find = (await get(`/api/admin/orders?q=${other.order.order_number}`, me.cookie)).json;
    run.step(`${me.name}: the order list holds exactly the own customer's orders, read-only; searching the other customer's order number finds nothing`, `total ${orders.total} (expected ${me.total}), can_operate ${orders.can_operate}, includes own ${orders.orders.some(o => o.order_id === me.order.order_id)}; search ${find.total}`,
      orders.total === me.total && orders.can_operate === false && orders.orders.some(o => o.order_id === me.order.order_id) && !orders.orders.some(o => o.order_id === other.order.order_id) && find.total === 0);
    const paths = x => [["lead", `/api/sales/pipeline/${x.lead}`], ["lead (Sales view)", `/api/sales/pipeline/${x.lead}?scope=sales`], ["lead orders", `/api/sales/pipeline/${x.lead}/orders`], ["order", `/api/admin/orders/${x.order.order_id}`], ["order in pipeline", `/api/sales/pipeline/order/${x.order.order_id}`], ["order case", `/api/sales/pipeline/case/${x.order.order_id}?by=order`], ["design context", `/api/consultant/design-workspace?lead_id=${x.lead}`]];
    const mine = await all(paths(me), x => x.status === 200), theirs = await all([...paths(other), ["design", `/api/consultant/design-workspace?design_id=${other.design}`]], x => x.status === 404);
    run.step(`${me.name}: own lead, order and design records open (200)`, show(mine), mine.every(x => x[2]));
    run.step(`${me.name}: the same addresses for the other customer → 404, existence not disclosed`, show(theirs), theirs.every(x => x[2]));
    const was = await detail(other.lead), target = { consultation_id: other.lead }, v = { ...target, expected_version: Number(was.version) };
    const writes = [["move stage", { action: "stage", ...v, target_stage: "CONTACTED", fields: {} }], ["edit", { action: "edit", ...v, fields: { requirement_summary: "ST-SEC-001 must not be saved" } }], ["note", { action: "note", ...target, body: "ST-SEC-001 must not be saved", pinned: false }], ["interaction", { action: "interaction", ...target, interaction_type: "General", channel: "Phone", summary: "ST-SEC-001 must not be saved", occurred_at: new Date().toISOString() }], ["review", { action: "review", ...target, body: "ST-SEC-001 must not be saved", request_type: "CommittedDueDateChange" }], ["technical flag", { action: "set_technical", ...v, required: true, reason: "ST-SEC-001" }]];
    const out = []; for (const [n, b] of writes) out.push([n, (await lead(b, me.cookie)).status]);
    const now = await detail(other.lead);
    run.step(`${me.name}: writing to the other lead → 404 each, lead unchanged`, `${show(out)}; version ${was.version} → ${now.version}, stage ${was.pipeline_stage} → ${now.pipeline_stage}`, out.every(([, s]) => s === 404) && now.version === was.version && now.pipeline_stage === was.pipeline_stage);
    const mineV = Number((await detail(me.lead)).version);
    const adminOnly = [["take the other lead", await lead({ action: "assign", ...v, sales_user_id: me.user }, me.cookie)], ["give away the own lead", await lead({ action: "assign", consultation_id: me.lead, expected_version: mineV, sales_user_id: other.user }, me.cookie)], ["Lead In stage", await get("/api/sales/pipeline?stage=LEAD_IN", me.cookie)], ["filter by owner", await get(`/api/sales/pipeline?owner=${other.user}`, me.cookie)],
      ["cancel the own order", await call(staff, "POST", `/api/admin/orders/${me.order.order_id}/actions`, { cookie: me.cookie, key: uid(), body: { action: "cancel-order", reason: "ST-SEC-001 refusal probe", expected_version: 999999 } })], ["payments", await get("/api/admin/payments", me.cookie)], ["design request queue", await call(staff, "POST", "/api/admin/design-requests", { cookie: me.cookie, key: uid(), headers: { "x-design-request-id": request }, body: { action: "review", expected_version: 1 } })]];
    run.step(`${me.name}: Sales Admin work is refused (403), also on the own customer`, adminOnly.map(([n, x]) => `${n} ${code(x)}`).join("; "), adminOnly.every(([, x]) => x.status === 403));
    const notices = (await get("/api/notifications", me.cookie)).json;
    own.push(...notices.notifications.filter(n => n.can_open)); const text = JSON.stringify(notices);
    run.step(`${me.name}: notices do not name the other customer or order`, `${notices.total} notices, ${own.length} can be opened`, !text.includes(other.customer.full_name) && !text.includes(other.order.order_number));
  }

  // --- What each Sales sees on screen
  browser = await chromium.launch();
  const shots = run.shots = [];
  for (const [me, other] of [[A, B], [B, A]]) {
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: "en-US", timezoneId: "Asia/Ho_Chi_Minh" }), page = await context.newPage(), [name, ...value] = me.cookie.split("=");
    await context.addCookies([{ name, value: value.join("="), url: staff.replace("http:", "https:"), secure: true, httpOnly: true, sameSite: "Lax" }]);
    await page.goto(`${staff}/consultant/pipeline`); await page.locator(".pipeline-lead-card").first().waitFor({ timeout: 60_000 });
    const cards = await page.locator(".pipeline-lead-card").count(), board = await page.locator("main").innerText(), foreign = [other.customer.full_name, other.order.order_number].filter(t => board.includes(t)), file = `${me.name.toLowerCase()}_pipeline.png`; shots.push([file, await page.screenshot()]);
    await page.goto(`${staff}/consultant/customers`); await page.locator("tbody tr").first().waitFor({ timeout: 60_000 });
    const row = async x => { const t = page.locator("tbody tr").filter({ hasText: x.customer.full_name }); return await t.count() ? { text: await t.innerText(), link: await t.locator("a.cust-name").count() } : null; };
    const mine = await row(me), theirs = await row(other), email = other === A ? accounts.customer[0] : accounts.customerB[0];
    const dirFile = `${me.name.toLowerCase()}_customers.png`; shots.push([dirFile, await page.screenshot()]);
    const profile = await page.goto(`${staff}/consultant/customers/${other.customer.user_id}`); await page.waitForTimeout(2500); const body = await page.locator("body").innerText();
    run.step(`${me.name} in the browser: pipeline and customer list show the own customer; the other one is absent, or at most a closed past assignment without email or link`, `Pipeline: ${cards} cards, other customer's name or order: ${foreign.length ? foreign.join() : "absent"}. Customers: own ${mine?.link ? "link" : "missing"}, other ${theirs ? `"Previously assigned" ${/Previously assigned/.test(theirs.text)}, links ${theirs.link}, email shown ${theirs.text.includes(email)}` : "absent"}. Other profile page: ${profile.status()}, name shown ${body.includes(other.customer.full_name)}`,
      cards > 0 && foreign.length === 0 && mine?.link === 1 && (!theirs || (/Previously assigned/.test(theirs.text) && theirs.link === 0 && !theirs.text.includes(email))) && !body.includes(other.customer.full_name) && !body.includes(email), `[pipeline](${file}), [customers](${dirFile})`);
    await context.close();
  }

  // --- Access ends with the assignment
  const back = await assign(A.lead, first.owner_user_id); moved = back.status !== 200;
  const gone = [await get(`/api/sales/pipeline/${A.lead}`, A.cookie), await get(`/api/admin/orders/${A.order.order_id}`, A.cookie), await get(`/api/consultant/design-workspace?lead_id=${A.lead}`, A.cookie)], empty = (await get("/api/admin/orders", A.cookie)).json, none = (await get("/api/sales/pipeline", A.cookie)).json, keep = await get(`/api/admin/orders/${B.order.order_id}`, B.cookie), end = await detail(A.lead);
  run.step("LEAD-A goes back to its first owner → SALES-A loses lead, orders and design access at once; SALES-B keeps theirs", `${code(back)}, stage ${end.pipeline_stage}, first owner ${end.owner_user_id === undefined ? "checked by SQL" : end.owner_user_id === first.owner_user_id}; SALES-A ${gone.map(code).join("; ")}, ${none.leads.length} leads, ${empty.total} orders; SALES-B ORDER-B ${code(keep)}`,
    back.status === 200 && end.pipeline_stage === first.stage && gone.every(x => x.status === 404) && none.leads.length === 0 && empty.total === 0 && keep.status === 200);
} catch (e) { run.step("The run reaches its end", `Stopped: ${e.message}`.replaceAll("|", "/").slice(0, 400), false); }
finally {
  await browser?.close();
  const done = [];
  if (moved) { const x = await assign(A.lead, first.owner_user_id); done.push(`LEAD-A returned ${code(x)}`); }
  if (order?.order_id) { const o = (await call(store, "GET", `/api/orders/${order.order_id}`, { cookie: custB })).json.order; const x = await call(store, "POST", `/api/orders/${order.order_id}/actions`, { cookie: custB, key: uid(), body: { action: "cancel", expected_version: Number(o.version), reason: "ST-SEC-001 finished" } }); done.push(`ORDER-B ${x.json?.status ?? code(x)}`); }
  if (request) { const x = await call(store, "POST", `/api/design-requests/${request}/cancel`, { cookie: custB, key: uid(), body: { expected_version: 1 } }); done.push(`REQUEST-B ${x.json?.state ?? code(x)}`); }
  run.step("Cleanup: ORDER-B and REQUEST-B end Cancelled", done.join("; "), done.filter(d => d.endsWith("Cancelled")).length === 2);
  await signOutAll();
}
run.write(dir);
writeFileSync(`${dir}/expected.json`, JSON.stringify(exp, null, 2) + "\n");
for (const [file, data] of run.shots ?? []) writeFileSync(`${dir}/${file}`, data);
