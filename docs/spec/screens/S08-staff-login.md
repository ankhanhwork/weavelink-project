# Screen Spec: S08 Dony Staff CRM Log In

| Field | Value |
| --- | --- |
| Screen ID | `S08` |
| Screen name | Dony Staff CRM Log In and Invitation Acceptance |
| Actor | Invited Dony employee / active StaffAccount |
| Priority | Must (MVP); invitation acceptance is Could |
| Belongs to module | [MFG-01](../specs/spec-MFG-01.md), [MFG-03](../specs/spec-MFG-03.md) |
| Route | `/staff/login`; invitation acceptance `/staff/invitation?token={token}` |
| Mockup image | img/S08-01-staff-login.png |
| Status | Resolved implementation specification; synced with the website 2026-12-22; spec sync 2 (2026-12-22, Claude for Long): session-ended notice |


## 1. Purpose

**Shown when:** Dony employees access the internal staff portal at `/staff/login`, or an invited employee opens the invitation link from the email sent by Supabase Auth (`/staff/invitation`). This interface uses Dony staff branding and never displays the public store navigation, customer registration or social login. Staff accounts are created by a System Admin on S48 (Add employee, `/system/staff/new`).

The staff portal has no home page: `/` redirects a signed-in employee to the role workspace (Sales → `/consultant/pipeline`, Sales Admin → `/admin/pipeline`, System Admin → `/system/staff`) and a visitor without a session to `/staff/login`.

**The user leaves this screen when:** Sign-in succeeds (role workspace or allowlisted `return_to`), invitation acceptance succeeds (back to `/staff/login`), or the user follows the recovery link.

## 2. Mockup

![Dony staff CRM login](img/S08-01-staff-login.png)

Screenshot of the live website at 1440 × 900 with synthetic demo data, captured 2026-12-22 (spec-sync step 3). Written requirements take precedence.

## 3. Element inventory

### 3.1 Sign in (`/staff/login`)

| # | Element | Type | Content / data source | Required | Validation |
|---|---|---|---|---|---|
| 1 | Staff heading | Heading | Kicker "STAFF PORTAL", heading "Dony Staff Portal", text "Sign in to your staff account" | Yes | Internal staff identity only. |
| 2 | Email address | Field | StaffAccount work email | Yes | At most 254 characters; trim and case-normalize. |
| 3 | Password | Secret field | Password | Yes | At most 256 characters; cleared after every attempt; never echoed or logged. |
| 4 | Sign in | Action | Authenticate an Active StaffAccount and create a secure session; label "Signing in…" while pending | Yes | Session cookie bound to the Staff portal; allowlisted internal `return_to` only. |
| 5 | Forgot password? | Link | Staff recovery route | Yes | Destination: S09. |
| 6 | Failed attempts | System state | Account/IP rate-limit counter | Yes | 5 attempts per account and per IP in 15 minutes, then 429 (MFG-01 BR-009). |
| 6a | Session ended notice | Alert | `reason=expired`: "Your session has ended. Sign in again."; `reason=unsaved`: "Your session has ended. Your changes were not saved. Sign in again." | Conditional | Shown when a staff page sends the employee here after the session expired (currently the Sales Pipeline board and case page), with `return_to` set to that page. |

### 3.2 Accept your invitation (`/staff/invitation`)

| # | Element | Type | Content / data source | Required | Validation |
|---|---|---|---|---|---|
| 7 | Invitation heading | Heading | Kicker "STAFF PORTAL", heading "Accept your invitation" | Yes | Static. |
| 8 | Invitation summary | Text | "{full name} ({email}) is invited as {roles}." Roles are shown as Sales, Sales Admin, System Admin. | Yes | Looked up on the server from the link token (64 hex characters); the token is removed from the address bar after reading. |
| 9 | 6-digit code | Numeric input | "6-digit code from the invitation email" | Only when the page was opened without the email-link session | Exactly 6 digits; 409 `INVALID_CODE` "Enter the latest 6-digit code." |
| 10 | Create password / Confirm password | Secret inputs | New password | Only when the email has no Dony password yet | 12–128 characters; must match ("Passwords do not match."). An email that already has a Dony account sees "This email already has a Dony account. Confirming this invitation adds Staff Portal access; keep using your current password." instead. |
| 11 | Accept and continue to sign in | Action | Accept the invitation; label "Accepting…" while pending | Yes | Single use; token valid 24 hours; the invited email must match the verified identity. |

