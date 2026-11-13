# Screen Spec: S10 Dony Staff CRM Reset Password

| Field | Value |
| --- | --- |
| Screen ID | `S10` |
| Screen name | Dony Staff CRM Reset Password |
| Actor | Dony employee with single-use staff token |
| Priority | Must (MVP) |
| Belongs to module | [MFG-01](../specs/spec-MFG-01.md) |
| Route | `/staff/reset-password?token={token}` |
| Mockup image | img/S10-01-staff-reset-password.png |
| Status | Resolved implementation specification |


## 1. Purpose

**Shown when:** A Dony employee opens a valid employee-portal reset link. The page keeps internal CRM staff identity, not public store header/navigation. On success the token is consumed, all sessions are revoked and the employee returns to S08.

**The user leaves this screen when:** Reset succeeds, the link expires, or the employee requests a replacement through S09.

## 2. Mockup

![Dony staff CRM reset password](img/S10-01-staff-reset-password.png)

## 3. Element inventory

| # | Element | Type | Content / data source | Required | Validation |
|---|---|---|---|---|---|
| 1 | New password | Secret field | Password | Yes | 12–128 characters. |
| 2 | Confirm password | Secret field | Matching password | Yes | Must match new password. |
| 3 | Reset password | Action | Consume token, replace hash, revoke sessions atomically | Yes | Staff-bound valid token (link or 6-digit code), single use, 30 minutes. |
| 4 | Request a new link | Link | Employee recovery | If expired/used | Destination: S09. |
| 5 | Staff identity | Shell | Dony CRM staff portal branding | Yes | No store or customer navigation. |

## 4. States

**Loading, access, errors and retry:** Show a labelled Loading state while reads resolve. A missing or inaccessible route returns a safe 401/403/404 without disclosing protected records. Error states show the API code, message, field_errors and request_id while preserving safe input. Retry transient reads; retry a mutation only with the original idempotency key and identical payload. Preserve safe user input after recoverable failures.

| State | What the user sees | Trigger |
|---|---|---|
| Empty | With a valid employee reset token, render new-password and confirmation fields; do not show a blank state. | Valid token route opens |
| Success | Consume the employee token once, save the new password, revoke existing sessions, and return to S08 employee sign-in. | Password update commits |
| Conflict | Keep credentials unchanged, mark the token unusable after concurrent/repeated consumption, and direct the employee to request a fresh reset link. | Concurrent or repeated token use |

## 5. Interactions and navigation

| # | Element | User action | System response | Goes to screen |
|---|---|---|---|---|
| 1 | Reset password | Submit matching compliant passwords | Atomically consume employee token, store new hash and revoke all sessions | S08 |
| 2 | Request a new link | Activate link | Open employee-only recovery | S09 |

## 6. Screen-level rules

| Rule ID | Rule | Source |
|---|---|---|
| SR-001 | Check access and ownership on the server; never trust submitted customer, company, role, price, stage or provider status. Apply the documented 401/403/404 behavior and field rules. | Project baseline |
| SR-002 | IDs are UUIDs; timestamps are UTC and displayed in Asia/Ho_Chi_Minh; money and quantities are integers. Mutations use expected versions and idempotency keys where specified. | Project baseline |
| SR-003 | Apply the owning module's lifecycle and validation rules; preserve immutable submitted snapshots and design versions. | Project baseline |
| SR-004 | Use documented project assumptions; do not invent factual company, author, client-approval or course identifiers. | Project baseline |

### Acceptance scenarios

1. A valid staff token can reset one staff password exactly once.
2. Invalid, expired, reused, or Customer-bound tokens are safely rejected.
3. Successful reset revokes sessions and returns to S08.

## 7. Linked requirements

| FR ID (from the module spec) | What this screen does for it |
|---|---|
| MFG-01/F-USER-010 | Verify employee-token purpose, portal binding, expiry and consumption; reject expired, reused or wrong-portal tokens. |
| MFG-01/F-USER-011 | Atomically consume the eligible employee token, replace the password hash and revoke sessions. |

## 8. Responsive and accessibility notes

Support 360px through desktop; label password controls, expose strength/error announcements accessibly, retain focus order and provide visible focus indicators.

## 9. Open questions

| # | Question | Blocking? | Status |
|---|---|---|---|
| 1 | No remaining open questions; employee-bound token behavior and CRM presentation are resolved. | No | Resolved |

## Completion checklist

- [x] Route, actor, module, priority, and mockup are identified.
- [x] Fields, validation, actions and portal boundary are explicit.
- [x] States, navigation and acceptance scenarios are explicit.
- [x] Responsive and accessibility requirements are documented.
- [x] No unresolved screen-level questions remain.
