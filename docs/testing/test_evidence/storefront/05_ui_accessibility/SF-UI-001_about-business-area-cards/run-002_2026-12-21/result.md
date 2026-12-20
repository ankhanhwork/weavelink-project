# SF-UI-001 · run-002 · S02 business-area cards

- Cycle / application / test type / method: Cycle 4 / Storefront / Retest (test tool corrected) / 05_ui_accessibility
- Requirement and case revision: [S02](../../../../../../spec/screens/S02-about-dony.md); BUG-07. Case revision 2026-12-21
- Started / finished / time zone / tester: 2026-12-21 00:57 (+07:00). Tester QA (Quốc Anh), executed by an AI agent
- Branch / app SHA / test script SHA / working tree: branch `dev-qa-ui-reliability-ai`, app code `8e1c2d7` (commit `f15258d9` adds documents only), no local application changes. Scripts [tools/ui_scan.mjs](../../../../../../../tools/ui_scan.mjs) and [tests/ui/storefront-public-checks.mjs](../../../../../../../tests/ui/storefront-public-checks.mjs), uncommitted when run
- Environment: local `next dev` Storefront http://localhost:3000 on the shared class Supabase through `.env` (values not printed); Playwright 1.65.2, Chromium 159.0.8154.6, axe-core 4.14.1 (WCAG 2.0, 2.1, 2.2 A and AA tags); macOS
- Dataset / role: Guest
- Preconditions and fixture aliases: Storefront running; no fixture
- Command or manual procedure: `node tools/ui_scan.mjs --app storefront --role guest --out <this folder> /about`
- Previous run / bug / fix reference: run-001 (test tool error)
- Outcome and reason: **N/A, pending lead review.** The screen no longer exists: `/about` answers by redirecting to the homepage (`finalPath` `/` in [scan.json](scan.json)). The owner removed the About Dony page on 2026-12-20 (build log, branch `feat/compact-layout`); header and footer no longer link to it. The S02 contract has not been changed

| Step | Expected | Observed | Evidence link |
|---|---|---|---|
| 1 | `/about` shows S02 with the business-area cards | Redirects to `/`; the homepage is shown at both widths | [1440](01_about_1440.jpg), [360](02_about_360.jpg), [scan.json](scan.json) |
| 2 | Cards are not links (BUG-07) and are keyboard-safe | Not applicable: the cards are not on any page | — |

## Cleanup and final data checks

Read-only; nothing to clean up.

## Limits, service usage and follow-up

- N/A needs the lead's review (test plan §9). The homepage itself is covered by SF-UI-002.
- Page reads only. No n8n, Vercel, email or paid calls.
