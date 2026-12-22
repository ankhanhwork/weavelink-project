// BUG-34 to BUG-38 and BUG-40. Run against the built localhost Staff app with demo data.
import { readFileSync } from "node:fs";
import { test, expect } from "@playwright/test";

test.skip(process.env.RUN_STAFF_UI !== "1", "Set RUN_STAFF_UI=1 to use demo Staff accounts.");
test.use({ channel: process.env.PLAYWRIGHT_CHANNEL, trace: "off", screenshot: "off" });

const origin = process.env.STAFF_ORIGIN;
const headers = { Origin: origin };
const widths = [360, 1440];

async function visit(page, path, selector) {
  await page.goto(origin + path, { waitUntil: "domcontentloaded" });
  const target = page.locator(selector).first();
  await expect(target).toBeVisible({ timeout: 20000 });
  return target;
}

async function checkLayout(page, target, axis) {
  for (const width of widths) {
    await page.setViewportSize({ width, height: width === 360 ? 800 : 900 });
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
    await page.keyboard.press("Tab");
    await target.focus();
    await expect(target).toHaveCSS("outline-style", "solid");
    if (axis && await target.evaluate((e, x) => x ? e.scrollWidth > e.clientWidth : e.scrollHeight > e.clientHeight, axis === "x")) {
      await target.evaluate(e => e.scrollTo(0, 0));
      await page.keyboard.press(axis === "x" ? "ArrowRight" : "ArrowDown");
      await expect.poll(() => target.evaluate(e => e.scrollLeft + e.scrollTop)).toBeGreaterThan(0);
    }
  }
}

async function withSession(page, role, check) {
  page.setDefaultTimeout(25000);
  const row = readFileSync(new URL("../../docs/weavelink-guideline.md", import.meta.url), "utf8")
    .split(/\r?\n/).map(line => line.split("|").map(cell => cell.trim())).find(cells => cells[2] === role);
  const login = await page.request.post(origin + "/api/auth/login", { headers, data: { email: row[3], password: row[4] } });
  expect(login.status()).toBe(200);
  try {
    await check();
  } finally {
    expect((await page.request.post(origin + "/api/auth/logout", { headers })).ok()).toBe(true);
  }
}

test("Sales Admin can navigate catalog, filters and contract previews with the keyboard", async ({ page }) => {
  test.setTimeout(210000);
  await withSession(page, "Sales Admin", async () => {
    await checkLayout(page, await visit(page, "/admin/products/categories", ".cat-table-wrap"), "x");
    await checkLayout(page, await visit(page, "/admin/products/new", ".pe-side"), "y");
    for (const path of ["/admin/payments", "/admin/analytics"]) {
      await checkLayout(page, await visit(page, path, "main select"));
    }
    await page.route("**/api/admin/contracts?*", route => route.fulfill({
      status: 503, json: { error: { code: "CONTRACTS_UNAVAILABLE", message: "Contracts are temporarily unavailable." } }
    }), { times: 1 });
    const alert = await visit(page, "/admin/contracts", "main .staff-order-alert");
    await expect(alert).toContainText("Contracts are temporarily unavailable.");
    await expect(page.getByText("Loading contracts…")).toHaveCount(0);
    await alert.getByRole("button", { name: "Retry" }).click();
    const template = page.locator('a[href*="templates/"][href*="/edit"]').first();
    await expect(template).toBeVisible({ timeout: 20000 });
    await expect(alert).toHaveCount(0);
    const edit = await template.getAttribute("href");
    await page.goto(origin + "/admin/contracts?tab=contracts", { waitUntil: "domcontentloaded" });
    const contract = page.locator('main a[href^="/admin/contracts/"]:not([href*="templates"])').first();
    await expect(contract).toBeAttached({ timeout: 20000 });
    await checkLayout(page, await visit(page, await contract.getAttribute("href"), ".staff-planning-table"), "x");
    await checkLayout(page, await visit(page, edit, ".staff-planning-table"), "x");
    const frame = page.locator("iframe.staff-template-pdf");
    await expect(frame).toBeVisible({ timeout: 20000 });
    const source = page.locator(".staff-template-preview-source select");
    await source.focus();
    await page.keyboard.press("Tab");
    await expect(frame).toBeFocused();
    await expect(frame).toHaveCSS("outline-style", "solid");
    await source.focus();
    await expect(frame).not.toHaveCSS("outline-style", "solid");
    let detailRequests = 0;
    page.on("request", request => {
      if (/^\/api\/admin\/products\/[a-f0-9-]{36}$/.test(new URL(request.url()).pathname)) detailRequests++;
    });
    await visit(page, "/admin/products", ".pl-row");
    await checkLayout(page, page.locator(".admin-table-wrap"), "x");
    await checkLayout(page, page.locator(".tb-ico-sort select"));
    const sku = await page.locator(".pl-row .admin-product small").first().innerText();
    await page.locator(".pl-search input").fill(sku);
    await expect(page.locator(".pl-row")).toHaveCount(1, { timeout: 20000 });
    await expect(page.locator(".pl-row .admin-product small")).toHaveText(sku);
    expect(detailRequests).toBe(0);
  });
});

