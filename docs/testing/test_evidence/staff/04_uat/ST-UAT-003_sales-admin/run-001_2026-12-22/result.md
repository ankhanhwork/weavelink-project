# ST-UAT-003 · run-001 · Sales Admin reviews the pipeline and business screens

- Initial, 04_uat, outside the release cycle. 15:48:46–15:52:14 on 2026-12-22 (+07:00). Codex via Playwright at the user's request. Independent member review pending.
- Target [Staff Production](https://weavelink-staff.vercel.app/), deployment SHA unconfirmed. Documentation checkout `dev` at `713608cf`, initially clean. No app edits.
- Windows, Edge 159.0.4402.72, 1440 × 900, English. Demo Sales Admin. Shared class environment.
- Case revision 1 against the 2026-12-22 screen baseline. MFG-01 FR-005–006, S08 §4, S27 SR-005, S36 §6, S16 §3, S43 SR-003, S41 §3, S47 §3.
- Procedure below executed in fresh browser contexts via an ad hoc Playwright session. No stored test script or prior run.
- **PASS for the registered navigation and management views. See ST-UAT-005 for the separate Quotation failure.**

| Step | Action | Expected | Observed | Evidence |
|---|---|---|---|---|
| 1 | Sign in via S08 | Admin pipeline with Lead In | `/admin/pipeline` showed Lead In and Add lead after loading. | [01 pipeline](01_pipeline.png) |
| 2 | Open `/admin/orders`, open a row and follow Sales Pipeline back | Admin List view and return | 307 to `/admin/pipeline?view=list`. 20 rows on the page. Opened a case with five tabs and returned to the same list. | [02 list](02_list.png) · [02 list fields](02_list_fields.png) · [02 case tabs](02_case_tabs.png) |
| 3 | Open Products, search for `UAT-ZZZ-NOMATCH-20261222`, then the first listed SKU | Management controls and search recovery | Create product available. 20 rows on page one, then zero with an empty message, then one matching SKU. | [03 catalog](03_catalog.png) · [03 empty](03_empty.png) |
| 4 | Switch from contract templates to contracts | Template management and contracts list | Nine template rows with Create template and edit links. Contracts showed 20 table rows on the first page. | [04 contracts](04_contracts.png) · [04 contract fields](04_contract_fields.png) |
| 5 | Open `/admin/payments` and Analytics | Payment transactions and dashboard | 20 transaction rows. Dony Analytics had Apply and Clear filters. No visible alert on either page. | [05 payments](05_payments.png) · [05 analytics](05_analytics.png) |
| 6 | Choose My account → Sign out | Login and session revoked | Returned to `/staff/login`. Session check returned 401. | [06 logout](06_logout.png) |

## Cleanup and limits

The browser allowed same-origin GET/HEAD and sign-in/sign-out POSTs. No business form submitted, workflow, payment or email triggered. Signed-in images show selected controls and headings to keep customer and employee data out of the evidence. Checked screen availability only for payments and analytics. No monetary reconciliation, export, sample, fulfilment or production planning action.
