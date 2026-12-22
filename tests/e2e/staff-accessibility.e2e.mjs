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
  const row = readFileSync(new URL("../../weavelink-guideline.md", import.meta.url), "utf8")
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
    const template = await visit(page, "/admin/contracts", 'a[href*="templates/"][href*="/edit"]');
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
    await visit(page, "/admin/products", ".pl-row");
    await checkLayout(page, page.locator(".admin-table-wrap"), "x");
    await checkLayout(page, page.locator(".tb-ico-sort select"));
  });
});

for (const role of ["Sales", "Sales Admin"]) {
  test(`${role} can scroll the pipeline and understands an expired session`, async ({ page }) => {
    test.setTimeout(120000);
    await withSession(page, role, async () => {
      const base = role === "Sales" ? "/consultant/pipeline" : "/admin/pipeline";
      // Never send an edit to the shared class database.
      await page.route("**/api/sales/pipeline**", route => route.request().method() === "GET"
        ? route.continue() : route.fulfill({ status: 401, body: "" }));
      await checkLayout(page, await visit(page, base, ".pb-board"), "x");
      const list = await visit(page, base + "?view=list", ".pipeline-table-wrap");
      await checkLayout(page, list, "x");
      await list.locator(".pipeline-link").first().click();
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
