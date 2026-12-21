// SF-UI-007 and SF-UI-003 interaction checks (test plan §3 "05_ui_accessibility") on the local Storefront, as a guest.
// Reads pages and submits forms only with empty or invalid values, so no account, email or order is created.
//   node tests/ui/storefront-public-checks.mjs <product id>
// Prints one JSON line per check; the tester copies the observations into the case's result.md.
import { chromium } from "@playwright/test";
import { store } from "../integration/lib.mjs";

const product = process.argv[2];
if (!product) { console.error("Usage: node tests/ui/storefront-public-checks.mjs <product id>"); process.exit(2); }
const browser = await chromium.launch();
const out = (id, observed) => console.log(JSON.stringify({ id, ...observed }));
const focusStyle = page => page.evaluate(() => { const el = document.activeElement, s = getComputedStyle(el); return { tag: el.tagName.toLowerCase(), name: (el.getAttribute("aria-label") || el.getAttribute("placeholder") || el.innerText || "").trim().slice(0, 40), outline: `${s.outlineStyle} ${s.outlineWidth} ${s.outlineColor}`, boxShadow: s.boxShadow, border: s.borderColor }; });
try {
  // 1. Product detail at 360 × 800: is the main action covered by the floating buttons?
  {
    const page = await (await browser.newContext({ viewport: { width: 360, height: 800 } })).newPage();
    await page.goto(`${store}/products/${product}`, { waitUntil: "load" }); await page.waitForTimeout(2500);
    const cta = page.getByRole("link", { name: /customi[sz]e this product/i }).or(page.getByRole("button", { name: /customi[sz]e this product/i })).first();
    await cta.scrollIntoViewIfNeeded();
    for (const at of ["load position", "scrolled into view"]) {
      if (at === "scrolled into view") await page.evaluate(() => window.scrollBy(0, -200));
      const box = await cta.boundingBox();
      const hits = await page.evaluate(({ x, y, w, h }) => [0.1, 0.5, 0.9].map(f => { const el = document.elementFromPoint(x + w * f, y + h / 2); return el ? `${el.tagName.toLowerCase()}.${String(el.className).split(" ")[0]} "${(el.getAttribute("aria-label") || el.innerText || "").trim().slice(0, 30)}"` : null; }), { x: box.x, y: box.y, w: box.width, h: box.height });
      out("SF-UI-007 product CTA at 360 px", { at, box: { x: Math.round(box.x), y: Math.round(box.y), w: Math.round(box.width), h: Math.round(box.height) }, hitLeftCentreRight: hits });
    }
    await page.screenshot({ path: process.env.SHOT_DIR ? `${process.env.SHOT_DIR}/product-cta-360.jpg` : undefined, type: "jpeg", quality: 60 }).catch(() => {});
    await page.context().close();
  }
  // 2. Catalog Finder by keyboard at 1440: Tab to the search box, type, ArrowDown, Enter; then Escape.
  {
    const page = await (await browser.newContext({ viewport: { width: 1440, height: 900 } })).newPage();
    await page.goto(`${store}/catalog`, { waitUntil: "load" }); await page.waitForTimeout(2000);
    const box = page.getByRole("combobox").first();
    await box.focus(); await page.keyboard.press("Shift+Tab"); await page.keyboard.press("Tab");
    out("SF-UI-007 search box focus by keyboard", await focusStyle(page));
    const blurred = await box.evaluate(el => { el.blur(); const s = getComputedStyle(el); return `${s.outlineStyle} ${s.outlineWidth}|${s.boxShadow}|${s.borderColor}`; });
    await box.focus();
    out("SF-UI-007 search box style without focus", { style: blurred });
    await page.keyboard.type("polo", { delay: 60 }); await page.waitForTimeout(1500);
    const expanded = await box.getAttribute("aria-expanded"), options = await page.getByRole("option").count();
    await page.keyboard.press("ArrowDown"); await page.waitForTimeout(200);
    const active = await box.getAttribute("aria-activedescendant");
    const activeText = active ? await page.locator(`[id="${active}"]`).innerText().catch(() => null) : null;
    await page.keyboard.press("Escape"); await page.waitForTimeout(300);
    out("SF-UI-007 Finder keyboard", { expandedAfterTyping: expanded, options, activeDescendant: !!active, activeText: activeText?.replace(/\s+/g, " ").slice(0, 60), expandedAfterEscape: await box.getAttribute("aria-expanded"), valueAfterEscape: await box.inputValue() });
    await box.fill(""); await page.keyboard.type("polo", { delay: 60 }); await page.waitForTimeout(1500);
    await page.keyboard.press("ArrowDown"); await page.keyboard.press("Enter"); await page.waitForTimeout(2500);
    out("SF-UI-007 Finder Enter opens product", { path: new URL(page.url()).pathname });
    // Category link focus by keyboard.
    await page.goto(`${store}/catalog`, { waitUntil: "load" }); await page.waitForTimeout(1500);
    const cat = page.getByRole("link", { name: /Shirts/ }).first();
    await cat.focus(); await page.keyboard.press("Shift+Tab"); await page.keyboard.press("Tab");
    out("SF-UI-007 category link focus by keyboard", await focusStyle(page));
    if (process.env.SHOT_DIR) await page.screenshot({ path: `${process.env.SHOT_DIR}/catalog-category-focus-1440.jpg`, type: "jpeg", quality: 60, clip: { x: 0, y: 250, width: 1440, height: 260 } });
    // The AI shopping button opens a panel; check where focus goes and that Escape closes it. No question is sent.
    const ai = page.getByRole("button", { name: /Dony AI/i }).first();
    if (await ai.count()) {
      await ai.focus(); await page.keyboard.press("Enter"); await page.waitForTimeout(1000);
      const dialog = await page.getByRole("dialog").count();
      const inside = await page.evaluate(() => !!document.activeElement?.closest("[role=dialog]"));
      await page.keyboard.press("Escape"); await page.waitForTimeout(500);
      out("SF-UI-007 AI panel keyboard", { dialogs: dialog, focusInsideDialog: inside, dialogsAfterEscape: await page.getByRole("dialog").count(), focusAfterEscape: (await focusStyle(page)).name });
    }
    await page.context().close();
  }
  // 3. Auth forms: submit empty and invalid values, then read errors and their accessibility wiring.
  const formCheck = async (path, fill, submit) => {
    const page = await (await browser.newContext({ viewport: { width: 360, height: 800 } })).newPage();
    await page.goto(`${store}${path}`, { waitUntil: "load" }); await page.waitForTimeout(1500);
    const read = () => page.evaluate(() => ({
      invalid: [...document.querySelectorAll("[aria-invalid=true]")].map(e => e.getAttribute("name") || e.id),
      described: [...document.querySelectorAll("input[aria-describedby]")].map(e => `${e.getAttribute("name") || e.id}→${e.getAttribute("aria-describedby").split(" ").map(id => document.getElementById(id)?.innerText.trim().slice(0, 50)).join(" / ")}`),
      alerts: [...document.querySelectorAll("[role=alert],[aria-live]")].map(e => `${e.getAttribute("role") ?? "live=" + e.getAttribute("aria-live")}: ${e.innerText.trim().replace(/\s+/g, " ").slice(0, 90)}`).filter(t => !t.endsWith(": ")),
      validationMessages: [...document.querySelectorAll("input")].filter(i => i.validationMessage).map(i => `${i.name || i.id}: ${i.validationMessage}`),
      focused: document.activeElement?.getAttribute("name") || document.activeElement?.id || document.activeElement?.tagName.toLowerCase(),
    }));
    await page.getByRole("button", { name: submit, exact: true }).click(); await page.waitForTimeout(1200);
    const empty = await read();
    if (fill) { await fill(page); await page.getByRole("button", { name: submit, exact: true }).click(); await page.waitForTimeout(2000); }
    out(`SF-UI-003 ${path}`, { empty, invalid: fill ? await read() : undefined, path: new URL(page.url()).pathname });
    if (process.env.SHOT_DIR) await page.screenshot({ path: `${process.env.SHOT_DIR}/errors${path.replace(/\//g, "-")}-360.jpg`, type: "jpeg", quality: 60, fullPage: true });
    await page.context().close();
  };
  await formCheck("/sign-up", async p => { await p.getByLabel("Full name").fill(" "); await p.getByLabel("Email", { exact: true }).fill("not-an-email"); await p.getByLabel("Password", { exact: true }).fill("short"); await p.getByLabel("Confirm password").fill("different"); }, "Create account");
  await formCheck("/login", async p => { await p.getByLabel(/^Email/).fill("not-an-email"); }, "Sign in");
  await formCheck("/forgot-password", async p => { await p.getByLabel(/^Email/).fill("not-an-email"); }, /send|reset|continue/i);
  {
    const page = await (await browser.newContext({ viewport: { width: 360, height: 800 } })).newPage();
    await page.goto(`${store}/reset-password`, { waitUntil: "load" }); await page.waitForTimeout(1500);
    out("SF-UI-003 /reset-password without a link", { heading: await page.getByRole("heading").first().innerText(), text: (await page.locator("main").innerText()).replace(/\s+/g, " ").slice(0, 300) });
    await page.context().close();
  }
} finally { await browser.close(); }
