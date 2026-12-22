# Screen Spec: S12 Change Password

| Field | Value |
|---|---|
| Screen ID | `S12` |
| Screen name | Change Password |
| Actor | Member (Customer on the storefront; Dony employee on the staff portal) |
| Priority | Should (MVP) |
| Belongs to module | [MFG-02](../specs/spec-MFG-02.md) |
| Route | `/profile/change-password` on the storefront and on the staff portal |
| Mockup image | img/S12-01-change-password.png |
| Status | Resolved implementation specification |


## 1. Purpose

**Shown when:** A signed-in user opens Change password from S11 in either portal. This form changes only the authenticated user's password. It requires the current password, retains the current session and revokes other sessions. All identifiers and permissions come from the server session; list filters are allowlisted and recoverable failures preserve entered values.

**The user leaves this screen when:** An authorized action in section 5 succeeds, the user follows a role-allowed global route, or they return to the validated originating route.

## 2. Mockup

![Screen mockup](img/S12-01-change-password.png)

Screenshot of the live website at 1440 × 900 with synthetic demo data, captured 2026-12-22 (spec-sync step 3). Written requirements take precedence.

## 3. Element inventory

| # | Element | Type | Content / data source | Required | Validation |
|---|---|---|---|---|---|
| 1 | Screen heading | Heading | Breadcrumb "My info › Change password" (storefront); heading "Change password"; text "Other signed-in devices are signed out after the change." | Yes | Static route title. |
| 2 | Route | Navigation target | /profile/change-password | Yes | Access checked on server. |
| 3 | Current password | Secret input | `current_password` | Yes | Wrong value → 403 `REAUTHENTICATION_FAILED`. |
| 4 | New password (12–128 characters) | Secret input | `password` | Yes | 12..128 characters; spaces allowed; must differ from the current password. |
| 5 | Confirm new password | Secret input | `confirmation` | Yes | Exact match with the new password. |
| 6 | session_effect | Field / control | server rule | As specified | On success retain the current session and revoke all other sessions. |
| 7 | API errors | Alert | Standard error envelope | Conditional | 403 `REAUTHENTICATION_FAILED`; 422 → storefront shows "Check the passwords: the new one needs 12–128 characters, must differ from the current one and match the confirmation."; 409 `VERSION_CONFLICT` reloads the profile. All password fields are cleared after every submit. |
| 8 | Change password | Primary action | `action=password` with `expected_version`; label "Saving…" while pending (storefront) | Yes | Destination: S11 `/profile?password=changed`, which shows "Password changed. Other sessions have been signed out." |
| 9 | Cancel | Action | Discard unsaved password fields. | Available when authorized | Destination: S11 |

## 4. States

**Loading, access, errors and retry:** Show a labelled Loading state while reads resolve. A missing or inaccessible route returns a safe 401/403/404 without disclosing protected records. Error states show the API code, message, field_errors and request_id while preserving safe input. Retry transient reads; retry a mutation only with the original idempotency key and identical payload. Preserve safe user input after recoverable failures.

| State | What the user sees | Trigger |
|---|---|---|
| Form | Three password fields, Cancel and Change password. | Profile loaded |
| Success | Redirect to S11 with the password-changed notice. | 200 |
| Error | Alert with the message; fields cleared. | 403 / 422 / 409 |
| Signed out | Redirect to the portal sign-in route with `return_to=/profile/change-password`. | 401 |
## 5. Interactions and navigation

| # | Element | User action | System response | Goes to screen |
|---|---|---|---|---|
| 1 | Change password | Submit | Verify the current password, set the new password, keep the current session and revoke all other sessions. | S11 with notice |
| 2 | Cancel | Activate | Discard unsaved password fields. | S11 |

Portal: Member. Route: /profile/change-password. Back preserves the originating route and filters. 

## 6. Screen-level rules

| Rule ID | Rule | Source |
|---|---|---|
| SR-001 | Check access and ownership on the server; never trust submitted customer, company, role, price, stage or provider status. Apply the documented 401/403/404 behavior and field rules. | Project baseline |
| SR-002 | IDs are UUIDs; timestamps are UTC and displayed in Asia/Ho_Chi_Minh; money and quantities are integers. Mutations use expected versions and idempotency keys where specified. | Project baseline |
| SR-003 | Apply the owning module's lifecycle and validation rules; preserve immutable submitted snapshots and design versions. | Project baseline |
| SR-004 | Use documented project assumptions; do not invent factual company, author, client-approval or course identifiers. | Project baseline |

### Acceptance scenarios

1. Correct current password and matching 12..128-char new password update hash and revoke other sessions.
2. Incorrect current password or confirmation mismatch leaves stored password unchanged.

## 7. Linked requirements

| FR ID (from the module spec) | What this screen does for it |
|---|---|
| MFG-02/F-PROF-004 | **Change Password** — Render the secure password-change form. |
| MFG-02/F-PROF-005 | **Change Password** — Verify the current password, replace the hash and revoke other sessions. |


## 8. Responsive and accessibility notes

Support 360px through desktop; stack columns and use labelled horizontal-scroll tables on narrow screens. Controls are keyboard-operable with visible focus, logical headings, associated form labels, and aria-live status/error announcements. Text contrast is at least 4.5:1 (large text 3:1); pointer targets are at least 24px. Preserve user-entered data after recoverable failures. Confirm destructive actions, disable duplicate submit while pending, and enforce idempotency on the server.

## 9. Open questions

| # | Question | Blocking? | Status |
|---|---|---|---|
| 1 | No unresolved screen behavior questions remain; routes, fields, permissions, and defaults are resolved in this specification and its linked module requirements. | No | Resolved |

## Completion checklist

- [x] Route, actor, module, priority, and mockup status are identified.
- [x] Element fields, actions, validation, and data ownership are documented.
- [x] Loading, empty, forbidden, error, retry, success, and conflict states are documented.
- [x] Navigation and acceptance scenarios are explicit.
- [x] Responsive and accessibility requirements are documented in this screen.
- [x] No unresolved screen-level decisions remain.
