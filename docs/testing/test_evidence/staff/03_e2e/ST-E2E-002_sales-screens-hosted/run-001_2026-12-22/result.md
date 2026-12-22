# ST-E2E-002 · run-001 · Initial

2026-12-22 · 19:15:09–19:15:25 ICT (+07:00) · 91f94c12 · Thanh / Codex · Windows · outside a release cycle

[S08](../../../../../../spec/screens/S08-staff-login.md), S28 · [Case register](../../../test_cases.md)

**PASS**. 6/6 Sales screens in Production, automated demo login.

Developer variant, revision 2 on 22 December. [Production Staff](https://weavelink-staff.vercel.app/) ran main 91f94c12 according to the successful GitHub Vercel check. Edge 159 at 1440 × 900, English. The role routes follow [hosted-readonly.mjs](../../../../../../../tests/e2e/hosted-readonly.mjs). A Playwright session signed in with the demo account and checked the live session role before navigation. The original manual login variant remains outstanding. Only the Sales routes were opened.

Each step required the expected route, a heading or case breadcrumb and loaded main content without a rejected request, script error or failure banner. The count is the number of rows, buttons, links and inputs in main, not the number of records.

| Step | Screen | Elements | Result |
|---|---|---|---|
| 1 | Pipeline | 38 | PASS |
| 2 | Customers | 10 | PASS |
| 3 | Products | 30 | PASS |
| 4 | Contracts | 19 | PASS |
| 5 | Profile | 6 | PASS |
| 6 | Notifications | 24 | PASS |

Read-only navigation. No screen captures of customer records. Logout 200 and subsequent session 401. No changes to orders, prices or accounts. No n8n or AI execution.
