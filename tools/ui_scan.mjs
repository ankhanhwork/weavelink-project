// Test plan §3 "05_ui_accessibility": automatic part of a screen check on the local apps.
// For each path and width it saves a full-page screenshot, runs axe-core (WCAG 2.0/2.1/2.2 A and AA rules),
// checks page-level horizontal scrolling, and tabs through the page to record keyboard reach and visible focus.
// Mockup comparison and the tester's judgment are added by hand in the case's result.md.
//   node tools/ui_scan.mjs --app storefront|staff --role guest|customer|salesAdmin|sales --out <new folder> [--widths 1440,360] /path1 /path2 ...
// Safety: local origins only (lib.mjs), never records cookies or passwords, never overwrites a folder. Reading pages can
// still write ordinary page-view analytics to the shared class database, as normal browsing does.
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { chromium } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { accounts, signIn, signOutAll, staff, store } from "../tests/integration/lib.mjs";

const args = process.argv.slice(2), opt = name => { const i = args.indexOf(`--${name}`); return i < 0 ? undefined : args.splice(i, 2)[1]; };
// --private: for pages that show customer data, screenshots stay outside Git (.local/ui-raw) and control names are not recorded.
const isPrivate = args.includes("--private"); if (isPrivate) args.splice(args.indexOf("--private"), 1);
const app = opt("app"), role = opt("role") ?? "guest", out = opt("out"), widths = (opt("widths") ?? "1440,360").split(",").map(Number), paths = args;
const origin = { storefront: store, staff }[app];
if (!origin || !out || !paths.length || (role !== "guest" && !accounts[role])) { console.error("Usage: --app storefront|staff --role guest|customer|salesAdmin|sales|salesB [--private] --out <new folder> /path ..."); process.exit(2); }
if (existsSync(out)) { console.error(`Folder exists; never overwrite: ${out}`); process.exit(2); }
mkdirSync(out, { recursive: true });

