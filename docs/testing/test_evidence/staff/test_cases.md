# Staff case register

[Plan](../../test_plan.md) · [System report](../../test_report.md) · [Cases](test_cases.md) · [Defects](bug_report.md) · [App report](test_report.md)

Proposed starter cases only. Expand with exact requirements and approved fixtures before the first execution. Record versioned changes to steps and expectations under each ID. Keep historical source IDs intact.

Revision 2 (2026-12-22, `dev` `4a17a2ec`): new cases cover features added after the first cycles; rewritten cases are marked "Rev 2" and are NOT RUN again. Earlier results stay in the execution history and describe revision 1.

| ID | Priority | Requirement or source | Preconditions and actions | Expected checks | Current | Runs |
|---|---|---|---|---|---|---|
| ST-UAT-001 | P0 | [S08](../../../spec/screens/S08-staff-login.md) §1, [S36](../../../spec/screens/S36-staff-orders.md) SR-001 | Signed out, visit the retired Staff Orders address and follow redirect | Staff login appears before protected content | PASS | 3 |
| ST-UAT-002 | P0 | S08 §4, [S28](../../../spec/screens/S28-sales-pipeline.md) §3, S36 §6, S53 SR-003, S43, MFG-01 FR-006 | Demo Sales. Sign in, check pipeline, open the old Orders link, inspect products and contracts, sign out | Sales workspace without unassigned leads or assignment controls, pipeline list, read-only catalog and contracts, back to login | PASS | 3 |
| ST-UAT-003 | P0 | S08 §4, [S27](../../../spec/screens/S27-admin-sales-pipeline.md) SR-005, S36 §6, S16, S41, S43, S47, MFG-01 FR-006 | Demo Sales Admin. Sign in, check pipeline, open old Orders, inspect products, contracts, payments and analytics, sign out | Admin pipeline with Lead In, pipeline list, product management and business views available, back to login | PASS | 3 |
| ST-UAT-004 | P1 | S08 §4, [S48](../../../spec/screens/S48-staff-accounts.md) §3, S51 SR-003, S50 SR-003, MFG-01 FR-006 | Demo System Admin. Sign in, filter employees, open invite form without submitting, check customer accounts and logs, sign out | Staff accounts, filter works, invitation form, read-only directories for customers and logs, back to login | PASS | 3 |
| ST-UAT-005 | P1 | [S54](../../../spec/screens/S54-sales-case-page.md) §4 and §8, exploratory recovery check | Demo Sales and Sales Admin. From List open the first case and select Quotation. Stay on the tab until the history request responds | A failed history read is distinguishable from a confirmed empty history | PASS | 5 |
| ST-SEC-001 | P0 | [S28](../../../spec/screens/S28-sales-pipeline.md) §3.1–3.3, [S27](../../../spec/screens/S27-admin-sales-pipeline.md) TR-08, [S36](../../../spec/screens/S36-staff-orders.md), [S37](../../../spec/screens/S37-staff-order-detail.md) | Read the starting state with [ST-SEC-001.expected.sql](../../../../tests/integration/ST-SEC-001.expected.sql) (read-only), then run [ST-SEC-001.mjs](../../../../tests/integration/ST-SEC-001.mjs): two synthetic Sales users, one customer each. Compares pipeline, orders, designs, notices and customer list from both sides, through the API and in the browser, then gives the demo lead back | Each sees and changes only the own customer; the other customer is 404, Sales Admin work 403; access ends with the assignment; nobody but Sales Admin reaches a lead without an owner | PASS | 6 |
| ST-INT-001 | P1 | [S47](../../../spec/screens/S47-analytics.md), [MFG-11](../../../spec/specs/spec-MFG-11.md) BR-001–003 | Pin period, product and known orders. Compute the expected KPIs with [ST-INT-001.expected.sql](../../../../tests/integration/ST-INT-001.expected.sql) (read-only), then run [ST-INT-001.mjs](../../../../tests/integration/ST-INT-001.mjs): Apply, compare totals and reopen snapshot | Results match independently computed eligible lines and applied filters | PASS | 3 |
| ST-AUT-001 | P0 | Test plan §4 step 3, baseline | No fixture. From the repository root run `npm run typecheck -w @weavelink/staff`, `npm run build -w @weavelink/staff`, then workspace-wide `npm run typecheck` | All exit 0 with no type errors and a completed production build | PASS | 8 |
| SYS-AUT-001 | P0 | Test plan §4 step 3, baseline; shared by both apps | Build both apps from the target SHA first ([SF-AUT-001](../storefront/test_cases.md), ST-AUT-001): `tests/scaffold.test.mjs` starts the existing production builds. Then run `npm test` from the repository root | Exit 0 and every test passes. Aggregate gate for the whole suite; per-requirement results are SF-AUT-002–006, ST-AUT-002–008 and SYS-AUT-002–005 | PASS | 9 |
| SYS-AUT-002 | P0 | MFG-01, MFG-02 · S04–S13 · map in [tools/aut_cases.mjs](../../../../tools/aut_cases.mjs) | Build both apps from the target SHA, then `node tools/aut_cases.mjs` (runs only the 9 mapped test files). | Exit 0 and every test in the mapped files passes | PASS | 6 |
| SYS-AUT-003 | P1 | Test plan §4 · S01, S08 · map in [tools/aut_cases.mjs](../../../../tools/aut_cases.mjs) | Build both apps from the target SHA, then `node tools/aut_cases.mjs` (runs only the 3 mapped test files). | Exit 0 and every test in the mapped files passes | PASS | 6 |
| SYS-AUT-004 | P0 | MFG-05, MFG-08 · S24, S26, S27 · map in [tools/aut_cases.mjs](../../../../tools/aut_cases.mjs) | Build both apps from the target SHA, then `node tools/aut_cases.mjs` (runs only the 2 mapped test files). | Exit 0 and every test in the mapped files passes | PASS | 6 |
| SYS-AUT-005 | P0 | MFG-06, MFG-07, MFG-09 · S30–S45 · map in [tools/aut_cases.mjs](../../../../tools/aut_cases.mjs) | Build both apps from the target SHA, then `node tools/aut_cases.mjs` (runs only the 9 mapped test files). | Exit 0 and every test in the mapped files passes | PASS | 6 |
| ST-AUT-002 | P1 | MFG-04 · S16–S19 · map in [tools/aut_cases.mjs](../../../../tools/aut_cases.mjs) | Build both apps from the target SHA, then `node tools/aut_cases.mjs` (runs only the 6 mapped test files). | Exit 0 and every test in the mapped files passes | PASS | 6 |
| ST-AUT-003 | P0 | MFG-08, MFG-05 · S27–S29 · map in [tools/aut_cases.mjs](../../../../tools/aut_cases.mjs) | Build both apps from the target SHA, then `node tools/aut_cases.mjs` (runs only the 2 mapped test files). | Exit 0 and every test in the mapped files passes | PASS | 6 |
| ST-AUT-004 | P0 | MFG-07, MFG-09 · S36–S39 · map in [tools/aut_cases.mjs](../../../../tools/aut_cases.mjs) | Build both apps from the target SHA, then `node tools/aut_cases.mjs` (runs only the 2 mapped test files). | Exit 0 and every test in the mapped files passes | PASS | 6 |
| ST-AUT-005 | P2 | MFG-10 · S46 · map in [tools/aut_cases.mjs](../../../../tools/aut_cases.mjs) | Build both apps from the target SHA, then `node tools/aut_cases.mjs` (runs only the 2 mapped test files). Covers the batch rules in code; full batch flows are SYS-E2E-005 and SYS-INT-006. | Exit 0 and every test in the mapped files passes | PASS | 6 |
| ST-AUT-006 | P1 | MFG-11 · S47 · map in [tools/aut_cases.mjs](../../../../tools/aut_cases.mjs) | Build both apps from the target SHA, then `node tools/aut_cases.mjs` (runs only the 20 mapped test files). | Exit 0 and every test in the mapped files passes | PASS | 6 |
| ST-AUT-007 | P1 | MFG-02, MFG-03 · S11, S12, S48 · map in [tools/aut_cases.mjs](../../../../tools/aut_cases.mjs) | Build both apps from the target SHA, then `node tools/aut_cases.mjs` (runs only the 3 mapped test files). | Exit 0 and every test in the mapped files passes | PASS | 6 |
| ST-AUT-008 | P2 | MFG-12 · S49–S50 · map in [tools/aut_cases.mjs](../../../../tools/aut_cases.mjs) | Build both apps from the target SHA, then `node tools/aut_cases.mjs` (runs only the 1 mapped test file). | Exit 0 and every test in the mapped files passes | PASS | 6 |
| ST-INT-002 | P0 | [MFG-08](../../../spec/specs/spec-MFG-08.md), [S27](../../../spec/screens/S27-admin-sales-pipeline.md), [S28](../../../spec/screens/S28-sales-pipeline.md) | Demo Sales Admin and UAT Sales. Script [ST-INT-002.mjs](../../../../tests/integration/ST-INT-002.mjs): both boards, Admin-only tab and stage, another owner's lead (read and move), no session, bad filter | Sales sees only own leads from Assigned; foreign lead 404 and unchanged; Admin sees all; 401/403/422 as listed. With `--own-lead`: a temporarily assigned lead is visible to the Sales, reassign stays Admin-only, access ends when the lead is returned | PASS | 5 |
| ST-INT-003 | P0 | [S27](../../../spec/screens/S27-admin-sales-pipeline.md) TR-03–TR-09, §3.11 | Demo Sales Admin, first open owned B2B lead (LEAD-A). Script [ST-INT-003.mjs](../../../../tests/integration/ST-INT-003.mjs) sends only moves the server must refuse | Each refused with its gate code (Closed Won, backward, skip, Lost reasons, stale 409, Mark ready stage, forged field); LEAD-A stage and version unchanged | PASS | 4 |
| SYS-INT-001 | P0 | [MFG-05](../../../spec/specs/spec-MFG-05.md), [S24](../../../spec/screens/S24-design-service-request.md), [S26](../../../spec/screens/S26-design-request-detail.md), [S27](../../../spec/screens/S27-admin-sales-pipeline.md) §3.11 | Demo Customer and Sales Admin, first Published product, Customer's classified lead. Script [SYS-INT-001.mjs](../../../../tests/integration/SYS-INT-001.mjs) checks that a missing or retired buyer type is refused (422), then creates one synthetic request and ends it Cancelled | Idempotent submit and review, key conflict 409, state/version conflicts 409, Customer view without CRM fields, repeated cancel is a no-op, both sites agree and the awaiting count returns to its start | PASS | 4 |
| SYS-INT-002 | P0 | [MFG-06](../../../spec/specs/spec-MFG-06.md), [MFG-07](../../../spec/specs/spec-MFG-07.md), [MFG-09](../../../spec/specs/spec-MFG-09.md), [PRD §6](../../../prd.md) | Rev 2 (2026-12-22: ordering records the digital approval; pay-then-confirm for orders with a sample). As revision 1, but new orders start at `DigitalDesignApproved` or `PendingContract`, no `approve-digital` call, and cleanup uses the cancellation path that applies to each order. Script [SYS-INT-002.mjs](../../../../tests/integration/SYS-INT-002.mjs) must be updated first ([plan §10](../../test_plan.md#10-known-gaps-and-outdated-scripts)) | Quantity limits, tier totals and sample fee; no gate can be skipped; revisions follow BR-015; contract hash and signing checks; deposit plus balance equals the total; both sites agree; no payment exists except a simulated service fee recorded on cancellation | NOT RUN | 6 |
| SYS-INT-003 | P0 | [PRD §6](../../../prd.md), [MFG-06](../../../spec/specs/spec-MFG-06.md), [MFG-07](../../../spec/specs/spec-MFG-07.md) US-2, [MFG-11](../../../spec/specs/spec-MFG-11.md) BR-001–002 | Rev 2 (2026-12-22: no digital-approval step). Read prices, then run [SYS-INT-003.mjs](../../../../tests/integration/SYS-INT-003.mjs) after removing its `approve-digital` call: order with a paid sample and a revision, contract, deposit, production, delivery, receipt, balance, Completed, then the S47 report. Needs owner approval | Gates cannot be skipped, each payment settles once, cancellation is refused from InProduction, deposit plus balance equals the contract total, and S47 grows by exactly that order | NOT RUN | 3 |
| ST-AUT-009 | P1 | MFG-08 · Staff customer profile · map in [tools/aut_cases.mjs](../../../../tools/aut_cases.mjs) | Build both apps from the target SHA, then `node tools/aut_cases.mjs` (runs only the 1 mapped test file). | Exit 0 and every test in the mapped files passes | PASS | 5 |
| ST-INT-004 | P0 | [S36](../../../spec/screens/S36-staff-orders.md), [S37](../../../spec/screens/S37-staff-order-detail.md), MFG-07 | Compute expected totals with [ST-INT-004.expected.sql](../../../../tests/integration/ST-INT-004.expected.sql) (read-only), then run [ST-INT-004.mjs](../../../../tests/integration/ST-INT-004.mjs) | Admin sees every order; Sales only assigned-customer orders, foreign order 404, actions and PDF 403; 401/422 as listed | PASS | 3 |
| SYS-E2E-001 | P0 | [MFG-06](../../../spec/specs/spec-MFG-06.md) BR-006, BR-013; [MFG-07](../../../spec/specs/spec-MFG-07.md) US-2; [S27](../../../spec/screens/S27-admin-sales-pipeline.md) TR-05; [R6-1](#r6-1-history) | Rev 2 (2026-12-22: cancellation requests). Customer and Sales Admin in separate sessions: failed then successful deposit, Customer sends a cancellation request on the Confirmed order, Sales Admin approves it, refund fails, is retried and succeeds; Sales Admin cancels another order whose deposit then arrives late. Script [sys-e2e-001.e2e.mjs](../../../../tests/e2e/sys-e2e-001.e2e.mjs) must be updated first | State, amount and transaction count match each rule on both sites; refunded equals captured minus retained fees; a late deposit is refunded and does not restore the order | NOT RUN | 3 |
| SYS-E2E-002 | P0 | [MFG-05](../../../spec/specs/spec-MFG-05.md) FR-010, BR-002; [S24](../../../spec/screens/S24-design-service-request.md), [S26](../../../spec/screens/S26-design-request-detail.md), [S29](../../../spec/screens/S29-staff-design-workspace.md), [S54](../../../spec/screens/S54-sales-case-page.md) | Rev 2 (2026-12-22: the share / revise / approve loop is retired). Customer submits a request with a reference image; Staff assesses Complex and proposes a fee; Customer accepts; Staff publishes the final design; Customer opens it and starts an order. Script [sys-e2e-002.e2e.mjs](../../../../tests/e2e/sys-e2e-002.e2e.mjs) must be rewritten first | Each state appears on both sites; no revision or approval action is offered; publication makes the request Delivered and the design orderable; earlier versions are kept | NOT RUN | 4 |
| ST-UI-006 | P1 | [S08](../../../spec/screens/S08-staff-login.md), [S09](../../../spec/screens/S09-staff-forgot-password.md), [S10](../../../spec/screens/S10-staff-reset-password.md) | Signed out. Local app at the target SHA. For each screen: open at 1440 px and 360 px, compare with the mockup in `docs/spec/screens/img` and the screen contract, tab through the main controls, run the accessibility scanner (WCAG 2.1 A and AA rules). Submit each form empty and invalid | Screen §8 of each contract: no page-level horizontal scroll at 360 px; elements as in the contract (listed mockup deviations count as expected); every control reachable by keyboard with visible focus; form fields labelled; status and errors announced; text contrast at least 4.5:1 (3:1 large); pointer targets at least 24 px; no serious or critical scanner finding | PASS | 1 |
| ST-UI-002 | P1 | [S27](../../../spec/screens/S27-admin-sales-pipeline.md), [S28](../../../spec/screens/S28-sales-pipeline.md), [S29](../../../spec/screens/S29-staff-design-workspace.md) | Demo Sales Admin, then demo Sales. Local app at the target SHA. For each screen: open at 1440 px and 360 px, compare with the mockup in `docs/spec/screens/img` and the screen contract, tab through the main controls, run the accessibility scanner (WCAG 2.1 A and AA rules). Board and list views; case page; assignment dialog | Screen §8 of each contract: no page-level horizontal scroll at 360 px; elements as in the contract (listed mockup deviations count as expected); every control reachable by keyboard with visible focus; form fields labelled; status and errors announced; text contrast at least 4.5:1 (3:1 large); pointer targets at least 24 px; no serious or critical scanner finding; dialogs keep focus inside and return it on close [Developer variant](#developer-scope-on-22-december) | PASS | 4 |
| ST-UI-003 | P1 | [S36](../../../spec/screens/S36-staff-orders.md)–[S45](../../../spec/screens/S45-contract-template-edit.md) | Demo Sales Admin. Local app at the target SHA. For each screen: open at 1440 px and 360 px, compare with the mockup in `docs/spec/screens/img` and the screen contract, tab through the main controls, run the accessibility scanner (WCAG 2.1 A and AA rules). Orders, order detail, contracts, payments, payment detail, templates list, create and edit (edit cancelled without saving) | Screen §8 of each contract: no page-level horizontal scroll at 360 px; elements as in the contract (listed mockup deviations count as expected); every control reachable by keyboard with visible focus; form fields labelled; status and errors announced; text contrast at least 4.5:1 (3:1 large); pointer targets at least 24 px; no serious or critical scanner finding; wide tables scroll inside a labelled region at 360 px [Developer variant](#developer-scope-on-22-december) | PASS | 3 |
| ST-UI-004 | P2 | [S16](../../../spec/screens/S16-admin-products.md)–[S19](../../../spec/screens/S19-product-design-rules.md), [S46](../../../spec/screens/S46-production-planning.md), [S47](../../../spec/screens/S47-analytics.md) | Demo Sales Admin. Local app at the target SHA. For each screen: open at 1440 px and 360 px, compare with the mockup in `docs/spec/screens/img` and the screen contract, tab through the main controls, run the accessibility scanner (WCAG 2.1 A and AA rules). Product create and edit opened but not saved | Screen §8 of each contract: no page-level horizontal scroll at 360 px; elements as in the contract (listed mockup deviations count as expected); every control reachable by keyboard with visible focus; form fields labelled; status and errors announced; text contrast at least 4.5:1 (3:1 large); pointer targets at least 24 px; no serious or critical scanner finding; charts have a text or table alternative [Developer variant](#developer-scope-on-22-december) | PASS | 3 |
| ST-UI-005 | P2 | [S48](../../../spec/screens/S48-staff-accounts.md), [S49](../../../spec/screens/S49-system-configuration.md), [S50](../../../spec/screens/S50-system-logs.md), [S51](../../../spec/screens/S51-customer-accounts.md) | Rev 2 (2026-12-22: adds S51). System Admin. In scope only if the lead confirms. Local app at the target SHA; for each screen at 1440 and 360 px compare with the screen contract, tab through the controls and run the accessibility scanner. Nothing saved | Screen §8 of each contract: no page-level sideways scroll; keyboard reach with visible focus; labelled fields; announced errors; contrast 4.5:1; no serious or critical scanner finding | NOT RUN | 0 |
| ST-REL-001 | P1 | [MFG-01](../../../spec/specs/spec-MFG-01.md) BR-004; §8 of [S27](../../../spec/screens/S27-admin-sales-pipeline.md), [S37](../../../spec/screens/S37-staff-order-detail.md) | Demo Sales Admin opens Edit lead and an order action; the session is revoked in a second tab; then save | Refused with 401 and nothing written; the page says the session ended and offers sign-in; no partial change on the lead or order (checked read-only) [Developer variant](#developer-scope-on-22-december) | PASS | 3 |
| ST-REL-002 | P1 | [S27](../../../spec/screens/S27-admin-sales-pipeline.md) TR-09; build log 2026-12-18 23:32 (PR 133) | Demo Sales Admin keeps the pipeline and a case open with unsaved input. The refresh request is made to fail (500, connection cut), and the same lead is changed from another session | Unsaved input stays on screen during failed refreshes; refreshing resumes after recovery; saving after the other change reports a version conflict instead of overwriting | PASS | 1 |
| SYS-REL-001 | P1 | [PRD](../../../prd.md) §3 (AI unavailable); [MFG-04](../../../spec/specs/spec-MFG-04.md), [MFG-05](../../../spec/specs/spec-MFG-05.md), [MFG-11](../../../spec/specs/spec-MFG-11.md) | Both local apps started with every AI address pointing to a closed local port. Use the catalogue, compare, chat, design tool (background removal, try-on) and S47, then place an order path up to the summary. No AI cost | Each AI part shows a safe error, no technical detail; catalogue, design save, order path and S47 figures keep working | PASS | 1 |
| ST-AI-001 | P1 | [MFG-11](../../../spec/specs/spec-MFG-11.md) SC-002, SC-007; [S47](../../../spec/screens/S47-analytics.md) §2.2 | Local Staff on the current n8n. Run `tools/check_analytics_explain_golden.mjs` (golden questions) as Sales Admin; ask as Sales and Customer; try a prompt that asks to ignore the role or invent a cause. About 10 executions | Answers use only the saved report's figures and denominators; revenue and cash kept apart; unsupported causes refused or asked to clarify; other roles denied; nothing leaks from outside the report | PASS | 2 |
| ST-MON-001 | P1 | [Test plan](../../test_plan.md) §3, §8 | Isolated target from [monitoring/README.md](../../../../monitoring/README.md), 3 simulated users per app. Run `monitoring/rehearse.sh database <run-id>`: stop the database, then start it again | `Unavailable` and `SustainedErrors` fire during the outage and clear after it; 5xx counts agree in log, metrics and k6 | PASS | 2 |
| ST-MON-002 | P2 | [Test plan](../../test_plan.md) §3, §8 | Isolated target from [monitoring/README.md](../../../../monitoring/README.md), 3 simulated users per app. Run `monitoring/rehearse.sh slow <run-id>`: lock two tables for 0.9 s of every second, then stop | `ElevatedP95` fires during the slowdown and clears after it; no 5xx and still ready | PASS | 3 |
| SYS-MON-001 | P1 | [Test plan](../../test_plan.md) §3, §8 | Both apps on the isolated target. Compare response header, error body and logs for the same request, search the logs for sensitive values, call the health routes with the database up and down | One request ID in all places, structured lines without sensitive values, correct status codes | PASS | 2 |
| SYS-MON-002 | P1 | [Test plan](../../test_plan.md) §3, §8 | Isolated target from [monitoring/README.md](../../../../monitoring/README.md), 3 simulated users per app. Run `monitoring/rehearse.sh stopped <run-id>`: stop Storefront, start it again. Then restart Prometheus | `Unavailable` fires for Storefront only and clears; stored metrics survive the restart | PASS | 2 |
| SYS-MON-003 | P1 | [Test plan](../../test_plan.md) §8, hosted sites | Watch both hosted sites with [probe.js](../../../../monitoring/k6/probe.js), one visitor, read-only, every 30 s. Rehearse `HostedDown` with an address that does not exist | Every check of both sites passes; the alert fires for the rehearsal only and clears | PASS | 2 |
| SYS-MON-004 | P1 | [Test plan](../../test_plan.md) §8, hosted sites | Use both hosted sites normally, then read Vercel Logs and Observability → Functions, and export the request log | No 5xx, no log line at error level, memory well below the limit; CPU and speed recorded | PASS | 5 |
| ST-E2E-001 | P1 | [S08](../../../spec/screens/S08-staff-login.md), S16, S27, S39, S41, S46, S47 | Hosted site, demo Sales Admin, read-only; a person signs in by hand. [hosted-readonly.mjs](../../../../tests/e2e/hosted-readonly.mjs) | Every screen shows its own content, with no sign-in page, no refused or failed request and no script error [Developer variant](#developer-scope-on-22-december) | PASS | 2 |
| ST-E2E-002 | P1 | [S08](../../../spec/screens/S08-staff-login.md), S28 | Hosted site, demo Sales, read-only; a person signs in by hand. [hosted-readonly.mjs](../../../../tests/e2e/hosted-readonly.mjs) | Every screen shows its own content, with no sign-in page, no refused or failed request and no script error [Developer variant](#developer-scope-on-22-december) | PASS | 1 |
| ST-E2E-003 | P1 | S08, S13, S16–19, S27–29, S37, S39, S43–47, S48, S50, S54 | Local Edge, three demo roles. 1. Check signed-out redirect. 2. Open Pipeline, a case, history and Back. 3. Check contracts, SKU, filters and keyboard access at 360 and 1440 px. 4. Sign out. [Procedure](03_e2e/ST-E2E-003_local-staff-regression/run-002_2026-12-22/result.md) | Login appears, history states and list navigation are correct, retry restores data, screens fit and logout succeeds [Independent follow-up](03_e2e/ST-E2E-003_local-staff-regression/run-005_2026-12-22/result.md) | PASS | 5 |
| ST-E2E-004 | P1 | S08, S13, S16–19, S27–28, S39, S41, S43–45, S47–48, S50, S54 | After an approved release, demo Sales, Sales Admin and System Admin. 1. Open Orders signed out. 2. Follow [release checks](03_e2e/ST-E2E-004_production-release/run-001_2026-12-22/result.md) by role with saves intercepted. 3. Log out and check session. | Correct access and recovery, keyboard operation, responsive views and revoked sessions | PASS | 4 |
| ST-UI-001 | P2 | [S08](../../../spec/screens/S08-staff-login.md) | Hosted site, signed out. [hosted-readonly.mjs](../../../../tests/e2e/hosted-readonly.mjs): sign-in screens at desktop and phone width | No sideways scrolling, one main heading, controls named, no script error | PASS | 1 |
| ST-SEC-002 | P0 | [S08](../../../spec/screens/S08-staff-login.md) | Hosted site, signed out. [hosted-readonly.mjs](../../../../tests/e2e/hosted-readonly.mjs): staff screens and data addresses | No staff data is shown and data addresses refuse with 401 | PASS | 1 |
| ST-PERF-001 | P2 | Test plan §7, observation only | Hosted site, one visitor, no load. [hosted-readonly.mjs](../../../../tests/e2e/hosted-readonly.mjs) | Every answer is valid; times are recorded | PASS | 1 |
| SYS-INT-004 | P0 | [MFG-06](../../../spec/specs/spec-MFG-06.md) BR-013, SC-006; [S35](../../../spec/screens/S35-customer-order-detail.md) #12; [S54](../../../spec/screens/S54-sales-case-page.md) §3.9 | Customer, Sales Admin and Sales. Normal synthetic orders: free direct cancel; request then reject; request then withdraw; approve with a captured deposit; approve without payment then pay the service fee; let the second such fee lapse (or record why not); Sales tries to decide | Each path ends in the state the rule names; refund = captured minus fees (at least 1 VND); one open request per order; Sales is refused; nothing cancels from `InProduction` | NOT RUN | 0 |
| SYS-INT-005 | P0 | [MFG-06](../../../spec/specs/spec-MFG-06.md) BR-013, US-5 criteria 8–10; [S35](../../../spec/screens/S35-customer-order-detail.md) #12a; [S57](../../../spec/screens/S57-design-request-triage.md) | Orders with a sample record and from a design-service request. Cancel request → dialog → Pay and send; try another status change while waiting; Sales Admin confirms. Repeat with a fee of 0 and on a design request alone, before and after the fee is accepted | Fee shown equals design fee plus sample fee; while waiting `CANCELLATION_PENDING`; only confirmation cancels and refunds captured payments in full; fee 0 cancels at once; an accepted design fee ends free cancellation | NOT RUN | 0 |
| SYS-E2E-003 | P0 | [S58](../../../spec/screens/S58-quote-requests.md); [MFG-06](../../../spec/specs/spec-MFG-06.md) BR-023, BR-024; [MFG-08](../../../spec/specs/spec-MFG-08.md) BR-013 | Customer asks for a quote above the product maximum; Sales Admin prices it, re-prices, and Sales views it; Customer orders at that price; try an unpriced, an already ordered and (if a fixture allows) an expired request | A lead exists; only Sales Admin can price (100,000–9,999,999,999 VND); order summary total equals the Dony price; refusals `QUOTE_UNAVAILABLE` / `ALREADY_ORDERED`; history keeps earlier prices | NOT RUN | 0 |
| SYS-E2E-004 | P1 | [S59](../../../spec/screens/S59-activate-account.md); [MFG-01](../../../spec/specs/spec-MFG-01.md) US-7; [MFG-08](../../../spec/specs/spec-MFG-08.md) BR-014 | Needs a real test mailbox. Sales Admin adds a lead with a new email, resends the link; the person activates, signs in; reuse the link; sign up with an unactivated email; add a lead with a staff email | One account, activated once; before activation it is not in the Customer directory; reuse is refused; sign-up returns `ACTIVATION_SENT`; a staff email is refused; the lead is saved only if the email is sent | NOT RUN | 0 |
| SYS-E2E-005 | P1 | [MFG-10](../../../spec/specs/spec-MFG-10.md) US-1 to US-4; [S31](../../../spec/screens/S31-production-option.md), [S46](../../../spec/screens/S46-production-planning.md) | Synthetic Customers on a batch-enabled product. Join with the policy; one order with a sample; close; sign and pay the deposit; confirm; start production. A second batch below the floor: extend once, cancel, order alone | No contract or payment before close; signed price equals the registration price; production refused before Confirm; shortfall notices reach members only; other members' data never shown | NOT RUN | 0 |
| SYS-INT-006 | P1 | [MFG-10](../../../spec/specs/spec-MFG-10.md) US-5, BR-018 to BR-020; [S46](../../../spec/screens/S46-production-planning.md) | Sales Admin adds a paid order that fits to a batch run, tries one that does not fit and one already in a run, removes it, then cancels the batch | `ORDER_DOES_NOT_FIT` / `ORDER_ALREADY_ADDED`; price, contract and due date unchanged; the Customer sees nothing; production waits for Confirmed; cancelling removes added orders | NOT RUN | 0 |
| SYS-E2E-006 | P1 | [MFG-06](../../../spec/specs/spec-MFG-06.md); [MFG-07](../../../spec/specs/spec-MFG-07.md) FR-007; [PRD](../../../prd.md) M-11 | Needs a real test mailbox and SMTP settings. Place an order, then record delivery evidence; repeat once with the mailbox settings absent | Exactly one order-placed and one delivery email to the order's contact email, readable on a phone with images; no other status sends mail; with mail unavailable the order still succeeds | NOT RUN | 0 |
| SYS-E2E-007 | P1 | [MFG-06](../../../spec/specs/spec-MFG-06.md) BR-022; [MFG-05](../../../spec/specs/spec-MFG-05.md) FR-023; [S54](../../../spec/screens/S54-sales-case-page.md) | Polo with a vector front logo and a sleeve print. Place the order, then open the case on Staff as Sales Admin and Sales | Order files match the design (front, back, logos, sleeve images, sides); "Download SVG" works for Staff and is refused without the role; files stay the same after the design is edited later | NOT RUN | 0 |
| SYS-INT-007 | P2 | [MFG-04](../../../spec/specs/spec-MFG-04.md) BR-021; [S17](../../../spec/screens/S17-product-create.md), [S18](../../../spec/screens/S18-product-edit.md) | Sales Admin saves English content on a disposable product; check Storefront in both languages; open an earlier order of that product | English shows where saved, Vietnamese otherwise; earlier order snapshots and prices unchanged; new versions carry the English copy | NOT RUN | 0 |
| ST-SEC-003 | P0 | [S51](../../../spec/screens/S51-customer-accounts.md), [S52](../../../spec/screens/S52-product-categories.md), [S53](../../../spec/screens/S53-sales-products.md), [S55](../../../spec/screens/S55-customer-directory.md), [S56](../../../spec/screens/S56-customer-profile.md), [S58](../../../spec/screens/S58-quote-requests.md) SR-003 | Guest, Customer, Sales, Sales Admin and System Admin try each screen and its data addresses, including a Hidden product in the Sales list, another Sales user's customer, quote pricing and confirming a paid cancellation | Role × action matches each screen's rules (403 or 404 as written); nothing written on a refusal; a closed account shows no name or email | PASS | 3 |
| ST-INT-005 | P2 | [S52](../../../spec/screens/S52-product-categories.md); [MFG-04](../../../spec/specs/spec-MFG-04.md) FR-027, BR-020 | Sales Admin adds and edits a disposable category and sub-category; duplicate code; missing compare group | `DUPLICATE_CATEGORY`; compare group required; codes fixed; no delete; Storefront shows the change | PASS | 1 |
| ST-INT-006 | P2 | [S51](../../../spec/screens/S51-customer-accounts.md), [S55](../../../spec/screens/S55-customer-directory.md), [S56](../../../spec/screens/S56-customer-profile.md); [MFG-08](../../../spec/specs/spec-MFG-08.md) FR-010 | Compare directory and profile totals for synthetic customers with read-only database queries; filter Customer accounts by status | Totals count settled payments minus refunds; failed or pending attempts add nothing; reassigned customers show as previously assigned without totals | PASS | 1 |
| ST-UI-007 | P2 | [S46](../../../spec/screens/S46-production-planning.md), [S52](../../../spec/screens/S52-product-categories.md), [S53](../../../spec/screens/S53-sales-products.md), [S54](../../../spec/screens/S54-sales-case-page.md), [S55](../../../spec/screens/S55-customer-directory.md), [S56](../../../spec/screens/S56-customer-profile.md), [S57](../../../spec/screens/S57-design-request-triage.md) | Local app, Sales Admin and Sales, 1440 and 360 px, keyboard walk and scan of the batch board and page, categories, Sales product list, case page, customer screens and triage | No page-level sideways scroll; keyboard reach with visible focus; labels; contrast 4.5:1; no serious or critical scanner finding | PASS | 4 |
| ST-AI-002 | P1 | [MFG-11](../../../spec/specs/spec-MFG-11.md) §5.5; [S47](../../../spec/screens/S47-analytics.md) SR-006 | Sales Admin asks about the open report, asks about another period, uses Show these figures, reloads, starts a new chat; a second Sales Admin opens history. Approve the AI credit first | Every figure comes from a saved result; a proposed query runs only after confirmation and leaves the report unchanged; chats are per account; unsupported questions are refused | PASS | 2 |

## Execution history

| ID | Run and timestamp | Target SHA | Type | Result | Tester | Bug or fix | Evidence |
|---|---|---|---|---|---|---|---|
| ST-AUT-001 | run-001 · 2026-12-15 22:41 +07:00 | 07b9a1b | Initial | PASS. Typecheck clean (Staff and all workspaces); build 49/49 pages, no warnings | QA | — | [Result](01_automated/ST-AUT-001_staff-typecheck-build/run-001_2026-12-15/result.md) |
| SYS-AUT-001 | run-001 · 2026-12-15 22:41 +07:00 | 07b9a1b | Initial | FAIL. 408/409; scaffold test ran on a stale Staff build (`/admin/orders` 200, expected 307). Test fixture error, no defect | QA | Fixture: rebuild before testing | [Result](01_automated/SYS-AUT-001_repository-test-suite/run-001_2026-12-15/result.md) |
| SYS-AUT-001 | run-002 · 2026-12-15 22:43 +07:00 | 07b9a1b | Retest | PASS. 409/409 after fresh builds of both apps | QA | Retest of run-001 | [Result](01_automated/SYS-AUT-001_repository-test-suite/run-002_2026-12-15/result.md) |
| SYS-AUT-002 | run-001 · 2026-12-15 22:48 +07:00 | 07b9a1b | Initial | PASS. 54 tests, 54 pass · Identity, sessions, verification and notifications | QA | — | [Result](01_automated/SYS-AUT-002_identity-sessions-verification-and-notifications/run-001_2026-12-15/result.md) |
| SYS-AUT-003 | run-001 · 2026-12-15 22:48 +07:00 | 07b9a1b | Initial | PASS. 2 tests, 2 pass · App shells and route isolation | QA | — | [Result](01_automated/SYS-AUT-003_app-shells-and-route-isolation/run-001_2026-12-15/result.md) |
| SYS-AUT-004 | run-001 · 2026-12-15 22:48 +07:00 | 07b9a1b | Initial | PASS. 13 tests, 13 pass · Design requests, assessment and committed due | QA | — | [Result](01_automated/SYS-AUT-004_design-requests-assessment-and-committed-due/run-001_2026-12-15/result.md) |
| SYS-AUT-005 | run-001 · 2026-12-15 22:48 +07:00 | 07b9a1b | Initial | PASS. 13 tests, 13 pass · Order, contract and payment domain rules | QA | — | [Result](01_automated/SYS-AUT-005_order-contract-and-payment-domain-rules/run-001_2026-12-15/result.md) |
| ST-INT-002 | run-001 · 2026-12-15 23:07 +07:00 | fd0423b | Initial | BLOCKED. UAT Sales sign-in returned 401 (account Active; last successful sign-in 2026-11-30); no scope check ran | QA | Fixture: verify UAT Sales password in `.env` | [Result](02_integration/ST-INT-002_sales-pipeline-data-scope/run-001_2026-12-15/result.md) |
| ST-INT-002 | run-002 · 2026-12-16 21:44 +07:00 | fd0423b | Retest | PASS. 8/8; foreign lead 404 and unchanged. Limit: the UAT Sales owns no lead, so seeing own leads is not yet exercised | QA | `.env` password updated from the team guideline | [Result](02_integration/ST-INT-002_sales-pipeline-data-scope/run-002_2026-12-16/result.md) |
| ST-INT-002 | run-003 · 2026-12-16 22:13 +07:00 | 5f066ce (app = dev e773c5e) | Regression | PASS. 12/12 with `--own-lead`: the Sales sees and opens its own lead, cannot reassign it (403), and loses access once the lead is returned (404). Lead restored to its original owner | QA | Covers the run-002 limit | [Result](02_integration/ST-INT-002_sales-pipeline-data-scope/run-003_2026-12-16/result.md) |
| ST-INT-001 | run-001 · 2026-12-16 21:55 +07:00 | fd0423b | Initial | PASS. 8/8; November 2026 KPIs (60 orders, 30 cancelled, 1 new customer, revenue 8,170,000, cash 47,030,000 VND) and product filter equal the oracle; snapshot reopens identically | QA | — | [Result](02_integration/ST-INT-001_s47-overview-totals/run-001_2026-12-16/result.md) |
| ST-INT-003 | run-001 · 2026-12-15 23:07 +07:00 | fd0423b | Initial | PASS. 10/10 steps; lead unchanged | QA | — | [Result](02_integration/ST-INT-003_pipeline-stage-gates/run-001_2026-12-15/result.md) |
| SYS-INT-001 | run-001 · 2026-12-15 23:08 +07:00 | fd0423b | Initial | FAIL. 12/13; repeated cancel returned 200. Test error: MFG-05 FR-013 makes it a no-op; no defect | QA | Expectation corrected | [Result](02_integration/SYS-INT-001_design-request-lifecycle/run-001_2026-12-15/result.md) |
| SYS-INT-001 | run-002 · 2026-12-15 23:08 +07:00 | fd0423b | Retest | PASS. 14/14; REQ `80eb4705` ended Cancelled | QA | Retest of run-001 | [Result](02_integration/SYS-INT-001_design-request-lifecycle/run-002_2026-12-15/result.md) |
| ST-AUT-002 | run-001 · 2026-12-15 22:48 +07:00 | 07b9a1b | Initial | PASS. 20 tests, 20 pass · Product administration and design rules | QA | — | [Result](01_automated/ST-AUT-002_product-administration-and-design-rules/run-001_2026-12-15/result.md) |
| ST-AUT-003 | run-001 · 2026-12-15 22:48 +07:00 | 07b9a1b | Initial | PASS. 15 tests, 15 pass · Sales pipeline and design workspace | QA | — | [Result](01_automated/ST-AUT-003_sales-pipeline-and-design-workspace/run-001_2026-12-15/result.md) |
| ST-AUT-004 | run-001 · 2026-12-15 22:48 +07:00 | 07b9a1b | Initial | PASS. 8 tests, 8 pass · Staff orders and contract documents | QA | — | [Result](01_automated/ST-AUT-004_staff-orders-and-contract-documents/run-001_2026-12-15/result.md) |
| ST-AUT-005 | run-001 · 2026-12-15 22:48 +07:00 | 07b9a1b | Initial | PASS. 19 tests, 19 pass · Production planning | QA | — | [Result](01_automated/ST-AUT-005_production-planning/run-001_2026-12-15/result.md) |
| ST-AUT-006 | run-001 · 2026-12-15 22:48 +07:00 | 07b9a1b | Initial | PASS. 105 tests, 105 pass · Analytics reports, exports and AI explanation | QA | — | [Result](01_automated/ST-AUT-006_analytics-reports-exports-and-ai-explanation/run-001_2026-12-15/result.md) |
| ST-AUT-007 | run-001 · 2026-12-15 22:48 +07:00 | 07b9a1b | Initial | PASS. 18 tests, 18 pass · Staff accounts, profile and menu | QA | — | [Result](01_automated/ST-AUT-007_staff-accounts-profile-and-menu/run-001_2026-12-15/result.md) |
| ST-AUT-008 | run-001 · 2026-12-15 22:48 +07:00 | 07b9a1b | Initial | PASS. 6 tests, 6 pass · System operations | QA | — | [Result](01_automated/ST-AUT-008_system-operations/run-001_2026-12-15/result.md) |
| ST-AUT-001 | run-002 · 2026-12-16 22:48 +07:00 | 7294951 | Regression | PASS. Typecheck clean; build 49/49 pages with one Turbopack warning (product-images.ts:65) | QA | — | [Result](01_automated/ST-AUT-001_staff-typecheck-build/run-002_2026-12-16/result.md) |
| SYS-AUT-001 | run-003 · 2026-12-16 22:48 +07:00 | 7294951 | Regression | PASS. 437/437 across 82 files | QA | — | [Result](01_automated/SYS-AUT-001_repository-test-suite/run-003_2026-12-16/result.md) |
| SYS-AUT-002 | run-002 · 2026-12-16 22:48 +07:00 | 7294951 | Regression | PASS. 54 tests, 54 pass | QA | — | [Result](01_automated/SYS-AUT-002_identity-sessions-verification-and-notifications/run-002_2026-12-16/result.md) |
| SYS-AUT-003 | run-002 · 2026-12-16 22:48 +07:00 | 7294951 | Regression | PASS. 2 tests, 2 pass | QA | — | [Result](01_automated/SYS-AUT-003_app-shells-and-route-isolation/run-002_2026-12-16/result.md) |
| SYS-AUT-004 | run-002 · 2026-12-16 22:48 +07:00 | 7294951 | Regression | PASS. 13 tests, 13 pass | QA | — | [Result](01_automated/SYS-AUT-004_design-requests-assessment-and-committed-due/run-002_2026-12-16/result.md) |
| SYS-AUT-005 | run-002 · 2026-12-16 22:48 +07:00 | 7294951 | Regression | PASS. 13 tests, 13 pass | QA | — | [Result](01_automated/SYS-AUT-005_order-contract-and-payment-domain-rules/run-002_2026-12-16/result.md) |
| ST-AUT-002 | run-002 · 2026-12-16 22:48 +07:00 | 7294951 | Regression | PASS. 20 tests, 20 pass | QA | — | [Result](01_automated/ST-AUT-002_product-administration-and-design-rules/run-002_2026-12-16/result.md) |
| ST-AUT-003 | run-002 · 2026-12-16 22:48 +07:00 | 7294951 | Regression | PASS. 15 tests, 15 pass | QA | — | [Result](01_automated/ST-AUT-003_sales-pipeline-and-design-workspace/run-002_2026-12-16/result.md) |
| ST-AUT-004 | run-002 · 2026-12-16 22:48 +07:00 | 7294951 | Regression | PASS. 8 tests, 8 pass | QA | — | [Result](01_automated/ST-AUT-004_staff-orders-and-contract-documents/run-002_2026-12-16/result.md) |
| ST-AUT-005 | run-002 · 2026-12-16 22:48 +07:00 | 7294951 | Regression | PASS. 19 tests, 19 pass | QA | — | [Result](01_automated/ST-AUT-005_production-planning/run-002_2026-12-16/result.md) |
| ST-AUT-006 | run-002 · 2026-12-16 22:48 +07:00 | 7294951 | Regression | PASS. 105 tests, 105 pass | QA | — | [Result](01_automated/ST-AUT-006_analytics-reports-exports-and-ai-explanation/run-002_2026-12-16/result.md) |
| ST-AUT-007 | run-002 · 2026-12-16 22:48 +07:00 | 7294951 | Regression | PASS. 18 tests, 18 pass | QA | — | [Result](01_automated/ST-AUT-007_staff-accounts-profile-and-menu/run-002_2026-12-16/result.md) |
| ST-AUT-008 | run-002 · 2026-12-16 22:48 +07:00 | 7294951 | Regression | PASS. 6 tests, 6 pass | QA | — | [Result](01_automated/ST-AUT-008_system-operations/run-002_2026-12-16/result.md) |
| ST-AUT-009 | run-001 · 2026-12-16 22:48 +07:00 | 7294951 | Initial | PASS. 2 tests, 2 pass | QA | — | [Result](01_automated/ST-AUT-009_customer-crm-profile-totals/run-001_2026-12-16/result.md) |
| ST-INT-004 | run-001 · 2026-12-16 23:00 +07:00 | 4e90c08 | Initial | PASS. 10/10. Limit: the UAT Sales has no assigned customer, so own orders not exercised | QA | — | [Result](02_integration/ST-INT-004_staff-order-scope/run-001_2026-12-16/result.md) |
| ST-AUT-001 | run-003 · 2026-12-17 15:14 +07:00 | 1e977f7 | Regression | PASS. Typecheck clean; build 49/49 pages with the known Turbopack warning (product-images.ts:65) | QA | — | [Result](01_automated/ST-AUT-001_staff-typecheck-build/run-003_2026-12-17/result.md) |
| SYS-AUT-001 | run-004 · 2026-12-17 15:14 +07:00 | 1e977f7 | Regression | PASS. 446/446 across 85 files | QA | — | [Result](01_automated/SYS-AUT-001_repository-test-suite/run-004_2026-12-17/result.md) |
| SYS-AUT-002 | run-003 · 2026-12-17 15:14 +07:00 | 1e977f7 | Regression | PASS. 54 tests, 54 pass | QA | — | [Result](01_automated/SYS-AUT-002_identity-sessions-verification-and-notifications/run-003_2026-12-17/result.md) |
| SYS-AUT-003 | run-003 · 2026-12-17 15:14 +07:00 | 1e977f7 | Regression | PASS. 2 tests, 2 pass | QA | — | [Result](01_automated/SYS-AUT-003_app-shells-and-route-isolation/run-003_2026-12-17/result.md) |
| SYS-AUT-004 | run-003 · 2026-12-17 15:14 +07:00 | 1e977f7 | Regression | PASS. 14 tests, 14 pass | QA | — | [Result](01_automated/SYS-AUT-004_design-requests-assessment-and-committed-due/run-003_2026-12-17/result.md) |
| SYS-AUT-005 | run-003 · 2026-12-17 15:14 +07:00 | 1e977f7 | Regression | PASS. 17 tests, 17 pass | QA | — | [Result](01_automated/SYS-AUT-005_order-contract-and-payment-domain-rules/run-003_2026-12-17/result.md) |
| ST-AUT-002 | run-003 · 2026-12-17 15:14 +07:00 | 1e977f7 | Regression | PASS. 21 tests, 21 pass | QA | — | [Result](01_automated/ST-AUT-002_product-administration-and-design-rules/run-003_2026-12-17/result.md) |
| ST-AUT-003 | run-003 · 2026-12-17 15:14 +07:00 | 1e977f7 | Regression | PASS. 15 tests, 15 pass | QA | — | [Result](01_automated/ST-AUT-003_sales-pipeline-and-design-workspace/run-003_2026-12-17/result.md) |
| ST-AUT-004 | run-003 · 2026-12-17 15:14 +07:00 | 1e977f7 | Regression | PASS. 8 tests, 8 pass | QA | — | [Result](01_automated/ST-AUT-004_staff-orders-and-contract-documents/run-003_2026-12-17/result.md) |
| ST-AUT-005 | run-003 · 2026-12-17 15:14 +07:00 | 1e977f7 | Regression | PASS. 19 tests, 19 pass | QA | — | [Result](01_automated/ST-AUT-005_production-planning/run-003_2026-12-17/result.md) |
| ST-AUT-006 | run-003 · 2026-12-17 15:14 +07:00 | 1e977f7 | Regression | PASS. 105 tests, 105 pass | QA | — | [Result](01_automated/ST-AUT-006_analytics-reports-exports-and-ai-explanation/run-003_2026-12-17/result.md) |
| ST-AUT-007 | run-003 · 2026-12-17 15:14 +07:00 | 1e977f7 | Regression | PASS. 18 tests, 18 pass | QA | — | [Result](01_automated/ST-AUT-007_staff-accounts-profile-and-menu/run-003_2026-12-17/result.md) |
| ST-AUT-008 | run-003 · 2026-12-17 15:14 +07:00 | 1e977f7 | Regression | PASS. 6 tests, 6 pass | QA | — | [Result](01_automated/ST-AUT-008_system-operations/run-003_2026-12-17/result.md) |
| ST-AUT-009 | run-002 · 2026-12-17 15:14 +07:00 | 1e977f7 | Regression | PASS. 2 tests, 2 pass | QA | — | [Result](01_automated/ST-AUT-009_customer-crm-profile-totals/run-002_2026-12-17/result.md) |
| SYS-INT-001 | run-003 · 2026-12-17 15:18 +07:00 | 1e977f7 | Regression | PASS. 15/15; new step for the required buyer type; REQ `f1890dad` ended Cancelled | QA | Case revised 2026-12-17 | [Result](02_integration/SYS-INT-001_design-request-lifecycle/run-003_2026-12-17/result.md) |
| ST-INT-002 | run-004 · 2026-12-17 15:19 +07:00 | 1e977f7 | Regression | PASS. 12/12 with `--own-lead`; lead restored to its owner. Limit: only one B2B lead on the board | QA | — | [Result](02_integration/ST-INT-002_sales-pipeline-data-scope/run-004_2026-12-17/result.md) |
| ST-INT-003 | run-002 · 2026-12-17 15:19 +07:00 | 1e977f7 | Regression | PASS. 10/10. Its skip step targeted the retired Qualified stage; see run-003 | QA | — | [Result](02_integration/ST-INT-003_pipeline-stage-gates/run-002_2026-12-17/result.md) |
| ST-INT-003 | run-003 · 2026-12-17 15:20 +07:00 | 1e977f7 | Regression | PASS. 11/11 with the current stages; lead unchanged | QA | Case revised 2026-12-17 | [Result](02_integration/ST-INT-003_pipeline-stage-gates/run-003_2026-12-17/result.md) |
| ST-INT-001 | run-002 · 2026-12-17 15:19 +07:00 | 1e977f7 | Regression | PASS. 8/8; November 2026 KPIs equal the SQL oracle | QA | — | [Result](02_integration/ST-INT-001_s47-overview-totals/run-002_2026-12-17/result.md) |
| ST-INT-004 | run-002 · 2026-12-17 15:19 +07:00 | 1e977f7 | Regression | PASS. 10/10. Limit: the UAT Sales still has no assigned customer | QA | — | [Result](02_integration/ST-INT-004_staff-order-scope/run-002_2026-12-17/result.md) |
| SYS-INT-002 | run-001 · 2026-12-17 15:25 +07:00 | 1e977f7 | Initial | FAIL. Stopped at step 1. Test error: the script chose a print method this fabric does not support; nothing was created | QA | Script corrected | [Result](02_integration/SYS-INT-002_order-flow-to-deposit/run-001_2026-12-17/result.md) |
| SYS-INT-002 | run-002 · 2026-12-17 15:27 +07:00 | 1e977f7 | Retest | FAIL. 26/32. BUG-18, BUG-20 and BUG-21 found; steps 25 and 28 failed only because the script assumed the failed revision had succeeded | QA | BUG-18, BUG-20, BUG-21 | [Result](02_integration/SYS-INT-002_order-flow-to-deposit/run-002_2026-12-17/result.md) |
| SYS-INT-002 | run-003 · 2026-12-17 15:30 +07:00 | 1e977f7 | Retest | FAIL. 28/33: step 11 (BUG-19), 13 (BUG-21), 21–22 (BUG-18), 23 (BUG-20). Every other check passed, including contract, signing and cancellation; all orders Cancelled | QA | BUG-18 to BUG-21 | [Result](02_integration/SYS-INT-002_order-flow-to-deposit/run-003_2026-12-17/result.md) |
| SYS-E2E-002 | run-001 · 2026-12-17 15:36 +07:00 | 1e977f7 | Initial | PASS. 14/14 with 14 screenshots; request `8c5ea239` ended Delivered. Two Low observations | QA | BUG-22, BUG-23 | [Result](03_e2e/SYS-E2E-002_design-request-journey/run-001_2026-12-17/result.md) |
| ST-SEC-001 | run-001 · 2026-12-18 01:39 +07:00 | 97b68bb | Initial | FAIL. 16/20: step 2 is a defect (BUG-24). Steps 5 and 12 compared buyer names instead of the customer, and step 19 set the browser cookie wrongly: test errors | QA | BUG-24; script corrected | [Result](06_security/ST-SEC-001_two-sales-own-customer-scope/run-001_2026-12-18/result.md) |
| ST-SEC-001 | run-002 · 2026-12-18 01:41 +07:00 | 97b68bb | Retest | FAIL. 18/20: BUG-24 again; step 19 waited for a page state that never comes in development mode, a test error | QA | BUG-24; script corrected | [Result](06_security/ST-SEC-001_two-sales-own-customer-scope/run-002_2026-12-18/result.md) |
| ST-SEC-001 | run-003 · 2026-12-18 01:44 +07:00 | 97b68bb | Retest | FAIL. 21/22: only BUG-24. Every check between the two Sales users passed, in the API and in the browser | QA | BUG-24 | [Result](06_security/ST-SEC-001_two-sales-own-customer-scope/run-003_2026-12-18/result.md) |
| SYS-E2E-001 | run-001 · 2026-12-18 01:47 +07:00 | 97b68bb | Initial | FAIL. Steps 1–10 passed; step 11 stopped because the script expected "AwaitingDeposit" and the page shows "Awaiting deposit", a test error. Both orders Cancelled, the captured deposit refunded | QA | Script corrected | [Result](03_e2e/SYS-E2E-001_cancellation-refund/run-001_2026-12-18/result.md) |
| SYS-E2E-001 | run-002 · 2026-12-18 01:50 +07:00 | 97b68bb | Retest | PASS. 14/14 with 12 screenshots; amounts and notices confirmed by [SQL](03_e2e/SYS-E2E-001_cancellation-refund/run-002_2026-12-18/database-check.json) | QA | — | [Result](03_e2e/SYS-E2E-001_cancellation-refund/run-002_2026-12-18/result.md) |
| SYS-INT-002 | run-004 · 2026-12-18 02:11 +07:00 | d1f27fe + fix branch | Retest | FAIL. 31/33. BUG-18 and BUG-19 verified; steps 13 (BUG-21) and 23 (BUG-20) still fail. All orders Cancelled | QA | BUG-20, BUG-21 | [Result](02_integration/SYS-INT-002_order-flow-to-deposit/run-004_2026-12-18/result.md) |
| SYS-E2E-002 | run-002 · 2026-12-18 02:14 +07:00 | d1f27fe + fix branch | Regression | PASS. 14/14 | QA | — | [Result](03_e2e/SYS-E2E-002_design-request-journey/run-002_2026-12-18/result.md) |
| SYS-E2E-002 | run-003 · 2026-12-18 02:16 +07:00 | d1f27fe + fix branch | Retest | PASS. 15/15, with a direct check of the unsaved-changes warning | QA | BUG-22 verified | [Result](03_e2e/SYS-E2E-002_design-request-journey/run-003_2026-12-18/result.md) |
| SYS-INT-003 | run-001 · 2026-12-18 02:19 +07:00 | d1f27fe + fix branch | Initial | FAIL. 11/12. Step 4 counted the deposit and balance rows below the contract total, a test error. `SO-2026-0091` Completed; S47 revenue and cash +6,530,000 VND | QA | Script corrected | [Result](02_integration/SYS-INT-003_order-to-completed/run-001_2026-12-18/result.md) |
| SYS-INT-003 | run-002 · 2026-12-18 02:22 +07:00 | d1f27fe + fix branch | Retest | PASS. Step 4 only, read-only on the same order, so that no second completed order enters the report. With run-001 every step has passed | QA | — | [Result](02_integration/SYS-INT-003_order-to-completed/run-002_2026-12-18/result.md) |
| ST-SEC-001 | run-004 · 2026-12-18 02:30 +07:00 | 335d9c0 + fix branch | Retest | FAIL. 21/22. BUG-24 verified (step 2). Step 12 expected a case of a lead that never had an owner, an error in the reference query | QA | Query corrected | [Result](06_security/ST-SEC-001_two-sales-own-customer-scope/run-004_2026-12-18/result.md) |
| SYS-INT-002 | run-005 · 2026-12-18 02:32 +07:00 | 335d9c0 + fix branch | Retest | PASS. 33/33, the first full pass; BUG-18 to BUG-21 verified. All orders Cancelled | QA | BUG-20, BUG-21 verified | [Result](02_integration/SYS-INT-002_order-flow-to-deposit/run-005_2026-12-18/result.md) |
| ST-SEC-001 | run-005 · 2026-12-18 02:35 +07:00 | 335d9c0 + fix branch | Retest | PASS. 22/22 | QA | BUG-24 verified | [Result](06_security/ST-SEC-001_two-sales-own-customer-scope/run-005_2026-12-18/result.md) |
| ST-AUT-001 | run-004 · 2026-12-18 10:24 +07:00 | b68bc51 | Regression | PASS. All commands exit 0. Final regression C3-13 | QA | — | [Result](01_automated/ST-AUT-001_staff-typecheck-build/run-004_2026-12-18/result.md) |
| ST-AUT-002 | run-004 · 2026-12-18 10:24 +07:00 | b68bc51 | Regression | PASS. Exit 0. 21 tests, 21 pass, 0 fail. Final regression C3-13 | QA | — | [Result](01_automated/ST-AUT-002_product-administration-and-design-rules/run-004_2026-12-18/result.md) |
| ST-AUT-003 | run-004 · 2026-12-18 10:24 +07:00 | b68bc51 | Regression | PASS. Exit 0. 15 tests, 15 pass, 0 fail. Final regression C3-13 | QA | — | [Result](01_automated/ST-AUT-003_sales-pipeline-and-design-workspace/run-004_2026-12-18/result.md) |
| ST-AUT-004 | run-004 · 2026-12-18 10:24 +07:00 | b68bc51 | Regression | PASS. Exit 0. 9 tests, 9 pass, 0 fail. Final regression C3-13 | QA | — | [Result](01_automated/ST-AUT-004_staff-orders-and-contract-documents/run-004_2026-12-18/result.md) |
| ST-AUT-005 | run-004 · 2026-12-18 10:24 +07:00 | b68bc51 | Regression | PASS. Exit 0. 19 tests, 19 pass, 0 fail. Final regression C3-13 | QA | — | [Result](01_automated/ST-AUT-005_production-planning/run-004_2026-12-18/result.md) |
| ST-AUT-006 | run-004 · 2026-12-18 10:24 +07:00 | b68bc51 | Regression | PASS. Exit 0. 105 tests, 105 pass, 0 fail. Final regression C3-13 | QA | — | [Result](01_automated/ST-AUT-006_analytics-reports-exports-and-ai-explanation/run-004_2026-12-18/result.md) |
| ST-AUT-007 | run-004 · 2026-12-18 10:24 +07:00 | b68bc51 | Regression | PASS. Exit 0. 18 tests, 18 pass, 0 fail. Final regression C3-13 | QA | — | [Result](01_automated/ST-AUT-007_staff-accounts-profile-and-menu/run-004_2026-12-18/result.md) |
| ST-AUT-008 | run-004 · 2026-12-18 10:24 +07:00 | b68bc51 | Regression | PASS. Exit 0. 6 tests, 6 pass, 0 fail. Final regression C3-13 | QA | — | [Result](01_automated/ST-AUT-008_system-operations/run-004_2026-12-18/result.md) |
| ST-AUT-009 | run-003 · 2026-12-18 10:24 +07:00 | b68bc51 | Regression | PASS. Exit 0. 2 tests, 2 pass, 0 fail. Final regression C3-13 | QA | — | [Result](01_automated/ST-AUT-009_customer-crm-profile-totals/run-003_2026-12-18/result.md) |
| ST-INT-001 | run-003 · 2026-12-18 10:26 +07:00 | b68bc51 | Regression | PASS. 8/8. Final regression C3-13 | QA | — | [Result](02_integration/ST-INT-001_s47-overview-totals/run-003_2026-12-18/result.md) |
| ST-INT-002 | run-005 · 2026-12-18 10:26 +07:00 | b68bc51 | Regression | PASS. 12/12. Final regression C3-13 | QA | — | [Result](02_integration/ST-INT-002_sales-pipeline-data-scope/run-005_2026-12-18/result.md) |
| ST-INT-003 | run-004 · 2026-12-18 10:26 +07:00 | b68bc51 | Regression | PASS. 11/11. Final regression C3-13 | QA | — | [Result](02_integration/ST-INT-003_pipeline-stage-gates/run-004_2026-12-18/result.md) |
| ST-INT-004 | run-003 · 2026-12-18 10:27 +07:00 | b68bc51 | Regression | PASS. 10/10. Final regression C3-13 | QA | — | [Result](02_integration/ST-INT-004_staff-order-scope/run-003_2026-12-18/result.md) |
| ST-SEC-001 | run-006 · 2026-12-18 10:27 +07:00 | b68bc51 | Regression | PASS. 22/22. Final regression C3-13 | QA | — | [Result](06_security/ST-SEC-001_two-sales-own-customer-scope/run-006_2026-12-18/result.md) |
| SYS-AUT-001 | run-005 · 2026-12-18 10:24 +07:00 | b68bc51 | Regression | PASS. Exit 0. 457 tests, 457 pass, 0 fail. Final regression C3-13 | QA | — | [Result](01_automated/SYS-AUT-001_repository-test-suite/run-005_2026-12-18/result.md) |
| SYS-AUT-002 | run-004 · 2026-12-18 10:24 +07:00 | b68bc51 | Regression | PASS. Exit 0. 60 tests, 60 pass, 0 fail. Final regression C3-13 | QA | — | [Result](01_automated/SYS-AUT-002_identity-sessions-verification-and-notifications/run-004_2026-12-18/result.md) |
| SYS-AUT-003 | run-004 · 2026-12-18 10:24 +07:00 | b68bc51 | Regression | PASS. Exit 0. 2 tests, 2 pass, 0 fail. Final regression C3-13 | QA | — | [Result](01_automated/SYS-AUT-003_app-shells-and-route-isolation/run-004_2026-12-18/result.md) |
| SYS-AUT-004 | run-004 · 2026-12-18 10:24 +07:00 | b68bc51 | Regression | PASS. Exit 0. 16 tests, 16 pass, 0 fail. Final regression C3-13 | QA | — | [Result](01_automated/SYS-AUT-004_design-requests-assessment-and-committed-due/run-004_2026-12-18/result.md) |
| SYS-AUT-005 | run-004 · 2026-12-18 10:24 +07:00 | b68bc51 | Regression | PASS. Exit 0. 18 tests, 18 pass, 0 fail. Final regression C3-13 | QA | — | [Result](01_automated/SYS-AUT-005_order-contract-and-payment-domain-rules/run-004_2026-12-18/result.md) |
| SYS-E2E-001 | run-003 · 2026-12-18 10:33 +07:00 | b68bc51 | Regression | PASS. 14/14. Final regression C3-13 | QA | — | [Result](03_e2e/SYS-E2E-001_cancellation-refund/run-003_2026-12-18/result.md) |
| SYS-E2E-002 | run-004 · 2026-12-18 10:36 +07:00 | b68bc51 | Regression | PASS. 15/15. Final regression C3-13 | QA | — | [Result](03_e2e/SYS-E2E-002_design-request-journey/run-004_2026-12-18/result.md) |
| SYS-INT-001 | run-004 · 2026-12-18 10:26 +07:00 | b68bc51 | Regression | PASS. 15/15. Final regression C3-13 | QA | — | [Result](02_integration/SYS-INT-001_design-request-lifecycle/run-004_2026-12-18/result.md) |
| SYS-INT-002 | run-006 · 2026-12-18 10:29 +07:00 | b68bc51 | Regression | PASS. 33/33. Final regression C3-13 | QA | — | [Result](02_integration/SYS-INT-002_order-flow-to-deposit/run-006_2026-12-18/result.md) |
| SYS-INT-003 | run-003 · 2026-12-18 10:31 +07:00 | b68bc51 | Regression | PASS. 12/12. Final regression C3-13 | QA | — | [Result](02_integration/SYS-INT-003_order-to-completed/run-003_2026-12-18/result.md) |
| ST-UI-006 | run-001 · 2026-12-21 02:20 +07:00 | 8e1c2d7 | Initial | PASS. No scanner finding, no sideways scroll, visible focus, empty submits stopped at the field | QA | — | [Result](05_ui_accessibility/ST-UI-006_staff-sign-in-pages/run-001_2026-12-21/result.md) |
| ST-UI-002 | run-001 · 2026-12-21 02:22 +07:00 | 8e1c2d7 | Initial | Not counted: test fixture error (case opened by consultation id) | QA | — | [Result](05_ui_accessibility/ST-UI-002_pipeline-and-design-workspace/run-001_2026-12-21/result.md) |
| ST-UI-003 | run-001 · 2026-12-21 02:25 +07:00 | 8e1c2d7 | Initial | FAIL. Pages and keyboard reach pass; contract tables scroll the page at 360 px, contrast, weak focus on payment filter and template preview | QA | BUG-34, BUG-35, BUG-37 | [Result](05_ui_accessibility/ST-UI-003_orders-contracts-payments/run-001_2026-12-21/result.md) |
| ST-UI-002 | run-002 · 2026-12-21 02:45 +07:00 | 8e1c2d7 | Retest (fixture corrected) | FAIL. Case pages, keyboard reach and the Reassign dialog pass; contrast, table view scrolls the page at 360 px, Sales board not keyboard-scrollable | QA | BUG-34, BUG-35, BUG-36 | [Result](05_ui_accessibility/ST-UI-002_pipeline-and-design-workspace/run-002_2026-12-21/result.md) |
| ST-UI-004 | run-001 · 2026-12-21 03:10 +07:00 | 8e1c2d7 | Initial | FAIL. Pages, keyboard reach, planning and S47 chart tables pass; product list wider than the page at 1440 px, editor side panel not keyboard-scrollable, contrast and faint list focus | QA | BUG-34, BUG-35, BUG-37, BUG-38 | [Result](05_ui_accessibility/ST-UI-004_products-planning-analytics/run-001_2026-12-21/result.md) |
| ST-REL-001 | run-001 · 2026-12-21 04:25 +07:00 | 8e1c2d7 | Initial | FAIL on the message. Save refused with 401, lead unchanged, sign-in with return path; no reason shown. Order part not run (no actionable order) | QA | BUG-40 | [Result](08_reliability/ST-REL-001_staff-session-ends-during-an-action/run-001_2026-12-21/result.md) |
| ST-REL-002 | run-001 · 2026-12-21 06:30 +07:00 | 8e1c2d7 | Initial | PASS. Unsaved input kept through 500s and a cut connection; refresh resumes; a colleague's change gives 409 VERSION_CONFLICT, no overwrite; lead restored | QA | — | [Result](08_reliability/ST-REL-002_pipeline-refresh-failures-and-conflict/run-001_2026-12-21/result.md) |
| SYS-REL-001 | run-001 · 2026-12-21 07:00 +07:00 | 8e1c2d7 | Initial | PASS. All AI entry points give safe 503 messages (assistant, chat panel, background removal, try-on, S47 explanation); catalogue, order form, quote and S47 report keep working | QA | — | [Result](08_reliability/SYS-REL-001_ai-services-unreachable/run-001_2026-12-21/result.md) |
| ST-MON-001 | run-001 · 2026-12-21 09:57 +07:00 | 8e1c2d7f + monitoring change | Initial | PASS. Both alerts fired and cleared; 5xx 109/109/109 in log, metrics and k6 | Thanh | — | [Result](10_monitoring/ST-MON-001_database-outage/run-001_2026-12-21/result.md) |
| ST-MON-001 | run-002 · 2026-12-21 10:30 +07:00 | f74f522b | Regression | PASS. Both alerts fired and cleared; 5xx 94/94/94 in log, metrics and k6 | Thanh | — | [Result](10_monitoring/ST-MON-001_database-outage/run-002_2026-12-21/result.md) |
| ST-MON-002 | run-001 · 2026-12-21 10:00 +07:00 | 8e1c2d7f + monitoring change | Initial | FAIL, fixture error: the CPU limit was too weak to slow Staff | Thanh | Scenario changed to table locks | [Result](10_monitoring/ST-MON-002_slow-answers/run-001_2026-12-21/result.md) |
| ST-MON-002 | run-002 · 2026-12-21 10:04 +07:00 | 8e1c2d7f + monitoring change | Retest | PASS. Alert fired and cleared, no 5xx | Thanh | — | [Result](10_monitoring/ST-MON-002_slow-answers/run-002_2026-12-21/result.md) |
| ST-MON-002 | run-003 · 2026-12-21 10:32 +07:00 | f74f522b | Regression | PASS. Alert fired and cleared, no 5xx | Thanh | — | [Result](10_monitoring/ST-MON-002_slow-answers/run-003_2026-12-21/result.md) |
| SYS-MON-001 | run-001 · 2026-12-21 10:03 +07:00 | 8e1c2d7f + monitoring change | Initial | PASS, with an observation on raw Next.js error lines | Thanh | — | [Result](10_monitoring/SYS-MON-001_log-correlation/run-001_2026-12-21/result.md) |
| SYS-MON-001 | run-002 · 2026-12-21 10:30 +07:00 | f74f522b | Regression | PASS. Same ID in header, body and log; the observation on raw Next.js error lines still applies | Thanh | — | [Result](10_monitoring/SYS-MON-001_log-correlation/run-002_2026-12-21/result.md) |
| SYS-MON-002 | run-001 · 2026-12-21 09:59 +07:00 | 8e1c2d7f + monitoring change | Initial | PASS. Fired after about 31 s for Storefront only; 55 samples before and after the restart | Thanh | — | [Result](10_monitoring/SYS-MON-002_stopped-app-and-stored-metrics/run-001_2026-12-21/result.md) |
| SYS-MON-002 | run-002 · 2026-12-21 10:33 +07:00 | f74f522b | Regression | PASS. Fired after about 24 s for Storefront only; stored samples unchanged by the restart | Thanh | — | [Result](10_monitoring/SYS-MON-002_stopped-app-and-stored-metrics/run-002_2026-12-21/result.md) |
| ST-UI-001 | run-001 · 2026-12-21 11:01 +07:00 | 67656555 (hosted) | Initial | PASS 5/5 | Thanh | — | [Result](05_ui_accessibility/ST-UI-001_sign-in-screens-hosted/run-001_2026-12-21/result.md) |
| ST-SEC-002 | run-001 · 2026-12-21 11:12 +07:00 | 67656555 (hosted) | Initial | PASS 21/21 | Thanh | — | [Result](06_security/ST-SEC-002_signed-out-access-hosted/run-001_2026-12-21/result.md) |
| ST-PERF-001 | run-001 · 2026-12-21 11:15 +07:00 | 67656555 (hosted) | Initial | PASS 3/3. Median answers 128–142 ms | Thanh | — | [Result](07_performance/latency/ST-PERF-001_staff-hosted-latency/run-001_2026-12-21/result.md) |
| ST-E2E-001 | run-001 · 2026-12-21 11:18 +07:00 | 67656555 (hosted) | Initial | FAIL 4/7, script error: Sales screens opened for a Sales Admin. It also showed a wrong 503 message | Thanh | Proposed defect, Low, see the result | [Result](03_e2e/ST-E2E-001_sales-admin-screens-hosted/run-001_2026-12-21/result.md) |
| SYS-MON-003 | run-001 · 2026-12-21 11:25 +07:00 | 67656555 (hosted) | Initial | PASS. 24 rounds without a failure on both sites; the rehearsal alert fired after 53 s and cleared | Thanh | — | [Result](10_monitoring/SYS-MON-003_hosted-sites/run-001_2026-12-21/result.md) |
| SYS-MON-004 | run-001 · 2026-12-21 12:27 +07:00 | 67656555 (hosted) | Initial | FAIL. One 503 from the AI chat, one from Staff contracts, and a database warning logged as an error on both sites. Memory at most 254 MB of 2 GB | Thanh | Warning and contracts 503 fixed on `dev`, AI chat failures now logged; retest after the next release | [Result](10_monitoring/SYS-MON-004_vercel-logs-cpu-memory/run-001_2026-12-21/result.md) |
| SYS-MON-004 | run-002 · 2026-12-21 14:01 +07:00 | 5b1b6053 (hosted) | Retest | BLOCKED. The database warning is gone on both sites; request logs not exported and the Sales view not opened. A second refused screen was found | Thanh | Cancellation view fixed on `dev-thanh-release-retest`, proposed defect, Low | [Result](10_monitoring/SYS-MON-004_vercel-logs-cpu-memory/run-002_2026-12-21/result.md) |
| SYS-MON-004 | run-003 · 2026-12-21 14:56 +07:00 | 5b1b6053 (hosted) | Retest | FAIL. The contracts fix works; the AI chat answers 503 because Production calls the old workflow v1 | Thanh | Proposed defect, High. Fix known: point `MFG04_AI_URL` to v2 and redeploy; waiting for the owner | [Result](10_monitoring/SYS-MON-004_vercel-logs-cpu-memory/run-003_2026-12-21/result.md) |
| SYS-MON-004 | run-004 · 2026-12-22 12:29 +07:00 | Production `main`, SHA unconfirmed | Retest | FAIL. Storefront segmentation 503 (1/188 overall). Staff 0/257 5xx. Chat, contracts refusal and customer cancellation UI passed. Runtime severity unavailable | Thanh | [BUG-49](../storefront/bug_report.md#bug-49) · Staff fixes #161 and #164 | [Result](10_monitoring/SYS-MON-004_vercel-logs-cpu-memory/run-004_2026-12-22/result.md) |
| ST-UAT-001 | run-001 · 2026-12-22 15:46 +07:00 | Production, SHA unconfirmed | Initial | PASS. Guest redirected before protected content | Codex | — | [Result](04_uat/ST-UAT-001_staff-orders-login/run-001_2026-12-22/result.md) |
| ST-UAT-002 | run-001 · 2026-12-22 15:48 +07:00 | Production, SHA unconfirmed | Initial | PASS. Sales List, product lookup and read-only contract controls | Codex | — | [Result](04_uat/ST-UAT-002_sales/run-001_2026-12-22/result.md) |
| ST-UAT-003 | run-001 · 2026-12-22 15:48 +07:00 | Production, SHA unconfirmed | Initial | PASS. Admin List, catalog controls, contracts, payments and analytics | Codex | — | [Result](04_uat/ST-UAT-003_sales-admin/run-001_2026-12-22/result.md) |
| ST-UAT-004 | run-001 · 2026-12-22 15:49 +07:00 | Production, SHA unconfirmed | Initial | PASS. Directory, role filter, invitation form, customers and logs | Codex | — | [Result](04_uat/ST-UAT-004_system-admin/run-001_2026-12-22/result.md) |
| ST-UAT-005 | run-001 · 2026-12-22 15:50 +07:00 | Production, SHA unconfirmed | Initial | FAIL. Quotation showed an empty history on 503 in both roles | Codex | [BUG-50](bug_report.md#bug-50) | [Result](04_uat/ST-UAT-005_quote-history/run-001_2026-12-22/result.md) |
| ST-UAT-005 | run-002 · 2026-12-22 16:04 +07:00 | Production SHA unconfirmed, local UI based on 5c1a8a66 | Retest | PASS. Hosted history 200 for both roles, 0 and 210 versions. Local 503, retry and populated results passed. UI deployment pending | Thanh / Codex | [BUG-50](bug_report.md#bug-50) | [Result](04_uat/ST-UAT-005_quote-history/run-002_2026-12-22/result.md) |
| ST-E2E-003 | run-001 · 2026-12-22 16:58 +07:00 | e325b44d | Initial | FAIL. Contract failure handling, navigation, catalog and layout | Thanh / Codex | BUG-51–55 | [Result](03_e2e/ST-E2E-003_local-staff-regression/run-001_2026-12-22/result.md) |
| ST-E2E-003 | run-002 · 2026-12-22 17:12 +07:00 | 493814dc | Regression | PASS. 6 browser cases and 26 screen checks at two sizes | Thanh / Codex | BUG-34–38, BUG-40, BUG-50–55 | [Result](03_e2e/ST-E2E-003_local-staff-regression/run-002_2026-12-22/result.md) |
| ST-E2E-003 | run-003 · 2026-12-22 17:44 +07:00 | 1ae5be3d | Regression | PASS. 6 Edge cases and 14 local captures for the release candidate | Thanh / Codex | BUG-34–38, BUG-40, BUG-50–55 | [Result](03_e2e/ST-E2E-003_local-staff-regression/run-003_2026-12-22/result.md) |
| ST-E2E-004 | run-001 · 2026-12-22 18:00 +07:00 | 91f94c12 | Regression | PASS. Production walkthrough and 15 reviewed screenshots. Independent verification pending | Thanh / Codex | BUG-34–38, BUG-40, BUG-50–55 | [Result](03_e2e/ST-E2E-004_production-release/run-001_2026-12-22/result.md) |
| ST-E2E-004 | run-002 · 2026-12-22 18:10 +07:00 | 91f94c12 | Regression | PASS. Additional developer checks for six issues and review of six previous results | Codex for Thanh | BUG-34–38, BUG-40, BUG-50–55 | [Self-verification](03_e2e/ST-E2E-004_production-release/run-002_2026-12-22/result.md) |
| ST-UAT-005 | run-003 · 2026-12-22 17:58 +07:00 | 91f94c12 | Retest | PASS. Production empty and populated histories, simulated 503 and real retry | Thanh / Codex | [BUG-50](bug_report.md#bug-50) | [Result](04_uat/ST-UAT-005_quote-history/run-003_2026-12-22/result.md) |
| SYS-AUT-002 | run-005 · 2026-12-22 19:17 +07:00 | 65f1fe0e | Regression | PASS. 63/63 tests across 9 files. | Thanh / Codex | — | [Result](01_automated/SYS-AUT-002_identity-sessions-verification-and-notifications/run-005_2026-12-22/result.md) |
| SYS-AUT-003 | run-005 · 2026-12-22 19:17 +07:00 | 65f1fe0e | Regression | PASS. 6/6 tests across 3 files. | Thanh / Codex | — | [Result](01_automated/SYS-AUT-003_app-shells-and-route-isolation/run-005_2026-12-22/result.md) |
| SYS-AUT-004 | run-005 · 2026-12-22 19:17 +07:00 | 65f1fe0e | Regression | PASS. 16/16 tests across 2 files. | Thanh / Codex | — | [Result](01_automated/SYS-AUT-004_design-requests-assessment-and-committed-due/run-005_2026-12-22/result.md) |
| SYS-AUT-005 | run-005 · 2026-12-22 19:17 +07:00 | 65f1fe0e | Regression | PASS. 29/29 tests across 8 files. | Thanh / Codex | — | [Result](01_automated/SYS-AUT-005_order-contract-and-payment-domain-rules/run-005_2026-12-22/result.md) |
| ST-AUT-002 | run-005 · 2026-12-22 19:17 +07:00 | 65f1fe0e | Regression | PASS. 30/30 tests across 6 files. | Thanh / Codex | — | [Result](01_automated/ST-AUT-002_product-administration-and-design-rules/run-005_2026-12-22/result.md) |
| ST-AUT-003 | run-005 · 2026-12-22 19:17 +07:00 | 65f1fe0e | Regression | PASS. 20/20 tests across 2 files. | Thanh / Codex | — | [Result](01_automated/ST-AUT-003_sales-pipeline-and-design-workspace/run-005_2026-12-22/result.md) |
| ST-AUT-004 | run-005 · 2026-12-22 19:17 +07:00 | 65f1fe0e | Regression | PASS. 14/14 tests across 2 files. | Thanh / Codex | — | [Result](01_automated/ST-AUT-004_staff-orders-and-contract-documents/run-005_2026-12-22/result.md) |
| ST-AUT-005 | run-005 · 2026-12-22 19:17 +07:00 | 65f1fe0e | Regression | PASS. 26/26 tests across 2 files. | Thanh / Codex | — | [Result](01_automated/ST-AUT-005_production-planning/run-005_2026-12-22/result.md) |
| ST-AUT-006 | run-005 · 2026-12-22 19:17 +07:00 | 65f1fe0e | Regression | PASS. 120/120 tests across 20 files. | Thanh / Codex | — | [Result](01_automated/ST-AUT-006_analytics-reports-exports-and-ai-explanation/run-005_2026-12-22/result.md) |
| ST-AUT-007 | run-005 · 2026-12-22 19:17 +07:00 | 65f1fe0e | Regression | PASS. 18/18 tests across 3 files. | Thanh / Codex | — | [Result](01_automated/ST-AUT-007_staff-accounts-profile-and-menu/run-005_2026-12-22/result.md) |
| ST-AUT-008 | run-005 · 2026-12-22 19:17 +07:00 | 65f1fe0e | Regression | PASS. 6/6 tests across 1 files. | Thanh / Codex | — | [Result](01_automated/ST-AUT-008_system-operations/run-005_2026-12-22/result.md) |
| ST-AUT-009 | run-004 · 2026-12-22 19:17 +07:00 | 65f1fe0e | Regression | PASS. 2/2 tests across 1 files. | Thanh / Codex | — | [Result](01_automated/ST-AUT-009_customer-crm-profile-totals/run-004_2026-12-22/result.md) |
| ST-AUT-001 | run-005 · 2026-12-22 19:13 +07:00 | 65f1fe0e | Regression | PASS. Staff build 53/53 and typecheck succeeded. The product image tracing warning remains. | Thanh / Codex | — | [Result](01_automated/ST-AUT-001_staff-typecheck-build/run-005_2026-12-22/result.md) |
| SYS-AUT-001 | run-006 · 2026-12-22 19:17 +07:00 | 65f1fe0e | Regression | PASS. 554/554 passed, 0 skipped or failed. | Thanh / Codex | — | [Result](01_automated/SYS-AUT-001_repository-test-suite/run-006_2026-12-22/result.md) |
| ST-E2E-002 | run-001 · 2026-12-22 19:15 +07:00 | 91f94c12 | Initial | PASS. 6/6 Sales screens in Production, automated demo login. | Thanh / Codex | — | [Result](03_e2e/ST-E2E-002_sales-screens-hosted/run-001_2026-12-22/result.md) |
| ST-E2E-001 | run-002 · 2026-12-22 19:15 +07:00 | 91f94c12 | Retest | PASS. 12/12 Sales Admin screens in Production, automated demo login. | Thanh / Codex | — | [Result](03_e2e/ST-E2E-001_sales-admin-screens-hosted/run-002_2026-12-22/result.md) |
| ST-UI-002 | run-003 · 2026-12-22 19:07 +07:00 | cb1185bc | Regression | FAIL. Additional keyboard or contrast findings. BUG-56–59. | Thanh / Codex | BUG-56–59 | [Result](05_ui_accessibility/ST-UI-002_pipeline-and-design-workspace/run-003_2026-12-22/result.md) |
| ST-UI-002 | run-004 · 2026-12-22 19:30 +07:00 | 65f1fe0e | Retest | PASS. 16/16 viewport checks, developer scope only. BUG-56–59 | Thanh / Codex | BUG-56–59 | [Result](05_ui_accessibility/ST-UI-002_pipeline-and-design-workspace/run-004_2026-12-22/result.md) |
| ST-UI-003 | run-002 · 2026-12-22 19:07 +07:00 | cb1185bc | Regression | FAIL. Additional keyboard or contrast findings. BUG-56–58. | Thanh / Codex | BUG-56–58 | [Result](05_ui_accessibility/ST-UI-003_orders-contracts-payments/run-002_2026-12-22/result.md) |
| ST-UI-003 | run-003 · 2026-12-22 19:30 +07:00 | 65f1fe0e | Retest | PASS. 18/18 viewport checks, developer scope only. BUG-56–58 | Thanh / Codex | BUG-56–58 | [Result](05_ui_accessibility/ST-UI-003_orders-contracts-payments/run-003_2026-12-22/result.md) |
| ST-UI-004 | run-002 · 2026-12-22 19:07 +07:00 | cb1185bc | Regression | FAIL. Additional keyboard or contrast findings. BUG-56–57. | Thanh / Codex | BUG-56–57 | [Result](05_ui_accessibility/ST-UI-004_products-planning-analytics/run-002_2026-12-22/result.md) |
| ST-UI-004 | run-003 · 2026-12-22 19:30 +07:00 | 65f1fe0e | Retest | PASS. 18/18 viewport checks, developer scope only. BUG-56–57 | Thanh / Codex | BUG-56–57 | [Result](05_ui_accessibility/ST-UI-004_products-planning-analytics/run-003_2026-12-22/result.md) |
| ST-REL-001 | run-002 · 2026-12-22 19:16 +07:00 | cb1185bc + interim UI fixes | Regression | FAIL. Order action lacked the expired-session warning. BUG-60. | Thanh / Codex | BUG-60 | [Result](08_reliability/ST-REL-001_staff-session-ends-during-an-action/run-002_2026-12-22/result.md) |
| ST-REL-001 | run-003 · 2026-12-22 19:18 +07:00 | 65f1fe0e | Retest | PASS. Lead and order warnings and return paths passed with intercepted saves. BUG-40 and BUG-60. | Thanh / Codex | BUG-60 | [Result](08_reliability/ST-REL-001_staff-session-ends-during-an-action/run-003_2026-12-22/result.md) |
| ST-E2E-003 | run-004 · 2026-12-22 19:17 +07:00 | 65f1fe0e | Regression | PASS. Seven Staff browser checks and 554 Node tests passed. | Thanh / Codex | — | [Result](03_e2e/ST-E2E-003_local-staff-regression/run-004_2026-12-22/result.md) |
| ST-E2E-004 | run-003 · 2026-12-22 19:16 (offset unspecified) | 91f94c12 | Independent retest | PASS on 12/12 submitted defect checks. Seven Verified, five partial against original failures. | N.A. / Claude Code | BUG-34–38, BUG-40, BUG-50–55 | [Independent retest](03_e2e/ST-E2E-004_production-release/run-003_2026-12-22/result.md) |
| ST-E2E-004 | run-004 · 2026-12-22 19:53–20:13 +07:00 (approx.) | 91f94c12 | Independent retest | PASS 5/5 supplemental items. All 12 original issues Verified across runs 003 and 004. | N.A. / Claude Code | BUG-35–38, BUG-40 · a61d533c | [Supplement](03_e2e/ST-E2E-004_production-release/run-004_2026-12-22/result.md) |
| SYS-MON-003 | run-002 · 2026-12-22 21:16 +07:00 | Production, SHA unconfirmed | Regression | PASS. 120/120 checks in 30 rounds. Only the rehearsal triggered HostedDown. The alert cleared on recovery. | Thanh / Codex | — | [Result](10_monitoring/SYS-MON-003_hosted-sites/run-002_2026-12-22/result.md) |
| SYS-MON-004 | run-005 · 2026-12-22 21:41 +07:00 | 91f94c12 (Production) | Retest | PASS. No 5xx in 305 requests or runtime errors during the retest. Peaks 237/231 MB of 2,048 MB. Segmentation and all 20 Staff product image reads returned 200. | Thanh / Codex | [BUG-49](../storefront/bug_report.md#bug-49) | [Result](10_monitoring/SYS-MON-004_vercel-logs-cpu-memory/run-005_2026-12-22/result.md) |
| ST-E2E-003 | run-005 · 2026-12-22 21:04–21:21 +07:00 | 4a17a2ec | Independent retest | PASS 7/7 on localhost. Sales desktop history fit without scrolling. Order 401 simulated. | N.A. / Claude Code | BUG-56–60, BUG-37 and BUG-40 follow-ups | [Result](03_e2e/ST-E2E-003_local-staff-regression/run-005_2026-12-22/result.md) |
| ST-AUT-001 | run-006 · 2026-12-22 22:18 +07:00 | c29e8ba1 | Regression | PASS. Staff 53/53 static pages, with the known product image tracing warning. | Thanh / Codex | — | [Result](01_automated/ST-AUT-001_staff-typecheck-build/run-006_2026-12-22/result.md) |
| SYS-AUT-001 | run-007 · 2026-12-22 22:21 +07:00 | c29e8ba1 | Regression | PASS. 562/562 tests passed after both builds. Mapping valid for 98 files in 17 cases. | Thanh / Codex | — | [Result](01_automated/SYS-AUT-001_repository-test-suite/run-007_2026-12-22/result.md) |
| ST-UAT-001 | run-002 · 2026-12-22 22:27 +07:00 | c29e8ba1 | Regression | PASS. Sign-in and recovery worked. Orders and reload stayed signed out. | Thanh / Codex | — | [Result](04_uat/ST-UAT-001_staff-orders-login/run-002_2026-12-22/result.md) |
| ST-UAT-002 | run-002 · 2026-12-22 22:22–22:35 +07:00 | c29e8ba1 | Regression | PASS. Sales workspace, role-specific tasks and sign-out. | Thanh / Codex | — | [Result](04_uat/ST-UAT-002_sales/run-002_2026-12-22/result.md) |
| ST-UAT-003 | run-002 · 2026-12-22 22:22–22:35 +07:00 | c29e8ba1 | Regression | PASS. Sales Admin workspace, role-specific tasks and sign-out. | Thanh / Codex | — | [Result](04_uat/ST-UAT-003_sales-admin/run-002_2026-12-22/result.md) |
| ST-UAT-004 | run-002 · 2026-12-22 22:32 +07:00 | c29e8ba1 | Regression | PASS. System Admin workspace, role-specific tasks and sign-out. | Thanh / Codex | — | [Result](04_uat/ST-UAT-004_system-admin/run-002_2026-12-22/result.md) |
| ST-UAT-005 | run-004 · 2026-12-22 22:33–22:34 +07:00 | c29e8ba1 | Regression | PASS. Both roles distinguished the simulated 503 from a real empty or populated response on Retry. | Thanh / Codex | BUG-50 | [Result](04_uat/ST-UAT-005_quote-history/run-004_2026-12-22/result.md) |
| ST-UI-007 | run-001 · 2026-12-22 22:33–22:35 +07:00 | c29e8ba1 | Initial | FAIL. 20/22 viewport checks clear. S54 design request target fails at both widths. | Thanh / Codex | BUG-72 | [Result](05_ui_accessibility/ST-UI-007_staff-new-screens/run-001_2026-12-22/result.md) |
| ST-INT-006 | run-001 · 2026-12-22 22:28–22:34 +07:00 | c29e8ba1 | Initial | PASS. All four payment totals matched. Assignment history and status filters checked. | Thanh / Codex | — | [Result](02_integration/ST-INT-006_customer-totals/run-001_2026-12-22/result.md) |
| ST-SEC-003 | run-001 · 2026-12-22 22:32–22:35 +07:00 | c29e8ba1 | Initial | BLOCKED. Staff read subset matched. Closed account fixture absent and full action matrix pending. | Thanh / Codex | — | [Result](06_security/ST-SEC-003_staff-role-matrix/run-001_2026-12-22/result.md) |
| ST-UI-007 | run-002 · 2026-12-22 22:42–22:45 +07:00 | 4f210f54 | Regression | PASS. 22/22 checks plus the eighth design target and 36 expanded buttons at both widths. | Thanh / Codex | BUG-72 | [Result](05_ui_accessibility/ST-UI-007_staff-new-screens/run-002_2026-12-22/result.md) |
| ST-AUT-001 | run-007 · 2026-12-22 23:15–23:17 +07:00 | 9bbd7c8c | Regression | PASS. Staff 54/54 static pages. Workspace typecheck and build exited 0. | Thanh / Codex | — | [Result](01_automated/ST-AUT-001_staff-typecheck-build/run-007_2026-12-22/result.md) |
| SYS-AUT-001 | run-008 · 2026-12-22 23:17–23:19 +07:00 | 9bbd7c8c | Regression | PASS. 581/581 tests passed after both builds. All 103 files mapped once to 17 groups. | Thanh / Codex | — | [Result](01_automated/SYS-AUT-001_repository-test-suite/run-008_2026-12-22/result.md) |
| SYS-AUT-002 | run-006 · 2026-12-22 23:18–23:19 +07:00 | 9bbd7c8c | Regression | PASS. 64/64 passed in 9 mapped file(s). | Thanh / Codex | — | [Result](01_automated/SYS-AUT-002_identity-sessions-verification-and-notifications/run-006_2026-12-22/result.md) |
| SYS-AUT-003 | run-006 · 2026-12-22 23:18–23:19 +07:00 | 9bbd7c8c | Regression | PASS. 6/6 passed in 3 mapped file(s). | Thanh / Codex | — | [Result](01_automated/SYS-AUT-003_app-shells-and-route-isolation/run-006_2026-12-22/result.md) |
| SYS-AUT-004 | run-006 · 2026-12-22 23:18–23:19 +07:00 | 9bbd7c8c | Regression | PASS. 19/19 passed in 3 mapped file(s). | Thanh / Codex | — | [Result](01_automated/SYS-AUT-004_design-requests-assessment-and-committed-due/run-006_2026-12-22/result.md) |
| SYS-AUT-005 | run-006 · 2026-12-22 23:18–23:19 +07:00 | 9bbd7c8c | Regression | PASS. 37/37 passed in 10 mapped file(s). | Thanh / Codex | — | [Result](01_automated/SYS-AUT-005_order-contract-and-payment-domain-rules/run-006_2026-12-22/result.md) |
| ST-AUT-002 | run-006 · 2026-12-22 23:18–23:19 +07:00 | 9bbd7c8c | Regression | PASS. 33/33 passed in 6 mapped file(s). | Thanh / Codex | — | [Result](01_automated/ST-AUT-002_product-administration-and-design-rules/run-006_2026-12-22/result.md) |
| ST-AUT-003 | run-006 · 2026-12-22 23:18–23:19 +07:00 | 9bbd7c8c | Regression | PASS. 20/20 passed in 2 mapped file(s). | Thanh / Codex | — | [Result](01_automated/ST-AUT-003_sales-pipeline-and-design-workspace/run-006_2026-12-22/result.md) |
| ST-AUT-004 | run-006 · 2026-12-22 23:18–23:19 +07:00 | 9bbd7c8c | Regression | PASS. 17/17 passed in 3 mapped file(s). | Thanh / Codex | — | [Result](01_automated/ST-AUT-004_staff-orders-and-contract-documents/run-006_2026-12-22/result.md) |
| ST-AUT-005 | run-006 · 2026-12-22 23:18–23:19 +07:00 | 9bbd7c8c | Regression | PASS. 30/30 passed in 3 mapped file(s). | Thanh / Codex | — | [Result](01_automated/ST-AUT-005_production-planning/run-006_2026-12-22/result.md) |
| ST-AUT-006 | run-006 · 2026-12-22 23:18–23:19 +07:00 | 9bbd7c8c | Regression | PASS. 120/120 passed in 20 mapped file(s). | Thanh / Codex | — | [Result](01_automated/ST-AUT-006_analytics-reports-exports-and-ai-explanation/run-006_2026-12-22/result.md) |
| ST-AUT-007 | run-006 · 2026-12-22 23:18–23:19 +07:00 | 9bbd7c8c | Regression | PASS. 21/21 passed in 4 mapped file(s). | Thanh / Codex | — | [Result](01_automated/ST-AUT-007_staff-accounts-profile-and-menu/run-006_2026-12-22/result.md) |
| ST-AUT-008 | run-006 · 2026-12-22 23:18–23:19 +07:00 | 9bbd7c8c | Regression | PASS. 6/6 passed in 1 mapped file(s). | Thanh / Codex | — | [Result](01_automated/ST-AUT-008_system-operations/run-006_2026-12-22/result.md) |
| ST-AUT-009 | run-005 · 2026-12-22 23:18–23:19 +07:00 | 9bbd7c8c | Regression | PASS. 2/2 passed in 1 mapped file(s). | Thanh / Codex | — | [Result](01_automated/ST-AUT-009_customer-crm-profile-totals/run-005_2026-12-22/result.md) |
| ST-UAT-001 | run-003 · 2026-12-22 23:20 +07:00 | 9bbd7c8c | Regression | PASS. Signed-out Orders visit reached Staff login without protected content. | Thanh / Codex | — | [Result](04_uat/ST-UAT-001_staff-orders-login/run-003_2026-12-22/result.md) |
| ST-UAT-002 | run-003 · 2026-12-22 23:22–23:23 +07:00 | 9bbd7c8c | Regression | PASS. Sales saw only the assigned workspace, read-only products and contracts. | Thanh / Codex | — | [Result](04_uat/ST-UAT-002_sales/run-003_2026-12-22/result.md) |
| ST-UAT-003 | run-003 · 2026-12-22 23:20–23:22 +07:00 | 9bbd7c8c | Regression | PASS. Sales Admin reached Lead In, products, contracts, payments and Analytics. | Thanh / Codex | — | [Result](04_uat/ST-UAT-003_sales-admin/run-003_2026-12-22/result.md) |
| ST-UAT-004 | run-003 · 2026-12-22 23:23–23:25 +07:00 | 9bbd7c8c | Regression | PASS. Four of nine staff matched Sales. Invitation opened without submission. Customer accounts and logs loaded. | Thanh / Codex | — | [Result](04_uat/ST-UAT-004_system-admin/run-003_2026-12-22/result.md) |
| ST-UAT-005 | run-005 · 2026-12-22 23:20–23:23 +07:00 | 9bbd7c8c | Regression | PASS. Both roles distinguished a simulated 503 from a real empty or populated history. | Thanh / Codex | — | [Result](04_uat/ST-UAT-005_quote-history/run-005_2026-12-22/result.md) |
| ST-UI-007 | run-003 · 2026-12-22 23:21–23:25 +07:00 | 9bbd7c8c | Regression | PASS. 24/24 screen, role and width checks passed after updating the S57 procedure. | Thanh / Codex | — | [Result](05_ui_accessibility/ST-UI-007_staff-new-screens/run-003_2026-12-22/result.md) |
| ST-INT-005 | run-001 · 2026-12-22 23:24–23:29 +07:00 | 9bbd7c8c | Initial | PASS. Category create, edit, duplicate, compare-group and Storefront visibility checks passed with isolated data. | Thanh / Codex | — | [Result](02_integration/ST-INT-005_category-tree/run-001_2026-12-22/result.md) |
| ST-SEC-003 | run-002 · 2026-12-22 23:20–23:34 +07:00 | 9bbd7c8c | Regression | BLOCKED. Guest and Customer isolation and the out-of-assignment 404 passed. The complete role and mutation matrix is still pending. | Thanh / Codex | — | [Result](06_security/ST-SEC-003_staff-role-matrix/run-002_2026-12-22/result.md) |
| ST-AI-001 | run-001 · 2026-12-22 23:21–23:34 +07:00 | 9bbd7c8c | Initial | FAIL. The first combined stage-count response failed its two-count assertion. One repeat passed. See BUG-75. | Thanh / Codex | BUG-75 | [Result](09_ai/ST-AI-001_analytics-grounding/run-001_2026-12-22/result.md) |
| ST-AI-002 | run-001 · 2026-12-22 23:24–23:34 +07:00 | 9bbd7c8c | Initial | BLOCKED. Confirmed period query, reload, New chat and isolated two-owner checks passed. Second live Sales Admin session unavailable. | Thanh / Codex | — | [Result](09_ai/ST-AI-002_analytics-chat/run-001_2026-12-22/result.md) |
| ST-UI-007 | run-004 · 2026-12-22 23:18–23:24 +07:00 | 9bbd7c8c | Retest | PASS. Independent BUG-72 retest passed both viewports. | N.A. / Claude Code | BUG-72 | [Result](05_ui_accessibility/ST-UI-007_staff-new-screens/run-004_2026-12-22/result.md) |
| ST-AI-001 | run-002 · 2026-12-22 23:44–23:47 +07:00 | cafebb4d | Retest | PASS. BUG-75 returned both exact stage counts on the same saved report. | Thanh / Codex | BUG-75 | [Result](09_ai/ST-AI-001_analytics-grounding/run-002_2026-12-22/result.md) |
| ST-AI-002 | run-002 · 2026-12-22 23:48–23:50 +07:00 | cafebb4d | Regression | PASS. Two isolated Sales Admin browser contexts kept histories separate. | Thanh / Codex | — | [Result](09_ai/ST-AI-002_analytics-chat/run-002_2026-12-22/result.md) |
| ST-SEC-003 | run-003 · 2026-12-22 23:48–23:50 +07:00 | cafebb4d | Regression | PASS. Missing access checks passed on isolated synthetic fixtures. | Thanh / Codex | — | [Result](06_security/ST-SEC-003_staff-role-matrix/run-003_2026-12-22/result.md) |
| ST-AUT-001 | run-008 · 2026-12-22 23:44–23:46 +07:00 | cafebb4d | Regression | PASS. Workspace typecheck and Staff build passed, 54/54 pages. | Thanh / Codex | — | [Result](01_automated/ST-AUT-001_staff-typecheck-build/run-008_2026-12-22/result.md) |
| SYS-AUT-001 | run-009 · 2026-12-22 23:46 +07:00 | cafebb4d | Regression | PASS. 582/582 repository tests passed after the BUG-75 fix. | Thanh / Codex | — | [Result](01_automated/SYS-AUT-001_repository-test-suite/run-009_2026-12-22/result.md) |

### Developer scope on 22 December

ST-E2E-001/002 revision 2 uses an automated demo login with a session role check. The manual sign-in procedure above is retained for acceptance. For ST-UI-002–004 and ST-REL-001 the latest result refers to the developer regression steps in each linked record. Full manual checks remain open. ST-E2E-004 runs 003 and 004 cover the independent defect form and its supplement. They do not repeat every release step. ST-UI-005 remains outside confirmed scope. Its exploratory observations are [here](03_e2e/ST-E2E-003_local-staff-regression/run-004_2026-12-22/result.md#system-admin-exploratory-check).

[System history](../../test_report.md#tester-1-baseline) · [Integration matrix](../../test_report.md#integration-review)

## Tester 1 procedures

Definition only. See the [app report](test_report.md#tester-1-results) for observed screen outcomes.

[Shared setup and common rules](../storefront/test_cases.md#tester-1-procedures)

## Staff CRM (role Sales Admin)

### S16 Danh sách sản phẩm `/admin/products` (S)

| # | Test case | Tiêu chuẩn |
|---|---|---|
| S16-1 | **Quyền:** Sales Admin vào được; Sales thường, Customer, Guest, System Admin bị 401/403, không lộ dữ liệu. Thử cả bằng URL trực tiếp và gọi API | 🅰🅲 |
| S16-2 | Không có ô chọn công ty/tenant; phạm vi Dony lấy từ session | 🅰 |
| S16-3 | Mỗi dòng có UUID, SKU, tên, trạng thái, giá VND nguyên, `updated_at`, `version`, khớp DB | 🅰🅲 |
| S16-4 | Tìm `q` (trim), lọc trạng thái Draft/Published/Hidden/Archived; `page_size` 1..100; sort/filter lạ thì bị từ chối | 🅰🅲 |
| S16-5 | Không có kết quả thì thông báo rỗng, giữ nguyên bộ lọc | 🅰 |
| S16-6 | Nút "Create product" dẫn tới S17; "Edit content" tới S18; "Edit design rules" tới S19 đúng sản phẩm | 🅲 |
| S16-7 | Chuyển trạng thái hợp lệ: Draft→Published, Published↔Hidden, →Archived. Có hộp xác nhận, và khi hoàn tất danh sách làm mới | 🅰🅲 |
| S16-8 | Chuyển trạng thái **không** hợp lệ (ví dụ Archived→Published, Draft→Hidden) bị từ chối; Archived là trạng thái cuối | 🅰🅲 |
| S16-9 | Publish thất bại nếu thiếu tên/SKU/bảng giá bậc/category/ảnh an toàn/size/màu/chất liệu/công suất | 🅰🅲 |
| S16-10 | Archive sản phẩm đã dùng thì soft-archive (giữ tham chiếu lịch sử); hard-delete chỉ cho Draft chưa từng Published sau khi xác nhận | 🅰🅲 |
| S16-11 | Lặp thao tác (bấm 2 lần, gửi lại cùng idempotency key) cho cùng kết quả, không tạo bản ghi hai lần; phiên bản cũ thì 409 | 🅰🅲 |
| S16-12 | Thay đổi trên Staff hiện đúng trên Storefront: Publish thì xuất hiện ở S14/S01; Hidden/Archive thì biến mất ngay (kể cả tìm kiếm) | 🅲 |
| S16-13 | Bảng ở 360px cuộn ngang có nhãn; nút hành động bấm được; sidebar Staff gọn trên mobile | 🅱 |

### S17 Tạo sản phẩm `/admin/products/new` (S)

| # | Test case | Tiêu chuẩn |
|---|---|---|
| S17-1 | Form trống ban đầu, có đánh dấu trường bắt buộc, không có giá trị mẫu bịa | 🅰 |
| S17-2 | `name`: 1..120 ký tự sau trim; rỗng/toàn khoảng trắng/121 ký tự bị lỗi theo trường | 🅰🅲 |
| S17-3 | `sku` duy nhất toàn catalog Dony: SKU trùng thì lỗi 409 và **không** lưu dở dang | 🅰🅲 |
| S17-4 | `category` chỉ chọn trong danh sách cho phép | 🅰🅲 |
| S17-5 | `unit_price_vnd`: số nguyên ≥ 0; số âm, số thập phân, chữ bị từ chối | 🅰🅲 |
| S17-6 | Size/màu/chất liệu: từ danh sách cấu hình, bắt buộc ít nhất 1 mỗi loại **để Publish** (Draft thì được thiếu) | 🅰🅲 |
| S17-7 | `max_units_per_order` 1..10000 (0 và 10001 bị lỗi); MOQ ≤ công suất; bảng giá bậc 1..10 bậc, bậc đầu từ SL 1, các mốc tăng dần | 🅰🅲 |
| S17-8 | Ảnh: PNG/JPEG/WebP, ≤ 10 MiB mỗi ảnh, tối đa 5 ảnh. Sai định dạng, đuôi giả (MIME thật khác), 10 MiB + 1 byte, 6 ảnh thì bị từ chối trước khi lưu tham chiếu | 🅰🅲 |
| S17-9 | "Save draft" tạo Draft rồi chuyển sang S18; "Save and publish" yêu cầu đủ trường và ảnh rồi về S16 với trạng thái Published | 🅰🅲 |
| S17-10 | "Cancel" hủy form và về S16, không tạo bản ghi | 🅲 |
| S17-11 | Lỗi thì giữ nguyên dữ liệu đã nhập; nút gửi bị khóa khi đang xử lý (chống bấm đúp); gửi lại cùng idempotency key không tạo bản trùng | 🅰🅲 |
| S17-12 | Sản phẩm vừa Publish xuất hiện trên Storefront với đúng tên, giá, ảnh | 🅲 |
| S17-13 | Form dùng 1 cột ở 360px; thông báo lỗi gắn với đúng trường | 🅱 |

### S18 Sửa sản phẩm `/admin/products/{id}/edit` (S)

| # | Test case | Tiêu chuẩn |
|---|---|---|
| S18-1 | Form nạp đúng dữ liệu hiện tại và `expected_version`; ID không tồn tại/không phải của Dony thì 404 | 🅰🅲 |
| S18-2 | Lưu với version đúng thì dữ liệu cập nhật và version tăng 1; về S16 | 🅰🅲 |
| S18-3 | Lưu với version cũ (mở 2 tab, sửa ở tab 1 rồi lưu ở tab 2) thì 409, hiện thông báo xung đột, tải lại dữ liệu mới, **không** ghi đè | 🅰🅲 |
| S18-4 | Ràng buộc giống S17 (tên, SKU duy nhất — được giữ SKU của chính nó, giá, công suất 1..10000) | 🅰🅲 |
| S18-5 | Đổi quy tắc thì báo hệ quả: báo giá chưa nộp bị vô hiệu để duyệt lại. Đơn/hợp đồng đã nộp hoặc đã ký **giữ nguyên snapshot** (đổi giá/tên rồi mở lại đơn cũ phải thấy giá cũ) | 🅰🅲 |
| S18-6 | "Edit design rules" tới S19; "Cancel" về S16 và bỏ thay đổi | 🅲 |
| S18-7 | Sản phẩm Archived không sửa được (hoặc bị chặn rõ ràng) | 🅰🅲 |
| S18-8 | Quản lý ảnh khi sửa: thêm/xóa ảnh, ràng buộc như S17; Published thì không được xóa hết ảnh | 🅰🅲 |
| S18-9 | Sửa tên/giá ở Staff thì Storefront cập nhật đúng (S14, S15, tìm kiếm — chỉ mục tìm kiếm phải làm mới khi version tăng) | 🅲 |
| S18-10 | Layout 360px; chặn nhấn đúp khi lưu | 🅱🅲 |

### S19 Quy tắc thiết kế `/admin/products/{id}/design-rules` (C)

| # | Test case | Tiêu chuẩn |
|---|---|---|
| S19-1 | Nạp đúng size/màu/chất liệu/phương pháp in, vùng in 2D và phụ phí hiện tại + `expected_version` | 🅰🅲 |
| S19-2 | Danh sách tùy chọn không rỗng, từ danh sách cho phép; tùy chọn lạ bị từ chối | 🅰🅲 |
| S19-3 | `print_area`: tọa độ 2D trong giới hạn; kích thước ≤ 0 hoặc ngoài vùng bị từ chối | 🅰🅲 |
| S19-4 | `option_surcharge_vnd` nguyên ≥ 0 cho từng tùy chọn; âm hoặc thập phân bị từ chối | 🅰🅲 |
| S19-5 | Lưu hợp lệ thì version tăng, báo giá cũ phải duyệt lại, về S16; lưu với version cũ thì 409 | 🅰🅲 |
| S19-6 | Báo giá đã chấp nhận/đơn đã nộp **không đổi** theo quy tắc mới | 🅰🅲 |
| S19-7 | Phụ phí thực sự đi vào giá: phụ phí × số lượng (mỗi sản phẩm) cộng vào tạm tính | 🅰🅲 |
| S19-8 | Chỉ 2D, không có 3D; "Cancel" bỏ thay đổi | 🅰 |
| S19-9 | **Sau MFG-10 (R7):** các trường `merge_enabled`, `small_order_max_quantity`, loại sản xuất/chất liệu, hồ sơ công suất ngày. Hiện chưa thuộc R1–R5; chỉ ghi nhận "chưa có" thay vì test | 🅰 |
| S19-10 | Mobile 360px; trường nhiều lựa chọn dùng được trên màn hình cảm ứng | 🅱 |

## Ca xuyên màn hình (bàn giao cho Tester 2/3)

| # | Test case |
|---|---|
| X1 | Tạo sản phẩm ở S17 → Publish → xuất hiện ở S14/S15/S01 đúng dữ liệu → Customize vào S20 gắn đúng phiên bản (sang Tester 2) |
| X2 | Sửa giá/quy tắc ở S18/S19 → tạo báo giá/đơn mới dùng giá mới; đơn/hợp đồng cũ vẫn giữ giá cũ (cùng Tester 3) |
| X3 | Hidden/Archive → sản phẩm biến khỏi Storefront ngay, kể cả tìm theo SKU; URL S15 trực tiếp trả 404; giỏ/thiết kế đang dở không còn đặt hàng được |
| X4 | Phân quyền âm: Guest, Customer, Sales, System Admin truy cập `/admin/products*` bằng URL và API đều bị chặn, không lộ dữ liệu |
| X5 | Hai Sales Admin sửa cùng sản phẩm đồng thời thì 409, không mất dữ liệu |

## Điểm cần chủ dự án quyết định trước khi test

1. **Catalog cắt còn 20 sản phẩm có ảnh** và dùng tên/ảnh trình bày riêng (`catalog-presentation.ts`) thay cho tên trong DB. Spec không nêu việc này; cần xác nhận đây là quyết định dự án.
2. **Trang Contact:** đã bỏ link website và đổi nút CTA, lệch spec S03.
3. **AI Compare, Product Finder:** các ca S14-19/20 và S15-8 thuộc R8 (Dev 2 sửa). Tester 1 chỉ test chính thức ở Giai đoạn C; bây giờ chỉ ghi nhận hiện trạng.
4. **S19-9** thuộc R7, chưa tới lượt.

## R6-1 history

[Execution context and outstanding observations](../../test_report.md#r6-1-execution-context) · [Other app](../storefront/test_cases.md#r6-1-history)

| Case | Scenario | Recorded result | Order | Observation |
|---|---|---|---|---|
| ST-01 | Bố cục S37 theo mockup | ✅ Pass | 0007 | Nhãn `Confirmed`, "· version 8", nút "Cancel order"; 6 ✓, bước 7 "Deposit verified"; Items có size `S 10` và 6 dòng giá (Total 1.780.000 ₫); `Confirmed → InProduction` + "Start production"; Contract `Signed` + "Open contract PDF"; Deposit `Succeeded`, Balance `Locked`; Activity không có JSON. |
| ST-02 | Nút hủy mở bảng xác nhận | ✅ Pass | 0007 | Hiện "Cancel this order?", nút xác nhận mờ khi trống; "Keep order" đóng khung, đơn vẫn `Confirmed`. |
| ST-03 | Sales Admin hủy đơn chưa cọc | ✅ Pass | 0008 | Câu "No payment has been captured; no refund is needed."; về `/admin/orders`, `Cancelled`; khung "Cancelled … from AwaitingDeposit · Reason: Đơn tạo trùng"; không còn nút hủy; Contract `Voided`; chưa có refund. Lưu ý: request hủy mất hơn 6 giây mới chuyển trang. |
| ST-04 | Ghi hoàn tiền thất bại cần lý do | ✅ Pass | 0007 | Trống lý do: "Record refund failure" mờ; sau khi ghi: `Failed` kèm lý do, hiện "Retry failed refund", Activity "Refund Failed". |
| ST-05 | Thử lại rồi ghi thành công | ✅ Pass | 0007 | Thêm 1 dòng `Pending`, nút thử lại biến mất; ghi thành công → `Succeeded`, hết nút ghi; Activity "Refund Requested" → "Refund Succeeded". |
| ST-06 | Không hủy khi đã sản xuất | ✅ Pass | 0009 | Sau "Start production": `InProduction`, `InProduction → Shipped`, nút "Cancel order · not available" bị mờ. |
| ST-07 | Form giao hàng cần đủ thông tin | ✅ Pass (sau khi sửa) | 0009 | Thiếu carrier/tracking: nút mờ; đủ: `Shipped`. **Lỗi tìm thấy:** ngày dự kiến 12–14/11 hiện thành `2026-11-11T17:00:00.000Z – 2026-11-13T17:00:00.000Z` (sai 1 ngày, dạng thô) ở cả S35 và S37. Đã sửa hiển thị theo giờ Việt Nam; chạy lại: "12/11/2026 – 14/11/2026" ở cả hai trang. |
| ST-08 | Hai thao tác cùng lúc | ✅ Pass | 0009 | Tab 2 báo `VERSION_CONFLICT: Reload the current order before continuing.`; đơn vẫn `InProduction`, DB 0 sự kiện hủy. |
| ST-09 | Thông báo cho Sales Admin | ✅ Pass | — | Tiêu đề "Đơn hàng cần theo dõi"; có đủ 4 nội dung hủy, yêu cầu hoàn, cọc muộn, hoàn thành công. |
| ST-10 | Sales thường chỉ được xem | ⏸ Not run | — | Tài khoản Sales được gán khách demo là `demo.user02`, nhưng mật khẩu không có trong `.env` và chủ dự án chỉ cho phép dùng 2 tài khoản demo. Cần chủ dự án cấp quyền để chạy. |
| ST-11 | Hiển thị điện thoại và tablet | ✅ Pass | 0009 | 375px và 768px: không cuộn ngang; 375px thanh bước 2 cột; các thẻ 1 cột. |
| X-01 | Số liệu khớp giữa hai portal | ✅ Pass | 0007 | Cả hai: `Cancelled`, cùng lý do, `Voided`, deposit 890.000, refund `Failed` + `Succeeded`; đã hoàn 890.000 = đã thu 890.000. |
| X-02 | Sau khi hủy không thể tiếp tục | ✅ Pass | 0008 | Staff: "No staff fulfillment step in Cancelled."; khách: không có nút ký, hủy hay thanh toán ở khung chính, chỉ còn link lượt cọc đang dở (dùng cho SF-06). |

### Historical procedure

[Original setup](../storefront/test_cases.md#historical-procedure)

## B. Staff — trang Sales Admin (S37, S36)

### ST-01 — Trang chi tiết đơn hiển thị đúng bố cục mockup
**Reproduce**
1. Đăng nhập Sales Admin.
2. Mở chi tiết **Đơn A**.

**Expected**
- Tiêu đề `Order #SO-…` kèm nhãn `Confirmed`; dòng dưới ghi tên người mua, thời điểm tạo, `version`.
- Nút "Cancel order" ở góc trên bên phải.
- Thanh tiến trình: 6 bước ✓, bước 7 "Deposit verified" tô vàng.
- Thẻ "Items": tên sản phẩm, SKU, phiên bản thiết kế, size `S 10`; các dòng Subtotal, Design fee, Discount, Shipping, Tax (demo), Total 1.780.000 ₫.
- Thẻ "Update fulfillment": `Confirmed → InProduction` và nút "Start production".
- Cột phải: CUSTOMER, CONTRACT (`Signed`, nút "Open contract PDF"), PAYMENT (Deposit `Succeeded` 890.000 ₫; Balance `Locked` 890.000 ₫), ACTIVITY (tên sự kiện dễ đọc, không có chuỗi JSON).

### ST-02 — Nút hủy mở bảng xác nhận, không hủy ngay
**Reproduce**
1. Trên chi tiết **Đơn A**, bấm "Cancel order" ở góc trên.
2. Quan sát nút "Confirm cancellation" khi ô lý do còn trống.
3. Bấm "Keep order".

**Expected**
- Bước 1: hiện khung "Cancel this order?" với câu "Captured payments will be refunded in full (simulated) without a cancellation fee." Đơn **chưa** bị hủy.
- Bước 2: "Confirm cancellation" bị mờ.
- Bước 3: khung đóng lại, đơn vẫn `Confirmed`.

### ST-03 — Sales Admin hủy đơn chưa đặt cọc
**Reproduce**
1. Mở chi tiết **Đơn B**, bấm "Cancel order".
2. Nhập lý do `Đơn tạo trùng`, bấm "Confirm cancellation".
3. Mở lại **Đơn B** từ danh sách.

**Expected**
- Khung xác nhận ghi "No payment has been captured; no refund is needed."
- Sau bước 2, trang về danh sách đơn (`/admin/orders`); Đơn B hiện `Cancelled`.
- Chi tiết có khung đỏ "Cancelled … from AwaitingDeposit · Reason: Đơn tạo trùng".
- Không còn nút "Cancel order". Thẻ Contract `Voided`. Chưa có dòng hoàn tiền (cho tới khi làm SF-06).

### ST-04 — Ghi nhận hoàn tiền thất bại phải có lý do
**Reproduce**
1. Mở chi tiết đơn vừa hủy ở SF-04 (có refund `Pending`).
2. Ở thẻ PAYMENT → "Refunds (simulated, no bank contacted)", để trống "Failure reason" và quan sát nút "Record refund failure".
3. Nhập `Ngân hàng mô phỏng từ chối`, bấm "Record refund failure".

**Expected**
- Bước 2: "Record refund failure" bị mờ.
- Bước 3: dòng hoàn tiền chuyển `Failed` và hiện lý do; xuất hiện nút "Retry failed refund"; Activity có "Refund Failed".

### ST-05 — Thử lại hoàn tiền rồi ghi nhận thành công
**Reproduce**
1. Tiếp ST-04, bấm "Retry failed refund".
2. Bấm "Record refund success" ở dòng `Pending` mới.

**Expected**
- Bước 1: có thêm một dòng `Pending` 890.000 ₫; nút "Retry failed refund" biến mất (không tạo được yêu cầu trùng).
- Bước 2: dòng đó chuyển `Succeeded`; không còn nút ghi kết quả; Activity có "Refund Requested" rồi "Refund Succeeded".

### ST-06 — Không hủy được khi đã bắt đầu sản xuất
**Reproduce**
1. Mở chi tiết một **Đơn A** mới, bấm "Start production".
2. Quan sát nút ở góc trên.

**Expected**
- Đơn chuyển `InProduction`; "Update fulfillment" hiện `InProduction → Shipped`.
- Nút góc trên đổi thành "Cancel order · not available" và bị mờ.

### ST-07 — Form giao hàng chỉ mở khi đủ thông tin bắt buộc
**Reproduce**
1. Tiếp ST-06 (đơn đang `InProduction`).
2. Để trống "Carrier" và "Tracking number", quan sát nút "Mark as shipped".
3. Nhập Carrier `Synthetic Carrier`, Tracking number `TEST-001`; có thể chọn ngày ở 2 ô "Estimated delivery" (không bắt buộc). Bấm "Mark as shipped".

**Expected**
- Bước 2: "Mark as shipped" bị mờ.
- Bước 3: đơn chuyển `Shipped`; dòng "Goods shipment" hiện carrier/tracking và "Estimated by Dony" nếu đã chọn ngày.

### ST-08 — Hai thao tác cùng lúc: chỉ một thao tác thành công
**Reproduce**
1. Mở chi tiết một **Đơn A** mới ở 2 tab Staff.
2. Tab 1: bấm "Start production".
3. Tab 2 (chưa tải lại): bấm "Cancel order", nhập lý do, bấm "Confirm cancellation".

**Expected**
- Tab 2 báo lỗi `VERSION_CONFLICT: Reload the current order before continuing.`
- Đơn vẫn `InProduction`, không có sự kiện "Order Cancelled".

### ST-09 — Thông báo cho Sales Admin
**Reproduce**
1. Sau SF-04 / ST-03 / SF-06, bấm "Notifications" trên thanh trên cùng.

**Expected**
- Có thông báo "Đơn hàng cần theo dõi" với nội dung tương ứng: "Đơn hàng đã được hủy.", "Yêu cầu hoàn tiền mô phỏng đã được tạo.", "Đã nhận tiền đặt cọc sau khi đơn bị hủy; khoản này sẽ được hoàn lại.", "Hoàn tiền mô phỏng đã thành công.".

### ST-10 — Tài khoản Sales thường chỉ được xem (nếu có tài khoản Sales được gán khách demo)
**Reproduce**
1. Đăng nhập bằng tài khoản vai trò Sales (không phải Sales Admin) đang được gán khách demo.
2. Mở chi tiết một đơn của khách đó.

**Expected**
- Không có nút "Cancel order", không có nút ghi kết quả hoàn tiền.
- "Update fulfillment" ghi "Read-only: Sales Admin performs fulfillment updates."
- Nếu không có tài khoản Sales phù hợp: ghi **Not run**, không ghi Pass.

### ST-11 — Hiển thị trên điện thoại và tablet
**Reproduce**
1. Mở chi tiết một đơn ở 375px, rồi ở 768px.

**Expected**
- Không có thanh cuộn ngang cho cả trang.
- 375px: thanh tiến trình chia 2 cột; các thẻ xếp một cột.
- 768px: các thẻ xếp một cột, đọc được đầy đủ.

---

## C. Liên thông hai portal

### X-01 — Số tiền và trạng thái khớp giữa Storefront và Staff
**Reproduce**
1. Sau SF-04 → ST-04 → ST-05, mở cùng một đơn ở cả hai trang.

**Expected**
- Cả hai trang: `Cancelled`, cùng lý do hủy, hợp đồng `Voided`, deposit 890.000, hai dòng hoàn tiền `Failed` + `Succeeded` cùng số tiền.
- Tổng tiền đã hoàn thành công không vượt quá số tiền đã thu (890.000).

### X-02 — Sau khi hủy, không thể tiếp tục quy trình
**Reproduce**
1. Trên một đơn đã hủy, Staff tìm các nút sản xuất/giao hàng; khách tìm nút thanh toán hoặc ký hợp đồng.

**Expected**
- Staff: "Update fulfillment" ghi "No staff fulfillment step in Cancelled."
- Khách: không có nút thanh toán, ký hợp đồng hay hủy (trừ trường hợp SF-06, nơi lượt đặt cọc đang dở vẫn có thể mô phỏng để kiểm tra tiền đến muộn).

---
