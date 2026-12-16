// Installation check for the E2E toolchain: both local apps render their public entry pages. No sign-in, no writes.
import { expect, test } from "@playwright/test";

test("Storefront home renders its main navigation and catalog entry", async ({ page }) => {
  await page.goto(process.env.STOREFRONT_ORIGIN);
  const nav = page.getByRole("navigation", { name: "Main navigation" });
  await expect(nav).toBeVisible();
  await expect(nav.getByRole("link", { name: "Catalog" })).toHaveAttribute("href", "/catalog");
});

test("Staff portal sends a signed-out visitor to the sign-in form", async ({ page }) => {
  await page.goto(process.env.STAFF_ORIGIN);
  await expect(page).toHaveURL(/\/staff\/login/);
  await expect(page.getByRole("textbox", { name: "Email address" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Sign in" })).toBeVisible();
});
