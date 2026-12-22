# ST-E2E-004 · run-002 · Staff self-verification

**12 developer checks passed across the two Production runs.** Thanh requested self-verification and delegated execution to Codex. No independent tester or lead sign-off is claimed. The [Staff register](../../../bug_report.md) records the developer result separately from the formal defect status under the [test plan](../../../../../test_plan.md).

- Target [Staff Production](https://weavelink-staff.vercel.app/) at [main 91f94c12](https://github.com/ankhanhwork/weavelink-project/commit/91f94c12f811a5deaf1971fca77e2f5f9725e217), 22 December 2026, 18:08–18:10 ICT. GitHub reported successful deployments before this check.
- Windows, Playwright with Edge, English, demo Sales and Sales Admin. Additional tests at 360 × 800 and 1440 × 900, one session at a time. Targeted axe checks covered color contrast and keyboard access to scrolling regions.
- [Run 001](../run-001_2026-12-22/result.md) supplies the original 15 Production screenshots, the request outcomes, fix commits and System Admin checks. This follow-up repeated six issue areas and reviewed the existing results for the other six. No new screenshots were attributed to this run.

## Additional tests

| Bug | Procedure | Observed |
|---|---|---|
| BUG-34 | Check Sales board, contracts and product screens at both widths. | No axe color-contrast violation on the seven sampled views at either width. |
| BUG-35 | Open the Admin Pipeline filter at 360 px. Check the list of products, template list, contract detail and template editor. | Filter edges at 40 and 344 px. Zero document overflow. ArrowRight moved both version tables inside their focus regions. |
| BUG-36 | Focus the Sales board and press ArrowRight at both widths. | Solid outline and 40 px horizontal movement at each width. |
| BUG-37 | Focus the product sort control with keyboard input. Compare to the preceding PDF, Payments and Analytics checks. | Solid outline. [PDF evidence from run 001](../run-001_2026-12-22/37_pdf_focus.png). |
| BUG-38 | Open product edit and design rules, focus the preview and press ArrowDown. | Each panel moved 40 px and retained a solid outline at both widths. [Create check from run 001](../run-001_2026-12-22/38_product_preview.png). |
| BUG-40 | Open a lead edit as Sales Admin and sign out the demo session before submitting. Check the server session and intercept the edit in the browser. | Real logout returned 200 and the session endpoint returned 401. Only then did the browser supply 401 to the intercepted edit. The unsaved-change warning and exact case return path appeared. No business write reached the server. |

## Earlier checks retained

| Bug | Evidence reviewed | Developer result |
|---|---|---|
| BUG-50 | [Quotation recovery](../../../04_uat/ST-UAT-005_quote-history/run-003_2026-12-22/result.md) | Empty history was distinguished from an intercepted 503. The actual retry displayed 210/210 entries. |
| BUG-51 | [Contract retry](../run-001_2026-12-22/51_contract_retry.png) | The alert named the affected service. Retrying restored templates. |
| BUG-52 | [Browser Back](../run-001_2026-12-22/52_back_to_list.png) | Sales returned to the same URL and three rows. |
| BUG-53 | [Product search](../run-001_2026-12-22/53_sku_result.png) | Matching SKU and thumbnail loaded without per-row editor requests. |
| BUG-54 | [Masked profile](../run-001_2026-12-22/54_customer_360.png) | Long contact link fit its 196 px parent at 360 px. |
| BUG-55 | [Notifications](../run-001_2026-12-22/55_notifications.png) · [Log filter](../run-001_2026-12-22/55_logs.png) | Both sampled pages passed the targeted contrast check. |

Both additional demo contexts ended with logout 200 and a subsequent session check of 401. No customer record, product, contract, quote, price or order changed. No Storefront checks, unblocked save requests or new workflow executions were part of this follow-up.
