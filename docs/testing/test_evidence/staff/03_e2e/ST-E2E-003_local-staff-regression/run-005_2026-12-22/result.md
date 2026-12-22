# ST-E2E-003 · run-005 · Independent Staff retest

**7/7 form items passed** on [dev 4a17a2ec](https://github.com/ankhanhwork/weavelink-project/commit/4a17a2ec806068d18bd090a3e9a00ea2b6e3f974). BUG-56 through BUG-60 move from Resolved to Verified. BUG-37 and BUG-40 retain their previous Verified status. The last two checks address the [additional observations](../../ST-E2E-004_production-release/run-004_2026-12-22/result.md#additional-observations) on the earlier release. Lead review and release regression remain open.

[Case history](../../../test_cases.md#execution-history) · [Staff register](../../../bug_report.md) · [Developer checks](../run-004_2026-12-22/result.md) · [Verification criteria](../../../../../test_plan.md)

## Run conditions

- 22 December 2026, 21:04–21:21 UTC+7. N.A. used Claude Code, independently of the developer. This is a review of the submitted results. No new browser session was run during import.
- Clean clone reported at `4a17a2ec806068d18bd090a3e9a00ea2b6e3f974`. Git ancestry confirms [65f1fe0e](https://github.com/ankhanhwork/weavelink-project/commit/65f1fe0e) for BUG-56–60 and [90bb4962](https://github.com/ankhanhwork/weavelink-project/commit/90bb4962) for the two follow-ups. Windows 10, Node 24.16.0, local Staff build served by next start at http://localhost:3001.
- Sales Admin and Sales demo sessions. Chrome 156 with browser automation, keyboard input, accessibility tree, scripted WCAG contrast calculation and network inspection. Emulated 1440 × 900 and 360 × 800 at browser zoom 100%. Yellow boxes are tester annotations.
- The tester ran the three [Playwright checks](https://github.com/ankhanhwork/weavelink-project/blob/4a17a2ec806068d18bd090a3e9a00ea2b6e3f974/tests/e2e/staff-accessibility.e2e.mjs) in Chrome 159 before the UI checks to isolate sessions. From 21:07:17 to 21:08:01 all three passed in 41.3 s. The two PNGs reproduce the recorded output with local paths removed. They are reconstructions. The original terminal log was not supplied.
- No business changes reported. The tester signed out of both demo accounts and stopped the local server.

## BUG-56

**Verified** · [Pipeline failure](../../../05_ui_accessibility/ST-UI-002_pipeline-and-design-workspace/run-003_2026-12-22/result.md) · [Shared badge](../../../05_ui_accessibility/ST-UI-004_products-planning-analytics/run-002_2026-12-22/result.md)

Compare visible labels with the accessibility tree on Board and List at both widths, collapse and reopen Lead, then switch views. List was announced as List. All 16 Sales Admin cards (14 with Lead folded) and both Sales cards matched. Folded names included the stage and count. Bell names included the visible 99+ and 20 counts. The tester recorded the tree values in annotations without opening notifications.

## BUG-57

**Verified** · [Planning](../../../05_ui_accessibility/ST-UI-004_products-planning-analytics/run-002_2026-12-22/result.md) · [Cards](../../../05_ui_accessibility/ST-UI-002_pipeline-and-design-workspace/run-003_2026-12-22/result.md) · [Case text](../../../05_ui_accessibility/ST-UI-003_orders-contracts-payments/run-002_2026-12-22/result.md)

Compare normal text against its actual background using a 4.5:1 minimum. Across 19 batches, initials measured 6.32:1 or 7.81:1. On three unassigned pink cards both phone and email measured 5.80:1. Waiting measured 4.84:1. Assigned contacts, stage labels, missing values and timestamps measured 6.20:1. The lowest reported field label was 4.55:1. The tester measured before masking.

## BUG-58

**Verified** · [Activity failure](../../../05_ui_accessibility/ST-UI-003_orders-contracts-payments/run-002_2026-12-22/result.md)

Tab reached Activity history with a visible blue outline for both roles at both widths. ArrowDown and ArrowUp moved the region without moving the page. Sales Admin moved 0 → 200 → 0 px at both widths. Sales moved 0 → 120 → 0 px at 360 px. All three assigned Sales histories fit at 1440 px, so only focus was exercised for that role at desktop width. The original Sales Admin failure was covered. Tab and Shift+Tab exited the region. At 360 px the design grid scrolled about 438 px by script while the page stayed 360 px wide.

## BUG-59

**Verified** · [Workspace failure](../../../05_ui_accessibility/ST-UI-002_pipeline-and-design-workspace/run-003_2026-12-22/result.md)

Sales Admin opened a linked design directly at 1440 px without a return query. The request details appeared and the pipeline read returned 200 without forced Sales scope. Sales opened the empty workspace at both widths. It offered guidance and Back to pipeline, with no undefined lead request or 422.

## BUG-60

**Verified** · [Order action failure](../../../08_reliability/ST-REL-001_staff-session-ends-during-an-action/run-002_2026-12-22/result.md)

Playwright presented a cancelled demo order as Confirmed in the browser and intercepted Start production once with a simulated 401. The login warning covered expiry and unsaved changes. The exact case path and query survived in `return_to`. No order command reached the server. This checks the client response to 401. It does not establish live order expiry or a database comparison.

## BUG-37

**Follow-up PASS** · Sales Admin used Tab, Enter, Shift+Tab and Escape on Analytics. From and Through showed an unclipped solid #1859a5 outline on the day, month and year segments at both widths. The tester reported 2.4 px computed at 125% display scaling for the 3 px rule. Escape closed the picker.

## BUG-40

**Follow-up PASS** · Playwright signed out the demo session while an inline phone edit was still open. An edited value led to an unsaved warning on automatic refresh (22.4 s). Reverting the value first led to the expiry-only message (8.5 s). Both preserved the exact return path and attempted zero lead writes.

## Separate observations

- When Tab reached the native calendar icon the blue field outline gave way to a small orange icon outline (BUG-37 images 05 and 06). Escape reportedly moved focus to the top of the page. Review both keyboard behaviors separately from the date segments.
- One Sales case GET returned 503. Reads before and after succeeded. The tester could not reproduce it. The cause is unknown. If it recurs, collect the time, route and sanitized request reference.

## Evidence index

The source ZIP and identifying TXT stay outside Git. Each entry below links to the supplied bytes. Identical files share one stored image. All hashes use SHA-256.

- staff-retest-local-4a17a2ec.zip · `44798a5e2a3e3af8fc071e3d653f1193fa25c31a146597a34dbe86c60686c4ea`
- Bien-ban.txt · `aeadda1a69b95a5c64ce71e95deb99c7ad6a43133e2e1eb28f3493f8d8e90157`
- 34 image references, 30 unique files. Four repeated attachments use the same bytes.

| Source | Stored evidence | SHA-256 |
|---|---|---|
| BUG-56/01.jpg | [BUG-56-01.jpg](BUG-56-01.jpg) | `f67b1a5e30af37d4885166dfb4229a3653b8d2545d9cc1066eb9020a6142fcf4` |
| BUG-56/02.jpg | [BUG-56-02.jpg](BUG-56-02.jpg) | `09b59e36b1c8ba24442ce39b6ce13e659235b19a8b1080f30238480afe883bb0` |
| BUG-56/03.jpg | [BUG-56-03.jpg](BUG-56-03.jpg) | `545a3bb82d9563174d4528a01d4df495d4c23a5acdf4e8e294a538aed44ab49d` |
| BUG-56/04.jpg | [BUG-56-04.jpg](BUG-56-04.jpg) | `71f1b3393c1007246cdc9eed700e93792bd02324f74d896a58f820c8909b9efd` |
| BUG-56/05.jpg | [BUG-56-05.jpg](BUG-56-05.jpg) | `bbca3ba0ef748a32fc8cc0c71f188b87d3d29d4b5385ceaaffabd4d77170543a` |
| BUG-56/06.jpg | [BUG-56-06.jpg](BUG-56-06.jpg) | `81da8d7bce507e755fe794b9aba9610602bfcc8c4f30adfde77cd8e9b4fcebb7` |
| BUG-57/01.jpg | [BUG-57-01.jpg](BUG-57-01.jpg) | `2eb65aad4f6cde28938c0a16b7790fdcd94aab9eea1c5bf9a02763d7baf33efe` |
| BUG-57/02.jpg | [BUG-57-02.jpg](BUG-57-02.jpg) | `5f856a3a7fe76181f3f852345c49c7f0843b637df93dcadaf56c9ab8fc3773ab` |
| BUG-57/03.jpg | [BUG-57-03.jpg](BUG-57-03.jpg) | `886274b2dc9acb58377a3413eea0938b705b309130ddb6ab7e4ab09643458600` |
| BUG-57/04.jpg | [BUG-57-04.jpg](BUG-57-04.jpg) | `395641a2ff490bed3e0a23c3b2c6e15032f8d428c520932db101cbb6666ea229` |
| BUG-57/05.jpg | [BUG-57-05.jpg](BUG-57-05.jpg) | `8f8fd0c7d9a597bd5846f1ae960b94c4f9625e9ba7e8744e29f46b40a562b4af` |
| BUG-57/06.jpg | [BUG-56-04.jpg](BUG-56-04.jpg) | `71f1b3393c1007246cdc9eed700e93792bd02324f74d896a58f820c8909b9efd` |
| BUG-57/07.jpg | [BUG-56-05.jpg](BUG-56-05.jpg) | `bbca3ba0ef748a32fc8cc0c71f188b87d3d29d4b5385ceaaffabd4d77170543a` |
| BUG-57/08.jpg | [BUG-57-08.jpg](BUG-57-08.jpg) | `9e71da113844ac68c5108bf659edb6496ca72077fccd9156fab84d5567f70811` |
| BUG-58/01.jpg | [BUG-57-05.jpg](BUG-57-05.jpg) | `8f8fd0c7d9a597bd5846f1ae960b94c4f9625e9ba7e8744e29f46b40a562b4af` |
| BUG-58/02.jpg | [BUG-58-02.jpg](BUG-58-02.jpg) | `1abdb81045de15ec282dcb9e825f09576223423526067f8135d9a78d8802878e` |
| BUG-58/03.jpg | [BUG-58-03.jpg](BUG-58-03.jpg) | `85d0875a4bebf7fff53969f46a0f928d84f96f64692279b5fcb59550f37d6cc2` |
| BUG-58/04.jpg | [BUG-58-04.jpg](BUG-58-04.jpg) | `5e8f9ba6bda3d6045120919ee9fdcb01d908320c08c1f85e9510dcc3cde00190` |
| BUG-58/05.jpg | [BUG-58-05.jpg](BUG-58-05.jpg) | `c6fa73c989bd3b560beb84978b679340eefa363bdfbe7ce63d2e1612f1bb07e6` |
| BUG-58/06.jpg | [BUG-57-08.jpg](BUG-57-08.jpg) | `9e71da113844ac68c5108bf659edb6496ca72077fccd9156fab84d5567f70811` |
| BUG-58/07.jpg | [BUG-58-07.jpg](BUG-58-07.jpg) | `76b7c60664318a51ca2ac03be4ae782637cb40a49eb43d677476f2cd6e2f4dc6` |
| BUG-58/08.jpg | [BUG-58-08.jpg](BUG-58-08.jpg) | `511008ece0f5c82f10cadee6700d689e21e4504452b8eb08edc8943377d38a4b` |
| BUG-58/09.jpg | [BUG-58-09.jpg](BUG-58-09.jpg) | `3716109b7ab8025ca2a70c16d0856fd684ce1c7cee3cd1c254e11aad188b66c9` |
| BUG-59/01.jpg | [BUG-59-01.jpg](BUG-59-01.jpg) | `9943b7057ba22bf32d00637b9f526385b3592a40570d3ddebcd6407ceb5e9e9a` |
| BUG-59/02.jpg | [BUG-59-02.jpg](BUG-59-02.jpg) | `16ddf4a797642090561cfb7b8e219bbb4f05b93c6bfcf0a312a9f03bef4c38c1` |
| BUG-59/03.jpg | [BUG-59-03.jpg](BUG-59-03.jpg) | `25ee1519a5860d5b996dabbddfcc711bb5b308def435b2aed83fb5c9fcf82a23` |
| BUG-60/01.png | [BUG-60-01.png](BUG-60-01.png) | `c30595cc0b9ef15d0316fcc5bb030b1fabf2bc8b1e16495d823ec60089eb235f` |
| BUG-37/01.jpg | [BUG-37-01.jpg](BUG-37-01.jpg) | `858af6d92c249d0202249f059e96870ebd61f5aa55e0f691f881261318248124` |
| BUG-37/02.jpg | [BUG-37-02.jpg](BUG-37-02.jpg) | `12548536fca9f6fedc0938b5e4065504249059d5027e2cd435f647dc6a0e9d3f` |
| BUG-37/03.jpg | [BUG-37-03.jpg](BUG-37-03.jpg) | `54a748f1e5a08c76e61a926a22414a9cd9223982bafac074898651c6deef1305` |
| BUG-37/04.jpg | [BUG-37-04.jpg](BUG-37-04.jpg) | `7f5186ac8880304686642cff66531ba46ce33e0de5cbf7985bbefd7e17279fd1` |
| BUG-37/05.jpg | [BUG-37-05.jpg](BUG-37-05.jpg) | `86485c2f28390ec5a1f7ccb40d94cae166be013427eb75375d92f2b2b8b39032` |
| BUG-37/06.jpg | [BUG-37-06.jpg](BUG-37-06.jpg) | `27309ae01f873abd7b17c35506f42877bea0926f3bd5218b834affd2feadb2f1` |
| BUG-40/01.png | [BUG-40-01.png](BUG-40-01.png) | `5e8c15e36aec2e7f06c764c33fb0b2381afd2c6c332a6a66e0c374eefc3d9373` |
