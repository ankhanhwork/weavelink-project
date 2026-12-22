# ST-UAT-004 · run-001 · System Admin checks the directory and invitation form

- Initial, 04_uat, outside the release cycle. 15:49:07–15:49:21 on 2026-12-22 (+07:00). Codex via Playwright at the user's request. Independent member review pending.
- Target [Staff Production](https://weavelink-staff.vercel.app/), deployment SHA unconfirmed. Documentation checkout `dev` at `713608cf`, initially clean. No app edits.
- Windows, Edge 159.0.4402.72, 1440 × 900, English. Demo System Admin. Shared class environment.
- Case revision 1 against the 2026-12-22 screen baseline. MFG-01 FR-005–006, S08 §4, MFG-03 FR-001–002 and FR-009, S48 §3, S51 SR-003, S50 SR-003.
- Procedure below executed in fresh browser contexts via an ad hoc Playwright session. No stored test script or prior run.
- **PASS. All listed screens and the Sales filter worked.**

| Step | Action | Expected | Observed | Evidence |
|---|---|---|---|---|
| 1 | Sign in via S08 | Staff accounts | `/system/staff`, Dony Staff Accounts, nine rows and Add employee. | [01 staff](01_staff.png) |
| 2 | Choose Sales in the Role filter | Only matching employees | Four rows remained. Each contained Sales. | [02 role](02_role.png) |
| 3 | Open Add employee and leave without submitting | Invitation form | Employee details and the email input appeared. No invitation sent. | [03 invitation](03_invitation.png) |
| 4 | Open Customer accounts | Customer directory | `/system/customers` showed 20 rows and Apply. | [04 customers](04_customers.png) |
| 5 | Open System logs | Log viewer | `/system/logs` showed System Log Viewer, five rows and Clear filters. | [05 logs](05_logs.png) |
| 6 | Choose My account → Sign out | Login and session revoked | Returned to `/staff/login`. Session check returned 401. | [06 logout](06_logout.png) |

## Cleanup and limits

The browser allowed same-origin GET/HEAD and sign-in/sign-out POSTs. No business form submitted, workflow, payment or email triggered. Signed-in images show selected controls and headings to keep customer and employee data out of the evidence. No invitation, account lifecycle, role change, configuration change or recovery email was submitted.
