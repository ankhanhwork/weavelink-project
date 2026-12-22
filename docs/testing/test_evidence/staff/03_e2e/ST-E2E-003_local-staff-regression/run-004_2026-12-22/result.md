# ST-E2E-003 · run-004 · Regression

2026-12-22 · 19:17–19:20 ICT (+07:00) · 65f1fe0e · Thanh / Codex · Windows · outside a release cycle

S08, S13, S16–19, S27–28, S39, S43–45, S48, S50, S54 · [Previous run](../run-003_2026-12-22/result.md) · [Case register](../../../test_cases.md)

**PASS**. Seven Staff browser checks and 554 Node tests passed.

Windows Edge 159, English. Production build from apps/staff on localhost:3001 with demo users. Set RUN_STAFF_UI=1, RUN_QUOTE_HISTORY=1 and PLAYWRIGHT_CHANNEL=msedge. Run `npm run test:e2e -- staff-accessibility quote-history smoke --grep-invert Storefront`. [Keyboard and session tests](../../../../../../../tests/e2e/staff-accessibility.e2e.mjs) · [Quotation tests](../../../../../../../tests/e2e/quote-history.e2e.mjs).

| Step | Expected | Observed |
|---|---|---|
| 1 | Signed-out entry requires login | PASS 1/1 |
| 2 | Each sales role distinguishes unavailable, empty and populated quote history | PASS 2/2 |
| 3 | Catalog, filter, contract preview and retry support keyboard use | PASS 1/1 |
| 4 | Both roles can use pipeline navigation and receive the expired-session warning | PASS 2/2 |
| 5 | Order action 401 leads back to login with unsaved warning | PASS 1/1 |

An initial label assertion failed before the fix. The second axe pass identified folded column buttons, corrected before the final build. See the UI and reliability runs in the [case register](../../../test_cases.md).

Additional SVG fixture observation. Left and right sleeve images rendered and the Download SVG link included the download attribute and format=svg. A browser fetch using the fixture returned 200 and SVG markup. A separate native download attempt returned a JSON filename for the dummy asset, so end-to-end file delivery is unconfirmed. No order with a stored vector asset was created. No real order action or edit, no workflow or AI call. Sessions signed out.

## System Admin exploratory check

6/6 viewport checks, developer scope only.

Local production build on localhost:3001, branch dev-thanh-staff-qa. Edge 159, English, 1440 × 900 and 360 × 800. Demo sessions only. Navigate to the indicated pages, wait for the main content, compare viewport and document widths, press Tab and scan using axe-core A/AA tags through WCAG 2.2. Expect no page overflow or serious or critical finding. Rows replace record IDs with {id}. Only local Vercel measurement scripts are excluded from the network assessment. No business writes or workflow calls. Logout 200 followed by session 401.

| Role | Route | Width | HTTP | Page width | Findings |
|---|---|---|---|---|---|
| System Admin | `/system/staff` | 1440 | 200 | 1440 | None |
| System Admin | `/system/staff` | 360 | 200 | 360 | None |
| System Admin | `/system/configuration` | 1440 | 200 | 1440 | None |
| System Admin | `/system/configuration` | 360 | 200 | 360 | None |
| System Admin | `/system/logs` | 1440 | 200 | 1440 | None |
| System Admin | `/system/logs` | 360 | 200 | 360 | None |

Exploratory checks only. No configuration changes, invitations or staff edits. Lead scope approval remains outstanding.

The developer variant covers rendering, overflow, automated accessibility and selected keyboard paths. No full mockup comparison, screen reader or exhaustive manual tab cycle. Independent review is pending. This observation does not count as a registered execution.
