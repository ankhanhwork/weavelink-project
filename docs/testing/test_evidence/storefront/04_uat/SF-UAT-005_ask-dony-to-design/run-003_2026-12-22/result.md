# SF-UAT-005 · run-003 · A Customer asks Dony to design, then cancels

- Regression on the current build after [run-002](../run-002_2026-12-22/result.md), 04_uat, test plan §2.1 step 7. 22:33–22:34 on 2026-12-22 (+07:00). Claude Code, at the request of Quốc Anh (QA). **A member still has to review the evidence and accept or reject the result.** The same agent wrote the fixes for BUG-62 to BUG-71, so this run does not confirm them independently.
- Local Storefront (:3000) on the shared class database, application code of `c3ad2778` (`dev` `aa93efa7` plus the logo drag fix of branch `dev-qa-noprint-drag`, not merged). macOS, Playwright Chromium, 1440 × 900, English. The steps were clicked and typed by a temporary script that is not kept; the agent read every screen.
- Demo Customer. Case revision 1. PRD C-2; S24, S26.
- **PASS.**

| Step | Action | Expected | Observed | Evidence |
|---|---|---|---|---|
| 1 | From the polo page choose Request design service | The form explains what happens next | Four numbered steps and notes beside the form. | [01 form](01_form.jpg) |
| 2 | Submit with only the requirements filled in | Missing details are pointed out and input is kept | A message and a red border under the buyer type, phone and email. The cursor is in the first one, the text was kept and nothing was sent. | [02 missing details](02_missing-details.jpg) |
| 3 | Complete the form with one reference image; first try today as the wanted date | Confirmed; a date too close is refused | Today → "Choose a date at least 3 calendar days ahead." With 2027-01-12: "Request sent! Dony will contact you at 0900000000." | [03 request sent](03_request-sent.jpg) |
| 4 | View my request | Status and details | YC-EAF0519D, Submitted, with the contact details, the text and the wanted date. The reference image opens under Original references. | [04 request detail](04_request-detail.jpg) · [05 reference kept](05_reference-kept.jpg) |
| 5 | Cancel request | Free before assignment | "No payment or refund is involved." After OK the status is Cancelled and the cancel button is gone. | [07 cancel question](07_cancel-question.jpg) · [08 cancelled](08_cancelled.jpg) |
| 6 | Open My designs → Requested (after step 5) | The request is listed | First in the list, Cancelled. | [06 requested tab](06_requested-tab.jpg) |

## Cleanup and limits

Request `eaf0519d-df27-4103-a931-136715262b97` is Cancelled. Its reference image stays with the request. Dony's side of the request was not covered.
