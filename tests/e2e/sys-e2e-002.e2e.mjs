// SYS-E2E-002 · Design request journey in the browser: Customer → Staff → Customer (MFG-05, MFG-08; S24, S26, S27, S29).
// Writes synthetic data to the shared class database, so it runs only with a new evidence folder:
//   RUN_DIR=docs/testing/test_evidence/staff/03_e2e/SYS-E2E-002_design-request-journey/run-NNN_YYYY-MM-DD npx playwright test -c tests/e2e/playwright.config.mjs sys-e2e-002
import { writeFileSync } from "node:fs";
import { expect, test } from "@playwright/test";
import { Run, accounts, staff, store } from "../integration/lib.mjs";

const dir = process.env.RUN_DIR;
test.skip(!dir, "Set RUN_DIR to a new evidence folder; this journey writes to the shared database.");
// No trace or automatic screenshot: a trace would store the typed test passwords.
test.use({ trace: "off", screenshot: "off" });

const FEE = 150000, spec = p => `../../../../../../../docs/spec/${p}`;
const vnDate = days => new Date(Date.now() + 7 * 36e5 + days * 864e5).toISOString().slice(0, 10);
const loaded = async img => { await expect(img).toBeVisible(); await expect.poll(() => img.evaluate(i => i.complete && i.naturalWidth)).toBeGreaterThan(0); };