## 4. States

**Loading, access, errors and retry:** Forms are disabled while a request runs. Errors appear as an alert under the form; field errors appear under the matching field. Password fields are cleared after a failed sign-in.

| State | What the user sees | Trigger |
|---|---|---|
| Sign-in form | Email, password, Sign in and Forgot password?. | `/staff/login` opened |
| Signed in | Redirect to the allowlisted `return_to`, or the role workspace: Sales `/consultant/pipeline`, Sales Admin `/admin/pipeline`, System Admin `/system/staff`. An employee with several roles uses every granted workspace from one session; the server applies each workspace's role and record-scope rules. | Active StaffAccount authenticated |
| Invalid credentials | Generic error alert. | 401 |
| Rate limited | Rate-limit alert. | 429 |
| Checking invitation | "Checking your invitation…" | `/staff/invitation` opened |
| Invitation invalid | "This invitation link is incomplete. Open the link from your invitation email again." or "This invitation is invalid, used or expired. Ask your System Admin to resend it." | Missing/malformed token, or 409 `INVALID_TOKEN` |
| Invitation accepted | Redirect to `/staff/login`; the account becomes Active (MFG-03 BR-002). | Accept succeeds |

## 5. Interactions and navigation

| # | Element | User action | System response | Goes to screen |
|---|---|---|---|---|
| 1 | Sign in | Submit credentials | Verify an Active StaffAccount and set the secure session cookie. | Role workspace or `return_to` |
| 2 | Forgot password? | Activate link | Open employee-only recovery | S09 |
| 3 | Accept and continue to sign in | Submit | Verify the email-link session or the 6-digit code, set the password if needed, consume the invitation and activate the staff account. | `/staff/login` |

## 6. Screen-level rules

| Rule ID | Rule | Source |
|---|---|---|
| SR-001 | Check access and ownership on the server; never trust a submitted role. Apply the documented 401/403/404 behavior and field rules. | Project baseline |
| SR-002 | IDs are UUIDs; timestamps are UTC and displayed in Asia/Ho_Chi_Minh. | Project baseline |
| SR-003 | Only Active staff accounts sign in; Invited accounts become Active only by accepting the invitation; Suspended and Deleted accounts cannot sign in. | MFG-03 BR-002 |
| SR-004 | Invitation requests must come from the staff portal origin (403 `ORIGIN_DENIED` otherwise). | Implementation |

### Acceptance scenarios

1. `/staff/login` renders the staff portal design, distinct from Customer `/login`.
2. Valid credentials for an Active StaffAccount establish a secure session and redirect to the role workspace or an allowlisted internal destination.
3. Customer accounts cannot authenticate as staff; employee invitations cannot be accepted through S05.
4. No customer store navigation, public registration, Google/Facebook or other provider login is present.
5. Opening a valid invitation link shows the invited name, email and roles; a new identity must set a 12–128 character password; accepting activates the account once and returns to `/staff/login`.
6. Opening the invitation page without the email-link session requires the 6-digit code; a wrong or old code returns 409 `INVALID_CODE` and the invitation stays unused.

## 7. Linked requirements

| FR ID (from the module spec) | What this screen does for it |
|---|---|
| MFG-01/FR-004 | Render the separate employee portal, its recovery link and invitation acceptance on `/staff/invitation`. |
| MFG-01/FR-005 | Authenticate Active employees, enforce rate limits, establish the staff session and route to the role workspace. |
| MFG-03/FR-003 | Accept the single-use invitation issued on S48; acceptance activates the account. |


## 8. Responsive and accessibility notes

Support 360px through desktop. Use labelled fields, visible keyboard focus, sufficient contrast, accessible status/error announcements, and preserve nonsecret input after recoverable failures.

## 9. Open questions

| # | Question | Blocking? | Status |
|---|---|---|---|
| 1 | No remaining open questions; staff branding, routes, role landing and invitation acceptance are resolved. | No | Resolved |

## Completion checklist

- [x] Route, actor, module, priority, and mockup are identified.
- [x] Fields, validation, actions and role boundaries are explicit.
- [x] States, navigation and acceptance scenarios are explicit.
- [x] Responsive and accessibility requirements are documented.
- [x] No unresolved screen-level questions remain.
