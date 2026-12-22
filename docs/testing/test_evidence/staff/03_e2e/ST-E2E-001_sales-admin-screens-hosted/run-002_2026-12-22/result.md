# ST-E2E-001 · run-002 · Retest

2026-12-22 · 19:15:26–19:15:57 ICT (+07:00) · 91f94c12 · Thanh / Codex · Windows · outside a release cycle

[S08](../../../../../../spec/screens/S08-staff-login.md), S16, S27, S39, S41, S46, S47 · [Previous run](../run-001_2026-12-21/result.md) · [Case register](../../../test_cases.md)

**PASS**. 12/12 Sales Admin screens in Production, automated demo login.

Developer variant, revision 2 on 22 December. [Production Staff](https://weavelink-staff.vercel.app/) ran main 91f94c12 according to the successful GitHub Vercel check. Edge 159 at 1440 × 900, English. The role routes follow [hosted-readonly.mjs](../../../../../../../tests/e2e/hosted-readonly.mjs). A Playwright session signed in with the demo account and checked the live session role before navigation. The original manual login variant remains outstanding. The old run selected the wrong role. Open case detail via the first board button. Follow the first customer and payment links.

Each step required the expected route, a heading or case breadcrumb and loaded main content without a rejected request, script error or failure banner. The count is the number of rows, buttons, links and inputs in main, not the number of records.

| Step | Screen | Elements | Result |
|---|---|---|---|
| 1 | Pipeline | 57 | PASS |
| 2 | Case | 23 | PASS |
| 3 | Products | 134 | PASS |
| 4 | Customers | 63 | PASS |
| 5 | Customer detail | 2 | PASS |
| 6 | Contracts | 39 | PASS |
| 7 | Payments | 110 | PASS |
| 8 | Payment detail | 4 | PASS |
| 9 | Analytics | 97 | PASS |
| 10 | Production planning | 27 | PASS |
| 11 | Profile | 6 | PASS |
| 12 | Notifications | 26 | PASS |

Read-only navigation. No screen captures of customer records. Logout 200 and subsequent session 401. No changes to orders, prices or accounts. No n8n or AI execution.
