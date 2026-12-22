# ST-E2E-004 · run-003 · Independent Staff retest

**12 of 12 submitted checks passed. Seven defects meet the verification criteria.** BUG-35–38 and BUG-40 remain Resolved pending the specific steps below. No failure in the submitted scope, no blocked form item and no closure by the lead.

- [Staff register](../../../test_cases.md) · [Defects](../../../bug_report.md) · [Test plan §6](../../../../../test_plan.md#6-defect-handling-and-regression) · [Earlier developer run](../run-002_2026-12-22/result.md)
- Production Staff, main `91f94c12`, [release #205](https://github.com/ankhanhwork/weavelink-project/pull/205). The submitted build contains the three application fix commits below. The later fix `65f1fe0e` is outside this release.
- Tester N.A. using Claude Code, separate from the fix author. Recorded time 2026-12-22 19:16. The form omitted the offset, end time, browser version, OS and tool version. Evidence review by Thanh / Codex on 22 December, branch dev-thanh-staff-retest-evidence from 477efc14.
- Targeted retest of the 12 release items using demo roles. Read each row as a report by N.A. The screenshots corroborate screen states. Counts, response codes, focus methods and event sequences come from the written observations. No full release walkthrough or new live test was performed during intake.
- The tester reported no saved changes to customer profiles, products or contracts. Session cleanup and provider usage during the original run are unknown. The review used only the submitted files and local Git history.

## Decision

The independent result covers the form as written. The formal decision also checks the original failure steps. Scripted focus can show a visible outline without demonstrating Tab reachability. A simulated service outage can demonstrate the specific error and retry behavior in BUG-50 and BUG-51. It cannot demonstrate session revocation.

The extra unassigned-card contact finding belongs to [BUG-57](../../../bug_report.md). The reported foreground #64748b and background #fff5f5 give 4.45 to 1, below 4.5 to 1. The original BUG-34 concerned empty columns and inactive labels. BUG-57 remains Resolved on dev and needs its own release retest.

## Findings

### BUG-34

**Verified** · Sales and Sales Admin · [ST-UI-002 run-002](../../../05_ui_accessibility/ST-UI-002_pipeline-and-design-workspace/run-002_2026-12-21/result.md) step 3; [ST-UI-003 run-001](../../../05_ui_accessibility/ST-UI-003_orders-contracts-payments/run-001_2026-12-21/result.md) step 3 · Fix `a61d533c` · [Evidence index](#evidence-index) 01, 02

Check empty columns and inactive labels for contrast. Three empty columns used #52627a. All 73 Sales text samples passed. The tester also reported no failures on Products, Contracts, Payments or Analytics. See BUG-57 separately.

### BUG-35

**Resolved** · Sales and Sales Admin · [ST-UI-002 run-002](../../../05_ui_accessibility/ST-UI-002_pipeline-and-design-workspace/run-002_2026-12-21/result.md) step 2; [ST-UI-003 run-001](../../../05_ui_accessibility/ST-UI-003_orders-contracts-payments/run-001_2026-12-21/result.md) step 2 · Fix `a61d533c` · [Evidence index](#evidence-index) 03, 04, 05

Keep the page within the viewport and scroll wide tables internally. Both list views and Categories stayed at 360 px. Filters spanned x=40–344 and Categories moved 40 px. Contract detail and template edit also fit. The 1440 px Products list width was not reported.

### BUG-36

**Resolved** · Sales · [ST-UI-002 run-002](../../../05_ui_accessibility/ST-UI-002_pipeline-and-design-workspace/run-002_2026-12-21/result.md) step 4 · Fix `a61d533c` · [Evidence index](#evidence-index) 06

Reach and scroll the board by keyboard. At 1440 px a script set focus, a solid outline appeared and ArrowRight moved the board 0 → 40 px. Tab entry without a script remains unproven.

### BUG-37

**Resolved** · Sales Admin · [ST-UI-003 run-001](../../../05_ui_accessibility/ST-UI-003_orders-contracts-payments/run-001_2026-12-21/result.md) step 4 · Fix `a61d533c` · [Evidence index](#evidence-index) 07, 08, 09

Show a visible keyboard focus indicator on preview and filters. Tab reached the loaded PDF and the blue outline disappeared on leaving. Payments and Analytics showed focus after loading. Filter focus was scripted. Products sorting is missing.

### BUG-38

**Resolved** · Sales Admin · [ST-UI-004 run-001](../../../05_ui_accessibility/ST-UI-004_products-planning-analytics/run-001_2026-12-21/result.md) step 4 · Fix `a61d533c` · [Evidence index](#evidence-index) 10

Reach and scroll each product side panel by keyboard. On Create a script focused the preview, then ArrowDown moved it 40 px. Edit and Design rules were not covered.

### BUG-40

**Resolved** · Sales · [ST-REL-001 run-001](../../../08_reliability/ST-REL-001_staff-session-ends-during-an-action/run-001_2026-12-21/result.md) step 2 · Fix `a61d533c` · [Evidence index](#evidence-index) 11

Show expired-session and unsaved-change warnings and retain the return path. The simulated 401 displayed both warnings. The tester reported the case return path and unchanged phone. The original Sales Admin scenario with second-tab logout remains untested independently.

### BUG-50

**Verified** · Sales and Sales Admin · [ST-UAT-005 run-001](../../../04_uat/ST-UAT-005_quote-history/run-001_2026-12-22/result.md), steps 2–3 · Fix DB 20261222090315, UI `23781c89` · [Evidence index](#evidence-index) 12, 13, 14

Distinguish a confirmed empty result from a failed read and recover. Sales saw a 200 and zero versions. Admin saw a simulated 503 with Retry, then a real 200 with 212 versions. The earlier count of 210 was a different observation.

### BUG-51

**Verified** · Sales Admin · [ST-E2E-003 run-001](../../../03_e2e/ST-E2E-003_local-staff-regression/run-001_2026-12-22/result.md) step 2 · Fix `493814dc` · [Evidence index](#evidence-index) 15, 16

Identify the correct unavailable service and recover on Retry. A simulated 503 showed the Contracts warning and Retry. A real 200 then returned nine templates.

### BUG-52

**Verified** · Sales and Sales Admin · [ST-E2E-003 run-001](../../../03_e2e/ST-E2E-003_local-staff-regression/run-001_2026-12-22/result.md) step 3 · Fix `493814dc` · [Evidence index](#evidence-index) 17, 18

Restore the original Pipeline list after viewing a case. Browser Back and the Pipeline link restored three Sales and 20 Admin rows. The tester confirmed the same URL and order.

### BUG-53

**Verified** · Sales and Sales Admin · [ST-E2E-003 run-001](../../../03_e2e/ST-E2E-003_local-staff-regression/run-001_2026-12-22/result.md) step 4 · Fix `493814dc` · [Evidence index](#evidence-index) 19, 20, 21

Recover from no SKU matches without fetching every product editor. WL-NOTEXIST-999 gave zero results. WL-JACKET-108 gave one result with an image. The tester reported two successful search reads and no per-row editor reads.

### BUG-54

**Verified** · Sales · [ST-E2E-003 run-001](../../../03_e2e/ST-E2E-003_local-staff-regression/run-001_2026-12-22/result.md) step 5 · Fix `493814dc` · [Evidence index](#evidence-index) 22

Keep long contact links inside the mobile page. The email wrapped to two lines within its 197 px container. Reported document width matched the 360 px viewport.

### BUG-55

**Verified** · Sales Admin and System Admin · [ST-E2E-003 run-001](../../../03_e2e/ST-E2E-003_local-staff-regression/run-001_2026-12-22/result.md) step 6 · Fix `493814dc` · [Evidence index](#evidence-index) 23, 24

Check notification timestamps and the Buyer org ID label. All 88 notification and 66 log text samples passed the reported contrast check. Both affected labels used #52627a. The report gives no separate mobile measurement.

## Evidence index

The original private archive `staff-retest-91f94c12.zip` has SHA-256 `8d9d18381f902d075d83a9fbbdc19c6be30beeeb3e36b81395db89102ad5e0a6`. All 26 members passed CRC checks. All 24 JPG names match the corresponding TXT rows. The completed form and TXT agree on the build and twelve passes.

Eight reviewed JPGs are byte-for-byte copies. The other originals remain in the private ZIP because they contain participant or customer information, internal identifiers, payment information or contract details. Only the sanitized observations and file digests are shared for those records. Image dimensions refer to the encoded files, which can differ from CSS viewport widths.

| ID | Source file | Size in pixels or type | Copy | SHA-256 |
|---|---|---|---|---|
| 00 | `00_phieu-da-dien.png` | 1000 × 5157 | Private | `b20b620bc19fd5d9961e3ff3bfe667b425bba45cf00f56281316420a4456aed6` |
| 01 | `34_admin_pipeline_the-chua-giao_4.45.jpg` | 258 × 270 | Private | `bc21136ce147560865ae33d0004654c44380f41f5f94d14388db1d0ea621c82b` |
| 02 | `34_sales_pipeline_cot-trong.jpg` | 743 × 464 | Private | `55ccc5f454248ff911827ee598f25376ab7fa490cdde2ed8caa753f2eeee0d31` |
| 03 | `35_admin_categories_360_cuon-phim.jpg` | 417 × 927 | [View](35_admin_categories_360_cuon-phim.jpg) | `86d8d85a78f025e02a8cc082f42f28d66e3d05780f23995b8db56a093aa7b681` |
| 04 | `35_admin_pipeline_bo-loc_360.jpg` | 417 × 927 | Private | `48d5ca5281565f08f438f93790d205ac95fd154cf5c4a51f33b9ce72868b5151` |
| 05 | `35_sales_pipeline_360.jpg` | 417 × 927 | Private | `c869d3ad4cd68dc057c0c40e8330641f03600cfb8296a0ab2d9dc21c9aed7f04` |
| 06 | `36_sales_pipeline_ban-phim.jpg` | 743 × 464 | Private | `f3bc9903cf0a0c694a2591bdd4b0aecdd3270314ff4e08157539e7d573108028` |
| 07 | `37_admin_analytics_focus.jpg` | 743 × 464 | Private | `72eed4277f6ab3e6b64fcc3e840197052892ac4836d95a1bd2f8735404089543` |
| 08 | `37_admin_payments_focus.jpg` | 743 × 464 | Private | `773ed1a61e5cc4475618d9eb6e003bf4cdf58d4da4768f51221e95aac4a26ba0` |
| 09 | `37_admin_pdf_focus.jpg` | 743 × 464 | Private | `ebfbfa9e1820470a4adcbad3e4280ac8523ab0d430d1cb9993d565a2962ae232` |
| 10 | `38_admin_san-pham_xem-truoc.jpg` | 743 × 464 | [View](38_admin_san-pham_xem-truoc.jpg) | `805ee24b82fbed340cda70a7fb180e81f559135b48360754233a5fc18ce1724a` |
| 11 | `40_sales_het-phien_401.jpg` | 743 × 464 | [View](40_sales_het-phien_401.jpg) | `72c3ef09fbc25d09d782dc7b373f10964094630cdc61effb6c0174fe8186a90b` |
| 12 | `50_admin_bao-gia_212-phien-ban.jpg` | 743 × 464 | Private | `d7a0474f0ff855fb294eee5fd05ff81642074bced35e681bd1482deb9391615e` |
| 13 | `50_admin_bao-gia_loi-503.jpg` | 743 × 464 | Private | `1109a49703d69e546e047c857ea9272af121ee54ca73cd05cec0fd2268198516` |
| 14 | `50_sales_bao-gia_trong.jpg` | 743 × 464 | Private | `0660cd1f88e4e6524142e573a52f0179d98b7e8b026743d91b1deaf13261cbcb` |
| 15 | `51_admin_hop-dong_loi-503.jpg` | 743 × 464 | [View](51_admin_hop-dong_loi-503.jpg) | `cf71d62ba28cf301487c9fad454c580680046eb3a01f99991e5f3d525c424b7f` |
| 16 | `51_admin_hop-dong_sau-retry.jpg` | 743 × 464 | [View](51_admin_hop-dong_sau-retry.jpg) | `a2ed40671e2a9f48775404711c10b8831eab13b43bba7f948c7c836bc36b2484` |
| 17 | `52_admin_quay-lai_20-dong.jpg` | 743 × 464 | Private | `deedbc6cab2d2e414fc3dd99702251ad47b2e1706bf7f0ed3066179b50444a1f` |
| 18 | `52_sales_quay-lai_3-dong.jpg` | 743 × 464 | Private | `75de966c6ec545e597e2cdccb667a54628ba63cbd61a7bde6309b094fee70af4` |
| 19 | `53_admin_sku_0-ket-qua.jpg` | 743 × 464 | [View](53_admin_sku_0-ket-qua.jpg) | `64bddc565874470d3eb7169c5304872f5a236d207db6e8851222a8ecdcc0d340` |
| 20 | `53_admin_sku_1-ket-qua.jpg` | 743 × 464 | [View](53_admin_sku_1-ket-qua.jpg) | `cfe8feb4cd7f94948709874f10ebf58ec651f414022f4258cbd8c0f00a361852` |
| 21 | `53_sales_sku_1-ket-qua.jpg` | 743 × 464 | [View](53_sales_sku_1-ket-qua.jpg) | `0fb585a0fca9054e13f3f15086e3730a9c0ba74c9ea7a214127570741e697753` |
| 22 | `54_sales_khach-hang_360.jpg` | 417 × 927 | Private | `d10dd886c9f1227a050670be680d2fe66d5884f667e53a3fb24c967b892f9453` |
| 23 | `55_admin_thong-bao.jpg` | 743 × 464 | Private | `adc7b455716b13825f002e6fcc63d98283df193f43a72c8ec0ff08bb9aa315b8` |
| 24 | `55_system-admin_nhat-ky.jpg` | 743 × 464 | Private | `6e640d8c59648da8b68041192dd1062badb477795d758b6f76f64193bd1ae464` |
| 25 | `Staff-retest.txt` | TXT | Private | `cfa2d8a2c362681e18ac72492acb643a9e0ce0f52dec4e9e099c58e3ac68f742` |