test("SYS-E2E-002 design request journey", async ({ browser }) => {
  test.setTimeout(420_000);
  const wait = expect.configure({ timeout: 20_000 });
  const run = new Run({ id: "SYS-E2E-002", title: "Design request journey in the browser", app: "Storefront and Staff (shared)", script: "tests/e2e/sys-e2e-002.e2e.mjs", method: "03_e2e", revision: "2026-12-18 (reload after saving a draft)",
    command: "`RUN_DIR=<this run folder> npx playwright test -c tests/e2e/playwright.config.mjs sys-e2e-002`",
    requirement: `[MFG-05](${spec("specs/spec-MFG-05.md")}); [S24](${spec("screens/S24-design-service-request.md")}); [S26](${spec("screens/S26-design-request-detail.md")}) acceptance 1, 3, 4, 7 and 8; [S27](${spec("screens/S27-admin-sales-pipeline.md")}) §3.11; [S29](${spec("screens/S29-staff-design-workspace.md")})`,
    dataset: "Demo Customer (`DEMO_CUSTOMER_EMAIL`) and demo Sales Admin (`DEMO_STAFF_EMAIL`) in separate browser sessions; a Published polo; generated PNG artwork",
    preconditions: `Both local apps running. The demo Customer has one open, classified and owned lead. Chromium ${browser.version()}, 1440 × 900, English interface`,
    cleanup: "The request ends Delivered and its approved design stays in the demo Customer's gallery and on the open lead (terminal, kept; no order is placed, so the accepted fee is not charged). If the journey stops before assignment, the request is cancelled. Both sessions are signed out.",
    limits: "- Writes to the shared class database, all synthetic: one design request, one design with two versions, one feedback, one reply, the accepted fee, and the related events and notifications. Images go from the browser to Storage through signed links, as in normal use; the links are not recorded.\n- Desktop Chromium only. Narrow screens and other browsers are not covered." });
  const shots = [], contexts = [], dialogs = [];
  const open = async () => { const c = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: "en-US", timezoneId: "Asia/Ho_Chi_Minh" }); contexts.push(c); const p = await c.newPage(); p.setDefaultTimeout(20_000); p.on("dialog", d => { dialogs.push(`${d.type()}: ${d.message()}`); void d.accept(); }); return p; };
  const shot = async (page, name) => { const file = `${String(shots.length + 1).padStart(2, "0")}_${name}.png`; shots.push([file, await page.screenshot()]); return `[${file}](${file})`; };
  // Each step returns what was seen; the first failure is recorded with a screenshot and ends the journey.
  const step = async (expected, page, name, fn) => { await test.step(expected, async () => {
    try { const observed = await fn(); run.step(expected, observed, true, name ? await shot(page, name) : undefined); }
    catch (e) { run.step(expected, String(e.message).replace(/\u001b\[[0-9;]*m/g, "").split("\n").slice(0, 3).join(" ").replaceAll("|", "/").slice(0, 400), false, await shot(page, "failure")); throw e; } }); };
  const art = async (text, color) => { const p = await browser.newPage({ viewport: { width: 400, height: 200 } }); await p.setContent(`<body style="margin:0;display:grid;place-items:center;height:200px;background:#fff;font:700 44px sans-serif;color:${color}">${text}</body>`); const b = await p.screenshot(); await p.close(); return { name: "artwork.png", mimeType: "image/png", buffer: b }; };
  const signIn = async (page, [email, password]) => { await page.getByLabel("Email address").fill(email); await page.getByLabel("Password", { exact: true }).fill(password); await page.getByRole("button", { name: "Sign in", exact: true }).click(); };

  const customer = await open(), admin = await open();
  let id, url, caseUrl, workspaceUrl, old;
  const detail = label => customer.locator(".dr-request dl > div").filter({ has: customer.locator("dt", { hasText: label }) }).locator("dd");
  const state = async () => { await customer.goto(url); await customer.getByRole("tab", { name: "Request details" }).click(); return (await detail("Status").innerText()).trim(); };
  try {
    const product = (await (await customer.request.get(`${store}/api/catalog?page_size=100`)).json()).products.find(p => p.category === "Polo");
    await step("Signed-out visitor chooses Request design service on a product → sign-in, then back to the form for that product", customer, "request-form", async () => {
      await customer.goto(`${store}/products/${product.product_id}`);
      await customer.getByRole("link", { name: "Request design service" }).click();
      await wait(customer).toHaveURL(/\/login\?return_to=/);
      await signIn(customer, accounts.customer);
      await wait(customer).toHaveURL(`${store}/design-requests/new?product_id=${product.product_id}`);
      await wait(customer.getByRole("heading", { name: "Request a design" })).toBeVisible();
      await wait(customer.getByRole("button", { name: "Submit request" })).toBeEnabled();
      return "Login page, then the request form with the chosen product";
    });
    const text = "In logo công ty một màu lên ngực trái, 60 áo polo.";
    const requirements = customer.getByPlaceholder("Describe your design idea"), submit = customer.getByRole("button", { name: "Submit request" }), alert = customer.locator(".design-alert");
    await step("Requirements under 20 characters, then a deadline two days ahead → a clear error each time and the typed text is kept", customer, "validation", async () => {
      await customer.getByLabel("Ordering for").selectOption("BusinessBuyer");
      await requirements.fill("Too short"); await submit.click(); await wait(alert).toBeVisible(); const first = await alert.innerText();
      await requirements.fill(text); await customer.locator("input[name=requested_deadline]").fill(vnDate(2)); await submit.click();
      await wait(alert).toContainText("INVALID_DEADLINE"); const second = await alert.innerText();
      await expect(requirements).toHaveValue(text); await expect(customer).toHaveURL(/design-requests\/new/);
      return [first, second].map(x => x.split(" · ")[0].slice(0, 110)).join("; ");
    });
    await step("A valid request with a reference image → the request page shows Submitted and the reference image", customer, "submitted", async () => {
      await customer.locator("input[name=requested_deadline]").fill(vnDate(14));
      await customer.locator(".dr-drop input[type=file]").setInputFiles(await art("REFERENCE", "#555"));
      await submit.click(); await wait(customer).toHaveURL(/\/design-requests\/[0-9a-f-]{36}/);
      url = customer.url().split("?")[0]; id = url.split("/").pop();
      await wait(customer.locator(".dr-summary .dr-pill")).toHaveText("Submitted");
      await customer.getByRole("tab", { name: "Original references" }).click(); await loaded(customer.getByAltText("Original reference 1"));
      return `Request DR-${id.slice(0, 8).toUpperCase()}, Submitted, reference image displayed`;
    });

    const ref = `DR-${id.slice(0, 8).toUpperCase()}`, item = admin.locator(".lead-requests > li").filter({ hasText: `Request ${id.slice(0, 8)}` });
    await step("Sales Admin signs in, finds the request by its DR number in the Sales Pipeline and opens the full case", admin, "staff-case", async () => {
      await admin.goto(`${staff}/staff/login`); await signIn(admin, accounts.salesAdmin); await wait(admin).not.toHaveURL(/staff\/login/);
      await admin.goto(`${staff}/admin/pipeline`); await admin.getByRole("searchbox", { name: "Search" }).fill(ref);
      await admin.getByRole("button", { name: ref }).click(); await admin.getByRole("link", { name: "View full details" }).click();
      await wait(admin).toHaveURL(/\/admin\/pipeline\/case\//); caseUrl = admin.url();
      await wait(item.locator(".lead-request-state")).toHaveText("Submitted"); await expect(item.locator(".lead-request-text")).toHaveText(text);
      await item.scrollIntoViewIfNeeded(); return `${ref} found; Submitted, same requirements as the Customer typed`;
    });
    await step("Sales Admin starts the review and assesses it as Complex with a 150,000 VND fee → Fee proposed", admin, "fee-proposed", async () => {
      await item.getByRole("button", { name: "Start review" }).click(); await wait(item.locator(".lead-request-state")).toHaveText("Under review");
      await item.getByRole("radio", { name: "Complex" }).check(); await item.getByLabel("Rationale").fill("Cần vẽ lại logo."); await item.getByLabel("Proposed design fee (VND)").fill(String(FEE));
      await item.getByRole("button", { name: "Complete assessment" }).click(); await wait(item.locator(".lead-request-state")).toHaveText("Fee proposed");
      await item.scrollIntoViewIfNeeded(); return `Under review → Fee proposed; ${(await item.locator("dl > div", { hasText: "Design fee" }).innerText()).replace(/\s+/g, " ")}`;
    });
    await step("Customer sees the proposed fee and accepts it → Assigned, and the request can no longer be cancelled", customer, "fee-accepted", async () => {
      await expect.poll(state, { timeout: 20_000 }).toBe("Fee Proposed"); const fee = (await detail("Design fee").innerText()).trim(); expect(fee.replace(/\D/g, "")).toBe(String(FEE));
      await customer.getByRole("button", { name: "Accept this fee" }).click(); await wait(detail("Status")).toHaveText("Assigned");
      await expect(customer.getByRole("button", { name: "Accept this fee" })).toHaveCount(0); await expect(customer.getByRole("button", { name: "Cancel request" })).toHaveCount(0);
      return `Fee ${fee}; no confirmation popup; then Assigned, no Accept or Cancel button`;
    });

    const version = (n, s) => admin.locator(`.design-version-item[data-state="${s}"] summary h3`).filter({ hasText: new RegExp(`^Version ${n}$`) });
    const proof = async (n, label, color, note) => { await admin.getByLabel("Print file for production").setInputFiles(await art(label, color)); for (const [k, v] of [["X (mm)", 20], ["Y (mm)", 20], ["Width (mm)", 80], ["Height (mm)", 40]]) await admin.getByLabel(k).fill(String(v)); await admin.getByLabel("Change note").fill(note); await admin.getByRole("button", { name: "Save draft version" }).click(); await wait(version(n, "Draft")).toBeVisible(); await loaded(admin.getByAltText(`Front artwork, version ${n}`)); };
    await step("Staff opens the design workspace from the request and saves version 1 as a private draft", admin, "draft-v1", async () => {
      await admin.goto(caseUrl); await item.getByRole("link", { name: "Start design for this request" }).click();
      await wait(admin.getByRole("heading", { name: "Create or revise proof" })).toBeVisible(); await proof(1, "WEAVELINK V1", "#0b2a5b", "Bản đầu tiên"); workspaceUrl = admin.url();
      await version(1, "Draft").scrollIntoViewIfNeeded(); return "Version 1 · Draft, artwork displayed";
    });
    await step("Reloading the workspace after the save gives no unsaved-changes warning and an empty form; with an unsaved note it still warns (BUG-22)", admin, null, async () => {
      const start = dialogs.length; await expect(admin.getByLabel("Change note")).toHaveValue(""); await admin.reload(); await wait(version(1, "Draft")).toBeVisible(); const afterSave = dialogs.length - start;
      await admin.getByLabel("Change note").click(); await admin.keyboard.type("Chưa lưu"); await admin.reload(); await wait(version(1, "Draft")).toBeVisible(); const unsaved = dialogs.length - start - afterSave;
      expect([afterSave, unsaved]).toEqual([0, 1]); return `Warnings: ${afterSave} after the save, ${unsaved} with an unsaved note`;
    });
    await step("The Customer cannot see the private draft", customer, "draft-hidden", async () => {
      await customer.goto(url); await wait(customer.getByText("No shared versions yet")).toBeVisible(); await expect(customer.getByRole("button", { name: "Approve this version" })).toHaveCount(0); return "No shared versions yet, nothing to approve";
    });
    await step("Staff shares version 1 → the Customer sees the proof with its fabric and can approve or ask for changes", customer, "shared-v1", async () => {
      await admin.getByRole("button", { name: "Share current version with customer" }).click(); await wait(admin).not.toHaveURL(/design-workspace/); await admin.goto(workspaceUrl); await wait(version(1, "SharedForReview")).toBeVisible();
      await customer.goto(url); await wait(customer.locator(".dr-summary .dr-pill")).toHaveText("Shared For Review"); await loaded(customer.getByAltText("Front of design version 1"));
      await expect(customer.getByRole("button", { name: "Approve this version" })).toBeVisible(); await expect(customer.getByRole("button", { name: "Request revision" })).toBeVisible();
      return `Shared For Review; ${(await customer.locator(".dr-versions li p").nth(1).innerText()).trim()}`;
    });
    const change = "Cho logo màu đỏ và to hơn một chút.";
    await step("Customer requests a revision → it appears in the conversation and version 1 can no longer be approved", customer, "revision-requested", async () => {
      old = await customer.context().newPage(); old.setDefaultTimeout(20_000); old.on("dialog", d => void d.accept()); await old.goto(url); await wait(old.getByRole("button", { name: "Approve this version" })).toBeVisible();
      await customer.getByRole("button", { name: "Request revision" }).click();
      await customer.locator("textarea[name=change_request_text]").fill(change); await customer.locator("input[name=preferred_colour]").fill("red"); await customer.getByRole("button", { name: "Submit revision request" }).click();
      await wait(customer.locator(".dr-thread")).toContainText(change); await expect(customer.getByRole("button", { name: "Approve this version" })).toHaveCount(0); return "Change request and colour shown; no approve button";
    });
    await step("Approving version 1 from a tab opened earlier → refused, the revision request stands", old ?? customer, "old-tab-refused", async () => {
      await old.getByRole("button", { name: "Approve this version" }).click(); await old.getByRole("button", { name: "Approve", exact: true }).click(); await wait(old.locator(".design-alert")).toBeVisible(); const message = (await old.locator(".design-alert p").innerText()).split(" · ")[0];
      await customer.goto(url); await wait(customer.locator(".dr-thread")).toContainText(change); await expect(customer.getByText("Place order from this design")).toHaveCount(0); return message;
    });
    const answer = "Dạ, bản 2 em đã đổi logo sang màu đỏ.";
    await step("Staff reads the revision request, replies, then saves and shares version 2", admin, "shared-v2", async () => {
      await admin.goto(workspaceUrl); await wait(admin.getByText(change)).toBeVisible(); await admin.getByLabel("Reply (1–5000 characters)").fill(answer); await admin.getByRole("button", { name: "Send reply" }).click(); await wait(admin.locator(".design-version-item p", { hasText: answer })).toBeVisible();
      await proof(2, "WEAVELINK V2", "#b3261e", "Đổi logo sang màu đỏ"); await admin.getByRole("button", { name: "Share current version with customer" }).click(); await wait(admin).not.toHaveURL(/design-workspace/); await admin.goto(workspaceUrl); await wait(version(2, "SharedForReview")).toBeVisible(); await version(2, "SharedForReview").scrollIntoViewIfNeeded();
      return `Reply saved; Version 2 · SharedForReview; version 1 is ${await admin.locator(".design-version-item").last().getAttribute("data-state")}`;
    });
    await step("Customer sees version 2 as current, version 1 as previous and the reply, then approves version 2", customer, "approved-v2", async () => {
      await customer.goto(url); await wait(customer.getByText("Current version (v2)")).toBeVisible(); await expect(customer.getByText("Previous version (v1)")).toBeVisible(); await expect(customer.locator(".dr-thread")).toContainText(answer); await loaded(customer.getByAltText("Front of design version 2"));
      await customer.getByRole("button", { name: "Approve this version" }).click(); await customer.getByRole("button", { name: "Approve", exact: true }).click(); await wait(customer.locator(".dr-summary .dr-pill")).toHaveText("Approved");
      const order = customer.getByRole("link", { name: "Place order from this design" }); await expect(order).toHaveAttribute("href", /\/orders\/new\?design_id=/); return "Confirmed in the page dialog; then Approved, with an order link (not used)";
    });
    await step("Both sites agree: the request is Delivered, the design is orderable, and the fee is accepted", admin, "staff-delivered", async () => {
      const mine = await state(); expect(mine).toBe("Delivered"); await admin.goto(caseUrl); await wait(item.locator(".lead-request-state")).toHaveText("Delivered");
      const design = admin.locator(".lead-designs-list > li").first(); await expect(design.getByText("Orderable", { exact: true })).toBeVisible(); await item.scrollIntoViewIfNeeded();
      return `Customer ${mine}, Staff Delivered; design Orderable; ${(await item.locator("dl > div", { hasText: "Design fee" }).innerText()).replace(/\s+/g, " ")}`;
    });
  } finally {
    if (id && !run.passed) { // cancel only while the rules still allow it
      const r = (await (await customer.request.get(`${store}/api/design-requests/${id}`)).json()).request;
      if (r?.can_cancel) await customer.request.post(`${store}/api/design-requests/${id}/cancel`, { headers: { Origin: store, "Idempotency-Key": crypto.randomUUID() }, data: { expected_version: r.version } });
      const end = (await (await customer.request.get(`${store}/api/design-requests/${id}`)).json()).request; run.step("Cleanup after a stopped journey", `Request left ${end?.state}`, false);
    }
    for (const [page, origin] of [[customer, store], [admin, staff]]) await page.request.post(`${origin}/api/auth/logout`, { headers: { Origin: origin } });
    run.write(dir); for (const [file, data] of shots) writeFileSync(`${dir}/${file}`, data);
    console.log(`Dialogs: ${dialogs.join(" / ")}`);
    for (const c of contexts) await c.close();
  }
  expect(run.passed).toBe(true);
});
