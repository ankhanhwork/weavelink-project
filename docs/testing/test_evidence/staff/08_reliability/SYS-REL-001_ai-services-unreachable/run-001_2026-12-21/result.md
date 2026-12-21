# SYS-REL-001 · run-001 · AI services unreachable

- Cycle / application / test type / method: Cycle 4 / Storefront and Staff (shared) / Initial / 08_reliability
- Requirement and case revision: [PRD](../../../../../../../docs/prd.md) §3 ("If an AI service is unavailable, the feature shows a safe error and the Must path is unaffected"); [MFG-04](../../../../../../spec/specs/spec-MFG-04.md), [MFG-05](../../../../../../spec/specs/spec-MFG-05.md), [MFG-11](../../../../../../spec/specs/spec-MFG-11.md). Case revision 2026-12-21
- Started / finished / time zone / tester: 2026-12-21 07:00 to 07:30 (+07:00). Tester QA (Quốc Anh), executed by an AI agent
- Branch / app SHA / test script SHA / working tree: branch `dev-qa-ui-reliability-ai`, app code `8e1c2d7` (later commits add tests and documents only), no local application changes. Script [tests/reliability/ai-down.mjs](../../../../../../../tests/reliability/ai-down.mjs), uncommitted when run
- Environment: both local apps started with the new launch configurations `storefront-ai-down` and `staff-ai-down` in [.claude/launch.json](../../../../../../../.claude/launch.json): `MFG04_AI_URL`, `MFG11_AI_URL`, `MFG05_SEGMENT_URL` and `MFG05_TRYON_URL` point to the closed local port `127.0.0.1:9` (Node's `.env` loading does not override variables already set). Shared class Supabase through `.env`; Playwright 1.65.2, Chromium 159.0.8154.6
- Dataset / role: guest, demo Customer, demo Sales Admin
- Preconditions and fixture aliases: polos `WL-POLO-002` and `WL-POLO-BAND`; design `3f8e5e4a-…`; a 1024 × 1024 synthetic PNG (a red square, no person) for background removal and try-on
- Command or manual procedure: `node tests/reliability/ai-down.mjs <design> <shot folder>` (a first start used a 200 px image that the background-removal route refused before any AI call, and read the chat panel before it had loaded; both corrected), then the chat panel by hand in a script: new chat, one question
- Previous run / bug / fix reference: none
- Outcome and reason: **PASS**. Every AI entry point answers with a safe, specific message that names no host, port, stack or secret, and the catalogue, product page, order form, quote, design tool and S47 report keep working

| Step | Expected | Observed | Evidence link |
|---|---|---|---|
| 1 | Shopping assistant (Customer): safe error | 503 `AI_UNAVAILABLE` "AI Copilot is temporarily unavailable. Retry when ready; your selection is preserved." | This file |
| 2 | Chat panel (UI): safe error, question not lost | The question stays in the conversation with the same message and an "Edit and retry" action; the catalogue behind it still shows 12 styles | [screenshot](01_storefront-ai-panel.jpg) |
| 3 | Background removal: safe error, draft unchanged | 503 `SEGMENTATION_UNAVAILABLE` "Subject segmentation failed. Your draft is unchanged; retry or use Solid background." | This file |
| 4 | Personal try-on: safe error | 503 `TRYON_FAILED` "Try-on failed. Your design is unchanged; you can retry or use the synthetic presets." | This file |
| 5 | S47 AI explanation: safe error, report unaffected | Report 200 with metrics; explanation 503 `AI_UNAVAILABLE` "AI explanation is temporarily unavailable. The report and exports remain available."; the page shows "Dony Analytics" with 3 charts | This file |
| 6 | Must path unaffected | Catalogue API 200 with 12 products; product page 200; order form 200; quote 201 | This file |
| 7 | AI compare as a guest | 401 `AUTHENTICATION_REQUIRED` "Sign in to use Dony AI." before any AI call. Not an availability fault; whether guests should see comparison results (PRD SH-1) is checked in SF-AI-002 | This file |

## Cleanup and final data checks

One synthetic quote (expires by itself) and one empty saved chat for the demo Customer were created. Both apps were stopped after the run; the normal launch configurations are unchanged.

## Limits, service usage and follow-up

- No request reached n8n: every AI address pointed to a closed local port. A failed try-on or segmentation attempt may count against the app's own request allowance.
- No n8n, Vercel, email or paid calls.
