# SF-UI-002 · run-001 · Public pages and catalogue

- Cycle / application / test type / method: Cycle 4 / Storefront / Initial / 05_ui_accessibility
- Requirement and case revision: [S01](../../../../../../spec/screens/S01-home-page.md), [S03](../../../../../../spec/screens/S03-contact.md), [S14](../../../../../../spec/screens/S14-product-catalog.md), [S15](../../../../../../spec/screens/S15-product-detail.md) §8. Case revision 2026-12-21
- Started / finished / time zone / tester: 2026-12-21 00:54 to 00:57 (+07:00). Tester QA (Quốc Anh), executed by an AI agent
- Branch / app SHA / test script SHA / working tree: branch `dev-qa-ui-reliability-ai`, app code `8e1c2d7` (commit `f15258d9` adds documents only), no local application changes. Scripts [tools/ui_scan.mjs](../../../../../../../tools/ui_scan.mjs) and [tests/ui/storefront-public-checks.mjs](../../../../../../../tests/ui/storefront-public-checks.mjs), uncommitted when run
- Environment: local `next dev` Storefront http://localhost:3000 on the shared class Supabase through `.env` (values not printed); Playwright 1.65.2, Chromium 159.0.8154.6, axe-core 4.14.1 (WCAG 2.0, 2.1, 2.2 A and AA tags); macOS
- Dataset / role: Guest
- Preconditions and fixture aliases: Storefront running; no fixture
- Command or manual procedure: `node tools/ui_scan.mjs --app storefront --role guest --out <this folder> /, /about, /contact, /catalog, /products/<polo>`
- Previous run / bug / fix reference: none
- Outcome and reason: **Not counted** (test fixture error). **Test tool error, not a product result.** The keyboard walk stopped at the first control whose name repeated an earlier one (for example a second "Catalog" link), so it reached only 8 controls on pages with dozens. Superseded by run-002 with the corrected tool. Screenshots and axe findings matched run-002; the screenshots are kept outside Git under `.local/ui-raw/` and the raw `scan.json` is kept here.

## Cleanup and final data checks

Read-only; nothing to clean up.

## Limits, service usage and follow-up

- Page reads only. No n8n, Vercel, email or paid calls.
- Tool corrected before run-002: controls are tracked by element, not by name.
