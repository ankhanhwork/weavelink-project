# SF-UAT-007 · run-002 · An individual orders 10 polos and cancels

- Completes [run-001](../run-001_2026-12-22/result.md), 04_uat, test plan §2.1 step 7. 22:43–22:49 on 2026-12-22 (+07:00). Quốc Anh (QA) typed the invented citizen ID and pressed Place order; Claude Code did the other steps with a temporary script and read every screen. **A member still has to review the evidence and accept or reject the result.**
- Local Storefront (:3000) on the shared class database, branch `dev-qa-cycle5-storefront` at `ae495c86` (same application code as `c3ad2778`; the later merge `0f04b8a7` in `dev` is not included). macOS, Playwright Chromium, English, 1440 × 900 for steps 1 to 3 and 1280 × 733 after that.
- Demo Customer as an individual buyer. Case revision 1. PRD §6 criterion 5; S33, S35.
- **PASS.**

| Step | Action | Expected | Observed | Evidence |
|---|---|---|---|---|
| 1 | Enter 9 garments as an individual | Refused with the minimum | "Add 1 more pieces to reach the minimum of 10." | [01 9 refused](01_9-refused.jpg) |
| 2 | Enter 10 garments in 100% cotton, White, and choose Order alone | A clear total | 10 × 145.000 + 30.000 shipping = 1.480.000 VND. | [02 quote 10](02_quote-10.jpg) |
| 3 | Place order with the citizen ID empty | Explained; no order | The field is focused with "Enter the 12 digits on your citizen ID card." The page says the number is used only in the contract and no photo is needed. | [03 id blank](03_id-blank.jpg) |
| 4 | Place order with 16 digits (typed by the member) | Explained; no order | Same message; no order request reached the server. | Not captured, because the number was visible |
| 5 | Place order with 12 invented digits (typed by the member) | Order created | SO-2026-0140, Pending contract, 1.480.000 VND. The order page shows only the last four digits of the citizen ID. | [04 order created](04_order-created.jpg) |
| 6 | Cancel at once with a reason | Cancelled, nothing to pay | "Dony has not started any chargeable work, so the order is cancelled at once and nothing is charged." The order became Cancelled at 22:49:30 with the reason shown. A read-only database check found no payment, refund, contract or cancellation request on it. | [05 cancel question](05_cancel-question.jpg) · [06 orders list](06_orders-list.jpg) · [07 cancelled](07_cancelled.jpg) |

## Observation, not logged as a defect

- The citizen ID field accepts up to 16 characters, and a number that is too long gets the same message as an empty one. The member could not tell from the message that four digits were too many. Saying how many digits were typed would help.

## Cleanup and limits

SO-2026-0140 is Cancelled. Its invented citizen ID stays stored with the order. Phone width, Vietnamese and cancelling after a contract was issued were not covered.
