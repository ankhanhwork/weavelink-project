# SF-UI-003 · run-002 · Customer sign-up, sign-in and password pages

- Cycle / application / test type / method: Cycle 4 / Storefront / Retest (test tool corrected) / 05_ui_accessibility
- Requirement and case revision: [S04](../../../../../../spec/screens/S04-customer-sign-up.md), [S05](../../../../../../spec/screens/S05-customer-login.md), [S06](../../../../../../spec/screens/S06-customer-forgot-password.md), [S07](../../../../../../spec/screens/S07-customer-reset-password.md); §8 of each. Case revision 2026-12-21
- Started / finished / time zone / tester: 2026-12-21 00:58 to 01:12 (+07:00). Tester QA (Quốc Anh), executed by an AI agent
- Branch / app SHA / test script SHA / working tree: branch `dev-qa-ui-reliability-ai`, app code `8e1c2d7` (commit `f15258d9` adds documents only), no local application changes. Scripts [tools/ui_scan.mjs](../../../../../../../tools/ui_scan.mjs) and [tests/ui/storefront-public-checks.mjs](../../../../../../../tests/ui/storefront-public-checks.mjs), uncommitted when run
- Environment: local `next dev` Storefront http://localhost:3000 on the shared class Supabase through `.env` (values not printed); Playwright 1.65.2, Chromium 159.0.8154.6, axe-core 4.14.1 (WCAG 2.0, 2.1, 2.2 A and AA tags); macOS
- Dataset / role: Guest at 1440 × 900 and 360 × 800
- Preconditions and fixture aliases: Storefront running, signed out
- Command or manual procedure: `node tools/ui_scan.mjs --app storefront --role guest --out <this folder> /sign-up /login /forgot-password /reset-password`, then the form part of `node tests/ui/storefront-public-checks.mjs <id>` (empty and invalid values only)
- Previous run / bug / fix reference: run-001 (test tool error)
- Outcome and reason: **FAIL**, on one shared finding only: the brand link's accessible name does not contain its visible text (BUG-25). Layout, keyboard, focus, contrast, target size and error handling pass

| Step | Expected | Observed | Evidence link |
|---|---|---|---|
| 1 | Pages load at both widths without horizontal scroll | All 200; no horizontal scroll | [scan.json](scan.json) |
| 2 | Fields and actions as in the contract and mockup | Sign-up: full name, email, password and confirmation with show buttons, password rule, Create account, Sign in link. Sign-in: email, password with show button, Forgot password, Create account. Forgot password: email and submit. Reset password without a link: email, 6-digit code, new password and confirmation (the owner's link-or-code decision of 2026-11-12). Differences are only styling and helper text (for example "1–100 characters" under Full name is not shown) | [sign-up 1440](01_sign-up_1440.jpg), [sign-in 360](06_login_360.jpg), [reset 360](08_reset-password_360.jpg) |
| 3 | Empty and invalid submits show errors at the field, announced, with focus on the first problem | Required, email and length rules are enforced by the browser's own validation: a message at the first invalid field, which receives focus, and the form is not sent (sign-up: "Please fill out this field", "missing an '@'", "lengthen this text to 12 characters"). Browser messages are announced by screen readers. Server-side errors (for example "email already in use") were not triggered, to avoid creating an account | [sign-up](09_errors-sign-up_360.jpg), [sign-in](10_errors-login_360.jpg), [forgot](11_errors-forgot-password_360.jpg) |
| 4 | Every control reachable by Tab with visible focus | 22–25 controls per page, full cycle, each with a visible change | [scan.json](scan.json) |
| 5 | No serious or critical scanner finding | **Mismatch:** only `label-content-name-mismatch` on the brand link (BUG-25), as on every Storefront page | [scan.json](scan.json) |

## Cleanup and final data checks

Nothing was created: every submit was stopped by browser validation before reaching the server.

## Limits, service usage and follow-up

- The resend-verification action of S05 (element 11) appears only after a sign-in attempt and was not exercised.
- Chromium only; no screen reader was used. No n8n, Vercel, email or paid calls.
