# WeaveLink system test report

**Updated 22 December 2026, 23:35 (+07:00), by QA (Quốc Anh). Results are current to this date. Completed results are approved for the course submission. See the [approval scope](#release-review) and [user feedback](#exploratory-feedback-from-users).** Started on 2026-12-13 from documentation base 2d4ebd7d. Release recommendation written on 2026-12-19 (C3-14), updated on 2026-12-21 (C4-18) and reviewed on 2026-12-22. Historical observations below do not establish results on the current build.

[Execution plan](test_plan.md) · [Storefront report](test_evidence/storefront/test_report.md) · [Staff report](test_evidence/staff/test_report.md) · [Project history](../build/build-log.md)

## Cycle manifest

| Cycle | Lead and app owners | Target SHA and environment | Scope and fixtures | Dates and exclusions |
|---|---|---|---|---|
| Cycle 1 · local baseline | QA (Quốc Anh): sole tester and editor of the registers and reports. AI agent executes on request | `07b9a1b` (latest `dev` on 2026-12-15), local macOS, Node 24.21.0; no shared database or provider reachable | Automated baseline (typecheck, unit/boundary suite, builds) for both apps. No data fixtures | Started 2026-12-15. Excludes UI, UAT, performance (Thanh's `SF-PERF` runs stay on their own SHAs), Production Planning changes, real email and payment |
| Cycle 2 · local regression | QA (Quốc Anh); AI agent executes on request | `7294951` (`dev` on 2026-12-16), local macOS, Node 24.21.0; automated only, no database | Automated cases SF-AUT, ST-AUT, SYS-AUT (ST-AUT-009 new). Integration cases are not rerun yet | Started 2026-12-16. UAT on hold at the lead's request; integration paused where it depends on the drifted shared database |
| Cycle 3 · local regression | QA (Quốc Anh); AI agent executes on request | `1e977f7` (`dev` on 2026-12-17), local macOS, Node 24.21.0; automated cases without a database, integration and E2E on local apps with the shared class Supabase `weavelink-database` | All automated cases, the seven integration cases, then SYS-INT-002, SYS-E2E-002 and the approval-gated cases in the [QA tracker](qa-tracker.md). ST-SEC-001 and SYS-E2E-001 ran at `97b68bb` (2026-12-18) | Started 2026-12-17. Excludes UAT (on hold at the lead's request), performance (Thanh), real email and payment |
| Cycle 4 · interface, reliability, AI | QA (Quốc Anh), assigned by the lead 2026-12-21; AI agent executes on request | `8e1c2d7` (`dev` after PR #148), local macOS, Node 24.21.0, npm 11.19.0; local apps on the shared class Supabase `weavelink-database`; AI cases on n8n `group-b-final` | 05: SF-UI-001, SF-UI-003 to 007, ST-UI-002 to 006. 08: SF-REL-001 to 003, ST-REL-001, ST-REL-002, SYS-REL-001. 09: SF-AI-001 to 004, ST-AI-001. Synthetic data on the demo accounts, cancelled after each case. Plan and approvals in the [QA tracker](qa-tracker.md) | Started 2026-12-21. Sanity check on the target passes: typecheck, builds (Storefront 40/40 pages, Staff 50/50 with the known file-tracing warning), `npm test` 481/481. Excludes UAT, performance (Thanh), monitoring, real email and payment. Run 2026-12-21: 17 of 22 cases executed. ST-UI-005 waits for the lead; SF-AI-003, SF-AI-004 and ST-AI-001 deferred by the member to save AI credit; n8n `group-b-final` used 18 → 39 executions during SF-AI-001, plus 11 Copilot calls in SF-AI-002 |
| Cycle 5 · Staff local checks | Thanh / Codex (developer run) | `c29e8ba178c0812dbbb9a83244e848176f3ca592` · 2026-12-22 22:18 +07:00 · localhost | [Revision 2](test_plan.md#21-cycle-5-the-next-run). Baseline, Staff role checks, ST-UAT-001–005 and ST-UI-007 on synthetic demo data. | [Staff results](#cycle-5-staff-local-checks) · 9 PASS, 1 FAIL, 1 BLOCKED across 11 selected IDs. |
| Cycle 5 · Staff follow-up | Thanh / Codex (developer run) | `9bbd7c8ceb890073ced1d596636ab015eee3cd0a` · 2026-12-22 23:15 +07:00 · localhost | Staff UAT after PRs #228–232, mapped baseline and open Staff checks under [§2.1](test_plan.md#21-cycle-5-the-next-run). | 27 PASS, 1 FAIL (BUG-75), 2 BLOCKED. [Evidence](test_evidence/staff/test_report.md#staff-follow-up-on-9bbd7c8c). |

## Current results

**Latest result of every case, 22 December 2026.** Counted from both case registers, 110 case IDs. The cases ran on different commits, so this table shows the state of the test work. It is not a regression of one build.

| Scope | Applicable | Pass | Fail | Blocked | Not run | N/A | Pass rate | Execution coverage |
|---|---|---|---|---|---|---|---|---|
| Storefront | 44 | 24 | 10 | 0 | 10 | 1 | 24/34 = 71% | 34/44 = 77% |
| Staff | 41 | 36 | 0 | 1 | 4 | 0 | 36/36 = 100% | 36/41 = 88% |
| Shared SYS | 24 | 11 | 0 | 0 | 13 | 0 | 11/11 = 100% | 11/24 = 46% |
| **Total** | **109** | **71** | **10** | **1** | **27** | **1** | **71/81 = 88%** | **81/109 = 74%** |

- **Latest development CI:** typecheck, both builds and 581/581 automated tests pass on `dev` `1c055ba2` ([GitHub Actions](https://github.com/ankhanhwork/weavelink-project/actions/runs/51111394961)).
- **Latest verified release-branch CI:** typecheck, both builds and 581/581 automated tests pass on `main` `5f20dfd6` ([GitHub Actions](https://github.com/ankhanhwork/weavelink-project/actions/runs/51108300082)).
- **Earlier evidence-folder run:** 562/562 tests in 98 files, typecheck and both builds pass at `c29e8ba1` ([run-007](test_evidence/staff/01_automated/SYS-AUT-001_repository-test-suite/run-007_2026-12-22/result.md)).
- **Storefront UAT:** 7/7 pass on their latest run and are accepted by Quốc Anh (QA). **Staff UAT:** 5/5 pass in the developer run, independent acceptance pending.
- **The 10 failures** are Cycle 4 results at `8e1c2d7` for the interface (5), reliability (3) and AI (2) of the Storefront. They have not been rerun.
- **P0 cases without a pass:** SF-REL-002 fails, ST-SEC-003 is blocked, and nine are not run: SF-INT-003, SF-SEC-002, SYS-INT-002 to 005 and SYS-E2E-001 to 003.

### Cycle 3 and Cycle 4 tables

Cycle 3 at `b68bc51`, 18 December:

| Scope | Applicable | Pass | Fail | Blocked | Not run | Attempts | Pass rate | Execution coverage |
|---|---|---|---|---|---|---|---|---|
| Storefront | 8 | 8 | 0 | 0 | 0 | 17 | 8/8 = 100% | 8/8 = 100% |
| Staff | 14 | 14 | 0 | 0 | 0 | 33 | 14/14 = 100% | 14/14 = 100% |
| Shared SYS | 10 | 10 | 0 | 0 | 0 | 28 | 10/10 = 100% | 10/10 = 100% |

**Final regression (C3-13), 2026-12-18, `dev` `b68bc51` (after PR 125): all 32 cases pass on that one commit.** That is 20 automated cases (457/457 tests), 9 integration cases, ST-SEC-001 and the two browser journeys. Every Cycle 3 defect, BUG-17 to BUG-24, is verified. The run wrote synthetic data to the shared class database: `SO-2026-0097` to `SO-2026-0103`, of which `SO-2026-0101` stays Completed (6,530,000 VND, owner approval), and the rest are Cancelled with every captured deposit refunded. Attempts include the earlier runs listed below.

**Cycle 4 (interface and accessibility, reliability, AI), run on 2026-12-21, target `8e1c2d7`.** Counted separately from the Cycle 3 table above, which stays at `b68bc51`. 2026-12-21: SF-UI-007 (public pages and catalogue) and SF-UI-003 (sign-up, sign-in, password pages) FAIL on six new defects, [BUG-25 to BUG-30](test_evidence/storefront/bug_report.md): four accessibility findings (brand link name, product ratings not announced, hidden sticky bar in the Tab order, AI panel not taking focus), floating buttons over the product action at 360 px, and contact details and a 30-piece minimum on Contact and Home that differ from the configured details and the 10-piece rule (owner decision needed). No page scrolls sideways, contrast and target sizes pass, and every control has a visible focus. SF-UI-001 is N/A pending lead review: the owner removed S02 on 2026-12-20. Later the same night SF-UI-004 to 006 (design tool and requests, order path, profile) FAIL on BUG-31 to BUG-33 (design tool resize handles, a small link on S33, order steps not keyboard-scrollable) and BUG-25; the order form's error handling passes. Staff: ST-UI-006 (sign-in pages) PASS; ST-UI-002 (pipeline, cases, design workspace) and ST-UI-003 (orders, contracts, payments, templates) FAIL on [BUG-34 to BUG-37](test_evidence/staff/bug_report.md): low contrast, pages that scroll sideways at 360 px, a Sales board without keyboard scrolling, and faint focus on two controls. ST-UI-004 (products, design rules, production planning, analytics) FAIL on BUG-38 (product editor side panel without keyboard scrolling) and the same contrast, overflow and focus faults; the S47 charts have a data table. Folder 05 is done except ST-UI-005, which waits for the lead. Reliability (08): when a session ends mid-form, both apps refuse the submit with 401 and write nothing, but neither shows a clear way back: SF-REL-001 and ST-REL-001 FAIL on BUG-39 and BUG-40 (Low). Later, SF-REL-002 and SF-REL-003 (connection drops, server errors, retries, double clicks, bad uploads) FAIL on BUG-41 to BUG-44: no duplicate order or request was ever created, but a lost order answer leads to a misleading retry message (BUG-42, Medium) and the Customer cannot cancel a free order made from a design request (BUG-44, Medium). ST-REL-002 PASS: on the Staff case page, failed refreshes keep unsaved input and a colleague's change gives a version conflict instead of an overwrite. SYS-REL-001 PASS: with every AI service unreachable, each AI entry point gives a safe message and the Must path keeps working. Folder 08 is complete. AI (09): n8n `group-b-final` had 14 trial days and 982 executions left; AI credit is not shown. SF-AI-001 (Copilot P0 replay) FAIL: 17 of 24 automated checks pass, including fallbacks, injection and sensitive-data refusals; a price-tier question goes to the policy lane (BUG-45), internal field names appear in answers (BUG-46) and some questions get 503 (BUG-47). SF-AI-002 (comparison and policy in the browser) FAIL: gating, one-type selection, the comparison and cited policy answers work, but the product pinned on S15 is lost after sign-in (BUG-48). The app caps Copilot calls per webhook address at 100 in the shared database; 58 are used, so about 42 remain for the team. Of 22 Cycle 4 cases: 3 PASS, 14 FAIL, 1 N/A, 4 not run.

**Cycle 4 counts at `8e1c2d7` (2026-12-21).** Counted apart from Cycle 3. N/A cases are left out of Applicable.

| Scope | Applicable | Pass | Fail | Blocked | Not run | N/A | Pass rate | Execution coverage |
|---|---|---|---|---|---|---|---|---|
| Storefront (SF-UI, SF-REL, SF-AI) | 12 | 0 | 10 | 0 | 2 | 1 | 0/10 = 0% | 10/12 = 83% |
| Staff (ST-UI, ST-REL, ST-AI) | 8 | 2 | 4 | 0 | 2 | 0 | 2/6 = 33% | 6/8 = 75% |
| Shared SYS (SYS-REL-001) | 1 | 1 | 0 | 0 | 0 | 0 | 1/1 = 100% | 1/1 = 100% |

Not run: ST-UI-005 (System Admin screens, waiting for the lead) and SF-AI-003, SF-AI-004, ST-AI-001 (deferred by the member on 2026-12-21 to save AI credit). N/A: SF-UI-001 (S02 removed by the owner; lead review pending).

How the cycle got there. The table first described Cycle 3 at `1e977f7`: the 20 automated cases ran there (446/446 tests, 85 files). All seven integration cases were rerun there the same day: six pass and SF-INT-002 fails on the open defect [BUG-17](test_evidence/storefront/bug_report.md). ST-INT-003 ran twice because its skip step used a retired stage. The new SYS-INT-002 runs the order flow up to the deposit and fails on four new defects, [BUG-18 to BUG-21](test_evidence/storefront/bug_report.md): BUG-18 and BUG-19 (High) block sample revisions and orders with a paid sample. The browser journey SYS-E2E-002 (design request from submission to approved design) passes; it also showed two Low defects, BUG-22 and BUG-23. On 2026-12-18 two P0 cases ran at a later `dev`, `97b68bb`, so the table mixes two commits until the final regression (C3-13). SYS-E2E-001 passes: a paid deposit is refunded in full after cancellation, including a deposit that arrives late. ST-SEC-001 shows that two Sales users cannot see or change each other's customer, but fails on [BUG-24](test_evidence/staff/bug_report.md): a Sales can log an interaction on a lead without an owner. The same day, on branch `dev-qa-sample-fee-fix` over `d1f27fe`, BUG-18 and BUG-19 were fixed and verified, BUG-22 was verified, and SYS-INT-003 took an order with a paid sample and a revision to Completed: deposit plus balance equals the contract total, and S47 revenue and cash grew by exactly that amount. Later that day, on branch `dev-qa-order-lead-guards` over `335d9c0`, BUG-20, BUG-21 and BUG-24 were fixed, and SYS-INT-002 (33/33) and ST-SEC-001 (22/22) passed in full. Then BUG-17 and BUG-23 were fixed on the same branch and SF-INT-002 passed, so every case in this cycle has passed at least once. These passes are spread over several commits; the final regression (C3-13) reruns them on one. Full coverage here means the cases scoped so far; UAT, interface, reliability, AI and monitoring cases are outside this cycle.

Cycle 1 counts only the automated cases at `07b9a1b`: the typecheck/build gates SF-AUT-001 and ST-AUT-001, the whole-suite gate SYS-AUT-001, and 16 requirement cases mapping all 80 test files (409 tests) through [tools/aut_cases.mjs](../../tools/aut_cases.mjs). Integration cases (02_integration) joined the cycle on 2026-12-15: SF-INT-001, ST-INT-001–003 and SYS-INT-001, scripts in [tests/integration/](../../tests/integration/). They run on local apps backed by the shared class Supabase and record what they write. ST-INT-002 was BLOCKED on 2026-12-15 (UAT Sales password out of date) and passed on retest 2026-12-16; ST-INT-001 passed on 2026-12-16 against an independent read-only SQL oracle. Other starter cases stay outside this cycle until scoped. SYS-AUT-001 run-001 failed on a stale build artifact (test fixture error) and passed on retest; both runs are kept. Automated requirement coverage, module level: 12/12 modules (MFG-01 to MFG-12) have at least one passing automated case. This is unit and boundary coverage, not acceptance: screens still need integration, E2E and UAT cases. Exclude SYS from individual totals. Report requirement coverage separately. Refresh this table for each target. Append a snapshot below before switching builds.

## Cycle 5 Staff local checks

**Later Staff evidence** · [Current Staff results](test_evidence/staff/test_report.md#staff-uat-on-2026-12-22). BUG-72 Verified. BUG-75 Resolved after a targeted developer retest. The remaining role and chat fixtures passed in isolation. Preserve all earlier snapshots.

**9bbd7c8c · 22 December 2026 · 23:15–23:35 UTC+7.** Developer regression on localhost. 30 selected IDs, 27 PASS, 1 FAIL, 2 BLOCKED. Pass rate 27/28 (96.4%). Execution coverage 28/30 (93.3%). The 20 automated IDs include both builds, the repository suite and its 17 mapped groups. These are overlapping gates, not extra tests. 581/581 tests passed once counted by test. No release decision. [Staff follow-up](test_evidence/staff/test_report.md#staff-follow-up-on-9bbd7c8c). All five Staff developer UAT cases passed. BUG-75 open. ST-SEC-003 and ST-AI-002 blocked. BUG-72 still needs independent review.

### Earlier target c29e8ba1

22 December 2026 · 22:18–22:36 UTC+7 · Thanh / Codex. **5/5 Staff UAT journeys passed in developer regression** at `c29e8ba1`. This is separate from independent member acceptance. ST-INT-006 matched all four reference balances. ST-UI-007 failed at both widths on the S54 design request button (BUG-72). ST-SEC-003 has partial read evidence only. The full matrix requires additional fixtures.

11 selected case IDs, 11 run records including retries within each procedure. 9 PASS, 1 FAIL, 1 BLOCKED. Pass rate 9/10 (90%). Execution coverage 10/11 (90.9%). These counts include the three baseline gates once. No current-build results inferred for other cases. One new defect, no closures. No release decision.

[SF-AUT-001](test_evidence/storefront/01_automated/SF-AUT-001_storefront-typecheck-build/run-006_2026-12-22/result.md) · [ST-AUT-001](test_evidence/staff/01_automated/ST-AUT-001_staff-typecheck-build/run-006_2026-12-22/result.md) · [SYS-AUT-001](test_evidence/staff/01_automated/SYS-AUT-001_repository-test-suite/run-007_2026-12-22/result.md) · [ST-UI-007](test_evidence/staff/05_ui_accessibility/ST-UI-007_staff-new-screens/run-001_2026-12-22/result.md) · [ST-INT-006](test_evidence/staff/02_integration/ST-INT-006_customer-totals/run-001_2026-12-22/result.md) · [ST-SEC-003](test_evidence/staff/06_security/ST-SEC-003_staff-role-matrix/run-001_2026-12-22/result.md) · [ST-UAT-001](test_evidence/staff/04_uat/ST-UAT-001_staff-orders-login/run-002_2026-12-22/result.md) · [ST-UAT-002](test_evidence/staff/04_uat/ST-UAT-002_sales/run-002_2026-12-22/result.md) · [ST-UAT-003](test_evidence/staff/04_uat/ST-UAT-003_sales-admin/run-002_2026-12-22/result.md) · [ST-UAT-004](test_evidence/staff/04_uat/ST-UAT-004_system-admin/run-002_2026-12-22/result.md) · [ST-UAT-005](test_evidence/staff/04_uat/ST-UAT-005_quote-history/run-004_2026-12-22/result.md)

Local build with shared synthetic data (seed source 388c304d, live snapshot unknown). S08 returned 429 on the first retry. Waited for the limit to expire, then confirmed sign-out by 401 after each role. No business mutations, real email, n8n or paid AI. Earlier independent results at 4a17a2ec remain historical.

**Later build · 4f210f54.** [ST-UI-007 retest](test_evidence/staff/05_ui_accessibility/ST-UI-007_staff-new-screens/run-002_2026-12-22/result.md) passed. BUG-72 is Resolved pending independent review. The c29e8ba1 counts above remain frozen.

## Plan revision 2 (2026-12-22)

The plan and both case registers now describe `dev` `4a17a2ec`. The original planning counts below predate the [Staff run](#cycle-5-staff-local-checks).

- **Registers:** 110 case IDs. 21 are new (Storefront 7, Staff 5, shared 9). SYS-INT-002, SYS-INT-003, SYS-E2E-001, SYS-E2E-002 and ST-UI-005 are rewritten and back to NOT RUN. 31 cases are NOT RUN in total.
- **Outdated scripts:** four integration and browser scripts follow retired rules and must be updated before they run ([plan §10](test_plan.md#10-known-gaps-and-outdated-scripts)).
- **Test mapping:** `order-emails.test.mjs` added to SYS-AUT-005; `node tools/aut_cases.mjs --check` is valid (98 files, 17 cases).
- **Observation, outside the counts:** on `4a17a2ec` (local, 2026-12-22) typecheck and both builds passed and `npm test` passed 562/562. No run folder was saved.

## Exploratory feedback from users

A team member compiled the feedback below. The project owner confirmed that U1–U29 are actual participants and that the timings and ease-of-use scores are their recorded results. U30 is paraphrased lecturer feedback. Vietnamese feedback is reproduced as supplied. Session dates and the tested build SHA were not supplied.

Times are in minutes and seconds. A dash indicates that a task did not apply or no result was recorded.

| Participant | Find a shirt | Design and save | Create a demo order | Original Vietnamese feedback | English translation | Ease of use |
|---|---|---|---|---|---|:---:|
| **U1** | Unaided · 2:25 | Unaided · 3:30 | With a hint · 3:55 | Tìm áo trên điện thoại hơi lâu ông ạ. Tưởng có mỗi mấy ô lọc đấy, ai biết còn vuốt sang trái được nữa đâu :)) | Finding a shirt on my phone took a while. I thought those were all the filters. How was I supposed to know I could swipe left for more? :)) | 3/5 |
| **U2** | Unaided · 1:45 | Unaided · 3:20 | Unaided · 2:40 | Anh ơi em chọn áo trắng mà đăng nhập xong nó thành áo đen mất rồi =))) Kéo logo lên gần cổ thì cả trang cứ nhảy lên nhảy xuống. Em muốn thử phối cổ xanh với thêm hình ở tay áo nữa, có chỉnh được không anh? | I picked a white shirt, but it turned black after I signed in =))) Dragging the logo near the collar made the whole page jump. Can I try a blue collar and add artwork to the sleeve too? | 4/5 |
| **U3** | Unaided · 2:40 | With a hint · 4:25 | — | Mở một lần xem được cả hai mặt áo thế này tiện đấy con ạ. | It's handy that I can see both sides of the shirt in one view, dear. | 4/5 |
| **U4** | Unaided · 1:05 | Unaided · 2:50 | — | Chị ới, in tên lớp lên tay áo thì bấm đâu thế? Em xoay mãi vẫn chỉ chọn được mặt trước với mặt sau thôi. | Hey, where do I click to print our class name on the sleeve? I've been rotating it and can still choose only the front and back. | 4/5 |
| **U5** | Unaided · 1:25 | Unaided · 4:45 | — | Anh xem con thỏ em vừa cho lên áo này, xóa nền xong nó mất một tai 😭 May mà lấy cái cọ tô lại được. | Look at the rabbit I put on the shirt. It lost an ear when I removed the background 😭 Luckily I could paint it back with the brush. | 4/5 |
| **U6** | Unaided · 1:15 | Used design service · 2:40 | Unaided · 2:55 | Em hỏi thử Dony AI xem áo CLB thì chọn vải gì, thấy tư vấn dễ hiểu phết. Còn nếu nhờ Dony thiết kế thì mình thích nhắn Zalo hơn. Có khi chỉ muốn bảo dịch cái logo sang trái tí thôi ấy. Chốt xong để bản cuối trên web cho mình xem lại là tiện rồi. | I asked Dony AI what fabric to choose for club shirts and found the advice easy to understand. I'd rather message Dony on Zalo for design work. Sometimes I just want the logo moved slightly to the left. Once we agree, it's convenient to have the final design on the site so I can review it. | 5/5 |
| **U7** | Unaided · 1:20 | Unaided · 2:05 | Unaided · 3:25 | Mình thử đổi từ 49 lên 50 áo thì thấy giá mỗi cái giảm. Lúc đấy mới để ý ở trên có bảng giá theo số lượng :)) Cho cái bảng đấy gần chỗ nhập số áo hơn được không nhỉ? | I changed the quantity from 49 to 50 shirts and saw the unit price drop. That's when I spotted the quantity pricing table above :)) Could you put it closer to the quantity field? | 4/5 |
| **U8** · Sales | — | — | — | Ê bà, cái bảng kéo thả thích phết =))) Mà nãy t tìm được mẫu áo rồi lại phải mò xem báo giá ở đâu. Bà để cả hai trong hồ sơ khách luôn đi. À lúc kéo sang cột mới mà thiếu số lượng thì cho t điền luôn ở đấy với. | Hey, the drag-and-drop board is pretty fun =))) But once I found the shirt design, I had to hunt for the quote. Please put both in the customer case. And if the quantity is missing when I drag a card to a new column, let me enter it right there. | 4/5 |
| **U9** | Unaided · 2:15 | Used design service · 3:10 | Unaided · 3:50 | Cái dòng ngay cạnh mã đơn cháu cho chữ thưa ra một tí nhé. Chú xem trên điện thoại, mấy chữ cứ dính vào nhau, phải phóng to lên mới đọc được. | Could you space out the letters next to the order number? They run together on my phone, so I have to zoom in to read them. | 3/5 |
| **U10** | Unaided · 1:20 | Unaided · 2:10 | Unaided · 2:35 | Ê cái áo xoay xoay đầu trang đẹp phết, mỗi tội thi thoảng hơi khựng. Mấy đường chỉ bên dưới bớt đi tí được không, t nhìn hơi hoa mắt =))) | The spinning shirt on the homepage looks great, but it stutters sometimes. Could you tone down the stitching lines underneath? They make my eyes swim a bit =))) | 4/5 |
| **U11** | Unaided · 2:05 | With a hint · 4:15 | Unaided · 3:10 | Bà ơi có cách nào xóa nền ngay trên này không, t cho logo lên áo đen nó ra nguyên ô trắng 😭 | Hey, can I remove the background right here? I put my logo on a black shirt and got a big white square 😭 | 3/5 |
| **U12** | Unaided · 1:10 | Unaided · 2:55 | Unaided · 3:05 | Chị Hải Minh ơi, em để tiếng Anh rồi mà bấm vào cái chuông vẫn ra toàn tiếng Việt này :v | Hey Hải Minh, I switched to English, but when I clicked the bell everything was still in Vietnamese :v | 4/5 |
| **U13** | Unaided · 1:10 | Unaided · 3:40 | Unaided · 2:50 | T lấy thử cái ảnh đại diện của đội làm logo, để bé thì nét căng mà kéo to ra mờ luôn. Ông cho web báo ảnh cỡ này có in được không đi, chứ t nhìn chịu. | I tried using our team's profile picture as a logo. It was sharp when small but blurry when I enlarged it. Can the site tell me whether it can be printed at that size? I can't tell just by looking. | 4/5 |
| **U14** | Unaided · 1:50 | — | With a hint · 4:35 | Ngọc Anh ơi, cái tổng ở dưới đã tính tiền áo mẫu chưa em nhỉ? Chị nhìn thấy tiền mẫu ghi riêng một dòng lại tưởng phải cộng thêm lần nữa ấy. | Hey Ngọc Anh, does the total at the bottom already include the sample shirt? Seeing the sample listed separately made me think I had to add it again. | 3/5 |
| **U15** | Unaided · 2:20 | With a hint · 4:05 | Unaided · 3:30 | Mẹ thích cái chỗ bấm xem hợp đồng nó mở ra trang riêng ấy. Mẹ để cạnh cái đơn vừa điền thử, nhìn sang là biết mỗi cỡ bao nhiêu cái, khỏi phải nhớ. | I like that the contract opens on a separate page. I put it next to the order I'd just filled in and could see how many of each size there were without having to remember. | 4/5 |
| **U16** | Unaided · 1:15 | Unaided · 4:10 | Unaided · 2:45 | Sao lúc căn logo ở ngực trái mà xoay sang 3D lại thấy sát nách thế nhỉ? | Why is the logo so close to the armpit in 3D when I placed it on the left chest? | 3/5 |
| **U17** | Unaided · 1:55 | With a hint · 4:20 | — | Nãy em bấm gửi mấy lần tưởng nút hỏng. Kéo lên mới thấy ô số điện thoại bị thanh trên cùng che mất. Điền xong nó lại bảo thiếu email nữa, anh cho hiện cả hai một lượt đi ạ. | I clicked Submit several times and thought the button was broken. When I scrolled up, I saw the top bar covering the phone field. After I filled that in, it said the email was missing too. Could you show both at once? | 3/5 |
| **U18** · Sales Admin | — | — | — | Hải Minh ơi, tôi mới thử đến bước đặt cọc mà sao trên bảng đã hiện Completed rồi nhỉ? Nhìn thế tôi cứ tưởng xong cả đơn rồi đấy. Còn vụ ghép lô bà để bên nhân viên làm thôi, tôi mà mua thì tôi chỉ quan tâm hết bao nhiêu với bao giờ có áo. | Hey Hải Minh, I'd only reached the deposit step, so why did the board already say Completed? I thought the whole order was finished. I'd leave batch merging to staff. As a buyer, I only care how much it costs and when I'll get the shirts. | 3/5 |
| **U19** | Unaided · 1:05 | Unaided · 2:15 | — | Anh Quốc Anh ơi, gõ tên lớp thẳng lên áo được luôn à =)) Em vừa mở Canva xong. | Hey Quốc Anh, I can type our class name right on the shirt? =)) I'd just opened Canva. | 5/5 |
| **U20** | Unaided · 1:40 | Unaided · 2:35 | Unaided · 2:20 | Tớ hỏi thử “đi phát nước ngoài trời cả ngày thì mặc áo nào” mà nó gợi ý trúng ý luôn, hay thật đấy. Chứ bảo mình tự lọc theo tên vải thì chịu luôn=)))). | I asked, “What should I wear to hand out water outdoors all day?” and it suggested exactly what I had in mind. That's great. I'd be lost if I had to filter by fabric names myself =)))). | 5/5 |
| **U21** | Unaided · 1:45 | Unaided · 3:15 | Unaided · 2:30 | Để cả 3 màu cạnh nhau thế này t thấy dễ chọn hơn hẳn. | Putting all three colours side by side makes it much easier to choose. | 5/5 |
| **U22** | Unaided · 1:30 | Unaided · 2:25 | With a hint · 5:20 | Hải Minh ơi cứu, t bấm back từ báo giá về sửa có đúng một cái áo mà mất sạch thông tin vừa nhập rồi :))) Với cả lúc điền thì S M L XL, sang trang tổng lại L M S XL. T cứ tưởng t điền nhầm, phải ngồi dò lại từng cỡ. | Hải Minh, help. I went back from the quote to change just one shirt and lost everything I'd entered :))) The sizes were S M L XL on the form, but L M S XL on the summary. I thought I'd entered them wrong and had to check each size again. | 3/5 |
| **U23** | Unaided · 2:05 | Used design service · 3:35 | Unaided · 3:40 | Đặt xong mà có email xác nhận thế này thì cô yên tâm hơn đấy cháu ạ. Lúc cần tìm lại cứ mở thư ra xem, chứ cái mã đơn dài thế kia cô chịu, chẳng nhớ nổi đâu. | Getting a confirmation email after ordering makes me feel more at ease. I can just open the email when I need to look it up. There's no way I'll remember an order number that long. | 5/5 |
| **U24** | Unaided · 1:30 | With a hint · 3:45 | — | Em cứ tưởng em căn lệch, hóa ra cái ảnh thừa một đoạn trắng bên trái. Chị chỉ em bật cái thước lên em mới nhìn ra đấy. | I thought I'd placed it off-centre, but the image had extra white space on the left. I only spotted it after you showed me how to turn on the ruler. | 4/5 |
| **U25** · Sales | — | — | — | Ê t nhìn hai báo giá 30 áo với 50 áo mà chịu, chả biết đơn này theo bản nào =)) M đánh dấu cái bản khách chốt đi. | Hey, I see two quotes, one for 30 shirts and one for 50, and can't tell which the order uses =)) Mark the one the customer accepted. | 4/5 |
| **U26** | Unaided · 2:10 | Unaided · 3:05 | With a hint · 4:10 | Tớ đọc “Chờ hợp đồng” mà chưa hiểu là bên Dony đang soạn hay đang chờ mình ký ấy. Với cả lúc nào bên Dony gửi áo mẫu mà có thông báo ở cái chuông kia thì tiện, đỡ phải vào từng đơn xem. | I read “Waiting for contract” and couldn't tell whether Dony was preparing it or waiting for me to sign. It would also be handy to get a bell notification when Dony ships the sample, so I don't have to open every order to check. | 4/5 |
| **U27** | Unaided · 1:35 | Unaided · 2:50 | Unaided · 3:15 | Bọn mình mở hai tab so hai mẫu polo, cứ đổi qua đổi lại để xem giá với chất vải. Mãi sau mới biết hỏi Dony AI được. Có nút so sánh ngay cạnh ảnh áo thì dễ thấy hơn ấy. | We opened two tabs to compare two polos and kept switching to check the price and fabric. It took us a while to realise we could ask Dony AI. A compare button next to the shirt image would be easier to spot. | 4/5 |
| **U28** | With a hint · 3:10 | Used design service · 2:55 | — | Long ơi, bác thấy chỗ Liên hệ có cả số điện thoại lẫn bản đồ thế này tiện đấy. Ai muốn đến tận nơi xem vải thì bấm vào đấy là biết đường đi. | Hey Long, it's handy that Contact has both a phone number and a map. Anyone who wants to see the fabric in person can click there for directions. | 4/5 |
| **U29** | Unaided · 0:55 | Unaided · 3:55 | — | Em thử đổi màu áo mấy lần xong lại thấy màu đầu đẹp nhất 🥲 May mà vào phần thiết kế đã lưu vẫn còn bản đấy. | I changed the shirt colour a few times and decided I liked the first one best 🥲 Luckily that version was still in my saved designs. | 5/5 |
| **U30** · Lecturer (paraphrased) | — | — | — | Giao diện bên Store các em nên làm bắt mắt hơn nữa để thu hút khách hàng. Phần thiết kế áo nếu cho người dùng xem được 3D, xoay được các góc sau khi thiết kế thì sẽ trực quan và thú vị hơn nhiều. UI vẫn còn lỗi nhiều nhé. | Make the Storefront more visually appealing to attract customers. A rotatable 3D view after designing a shirt would make the experience clearer and more engaging. The UI still has several issues to fix. | — |

