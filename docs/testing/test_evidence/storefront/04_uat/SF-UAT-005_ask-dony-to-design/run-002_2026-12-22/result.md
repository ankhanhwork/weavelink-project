# SF-UAT-005 · run-002 · A Customer asks Dony to design, then cancels

- Retest after the fix of [BUG-65](../../../bug_report.md), 04_uat, outside the release cycle. 20:34–20:36 on 2026-12-22 (+07:00). Claude Code, through the desktop app's browser pane, at the request of Quốc Anh (QA). **The same agent wrote the fix, so the pull request reviewer and a member still have to confirm the result.**
- Local Storefront (:3000), branch `dev-qa-uat-fixes` from `dev` `ef04318b`, changes committed afterwards as `e5212451`; shared class database. macOS, Chromium browser pane, 1440 × 900, English.
- Demo Customer. Case revision 1. PRD C-2; S24, S26.
- **PASS.**

| Step | Action | Expected | Observed | Evidence |
|---|---|---|---|---|
| 1 | Open the design request for the polo (by address, not by the product page button) | The form explains what happens next | Four numbered steps and notes, without the empty area seen in run-001 (BUG-66). | [01](01_missing-details.jpg) |
| 2 | Submit without phone and email | Both missing details are pointed out and input is kept | A message under each of the two fields and a red border. The cursor is in the phone field, clear of the header. The text already typed was kept and nothing was sent. | [01 missing details](01_missing-details.jpg) |
| 3 | Complete the form, with a wanted date, and submit | Confirmed | "Request sent! Dony will contact you at 0900000000." | [02 request sent](02_request-sent.jpg) |
| 4 | View my request | Status and details | YC-BC118A87, Submitted, with the contact details, the text and the wanted date 2027-01-15. | [03 request detail](03_request-detail.jpg) |
| 5 | Open My designs → Requested (after step 6) | The request is listed | First in the list, Cancelled. | [05 requested tab](05_requested-tab.jpg) |
| 6 | Cancel request | Free before assignment | "No payment or refund is involved." After OK the status is Cancelled and the cancel button is gone. | [04 cancelled](04_cancelled.jpg) |

## Extra checks of step 2

- 375 × 812, empty form, real click on Submit: messages under all four required fields, cursor in the first one, no sideways scrolling ([06 phone width](06_missing-details-phone.jpg)).
- Vietnamese: the four messages and the summary line are in Vietnamese.
- A wanted date less than three days ahead is refused with a message under the date.

## Cleanup and limits

Request `bc118a87-5aac-4e70-b8c5-8e1974a25cf8` is Cancelled. Reference images and Dony's side of the request were not covered.
