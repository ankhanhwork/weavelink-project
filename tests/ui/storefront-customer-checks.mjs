// SF-UI-004 to SF-UI-006 helpers (test plan §3 "05_ui_accessibility") on the local Storefront as the demo Customer.
//   node tests/ui/storefront-customer-checks.mjs quote <design id>   → creates one synthetic quote (50 garments, no order) and prints its id
//   node tests/ui/storefront-customer-checks.mjs forms <design id> <product id>
// "forms" submits forms only with empty values, so nothing is saved. A quote expires by itself and is never turned into an order here.
import { chromium } from "@playwright/test";
import { accounts, call, signIn, signOutAll, store } from "../integration/lib.mjs";

const [mode, design, product] = process.argv.slice(2);
const out = (id, observed) => console.log(JSON.stringify({ id, ...observed }));
if (mode === "quote") {
  const cookie = await signIn(store, accounts.customer);
  try {
    const form = (await call(store, "GET", `/api/orders/new?design_id=${design}`, { cookie })).json?.design;
    const last = form?.last_order_details ?? {}, size = form?.sizes?.[1] ?? form?.sizes?.[0] ?? "M";
    const body = { design_id: design, recipient_name: last.recipient_name || "Nguyễn Văn An", phone: last.phone || "0900000000", address_line: last.address_line || "1 Đường Mẫu", ward: "Phường Sài Gòn", province: "Thành phố Hồ Chí Minh", country: "VN", contact_phone: "0900000000", contact_email: "buyer@example.com", buyer_legal_name: last.buyer_legal_name || "Khách hàng mẫu", billing_address: last.billing_address || "1 Đường Mẫu", signer_position: "Giám đốc", buyer_type: "BusinessBuyer", buyer_tax_id: last.buyer_tax_id || "0000000000", size_quantities: Object.fromEntries((form?.sizes ?? [size]).map(s => [s, s === size ? 50 : 0])) };
    const r = await call(store, "POST", "/api/orders/quote", { cookie, body, key: crypto.randomUUID() });
    out("quote", { status: r.status, code: r.json?.error?.code, field_errors: r.json?.error?.field_errors, quote_id: r.json?.quote_id, merge_offer: r.json?.merge ?? r.json?.production_options ?? r.json?.merge_eligible, expires_at: r.json?.expires_at });
  } finally { await signOutAll(); }
} else if (mode === "forms") {
  const [name, ...rest] = (await signIn(store, accounts.customer)).split("=");
  const browser = await chromium.launch();
  try {
    const context = await browser.newContext({ viewport: { width: 360, height: 800 } });
    await context.addCookies([{ name, value: rest.join("="), url: store.replace("http:", "https:"), secure: true, httpOnly: true, sameSite: "Lax" }]);
    const page = await context.newPage();
    const read = () => page.evaluate(() => ({
      invalid: [...document.querySelectorAll("[aria-invalid=true]")].map(e => e.getAttribute("name") || e.id),
      alerts: [...document.querySelectorAll("[role=alert],[aria-live]")].map(e => e.innerText.trim().replace(/\s+/g, " ").slice(0, 100)).filter(Boolean),
      validation: [...document.querySelectorAll("input,select,textarea")].filter(i => i.validationMessage).map(i => `${i.name || i.id}: ${i.validationMessage}`).slice(0, 6),
      focused: document.activeElement?.getAttribute("name") || document.activeElement?.id || document.activeElement?.tagName.toLowerCase(),
    }));
    const forms = [
      ["S24 design request", `/design-requests/new?product_id=${product}`, /submit|send request|request/i],
      ["S30 order form", `/orders/new?design_id=${design}`, /^get quote$/i],
      ["S12 change password", "/profile/change-password", /change password|update password|save/i],
      // S11 profile is not submitted: an accepted empty or changed name would alter the shared demo account.
    ];
    for (const [label, path, submit] of forms) {
      await page.goto(store + path, { waitUntil: "load" }); await page.waitForTimeout(2500);
      await page.waitForFunction(() => !/\bLoading\b/i.test(document.querySelector("main")?.innerText ?? ""), null, { timeout: 20_000 }).catch(() => {});
      const button = page.getByRole("button", { name: submit }).last();
      if (!(await button.count())) { out(label, { path, note: "no submit button found" }); continue; }
      // Empty the text fields the page prefilled, so nothing valid can be saved.
      await page.evaluate(() => { for (const i of document.querySelectorAll("form input:not([type=hidden]):not([type=checkbox]):not([type=radio]), form textarea")) { if (!i.readOnly && !i.disabled) { const set = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(i), "value").set; set.call(i, ""); i.dispatchEvent(new Event("input", { bubbles: true })); } } });
      const before = page.url();
      await button.click(); await page.waitForTimeout(1500);
      out(label, { path, button: (await button.innerText()).trim().slice(0, 40), stayedOnPage: page.url() === before, ...(await read()) });
      if (process.env.SHOT_DIR) await page.screenshot({ path: `${process.env.SHOT_DIR}/errors-${label.split(" ")[0]}-360.jpg`, type: "jpeg", quality: 60, fullPage: true });
    }
    // Design tool keyboard: the top tabs and main actions should be reachable without the mouse.
    await context.close();
    const desk = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    await desk.addCookies([{ name, value: rest.join("="), url: store.replace("http:", "https:"), secure: true, httpOnly: true, sameSite: "Lax" }]);
    const tool = await desk.newPage();
    await tool.goto(`${store}/designs/new?product_id=${product}`, { waitUntil: "load" }); await tool.waitForTimeout(3000);
    const reached = [];
    for (let i = 0; i < 80; i++) { await tool.keyboard.press("Tab"); const n = await tool.evaluate(() => { const e = document.activeElement; return e && e !== document.body ? `${e.tagName.toLowerCase()} "${(e.getAttribute("aria-label") || e.innerText || e.getAttribute("title") || "").trim().replace(/\s+/g, " ").slice(0, 30)}"` : null; }); if (n && !reached.includes(n)) reached.push(n); }
    out("S20 design tool keyboard", { reached: reached.length, includes: ["Mockups", "Try on", "Upload", "Save", "Layers", "Versions"].map(w => `${w}: ${reached.some(r => r.toLowerCase().includes(w.toLowerCase()))}`) });
    await desk.close();
  } finally { await browser.close(); await signOutAll(); }
} else { console.error("Usage: quote <design id> | forms <design id> <product id>"); process.exit(2); }
