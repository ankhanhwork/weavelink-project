# QA tracker · code-based testing

Owner: Quốc Anh (QA, sole tester). Follows the [test plan](test_plan.md); results live in the [system report](test_report.md) and the app registers. This file only tracks progress. Update the status and date when a step changes.

Legend: ✅ done · 🔄 in progress · ⬜ not started · ⏸ waiting on someone else

## Now · Cycle 5 preparation (2026-12-22)

Thanh / Codex started the [Staff subset](test_report.md#cycle-5-staff-local-checks) at `c29e8ba1`. Full-cycle QA ownership remains with the team. Order of work and prerequisites: [test plan §2.1](test_plan.md#21-cycle-5-the-next-run).

| # | Step | Status |
|---|---|---|
| C5-1 | Revise the test plan and registers for `dev` `4a17a2ec`; map `order-emails` to SYS-AUT-005 | ✅ 2026-12-22 on `dev-ak-test-plan-update` |
| C5-2 | Assign the tester; freeze the target SHA in the [system report](test_report.md) | 🔄 Staff target recorded 2026-12-22 |
| C5-3 | Update the outdated scripts ([plan §10](test_plan.md#10-known-gaps-and-outdated-scripts)) | ⬜ |
| C5-4 | Run the baseline, then the P0 money and access cases | 🔄 2026-12-22 baseline passed again at 9bbd7c8c (581/581). ST-SEC-003 passed with additional isolated fixtures. Shared money cases pending |
| C5-5 | Run the remaining new and rewritten cases; retest BUG-56 to BUG-60 and BUG-62 to BUG-71 | 🔄 2026-12-22 ST-INT-005/006 and ST-UI-007 passed. BUG-72 Verified. ST-AI-001 passed a focused developer retest (BUG-75 Resolved). ST-AI-002 passed with isolated browser contexts. ST-UI-005 awaits scope confirmation. [Staff follow-up](test_evidence/staff/test_report.md#staff-follow-up-on-9bbd7c8c) |
| C5-6 | Retest BUG-30 and BUG-44 against the owner's answers (spec-sync C-06); BUG-30 still has "30 pieces" text on Home (C-34) | ⬜ |
| C5-7 | UAT by members, final regression and release review | ⬜ |

## Cycle 4 plan (2026-12-21): interface and accessibility, reliability, AI

Assigned by the lead on 2026-12-21: evidence folders 05_ui_accessibility, 08_reliability and 09_ai. Target: `dev` `8e1c2d7` (after PR #148), branch `dev-qa-ui-reliability-ai`, local apps only. The Cycle 3 final regression on the current `dev` (risk R1 in the [release review](test_report.md#release-review)) is a separate task and is not part of this plan.

Method per folder, from [test plan §3](test_plan.md#method-and-evidence-matrix):
- **05:** compare each screen with its mockup in `docs/spec/screens/img` and with its screen contract at 360 px and 1440 px. Check the keyboard path, visible focus, labels, contrast and horizontal scrolling, with an automatic accessibility scan.
- **08:** cause failures on purpose on this machine (expired session, lost connection, failed upload, slow or failing server, AI service down). Check what the user sees and that nothing is lost or saved twice.
- **09:** check the AI answers against allowed facts, prices, sources, role and fallback. Run the checks without the AI service first; every call to the live service costs one n8n execution and some AI credit.

| # | Step | Folder | Needs | Done when | Status |
|---|---|---|---|---|---|
| C4-1 | Freeze Cycle 4 (target, scope, environment); reserve case IDs and write each case in the registers | all | — | Cycle 4 row in the [system report](test_report.md); cases listed below are in `test_cases.md` with requirement links | ✅ 2026-12-21: target `8e1c2d7`; 22 cases written (12 in the [Storefront register](test_evidence/storefront/test_cases.md), 9 new in the [Staff register](test_evidence/staff/test_cases.md), plus the existing SF-UI-001) |
| C4-2 | Typecheck, both builds and `npm test` on the target, as a sanity check before the manual work | — | C4-1 | Results recorded in the Cycle 4 manifest | ✅ 2026-12-21 at `8e1c2d7`: `npm ci`, typecheck, builds (Storefront 40/40, Staff 50/50, known file-tracing warning) and `npm test` 481/481 pass. Not a case run |
| C4-3 | Accessibility scanner: add `@axe-core/playwright` as a development dependency (downloads one npm package, changes `package.json` and the lock file) | 05 | Member approval, given 2026-12-21 | Scanner runs on one page | ✅ 2026-12-21: `@axe-core/playwright` 4.14.1 (with `axe-core` 4.14.1, MPL-2.0) added. [tools/ui_scan.mjs](../../tools/ui_scan.mjs) saves screenshots at 1440 and 360 px, axe findings (WCAG 2.0–2.2 A/AA), page-level horizontal scroll and a Tab walk with focus-indicator check. Trial on `/about` (guest) and `/orders` (demo Customer, 360 px) works; trial output not kept as evidence |
| C4-4 | SF-UI-001 (exists): S02 business-area cards. SF-UI-007: public pages S01–S03, S14, S15. SF-UI-003: sign-up, login and password pages S04–S07 | 05 | C4-3 | Run folders with screenshots at both widths, scan results and findings | ✅ 2026-12-21: SF-UI-007 and SF-UI-003 FAIL (BUG-25 to BUG-30); SF-UI-001 N/A, S02 removed by the owner (lead to confirm). BUG-30 needs an owner decision on contact details and the 30- versus 10-piece minimum. Run-001 of each was a test tool error |
| C4-5 | SF-UI-004: design tool and design requests S20, S24–S26. SF-UI-005: order path S30–S35, S38, S40. SF-UI-006: profile, password, notifications S11–S13 | 05 | C4-4 | As above, signed in as the demo Customer | ✅ 2026-12-21: all three FAIL (BUG-31 to BUG-33, BUG-29, BUG-25). One synthetic quote created, no order |
| C4-6 | ST-UI-006: Staff login S08–S10. ST-UI-002: pipeline, lead case and design workspace S27–S29. ST-UI-003: orders, contracts, payments, templates S36–S45 | 05 | C4-4 | As above, as Sales Admin and Sales | ✅ 2026-12-21: ST-UI-006 PASS; ST-UI-002 and ST-UI-003 FAIL (BUG-34 to BUG-37). Screenshots with customer data kept outside Git |
| C4-7 | ST-UI-004: products and design rules S16–S19, production planning S46, analytics S47. ST-UI-005: System Admin S48–S50 | 05 | C4-6; ST-UI-005 waits for the lead to say whether System Admin is in scope | As above | 🔄 2026-12-21: ST-UI-004 FAIL (BUG-38 new; BUG-34, 35, 37 also here). ⏸ ST-UI-005 waits for the lead |
| C4-8 | SF-REL-001: Customer session expires or is revoked during the order form and the design request form. ST-REL-001: the same for a Staff action on a lead and an order | 08 | C4-2 | Sent to sign-in with a clear message; no partial record; behaviour compared with MFG-01 session rules | ✅ 2026-12-21: both FAIL on the message only (BUG-39, BUG-40, Low); 401 and no data written in every case. Staff order part not run (no actionable order) |
| C4-9 | SF-REL-002: connection lost or server error while placing an order and submitting a design request. SF-REL-003: failed artwork and reference uploads (wrong type, too large, upload aborted) | 08 | C4-2 | Visible error, input kept where the spec requires, a retry creates exactly one record | ✅ 2026-12-21: both FAIL (BUG-41 to BUG-44); never a duplicate record. Test orders SO-2026-0127 and 0128 cancelled by the Sales Admin; two test requests cancelled |
| C4-10 | ST-REL-002: the pipeline's 15-second refresh fails or meets a version conflict while a form is open (PR 133) | 08 | C4-2 | Unsaved input kept; conflict reported instead of overwriting | ✅ 2026-12-21: PASS. Demo lead restored (version 37 → 39) |
| C4-11 | SYS-REL-001: AI services unreachable (local app started with the AI addresses pointing nowhere). Catalog, design tool and S47 keep working; the AI parts show a safe error (PRD §3) | 08, 09 | C4-2 | Each AI entry point checked on both apps, no AI cost | ✅ 2026-12-21: PASS. Launch configs `storefront-ai-down` and `staff-ai-down` added for reruns |
| C4-12 | n8n preflight: connect the n8n tool to `group-b-final`, read remaining trial days, executions and AI credit; put the new AI addresses and secret in this machine's `.env` | 09 | 2026-12-21: the member added the new secret; `.env` now points the four AI addresses to `group-b-final` (checked without printing values). Still needed: n8n connection for the budget check | Budget written below; this `.env` still points to `group-b-2`, which is no longer used | ✅ 2026-12-21, read in the n8n web app (no n8n tool in this session): trial 14 days left; 18/1000 executions used (18 production executions, 4 failed, all before Cycle 4); five WeaveLink workflows published and the synthetic try-on draft inactive, as in `integrations/n8n/README.md`. AI credit balance is not shown by n8n: **unknown**. Usage is measured from the execution counter before and after each AI case |
| C4-13 | SF-AI-001: replay the 34 P0 Copilot cases from the [AI history](test_evidence/storefront/test_cases.md#ai-history) with `tools/check_copilot_p0_live.mjs` (answer format, language, grounding, compare, scope, safety, access, errors) | 09 | C4-12 | Each P0 case has a verdict; about 30 executions | ✅ 2026-12-21: FAIL, 17/24 automated checks pass (BUG-45 to BUG-47); 11 UI-only P0 cases go to SF-AI-002. 21 n8n executions (18 → 39 of 1000) |
| C4-14 | SF-AI-002: AI Compare (SH-1), 2–3 Published products of one garment type, guest view, and policy answers that cite a verified Dony policy; unknown questions get the standard fallback | 09 | C4-12 | Verdicts recorded; about 10 executions | ✅ 2026-12-21: FAIL (BUG-48 new; BUG-45, BUG-47 again). 11 provider calls. **Copilot allowance in the app: 58/100 used on the current address, about 42 left for the whole team** |
| C4-15 | SF-AI-003: virtual try-on (SH-3) refuses without consent, uses a synthetic preset, keeps nothing after the session. SF-AI-004: background removal (SH-4) review, apply and cancel, placement unchanged | 09 | C4-12; image generations approved by the member 2026-12-21 | One image call each; images cost more credit than text | ⏸ Deferred 2026-12-21 by the member to save AI credit (n8n AI credit balance is unknown). SF-AI-003 and SF-AI-004 stay NOT RUN; their own app allowances (try-on 20, segmentation 50) are not the reason |
| C4-16 | ST-AI-001: S47 AI explanation uses only the saved report's figures, is limited to permitted roles and falls back safely; golden questions in `tools/check_analytics_explain_golden.mjs` | 09 | C4-12 | Verdicts recorded; about 10 executions | ⏸ Deferred 2026-12-21 by the member for the same reason. ST-AI-001 stays NOT RUN; the golden script `tools/check_analytics_explain_golden.mjs` is ready (about 10 executions) |
| C4-17 | Defects found in C4-4 to C4-16: report, and retest after any fix | all | Fixes by the team or on request | Each defect Verified or left open with a reason | ✅ 2026-12-21: 24 defects opened in Cycle 4, BUG-25 to BUG-48 (18 Storefront, 6 Staff; 10 Medium, 14 Low; none Critical or High). All Open: no fix has been made yet, so no retest. Summary in the [system report](test_report.md#cycle-4-update-c4-18). BUG-30 and BUG-44 need an owner decision |
| C4-18 | Update the app and system reports and the release review with Cycle 4 | all | C4-17 | Counts, gaps and risks refreshed | ✅ 2026-12-21: Cycle 4 counts, defects, risks and the recommendation added to the [system report](test_report.md#cycle-4-update-c4-18) and both app reports |

Budget for C4-13 to C4-16: at most about 60 n8n executions and two image generations, checked against the balance read in C4-12. Balance read 2026-12-21: 982 executions left, AI credit unknown, so each case starts with one call and stops if the provider refuses. Data: synthetic orders and requests on the demo Customer, cancelled at the end of each case; no Completed order and no account change.

## Storefront UAT (2026-12-22)

Branch `dev-qa-storefront-uat`, target `dev` `477efc14`, local apps. Results in the [Storefront report](test_evidence/storefront/test_report.md#storefront-uat-on-2026-12-22).

| # | Step | Status |
|---|---|---|
| UAT-1 | Write cases SF-UAT-002 to 007; typecheck, builds and `npm test` on the target | ✅ 2026-12-22: 554/554 tests, Storefront 53/53 and Staff 45/45 pages |
| UAT-2 | Run SF-UAT-001 and 003 to 007 | ✅ 2026-12-22: 4 PASS, 1 FAIL (BUG-65), 1 BLOCKED |
| UAT-3 | Finish SF-UAT-007: a member types 12 invented digits, places the order and cancels it at once | ✅ 2026-12-22: [run-002](test_evidence/storefront/04_uat/SF-UAT-007_individual-order-and-cancel/run-002_2026-12-22/result.md) PASS, SO-2026-0140 cancelled with nothing charged |
| UAT-4 | SF-UAT-002: sign-up and password reset with a real mailbox | ✅ 2026-12-22: [run-001](test_evidence/storefront/04_uat/SF-UAT-002_sign-up-and-password-reset/run-001_2026-12-22/result.md) PASS |
| UAT-9 | Rerun the cases that need no approval on the current build | ✅ 2026-12-22 at `c3ad2778`: SF-UAT-001, 003, 004, 005 PASS. SF-UAT-006 [run-002](test_evidence/storefront/04_uat/SF-UAT-006_company-order-to-completed/run-002_2026-12-22/result.md) PASS at `c8a56c52`, SO-2026-0141 Completed; opened BUG-73 and BUG-74 |
| UAT-5 | A member reviews the evidence and accepts or rejects each result | ✅ 2026-12-22 23:32: Quốc Anh accepted all seven Storefront results. The 6-person UAT (R10) is separate and still open |
| UAT-6 | Decision on BUG-61 (sample revision) | ✅ 2026-12-22: the Customer talks to Dony outside the website; closed, not a defect |
| UAT-7 | Fix and retest BUG-62 to BUG-71 | ✅ 2026-12-22 on `dev-qa-uat-fixes`: [fix check](test_evidence/storefront/04_uat/UAT-fix-check_2026-12-22/result.md), SF-UAT-005 run-002 PASS |
| UAT-8 | Merge the fixes; the reviewer confirms BUG-62 to BUG-71 | 🔄 merged into `dev` by PR #222 (2026-12-22); reviewer confirmation pending |

## Cycle 3 plan (2026-12-17, done)

Steps 1–21 below: when Cycle 3 was planned, 15 were done and 6 open. The open ones (14, 17–21) continue here in execution order. Cycle 3 is needed because `dev` moved from `7294951` to `1e977f7` with new order, price, sample, contract and design rules, so Cycle 2 results do not describe the current build.

| # | Step | Test plan row | Needs | Done when | Status |
|---|---|---|---|---|---|
| C3-1 | Freeze Cycle 3: target `1e977f7`, scope, environment; working branch from `dev` | B | Owner go-ahead | Cycle 3 row in the [system report](test_report.md) | ✅ 2026-12-17 |
| C3-2 | Map the 3 new test files: `design-spin-section` → SF-AUT-004, `order-options` and `sample-terms` → SYS-AUT-005 | C | C3-1 | `node tools/aut_cases.mjs --check` is valid | ✅ 2026-12-17: 85 files in 17 cases |
| C3-3 | Typecheck, build both apps, full suite, then each automated case (6 SF, 9 ST, 5 SYS) | C | C3-2 | 20 cases have a Cycle 3 run | ✅ 2026-12-17: all 20 PASS, 446/446 tests |
| C3-4 | Compare applied database migrations with the repository (read-only) | D/E | Supabase connection | Differences listed; order tests confirmed safe to run | ✅ 2026-12-17: one real gap, `sales_read_active_contract_templates`; it does not affect the order flow. See Open environment issues |
| C3-5 | Update SYS-INT-001 for the required `buyer_type`, then rerun it | D/E | C3-3 | New run recorded. Without the change it stops at 422 `INVALID_BUYER_TYPE`, a test error | ✅ 2026-12-17: PASS 15/15 |
| C3-6 | Rerun SF-INT-001, ST-INT-002, ST-INT-003 (no SQL needed), then SF-INT-002, ST-INT-001, ST-INT-004 (expected data from SQL) | D/E | C3-3; Supabase connection for the last three | 6 new runs. SF-INT-002 is expected to FAIL until BUG-17 is fixed | ✅ 2026-12-17: 5 PASS; SF-INT-002 FAIL 9/10 on BUG-17. ST-INT-003 corrected for the retired Qualified stage and rerun |
| C3-7 | SYS-INT-002 (was step 14): order flow up to the deposit. Covers the 10–499 quantity limits, sample required from 50 and optional below, a sample revision, and gates that cannot be skipped. Order ends Cancelled | E | C3-4 | Script and run recorded | ✅ 2026-12-17: run, FAIL 28/33. Four defects logged: BUG-18 and BUG-19 (High), BUG-20 and BUG-21 (Medium). Retest in C3-12 |
| C3-8 | SYS-E2E-002 (was step 17): design request in the browser, Customer → Staff → Customer | D/E | C3-5 | Script and run recorded | ✅ 2026-12-17: PASS 14/14 with screenshots. Two Low defects logged: BUG-22, BUG-23 |
| C3-9 | ST-SEC-001: two Sales users with different assigned cases; each sees only its own leads and orders. Also closes the own-order gap in ST-INT-004 | D | Owner approval, given 2026-12-18. The existing synthetic Sales `demo.user02` was used, so no account was created | P0 case has a result | ✅ 2026-12-18 at `97b68bb`: run, FAIL 21/22. The two Sales are fully separated; BUG-24 (Medium) logged. Retest in C3-12 |
| C3-10 | SYS-E2E-001 (was step 18): cancellation and refund across both sites | E | Owner approval, given 2026-12-18. Run on the UAT Customer, so the demo lead was not closed | P0 case has a result | ✅ 2026-12-18 at `97b68bb`: PASS 14/14 with screenshots and a database check |
| C3-11 | SYS-INT-003 (new): deposit → production → delivery → receipt → balance → Completed, then the same order in the S47 report. Also checks that cancellation is refused from InProduction | E | Owner approval, given 2026-12-18; BUG-18 and BUG-19 fixed first | [PRD §6](../prd.md) path covered; deposit plus balance equals the contract total and repeat payment settles once | ✅ 2026-12-18: every step passed. `SO-2026-0091` stays Completed (6,530,000 VND) |
| C3-12 | BUG-17 to BUG-24 (step 19): retest SF-INT-002, SYS-INT-002 and ST-SEC-001, then run catalog and order regression | F | Fixes on `dev` | BUG-17 to BUG-24 Verified | ✅ 2026-12-18: all eight verified. BUG-18, BUG-19 and BUG-22 on `dev`; BUG-17, 20, 21, 23 and 24 on `dev-qa-order-lead-guards` until merged |
| C3-13 | Final regression (step 20): all code-based cases on the release commit | F | Team confirms fixes are merged | Every case has a run on that commit | ✅ 2026-12-18 at `b68bc51`: 32/32 PASS. `SO-2026-0101` left Completed with owner approval |
| C3-14 | Results, gaps, risks and release recommendation (step 21) | I | C3-13 | Release review written in the system report | ✅ 2026-12-19: [release review](test_report.md#release-review). Classroom demo GO on conditions, real users NO-GO; decision pending with the lead. `dev` moved to `d09cd3c` after C3-13, so the final regression must be rerun on the release commit |

Not covered by the Cycle 3 plan: interface and accessibility (05), reliability (08), AI (09) and monitoring (10) cases. The lead assigned 05, 08 and 09 on 2026-12-21 (Cycle 4 above). Monitoring (10) is not part of the member's scope of work.

## Progress against the test plan (2026-12-19)

Rows of [test plan §2](test_plan.md). The checkboxes there belong to the lead.

| Row | Work | Status |
|---|---|---|
| Foundation | Documents, registers, folders | ✅ |
| A | Audit of historical evidence | ⬜ |
| B | Cycle manifest | ✅ Cycle 3 in the [system report](test_report.md) |
| C | Automated baseline and mapping | ✅ 20 cases, PASS at `b68bc51` |
| D | Functional, interface, permission checks and UAT | 🔄 functional and Sales permission checks done; interface and accessibility done in Cycle 4 except System Admin screens (ST-UI-005, waiting for the lead); Storefront UAT run 2026-12-22 (4 PASS, 1 FAIL, 1 BLOCKED, 1 not run), member acceptance pending |
| E | Shared order, cancellation and reporting scenarios | ✅ SYS-INT-001 to 003, SYS-E2E-001 and 002, ST-INT-001 |
| F | Defects and regression | ✅ 8 defects fixed and verified; final regression 32/32 at `b68bc51`. Fixes and retests were by the same member, so no independent retest |
| G | Performance (Thanh) | 🔄 load and stress runs recorded; the MFG-04 SC-006 staging check is open |
| H | Run capture and summaries | 🔄 scripts write each result; summaries are still updated by hand |
| I | Final report and recommendation | ✅ Recommendation written (C3-14) and updated with Cycle 4 (C4-18, 2026-12-21); the lead records the decision. Evidence audit (row A) still open |

## Phase 1 · Preparation (test plan rows B, C)

| # | Step | Status | Notes |
|---|---|---|---|
| 1 | Freeze Cycle 1: target commit, environment, scope, register owner, ID ranges | ✅ 2026-12-15 | Target `dev` `07b9a1b`; QA issues AUT/INT/E2E IDs, Thanh keeps PERF |
| 2 | Baseline: typecheck, build, full suite (SF-AUT-001, ST-AUT-001, SYS-AUT-001) | ✅ 2026-12-15 | SYS-AUT-001 run-001 FAIL kept (stale build), run-002 PASS |
| 3 | Map test files to requirement cases ([tools/aut_cases.mjs](../../tools/aut_cases.mjs)) | ✅ 2026-12-15 | 80 files → 16 cases, all PASS |
| 4 | Merge PR #96 into `dev` | ✅ 2026-12-16 | Merge commit `e773c5e`; mapping now 82 files → 17 cases |
| 5 | Rerun the automated cases on the new `dev` (ST-AUT-009 new, SF-AUT-003 extended) | ✅ 2026-12-16 | Cycle 2 at `7294951`: all automated cases PASS, 437/437 |

## Phase 2 · Integration (`02_integration`)

| # | Step | Status | Notes |
|---|---|---|---|
| 6 | SF-INT-001 customer session | ✅ 2026-12-15 | PASS 8/8 |
| 7 | ST-INT-001 S47 Overview totals | ✅ 2026-12-16 | PASS 8/8 against an independent SQL oracle |
| 8 | ST-INT-002 Sales sees only own leads | ✅ 2026-12-16 | run-003 PASS 12/12 incl. a temporarily assigned own lead |
| 9 | ST-INT-003 pipeline stage gates | ✅ 2026-12-15 | PASS 10/10 |
| 10 | SYS-INT-001 design request lifecycle | ✅ 2026-12-15 | run-002 PASS 14/14 |
| 11 | Merge PR #104 (integration) into `dev` | ✅ 2026-12-16 | Merged by the lead as `d8d1f71` |
| 12 | SF-INT-002 Storefront catalog (read-only) | ✅ 2026-12-16 | Run done: FAIL 9/10, found BUG-17 (price sort) |
| 13 | ST-INT-004 Staff order scope (read-only) | ✅ 2026-12-16 | PASS 10/10; own-order visibility not exercised |
| 14 | SYS-INT-002 order flow up to, not including, the deposit | ✅ 2026-12-17 (C3-7) | Owner decision 2026-12-16: stop before deposit; the order ends Cancelled and is kept. Paused 2026-12-16 for migrations missing from `dev`. 2026-12-17: most are now in `dev`; check the database first (C3-4) |

## Phase 3 · Browser E2E (`03_e2e`)

| # | Step | Status | Notes |
|---|---|---|---|
| 15 | Install Playwright and run a smoke check | ✅ 2026-12-16 | 1.65.2, Chromium only, smoke 2/2 |
| 16 | Commit and open a PR for Playwright | ✅ 2026-12-16 | PR #105 merged by the lead |
| 17 | SYS-E2E-002 design request journey (Customer → Staff → Customer) | ✅ 2026-12-17 (C3-8) | |
| 18 | SYS-E2E-001 cancellation and refund across both sites | ✅ 2026-12-18 (C3-10) | |

## Phase 4 · Defects and regression (row F)

| # | Step | Status | Notes |
|---|---|---|---|
| 19 | Log real failures as BUG, retest after the fix | ✅ 2026-12-18 (C3-12) | BUG-17 to BUG-24 logged, fixed and verified |
| 20 | When the team's fixes are merged, rerun all code-based cases on the new commit | ✅ 2026-12-18 (C3-13) | 32/32 PASS at `b68bc51` |

## Phase 5 · Summary (row I)

| # | Step | Status | Notes |
|---|---|---|---|
| 21 | Results, risks and release recommendation in the [system report](test_report.md) | ✅ 2026-12-19 (C3-14) | Exit criteria, 10 risks and a recommendation; reviewer and decision left for the lead |

## Open environment issues

- 2026-12-21 (C4-5), for the lead: the shared demo Customer account holds a person's name and phone number in its profile and last order details, and its saved design files are photos of printed documents. They may be real (AGENTS rule 3 asks for synthetic data only). Screenshots showing them are kept outside Git.

- 2026-12-16: the shared database is ahead of `dev` by 8 applied migrations, including `dony_design_orderable_current_product` (branch `dev-na-design-approval-fix`, unmerged), `moq10_max499_price_tiers`, `buyer_declaration_sample_rules`, `b2c_individual_buyer`, `individual_dony_design_service`, `lead_reclassify_in_lead_in`, `staff_design_fabric_colour_choice` and `staff_design_options_print_rules`. Tests on local `dev` code then mix two versions. Raise with the lead. Rechecked after PR #104 (`dev` `d8d1f71`): still 8 missing; only `dony_design_orderable_current_product` has an open PR (#98), the other 7 belong to no open PR.
- 2026-12-17 (C3-4, read-only check of `weavelink-database`): the migrations listed above are all covered by files in `dev` `1e977f7`. `staff_design_options_print_rules` has no file of its own, but the live function equals the one in `20261216120000_staff_design_fabric_colour_choice.sql` (comments and spacing aside). Every other December migration has a file with the same name; names were compared, and content only for `staff_design_options` and `orderable_product_version` (both match). **Still missing from the repository:** `sales_read_active_contract_templates` (2026-12-17), two policies that let Sales read Active contract templates. Its owner should commit the SQL. Three November migrations also have no file with the same name (`design_fee_acceptance_events_and_admin_notices`, `mfg06_order_counter_rls_policy`, `order_design_fee_allocation_null_guard`); not examined further.
- 2026-12-18: `sales_read_active_contract_templates` is now in the repository (`20261217100000`), which closes the gap above.
- 2026-12-18: the UAT Customer password in the local `.env` (`SUPABASE_UAT_CUSTOMER_PASSWORD`) no longer works. The scripts read the current one from the team demo guide `weavelink-guideline.md`.
- 2026-12-18, left by C3-9 and C3-10, all synthetic on the UAT Customer `customer@dony.com`: orders `SO-2026-0080` to `SO-2026-0086` Cancelled with every captured deposit refunded, four design requests Cancelled, three designs, and four leads (two Closed Lost, two Closed Won). This customer is now assigned to `demo.user02`. The demo lead is back with its owner at Assigned, version 24.
- 2026-12-18: migration `20261217191055_order_sample_fee_total` (BUG-18, BUG-19) is applied to the shared database; its file reaches `dev` with the fix branch. Also left by the retests, all synthetic: `SO-2026-0087` to `SO-2026-0090` Cancelled and two Delivered design requests on the demo Customer, and `SO-2026-0091` Completed on the UAT Customer.
- 2026-12-18: migration `20261217192959_sales_log_interaction_owner_check` (BUG-24) is applied to the shared database; its file reaches `dev` with branch `dev-qa-order-lead-guards`. Left by these retests, all synthetic: `SO-2026-0092` to `SO-2026-0096` Cancelled, and on the UAT Customer two more cancelled design requests and one open lead with `demo.user02`. The demo lead is back with its owner at Assigned, version 28.
- 2026-12-18 (C3-13), all synthetic: `SO-2026-0097` to `SO-2026-0103`; `SO-2026-0101` Completed (6,530,000 VND, now in December revenue twice with `SO-2026-0091`), the rest Cancelled with captured deposits refunded. Four design requests (one Delivered on the demo Customer). The demo lead is back with its owner at Assigned, version 32.
- 2026-12-22 (Storefront UAT), all synthetic on the UAT Customer: `SO-2026-0132` Completed (6,230,000 VND, in December revenue) with its lead Closed Won, one saved design, one Cancelled design request and two expired quotes.

## Not mine right now

- ⏸ Six-person UAT on a fixed environment (R10): the lead decides when.
- ⏸ Performance (`SF-PERF`): Thanh.
- ⏸ Row A historical evidence audit: later.
- Monitoring (10): outside the member's scope of work.
