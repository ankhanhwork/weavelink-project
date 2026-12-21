# SF-AI-002 · run-001 · AI Compare and shopping policy answers in the browser

- Cycle / application / test type / method: Cycle 4 / Storefront / Initial / 09_ai
- Requirement and case revision: [PRD](../../../../../../../docs/prd.md) SH-1, SH-2; [MFG-04](../../../../../../spec/specs/spec-MFG-04.md) BR-017, SC-007 ("2–3 Published products of one garment type, S15 pinning, guest chat gating/return context, candidate caps, five-exchange context"); [S14](../../../../../../spec/screens/S14-product-catalog.md), [S15](../../../../../../spec/screens/S15-product-detail.md); owner decision 2026-12-16 (sign-in for every AI chat action). Case revision 2026-12-21
- Started / finished / time zone / tester: 2026-12-21 21:40 to 22:20 (+07:00). Tester QA (Quốc Anh), executed by an AI agent
- Branch / app SHA / test script SHA / working tree: branch `dev-qa-ui-reliability-ai`, app code `8e1c2d7` (later commits add tests and documents only), no local application changes. Script [tests/ai/sf-ai-002-compare-and-policy.mjs](../../../../../../../tests/ai/sf-ai-002-compare-and-policy.mjs), uncommitted when run
- Environment: local `next dev` Storefront http://localhost:3000 (English interface); Dony AI on n8n `group-b-final`; shared class Supabase; Playwright 1.65.2, Chromium 159.0.8154.6, 1440 × 900
- Dataset / role: guest, then the demo Customer signed in through the panel's own link
- Preconditions and fixture aliases: polos `WL-POLO-002` and `WL-POLO-BAND` (the only two Published polos, so a three-product comparison of one type is not possible with the current catalogue)
- Command or manual procedure: `node tests/ai/sf-ai-002-compare-and-policy.mjs <shot folder>`; output in [output.jsonl](output.jsonl). Two earlier starts stopped on selector errors after 0 and 1 provider calls
- Previous run / bug / fix reference: none
- Outcome and reason: **FAIL**. Sign-in gating, one-type selection, the comparison itself and cited policy answers pass, with no internal field names. But the product pinned on S15 is not carried into the comparison after sign-in (BUG-48), a plain shopping statement is answered as out of scope (BUG-45), one sequential follow-up got 429 (BUG-47), and the five-exchange rule could not be shown

| Step | Expected | Observed | Evidence |
|---|---|---|---|
| 1 | Guest presses Compare products on S15: sign-in required, return to the same context | The panel says "Sign in to use Dony AI." with a link to `/login?return_to=/products/<id>#compare=<id>` | [screenshot](01_guest-sign-in-prompt.jpg) |
| 2 | After sign-in the pinned product is in the comparison | Back on `/products/<id>#compare=<id>` with the panel open, but nothing is selected; after Compare products the counter shows 0/3. **Mismatch** (BUG-48) | output.jsonl |
| 3 | Only one garment type can be compared; 2–3 products | After the first polo the list offers only polos ("Comparing in Polo · 2/3"); the T-shirt is no longer offered. Five products and mixed types are refused by the API (SF-AI-001) | [screenshot](02_selection.jpg) |
| 4 | Comparison grounded in product data | 200; both polos named; evidence from tiers, materials, print methods, MOQ and maximum; no internal field names | [screenshot](03_comparison.jpg) |
| 5 | Follow-ups answered from the selection | Breathability and wrinkle scores per fabric, print methods per fabric, a summer comparison: all 200 and plain. **Mismatch:** "Tôi cần đúng 137 áo cho đội bán hàng…" is answered "I can help with shopping for garments and questions about Dony" (route outside; BUG-45), and "Màu đen có cùng giá không?" got 429 "AI allowance is currently unavailable" although the questions were sent one at a time (BUG-47) | [screenshot](04_follow-ups.jpg) |
| 6 | Only the last five exchanges are used (BR-017) | Not shown: the fact to be forgotten (137 garments) was never taken in (step 5), so the recall question at exchange 7 proves nothing | output.jsonl |
| 7 | Policy question answered from a verified source | Route policy; the design-approval, sample, contract and deposit steps; cites its source | [screenshot](05_policy.jpg) |
| 8 | Question with no verified policy: safe answer | "Verified policy information is unavailable for this question. Please contact Dony." (the app's designed policy-lane message) | output.jsonl |

## Cleanup and final data checks

Two saved chats for the demo Customer. The browser session signed out at the end.

## Limits, service usage and follow-up

- Provider calls: 11 through the app (one comparison in an earlier start, then 10). The app's own allowance for the Dony AI address (`MFG04_AI_REQUEST_BUDGET=100`, counted in the shared class database and never reset) now stands at 58 of 100, so about 42 Copilot calls remain for the whole team on this address.
- English interface only; Vietnamese answers were covered by SF-AI-001. No Vercel or email calls.
