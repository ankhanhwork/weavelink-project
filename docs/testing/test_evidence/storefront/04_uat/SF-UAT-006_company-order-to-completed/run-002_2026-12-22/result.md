# SF-UAT-006 · run-002 · A company orders 50 polos and follows the order to Completed

- Regression on the current build after [run-001](../run-001_2026-12-22/result.md), 04_uat, test plan §2.1 step 7. 22:57–23:02 on 2026-12-22 (+07:00). Claude Code, at the request of Quốc Anh (QA). **Accepted by Quốc Anh (QA) on 2026-12-22, 23:32 (+07:00).** The same agent wrote the fixes for BUG-62 to BUG-71, so this run does not confirm them independently.
- Local apps from `dev` `c8a56c52` (Storefront :3000, Staff :3001) on the shared class database. macOS, Playwright Chromium, 1440 × 900, English. The steps were clicked and typed by a temporary script that is not kept; the agent read every screen and the contract.
- Demo Customer as a synthetic company buyer; demo Sales Admin for Dony's steps. Case revision 1. PRD §6 criteria 1, 3, 4; S30, S33, S35, S38, S40.
- Quốc Anh gave the go-ahead for one more Completed order before the run, after being told that it needs approval.
- **PASS.** SO-2026-0141 ended Completed on both sites. Two new defects in the contract text: [BUG-73 and BUG-74](../../../../staff/bug_report.md).

| Step | Action | Expected | Observed | Evidence |
|---|---|---|---|---|
| 1 | Submit the order form for a company without quantities | Told what is missing | Every size is marked, with "Add 10 more pieces to reach the minimum of 10." | [01 missing quantity](01_missing-quantity.jpg) |
| 2 | Enter 50 garments (S 10, M 20, L 15, XL 5) | A free sample is required from 50 | "Required · free", with the reason under the sizes. | [02 form 50](02_form-50.jpg) |
| 3 | Get quote, order alone, read the summary | Amounts agree; the next steps are clear | 50 × 139.000 + 30.000 shipping = 6.980.000 VND on the quote and the summary. Sizes are in order S, M, L, XL. The summary lists sample, contract, deposit. | [03 quote](03_quote.jpg) · [04 summary](04_summary.jpg) |
| 4 | Place order | Knows who acts next | SO-2026-0141. "Dony is preparing your sample." | [05 order placed](05_order-placed.jpg) · [06 sample preparing](06_sample-preparing.jpg) |
| 5 | Staff begins, dispatches and records the delivered sample | The Customer can act on it | Dispatch needs a carrier and a tracking number. The Customer sees the tracking details, then a deadline to answer (end of 23/12/2026), and can approve, contact Dony or ask to cancel. | [07 staff sample sent](07_staff-sample-sent.jpg) · [08 sample shipped](08_sample-shipped.jpg) · [09 sample to approve](09_sample-to-approve.jpg) |
| 6 | Approve the sample | The contract is Dony's turn | "Dony is preparing your contract." | [10 contract being prepared](10_contract-being-prepared.jpg) |
| 7 | Staff generates the contract; the Customer reads and signs it | Totals agree; identity is confirmed first | The PDF gives 6.980.000 VND in figures and words, 3.490.000 deposit and 3.490.000 balance. Signed with full name, password and a 10-minute code. **Two clauses do not match the website: BUG-73 and BUG-74.** | [11 staff contract](11_staff-contract.jpg) · [12 contract ready](12_contract-ready.jpg) · [13 sign](13_sign.jpg) |
| 8 | Before paying: open the balance page; look for Start production on Staff | No step can be skipped | "No balance payment is due in the current order state." Staff had no production or shipping action. | [14 deposit due](14_deposit-due.jpg) · [15 early balance](15_early-balance.jpg) |
| 9 | Pay the deposit (simulated) | 50%, order Confirmed | 3.490.000 VND, Confirmed on both sites. The Staff stage bar shows Production and delivery, not Completed (BUG-71). | [16 deposit payment](16_deposit-payment.jpg) · [17 confirmed](17_confirmed.jpg) · [18 staff start production](18_staff-start-production.jpg) |
| 10 | Staff starts production | The Customer sees it; no cancellation | "Your order is in production." No cancel section. The label reads "In production". | [19 in production](19_in-production.jpg) |
| 11 | Staff ships, then records delivery evidence | Receipt only after the evidence | No receipt button before the evidence, then "Confirm delivery received" with the automatic date. | [20 shipped](20_shipped.jpg) · [21 staff delivery evidence](21_staff-delivery-evidence.jpg) · [22 confirm receipt](22_confirm-receipt.jpg) |
| 12 | Confirm receipt | Balance and due date | 3.490.000 VND, due 29/12/2026. | [23 balance due](23_balance-due.jpg) |
| 13 | Let the balance payment fail once, then pay | Clear message; nothing paid twice | "The demo payment failed. No money was taken. You can try again below." The second attempt succeeded. | [24 failed payment](24_failed-payment.jpg) |
| 14 | Open the finished order and the notifications | Completed; the money adds up | Completed on both sites. 3.490.000 + 3.490.000 = 6.980.000 VND. Every Staff step has a notification, in English on the English site. | [25 completed](25_completed.jpg) · [26 staff completed](26_staff-completed.jpg) · [27 notifications](27_notifications.jpg) |

## New defects

- **BUG-73:** clause 13.1 of the contract (template "Hợp đồng đặt may tiêu chuẩn", version 3; a read-only check found the same promise in all four active templates) says that a cancellation before production is refunded 100% with no cancellation fee. MFG-06 BR-013 and the website charge the design and sample work already done.
- **BUG-74:** the contract names Dony at C2/1F Quách Điêu with phone 090 189 3234. The website footer shows F5/2B Liên Ấp 2-6 and 090 297 7756, the details the owner moved to System configuration (C-07). The seller details in the contract are fixed in the code, and the order emails use the old address too.

## Observations, not logged as defects

- The early balance page shows "Balance due 3.490.000 VND" in large type above the sentence that no balance is due yet.
- Dony's tax ID, representative and position are still dotted lines in the contract (risk R6 in the system report).

## Cleanup and limits

- SO-2026-0141 (`cd2ebc52-6978-4dc5-b0a6-807b9d027dbc`) stays Completed and adds 6.980.000 VND to December revenue.
- Names of people are covered with grey boxes in the screenshots. The contract PDF is not kept here because it carries the account holder's name.
- The form was not left and reopened with browser Back (BUG-63). Phone width, Vietnamese and batch orders were not covered.
