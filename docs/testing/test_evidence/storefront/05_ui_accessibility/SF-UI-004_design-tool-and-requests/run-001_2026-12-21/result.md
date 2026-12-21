# SF-UI-004 · run-001 · Design tool and design requests

- Cycle / application / test type / method: Cycle 4 / Storefront / Initial / 05_ui_accessibility
- Requirement and case revision: [S20](../../../../../../spec/screens/S20-design-tool.md), [S24](../../../../../../spec/screens/S24-design-service-request.md), [S25](../../../../../../spec/screens/S25-design-gallery.md), [S26](../../../../../../spec/screens/S26-design-request-detail.md); §8 of each. Case revision 2026-12-21
- Started / finished / time zone / tester: 2026-12-21 01:35 to 01:42 (+07:00). Tester QA (Quốc Anh), executed by an AI agent
- Branch / app SHA / test script SHA / working tree: branch `dev-qa-ui-reliability-ai`, app code `8e1c2d7` (later commits add tests and documents only), no local application changes. Scripts [tools/ui_scan.mjs](../../../../../../../tools/ui_scan.mjs) and [tests/ui/storefront-customer-checks.mjs](../../../../../../../tests/ui/storefront-customer-checks.mjs), uncommitted when run
- Environment: local `next dev` Storefront http://localhost:3000 on the shared class Supabase through `.env` (values not printed); Playwright 1.65.2, Chromium 159.0.8154.6, axe-core 4.14.1 (WCAG 2.0, 2.1, 2.2 A and AA); macOS
- Dataset / role: demo Customer (`DEMO_CUSTOMER_EMAIL`), 1440 × 900 and 360 × 800
- Preconditions and fixture aliases: Product: Published polo `WL-POLO-002`; saved design `3f8e5e4a-…` (Delivered); design request `05326d39-…`. Nothing was saved
- Command or manual procedure: `node tools/ui_scan.mjs --app storefront --role customer --out <this folder> /designs/new?product_id=<polo> /designs/<design> /designs /design-requests/new?product_id=<polo> /design-requests/<request>`
- Previous run / bug / fix reference: none
- Outcome and reason: **Not counted** (test tool limitation). Pages that load their data in the browser could be captured before the data arrived: the S30 order form was captured showing "Loading saved design and current catalog rules…". The scanner now waits for the loading text to go; superseded by run-002. Screenshots kept outside Git under `.local/ui-raw/`; `scan.json` kept here.

## Cleanup and final data checks

Read-only for this run.

## Limits, service usage and follow-up

- Page reads only. No n8n, Vercel, email or paid calls.
