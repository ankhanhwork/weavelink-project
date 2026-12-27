// BUG-50. Local Staff, demo session only. No business writes or stored credentials.
import { readFileSync } from "node:fs";
import { test, expect } from "@playwright/test";

test.skip(process.env.RUN_QUOTE_HISTORY !== "1", "Opt in to a demo Staff sign-in with RUN_QUOTE_HISTORY=1.");
test.use({ channel: process.env.PLAYWRIGHT_CHANNEL, trace: "off", screenshot: "off" });

for (const role of ["Sales", "Sales Admin"]) {
  test(`${role} distinguishes unavailable, empty and populated quotation history`, async ({ page }) => {
    const origin = process.env.STAFF_ORIGIN;
    const row = readFileSync(new URL("../../docs/weavelink-guideline.md", import.meta.url), "utf8")
      .split(/\r?\n/).map(line => line.split("|").map(cell => cell.trim())).find(cells => cells[2] === role);
    const headers = { Origin: origin };
    page.setDefaultTimeout(15000);
    const login = await page.request.post(origin + "/api/auth/login", { headers, data: { email: row[3], password: row[4] } });
    expect(login.status()).toBe(200);
    try {
      let response = { status: 503, json: {} };
      await page.route("**/api/sales/quote-requests?lead=*", route => route.fulfill(response));
      await page.goto(origin + "/admin/orders", { waitUntil: "domcontentloaded" });
      await page.locator("main tbody tr.is-clickable").first().locator("td").nth(2).click();
      const tab = page.getByRole("tab", { name: "Quotation" });
      await tab.click();
      const empty = page.getByText(/The customer has not asked for a price yet/);
      const alert = page.getByRole("alert").filter({ hasText: "Could not load quote history." });
      await expect(alert).toBeVisible();
      await expect(empty).toHaveCount(0);
      response = { status: 200, json: { versions: [] } };
      await alert.getByRole("button", { name: "Retry" }).click();
      await expect(empty).toBeVisible();
      await expect(alert).toHaveCount(0);
      response = { status: 200, json: { versions: [{
        key: "test", kind: "website", at: "2026-12-22T00:00:00Z", product: "UAT shirt",
        quantity: 10, total_vnd: 1200000, status: "Valid", order_number: null
      }] } };
      await page.reload();
      await tab.click();
      await expect(page.locator("details.cd-fold summary").filter({ hasText: "1.200.000 VND" })).toBeVisible();
      await expect(empty).toHaveCount(0);
    } finally {
      expect((await page.request.post(origin + "/api/auth/logout", { headers })).ok()).toBe(true);
    }
  });
}
