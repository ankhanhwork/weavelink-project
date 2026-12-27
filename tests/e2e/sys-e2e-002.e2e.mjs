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
  const run = new Run({ id: "SYS-E2E-002", title: "Design request journey in the browser", app: "Storefront and Staff (shared)", script: "tests/e2e/sys-e2e-002.e2e.mjs", method: "03_e2e", revision: "2026-12-22 (final design published by Staff; the in-app review round was retired on 2026-12-19)",
    command: "`RUN_DIR=<this run folder> npx playwright test -c tests/e2e/playwright.config.mjs sys-e2e-002`",
    requirement: `[MFG-05](${spec("specs/spec-MFG-05.md")}); [S24](${spec("screens/S24-design-service-request.md")}); [S26](${spec("screens/S26-design-request-detail.md")}) ; [S27](${spec("screens/S27-admin-sales-pipeline.md")}) §3.11; [S54](${spec("screens/S54-sales-case-page.md")}); [S29](${spec("screens/S29-staff-design-workspace.md")})`,
    dataset: "Demo Customer (`DEMO_CUSTOMER_EMAIL`) and demo Sales Admin (`DEMO_STAFF_EMAIL`) in separate browser sessions; a Published polo; generated PNG artwork",
    preconditions: `Both local apps running. The demo Customer has one open, classified and owned lead. Chromium ${browser.version()}, 1440 × 900, English interface`,
    cleanup: "The request ends Delivered and its final design stays in the demo Customer's gallery and on the open lead (terminal, kept; no order is placed, so the accepted fee is not charged). If the journey stops before assignment, the request is cancelled. Both sessions are signed out.",
    limits: "- Writes to the shared class database, all synthetic: one design request, one design with two published versions, the accepted fee, and the related events and notifications. Images go from the browser to Storage through signed links, as in normal use; the links are not recorded.\n- Desktop Chromium only. Narrow screens and other browsers are not covered." });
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
  let id, url, caseUrl;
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
    await step("Empty requirements and a deadline two days ahead → both fields are marked and what was typed is kept", customer, "validation", async () => {
      await customer.getByLabel("Ordering for").selectOption("BusinessBuyer"); await customer.locator("input[name=contact_phone]").fill("0900000000"); await customer.locator("input[name=contact_email]").fill("customer@example.invalid");
      await requirements.fill(""); await customer.locator("input[name=requested_deadline]").fill(vnDate(2)); await submit.click();
      await wait(customer.locator("#err_requirements")).toBeVisible(); await expect(customer.locator("#err_requested_deadline")).toBeVisible(); await expect(alert).toBeVisible();
      const seen = [await customer.locator("#err_requirements").innerText(), await customer.locator("#err_requested_deadline").innerText()];
      await requirements.fill(text); await expect(customer.locator("#err_requirements")).toHaveCount(0); await expect(customer).toHaveURL(/design-requests\/new/);
      return seen.join("; ");
    });
    await step("A valid request with a reference image → the request page shows Submitted and the reference image", customer, "submitted", async () => {
      await customer.locator("input[name=requested_deadline]").fill(vnDate(14));
      await customer.locator(".dr-drop input[type=file]").setInputFiles(await art("REFERENCE", "#555"));
      await submit.click(); await customer.getByRole("button", { name: "View my request" }).click(); await wait(customer).toHaveURL(/\/design-requests\/[0-9a-f-]{36}/);
      url = customer.url().split("?")[0]; id = url.split("/").pop();
      await wait(customer.locator(".dr-summary .dr-pill")).toHaveText("Submitted");
      await customer.getByRole("tab", { name: "Original references" }).click(); await loaded(customer.getByAltText("Original reference 1"));
      return `Request YC-${id.slice(0, 8).toUpperCase()}, Submitted, reference image displayed`;
    });

    const ref = `YC-${id.slice(0, 8).toUpperCase()}`, row = admin.locator(".cd-designs > li").filter({ has: admin.getByRole("button", { name: ref, exact: true }) }), status = row.locator(".cd-drow > .pipeline-badge");
    // The case page has one tab per topic; open the request row only when it is still closed.
    const openCase = async () => { await admin.goto(caseUrl); await admin.getByRole("tab", { name: /^Design service/ }).click(); const button = row.getByRole("button", { name: ref, exact: true }); await wait(button).toBeVisible(); if (await button.getAttribute("aria-expanded") !== "true") await button.click(); await wait(row.locator(".cd-design-body")).toBeVisible(); };
    await step("Sales Admin signs in and opens the request link from a notice → the case page of that customer, with the request in Design service", admin, "staff-case", async () => {
      await admin.goto(`${staff}/staff/login`); await signIn(admin, accounts.salesAdmin); await wait(admin).not.toHaveURL(/staff\/login/);
      await admin.goto(`${staff}/admin/design-requests?request_id=${id}`); await wait(admin).toHaveURL(/\/admin\/pipeline\/case\//); caseUrl = admin.url();
      await openCase(); await wait(status).toHaveText("To assess"); await expect(row).toContainText(text);
      return `${ref}: To assess, same requirements as the Customer typed`;
    });
    await step("Sales Admin assesses the request as Complex with a 150,000 VND fee → waiting for the Customer's approval", admin, "fee-proposed", async () => {
      await row.getByLabel("Complexity").first().selectOption("Complex"); const form = admin.getByRole("dialog", { name: "Design service assessment" });
      await form.getByLabel("Rationale").fill("Cần vẽ lại logo."); await form.getByLabel("Proposed design fee (VND)").fill(String(FEE)); await form.getByRole("button", { name: "Complete assessment" }).click();
      await wait(status).toHaveText("Waiting for fee approval"); return "To assess → Waiting for fee approval";
    });
    await step("Customer sees the proposed fee and accepts it → Assigned; free cancellation is no longer offered, only the cancel request with the fee", customer, "fee-accepted", async () => {
      await expect.poll(state, { timeout: 20_000 }).toBe("Fee Proposed"); const fee = (await detail("Design fee").innerText()).trim(); expect(fee.replace(/\D/g, "")).toBe(String(FEE));
      await customer.getByRole("button", { name: "Accept this fee" }).click(); await wait(detail("Status")).toHaveText("Assigned"); await expect(customer.getByRole("button", { name: "Accept this fee" })).toHaveCount(0);
      const r = (await (await customer.request.get(`${store}/api/design-requests/${id}`)).json()).request, c = await (await customer.request.get(`${store}/api/cancellations?request_id=${id}`)).json();
      expect(r.can_cancel).toBe(false); expect([c.needs_approval, Number(c.due_vnd)]).toEqual([true, FEE]);
      return `Fee ${fee}; then Assigned; cancelling now costs ${FEE.toLocaleString("en-US")} VND`;
    });

    // Staff agree the design with the Customer outside the website, then publish only the final one.
    const publish = async (n, open, question) => { await openCase(); await row.getByRole("button", { name: open }).click(); const form = admin.getByRole("dialog", { name: open });
      for (const [field, label, color] of [["Front image", `FRONT V${n}`, "#0b2a5b"], ["Back image", `BACK V${n}`, "#0b2a5b"], ["Logo / print file", `LOGO V${n}`, "#b3261e"]]) await form.getByLabel(field).setInputFiles(await art(label, color));
      await form.getByRole("button", { name: "Publish final design" }).click(); const ask = admin.locator(".confirm-dialog"); await wait(ask).toContainText(question); await ask.getByRole("button", { name: "OK" }).click();
      await wait(row.locator(".cd-drow")).toContainText(`V${n}`, { timeout: 60_000 }); };
    const final = async n => { await customer.goto(url); await wait(customer.locator(".dr-gallery-card .dr-pill")).toHaveText("Final design"); await loaded(customer.locator(".dr-preview img")); await expect(customer.locator(".dr-thumbs button")).toHaveCount(3);
      const versions = (await (await customer.request.get(`${store}/api/design-requests/${id}`)).json()).request.shared_versions; return { shown: versions[0], n }; };
    await step("Before anything is published the Customer sees no design and no order button", customer, "nothing-yet", async () => {
      await customer.goto(url); await wait(customer.locator(".dr-summary h1")).toBeVisible(); await expect(customer.locator(".dr-gallery-card")).toHaveCount(0); await expect(customer.getByRole("link", { name: "Place order from this design" })).toHaveCount(0);
      return "No final design, no order link";
    });
    await step("Staff publishes the agreed final design (front, back, logo) after a confirmation → the request is Delivered", admin, "published-v1", async () => {
      await publish(1, "Submit final design", "Publish this as the final design?"); await wait(status).toHaveText("Delivered"); return "Version 1 published; Delivered";
    });
    let first;
    await step("The Customer sees the final design with its three files and can order it; there is no approve or revision button", customer, "final-v1", async () => {
      first = (await final(1)).shown; await expect(customer.getByRole("link", { name: "Place order from this design" })).toHaveAttribute("href", `/orders/new?design_id=${first.design_id}`);
      await expect(customer.getByRole("button", { name: /Approve|Request revision/ })).toHaveCount(0); return "Final design, 3 files, order link (not used)";
    });
    await step("Staff replaces the final design after another confirmation → version 2 on the same design", admin, "published-v2", async () => {
      await publish(2, "Replace final design", "Replace the final design?"); await wait(status).toHaveText("Delivered"); return "Version 2 published; still Delivered";
    });
    await step("Both sites agree: the Customer now sees only the new final design, still orderable, with the accepted fee", customer, "final-v2", async () => {
      const now = (await final(2)).shown; expect(now.design_id).toBe(first.design_id); expect(now.design_version_id).not.toBe(first.design_version_id); expect(now.orderable).toBe(true);
      const mine = await state(); expect(mine).toBe("Delivered"); expect((await detail("Design fee").innerText()).replace(/\D/g, "")).toBe(String(FEE)); return `Customer ${mine}; same design, new version, orderable`;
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
