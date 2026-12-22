# SF-UAT-007 · run-001 · An individual orders 10 polos and cancels

- Initial, 04_uat, outside the release cycle. 20:01–20:02 on 2026-12-22 (+07:00). Claude Code, through the desktop app's browser pane, at the request of Quốc Anh (QA). **A member still has to review the evidence and accept or reject the result.**
- Local apps from `dev` `477efc14` (Storefront :3000, Staff :3001) on the shared class database. No application code changed. macOS, Chromium browser pane, 1440 × 900, English.
- Demo Customer as an individual buyer. Case revision 1. PRD §6 criterion 5; S33, S35.
- **BLOCKED after step 4.** Every step that ran met its expectation. The order needs a 12-digit citizen ID, and the agent may not type an identity number, even an invented one. A member has to do steps 5 and 6.

| Step | Action | Expected | Observed | Evidence |
|---|---|---|---|---|
| 1 | Enter 9 garments as an individual | Refused with the minimum | "Add 1 more pieces to reach the minimum of 10." | [01 9 refused](01_9-refused.jpg) |
| 2 | Enter 10 garments and get a quote | A clear total | 10 × 130.000 + 30.000 shipping = 1.330.000 VND. | [02 quote 10](02_quote-10.jpg) |
| 3 | Place order with the citizen ID empty | Explained; no order | The field is focused with "Enter the 12 digits on your citizen ID card." The page stayed on the summary. | [03 id blank](03_id-blank.jpg) |
| 4 | Place order with 5 digits | Explained; no order | Same message, and the typed value was kept. | [04 id short](04_id-short.jpg) |
| 5 | Place order with 12 invented digits | Order created | Not run. | — |
| 6 | Cancel at once with a reason | Cancelled, nothing to pay | Not run. | — |

## To finish the case

Use a new quote (this one expired at 20:31) and 12 invented digits, never a real number. Do not take a screenshot of the number. Record the result as run-002.
