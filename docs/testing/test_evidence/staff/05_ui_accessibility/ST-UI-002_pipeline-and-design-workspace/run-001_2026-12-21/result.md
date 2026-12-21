# ST-UI-002 · run-001 · Sales pipeline, case pages and design workspace

- Cycle / application / test type / method: Cycle 4 / Staff / Initial / 05_ui_accessibility
- Requirement and case revision: [S27](../../../../../../spec/screens/S27-admin-sales-pipeline.md), [S28](../../../../../../spec/screens/S28-sales-pipeline.md), [S29](../../../../../../spec/screens/S29-staff-design-workspace.md); §8 of each. Case revision 2026-12-21
- Started / finished / time zone / tester: 2026-12-21 02:22 to 02:35 (+07:00). Tester QA (Quốc Anh), executed by an AI agent
- Branch / app SHA / test script SHA / working tree: branch `dev-qa-ui-reliability-ai`, app code `8e1c2d7` (later commits add tests and documents only), no local application changes. Scripts [tools/ui_scan.mjs](../../../../../../../tools/ui_scan.mjs) and [tests/ui/staff-dialog-checks.mjs](../../../../../../../tests/ui/staff-dialog-checks.mjs), uncommitted when run
- Environment: local `next dev` Staff http://localhost:3001 on the shared class Supabase through `.env` (values not printed); Playwright 1.65.2, Chromium 159.0.8154.6, axe-core 4.14.1 (WCAG 2.0, 2.1, 2.2 A and AA); macOS
- Dataset / role: Demo Sales Admin (`DEMO_STAFF_EMAIL`) in [sales-admin/](sales-admin/scan.json); second synthetic Sales `demo.user02` in [sales/](sales/scan.json); 1440 × 900 and 360 × 800
- Preconditions and fixture aliases: Staff running. Case ids taken from the lead's consultation id
- Command or manual procedure: `node tools/ui_scan.mjs --app staff --role salesAdmin --private …` and `--role salesB --private …`
- Previous run / bug / fix reference: none
- Outcome and reason: **Not counted** (test fixture error). The case pages were opened with the lead's consultation id, but a case is addressed by its request or order id, so both showed "This case is not available in your scope". Superseded by run-002 with correct case ids. `scan.json` kept; screenshots outside Git

## Cleanup and final data checks

Read-only.

## Limits, service usage and follow-up

- Privacy: these pages list customers' names, phones and emails, including the shared demo Customer data that may be real (see the QA tracker). The scan ran with `--private`: screenshots stay outside Git under `.local/ui-raw/`, and `scan.json` records element types and classes instead of their text.
- No n8n, Vercel, email or paid calls.
