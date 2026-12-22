# SF-UAT-005 · run-001 · A Customer asks Dony to design, then cancels

- Initial, 04_uat, outside the release cycle. 20:02–20:04 on 2026-12-22 (+07:00). Claude Code, through the desktop app's browser pane, at the request of Quốc Anh (QA). **A member still has to review the evidence and accept or reject the result.**
- Local apps from `dev` `477efc14` (Storefront :3000, Staff :3001) on the shared class database. No application code changed. macOS, Chromium browser pane, 1440 × 900, English.
- Demo Customer. Case revision 1. PRD C-2; S24, S26.
- **FAIL on step 2 only** ([BUG-65](../../../bug_report.md), Low). The request itself, the list and the free cancellation work. Whether step 2 is serious enough to fail the case is for the reviewing member to confirm.

| Step | Action | Expected | Observed | Evidence |
|---|---|---|---|---|
| 1 | On the product page choose Request design service | The form explains what happens next | The form opened with four numbered steps and notes. The right column has a large empty area above step 1 ([BUG-66](../../../bug_report.md)). | [01 form](01_form.jpg) |
| 2 | Submit without phone and email | Both missing details are pointed out and input is kept | Input was kept and nothing was sent. **Only the first missing field got a browser bubble, "Please fill out this field.", and that field was hidden behind the sticky header.** The missing email was not marked. | [02 missing details](02_missing-details.jpg) |
| 3 | Complete the form and submit | Confirmed | "Request sent! Dony will contact you at 0900000000." | [03 request sent](03_request-sent.jpg) |
| 4 | View my request | Status and details | YC-6E5335C5, Submitted, with the contact details and the text that was typed. | [04 request detail](04_request-detail.jpg) |
| 5 | Open My designs → Requested | The request is listed | First in the list, Submitted. | [05 requested tab](05_requested-tab.jpg) |
| 6 | Cancel request | Free before assignment | "No payment or refund is involved." After OK the status is Cancelled and the cancel button is gone. | [06 cancel question](06_cancel-question.jpg) · [07 cancelled](07_cancelled.jpg) |

## Observation, not logged as a defect

The progress bar already highlights "Discussing" while the status is still Submitted and nobody at Dony has taken the request.

## Cleanup and limits

Request `6e5335c5-c7ea-485e-a3e6-d1694815f13b` is Cancelled. Reference images, a requested deadline and Dony's side of the request were not covered.