### Feedback and changes in Phases 2–3

Buyers wanted to preview garments, edit orders without re-entering information, and see when they needed to act. Sales staff wanted to identify the accepted quote and the current order stage. The tables connect feedback themes with documented fixes. Participant retests were not supplied.

#### Phase 2 — Fixes after user testing

| Feedback | Change | Evidence |
|---|---|---|
| U2, U17 | Preserved colour and fabric through sign-in. The design request form marks all invalid or missing fields and moves to the first one. | BUG-64, 65 · [`e5212451`](https://github.com/ankhanhwork/weavelink-project/commit/e52124516e7a4a422979c5359d53bdf694c66105) |
| U2 | Moved the warning outside the canvas layout. A logo dropped in a no-print zone returns to its last valid position without moving the canvas. | [Kiểm tra kéo logo](https://github.com/ankhanhwork/weavelink-project/blob/46365e5795953c3eb7d762f1eedcc8972755a925/docs/build/build-log.md#L8951-L8955) · [`c3ad2778`](https://github.com/ankhanhwork/weavelink-project/commit/c3ad2778159be24405633639fdf67230e8633adc) |
| U22 | Browser Back preserves quantities and contract details. Summaries, orders, Staff screens and new contracts consistently list S, M, L, XL. | BUG-63, 68 · [`e5212451`](https://github.com/ankhanhwork/weavelink-project/commit/e52124516e7a4a422979c5359d53bdf694c66105) |
| U9, U12, U26 | Improved status-label spacing, displayed notifications in the selected language and notified customers when Dony shipped a sample. | BUG-62, 67, 69 · [`e5212451`](https://github.com/ankhanhwork/weavelink-project/commit/e52124516e7a4a422979c5359d53bdf694c66105) |
| U18 | The Sales case progress bar follows the order status. Confirmed orders show production and delivery steps. Only completed orders show Completed. | BUG-71 · [`e5212451`](https://github.com/ankhanhwork/weavelink-project/commit/e52124516e7a4a422979c5359d53bdf694c66105) |

#### Phase 3 — Interface and workflow improvements

| Feedback | Change | Evidence |
|---|---|---|
| U10, U28, U30 · Home and contact | Reduced decorative stitching, aligned the 360° garment animation and pinned Dony’s location on the Contact map. | [`e01dc43e`](https://github.com/ankhanhwork/weavelink-project/commit/e01dc43e727d9f4f29f92b4f070c2233b4e329ee) · [`6b33155f`](https://github.com/ankhanhwork/weavelink-project/commit/6b33155f3a13dd784dcdbfe5216724676617752f) |
| U1, U6, U20, U27 · Finding and comparing shirts | Made groups of filters collapsible. Buyers can describe their needs to Dony AI or compare two or three same-category products by fabric and quantity pricing. | [`70c5de0d`](https://github.com/ankhanhwork/weavelink-project/commit/70c5de0de40cbf00189ebcfeb1eb8b65edf8fbe1) · [`5146b6b0`](https://github.com/ankhanhwork/weavelink-project/commit/5146b6b0251f3402512b47a06fd449706f9ba18d) · [`d63bd74e`](https://github.com/ankhanhwork/weavelink-project/commit/d63bd74e45232861d56049d39a6d78836f1c85a9) |
| U2, U3, U4, U16, U30 · Artwork previews | Added rotatable 3D garments, aligned logo placement across flat and 3D views, supported polo collar colours and sleeve printing, and included both sides in the PDF. | [`a4212f09`](https://github.com/ankhanhwork/weavelink-project/commit/a4212f09f3c74b1d6228c6a4a6cb34341a086e99) · [`7d390769`](https://github.com/ankhanhwork/weavelink-project/commit/7d3907699b9d97b913a1770e557c9374cf3aa20b) |
| U5, U11, U13, U19, U21, U24, U29 · Design and saved versions | Added text, an alignment ruler, background removal and a brush. Ordering checks logo quality and accepts replacements. Saved designs have a grid and version history. | [`90d2e4d3`](https://github.com/ankhanhwork/weavelink-project/commit/90d2e4d35e87835627dbad85b0de88c5c20b9603) · [`97ab2e36`](https://github.com/ankhanhwork/weavelink-project/commit/97ab2e363337cdd3253c0494d6b7058f46a262e7) · [`c153acbc`](https://github.com/ankhanhwork/weavelink-project/commit/c153acbc65e20aead10e46c504c9e93eaf6f17cb) · [`207264ef`](https://github.com/ankhanhwork/weavelink-project/commit/207264efccd4b9316db7c184990466bf2f5081fa) |
| U6, U17 · Dony design service | Customers and staff discuss revisions by phone or Zalo. Staff publish the agreed design and print specifications for the customer to review online. | [`3e61c923`](https://github.com/ankhanhwork/weavelink-project/commit/3e61c92347ac7786100c3ea4a8bb92dbc6b69df3) |
| U7, U14, U15 · Prices and contracts | Displayed quantity-tier pricing, clarified that the sample fee is part of the contract total and allowed customers to open the PDF separately and download it. | [`76821fcf`](https://github.com/ankhanhwork/weavelink-project/commit/76821fcf5a521c36dd8d6b87bd2effc02cc96e9f) · [`52169851`](https://github.com/ankhanhwork/weavelink-project/commit/52169851983a157ebc8c228cbb4692842a4e7365) · [`41ca86fb`](https://github.com/ankhanhwork/weavelink-project/commit/41ca86fbc2e2d3ecd6f8a93c30d834237ec4bb59) |
| U23, U26 · Tracking orders | Showed when Dony is preparing the contract and when the customer needs to act. Emails are sent after order placement and delivery verification. | [`fb8456ad`](https://github.com/ankhanhwork/weavelink-project/commit/fb8456ad40755eba74589f3fba676b8d83da473f) · [`c153acbc`](https://github.com/ankhanhwork/weavelink-project/commit/c153acbc65e20aead10e46c504c9e93eaf6f17cb) · [`ec011ab4`](https://github.com/ankhanhwork/weavelink-project/commit/ec011ab40d96bedb36d23195868a5b6225f81406) |
| U8, U18, U25 · Sales Pipeline | Grouped designs, quotes and orders in the customer case. Sales can enter missing details while moving cards and identify the accepted quote and order. Staff handle batches in Production Planning. | [`c153acbc`](https://github.com/ankhanhwork/weavelink-project/commit/c153acbc65e20aead10e46c504c9e93eaf6f17cb) · [`b46b8a74`](https://github.com/ankhanhwork/weavelink-project/commit/b46b8a749049879cee65bfda7b6e94649871f3bf) |

#### Verification recorded by the team

- Comparing flat and 3D front and back views for T-shirts and polos, the team measured a logo-centre offset below 0.3% per axis in all four cases. [Comparison record](https://github.com/ankhanhwork/weavelink-project/blob/46365e5795953c3eb7d762f1eedcc8972755a925/docs/build/build-log.md#L7783-L7787)
- The QA record captures checks before and after fixes for BUG-62–71. By 22 December 2026, the latest recorded run of each of the seven Storefront UAT scenarios had passed. [Fix checks](test_evidence/storefront/04_uat/UAT-fix-check_2026-12-22/result.md) · [UAT record](https://github.com/ankhanhwork/weavelink-project/blob/46365e5795953c3eb7d762f1eedcc8972755a925/docs/build/build-log.md#L9031-L9037)

## Historical evidence and methods

The [build log](../build/build-log.md) records type checks, builds, automated assertions, local browser checks, controlled API tests, database reconciliation, provider checks and staged Finder load. The [acceptance matrix](#integration-review) covers screen handoffs and operational gaps. [Tester 1 findings](test_evidence/storefront/bug_report.md) and [later checks](#tester-1-baseline) retain both defects and follow-up observations. Classify each actual run before extending this summary.

The 47 migrated image and JSON artifacts are grouped provisionally by filename and purpose. The images show historical UI and environment states. They do not independently prove manual acceptance. Preserve original paths inside archived JSON as provenance. Shared results are summarized here. Staff holds the shared R6-1 case rows. No new stress, recovery or dashboard results are claimed.

## Cycle history

| Cycle and SHA | Scope change | Executed / applicable | Pass / fail | Blocked / not run | Defects opened / verified / reopened | Evidence and reviewer |
|---|---|---|---|---|---|---|
| Cycle 1 · `07b9a1b` (integration at `dev` up to `e773c5e`), closed 2026-12-16 | Automated baseline and five integration cases | 24 / 24 (Storefront 7, Staff 11, SYS 6) | 24 / 0 | 0 / 0 | 0 / 0 / 0. Two FAIL attempts were test errors (stale build; repeated cancel) | Registers and run folders; merged by the lead in PRs #96, #104 |
| Cycle 3 · `1e977f7`, final regression at `b68bc51`, closed 2026-12-18 | New cases ST-SEC-001, SYS-INT-002, SYS-INT-003, SYS-E2E-001, SYS-E2E-002 | 32 / 32 | 32 / 0 at `b68bc51` | 0 / 0 | 8 / 8 / 0 (BUG-17 to BUG-24) | Registers and run folders; merged in PRs #114, #123, #124, #125 and #134 |
| Cycle 2 · `7294951` (SF-INT-002 and ST-INT-004 at `4e90c08`), closed 2026-12-17 | Automated regression and two new integration cases | 22 / 27 (Storefront 7/8, Staff 10/13, SYS 5/6) | 21 / 1 | 0 / 5 | 1 / 0 / 0 (BUG-17) | Registers and run folders; merged by the lead in PRs #106, #107 |
| Cycle 4 · `8e1c2d7` (`dev` after PR #148), run 2026-12-21 | New folders 05 (interface and accessibility), 08 (reliability) and 09 (AI): 22 new cases | 17 / 21 applicable, plus 1 N/A | 3 / 14 | 0 / 4 | 24 / 0 / 0 (BUG-25 to BUG-48, all open) | Registers and run folders on branch `dev-qa-ui-reliability-ai` |

## Release review

**C3-14 · 2026-12-19 · written by QA (Quốc Anh) · a recommendation, not a decision.** The lead or the owner records the reviewer, the decision, the date and the residual risk they accept in the last table. Classroom and real-user release are judged separately, as the [test plan §9](test_plan.md#9-reporting-automation-and-release-review) requires.

### Results in short

- Cycle 3 ends with 32/32 cases passing on one commit, `dev` `b68bc51` (C3-13). The full order flows reconcile across both apps. An order with a paid sample and a revision reaches Completed: deposit plus balance equals the contract total, and S47 revenue and cash grow by exactly that amount (SYS-INT-003). A cancelled order refunds every captured deposit, including a deposit that arrives late (SYS-E2E-001). Two Sales users cannot see or change each other's customers (ST-SEC-001).
- 8 defects were found in Cycle 3 (BUG-17 to BUG-24, two High). All 8 are fixed and verified; none is open.
- `dev` has moved on since then. Eight pull requests merged after `b68bc51` (#126 to #133) bring it to `d09cd3c`. They change the order form and buyer details, the contract layout and the address list, add two database migrations and edit four test scripts. **The final regression does not describe this commit.** Checked on 2026-12-19 as an observation, with no run folder and not in the counts: after `npm ci` (the merges add a font package), typecheck, both builds (same Staff warning) and `npm test` 464/464 pass on `d09cd3c`. The integration, security and browser cases were not rerun there.

### Exit criteria (test plan §9)

| Criterion | Status | Evidence or gap |
|---|---|---|
| All applicable P0 paths pass on the target | ⚠️ Partly | All 32 scoped cases pass at `b68bc51`, but the release candidate is now `d09cd3c` or later and has not been rerun. P0 paths outside the cycle: UAT, and the S31 Lead In branch, still undecided |
| No open critical issue | ✅ For Cycle 3 | No Cycle 3 defect is open. Six older Tester 1 items remain unresolved, none marked Critical: BUG-05 (part of S16), BUG-10 (API field errors), BUG-15 (open), BUG-06 and BUG-08 (waiting on a scope decision), BUG-16 (blocked; sign-in return path). None was closed by an independent tester |
| High risks have an explicit disposition | ⬜ Needs the lead | Risks and a proposed action for each are listed below |
| Cross-app reconciliation | ✅ At `b68bc51` | SYS-INT-002, SYS-INT-003, SYS-E2E-001, ST-INT-001 |
| Applicable performance checks | ❌ Not run in Cycle 3 | MFG-04 SC-006 needs a staging run (20 users, 1,000 requests); only the historical Finder run of 2026-10-31 exists, with panel timing open |
| Evidence audit | ❌ Not done | Work queue row A: 47 migrated artifacts not reconciled |
| Gaps documented | ✅ | This section |

### Risks

| # | Risk | Level | Proposed disposition |
|---|---|---|---|
| R1 | The release candidate is untested: PRs #126 to #133 change order creation, contract PDFs and the database after the final regression | High | Rerun the final regression on the release commit: the 20 automated cases, 9 integration cases, ST-SEC-001 and both browser journeys. SYS-INT-003 leaves one more Completed order in the class database, so it needs owner approval again |
| R2 | No independent retest: BUG-17 to BUG-24 were fixed and retested by the same member, which test plan §6 does not allow for Verified | High | Another member repeats the original failing steps on the release commit, or the lead accepts the risk in writing |
| R3 | UAT partly accepted: on 2026-12-22 Quốc Anh (QA) accepted the seven Storefront results; Staff acceptance is pending. R10 asks for a 6-person UAT on a fixed environment | High | Run UAT on the release commit before any real-user release |
| R4 | No hosted build: Vercel refuses to deploy both projects for recent commits because their authors have no access to the Vercel projects. Not investigated further (testing is localhost-only) | High for a hosted release | The lead gives the authors access or deploys from an account that has it, then checks Preview once |
| R5 | Plaintext test-account passwords in the committed `weavelink-guideline.md`, against AGENTS rule 4. The test scripts now read the Customer password there | High for a public repository or real users | Move the passwords out of the repository and rotate them; point the scripts to `.env` |
| R6 | Legal: the contract now stores and prints an Individual's citizen ID, and the new contract layout has had no legal review. Dony's tax ID and representative print as dotted lines | Medium; blocks real contracts | Legal review and Dony's details before any real contract |
| R7 | Test data in the class database: `SO-2026-0091` and `SO-2026-0101` are Completed and count in December revenue; the other 36 test orders from `SO-2026-0080` to `SO-2026-0117` are Cancelled (read-only check, 2026-12-19) | Medium for a demo of S47 | Say so in the demo, or use a period without test orders |
| R8 | Features deferred or simulated by decision: payment is simulated, production email is deferred, backup and restore are not built, Try-on stays inactive (R3 gates), Production Planning changes are deferred | Medium; not defects | Keep them out of the release claim |
| R9 | Areas not tested in any cycle: interface and accessibility (05), reliability (08), AI (09), monitoring (10) | Medium | Assign them, or list them as untested in the release note |
| R10 | Minor: the Staff build warns on `product-images.ts:65` (file tracing); two notes on the design request card have no Vietnamese text; spec S24 still mentions Reseller Shops; the S47 orders export has no sample fee column (owner decision) | Low | Fix when convenient; not logged as defects |

### Cycle 4 update (C4-18)

**2026-12-21, written by QA (Quốc Anh).** Cycle 4 tested what earlier cycles left out (R9): interface and accessibility, reliability and AI, on `dev` `8e1c2d7`. It changes the recommendation only through the new risks R11 to R14.

- **Interface and accessibility (05):** 10 screen groups checked at 1440 and 360 px with axe-core and a keyboard walk. Only the Staff sign-in pages pass. Text contrast passes on the Storefront (three low-contrast spots on Staff, BUG-34) and every control is reachable by keyboard, but every group has at least one WCAG A/AA finding (BUG-25 to BUG-38): a brand-link name on every Storefront page, ratings not announced, hidden controls in the Tab order, floating buttons over the main action at 360 px, Staff tables that make the page scroll sideways (Products even at 1440 px), and low-contrast inactive buttons. BUG-30: Contact and Home show an address, hotline and a 30-piece minimum that differ from the configured details and the 10-piece rule.
- **Reliability (08):** all six cases ran. The server side holds everywhere: an ended session gets 401 and writes nothing, no drop, retry or double click ever created a second order or request, unsaved Staff edits survive failed refreshes and a colleague's change gives a version conflict, and with every AI service down each AI feature shows a safe message while the Must path keeps working. The faults are in what the user is told (BUG-39 to BUG-41, BUG-43), one misleading retry after a lost order answer (BUG-42) and a cancellation rule (BUG-44).
- **AI (09):** the Copilot passes 17 of 24 automated P0 checks (fallbacks, injection and sensitive-data refusals, grounding) and the comparison and cited policy answers work in the browser. Faults: questions routed to the wrong lane (BUG-45), internal field names in answers (BUG-46), 503 or 429 without an answer for some questions (BUG-47), and the product pinned on S15 lost after sign-in (BUG-48). Try-on, background removal and the S47 explanation were not run, to save AI credit.

**Defects (C4-17).** 24 opened, all Open, none Critical or High; 10 Medium and 14 Low. No fix has been made, so nothing is retested yet.

| Severity | Storefront | Staff |
|---|---|---|
| Medium | BUG-26, BUG-27, BUG-30, BUG-31, BUG-42, BUG-44, BUG-45, BUG-47, BUG-48 | BUG-35 |
| Low | BUG-25, BUG-28, BUG-29, BUG-32, BUG-33, BUG-39, BUG-41, BUG-43, BUG-46 | BUG-34, BUG-36, BUG-37, BUG-38, BUG-40 |

Decisions needed from the owner: BUG-30 (which contact details and minimum quantity are correct) and BUG-44 (whether an order from a free design request may be cancelled at once).

**New risks.**

| # | Risk | Level | Proposed disposition |
|---|---|---|---|
| R11 | Accessibility: every Storefront and Staff screen group except Staff sign-in has WCAG A/AA findings (BUG-25 to BUG-38) | Medium for the class demo; High for real users | Fix the Medium ones (BUG-26, BUG-27, BUG-31, BUG-35) before real users; the rest when convenient |
| R12 | The app caps each AI webhook address at 100 calls in the shared class database (`MFG04_AI_REQUEST_BUDGET`, never reset). The Copilot address has used 58, so about 42 calls remain for the whole team, demo included; then every Copilot question answers "AI allowance is currently unavailable" | High for a demo that uses the Copilot | The owner raises the budget or the team saves the remaining calls for the demo; check the counter before presenting |
| R13 | Order recovery: after a lost answer the Customer is told to request a new quote although the order exists (BUG-42), and a free order from a design request cannot be cancelled by the Customer (BUG-44) | Medium | Fix or explain in the demo; owner decision on BUG-44 |
| R14 | Personal-looking data in the shared demo Customer account (name, phone, photos of printed documents as design files) | Medium; AGENTS rule 3 | The lead replaces it with synthetic data; until then Cycle 4 screenshots that show it are kept outside Git |

R9 is now partly closed: 05 and 08 are tested; 09 is partly tested; monitoring (10) is outside the tester's scope.

**Production monitoring outside Cycle 4 · 2026-12-22.** Thanh repeated [SYS-MON-004](test_evidence/staff/10_monitoring/SYS-MON-004_vercel-logs-cpu-memory/run-004_2026-12-22/result.md) on `main` (deployed SHA unconfirmed). **FAIL** due to one Storefront segmentation 503 ([BUG-49](test_evidence/storefront/bug_report.md#bug-49)). Chat answered, the Staff permission message cleared the loading state and the customer cancellation notice appeared. The exports contained 188 Storefront and 257 Staff requests. Runtime error-level coverage remains open. Cycle totals and the release decision are unchanged.

**Hosted availability outside Cycle 4 · 2026-12-22.** [SYS-MON-003 run-002](test_evidence/staff/10_monitoring/SYS-MON-003_hosted-sites/run-002_2026-12-22/result.md) **PASS**. All 120 checks of the live Storefront and Staff sites passed across 30 rounds. The alert fired only for the deliberate outage simulation and cleared on recovery. Vercel rate limited both deployments for PR #220, so the test does not verify that release. The signed-in checks and runtime logs for SYS-MON-004 remain separate.

**Production retest · 2026-12-22.** [SYS-MON-004 run-005](test_evidence/staff/10_monitoring/SYS-MON-004_vercel-logs-cpu-memory/run-005_2026-12-22/result.md) **PASS** on `91f94c12`. The latest results for **all eight distinct monitoring cases pass** (two Storefront, two Staff and four shared). The signed-in segmentation preview and 20 Staff product image requests returned 200. No 5xx appeared in the 101 Storefront and 204 Staff requests. Runtime views showed zero errors during the retest. Peak memory was 237 MB and 231 MB respectively against 2,048 MB. This assessment covers the sampled windows and leaves the QA cycle totals and release decision unchanged.

**Storefront UAT outside Cycle 4 · 2026-12-22.** Seven cases on local apps at `dev` `477efc14`: 4 PASS, 1 FAIL, 1 BLOCKED, 1 NOT RUN ([results](test_evidence/storefront/test_report.md#storefront-uat-on-2026-12-22)). An AI agent ran them, so member acceptance is pending and R3 stays open. A company order reached Completed with matching amounts (SO-2026-0132, 6.230.000 VND, owner approval; it adds to R7). 11 defects opened, BUG-61 to BUG-71: 1 High, 3 Medium, 7 Low. The team decided that a Customer who is unhappy with the sample talks to Dony outside the website, so BUG-61 is closed as not a defect; PRD §6 criterion 2 still describes the old way. BUG-62 to BUG-71 are fixed on `dev-qa-uat-fixes` and [checked by the same agent](test_evidence/storefront/04_uat/UAT-fix-check_2026-12-22/result.md); SF-UAT-005 passes there on its second run. Merge and reviewer confirmation are pending. Cycle totals and the release decision are unchanged.

**Staff independent retest outside Cycle 4 · 2026-12-22.** N.A. used Claude Code and Playwright on localhost at `4a17a2ec`. [ST-E2E-003 run-005](test_evidence/staff/03_e2e/ST-E2E-003_local-staff-regression/run-005_2026-12-22/result.md) passed all seven form items. BUG-56–60 are Verified. The two follow-ups for BUG-37 and BUG-40 passed. Lead closure, member acceptance and release regression remain separate. Cycle totals are unchanged.

**Storefront UAT finished · 2026-12-22, 23:32.** All seven cases pass on their latest run, on local apps at `c3ad2778`, `ae495c86` and `c8a56c52`, and Quốc Anh (QA) accepted them ([results](test_evidence/storefront/test_report.md#storefront-uat-on-2026-12-22)). Quốc Anh also typed the private data in SF-UAT-002 and 007, so this is not an independent acceptance. The fixes for BUG-62 to BUG-71 are merged (PR 222) and wait for the reviewer. Two Medium defects opened in the contract text: [BUG-73 and BUG-74](test_evidence/staff/bug_report.md). SO-2026-0141 (6.980.000 VND) is one more Completed order in December revenue (R7).

### Status on 22 December 2026

- **R1 stays open.** The release is now `main` `5f20dfd6` (PR 235). The full regression last ran on `b68bc51`, and seven P0 integration and browser cases for the current rules have not run.
- **Open defects in the registers:** 20, none Critical or High. 18 are from Cycle 4 (BUG-25 to BUG-33, BUG-39, BUG-41 to BUG-48) and two are new (BUG-73, BUG-74). The owner's answers of 22 December changed the behaviour behind BUG-30 and BUG-44; neither has been retested.
- **Fixed, waiting for an independent check:** BUG-49, BUG-62 to BUG-71 and BUG-75. BUG-72 passed independent retest.
- **Owner answers needed:** the refund clause (BUG-73) and the address and phone in the contract and emails (BUG-74).

### Recommendation

Reviewed on 2026-12-22: both recommendations stand.

- **Classroom demonstration with synthetic data: GO, on conditions.** (1) The final regression passes on the commit that will be shown (R1). (2) The lead accepts R2 or arranges the independent retest. (3) The presenters know about the test orders in December revenue (R7). (4) Added 2026-12-21: enough Copilot allowance is left for the demo (R12), and the presenters avoid or explain BUG-30, BUG-42 and BUG-44.
- **Release to real users: NO-GO.** Blocked by R1 to R6, the deferred features in R8, and since Cycle 4 also R11 to R14. A high pass rate on the scoped cases does not change this.

| Scope | Decision | Basis |
|---|---|---|
| Completed QA evidence and seven latest Storefront UAT results | **Approved for course submission** | The submission requester confirmed review of completed work on 22 December 2026. The Storefront record separately names Quốc Anh (QA) as accepting 7/7. Results remain attached to their recorded commits and environments. |
| Staff developer runs | **Reviewed as developer evidence** | The 5/5 result stands for the recorded run. Independent Staff acceptance remains open. |
| Full regression and release | **Open** | The unrun P0 cases, independent retests and the release conditions above remain open. |

## Historical cycle index

These are dated records from the source revision `2d4ebd7d:docs/build/`. Keep original Vietnamese observations verbatim where possible. No run numbers, closure decisions or missing results have been inferred. Follow the app links for original IDs, expected steps and actual results.

| Date | Scope and sources | Observed outcome |
|---|---|---|
| 2026-10-31 | [Storefront Finder](test_evidence/storefront/test_report.md) | 1,000 HTTP 200 responses. API p95 245.20 ms. Panel timing open |
| 2026-11-10 | [Storefront](test_evidence/storefront/test_cases.md#r6-1-history) and [Staff plus shared](test_evidence/staff/test_cases.md#r6-1-history) · R6-1 | 23 of 24 passed including ST-07 after correction. ST-10 not run |
| 2026-11-10 | Tester 1 · [Customer defects](test_evidence/storefront/bug_report.md) and [Staff and shared defects](test_evidence/staff/bug_report.md) | 10 PASS, 2 mixed, 3 BLOCKED, 1 FAIL across BUG-01–16. No independent closure inferred |
| 2026-11-21 and 27 | [Integration matrix](#integration-review) | Screen status, order reconciliation and operational gaps below |
| 2026-12-04 and 07 | [Copilot](test_evidence/storefront/test_cases.md#ai-history) | 6 PASS, 27 BLOCKED, 1 explicitly not run. Rerun blocked. Another 78 definitions have no recorded verdict |

## R6-1 execution context

- Người chạy: AI coding agent (Claude), thao tác thật trên trình duyệt tại localhost; Storefront :3000, Staff :3001; nhánh `dev-qa-r6-commerce` (commit `3e8d976` + bản sửa ngày dự kiến bên dưới).
- Tài khoản: khách `demo.user07`, Sales Admin `demo.user01`.
- Đơn dùng để test: `SO-2026-0007` (Đơn A, Confirmed), `SO-2026-0008` (Đơn B, AwaitingDeposit), `SO-2026-0009` (Đơn A mới: sản xuất, giao hàng), `SO-2026-0010` (Đơn B mới: hủy ở tab cũ), `SO-2026-0001` (Completed).
- Đối chiếu database (Supabase dev) sau khi chạy: 0007 Cancelled từ Confirmed, hoàn `Failed` + `Succeeded` 890.000 (đã hoàn 890.000 / đã thu 890.000); 0008 Cancelled từ AwaitingDeposit, cọc muộn 890.000, hoàn `Pending`; 0009 Shipped, 0 sự kiện hủy, ngày dự kiến lưu 2026-11-12..2026-11-14; 0010 Cancelled, đúng 1 sự kiện hủy với lý do của tab 1.

**Tổng: 23 Pass · 0 Fail còn tồn · 1 Not run.** ST-07 phát hiện 1 lỗi hiển thị, đã sửa và chạy lại đạt.

### Quan sát ngoài phạm vi R6-1 (chưa sửa, bàn giao Tester 3)
1. S35 ở trạng thái `Shipped` hiện nút "Confirm delivery received" cả khi Dony chưa ghi bằng chứng giao hàng; bấm sẽ bị server từ chối (`RECEIPT_NOT_AVAILABLE`). Hành vi có từ R4.
2. S34 bỏ qua tham số `?status=` trên URL (vẫn liệt kê mọi đơn); bộ lọc chỉ hoạt động qua ô chọn trên trang.
3. Một số thao tác Staff mất hơn 6 giây trên database dev dùng chung trước khi trang chuyển.
4. "Payment schedule" của đơn đã hủy vẫn ghi "Due 7 calendar days…" cho phần balance.

## Tester 1 baseline

The original initial UAT and pre-PR acceptance used the same branch. The base commit does not identify the final tested tree. See the individual defect registers for the sequence of observations.

### 1. Kết quả kiểm tra tự động

| Lệnh | Kết quả |
|---|---|
| `npm run typecheck` | Đạt (3 workspace) |
| `npm run build` | Đạt (Storefront + Staff) |
| `npm test` | **Lần 1: 141/143** — 2 test `scaffold.test.mjs:16` (storefront, staff) lỗi `ECONNRESET`. **Sau `npm run build`: 143/143**. Hai test này khởi chạy server production nên cần bản build có sẵn; README không nêu điều kiện này (BUG-14). |

### 3. Các điểm đã đạt (bằng chứng ở localhost)

- S01: sản phẩm/ảnh tải đủ (7/7 ảnh), link điều hướng đúng, quy trình 6 bước khớp MFG-06, không tràn ngang.
- S02: đủ 3 số liệu, 3 lĩnh vực, 4 dịch vụ; không có testimonial/chứng nhận; link hiện tại được đánh dấu.
- S03: SĐT là link `tel:`, địa chỉ đúng, không có form hay ghim bản đồ.
- S14 (API + UI): lọc sai → 422 và không mở rộng; `q` 100 ký tự được, 101 ký tự → 422; sort sai → 400; `page_size` 1..100; bộ lọc/sort giữ trong URL và truyền sang trang chi tiết ("Back to results" giữ bộ lọc); Finder: ô rỗng hiện 4 gợi ý, `somi` → 2 kết quả, bàn phím ↑↓ + Enter mở đúng sản phẩm, `polp`→Polo, `pq`/`bh`/`mu` mở rộng đúng, SKU đầy đủ xếp đầu.
- S15: 404 cho UUID sai/không tồn tại/Draft/Hidden/Archived; Guest bấm Customize → `/login?return_to=…`; sau đăng nhập Customer về đúng `/designs/new?product_id=…`; giá nguyên VND; bậc giá đúng.
- S16–S19 (Staff): Guest không vào được trang và API (401/redirect); tài khoản Customer đăng nhập Staff → 401; lọc trạng thái/phân trang (54 sản phẩm, 3 trang); SKU trùng → `DUPLICATE_PRODUCT`, không lưu dở; lưu version cũ → 409 `VERSION_CONFLICT`; chuyển trạng thái sai (Draft→Hide) → 409; archive thiếu `confirmed` → 422; publish thiếu dữ liệu → 422 `PUBLICATION_INCOMPLETE`; checklist điều kiện Publish hiển thị; số âm/thập phân/capacity ngoài 1..10000 bị chặn bởi form; trang S19 có Save rules/Cancel; bảng ở 360px nằm trong vùng cuộn ngang có nhãn.

### 4. Chưa kiểm tra được / giới hạn

- Hộp xác nhận Publish/Hide/Archive/Delete dùng `window.confirm`; công cụ trình duyệt tự hủy hộp này nên chưa chạy được các thao tác đó qua giao diện (đã kiểm tra qua API trên bản ghi test của tôi). Không Publish/Hide/Archive sản phẩm thật dùng chung.
- Upload ảnh (định dạng, 10 MiB, tối đa 5 ảnh), thêm/xóa ảnh khi sửa, Save rules ở S19 với dữ liệu hợp lệ/không hợp lệ, vùng in, phụ phí → phụ phí vào giá: chưa chạy.
- Trạng thái rỗng của S01/S14 (cần DB không có sản phẩm), Loading/503, Esc/nút xóa của Finder, hiển thị Customer ở 360px khi đã đăng nhập.
- Sales (không phải Admin) và System Admin vào `/admin/products`: chỉ có tài khoản Sales Admin và Customer.
- Hai người sửa đồng thời qua giao diện hai tab (chỉ kiểm tra qua API).
- Compare with AI / Ask AI Copilot (R8, thuộc Dev 2): chỉ ghi nhận nút hiện diện.
- S19 trường R7 (merge_enabled…) chưa có — đúng kỳ vọng, chưa đến lượt.
- Đối chiếu hình ảnh mockup chỉ làm cho S14 và S16.

### 5. Dịch vụ và dữ liệu đã dùng

- Supabase dev (dùng chung): đọc danh sách sản phẩm; tạo 1 Draft test (`UAT-T1-NONAME`) rồi xóa; đăng nhập/đăng xuất 2 tài khoản demo. Không dùng n8n, AI, email, Vercel hay Production.

Ngày: 2026-11-10 · Thành viên: NA · Nhánh: `dev-na-tester1-uat` (từ `dev` @ `0298cd5`) · Môi trường: localhost (Storefront :3000, Staff :3001), DB Supabase dev dùng chung, dữ liệu synthetic, tài khoản demo Customer và Sales Admin.

Mọi kết quả dưới đây được chạy lại trên bản code cuối cùng của nhánh. **PASS** = đã kiểm chứng đạt; **FAIL** = đã kiểm chứng và chưa đạt/chưa làm; **BLOCKED** = không kiểm chứng hoặc không xử lý được vì thiếu quyết định, quyền hoặc công cụ. Tự kiểm tra của người sửa chưa phải nghiệm thu cuối: theo working-plan, một thành viên khác phải tái hiện lại các ca đã sửa.

### 1. Lệnh kiểm tra và khả năng khởi chạy (R1)

| Hạng mục | Trạng thái | Kết quả thực tế | Bằng chứng |
|---|---|---|---|
| `npm run typecheck` | PASS | 3 workspace không lỗi | Chạy lại ở bước đóng gói |
| `npm run build` | PASS | Build Storefront và Staff đạt | Chạy lại ở bước đóng gói |
| `npm test` | PASS | 146/146 (143 cũ + 3 test mới) | Chạy lại sau build; trước build 2 test scaffold lỗi `ECONNRESET` (đã ghi vào README) |
| `git diff --check` | PASS | Không lỗi khoảng trắng | Chạy lại ở bước đóng gói |
| Khởi chạy Storefront | PASS | `/`, `/about`, `/contact`, `/catalog`, `/products/{id}` đều 200 | `preview_start storefront`, kiểm tra route |
| Khởi chạy Staff | PASS | `/staff/login` 200; `/admin/products*` chưa đăng nhập → chuyển về đăng nhập; đăng nhập Sales Admin vào được | `preview_start staff`, đăng nhập thật |

### Shared observations

| Area | Status | Observation | Source |
|---|---|---|---|
| Tiêu đề trang | PASS | Catalog, About Dony, Contact, Product; Staff: Products, New/Edit product, Design rules; Home giữ tiêu đề mặc định | Các file `page.tsx` |

### 4. Dữ liệu lịch sử và luồng liên quan

| Hạng mục | Trạng thái | Kết quả thực tế | Bằng chứng |
|---|---|---|---|
| Bảo toàn dữ liệu sản phẩm | PASS | Tổng 54 sản phẩm, trạng thái 50 Published / 1 Draft / 1 Hidden / 2 Archived trước và sau mọi thử nghiệm; không đổi `data/`, schema hay migration; chỉ có các bản nháp test của tôi bị xóa | API `/api/admin/products`, `status_counts` |
| Bản nháp lịch sử mở lại | PASS | `DEMO-WORK-005` (Draft v1) mở đúng tên, SKU, danh mục; trang design-rules mở được | Edit page trên Staff |
| Staff ↔ Storefront | PASS (đọc) / BLOCKED (ghi) | Số sản phẩm Published khớp 50/50. Chưa Publish/Hide/Archive sản phẩm thật qua giao diện vì hộp `window.confirm` bị công cụ hủy và để tránh sửa dữ liệu dùng chung | So sánh API hai bên |
| Công cụ thiết kế (Tester 2) | PASS (điểm giao) | Customize chuyển đúng `/designs/new?product_id=…`, tên sản phẩm khớp; Guest được chuyển tới đăng nhập với `return_to` | Duyệt thật bằng Customer demo |
| Đơn hàng (Tester 3) | PASS (điểm giao) | `/admin/orders` vẫn mở; không đổi mã đơn/giá; sửa giá/phụ phí S18–S19 chưa chạy | Duyệt Staff |
| Phân quyền | PASS | Guest: API 401, trang chuyển hướng; Customer đăng nhập Staff bị từ chối; bộ lọc sai → 400/422 | API probes |
| Phiên đăng nhập | PASS | Hai tài khoản demo đã đăng xuất sau mỗi lượt | `/api/auth/logout` 200, session 401 |

### 5. Giới hạn và phần chưa kiểm chứng

- Hộp xác nhận Publish/Hide/Archive/Delete qua giao diện, upload ảnh, lưu quy tắc S19, trạng thái rỗng thật (cần DB không có sản phẩm), Sales thường và System Admin, hai tab sửa đồng thời qua giao diện: chưa chạy.
- Thumbnail Staff tải từng dòng qua API chi tiết vì vai trò đọc danh sách không có quyền đọc bảng ảnh; cách đúng là cấp quyền đó bằng migration do chủ dự án duyệt.
- Lần gọi API danh sách Staff đầu tiên sau khi bật server từng trả 503 một lần rồi bình thường; chưa tìm nguyên nhân (nghi do khởi động lạnh).
- So sánh mockup bằng mắt chỉ làm cho S14 và S16.

## Integration review

Nhánh `dev-thanh-analytics-acceptance`, nền `dev@cb0f4cd`. Kết quả mới dùng localhost và project lớp học đã xác minh. “Đã đạt” áp dụng cho đúng ca ghi trong dòng. Mốc của thành viên khác là bằng chứng lịch sử. Cần có người kiểm tra chéo và kết quả trên bản tích hợp trước khi ký nghiệm thu cả nhóm.

## Tình huống của Thành

| Ca | Trạng thái | Bằng chứng và phần còn mở |
| --- | --- | --- |
| S47 · đơn hoàn tất tháng 11 | Đã đạt | PostgreSQL chạy biểu thức của ứng dụng với hai đơn synthetic. Đơn tạo 30/10 hoàn tất đúng 00:00 ngày 01/11 GMT+7 có trong bảng hoàn tất. Đơn tạo 02/11 hoàn tất đúng 00:00 ngày 01/12 chỉ có trong tập đơn tạo tháng 11. |
| S47 · đối chiếu tiền và đơn | Đã đạt | Localhost Sales Admin, 59 đơn tạo, 30 đơn hủy trong tập đơn tạo, 1 khách có đơn đầu tiên, doanh thu 8.170.000, thực thu 47.030.000, phí thiết kế 0 VND. Test BR-001 dùng hợp đồng 2.000 có 300 phí thiết kế và giữ doanh thu ở 2.000. |
| S47 → S37 → S47 | Đã đạt | Edge 1440 và 360px. Chọn bước thứ hai, mở một đơn rồi Back. URL giữ nguyên mã báo cáo và bước, nút tương ứng vẫn được chọn. Chiều rộng tài liệu bằng chiều rộng viewport ở cả hai tab. |
| S47 · hàng chờ | Đã đạt | 59 đơn, 57 đủ điều kiện, 2 thiếu bằng chứng ở chế độ as-of. Test phân biệt sự kiện gửi mẫu, chuẩn bị mẫu và hợp đồng sẵn sàng ký. Thiếu sự kiện hoặc lịch sử vòng sửa thể hiện rõ trên bảng. |
| S47 · chuyển tab | Đã đạt | Edge localhost với dữ liệu mô phỏng. Overview và Journey chọn hai sản phẩm và hai ngày bắt đầu khác nhau. Chuyển qua lại nhiều lần khôi phục bộ lọc đã Apply và lựa chọn đang chỉnh của từng tab. |
| S47 · CSV/XLSX, AI trả lời ngoài kỳ và quyền tải | Đã đạt | Trên cùng result_id, đối chiếu tổng CSV doanh thu, số dòng XLSX đơn tạo, mã báo cáo và watermark trong sheet Context. Câu hỏi ngoài kỳ trả đúng mã và cutoff tại ứng dụng, 0 lần gọi model. Worker localhost trả file sau khi đưa vào hàng đợi. Link tải trả 401 khi không có phiên và khi dùng lại cookie đã đăng xuất. Test tự động bao phủ tài khoản đổi vai trò (403), phiên khác, link sửa hạn và file hết hạn (410), report hết hạn và nguồn bị thiếu. |
| S47 · thời gian chờ hợp đồng và nhận hàng tự động | Đã đạt | Test có mẫu duyệt ngày 3, hợp đồng tạo ngày 5 và tạo lại ngày 8. Báo cáo ngày 10 vẫn ghi 7 ngày trong PendingContract. Nếu chỉ có sự kiện tạo hợp đồng, biết bên cần ký nhưng thời gian vào trạng thái vẫn chưa xác định. Sự kiện ReceiptAutoConfirmed của scheduler được tính vào mốc nhận hàng và có thể mở kỳ chờ thanh toán số dư. |
| S47 · hoàn tiền ngoài kỳ | Đã đạt | Ca hồi quy BR-001 đối chiếu biên cuối kỳ loại trừ, thời điểm chốt và khoản thanh toán trùng. Những khoản hoàn này không làm mất số liệu kỳ đang xem. |
| S47 · cách áp dụng bộ lọc | Đã đạt | Chỉnh từng bộ lọc chờ Apply. Trên Edge localhost với dữ liệu mô phỏng, Clear filters gửi ngay một yêu cầu theo kỳ mặc định 30 ngày trên Overview và Journey. Lỗi 503 giữ bản báo cáo đang xem; bấm Clear filters lần nữa thành công tạo bản mới. |
| S47 · AI nhà cung cấp | Đã đạt | Một câu hỏi doanh thu qua Staff localhost và workflow MFG-11 đã publish trả answered, đúng result_id và trích đúng doanh thu 8.170.000 VND. Chủ dự án xác nhận còn đủ hạn mức, chi phí thực tế chưa biết. |
| S47 · xử lý export ngoài localhost | Chưa kiểm chứng | Next.js chạy tác vụ bằng after() sau POST. Cần xác nhận job hoàn tất và được xử lý lại sau gián đoạn trên môi trường triển khai dự kiến. Chưa mở Preview. |
| S49/S50 · lưu cấu hình và audit | Chưa kiểm chứng | Theo yêu cầu của chủ dự án, bỏ qua đăng nhập và lưu bằng System Admin trong đợt này. Mốc 11/11 có lưu theo version, sai mật khẩu 401, stale version 409, giá trị điện thoại ở Storefront và audit theo tên khóa. Còn xác nhận lại cả địa chỉ, phí gợi ý và audit trên bản hiện tại. |
| S50 · bộ lọc nhật ký theo đối tượng và tổ chức | Chưa kiểm chứng | Đã thêm trường UUID trên S50, kiểm tra tham số tại API và lọc chính xác tại DB trước đếm/phân trang. Log cũ chỉ có tên tổ chức thiếu bằng chứng ID. Test HTTP đạt; chưa đăng nhập System Admin để nghiệm thu giao diện. |
| S49 · phí vận chuyển chỉnh được | Chưa kiểm chứng | Migration trên project lớp học giữ mức đang dùng 30.000 VND. Giao dịch SQL thử mức 0 đã rollback; số tiền đơn cũ giữ nguyên. Customer demo tạo báo giá rồi đặt đơn qua localhost, phí 30.000 VND và tổng tiền khớp. Long còn đối chiếu độc lập ca thay giá qua S49 giữa hai đơn; đơn đã có báo giá giữ phí trên báo giá. |
| S49 · email thông báo sản xuất | Đang chờ quyết định | S49 đã quy định địa chỉ Dony tùy chọn và mặc định gửi cho Sales Admin đang hoạt động. Chủ dự án còn hoãn gửi email. Khi kích hoạt, Thành phụ trách cấu hình, Long cung cấp sự kiện sản xuất, Khánh đối chiếu việc gửi thông báo. |
| S49 · tham chiếu thông tin kết nối | Chưa kiểm chứng | Đã thêm tham chiếu môi trường theo từng provider, có thể thay hoặc gỡ sau xác thực lại. Giao diện đọc trạng thái đã gắn, audit ghi tên khóa. Ca SQL rollback xác nhận tên tham chiếu không lọt vào dữ liệu trả về. Chưa thử lưu bằng System Admin; gửi email tiếp tục hoãn và thanh toán vẫn mô phỏng. |
| Full-system · backup/restore | Đang chờ quyết định | Chủ dự án chọn ngân sách cho lưu log liên tục, bản sao tệp và môi trường phục hồi cô lập. Kế hoạch hiện ghi thiếu PITR. Quyền MCP hiện tại xác nhận project nhưng chưa cho biết chính sách backup đang trả phí. Truy vấn pg_cron không thấy job đang bật có tên chứa backup/restore. Chưa xác minh được lịch của nhà cung cấp. |

### Điều kiện đóng backup/restore

Theo MFG-12 BR-002–004, chạy lúc 02:00 giờ Việt Nam, giữ 7 bản ngày và 4 bản tuần, mã hóa DB và tệp kèm manifest, checksum, schema và chuỗi log. Bản backup DB của Supabase chỉ chứa metadata Storage. [Supabase Database Backups](https://supabase.com/docs/guides/platform/backups)

Diễn tập trên đích cô lập bằng dữ liệu synthetic. Ghi watermark và số lượng, tổng tiền, checksum tệp trước phục hồi. Xác thực lại, tạo bản trước bảo trì, lấy một khóa duy nhất và chứng minh lần phục hồi đồng thời bị từ chối. Giữ payment journal ngoài snapshot, đưa callback phát sinh vào hàng đợi, replay đến watermark đã commit và xử lý lặp một lần theo mã sự kiện. Đối chiếu DB, tệp, thanh toán, audit, thu hồi session và làm mới báo cáo trước khi mở ghi. Ca log bị đứt hoặc tệp hỏng phải giữ hệ thống ở trạng thái an toàn. Cần lưu biên bản kết quả và người đối chiếu. Chưa diễn tập.

## Theo từng màn hình

Mỗi dòng đánh giá việc nghiệm thu trên phiên bản tích hợp hiện tại. Vai trò lấy từ screen spec. Cột bàn giao dùng phân công mới của nhóm. Dấu — là màn hình chưa được giao trong bảng mới. Hồ sơ lịch sử gồm kế hoạch kiểm thử trước đây (`2d4ebd7d:docs/build/working-plan.md`), [nghiệm thu Tester 1](#tester-1-baseline) và [build log của các thành viên](../build/build-log.md). Bằng chứng cũ không thay cho kiểm tra lại khi giao diện đã đổi.

| Screen | Bàn giao hiện tại | Vai trò trong spec | Trạng thái | Desktop / 360px và tình huống cần đối chiếu |
| --- | --- | --- | --- | --- |
| [S01](../spec/screens/S01-home-page.md) | — | Guest and all authenticated roles | Chưa kiểm chứng | Nội dung Home và điều hướng Catalog. Cần xác nhận lại hai kích thước. |
| [S02](../spec/screens/S02-about-dony.md) | — | Guest and authenticated users | Chưa kiểm chứng | Thông tin doanh nghiệp. Cần xác nhận lại hai kích thước. |
| [S03](../spec/screens/S03-contact.md) | — | Guest and authenticated users | Chưa kiểm chứng | Liên hệ và đường dẫn yêu cầu thiết kế. Cần xác nhận lại hai kích thước. |
| [S04](../spec/screens/S04-customer-sign-up.md) | — | Guest | Chưa kiểm chứng | Đăng ký và xác minh. Cần xác nhận lại hai kích thước. |
| [S05](../spec/screens/S05-customer-login.md) | — | Guest / Customer | Chưa kiểm chứng | Đăng nhập Customer và quay về trang trước. Cần xác nhận lại hai kích thước. |
| [S06](../spec/screens/S06-customer-forgot-password.md) | — | Guest | Chưa kiểm chứng | Yêu cầu khôi phục. Cần xác nhận lại hai kích thước. |
| [S07](../spec/screens/S07-customer-reset-password.md) | — | Guest with single-use token | Chưa kiểm chứng | Mã khôi phục hết hạn và dùng lại. Cần xác nhận lại hai kích thước. |
| [S08](../spec/screens/S08-staff-login.md) | Khánh | Invited Dony employee / active StaffAccount | Chưa kiểm chứng | Đăng nhập đúng miền và vai trò Staff. Cần xác nhận lại hai kích thước. |
| [S09](../spec/screens/S09-staff-forgot-password.md) | Khánh | Guest / Dony employee | Chưa kiểm chứng | Khôi phục Staff. Cần xác nhận lại hai kích thước. |
| [S10](../spec/screens/S10-staff-reset-password.md) | Khánh | Dony employee with single-use staff token | Chưa kiểm chứng | Đặt lại mật khẩu Staff. Cần xác nhận lại hai kích thước. |
| [S11](../spec/screens/S11-profile.md) | Khánh | Member | Chưa kiểm chứng | Quyền chủ sở hữu hồ sơ. Cần xác nhận lại hai kích thước. |
| [S12](../spec/screens/S12-change-password.md) | Khánh | Member | Chưa kiểm chứng | Đổi mật khẩu và thu hồi phiên. Cần xác nhận lại hai kích thước. |
| [S13](../spec/screens/S13-notifications.md) | Khánh | Authenticated user | Chưa kiểm chứng | Thông báo chỉ cho đúng người nhận. Cần xác nhận lại hai kích thước. |
| [S14](../spec/screens/S14-product-catalog.md) | — | Guest/Member | Chưa kiểm chứng | Áp dụng bộ lọc và mở đúng mẫu. Cần xác nhận lại hai kích thước. |
| [S15](../spec/screens/S15-product-detail.md) | — | Guest and authenticated user | Chưa kiểm chứng | Chuyển vật liệu sang thiết kế. Cần xác nhận lại hai kích thước. |
| [S16](../spec/screens/S16-admin-products.md) | Khánh | Sales Admin | Chưa kiểm chứng | Danh sách sản phẩm và bộ lọc. Cần xác nhận lại hai kích thước. |
| [S17](../spec/screens/S17-product-create.md) | Khánh | Sales Admin | Chưa kiểm chứng | Lưu sản phẩm hợp lệ. Cần xác nhận lại hai kích thước. |
| [S18](../spec/screens/S18-product-edit.md) | Khánh | Sales Admin | Chưa kiểm chứng | Sửa với version cũ. Cần xác nhận lại hai kích thước. |
| [S19](../spec/screens/S19-product-design-rules.md) | Khánh | Sales Admin | Chưa kiểm chứng | Lưu quy tắc và vùng in. Cần xác nhận lại hai kích thước. |
| [S20](../spec/screens/S20-design-tool.md) | — | Customer owner | Chưa kiểm chứng | Lưu và mở lại đúng phiên bản. Cần xác nhận lại hai kích thước. |
| [S21](../spec/screens/S21-remove-background.md) | — | Customer owner | Chưa kiểm chứng | Tách nền và kiểm tra quyền ảnh. Cần xác nhận lại hai kích thước. |
| [S22](../spec/screens/S22-product-mockups.md) | — | Customer owner | Chưa kiểm chứng | Kiểm tra góc mockup. Cần xác nhận lại hai kích thước. |
| [S23](../spec/screens/S23-virtual-try-on.md) | — | Customer owner | Chưa kiểm chứng | Consent và quota try-on. Cần xác nhận lại hai kích thước. |
| [S24](../spec/screens/S24-design-service-request.md) | Quốc Anh (phần nối) | Customer owner | Chưa kiểm chứng | Gửi yêu cầu dịch vụ. Cần xác nhận lại hai kích thước. |
| [S25](../spec/screens/S25-design-gallery.md) | — | Customer owner | Chưa kiểm chứng | Thư viện và quyền bản thiết kế. Cần xác nhận lại hai kích thước. |
| [S26](../spec/screens/S26-design-request-detail.md) | Quốc Anh (phần nối) | Customer owner | Chưa kiểm chứng | Phản hồi, duyệt và phí thiết kế. Cần xác nhận lại hai kích thước. |
| [S27](../spec/screens/S27-admin-sales-pipeline.md) | Quốc Anh | Sales Admin | Chưa kiểm chứng | Pipeline của Sales Admin. Cần xác nhận lại hai kích thước. |
| [S28](../spec/screens/S28-sales-pipeline.md) | Quốc Anh | Sales | Chưa kiểm chứng | Sales chỉ xem việc được giao. Cần xác nhận lại hai kích thước. |
| [S29](../spec/screens/S29-staff-design-workspace.md) | Quốc Anh | Lead owner (Sales) / Sales Admin | Chưa kiểm chứng | Chia sẻ phiên bản với Customer. Cần xác nhận lại hai kích thước. |
| [S30](../spec/screens/S30-create-order.md) | — | Customer owner | Chưa kiểm chứng | Tạo đơn từ đúng phiên bản. Cần xác nhận lại hai kích thước. |
| [S31](../spec/screens/S31-production-option.md) | — | Customer owner | Chưa kiểm chứng | Chọn phương án sản xuất. Cần xác nhận lại hai kích thước. |
| [S32](../spec/screens/S32-production-terms.md) | — | Guest/Customer | Chưa kiểm chứng | Điều khoản báo giá đã chốt. Cần xác nhận lại hai kích thước. |
| [S33](../spec/screens/S33-order-summary.md) | — | Customer owner | Chưa kiểm chứng | Tóm tắt và phí chỉ tính một lần. Cần xác nhận lại hai kích thước. |
| [S34](../spec/screens/S34-customer-orders.md) | — | Customer owner | Chưa kiểm chứng | Danh sách và bộ lọc trạng thái. Cần xác nhận lại hai kích thước. |
| [S35](../spec/screens/S35-customer-order-detail.md) | — | Customer owner | Chưa kiểm chứng | Duyệt mẫu và sửa mẫu. Cần xác nhận lại hai kích thước. |
| [S36](../spec/screens/S36-staff-orders.md) | Long | Sales Admin / Assigned Sales | Chưa kiểm chứng | Bộ lọc đơn của Staff. Cần xác nhận lại hai kích thước. |
| [S37](../spec/screens/S37-staff-order-detail.md) | Long | Sales Admin / Assigned Sales | Chưa kiểm chứng | Mở đúng đơn từ dashboard. Cần xác nhận lại hai kích thước. |
| [S38](../spec/screens/S38-customer-contract.md) | — | Customer owner | Chưa kiểm chứng | Ký đúng bản hợp đồng. Cần xác nhận lại hai kích thước. |
| [S39](../spec/screens/S39-admin-contract.md) | Long | Sales Admin | Chưa kiểm chứng | Thay bản hợp đồng chưa ký. Cần xác nhận lại hai kích thước. |
| [S40](../spec/screens/S40-order-payment.md) | — | Customer owner | Chưa kiểm chứng | Đặt cọc và thanh toán còn lại. Cần xác nhận lại hai kích thước. |
| [S41](../spec/screens/S41-payment-transactions.md) | Long | Sales Admin | Chưa kiểm chứng | Đối chiếu danh sách giao dịch. Cần xác nhận lại hai kích thước. |
| [S42](../spec/screens/S42-payment-transaction-detail.md) | Long | Sales Admin | Chưa kiểm chứng | Chi tiết giao dịch và hoàn tiền. Cần xác nhận lại hai kích thước. |
| [S43](../spec/screens/S43-contract-templates.md) | Long | Sales Admin | Chưa kiểm chứng | Tìm bản mẫu hợp đồng. Cần xác nhận lại hai kích thước. |
| [S44](../spec/screens/S44-contract-template-create.md) | Long | Sales Admin | Chưa kiểm chứng | Tạo mẫu. Cần xác nhận lại hai kích thước. |
| [S45](../spec/screens/S45-contract-template-edit.md) | Long | Sales Admin | Chưa kiểm chứng | Sửa mẫu đã có version. Cần xác nhận lại hai kích thước. |
| [S46](../spec/screens/S46-production-planning.md) | Long | Sales Admin | Chưa kiểm chứng | Công suất và quyền bắt đầu sản xuất. Cần xác nhận lại hai kích thước. |
| [S47](../spec/screens/S47-analytics.md) | Thành | Sales Admin | Đã đạt | Bảng hoàn tất và khôi phục bước Journey. 1440 và 360px đạt cho luồng Overview/Journey. |
| [S48](../spec/screens/S48-staff-accounts.md) | Khánh | System Admin | Chưa kiểm chứng | Quản trị tài khoản và thu hồi phiên. Bỏ qua System Admin theo yêu cầu. |
| [S49](../spec/screens/S49-system-configuration.md) | Thành | System Admin | Chưa kiểm chứng | Cấu hình thực dùng và xác thực lại. Bỏ qua System Admin theo yêu cầu. |
| [S50](../spec/screens/S50-system-logs.md) | Thành | System Admin | Chưa kiểm chứng | Lọc audit và mở đúng đối tượng. Bỏ qua System Admin theo yêu cầu. |

## Bằng chứng nhóm cần bổ sung để ký chung

Ngày 21/11, kiểm tra UX trên Edge localhost ở 1440×900 và 360×900. Với Sales Admin, cả Overview và Journey vừa chiều rộng trang. Escape đóng bảng AI và trả focus về nút mở ở cả hai kích thước. Trên điện thoại, focus nằm trong bảng AI khi bảng mở. Với dữ liệu mô phỏng, ở cả hai kích thước đã thao tác checkbox cấu hình, thử lại sau lỗi tải nhật ký và mở chi tiết sự kiện. Quyền và luồng lưu bằng phiên System Admin thực tế vẫn chưa kiểm chứng trong đợt này.

| Hành trình liên quan đến Thành | Bàn giao cần có | Trạng thái |
| --- | --- | --- |
| Lead → yêu cầu thiết kế → phiên bản duyệt và phí | Quốc Anh cung cấp mã yêu cầu/phiên bản synthetic; Long xác nhận phí trên hợp đồng; Thành đối chiếu phần phí trong doanh thu S47. | Chưa kiểm chứng |
| Duyệt mẫu → hợp đồng → thanh toán → hoàn tất hoặc hoàn tiền | Long cung cấp mã đơn, mốc tạo/hoàn tất và các giao dịch được chấp nhận; Thành đối chiếu cùng kỳ, cùng đơn và cùng mã báo cáo. | Chưa kiểm chứng |
| Staff → công việc theo quyền → báo cáo hoặc cấu hình | Khánh bàn giao vai trò và điều hướng S08–S13/S48; Thành đối chiếu phiên, quyền xem và quyền tải S47. Ca trực tiếp System Admin tiếp tục được bỏ qua. | Chưa kiểm chứng |
| Tổng hợp ký nghiệm thu | Thành ghép bằng chứng của Quốc Anh, Long và Khánh với kết quả S47/S49/S50 trên cùng bản tích hợp, ghi riêng desktop và 360px. | Chưa kiểm chứng |

Bằng chứng bàn giao cần ghi screen, tình huống, commit, vai trò, dữ liệu synthetic, kỳ vọng, thực tế, kích thước desktop/360px và người kiểm tra chéo. Khi có sai khác, ghi mã lỗi và kết quả chạy lại trước khi đổi trạng thái.

## Thành kiểm tra chéo đơn và tiền của Long · 27/11/2026

Nền `dev@a090093`, nhánh `dev-thanh-order-crosscheck`, gồm bản sửa cột chiết khấu. Thành dùng Customer của đơn và Sales Admin trên hai app localhost. Các dòng dưới đây bổ sung cho ma trận ngày 21/11.

| Ngày Việt Nam | Đơn hoàn tất | Doanh thu VND | Thực thu ròng VND | Mã Overview đã đối chiếu |
| --- | --- | ---: | ---: | --- |
| 09/11/2026 | 0 | 0 | 0 | `2e79ca1c-013f-4709-a031-6c930f9042e1` |
| 10/11/2026 | SO-2026-0022, SO-2026-0029 | 3.560.000 | 40.640.000 | `4e39c067-bc3f-4dfb-854f-d10daf6bdaec` |
| 11/11/2026 | SO-2026-0053 | 2.830.000 | 4.610.000 | `186033ec-fbf7-4706-80f3-0a6c6e51f390` |

Mỗi báo cáo lấy từ 00:00 đến trước 00:00 hôm sau (UTC+7). Tổng hợp đồng trong bảng hoàn tất và tổng giao dịch theo ngày quyết toán đã đối chiếu riêng với PostgreSQL. Tiền cọc của đơn đang xử lý có thể vào thực thu trước ngày ghi nhận doanh thu.

| Phạm vi | Kết quả kiểm tra |
| --- | --- |
| S36/S37/S39/S41/S42 | Tìm đúng SO-2026-0022. Customer và Sales Admin cùng thấy Completed, hợp đồng đã ký 1.780.000 VND. Chi tiết ba lần thử khớp danh sách giao dịch. Cọc lỗi 890.000, cọc thành công 890.000 và số dư thành công 890.000 cho thực thu 1.780.000 VND. |
| Đơn Complex SO-2026-0034 | Yêu cầu `3bb209ca-bd1c-4f94-9abf-8400d42139a0` và hợp đồng `ac4a12b5-7e9e-40d8-98a1-8192a686ecfc` cùng có phí 300.000 VND. Đơn thật của bộ dữ liệu lớp ở AwaitingDeposit, đã duyệt mẫu, đã ký, tổng 2.080.000 VND. Trong giao dịch thử dùng handler Customer/Sales Admin, cọc lỗi rồi thử lại thành công làm thực thu tăng 1.040.000 VND, doanh thu tăng 0. Sau sản xuất, giao hàng, xác nhận nhận và thanh toán số dư, doanh thu và thực thu mỗi chỉ số tăng tổng cộng 2.080.000 VND, trong đó phí thiết kế ghi nhận 300.000 VND. Sau rollback đã truy vấn lại thấy AwaitingDeposit và 0 lần thanh toán. |
| S43–S46 | Handler Sales Admin tạo mẫu nháp v1, lưu v2, tìm lại v2 và trả 409 khi lưu từ phiên bản cũ. Dữ liệu thử đã rollback. S46 trả InProduction và ưu đãi 250.000 VND cho SO-2026-0012. |
| S47 và file xuất | Đã sửa cột discount từng ghi 0 cho đơn ghép. Báo cáo 10/11 khớp đơn gốc 44/44 dòng, gồm 8 đơn có chiết khấu. CSV `c45f1f3a-3d01-40e0-97c8-ab9b9e7d5eaa` có 44 dòng. SO-2026-0012 có tiền hàng 15.500.000, trừ 250.000, cộng vận chuyển 30.000, tổng 15.280.000 VND. Bấm Apply để tạo bản có cột đã sửa khi xem lại kỳ cũ. |
| Giao diện và lỗi | Edge localhost ở 1440px và 360px mở từ bảng hoàn tất S47 sang đúng SO-2026-0022 tại S37. Overview vừa chiều rộng ở cả hai. API báo cáo khi chưa đăng nhập trả 401, bộ lọc trạng thái sai ở S36 và kỳ đảo ngày ở S47 trả 422. |

Phần tiền và kỳ báo cáo của Thành đã đối chiếu trên nền này. Vẫn cần bàn giao request/phiên bản của Quốc Anh, xác nhận của Long về đổi phí S49 giữa hai đơn và ca công suất chung S19 → S46 với Khánh. Khánh còn đối chiếu điều hướng theo quyền. Các điều kiện restore cô lập, worker trên môi trường triển khai và email sản xuất ở phần vận hành vẫn mở.
