# SF-UAT-006 · run-001 · A company orders 50 polos and follows the order to Completed

- Initial, 04_uat, outside the release cycle. 19:51–20:01 on 2026-12-22 (+07:00). Claude Code, through the desktop app's browser pane, at the request of Quốc Anh (QA). **A member still has to review the evidence and accept or reject the result.**
- Local apps from `dev` `477efc14` (Storefront :3000, Staff :3001) on the shared class database. No application code changed. macOS, Chromium browser pane, 1440 × 900, English.
- Demo Customer as a synthetic company buyer; demo Sales Admin for Dony's steps. Case revision 1. PRD §6 criteria 1, 3, 4; S30, S33, S35, S38, S40.
- The owner approved this one Completed order (about 5 to 7 million VND) before the run.
- **PASS.** SO-2026-0132 ended Completed on both sites. Found on the way: [BUG-61 (High), BUG-62, BUG-63, BUG-67 to BUG-70](../../../bug_report.md) and [BUG-71](../../../../staff/bug_report.md). BUG-61 means PRD §6 criterion 2 (a sample revision), which this case does not test, has no way in on the Customer's page.

| Step | Action | Expected | Observed | Evidence |
|---|---|---|---|---|
| 1 | Save & order from the design | The logo quality is checked first | "Passed", 581 dpi. The order form opened with the saved design. | [01 file check](01_file-check.jpg) · [02 create order](02_create-order.jpg) |
| 2 | Get quote with fields missing | Told what is missing | Each field is marked, and "Add 10 more pieces to reach the minimum of 10." | [03 missing quantity](03_missing-quantity.jpg) |
| 3 | Enter 60 garments | A free sample is required from 50 | "Required · free". The quote was 7.470.000 VND, above the approved range, so no order was placed. | [04 sample required free](04_sample-required-free.jpg) |
| 4 | Browser Back to change the quantity | Input is kept | **Quantities, contract address, signer position, ward and contact phone were empty again (BUG-63).** Filled in again with 50 garments. | [05 form empty after back](05_form-empty-after-back.jpg) · [06 form 50](06_form-50.jpg) |
| 5 | Get quote, continue, read the summary | Amounts agree | 50 × 124.000 + 30.000 shipping = 6.230.000 VND on the quote and the summary. Sizes are listed L, M, S, XL (BUG-68). | [07 quote](07_quote.jpg) · [08 summary](08_summary.jpg) |
| 6 | Place order | Knows who acts next | "Dony is preparing your sample." | [09 order placed](09_order-placed.jpg) |
| 7 | Staff starts and dispatches the sample | The Customer can act on it | The page offers "Approve received sample". **There is no way to ask for a changed sample: the text says to cancel instead (BUG-61). No notification was shown to the Customer (BUG-62).** The Staff page says the Customer can "approve or request a revision". | [10 staff sample sent](10_staff-sample-sent.jpg) · [11 sample shipped no revision](11_sample-shipped-no-revision.jpg) |
| 8 | Approve the sample | The contract is Dony's turn | "Dony is preparing your contract." | [12 contract being prepared](12_contract-being-prepared.jpg) |
| 9 | Staff generates the contract; the Customer reads and signs it | Totals agree; identity is confirmed first | 6.230.000 VND in figures and in words. Signed with full name, password and a 10-minute code. Dony's tax ID, representative and position are dotted lines (already risk R6 in the system report). | [13 staff contract](13_staff-contract.jpg) · [14 contract ready](14_contract-ready.jpg) · [15 sign](15_sign.jpg) · [16 contract page 2](16_contract-page-2.jpg) |
| 10 | Before paying: open the balance page; look for Start production on Staff | No step can be skipped | "No balance payment is due in the current order state." Staff had no production action. | [17 deposit](17_deposit.jpg) · [18 early balance](18_early-balance.jpg) |
| 11 | Pay the deposit (simulated) | 3.115.000 VND, order Confirmed | Confirmed. **On Staff the stage bar already marks Completed (BUG-71).** | [19 confirmed](19_confirmed.jpg) · [20 staff stage bar](20_staff-stage-bar.jpg) |
| 12 | Staff starts production | The Customer sees it; no cancellation | "Your order is in production." No cancel section. The status label reads "Inproduction" (BUG-67). | [21 in production](21_in-production.jpg) · [22 squeezed badge](22_squeezed-badge.png) |
| 13 | Staff ships, then records delivery evidence | Receipt only after the evidence | No receipt button before the evidence, then "Confirm delivery received" with the automatic date. | [23 shipped](23_shipped.jpg) · [24 confirm receipt](24_confirm-receipt.jpg) |
| 14 | Confirm receipt | Balance and due date | 3.115.000 VND, due 29/12/2026. | [25 balance due](25_balance-due.jpg) |
| 15 | Let the balance payment fail once, then pay | Clear message; nothing paid twice | "The demo payment failed. No money was taken. You can try again below." The second attempt succeeded. | [26 failed payment](26_failed-payment.jpg) |
| 16 | Open the finished order | Completed; the money adds up | Completed on both sites. 3.115.000 + 3.115.000 = 6.230.000 VND. The notifications are in Vietnamese on the English site (BUG-69). | [27 completed](27_completed.jpg) · [28 notifications](28_notifications.jpg) |

## Cleanup and limits

- SO-2026-0132 (`2282e50f-95da-4032-b01d-c6f09a34215f`) stays Completed and adds 6.230.000 VND to December revenue. Its lead is Closed Won. An unused quote for 60 garments expired.
- Several pages with a dark header scroll sideways by a few pixels at 1440 px (BUG-70).
- Amounts were compared on the pages and in the contract, not in the database.
- Screens that show the demo account holder's name were cropped or left out. The deposit simulation itself, contract page 1 and the final Staff page were checked but have no image here.
