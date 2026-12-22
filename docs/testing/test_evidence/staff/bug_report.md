# Staff defect register

[Plan](../../test_plan.md) · [System report](../../test_report.md) · [Cases](test_cases.md) · [Defects](bug_report.md) · [App report](test_report.md)

## Current defects

**22 December · [Independent retest](03_e2e/ST-E2E-004_production-release/run-003_2026-12-22/result.md) on 91f94c12.** N.A. used Claude Code to complete all 12 checks. The [supplement](03_e2e/ST-E2E-004_production-release/run-004_2026-12-22/result.md) completed the five remaining checks. All 12 released issues are Verified. Lead closure remains open. [Two additional observations](03_e2e/ST-E2E-004_production-release/run-004_2026-12-22/result.md#additional-observations) cover draft loss on expiry and the inner date fields. The unassigned card observation matches BUG-57.

**Local follow-up, 22 December.** BUG-56–60 are separate from the 12 released fixes. Their [local checks](03_e2e/ST-E2E-003_local-staff-regression/run-004_2026-12-22/result.md) passed at `65f1fe0e`. The [independent local retest](03_e2e/ST-E2E-003_local-staff-regression/run-005_2026-12-22/result.md) passed 7/7 at `4a17a2ec`. BUG-56–60 are Verified. BUG-37 and BUG-40 passed the additional checks without a status change. Lead review and release regression remain open.

Cycle 4 (2026-12-21) opened BUG-34 to BUG-38 from the Staff interface and accessibility checks and BUG-40 from the reliability checks. The six fixes merged in #201. BUG-50 merged in #200. All seven and the five additional findings below passed [local developer regression](03_e2e/ST-E2E-003_local-staff-regression/run-002_2026-12-22/result.md). [Release candidate results and 14 local screenshots](03_e2e/ST-E2E-003_local-staff-regression/run-003_2026-12-22/result.md) are available. [Production developer retest and 15 screenshots](03_e2e/ST-E2E-004_production-release/run-001_2026-12-22/result.md) passed at `91f94c12`. [Self-verification](03_e2e/ST-E2E-004_production-release/run-002_2026-12-22/result.md) passed for all 12. Codex performed the checks for Thanh. See the latest independent decisions above. BUG-25 to BUG-33 are in the [Storefront register](../storefront/bug_report.md). BUG-22 and BUG-24 are verified on `dev` `b68bc51`. BUG-17 to BUG-21 and BUG-23 are in the [Storefront register](../storefront/bug_report.md). The historical import below is partial. Do not count it as a current open or closed issue.

| ID | Case and failed run | Impact and severity | Owner and priority | Formal status | Fix SHA | Retest and regression | Independent reviewer | Developer check |
|---|---|---|---|---|---|---|---|---|
| BUG-73 | [SF-UAT-006 run-002](../storefront/04_uat/SF-UAT-006_company-order-to-completed/run-002_2026-12-22/result.md) step 7 | All four active contract templates promise that a cancellation before production is refunded 100% with no cancellation fee (clause 13.1). MFG-06 BR-013 and the website charge the design and sample work already done. The Customer signs terms that the site does not follow. Medium. **Needs the owner's approval of the new clause**, then a new published template version (S45) | Unassigned · P2 | Open | — | — | — | — |
| BUG-74 | [SF-UAT-006 run-002](../storefront/04_uat/SF-UAT-006_company-order-to-completed/run-002_2026-12-22/result.md) step 7 | The contract PDF and the order emails name Dony at C2/1F Quách Điêu with phone 090 189 3234, fixed in the code. The website uses F5/2B Liên Ấp 2-6 and 090 297 7756 from System configuration (owner answer C-07). Medium. The owner should confirm which address belongs in a contract | Unassigned · P2 | Open | — | — | — | — |
| BUG-75 | [ST-AI-001](09_ai/ST-AI-001_analytics-grounding/run-001_2026-12-22/result.md) | S47 Analytics. A combined two-stage question returned a single finding that failed the two-count check on the first run. May leave a comparison incomplete. Medium, provisional | Thanh · P2 provisional | Resolved | `cafebb4d` | [Local retest](09_ai/ST-AI-001_analytics-grounding/run-002_2026-12-22/result.md) | Pending | PASS with selector double |
| BUG-72 | [ST-UI-007 run-001](05_ui_accessibility/ST-UI-007_staff-new-screens/run-001_2026-12-22/result.md) | S54 Sales Admin. The eighth design request button is 104 × 16 px with only 20.8 px safe spacing. Hard to tap at both widths. Low, provisional | Thanh · P3 | Verified | `4f210f54` | [Independent pass](05_ui_accessibility/ST-UI-007_staff-new-screens/run-004_2026-12-22/result.md) | N.A. / Claude Code | Local PASS |
| BUG-71 | [SF-UAT-006 run-001](../storefront/04_uat/SF-UAT-006_company-order-to-completed/run-001_2026-12-22/result.md) step 11 | Case page (S54): as soon as the deposit is paid, the stage bar marks "Completed" as the current step, while the order is only Confirmed and production has not started. The label beside the title is right. Low | Quốc Anh · P3 | Resolved | `e5212451` | [Fix check](../storefront/04_uat/UAT-fix-check_2026-12-22/result.md) | Pending | Local PASS |
| BUG-56 | [ST-UI-002](05_ui_accessibility/ST-UI-002_pipeline-and-design-workspace/run-003_2026-12-22/result.md) | Pipeline cards, List, folded columns and the shared notification badge had accessible names inconsistent with the visible text. Voice control could miss its target. Low, provisional | Thanh · P3 | Verified | `65f1fe0e` | [Retest](05_ui_accessibility/ST-UI-002_pipeline-and-design-workspace/run-004_2026-12-22/result.md) | [N.A. / Claude Code](03_e2e/ST-E2E-003_local-staff-regression/run-005_2026-12-22/result.md#bug-56) | Local PASS |
| BUG-57 | [ST-UI-004](05_ui_accessibility/ST-UI-004_products-planning-analytics/run-002_2026-12-22/result.md) | Low contrast on planning initials, pipeline contacts, case steps, missing values and times made details difficult to read. Low, provisional | Thanh · P3 | Verified | `65f1fe0e` | [Retest](05_ui_accessibility/ST-UI-004_products-planning-analytics/run-003_2026-12-22/result.md) | [N.A. / Claude Code](03_e2e/ST-E2E-003_local-staff-regression/run-005_2026-12-22/result.md#bug-57) | Local PASS |
| BUG-58 | [ST-UI-003](05_ui_accessibility/ST-UI-003_orders-contracts-payments/run-002_2026-12-22/result.md) | A keyboard user could not scroll Activity to older case events. Low, provisional | Thanh · P3 | Verified | `65f1fe0e` | [Retest](05_ui_accessibility/ST-UI-003_orders-contracts-payments/run-003_2026-12-22/result.md) | [N.A. / Claude Code](03_e2e/ST-E2E-003_local-staff-regression/run-005_2026-12-22/result.md#bug-58) | Local PASS |
| BUG-59 | [ST-UI-002](05_ui_accessibility/ST-UI-002_pipeline-and-design-workspace/run-003_2026-12-22/result.md) | Opening a design directly as Sales Admin requested the Sales-only lead view and hid request details. The empty route also sent an undefined lead. Medium, provisional | Thanh · P2 | Verified | `65f1fe0e` | [Retest](05_ui_accessibility/ST-UI-002_pipeline-and-design-workspace/run-004_2026-12-22/result.md) | [N.A. / Claude Code](03_e2e/ST-E2E-003_local-staff-regression/run-005_2026-12-22/result.md#bug-59) | Local PASS |
| BUG-60 | [ST-REL-001](08_reliability/ST-REL-001_staff-session-ends-during-an-action/run-002_2026-12-22/result.md) | An expired order action stayed in the dialog without the unsaved warning and return path. Reproduced with an intercepted 401. Medium, provisional | Thanh · P2 | Verified | `65f1fe0e` | [Retest](08_reliability/ST-REL-001_staff-session-ends-during-an-action/run-003_2026-12-22/result.md) | [N.A. / Claude Code](03_e2e/ST-E2E-003_local-staff-regression/run-005_2026-12-22/result.md#bug-60) | Local PASS |
| BUG-50 | [ST-UAT-005 run-001](04_uat/ST-UAT-005_quote-history/run-001_2026-12-22/result.md), steps 2–3 | Sales and Sales Admin may overlook an existing quote because an unavailable history looks empty. Medium, provisional | Thanh · P1 | Verified | DB 20261222090315, UI `23781c89` | [Retest](04_uat/ST-UAT-005_quote-history/run-002_2026-12-22/result.md) · [Local regression](03_e2e/ST-E2E-003_local-staff-regression/run-002_2026-12-22/result.md) | [N.A. / Claude Code · pass](03_e2e/ST-E2E-004_production-release/run-003_2026-12-22/result.md#bug-50) | [Self-verified](03_e2e/ST-E2E-004_production-release/run-002_2026-12-22/result.md) |
| BUG-51 | [ST-E2E-003 run-001](03_e2e/ST-E2E-003_local-staff-regression/run-001_2026-12-22/result.md) step 2 | Contract reads showed an unrelated product error and offered no way to retry. Medium | Thanh · P2 | Verified | `493814dc` | [Local regression](03_e2e/ST-E2E-003_local-staff-regression/run-002_2026-12-22/result.md) | [N.A. / Claude Code · pass](03_e2e/ST-E2E-004_production-release/run-003_2026-12-22/result.md#bug-51) | [Self-verified](03_e2e/ST-E2E-004_production-release/run-002_2026-12-22/result.md) |
| BUG-52 | [ST-E2E-003 run-001](03_e2e/ST-E2E-003_local-staff-regression/run-001_2026-12-22/result.md) step 3 | Browser Back from a case left the case visible at the Pipeline list URL. Medium | Thanh · P2 | Verified | `493814dc` | [Local regression](03_e2e/ST-E2E-003_local-staff-regression/run-002_2026-12-22/result.md) | [N.A. / Claude Code · pass](03_e2e/ST-E2E-004_production-release/run-003_2026-12-22/result.md#bug-52) | [Self-verified](03_e2e/ST-E2E-004_production-release/run-002_2026-12-22/result.md) |
| BUG-53 | [ST-E2E-003 run-001](03_e2e/ST-E2E-003_local-staff-regression/run-001_2026-12-22/result.md) step 4 | Fetching every product editor for thumbnails coincided with 503 responses during SKU search. Medium | Thanh · P2 | Verified | `493814dc` | [Local regression](03_e2e/ST-E2E-003_local-staff-regression/run-002_2026-12-22/result.md) | [N.A. / Claude Code · pass](03_e2e/ST-E2E-004_production-release/run-003_2026-12-22/result.md#bug-53) | [Self-verified](03_e2e/ST-E2E-004_production-release/run-002_2026-12-22/result.md) |
| BUG-54 | [ST-E2E-003 run-001](03_e2e/ST-E2E-003_local-staff-regression/run-001_2026-12-22/result.md) step 5 | Long email links pushed Sales customer detail outside the mobile viewport. Low | Thanh · P3 | Verified | `493814dc` | [Local regression](03_e2e/ST-E2E-003_local-staff-regression/run-002_2026-12-22/result.md) | [N.A. / Claude Code · pass](03_e2e/ST-E2E-004_production-release/run-003_2026-12-22/result.md#bug-54) | [Self-verified](03_e2e/ST-E2E-004_production-release/run-002_2026-12-22/result.md) |
| BUG-55 | [ST-E2E-003 run-001](03_e2e/ST-E2E-003_local-staff-regression/run-001_2026-12-22/result.md) step 6 | Notification timestamps and the Buyer org ID label failed contrast checks. Low | Thanh · P3 | Verified | `493814dc` | [Local regression](03_e2e/ST-E2E-003_local-staff-regression/run-002_2026-12-22/result.md) | [N.A. / Claude Code · pass](03_e2e/ST-E2E-004_production-release/run-003_2026-12-22/result.md#bug-55) | [Self-verified](03_e2e/ST-E2E-004_production-release/run-002_2026-12-22/result.md) |
| BUG-34 | [ST-UI-002 run-002](05_ui_accessibility/ST-UI-002_pipeline-and-design-workspace/run-002_2026-12-21/result.md) step 3; [ST-UI-003 run-001](05_ui_accessibility/ST-UI-003_orders-contracts-payments/run-001_2026-12-21/result.md) step 3 | Staff text below the 4.5:1 contrast in the screen contracts: the inactive "VN" language button on every signed-in page, the empty-column text on the Sales Pipeline board, and the inactive tab on the Contracts page (axe `color-contrast`, serious; WCAG 1.4.3). Also the status tabs on Products and the inactive tabs on Analytics ([ST-UI-004](05_ui_accessibility/ST-UI-004_products-planning-analytics/run-001_2026-12-21/result.md) step 3). Low | Thanh · P3 | Verified | `a61d533c` | [Local checks](#staff-fixes-on-2026-12-22) | [N.A. / Claude Code · pass](03_e2e/ST-E2E-004_production-release/run-003_2026-12-22/result.md#bug-34) | [Self-verified](03_e2e/ST-E2E-004_production-release/run-002_2026-12-22/result.md) |
| BUG-35 | [ST-UI-002 run-002](05_ui_accessibility/ST-UI-002_pipeline-and-design-workspace/run-002_2026-12-21/result.md) step 2; [ST-UI-003 run-001](05_ui_accessibility/ST-UI-003_orders-contracts-payments/run-001_2026-12-21/result.md) step 2 | At 360 px the whole page scrolls sideways on the Sales Pipeline table view (filter options 496 px and the table) and on contract detail and template edit (versions table 773 px). Also the Products list even at 1440 px (table 1,499 px) and the Categories table at 360 px ([ST-UI-004](05_ui_accessibility/ST-UI-004_products-planning-analytics/run-001_2026-12-21/result.md) step 2). The contracts ask for wide tables to scroll inside a labelled region. Medium | Thanh · P2 | Verified | `a61d533c` | [Local checks](#staff-fixes-on-2026-12-22) | [N.A. / Claude Code · pass](03_e2e/ST-E2E-004_production-release/run-004_2026-12-22/result.md#bug-35) · [Earlier evidence](03_e2e/ST-E2E-004_production-release/run-003_2026-12-22/result.md#bug-35) | [Self-verified](03_e2e/ST-E2E-004_production-release/run-002_2026-12-22/result.md) |
| BUG-36 | [ST-UI-002 run-002](05_ui_accessibility/ST-UI-002_pipeline-and-design-workspace/run-002_2026-12-21/result.md) step 4 | The Sales user's pipeline board scrolls sideways at both widths, but the board cannot be focused or scrolled with the keyboard, so columns off screen are out of reach without a mouse (axe `scrollable-region-focusable`, serious; WCAG 2.1.1). Low | Thanh · P3 | Verified | `a61d533c` | [Local checks](#staff-fixes-on-2026-12-22) | [N.A. / Claude Code · pass](03_e2e/ST-E2E-004_production-release/run-004_2026-12-22/result.md#bug-36) · [Earlier evidence](03_e2e/ST-E2E-004_production-release/run-003_2026-12-22/result.md#bug-36) | [Self-verified](03_e2e/ST-E2E-004_production-release/run-002_2026-12-22/result.md) |
| BUG-37 | [ST-UI-003 run-001](05_ui_accessibility/ST-UI-003_orders-contracts-payments/run-001_2026-12-21/result.md) step 4 | Focus is hard to see on the Payments purpose filter (a 15 % opacity ring) and not shown on the contract template PDF preview frame (WCAG 2.4.7). The same faint style on the Products sort list and the Analytics period and filter lists ([ST-UI-004](05_ui_accessibility/ST-UI-004_products-planning-analytics/run-001_2026-12-21/result.md) step 5). Low | Thanh · P3 | Verified | `a61d533c` | [Local checks](#staff-fixes-on-2026-12-22) | [N.A. / Claude Code · pass](03_e2e/ST-E2E-004_production-release/run-004_2026-12-22/result.md#bug-37) · [Earlier evidence](03_e2e/ST-E2E-004_production-release/run-003_2026-12-22/result.md#bug-37) | [Self-verified](03_e2e/ST-E2E-004_production-release/run-002_2026-12-22/result.md) |
| BUG-38 | [ST-UI-004 run-001](05_ui_accessibility/ST-UI-004_products-planning-analytics/run-001_2026-12-21/result.md) step 4 | Product create, edit and design rules (S17–S19): the side panel (`.pe-side`) scrolls but cannot be focused or scrolled with the keyboard (axe `scrollable-region-focusable`, serious; WCAG 2.1.1). Low | Thanh · P3 | Verified | `a61d533c` | [Local checks](#staff-fixes-on-2026-12-22) | [N.A. / Claude Code · pass](03_e2e/ST-E2E-004_production-release/run-004_2026-12-22/result.md#bug-38) · [Earlier evidence](03_e2e/ST-E2E-004_production-release/run-003_2026-12-22/result.md#bug-38) | [Self-verified](03_e2e/ST-E2E-004_production-release/run-002_2026-12-22/result.md) |
| BUG-40 | [ST-REL-001 run-001](08_reliability/ST-REL-001_staff-session-ends-during-an-action/run-001_2026-12-21/result.md) step 2 | When a Staff session has ended, saving "Edit lead" is correctly refused (401), but the page jumps to Staff sign-in without saying that the session ended or that the change was not saved. Low | Thanh · P3 | Verified | `a61d533c` | [Local checks](#staff-fixes-on-2026-12-22) | [N.A. / Claude Code · pass](03_e2e/ST-E2E-004_production-release/run-004_2026-12-22/result.md#bug-40) · [Earlier evidence](03_e2e/ST-E2E-004_production-release/run-003_2026-12-22/result.md#bug-40) | [Self-verified](03_e2e/ST-E2E-004_production-release/run-002_2026-12-22/result.md) |
| BUG-22 | [SYS-E2E-002](test_cases.md) run-001, observation | After a proof is saved in the design workspace, the page still counts it as unsaved and warns on leaving. Low; nothing is lost | Unassigned · P2 | Verified | PR 122 (`97b68bb`) | [SYS-E2E-002 run-003](03_e2e/SYS-E2E-002_design-request-journey/run-003_2026-12-18/result.md) step 8 PASS | — | — |
| BUG-24 | [ST-SEC-001](test_cases.md) run-001 to run-003 | A Sales user can log an interaction on a lead that has no owner yet (Lead In), although they may not open it. Medium; the entry stays in the lead's history, no data is shown, and the lead ID must be known | Unassigned · P1 | Verified | `8ee420f`, merged in PR 125, migration `20261217192959` | [ST-SEC-001 run-005](06_security/ST-SEC-001_two-sales-own-customer-scope/run-005_2026-12-18/result.md) step 2 PASS | — | — |

## Append-only transition history

2026-12-22 · Thanh / Codex · BUG-56–60 were reproduced locally, fixed in `65f1fe0e` and moved to Resolved after developer regression. See the failed and passing records above. The order check used a simulated response. No independent decisions were made.

| Timestamp | Bug | From → to | Actor | Action, cause or reason | Run, change and evidence |
|---|---|---|---|---|---|
| 2026-12-17 15:36 +07:00 | BUG-22 | — → Open | QA (Quốc Anh) | Observed during SYS-E2E-002 at `1e977f7` | [run-001](03_e2e/SYS-E2E-002_design-request-journey/run-001_2026-12-17/result.md) |
| 2026-12-18 01:44 +07:00 | BUG-24 | — → Open | QA (Quốc Anh) | Found by ST-SEC-001 step 2 at `97b68bb`, in all three runs | [run-003](06_security/ST-SEC-001_two-sales-own-customer-scope/run-003_2026-12-18/result.md) |
| 2026-12-18 02:00 +07:00 | BUG-22 | Open → Open | QA (Quốc Anh) | PR 122 says it covers this defect. Not retested yet (C3-12) | `workspace.tsx` at `97b68bb` |
| 2026-12-18 02:18 +07:00 | BUG-22 | Open → Verified | QA (Quốc Anh) | Fixed by PR 122. No warning when reloading after a save; the warning still appears for an unsaved note | [run-003](03_e2e/SYS-E2E-002_design-request-journey/run-003_2026-12-18/result.md) |
| 2026-12-18 02:37 +07:00 | BUG-24 | Open → Verified on the branch | QA (Quốc Anh), AI agent | Fixed and retested by the same member; the PR reviewer should confirm | [run-005](06_security/ST-SEC-001_two-sales-own-customer-scope/run-005_2026-12-18/result.md) |
| 2026-12-18 10:40 +07:00 | BUG-24 | Verified on the branch → Verified | QA (Quốc Anh) | Merged in PR 125 (`b68bc51`); the final regression passed on that commit | [C3-13 in the QA tracker](../../qa-tracker.md) |
| 2026-12-21 03:00 +07:00 | BUG-34 to BUG-37 | — → Open | QA (Quốc Anh) | Found by ST-UI-002 and ST-UI-003 at `8e1c2d7` | [ST-UI-002 run-002](05_ui_accessibility/ST-UI-002_pipeline-and-design-workspace/run-002_2026-12-21/result.md), [ST-UI-003 run-001](05_ui_accessibility/ST-UI-003_orders-contracts-payments/run-001_2026-12-21/result.md) |
| 2026-12-21 03:40 +07:00 | BUG-38 | — → Open | QA (Quốc Anh) | Found by ST-UI-004 at `8e1c2d7` | [ST-UI-004 run-001](05_ui_accessibility/ST-UI-004_products-planning-analytics/run-001_2026-12-21/result.md) |
| 2026-12-21 03:40 +07:00 | BUG-34, BUG-35, BUG-37 | Open → Open | QA (Quốc Anh) | Same faults also on Products and Analytics | [ST-UI-004 run-001](05_ui_accessibility/ST-UI-004_products-planning-analytics/run-001_2026-12-21/result.md) |
| 2026-12-21 04:45 +07:00 | BUG-40 | — → Open | QA (Quốc Anh) | Found by ST-REL-001 at `8e1c2d7` | [ST-REL-001 run-001](08_reliability/ST-REL-001_staff-session-ends-during-an-action/run-001_2026-12-21/result.md) |
| 2026-12-22 15:57 +07:00 | BUG-50 | — → Open | Codex | Reproduced on hosted Staff in two demo roles. Server cause unknown. | [ST-UAT-005 run-001](04_uat/ST-UAT-005_quote-history/run-001_2026-12-22/result.md) |
| 2026-12-22 16:11 +07:00 | BUG-50 | Open → In Progress | Thanh / Codex | Missing database function restored. Both hosted reads now return 200. Local error and retry fix passed, awaiting UI deployment and independent verification. | [ST-UAT-005 run-002](04_uat/ST-UAT-005_quote-history/run-002_2026-12-22/result.md) |
| 2026-12-22 16:47 +07:00 | BUG-34–38, BUG-40 | Open → In Progress | Thanh / Codex | Recorded work on the Staff failures from ST-UI-002–004 and ST-REL-001. | `dev-thanh-staff-bugs` from `e4f50ea3` |
| 2026-12-22 16:48 +07:00 | BUG-34–38, BUG-40 | In Progress → Resolved | Thanh / Codex | Local developer checks passed. Independent retest pending. | `a61d533c` · [Checks](#staff-fixes-on-2026-12-22) |
| 2026-12-22 17:11 +07:00 | BUG-50 | In Progress → Resolved | Thanh / Codex | The missing history function was restored. UI fix `23781c89` merged in #200. Local real reads and simulated outage, Retry and populated history passed for Sales and Sales Admin. Release and independent verification pending. | [Local regression](03_e2e/ST-E2E-003_local-staff-regression/run-002_2026-12-22/result.md) |
| 2026-12-22 17:11 +07:00 | BUG-51–55 | — → Open | Thanh / Codex | Registered findings from the initial Staff regression against `e325b44d`. | [Initial run](03_e2e/ST-E2E-003_local-staff-regression/run-001_2026-12-22/result.md) |
| 2026-12-22 17:11 +07:00 | BUG-51–55 | Open → In Progress | Thanh / Codex | Reproduced and addressed in `493814dc`. Retest in progress. | [Initial run](03_e2e/ST-E2E-003_local-staff-regression/run-001_2026-12-22/result.md) |
| 2026-12-22 17:13 +07:00 | BUG-51–55 | In Progress → Resolved | Thanh / Codex | `493814dc` passed local regression. The retest links symptoms, causes and results for each issue. | [Retest](03_e2e/ST-E2E-003_local-staff-regression/run-002_2026-12-22/result.md) |
| 2026-12-22 18:00 +07:00 | BUG-34–38, BUG-40, BUG-50–55 | Resolved → Resolved | Thanh / Codex | Production developer retest passed. No independent results have been submitted. | [Release evidence](03_e2e/ST-E2E-004_production-release/run-001_2026-12-22/result.md) · [Quotation history](04_uat/ST-UAT-005_quote-history/run-003_2026-12-22/result.md) |
| 2026-12-22 18:10 +07:00 | BUG-34–38, BUG-40, BUG-50–55 | Resolved → Resolved | Codex for Thanh | Self-verification passed. Additional checks for six issues and evidence review for six. No independent review or closure recorded. | [Results](03_e2e/ST-E2E-004_production-release/run-002_2026-12-22/result.md) |
| 2026-12-22 19:46 +07:00 | BUG-34 | Resolved → Verified | N.A. / Claude Code, reviewed by Thanh / Codex | Original contrast targets passed. Separate contact contrast issue tracked under BUG-57. | [91f94c12](03_e2e/ST-E2E-004_production-release/run-003_2026-12-22/result.md#bug-34) |
| 2026-12-22 19:46 +07:00 | BUG-35 | Resolved → Resolved | N.A. / Claude Code, reviewed by Thanh / Codex | Mobile cases passed. Desktop Products width still needed. | [91f94c12](03_e2e/ST-E2E-004_production-release/run-003_2026-12-22/result.md#bug-35) |
| 2026-12-22 19:46 +07:00 | BUG-36 | Resolved → Resolved | N.A. / Claude Code, reviewed by Thanh / Codex | ArrowRight worked after scripted focus. Check direct Tab access. | [91f94c12](03_e2e/ST-E2E-004_production-release/run-003_2026-12-22/result.md#bug-36) |
| 2026-12-22 19:46 +07:00 | BUG-37 | Resolved → Resolved | N.A. / Claude Code, reviewed by Thanh / Codex | Loaded PDF and filters passed. Check Products sort and keyboard access to filters. | [91f94c12](03_e2e/ST-E2E-004_production-release/run-003_2026-12-22/result.md#bug-37) |
| 2026-12-22 19:46 +07:00 | BUG-38 | Resolved → Resolved | N.A. / Claude Code, reviewed by Thanh / Codex | Create preview scrolled after scripted focus. Check Tab access and the Edit and Design rules panels. | [91f94c12](03_e2e/ST-E2E-004_production-release/run-003_2026-12-22/result.md#bug-38) |
| 2026-12-22 19:46 +07:00 | BUG-40 | Resolved → Resolved | N.A. / Claude Code, reviewed by Thanh / Codex | Simulated 401 on Sales passed. Retest Sales Admin after signing out in a second tab. | [91f94c12](03_e2e/ST-E2E-004_production-release/run-003_2026-12-22/result.md#bug-40) |
| 2026-12-22 19:46 +07:00 | BUG-50 | Resolved → Verified | N.A. / Claude Code, reviewed by Thanh / Codex | Confirmed empty history and real recovery after a simulated 503. | [91f94c12](03_e2e/ST-E2E-004_production-release/run-003_2026-12-22/result.md#bug-50) |
| 2026-12-22 19:46 +07:00 | BUG-51 | Resolved → Verified | N.A. / Claude Code, reviewed by Thanh / Codex | Correct failure text and nine templates after Retry. | [91f94c12](03_e2e/ST-E2E-004_production-release/run-003_2026-12-22/result.md#bug-51) |
| 2026-12-22 19:46 +07:00 | BUG-52 | Resolved → Verified | N.A. / Claude Code, reviewed by Thanh / Codex | Back and the Pipeline link restored both role lists. | [91f94c12](03_e2e/ST-E2E-004_production-release/run-003_2026-12-22/result.md#bug-52) |
| 2026-12-22 19:46 +07:00 | BUG-53 | Resolved → Verified | N.A. / Claude Code, reviewed by Thanh / Codex | Zero and one SKU results without per-row editor reads. | [91f94c12](03_e2e/ST-E2E-004_production-release/run-003_2026-12-22/result.md#bug-53) |
| 2026-12-22 19:46 +07:00 | BUG-54 | Resolved → Verified | N.A. / Claude Code, reviewed by Thanh / Codex | Long contact wrapped at 360 px. | [91f94c12](03_e2e/ST-E2E-004_production-release/run-003_2026-12-22/result.md#bug-54) |
| 2026-12-22 19:46 +07:00 | BUG-55 | Resolved → Verified | N.A. / Claude Code, reviewed by Thanh / Codex | Both original contrast targets passed in the reported measurements. | [91f94c12](03_e2e/ST-E2E-004_production-release/run-003_2026-12-22/result.md#bug-55) |
| 2026-12-22 20:10 +07:00 | BUG-71 | — → Open | QA (Quốc Anh), AI agent | Found during Storefront UAT at `477efc14` | [SF-UAT-006 run-001](../storefront/04_uat/SF-UAT-006_company-order-to-completed/run-001_2026-12-22/result.md) |
| 2026-12-22 20:18 +07:00 | BUG-35 | Resolved → Verified | N.A. / Claude Code, reviewed by Thanh / Codex | Products at 1440 px scrolled inside its labelled region only. | [91f94c12](03_e2e/ST-E2E-004_production-release/run-004_2026-12-22/result.md#bug-35) |
| 2026-12-22 20:18 +07:00 | BUG-36 | Resolved → Verified | N.A. / Claude Code, reviewed by Thanh / Codex | Tab reached the board at both widths. Both arrows scrolled it. | [91f94c12](03_e2e/ST-E2E-004_production-release/run-004_2026-12-22/result.md#bug-36) |
| 2026-12-22 20:18 +07:00 | BUG-37 | Resolved → Verified | N.A. / Claude Code, reviewed by Thanh / Codex | Product sort, payment purpose and Analytics selectors showed keyboard focus. PDF covered in run-003. | [91f94c12](03_e2e/ST-E2E-004_production-release/run-004_2026-12-22/result.md#bug-37) |
| 2026-12-22 20:18 +07:00 | BUG-38 | Resolved → Verified | N.A. / Claude Code, reviewed by Thanh / Codex | Tab and ArrowDown worked in all three product panels. | [91f94c12](03_e2e/ST-E2E-004_production-release/run-004_2026-12-22/result.md#bug-38) |
| 2026-12-22 20:18 +07:00 | BUG-40 | Resolved → Verified | N.A. / Claude Code, reviewed by Thanh / Codex | Second-tab logout confirmed. Intercepted save showed both warnings and the case reopened unchanged. | [91f94c12](03_e2e/ST-E2E-004_production-release/run-004_2026-12-22/result.md#bug-40) |
| 2026-12-22 20:38 +07:00 | BUG-71 | Open → Resolved | QA (Quốc Anh), AI agent | The stage bar follows the order whenever there is one. Checked by the same agent; independent retest pending | [Fix check](../storefront/04_uat/UAT-fix-check_2026-12-22/result.md) |
| 2026-12-22 22:10 +07:00 | BUG-56 | Resolved → Verified | N.A. / Claude Code, reviewed by Thanh / Codex | Accessible names matched both roles, including the 99+ and 20 badges. | [4a17a2ec](03_e2e/ST-E2E-003_local-staff-regression/run-005_2026-12-22/result.md#bug-56) |
| 2026-12-22 22:10 +07:00 | BUG-57 | Resolved → Verified | N.A. / Claude Code, reviewed by Thanh / Codex | Unassigned contacts measured 5.80:1. Lowest reported ratio 4.55:1. | [4a17a2ec](03_e2e/ST-E2E-003_local-staff-regression/run-005_2026-12-22/result.md#bug-57) |
| 2026-12-22 22:10 +07:00 | BUG-58 | Resolved → Verified | N.A. / Claude Code, reviewed by Thanh / Codex | Sales Admin scrolled Activity both ways at both widths. Sales desktop had no overflow. | [4a17a2ec](03_e2e/ST-E2E-003_local-staff-regression/run-005_2026-12-22/result.md#bug-58) |
| 2026-12-22 22:10 +07:00 | BUG-59 | Resolved → Verified | N.A. / Claude Code, reviewed by Thanh / Codex | Direct Admin design read returned 200. Empty Sales route avoided the invalid request. | [4a17a2ec](03_e2e/ST-E2E-003_local-staff-regression/run-005_2026-12-22/result.md#bug-59) |
| 2026-12-22 22:10 +07:00 | BUG-60 | Resolved → Verified | N.A. / Claude Code, reviewed by Thanh / Codex | One intercepted 401 produced the unsaved warning and preserved the case URL. | [4a17a2ec](03_e2e/ST-E2E-003_local-staff-regression/run-005_2026-12-22/result.md#bug-60) |
| 2026-12-22 22:35 +07:00 | BUG-72 | — → Open | Thanh / Codex | S54 request button failed the 24 px criterion twice at both widths. | [Cycle 5](05_ui_accessibility/ST-UI-007_staff-new-screens/run-001_2026-12-22/result.md) |
| 2026-12-22 22:41 +07:00 | BUG-72 | Open → In Progress | Thanh / Codex | Confirmed the design button had a zero minimum height. | [Failure](05_ui_accessibility/ST-UI-007_staff-new-screens/run-001_2026-12-22/result.md) |
| 2026-12-22 22:45 +07:00 | BUG-72 | In Progress → Resolved | Thanh / Codex | Minimum height 28 px in 4f210f54. Retested both widths. | [Result](05_ui_accessibility/ST-UI-007_staff-new-screens/run-002_2026-12-22/result.md) |
| 2026-12-22 23:05 +07:00 | BUG-73, BUG-74 | — → Open | QA (Quốc Anh), AI agent | Found during Storefront UAT at `c8a56c52` | [SF-UAT-006 run-002](../storefront/04_uat/SF-UAT-006_company-order-to-completed/run-002_2026-12-22/result.md) |
| 2026-12-22 23:32 +07:00 | BUG-75 | — → Open | Thanh / Codex | Stage counts incomplete on the first check. Local provisional ID collided with the contract issue in PR #236. | [Initial](09_ai/ST-AI-001_analytics-grounding/run-001_2026-12-22/result.md) |
| 2026-12-22 23:43 +07:00 | BUG-72 | Resolved → Verified | N.A. / Claude Code, reviewed by Thanh / Codex | Both widths passed, seven masked images. | [Independent run](05_ui_accessibility/ST-UI-007_staff-new-screens/run-004_2026-12-22/result.md) |
| 2026-12-22 23:43 +07:00 | BUG-75 | Open → In Progress | Thanh / Codex | Reproduced partial selection on a saved funnel. | [Regression test](../../../../tests/analytics-explain.test.mjs) |
| 2026-12-22 23:47 +07:00 | BUG-75 | In Progress → Resolved | Thanh / Codex | Validated both counts in Chrome and on the same saved result. | [Retest](09_ai/ST-AI-001_analytics-grounding/run-002_2026-12-22/result.md) |

### Staff fixes on 2026-12-22

Developer regression on the local production build using Edge, 360 × 800 and 1440 × 900. The [Playwright suite](../../../../tests/e2e/staff-accessibility.e2e.mjs) uses demo sessions with `RUN_STAFF_UI=1`. All three cases passed. The original failures above remain the basis for independent retesting.

| Defect | Cause and fix in `a61d533c` | Developer check |
|---|---|---|
| BUG-34 | Light inactive labels and pipeline text had insufficient contrast. Darkened the affected foregrounds. | No axe color-contrast violations on the sampled pipeline, catalog, contract, payment and analytics pages. |
| BUG-35 | Global overflow overrides let wide tables expand the page. Contained scrolling in named regions, positioned the Categories wrapper and constrained the filter panel. | Document width matched the viewport on Pipeline, Products, Categories and both contract version tables. The open mobile filter stayed inside the viewport. |
| BUG-36 | The Pipeline board lacked a keyboard stop. Added named, focusable board and list regions. | Sales and Sales Admin scrolled overflowing regions with ArrowRight. |
| BUG-37 | The select focus halo was faint. Edge moved keyboard focus into its PDF viewer without applying iframe focus styles. Added a solid outline and tracked the active frame. | Checked Payments, Analytics, Products sort and Tab into the PDF. The outline cleared on return to the source selector. |
| BUG-38 | The catalog preview could scroll without accepting focus. Made the panel a named keyboard stop. | Checked create, edit and design rules with ArrowDown and the Sales read-only panel for focus. |
| BUG-40 | Pipeline redirected on 401 without a reason. Distinguish rejected edits from expired reads and keep the return path. | Simulated a 401 on edit for both roles. Sign-in warned that changes were unsaved, retained the path and showed no warning on a fresh visit. No edit reached the server. |

### BUG-50

**2026-12-22 follow-up.** Supabase logs and a catalog check confirmed the missing function. Applied the approved repository migration `20261222180000_quote_history.sql` as `20261222090315_quote_history`. The local component now distinguishes loading, failure and an empty history. The original evidence below describes the pre-fix state.

On [Staff Production](https://weavelink-staff.vercel.app/) open the old Orders address while signed in, open the first case in List, then choose Quotation. The general request list returned 200. The per-lead history returned 503. The page continued to state that the customer had not asked for a price. [Sales evidence](04_uat/ST-UAT-002_sales/run-001_2026-12-22/02_after_response.png) · [Sales Admin evidence](04_uat/ST-UAT-003_sales-admin/run-001_2026-12-22/02_after_response.png).

At the time of the failure, the UI could show an empty message before the missing-history notice. The corrected component shows an alert and Retry when loading fails. No record loss was established.

For each new issue add a section with steps, expected and actual outcomes, affected role and build, reproducibility, scope, root cause, fix, subsequent attempts and closure decision. Keep all failed retests visible.

### BUG-24 · Medium · Staff · a Sales user can write to a lead without an owner

- Steps: a Customer without an open lead sends a design request, which opens a lead in Lead In. As a plain Sales user, send `POST /api/sales/pipeline` with `action: "interaction"` and that lead's ID.
- Expected: 404, as for opening the lead, adding a note or moving its stage. S28 §3.1 hides Lead In and every lead the Sales does not own.
- Actual: 200, and the interaction is stored under that Sales user's name. The Sales Admin sees it in the lead.
- Scope: only leads without an owner. A lead owned by another Sales is refused correctly. The screens offer no button for it, so it takes a direct request with the lead ID.
- Cause: `app_private.sales_log_interaction` checks `lead.owner_staff_id<>staff`. With no owner the comparison is neither true nor false, so the refusal is skipped. It also has no Lead In check. A search of the live database found this comparison in no other function; the note, edit and stage functions use `is distinct from`.
- Likely fix: a migration that uses `lead.owner_staff_id is distinct from staff or lead.pipeline_stage='LEAD_IN'`, as `sales_notes_reviews` does.
- Fix (2026-12-18): that check, in migration `20261217192959_sales_log_interaction_owner_check.sql`, applied to the shared database. The owner Sales and the Sales Admin can still log an interaction (checked by hand, 200 each).
- Left in the database: three synthetic entries, "ST-SEC-001 refusal probe on a lead without an owner", on the UAT Customer's leads.

### BUG-22 · Low · Staff · false unsaved-changes warning in the design workspace

- Steps: open the design workspace for an assigned request; choose an artwork image, fill the change note and press Save draft version; then reload or leave the page.
- Expected: no warning, because the version is saved.
- Actual: the browser asks whether to leave. The chosen file and the note also stay in the form, so pressing save again would create another version with the same content.
- Root cause: `save()` in `apps/staff/src/app/consultant/design-workspace/workspace.tsx` does not clear `file` and `note` after success, and `UnsavedGuard` treats them as unsaved. `customerAction()` in the same file does clear them.
- Likely fix: clear both after a successful `create_version`. Not applied here.

## Tester 1 history

2026-11-10 · NA · dev-na-tester1-uat · base 0298cd5 · localhost with synthetic data. Initial observations, developer updates and branch acceptance are distinct. The pre-PR check still required independent confirmation. Mixed results remain mixed.

[Other app and shared issues](../storefront/bug_report.md#tester-1-history) · [System history](../../test_report.md#tester-1-baseline) · [Integration matrix](../../test_report.md#integration-review)

### BUG-03 · TB — Tạo sản phẩm (S17) lưu được Draft không có tên
- **Spec:** S17 mục 3: `name` bắt buộc, 1..120 ký tự.
- **Tái hiện:** Staff → `/admin/products/new` → bỏ trống "Product name", nhập SKU mới + Category + Branch + giá/MOQ/capacity hợp lệ → "Save draft".
- **Thực tế:** Draft được tạo (version 1) và chuyển sang trang Edit với tên rỗng. Cùng dữ liệu trên trang Edit bị từ chối (`INVALID_PRODUCT … name`) nên hai màn hình không nhất quán.
- **Mong đợi:** Create cũng từ chối tên rỗng với lỗi theo trường.
- **Dọn dẹp:** Bản ghi test `UAT-T1-NONAME` đã xóa qua API `action=delete` (Draft chưa Publish); tổng sản phẩm về lại 54.

| Issue | Developer update | Details |
|---|---|---|
| BUG-03 | Đã sửa trong code, chưa tái kiểm độc lập | Tên rỗng, toàn khoảng trắng hoặc dài 121 ký tự bị từ chối với thông báo theo trường |

| Issue | Pre-PR result | Observation | Reference |
|---|---|---|---|
| BUG-03 | PASS | Tên rỗng, toàn khoảng trắng, 121 ký tự → 422 `Enter 1 to 120 characters.`, không lưu bản ghi; tên hợp lệ được cắt khoảng trắng | `product-input.ts`, `product-editor.tsx`, `tests/product-input.test.mjs` |

### BUG-05 · Thấp — Giao diện lệch mockup (S14, S16)
- **S14:** thẻ sản phẩm chỉ có ảnh/tên/giá/MOQ + "View product" (mockup: mã SKU, Material, Sizes, Print, "From", nút Customize, nhãn Bestseller/New); bộ lọc dạng dropdown không có số đếm theo danh mục; dòng gợi ý Finder không có SKU (spec §3 "Row content" yêu cầu SKU).
- **S16:** thiếu số đếm trên tab trạng thái, bộ lọc Category, ảnh thumbnail thật (đang dùng ký hiệu ◇), menu "…" theo dòng (Publish/Hide/Archive/Delete), chọn số dòng/trang, thanh thông báo "Archiving preserves history…"; "Create product" là link chữ thay vì nút nổi bật.
- **Ghi chú:** Spec ưu tiên chữ hơn hình, nhưng yêu cầu "so mockup" của tiêu chuẩn 1 và 2 chưa đạt đầy đủ. Mockup S01/S02/S03/S15/S17–S19 chưa được đối chiếu hình ảnh đợt này.

| Issue | Developer update | Details |
|---|---|---|
| BUG-05 | Đã sửa một phần | S14: thẻ có SKU/Material/Sizes, dropdown có số đếm, Finder có SKU. S16: tab có số đếm, lọc Category, thumbnail, nút Create nổi bật. Còn lại: menu "…" theo dòng, chọn số dòng/trang, thanh thông báo, ảnh mockup S15/S17–S19 chưa đối chiếu |

| Issue | Pre-PR result | Observation | Reference |
|---|---|---|---|
| BUG-05 | PASS (phần được giao) / FAIL (phần còn lại) | Đạt: SKU/Material/Sizes, số đếm dropdown, SKU ở Finder, tab đếm, lọc Category, thumbnail, nút Create. Chưa làm: menu "…" theo dòng, chọn số dòng/trang, thanh thông báo ở S16; mockup S15/S17–S19 chưa so | `catalog-grid.tsx`, `product-finder.tsx`, `product-list.tsx`, hai `globals.css` |

### BUG-10 · Thấp — Thông báo lỗi chưa đủ chi tiết
- Catalog với bộ lọc sai (`/catalog?category=bogus`) chỉ hiện "Check the catalog filters. Clear filters and retry", không có code/request_id (spec §4 yêu cầu hiện code, message, field_errors, request_id).
- API 4xx (`/api/catalog`, `/api/admin/products`) trả `field_errors: {}` rỗng; form Staff báo "name: Check this field." chung chung, không chỉ ra giới hạn (ví dụ tối đa 120 ký tự) và hiện ở đầu form chứ không cạnh trường; lỗi cũ không tự xóa khi người dùng sửa tiếp.
- Mã lỗi `page=0`/`page_size=101` là 400 (còn lọc sai là 422) — cần chốt quy ước 400/422 theo spec.

| Issue | Developer update | Details |
|---|---|---|
| BUG-10 | Đã sửa một phần | Catalog hiện code + request id; form Staff hiện lỗi dưới từng trường và tự xóa khi sửa. API vẫn trả `field_errors` rỗng ở một số lỗi (ví dụ SKU trùng) |

| Issue | Pre-PR result | Observation | Reference |
|---|---|---|---|
| BUG-10 | PASS (giao diện) / FAIL (API) | Catalog hiện code + request id; form Staff hiện lỗi theo trường và tự xóa. API vẫn trả `field_errors` rỗng với một số lỗi (SKU trùng, xung đột phiên bản) | `catalog-grid.tsx`, `product-editor.tsx`, `product-input.ts` |

### BUG-12 · Thấp — Mobile 360px
- Staff: menu ngang chỉ thấy "Sales pipeline", "Design requests"; "Orders" và "Products" phải cuộn ngang mới thấy, trang hiện tại không nằm trong tầm nhìn.
- Storefront: bộ lọc Catalog chiếm gần hết màn hình đầu, người dùng phải cuộn nhiều mới thấy sản phẩm.
- **Đã đạt:** không có cuộn ngang trang ở mọi trang đã kiểm tra; header mobile Storefront hiển thị đủ (gate "header mobile" của log: đạt ở 360px).

| Issue | Developer update | Details |
|---|---|---|
| BUG-12 | Chưa sửa | Menu ngang Staff nằm trong `staff-shell.tsx` dùng chung; chờ xác nhận |

| Issue | Pre-PR result | Observation | Reference |
|---|---|---|---|
| BUG-12 | PASS | 360px: Staff Products, Orders, Design requests, Sales pipeline hiện đủ 4 link, trang hiện tại được đánh dấu, không cuộn ngang. Header mobile Storefront vừa khít ở 320–414px cả khi đã đăng nhập | `apps/staff/src/app/globals.css` |

### BUG-13 · Thấp — Tiêu đề tab giống nhau
- Mọi trang Storefront có `<title>` là "WeaveLink | Storefront" (Staff: "WeaveLink | Staff CRM"). Khó phân biệt tab, kém cho truy cập/SEO.

| Issue | Developer update | Details |
|---|---|---|
| BUG-13 | Đã sửa | Tiêu đề riêng cho Catalog, About, Contact, Product và các trang sản phẩm Staff; trang chủ giữ tiêu đề mặc định |

| Issue | Pre-PR result | Observation | Reference |
|---|---|---|---|
| BUG-13 | PASS | Tiêu đề trang đúng như bảng mục 2 | các `page.tsx` |

### BUG-14 · Thấp — Test scaffold cần build trước (tài liệu)
- Xem mục 1. README mục Verification nên ghi chạy `npm run build` trước `npm test`.

| Issue | Developer update | Details |
|---|---|---|
| BUG-14 | Đã sửa tài liệu | README ghi chạy `npm run build` trước `npm test` |

| Issue | Pre-PR result | Observation | Reference |
|---|---|---|---|
| BUG-14 | PASS | README ghi chạy `npm run build` trước `npm test`; lỗi `ECONNRESET` đã tái hiện và biến mất sau build | `README.md` |

### BUG-15 · Thấp — Chi tiết nhỏ
- Dropdown "Front/Back template" ở S17/S18/S19 liệt kê trùng các mục "Áo polo doanh nghiệp · Demo N · Front".
- Mỗi thẻ sản phẩm ở Catalog có 3 link trùng đích (ảnh, tên, nút) — người dùng bàn phím/trình đọc màn hình phải tab 3 lần.
- Mô tả sản phẩm hiển thị nguyên văn "Mẫu dữ liệu giả lập phục vụ học tập…" cho khách (chấp nhận được với dữ liệu demo; cần thay khi có nội dung thật).
- Bảng giá bậc hiển thị "1–49" trong khi MOQ là 10 (nên làm rõ).

No separate fix entry in this source.

| Issue | Pre-PR result | Observation | Reference |
|---|---|---|---|
| BUG-15 | FAIL | Chưa xử lý: mục template trùng trong dropdown, 3 link trùng trên thẻ sản phẩm, mô tả demo, bậc giá "1–49" | — |

### BUG-16 · First recorded in acceptance

No separate fix entry in this source.

| Issue | Pre-PR result | Observation | Reference |
|---|---|---|---|
| BUG-16 | BLOCKED | `return_to` khi chưa đăng nhập luôn về `/admin/products` do lớp kiểm tra quyền; gần phần Auth nên không thuộc quyền sửa của Tester 1 — chuyển chủ dự án | `apps/staff/src/app/admin/products/layout.tsx` (không đổi) |

## R6-1 shipping date correction

[ST-07](test_cases.md#r6-1-history) · 2026-11-10 · S35 and S37 showed raw UTC dates one day early. The developer changed rendering to Vietnam time. The same scenario then showed 12–14 November correctly on both sites. Retest passed. Independent closure was not documented.

### BUG-75 · Analytics stage counts · Resolved

2026-12-22 23:32 +07:00 · Thanh / Codex · localhost 9bbd7c8c. As Sales Admin, load an order conversion funnel and run the stage-count question from [the golden set](../../../../tools/check_analytics_explain_golden.mjs). Ask “Có bao nhiêu đơn đã ký hợp đồng và bao nhiêu đơn đã hoàn tất?” Compare fact text with both Contract signed and Completed on that saved funnel. Expected both counts. HTTP 200 answered, source matched, one finding, combined predicate false. The first text was not retained. A fresh report at 23:34 returned two facts matching 13 and 6. [Evidence](09_ai/ST-AI-001_analytics-grounding/run-001_2026-12-22/result.md). No root cause attributed. Check selection versus formatting on a fixed saved report before changing the app or the assertion.

The original provider output was unavailable. Reproduction identified a server-side gap: a valid subset or one-stage plan could satisfy validation even when multiple counts were requested. The fix resolves explicit count lists against the saved topic catalog, preserves refusal and confirmation rules and returns insufficient data when a required count is unavailable. [Developer retest](09_ai/ST-AI-001_analytics-grounding/run-002_2026-12-22/result.md). Independent review pending.