const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];
const slug = p => p.replace(/^\/$/, "home").replace(/^\//, "").replace(/[^a-z0-9]+/gi, "-").replace(/-+$/, "").slice(0, 60);
const browser = await chromium.launch();
const results = [];
try {
  let cookie;
  if (role !== "guest") {
    const [name, ...rest] = (await signIn(origin, accounts[role])).split("=");
    cookie = { name, value: rest.join("="), url: origin.replace("http:", "https:"), secure: true, httpOnly: true, sameSite: "Lax" };
  }
  for (const width of widths) {
    const context = await browser.newContext({ viewport: { width, height: width < 768 ? 800 : 900 }, locale: "en-US", timezoneId: "Asia/Ho_Chi_Minh", reducedMotion: "reduce" });
    if (cookie) await context.addCookies([cookie]);
    const page = await context.newPage();
    for (const path of paths) {
      const entry = { path, width, role };
      try {
        const res = await page.goto(origin + path, { waitUntil: "load", timeout: 45_000 });
        await page.waitForTimeout(2000);
        // Scroll once through the page so lazy images start, then wait up to 15 s for every image to finish.
        await page.evaluate(async () => { for (let y = 0; y < document.documentElement.scrollHeight; y += window.innerHeight) { window.scrollTo(0, y); await new Promise(r => setTimeout(r, 150)); } window.scrollTo(0, 0); });
        await page.waitForFunction(() => [...document.images].every(i => i.complete), null, { timeout: 15_000 }).catch(() => {});
        entry.imagesPending = await page.evaluate(() => [...document.images].filter(i => !i.complete || !i.naturalWidth).length);
        // Pages that load their data in the browser show a "Loading" line first; wait up to 20 s for it to go.
        await page.waitForFunction(() => !/\bLoading\b|Đang tải/i.test(document.querySelector("main")?.innerText ?? document.body.innerText), null, { timeout: 20_000 }).catch(() => {});
        await page.waitForTimeout(500);
        entry.loadingAtCapture = await page.evaluate(() => /\bLoading\b|Đang tải/i.test(document.querySelector("main")?.innerText ?? document.body.innerText));
        entry.status = res?.status(); entry.finalPath = new URL(page.url()).pathname; entry.title = await page.title();
        entry.overflow = await page.evaluate(() => {
          const w = window.innerWidth, wide = [];
          const clipped = el => { for (let a = el.parentElement; a && a !== document.body; a = a.parentElement) if (/(auto|scroll|hidden|clip)/.test(getComputedStyle(a).overflowX)) return true; return false; };
          for (const el of document.body.querySelectorAll("*")) {
            const r = el.getBoundingClientRect(), s = getComputedStyle(el);
            if (r.width && r.right > w + 1 && s.position !== "fixed" && !clipped(el)) wide.push(`${el.tagName.toLowerCase()}${el.id ? "#" + el.id : ""}${el.className && typeof el.className === "string" ? "." + el.className.trim().split(/\s+/).slice(0, 2).join(".") : ""} (${Math.round(r.right)}px)`);
          }
          return { scrollWidth: document.documentElement.scrollWidth, viewport: w, pageScroll: document.documentElement.scrollWidth > w + 1, widest: wide.slice(0, 5) };
        });
        // Evidence keeps a small JPEG (pages wider than 960 px resampled to 960); the full PNG stays outside Git in .local/ui-raw.
        const name = `${String(results.length + 1).padStart(2, "0")}_${slug(path)}_${width}`, raw = `.local/ui-raw/${out}/${name}.png`;
        mkdirSync(dirname(raw), { recursive: true });
        writeFileSync(raw, await page.screenshot({ fullPage: true }));
        if (isPrivate) entry.screenshot = `outside Git: ${raw}`;
        else {
          try { execFileSync("sips", ["-s", "format", "jpeg", "-s", "formatOptions", "60", ...(width > 960 ? ["--resampleWidth", "960"] : []), raw, "--out", `${out}/${name}.jpg`], { stdio: "ignore" }); }
          catch { writeFileSync(`${out}/${name}.jpg`, await page.screenshot({ fullPage: true, type: "jpeg", quality: 60 })); }
          entry.screenshot = `${name}.jpg`;
        }
        const axe = await new AxeBuilder({ page }).withTags(TAGS).analyze();
        entry.axe = axe.violations.map(v => ({ id: v.id, impact: v.impact, help: v.help, nodes: v.nodes.length, targets: v.nodes.slice(0, 3).map(n => { const t = n.target.join(" "); return isPrivate ? t.replace(/="[^"]*"/g, "=\"…\"") : t; }) }));
        entry.axeVersion = axe.testEngine.version;
        // Keyboard: Tab through the page; a focus indicator is any visible style change on the focused element.
        await page.evaluate(() => { document.activeElement?.blur(); window.scrollTo(0, 0); });
        // Elements are marked when first focused; the walk ends when focus returns to a marked element (full cycle).
        const seen = [], noIndicator = [], hidden = [];
        for (let i = 0; i < 150; i++) {
          await page.keyboard.press("Tab");
          const f = await page.evaluate(async isPrivate => {
            // The Next.js development overlay (nextjs-portal) is not part of the app and is skipped.
            const el = document.activeElement; if (!el || el === document.body || el.tagName === "NEXTJS-PORTAL") return null;
            if (el.dataset.uiScanSeen) return { repeat: true };
            el.dataset.uiScanSeen = "1";
            // The indicator may sit on a child (for example a ring around an icon) and may fade in, so the element and its
            // first descendants are compared, and an unchanged result is read again after transitions finish.
            const pick = () => [el, ...[...el.querySelectorAll("*")].slice(0, 20)].map(n => { const s = getComputedStyle(n); return [s.outlineStyle, s.outlineWidth, s.outlineColor, s.boxShadow, s.borderColor, s.backgroundColor, s.textDecorationLine, s.color].join("|"); }).join("/");
            const on = pick(), r = el.getBoundingClientRect();
            el.blur(); await new Promise(res => setTimeout(res, 20)); const off = pick(); el.focus({ preventScroll: true });
            let changed = on !== off;
            if (!changed) { await new Promise(res => setTimeout(res, 450)); changed = pick() !== off; }
            const name = (el.getAttribute("aria-label") || el.innerText || el.getAttribute("placeholder") || el.getAttribute("name") || el.getAttribute("title") || "").trim().replace(/\s+/g, " ").slice(0, 50);
            const cls = typeof el.className === "string" && el.className.trim() ? `.${el.className.trim().split(/\s+/)[0]}` : "";
            const key = `${el.tagName.toLowerCase()}${el.getAttribute("role") ? `[role=${el.getAttribute("role")}]` : ""}${isPrivate ? cls : ` "${name}"`}`;
            return { key, indicator: changed, visible: r.width > 0 && r.height > 0 && getComputedStyle(el).visibility !== "hidden" };
          }, isPrivate);
          if (!f) continue;
          if (f.repeat) break;
          seen.push(f.key);
          if (!f.indicator) noIndicator.push(f.key);
          if (!f.visible) hidden.push(f.key);
        }
        entry.keyboard = { reached: seen.length, complete: seen.length < 150, noIndicator, hidden, order: seen };
      } catch (e) { entry.error = String(e.message).split("\n")[0].slice(0, 300); }
      results.push(entry);
      console.log(`${width} ${path}: ${entry.error ?? `${entry.status}, axe ${entry.axe.length}, scroll ${entry.overflow.pageScroll}, focus ${entry.keyboard.reached} (${entry.keyboard.noIndicator.length} without indicator)`}`);
    }
    await context.close();
  }
} finally {
  await browser.close();
  await signOutAll();
}
writeFileSync(`${out}/scan.json`, JSON.stringify({ app, role, origin, widths, private: isPrivate, tags: TAGS, scannedAt: new Date().toISOString(), screenshots: "JPEG quality 60, pages wider than 960 px resampled to 960 px; full-resolution PNGs kept outside Git under .local/ui-raw/", results }, null, 1));
