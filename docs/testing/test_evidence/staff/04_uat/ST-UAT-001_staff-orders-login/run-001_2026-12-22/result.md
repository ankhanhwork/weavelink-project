# ST-UAT-001 · run-001 · Signed-out access to the former Orders page

- Initial, 04_uat, outside the release cycle. 15:46:22–15:46:30 on 2026-12-22 (+07:00). Codex via Playwright at the user's request. Independent member review pending.
- Target [Staff Production](https://weavelink-staff.vercel.app/), deployment SHA unconfirmed. Documentation checkout `dev` at `713608cf`, initially clean. No app edits.
- Windows, Edge 159.0.4402.72, 1440 × 900, English. Guest, new profile, no credentials. Shared class environment.
- Case revision 1 against the 2026-12-22 screen baseline. PRD M-2 and M-8, MFG-01 FR-004, S08 §1, S09 §1, S36 SR-001.
- Procedure below executed in fresh browser contexts via an ad hoc Playwright session. No stored test script or prior run.
- **PASS. Staff sign-in appeared before any protected content.**

| Step | Action | Expected | Observed | Evidence |
|---|---|---|---|---|
| 1 | Open `/` while signed out | Staff sign-in | 307 to `/staff/login`, then 200 with email, password and Forgot password? | [01 login](01_login.png) |
| 2 | Follow Forgot password? without submitting | Staff recovery form | Work email and a link back to Staff sign-in. No email requested. | [02 recovery](02_recovery.png) |
| 3 | Open `/admin/orders` directly, then reload | Sign-in before any records | 307 to `/staff/login`, then 200. Reload remained at sign-in. No order or customer record displayed. | [03 orders outcome](03_orders_outcome.png) |

## Cleanup and limits

The browser allowed same-origin GET/HEAD. No business form submitted, workflow, payment or email triggered. Signed-in images show selected controls and headings to keep customer and employee data out of the evidence. Only the guest gate was checked here. The two signed-in routes are covered separately.
