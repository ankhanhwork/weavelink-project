# SF-UI-006 · run-002 · Profile, change password and notifications

- Cycle / application / test type / method: Cycle 4 / Storefront / Retest (test tool corrected) / 05_ui_accessibility
- Requirement and case revision: [S11](../../../../../../spec/screens/S11-profile.md), [S12](../../../../../../spec/screens/S12-change-password.md), [S13](../../../../../../spec/screens/S13-notifications.md); §8 of each. Case revision 2026-12-21
- Started / finished / time zone / tester: 2026-12-21 01:52 to 02:10 (+07:00). Tester QA (Quốc Anh), executed by an AI agent
- Branch / app SHA / test script SHA / working tree: branch `dev-qa-ui-reliability-ai`, app code `8e1c2d7` (later commits add tests and documents only), no local application changes. Scripts [tools/ui_scan.mjs](../../../../../../../tools/ui_scan.mjs) and [tests/ui/storefront-customer-checks.mjs](../../../../../../../tests/ui/storefront-customer-checks.mjs), uncommitted when run
- Environment: local `next dev` Storefront http://localhost:3000 on the shared class Supabase through `.env` (values not printed); Playwright 1.65.2, Chromium 159.0.8154.6, axe-core 4.14.1 (WCAG 2.0, 2.1, 2.2 A and AA); macOS
- Dataset / role: demo Customer (`DEMO_CUSTOMER_EMAIL`), 1440 × 900 and 360 × 800
- Preconditions and fixture aliases: Demo Customer's own profile and notifications. The profile form was not submitted, so the shared account is unchanged
- Command or manual procedure: `node tools/ui_scan.mjs --app storefront --role customer --out <this folder> /profile /profile/change-password /notifications`, then the `forms` check (empty change-password submit)
- Previous run / bug / fix reference: run-001 (tool limitation)
- Outcome and reason: **FAIL**, on the shared BUG-25 only. Layout, keyboard, focus, contrast, target size and the change-password errors pass

| Step | Expected | Observed | Evidence link |
|---|---|---|---|
| 1 | Pages load at both widths without horizontal scroll | All 200, no horizontal scroll | [scan.json](scan.json) |
| 2 | Screens show their contract elements | S11 profile form, S12 current, new and confirm password with rules, S13 notification list | [S12](02_profile-change-password_1440.jpg), [S13](03_notifications_1440.jpg), [S13 360](06_notifications_360.jpg) |
| 3 | Empty change-password submit stops at the field | Browser validation on the three fields; focus on the current password | [screenshot](07_errors-change-password_360.jpg) |
| 4 | Every control reachable by Tab with a visible focus change | 22 to 42 controls, full cycle | [scan.json](scan.json) |
| 5 | No serious or critical scanner finding | **Mismatch:** only BUG-25 | [scan.json](scan.json) |

The S11 screenshots are kept outside Git: the profile shows the demo account's name.

## Cleanup and final data checks

Nothing changed: the profile form was not submitted and the password form was submitted empty.

## Limits, service usage and follow-up

- Privacy: the shared demo Customer account holds a person's name and phone number in its profile and last order details, and its saved design files are photos of printed documents. These may be real. Screenshots that show them (listed above) are kept outside Git under `.local/ui-raw/`; `scan.json` files contain none of them. Raised with the lead in the QA tracker.
- No n8n, Vercel, email or paid calls.