test("Analytics date fields have a solid keyboard outline at both widths", async ({ page }) => {
  await withSession(page, "Sales Admin", async () => {
    const trigger = await visit(page, "/admin/analytics", ".s36-dates summary");
    for (const width of widths) {
      await page.setViewportSize({ width, height: 800 });
      await trigger.focus();
      await page.keyboard.press("Enter");
      const fields = page.locator(".s36-pop input[type=date]");
      await expect(fields).toHaveCount(2);
      for (const field of await fields.all()) {
        // A native date control has several tab stops, depending on the browser.
        for (let i = 0; i < 6 && !await field.evaluate(el => el === document.activeElement); i++) {
          await page.keyboard.press("Tab");
        }
        await expect(field).toBeFocused();
        await expect(field).toBeInViewport({ ratio: 1 });
        await expect(field).toHaveCSS("outline-style", "solid");
        await expect(field).toHaveCSS("outline-width", "3px");
        await expect(field).toHaveCSS("outline-color", "rgb(24, 89, 165)");
      }
      await page.keyboard.press("Escape");
      await expect(fields.first()).toBeHidden();
    }
  });
});

for (const changed of [true, false]) {
  test(`Case refresh after logout with a ${changed ? "changed" : "reverted"} phone draft`, async ({ page }) => {
    await withSession(page, "Sales Admin", async () => {
      let writes = 0;
      await page.route("**/api/sales/pipeline**", route => {
        if (route.request().method() === "GET") return route.continue();
        writes++;
        return route.abort();
      });
      const link = await visit(page, "/admin/pipeline?view=list", ".pipeline-link");
      await link.click();
      await page.getByTitle("Edit phone", { exact: true }).click();
      const before = new URL(page.url());
      const input = page.getByRole("textbox", { name: "phone", exact: true });
      const original = await input.inputValue();
      await input.fill(original + "1");
      if (!changed) await input.fill(original);
      // Revoke this browser's session without blurring the field or pressing Save.
      expect((await page.request.post(origin + "/api/auth/logout", { headers })).ok()).toBe(true);
      if (!changed) await page.evaluate(() => window.dispatchEvent(new Event("lead:refresh")));
      await page.waitForURL("**/staff/login?**", { timeout: 25000 });
      const params = new URL(page.url()).searchParams;
      expect(params.get("return_to")).toBe(before.pathname + before.search);
      expect(writes).toBe(0);
      expect(params.get("reason")).toBe(changed ? "unsaved" : "expired");
      await expect(page.locator('.staff-login [role="alert"]')).toHaveText(changed
        ? "Your session has ended. Your changes were not saved. Sign in again."
        : "Your session has ended. Sign in again.");
    });
  });
}

