# ST-E2E-004 · run-004 · Independent follow-up

**PASS · 5/5 supplemental checks.** With [run-003](../run-003_2026-12-22/result.md), all 12 original defects on `91f94c12` are Verified. The lead retains the closure decision. BUG-56–60 are outside this release.

[Case register](../../../test_cases.md) · [Defect register](../../../bug_report.md) · [Test plan §6](../../../../../test_plan.md#6-defect-handling-and-regression) · [Evidence index](#evidence-index)

## Scope and method

- Staff Production, outside a release cycle. N.A. used Claude Code in Claude 19.39161.7 with Chrome 156.0.8078.129 on Windows 10. Approximately 19:53–20:13 ICT (UTC+07:00), 22 December 2026.
- The tester inferred the build from main and the successful Staff deployment, rechecked at 20:12. The app did not display a SHA. The GitHub Staff status on [91f94c12](https://github.com/ankhanhwork/weavelink-project/commit/91f94c12) succeeded at 17:55 ICT. Git history includes the original fix.
- The tester used demo accounts and keyboard navigation with JavaScript measurements. The supplied images show individual states. Key sequences, offsets, response codes and record comparisons come from the completed form. Evidence review by Thanh / Codex on dev-thanh-staff-retest-supplement from a693748a. No new live run during intake.

## Supplemental checks

### BUG-35

**Verified** · Sales Admin · Products at 1440 px · 01

[Original failure](../../../05_ui_accessibility/ST-UI-002_pipeline-and-design-workspace/run-002_2026-12-21/result.md) · [Earlier evidence](../run-003_2026-12-22/result.md#bug-35) · [Fix a61d533c](https://github.com/ankhanhwork/weavelink-project/commit/a61d533c)

With 20 rows displayed out of 84, Tab to the named Products table region and press ArrowRight. Only the region should move.

The document was 1425 px wide in a 1440 px viewport. The 1103 px region held 1219 px of content. Its horizontal position went from 0 to 40 px while the page stayed at 0. This completes the [desktop product list check](../../../05_ui_accessibility/ST-UI-004_products-planning-analytics/run-001_2026-12-21/result.md) alongside the earlier mobile results.

### BUG-36

**Verified** · Sales · Pipeline board · 02–07

[Original failure](../../../05_ui_accessibility/ST-UI-002_pipeline-and-design-workspace/run-002_2026-12-21/result.md) · [Earlier evidence](../run-003_2026-12-22/result.md#bug-36) · [Fix a61d533c](https://github.com/ankhanhwork/weavelink-project/commit/a61d533c)

Use Tab alone to reach the Sales pipeline region. Check the visible outline. Press Right, then Left, at both widths.

Tab 22 reached the outlined board at 1440 and 360 px. The region was 1120 and 328 px wide respectively, with 1216 px of content. At each width its scroll offset moved 0 → 40 → 0 px. The page stayed still. The desktop start and return captures have identical bytes. The middle capture shows the shift. The sequence and key events are reported by the tester.

### BUG-37

**Verified** · Sales Admin · Products, Payments and Analytics at 1440 px · 08, 10–15

[Original failure](../../../05_ui_accessibility/ST-UI-003_orders-contracts-payments/run-001_2026-12-21/result.md) · [Earlier evidence](../run-003_2026-12-22/result.md#bug-37) · [Fix a61d533c](https://github.com/ankhanhwork/weavelink-project/commit/a61d533c)

After loading, use Tab to check the sort, payment purpose, period and filter controls. Each should display a clear outline.

Last updated, All purposes, the period picker, product, segment and organization filters all showed solid blue focus outlines. The tester also reported three chart interval selectors passed. The earlier run covered the loaded PDF. See the [additional UI failure](../../../05_ui_accessibility/ST-UI-004_products-planning-analytics/run-001_2026-12-21/result.md) and the separate inner date observation below.

### BUG-38

**Verified** · Sales Admin · Product previews at 1440 px · 16–18

[Original failure](../../../05_ui_accessibility/ST-UI-004_products-planning-analytics/run-001_2026-12-21/result.md) · [Earlier evidence](../run-003_2026-12-22/result.md#bug-38) · [Fix a61d533c](https://github.com/ankhanhwork/weavelink-project/commit/a61d533c)

Use Tab to reach Catalog preview on Create, Edit and Design rules. Use ArrowDown to scroll the focused panel without saving.

Tab presses 46, 48 and 153 respectively reached the outlined panels. Each 868 px panel moved from 0 to 40 px. Content heights were 1004, 1097 and 1097 px. No product was edited or saved.

### BUG-40

**Verified** · Sales Admin · Lead edit and second-tab logout · 19–20

[Original failure](../../../08_reliability/ST-REL-001_staff-session-ends-during-an-action/run-001_2026-12-21/result.md) · [Earlier evidence](../run-003_2026-12-22/result.md#bug-40) · [Fix a61d533c](https://github.com/ankhanhwork/weavelink-project/commit/a61d533c)

Edit a demo phone field in tab A. Log out from tab B in the same session. After confirming expiry, attempt a blocked save. Expect both warnings, the original return path and unchanged data.

The session endpoint returned a real 401 after logout. The tester intercepted the save in the browser and returned a simulated 401. The screen showed that the session ended and changes were not saved. Sign-in returned to the same record. The tester found the same phone, version 39 and update time. No edit reached the server. The no-save observation below concerns a different path.

## Additional observations

1. **Refresh before Save · 21.** With a draft still being typed, logout in another tab was followed by a real 401 on the next read about seven seconds later. The draft disappeared and login showed only the session-expired message. [S54](../../../../../../spec/screens/S54-sales-case-page.md) distinguishes an expired session from an unsuccessful command. [S08](../../../../../../spec/screens/S08-staff-login.md) defines the corresponding notices. This was a read with no save attempt. Review whether a dirty draft should also trigger the unsaved warning. Keep the session redirect and avoid storing draft contact data after logout.
2. **Analytics date fields · 09.** Inside the period picker, From and Through had weaker focus feedback than the trigger. The tester measured a 0.8 px border and a 3 px ring at 15% opacity on From. The change was still visible. [S47](../../../../../../spec/screens/S47-analytics.md) calls for visible focus. Check the indicator contrast on each field before classifying this as a separate defect.

## Cleanup and limits

The tester reported final logout and a session 401 at about 20:13. No product or lead changes were submitted. No provider usage was reported. This evidence covers the original defect checks only. It does not establish full release acceptance.

## Evidence index

Archive `staff-retest-91f94c12-bo-sung.zip` · SHA-256 `5bb3b86a12c0cd552fc09ea13ab7933a1af856e621216355610769d3deac0ee2`. All 22 CRC checks passed. All 21 JPEGs were reviewed. The 20 linked images are unchanged copies, including the tester’s blurred demo cards and synthetic analytics. The Payments image contains transaction amounts and timestamps. It and the identifying TXT remain in the private archive. Pixel sizes below are file dimensions.

| ID | Observation | File | Pixels or type | SHA-256 |
|---|---|---|---|---|
| 01 | Products horizontal scroll | [35_products_1440_bang-cuon-40px.jpg](35_products_1440_bang-cuon-40px.jpg) | 743 × 464 | `e6ef7e95f1a2b66fb6495c667a8374ff46085bbfd8e6e861b15722ebcd46e56f` |
| 02 | Board before, desktop | [36_1440_1_truoc_0px.jpg](36_1440_1_truoc_0px.jpg) | 743 × 464 | `e83dcd8abc08b2cc5b5e5dfbd3882fbf86a8e450b1f3d604c1bf1e55ff2c5cbd` |
| 03 | Board after Right, desktop | [36_1440_2_mui-ten-phai_40px.jpg](36_1440_2_mui-ten-phai_40px.jpg) | 743 × 464 | `3bf6822573649c6f0225c0c1cc6814a48e89b9bc42c3e1be708eebf2c6acd702` |
| 04 | Board after Left, desktop | [36_1440_3_mui-ten-trai_0px.jpg](36_1440_3_mui-ten-trai_0px.jpg) | 743 × 464 | `e83dcd8abc08b2cc5b5e5dfbd3882fbf86a8e450b1f3d604c1bf1e55ff2c5cbd` |
| 05 | Board before, mobile | [36_360_1_truoc_0px.jpg](36_360_1_truoc_0px.jpg) | 417 × 927 | `3f4f36a620da8602862a924a08f027ab29147f8279b212e6864b2acb0c6180c1` |
| 06 | Board after Right, mobile | [36_360_2_mui-ten-phai_40px.jpg](36_360_2_mui-ten-phai_40px.jpg) | 417 × 927 | `b135a58b777bb52a8c076c81775d89dae38c815c557e8fb38e5217783ce37719` |
| 07 | Board after Left, mobile | [36_360_3_mui-ten-trai_0px.jpg](36_360_3_mui-ten-trai_0px.jpg) | 417 × 927 | `8c6b24049ce4d87198a1b84de2acc5c3e9c86c6dff35bac56c597da6b283944e` |
| 08 | Chart interval | [37_analytics_khoang-bieu-do.jpg](37_analytics_khoang-bieu-do.jpg) | 743 × 464 | `4ae2fb083e4f2f2e175bfc40a6c81a424073ad222a22cfc94c8d0b70001a5691` |
| 09 | Inner date field observation | [37_analytics_o-ngay-ben-trong.jpg](37_analytics_o-ngay-ben-trong.jpg) | 743 × 464 | `fa710e97d45adca6235e8390b8752aadc3e79dae3a04c90834d839f23b308c1f` |
| 10 | Segment filter | [37_analytics_phan-khuc.jpg](37_analytics_phan-khuc.jpg) | 743 × 464 | `ef1c9a1efef2aa5147a7e176a5c8347a915a014e8140fce2db6f7fccd83cad4a` |
| 11 | Product filter | [37_analytics_san-pham.jpg](37_analytics_san-pham.jpg) | 743 × 464 | `295895a69bbd26a170b17e64e860f1d7fefbf02de8aaecb8e47283038a0eb97e` |
| 12 | Period picker | [37_analytics_thoi-gian.jpg](37_analytics_thoi-gian.jpg) | 743 × 464 | `a52723cdb4322b6de8667c0dbda706d1eac7501889b55f90e167290c4a40619c` |
| 13 | Organization filter | [37_analytics_to-chuc.jpg](37_analytics_to-chuc.jpg) | 743 × 464 | `fea7b58d8cb5e50c6f9664d90f565c994155ce5b5b4522ce640f4b3f2a7c9b4f` |
| 14 | Payments purpose filter | Private · `37_payments_muc-dich.jpg` | 743 × 464 | `bd2b154f9275f5c4b9720a1c9e2427e23b507a3a0e2be25113ef558810991a3a` |
| 15 | Products sorting | [37_products_sap-xep.jpg](37_products_sap-xep.jpg) | 743 × 464 | `e298b90c1d5f1ccf38471c697ab8a9dfb9ca57b2ce46084c9209494c8066b7df` |
| 16 | Create preview | [38_create.jpg](38_create.jpg) | 743 × 464 | `0065f11161cc00d91d87a14d544cc4f0951363383f4d55cfdda07e13b4fabf66` |
| 17 | Design rules preview | [38_design-rules.jpg](38_design-rules.jpg) | 743 × 464 | `df6732bd06f0a404f33781fe09c27d75a8ea216af57a33110ec9725f6355e299` |
| 18 | Edit preview | [38_edit.jpg](38_edit.jpg) | 743 × 464 | `1a990043068ce695277bd9b8132bcc278b8590abd50a8c645bd5acdf5dca222c` |
| 19 | Attempted save warning | [40_tab-A_bao-het-phien.jpg](40_tab-A_bao-het-phien.jpg) | 1280 × 800 | `25efb6ce1750460b11198eb1776465145b4f728c1a28bb3a9308635e8650d6b6` |
| 20 | Second tab after logout | [40_tab-B_da-dang-xuat.jpg](40_tab-B_da-dang-xuat.jpg) | 372 × 464 | `3ed59325c0110232e8ecf08d2da3da9bcbe90f8c28ec57d89f4f02e54c07bbec` |
| 21 | Refresh before save observation | [40_tu-tai-lai_khong-bao-chua-luu.jpg](40_tu-tai-lai_khong-bao-chua-luu.jpg) | 743 × 464 | `194cf4c71810bd259d042fb1eca516f2bbd3b062586f405f77f0d6935fbbcad0` |
| 22 | Completed form | Private · `Staff-5-muc-bo-sung-da-dien.txt` | TXT | `ffe6b833da1f3a8c4cc5203c332d9dcc7aeffba209d9e03f14142e862546774a` |
