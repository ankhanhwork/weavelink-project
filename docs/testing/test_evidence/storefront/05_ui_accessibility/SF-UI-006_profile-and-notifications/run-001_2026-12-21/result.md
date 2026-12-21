# SF-UI-006 · run-001 · Profile, change password and notifications

- Cycle / application / test type / method: Cycle 4 / Storefront / Initial / 05_ui_accessibility
- Requirement and case revision: [S11](../../../../../../spec/screens/S11-profile.md), [S12](../../../../../../spec/screens/S12-change-password.md), [S13](../../../../../../spec/screens/S13-notifications.md); §8 of each. Case revision 2026-12-21
- Started / finished / time zone / tester: 2026-12-21 01:35 to 01:42 (+07:00). Tester QA (Quốc Anh), executed by an AI agent
- Branch / app SHA / test script SHA / working tree: branch `dev-qa-ui-reliability-ai`, app code `8e1c2d7` (later commits add tests and documents only), no local application changes. Scripts [tools/ui_scan.mjs](../../../../../../../tools/ui_scan.mjs) and [tests/ui/storefront-customer-checks.mjs](../../../../../../../tests/ui/storefront-customer-checks.mjs), uncommitted when run
- Environment: local `next dev` Storefront http://localhost:3000 on the shared class Supabase through `.env` (values not printed); Playwright 1.65.2, Chromium 159.0.8154.6, axe-core 4.14.1 (WCAG 2.0, 2.1, 2.2 A and AA); macOS
- Dataset / role: demo Customer (`DEMO_CUSTOMER_EMAIL`), 1440 × 900 and 360 × 800
- Preconditions and fixture aliases: Demo Customer's own profile and notifications. The profile form was not submitted, so the shared account is unchanged
- Command or manual procedure: `node tools/ui_scan.mjs --app storefront --role customer --out <this folder> /profile /profile/change-password /notifications`
- Previous run / bug / fix reference: none
- Outcome and reason: **Not counted** (test tool limitation). Pages that load their data in the browser could be captured before the data arrived: the S30 order form was captured showing "Loading saved design and current catalog rules…". The scanner now waits for the loading text to go; superseded by run-002. Screenshots kept outside Git under `.local/ui-raw/`; `scan.json` kept here.

## Cleanup and final data checks

Read-only for this run.

## Limits, service usage and follow-up

- Page reads only. No n8n, Vercel, email or paid calls.