for (const role of ["Sales", "Sales Admin"]) {
  test(`${role} can scroll the pipeline and understands an expired session`, async ({ page }) => {
    test.setTimeout(120000);
    await withSession(page, role, async () => {
      const base = role === "Sales" ? "/consultant/pipeline" : "/admin/pipeline";
      // Never send an edit to the shared class database.
      await page.route("**/api/sales/pipeline**", route => route.request().method() === "GET"
        ? route.continue() : route.fulfill({ status: 401, body: "" }));
      await checkLayout(page, await visit(page, base, ".pb-board"), "x");
      const card = page.locator(".pb-card-head h3 button").first();
      await expect(card).toBeVisible();
      await expect(card).toHaveAccessibleName((await card.textContent()).trim());
      const list = await visit(page, base + "?view=list", ".pipeline-table-wrap");
      await checkLayout(page, list, "x");
      await expect(page.locator(".pb-views button[aria-pressed=true]")).toHaveAccessibleName(/List/);
      const rows = list.locator(".pipeline-link");
      const count = await rows.count();
      const listUrl = page.url();
      await rows.first().click();
      await expect(page.locator(".cd-crumbs")).toBeVisible({ timeout: 15000 });
      await page.goBack({ waitUntil: "domcontentloaded" });
      await expect(page).toHaveURL(listUrl);
      await expect(rows).toHaveCount(count, { timeout: 20000 });
      await list.locator(".pipeline-link").first().click();
      const activity = page.getByRole("region", { name: "Activity history" });
      await expect(activity).toHaveAttribute("tabindex", "0");
      await checkLayout(page, activity, "y");
      const field = page.getByTitle("Edit phone", { exact: true });
      await expect(field).toBeVisible({ timeout: 15000 });
      const before = new URL(page.url());
      await field.click();
      const input = page.getByRole("textbox", { name: "phone", exact: true });
      await input.fill("0900000001");
      await input.press("Enter");
      await page.waitForURL("**/staff/login?**");
      const message = page.locator('.staff-login [role="alert"]');
      await expect(message).toContainText("Your session has ended. Your changes were not saved.");
      expect(new URL(page.url()).searchParams.get("return_to")).toBe(before.pathname + before.search);
      await page.goto(origin + "/staff/login");
      await expect(message).toHaveCount(0);
    });
  });
}

// BUG-72: the last request used to sit too close to Show all.
test("Sales Admin can open design requests with full-size targets", async ({ page }) => {
  await withSession(page, "Sales Admin", async () => {
    const response = await page.request.get(origin + "/api/sales/pipeline?cases=1&page_size=100");
    expect(response.ok()).toBe(true);
    const { cases } = await response.json();
    const lead = cases.find(item => item.kind === "consultation" && item.request_count > 8);
    expect(lead, "Requires a demo lead with more than eight design requests").toBeTruthy();
    await page.goto(origin + "/admin/pipeline/case/" + lead.case_id);
    await page.getByRole("tab", { name: /Design service/ }).click();
    const requests = page.locator(".cd-drow .cd-open");
    await expect(requests).toHaveCount(8);
    for (const width of widths) {
      await page.setViewportSize({ width, height: 900 });
      const sizes = await requests.evaluateAll(buttons => buttons.map(button => {
        const { width, height } = button.getBoundingClientRect();
        return Math.min(width, height);
      }));
      expect(Math.min(...sizes)).toBeGreaterThanOrEqual(24);
      const last = requests.last();
      await last.click();
      await expect(last).toHaveAttribute("aria-expanded", "true");
      await last.press("Enter");
      await expect(last).toHaveAttribute("aria-expanded", "false");
    }
  });
});

// ST-REL-001. The browser supplies the order state and refuses the action. Never submit a real production command.
test("Sales Admin sees the unsaved warning if the session ends during an order action", async ({ page }) => {
  await withSession(page, "Sales Admin", async () => {
    const response = await page.request.get(origin + "/api/admin/orders?status=Cancelled&page_size=1");
    expect(response.ok()).toBe(true);
    const [order] = (await response.json()).orders;
    expect(order, "Requires one demo order with an existing pipeline case").toBeTruthy();
    const path = "/admin/orders/" + order.order_id;
    let refused = 0;
    await page.route("**/api/admin/orders/**", async route => {
      const request = route.request();
      if (request.method() !== "GET") {
        if (new URL(request.url()).pathname === "/api" + path + "/actions") refused++;
        return route.fulfill({ status: 401, body: "" });
      }
      if (new URL(request.url()).pathname !== "/api" + path) return route.continue();
      const original = await route.fetch();
      const json = await original.json();
      Object.assign(json.order, { status: "Confirmed", merge_opt_in: false });
      await route.fulfill({ response: original, json });
    });
    await visit(page, path, ".cd-bar button");
    await page.locator(".cd-bar button").first().click();
    const before = new URL(page.url());
    await page.getByRole("button", { name: "Start production", exact: true }).click();
    await expect(page.locator('.staff-login [role="alert"]')).toContainText("Your session has ended. Your changes were not saved.");
    expect(refused).toBe(1);
    expect(new URL(page.url()).searchParams.get("return_to")).toBe(before.pathname + before.search);
  });
});
