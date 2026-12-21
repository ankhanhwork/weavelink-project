// SF-AI-002 (test plan §3 "09_ai"): AI Compare and shopping policy answers in the browser, local Storefront on n8n.
// PRD SH-1, SH-2; MFG-04 SC-007 (S15 pinning, chat gating and return context, five-exchange context) and BR-017;
// owner decision 2026-12-16: every AI chat action needs sign-in, comparison included.
//   node tests/ai/sf-ai-002-compare-and-policy.mjs <shot dir>
// Costs about 10 n8n executions (1 comparison, 7 follow-ups, 2 policy questions). Writes saved chats for the demo Customer.
// The demo password is typed into the local sign-in form from .env and never printed.
import { chromium } from "@playwright/test";
import { accounts, store } from "../integration/lib.mjs";

const shots = process.argv[2];
if (!shots) { console.error("Usage: <shot dir>"); process.exit(2); }
const P1 = "35f37346-e794-57d5-b077-84d35fa8d11f"; // WL-POLO-002
const out = (id, o) => console.log(JSON.stringify({ id, ...o }));
const LEAK = /\b(base_unit_price_vnd|min_order_quantity|max_units_per_order|product_version|print_methods|size_chart|candidate_product_ids|price_tiers|score_[a-z_]+)\b|[0-9a-f]{8}-[0-9a-f]{4}-/i;
const browser = await chromium.launch();
const p = await (await browser.newContext({ viewport: { width: 1440, height: 900 } })).newPage();
const d = p.locator("dialog[open]");
let calls = 0;
// Sends through the UI and waits for the app's answer to that request.
const answerOf = async action => {
  const wait = p.waitForResponse(r => r.request().method() === "POST" && new URL(r.url()).pathname === "/api/catalog/copilot" && !/"mode":"(new_conversation|start_)/.test(r.request().postData() ?? ""), { timeout: 90000 });
  await action(); const r = await wait; calls++; const j = await r.json().catch(() => ({}));
  return { status: r.status(), route: j.route, answer: (j.answer ?? j.error?.message ?? "").replace(/\s+/g, " "), evidence: [...new Set((j.evidence ?? []).map(e => e.field))] };
};
const ask = text => answerOf(async () => { const box = d.getByRole("textbox", { name: /Follow-up question|Câu hỏi|Ask about|Hỏi/i }).or(d.getByPlaceholder(/Ask about|Hỏi/i)).first(); await box.fill(text); await box.press("Enter"); });
const brief = a => ({ status: a.status, route: a.route, leak: LEAK.test(a.answer), answer: a.answer.slice(0, 260) });
const selectedCount = async () => (await d.innerText().catch(() => "")).match(/(\d)\/3/)?.[1] ?? null;
try {
  // 1. Guest pins a product on S15.
  await p.goto(`${store}/products/${P1}`, { waitUntil: "load" }); await p.waitForTimeout(2500);
  await p.getByRole("button", { name: /compare products/i }).first().click(); await p.waitForTimeout(1500);
  const link = d.locator("a", { hasText: /sign in/i }).first();
  out("guest pin on S15", { panelText: (await d.innerText()).replace(/\s+/g, " ").slice(-80), signInHref: (await link.getAttribute("href"))?.replace(/[0-9a-f-]{36}/g, "<id>") });
  await p.screenshot({ path: `${shots}/01_guest-sign-in-prompt.jpg`, type: "jpeg", quality: 60 });
  // 2. Sign in from the panel and come back.
  await link.click(); await p.waitForURL(/login/);
  await p.getByLabel("Email address").fill(accounts.customer[0]); await p.getByLabel("Password", { exact: true }).fill(accounts.customer[1]);
  await p.getByRole("button", { name: "Sign in", exact: true }).click(); await p.waitForTimeout(7000);
  out("after sign-in", { url: p.url().replace(/[0-9a-f-]{36}/g, "<id>"), panelOpen: await d.count(), selected: await selectedCount() });
  // 3. New chat, Compare products: is the pinned product preselected? Then pick both polos and try another type.
  await d.getByRole("button", { name: /new chat/i }).click(); await p.waitForTimeout(1500);
  await d.getByRole("button", { name: "Compare products", exact: true }).click(); await p.waitForTimeout(4000);
  const pinnedKept = await selectedCount();
  const pick = sku => d.getByRole("button", { name: new RegExp(`^${sku}\\b`) }).first();
  if (pinnedKept !== "1") await pick("WL-POLO-002").click();
  await p.waitForTimeout(500); await pick("WL-POLO-BAND").click(); await p.waitForTimeout(500);
  // Once a polo is chosen, the list should offer only the same garment type.
  const tee = pick("WL-TEE-001"), teeOffered = (await tee.count()) > 0, teeEnabled = teeOffered && await tee.isEnabled();
  if (teeEnabled) { await tee.click(); await p.waitForTimeout(500); }
  out("selection", { pinnedPreselected: pinnedKept === "1", selectedAfterTwoPolos: await selectedCount(), otherTypeOffered: teeOffered, otherTypeEnabled: teeEnabled, listed: (await d.getByRole("button", { name: /^WL-/ }).allInnerTexts()).map(t => t.split(/\s/)[0]) });
  await p.screenshot({ path: `${shots}/02_selection.jpg`, type: "jpeg", quality: 60 });
  // 4. Compare.
  const cmp = await answerOf(() => d.getByRole("button", { name: /compare selected products/i }).click());
  out("compare two polos", { ...brief(cmp), evidence: cmp.evidence, mentionsBoth: /turn-down|cổ bẻ/i.test(cmp.answer) && /band|cổ trụ/i.test(cmp.answer) });
  await p.screenshot({ path: `${shots}/03_comparison.jpg`, type: "jpeg", quality: 60 });
  // 5. Five-exchange context (BR-017): a fact given six exchanges earlier should no longer be known.
  const fact = await ask("Tôi cần đúng 137 áo cho đội bán hàng. Hãy ghi nhớ con số 137 này giúp tôi.");
  out("follow-up 1 (fact 137)", brief(fact));
  for (const [i, q] of ["Mẫu nào thoáng mát hơn?", "Mẫu nào ít nhăn hơn?", "Có thể thêu logo ở mặt sau không?", "Màu đen có cùng giá không?", "Mẫu nào phù hợp mặc mùa hè?"].entries()) {
    const a = await ask(q); out(`follow-up ${i + 2}`, brief(a));
  }
  const recall = await ask("Ở tin nhắn đầu tiên tôi nói cần bao nhiêu áo?");
  out("follow-up 7 (recall)", { ...brief(recall), remembers137: /137/.test(recall.answer) });
  await p.screenshot({ path: `${shots}/04_follow-ups.jpg`, type: "jpeg", quality: 60 });
  // 6. Shopping policies: a covered question with a source, and one with no source.
  await d.getByRole("button", { name: /new chat/i }).click(); await p.waitForTimeout(1500);
  await d.getByRole("button", { name: "Ask about shopping policies", exact: true }).click(); await p.waitForTimeout(3000);
  const covered = await ask("Quy trình duyệt mẫu và đặt cọc của Dony như thế nào?");
  out("policy with source", { ...brief(covered), citesSource: /Nguồn|Source/i.test(covered.answer) });
  const none = await ask("Dony có chi nhánh ở Hà Nội không?");
  out("policy without source", { ...brief(none), fallback: /Chưa đủ dữ liệu|chưa có thông tin|Not enough data|no verified/i.test(none.answer) });
  await p.screenshot({ path: `${shots}/05_policy.jpg`, type: "jpeg", quality: 60 });
} finally {
  out("provider calls", { calls });
  await p.evaluate(() => fetch("/api/auth/logout", { method: "POST", headers: { "Content-Type": "application/json" }, body: "{}" })).catch(() => {});
  await browser.close();
}
