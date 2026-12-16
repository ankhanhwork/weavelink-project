# QA tracker · code-based testing

Owner: Quốc Anh (QA, sole tester). Follows the [test plan](test_plan.md); results live in the [system report](test_report.md) and the app registers. This file only tracks progress. Update the status and date when a step changes.

Legend: ✅ done · 🔄 in progress · ⬜ not started · ⏸ waiting on someone else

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
| 14 | SYS-INT-002 order flow up to, not including, the deposit | ⏸ | Owner decision 2026-12-16: stop before deposit; the order ends Cancelled and is kept. Paused 2026-12-16: the shared database has 8 migrations that are not in `dev` (order rules such as MOQ/price tiers, buyer declaration, B2C buyer), so results would not match any commit. Resume when those branches are merged or the team confirms the database state |

## Phase 3 · Browser E2E (`03_e2e`)

| # | Step | Status | Notes |
|---|---|---|---|
| 15 | Install Playwright and run a smoke check | ✅ 2026-12-16 | 1.65.2, Chromium only, smoke 2/2 |
| 16 | Commit and open a PR for Playwright | ✅ 2026-12-16 | PR #105 merged by the lead |
| 17 | SYS-E2E-002 design request journey (Customer → Staff → Customer) | ⬜ | |
| 18 | SYS-E2E-001 cancellation and refund across both sites | ⬜ | Existing case in the Staff register |

## Phase 4 · Defects and regression (row F)

| # | Step | Status | Notes |
|---|---|---|---|
| 19 | Log real failures as BUG, retest after the fix | 🔄 | BUG-17 open (catalog API price sort, SF-INT-002). Earlier FAILs were test errors |
| 20 | When the team's fixes are merged, rerun all code-based cases on the new commit | ⬜ | |

## Phase 5 · Summary (row I)

| # | Step | Status | Notes |
|---|---|---|---|
| 21 | Results, risks and release recommendation in the [system report](test_report.md) | 🔄 | Results table updated after each run; recommendation not written |

## Open environment issues

- 2026-12-16: the shared database is ahead of `dev` by 8 applied migrations, including `dony_design_orderable_current_product` (branch `dev-na-design-approval-fix`, unmerged), `moq10_max499_price_tiers`, `buyer_declaration_sample_rules`, `b2c_individual_buyer`, `individual_dony_design_service`, `lead_reclassify_in_lead_in`, `staff_design_fabric_colour_choice` and `staff_design_options_print_rules`. Tests on local `dev` code then mix two versions. Raise with the lead. Rechecked after PR #104 (`dev` `d8d1f71`): still 8 missing; only `dony_design_orderable_current_product` has an open PR (#98), the other 7 belong to no open PR.

## Not mine right now

- ⏸ UAT: on hold at the lead's request until the current fixes are merged.
- ⏸ Performance (`SF-PERF`): Thanh.
- ⏸ Row A historical evidence audit, monitoring: later.
