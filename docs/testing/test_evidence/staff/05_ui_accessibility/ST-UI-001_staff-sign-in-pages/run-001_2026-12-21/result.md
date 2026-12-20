# ST-UI-001 · run-001 · Staff sign-in, forgot and reset password pages

- Cycle / application / test type / method: Cycle 4 / Staff / Initial / 05_ui_accessibility
- Requirement and case revision: [S08](../../../../../../spec/screens/S08-staff-login.md), [S09](../../../../../../spec/screens/S09-staff-forgot-password.md), [S10](../../../../../../spec/screens/S10-staff-reset-password.md); §8 of each. Case revision 2026-12-21
- Started / finished / time zone / tester: 2026-12-21 02:20 to 02:40 (+07:00). Tester QA (Quốc Anh), executed by an AI agent
- Branch / app SHA / test script SHA / working tree: branch `dev-qa-ui-reliability-ai`, app code `8e1c2d7` (later commits add tests and documents only), no local application changes. Scripts [tools/ui_scan.mjs](../../../../../../../tools/ui_scan.mjs) and [tests/ui/staff-dialog-checks.mjs](../../../../../../../tests/ui/staff-dialog-checks.mjs), uncommitted when run
- Environment: local `next dev` Staff http://localhost:3001 on the shared class Supabase through `.env` (values not printed); Playwright 1.65.2, Chromium 159.0.8154.6, axe-core 4.14.1 (WCAG 2.0, 2.1, 2.2 A and AA); macOS
- Dataset / role: Guest (signed out); 1440 × 900 and 360 × 800
- Preconditions and fixture aliases: Staff running
- Command or manual procedure: `node tools/ui_scan.mjs --app staff --role guest --out <this folder> /staff/login /staff/forgot-password /staff/reset-password`, then an empty submit on each form at 360 px
- Previous run / bug / fix reference: none
- Outcome and reason: **PASS**. No scanner finding, no horizontal scroll, every control reachable with a visible focus change, and empty submits are stopped at the first field

| Step | Expected | Observed | Evidence link |
|---|---|---|---|
| 1 | Pages load at both widths without horizontal scroll | All 200; no horizontal scroll | [scan.json](scan.json) |
| 2 | Fields and actions as in the contract | S08: email, password, Sign in, Forgot password. S09: email and submit. S10 without a link: email, code, new password, confirmation. The layout differs from the mockup (a two-column brand panel instead of a centred card; no "Customer storefront" link, which the contract does not list) | [S08 1440](01_staff-login_1440.jpg), [S08 360](04_staff-login_360.jpg) |
| 3 | No serious or critical scanner finding | None on any page | [scan.json](scan.json) |
| 4 | Every control reachable by Tab with a visible focus change | 3 to 7 controls per page, full cycle, all with a visible change | [scan.json](scan.json) |
| 5 | Empty submits stop at the field | Browser validation on every required field; focus on the email field (S08 email and password; S09 email; S10 email, code, password, confirmation) | This file |

## Cleanup and final data checks

Nothing was submitted to the server.

## Limits, service usage and follow-up

- Server-side errors (wrong password, expired code) were not triggered. Chromium only; no screen reader.
- No n8n, Vercel, email or paid calls.
