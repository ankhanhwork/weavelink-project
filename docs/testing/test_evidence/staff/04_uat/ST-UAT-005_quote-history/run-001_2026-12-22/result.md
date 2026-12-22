# ST-UAT-005 · run-001 · A staff member checks whether a customer requested a price

- Initial, 04_uat, outside the release cycle. 15:50:15–15:55:44 on 2026-12-22 (+07:00). Codex via Playwright at the user's request. Independent member review pending.
- Target [Staff Production](https://weavelink-staff.vercel.app/), deployment SHA unconfirmed. Documentation checkout `dev` at `713608cf`, initially clean. No app edits.
- Windows, Edge 159.0.4402.72, 1440 × 900, English. Demo Sales and Sales Admin, separate sessions. Shared class environment.
- Case revision 1 against the 2026-12-22 screen baseline. S54 §4 and §8 (error feedback), test plan §3 (recovery). Exploratory case added after a 503 during the pipeline tour. The Quotation tab is deployed beyond the S54 §3.2 inventory.
- Procedure below executed in fresh browser contexts via an ad hoc Playwright session. No stored test script or prior run.
- **FAIL · BUG-50. The interface presented an unavailable history as evidence of no request.**

| Step | Action | Expected | Observed | Evidence |
|---|---|---|---|---|
| 1 | Open the List through `/admin/orders` in each role | Pipeline and request list load | List loaded for each. GET `/api/sales/quote-requests` returned 200. | [Sales](../../ST-UAT-002_sales/run-001_2026-12-22/02_list_fields.png) · [Sales Admin](../../ST-UAT-003_sales-admin/run-001_2026-12-22/02_list_fields.png) |
| 2 | Open the first case and select Quotation | Show history, or identify that it could not be retrieved | For both roles, GET `/api/sales/quote-requests?lead={redacted}` returned 503. Both pages said the customer had not asked for a price. No visible alert. | [Sales](../../ST-UAT-002_sales/run-001_2026-12-22/02_quote_notice.png) · [Sales Admin](../../ST-UAT-003_sales-admin/run-001_2026-12-22/02_quote_notice.png) |
| 3 | Stay on Quotation after receiving the 503 status | Avoid a definitive empty state while history is unavailable | Reproduced in separate bounded checks at 15:54:46 (Sales Admin) and 15:55:12 (Sales). Body completion still pending after 4.5 s. The same empty message remained 2.4 s later. | [Sales](../../ST-UAT-002_sales/run-001_2026-12-22/02_after_response.png) · [Sales Admin](../../ST-UAT-003_sales-admin/run-001_2026-12-22/02_after_response.png) |

## Cleanup and limits

The browser allowed same-origin GET/HEAD and sign-in/sign-out POSTs. No business form submitted, workflow, payment or email triggered. Signed-in images show selected controls and headings to keep customer and employee data out of the evidence. No claim about the customer's actual history or the server cause. Check deployed history service and distinguish loading, unavailable and confirmed empty. Retest both roles with known empty and populated examples. One additional Sales diagnostic waited indefinitely for response completion. Its isolated browser was closed at 15:55:44, exit 1, server logout unconfirmed for that session. Both bounded reproductions signed out through the UI and session checks returned 401.
