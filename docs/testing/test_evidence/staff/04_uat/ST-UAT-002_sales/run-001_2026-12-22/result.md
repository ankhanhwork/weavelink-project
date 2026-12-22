# ST-UAT-002 · run-001 · Sales looks up assigned work and products

- Initial, 04_uat, outside the release cycle. 15:48:33–15:51:59 on 2026-12-22 (+07:00). Codex via Playwright at the user's request. Independent member review pending.
- Target [Staff Production](https://weavelink-staff.vercel.app/), deployment SHA unconfirmed. Documentation checkout `dev` at `713608cf`, initially clean. No app edits.
- Windows, Edge 159.0.4402.72, 1440 × 900, English. Demo Sales. Shared class environment.
- Case revision 1 against the 2026-12-22 screen baseline. MFG-01 FR-005–006, S08 §4, S28 §3, S36 §6, S53 SR-003, S43 SR-003.
- Procedure below executed in fresh browser contexts via an ad hoc Playwright session. No stored test script or prior run.
- **PASS for the registered navigation and read-only checks. See ST-UAT-005 for the separate Quotation failure.**

| Step | Action | Expected | Observed | Evidence |
|---|---|---|---|---|
| 1 | Sign in via S08 | Personal pipeline | `/consultant/pipeline` showed assigned work, Board and List. No Add lead or unassigned Lead In section observed. | [01 pipeline](01_pipeline.png) |
| 2 | Open `/admin/orders`, open a row and use the Sales Pipeline breadcrumb | Personal List view and return to list | 307 to `/consultant/pipeline?view=list`. Three rows, no Assign button. Opened a case with five tabs and returned to the same three-row list. | [02 list](02_list.png) · [02 list fields](02_list_fields.png) · [02 case tabs](02_case_tabs.png) |
| 3 | Open Products and search for `UAT-ZZZ-NOMATCH-20261222` | Published list, then an empty state | 12 Published rows. No Create product link. Zero rows and an explicit empty state after search. | [03 catalog](03_catalog.png) · [03 empty](03_empty.png) |
| 4 | Replace the search with the first displayed SKU and open the match | Matching read-only detail | One result. Same SKU, five tabs, no unit cost text or Save, Edit, Publish or Archive buttons. | [03 detail](03_detail.png) |
| 5 | Review templates and switch to Contracts | Read-only controls | Four template rows. No edit links or Create template control. Contracts opened with its table headings. | [04 contracts](04_contracts.png) · [04 contract fields](04_contract_fields.png) |
| 6 | Choose My account → Sign out | Login and session revoked | Returned to `/staff/login`. Session check returned 401. | [06 logout](06_logout.png) |

## Cleanup and limits

The browser allowed same-origin GET/HEAD and sign-in/sign-out POSTs. No business form submitted, workflow, payment or email triggered. Signed-in images show selected controls and headings to keep customer and employee data out of the evidence. This verifies visible controls only. No attempt was made to access another person's case. No order reference was identified in the sampled list, so order fulfilment remains untested.
