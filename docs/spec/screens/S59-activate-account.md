# Screen Spec: S59 Activate Account

| Field | Value |
|---|---|
| Screen ID | `S59` |
| Screen name | Activate Account |
| Actor | Guest (Customer whose account Dony created through "+ Add lead") |
| Priority | Could (MVP; proposed with Add lead, MFG-08 FR-003, see open question 1) |
| Belongs to module | [MFG-01](../specs/spec-MFG-01.md) (US-7, FR-014); the account is created by [MFG-08](../specs/spec-MFG-08.md) Add lead (FR-003, BR-014) |
| Route | `/activate` (Customer storefront only); opened from the emailed link (`/activate#access_token=…`) or with the emailed 6-digit code |
| Mockup image | Not captured yet (spec sync 2) |
| Status | New 2026-12-22, written from the code at `1ae5be3d` by Claude (spec sync 2, for Long); spec sync 3 (code at `4a17a2ec`, 2026-12-22): the link survives a reload. The same page is also described in [S07](S07-customer-reset-password.md) §3.2. |


## 1. Purpose

**Shown when:** A Sales Admin added a lead with "+ Add lead" on the Sales Pipeline ([S27](S27-admin-sales-pipeline.md)) and the email was new. Dony then created a Customer account without a password (`invited_at` set, `verified_at` empty) and Supabase Auth emailed a link to `/activate` with an equivalent 6-digit code. The same link is sent again when the Sales Admin resends it, when that email is used to sign up on [S04](S04-customer-sign-up.md) (409 `ACTIVATION_SENT`) or when password recovery is asked for on [S06](S06-customer-forgot-password.md). The person chooses their own password here; the account is then verified. The page uses the storefront header and footer.

**The user leaves this screen when:** Activation succeeds and the browser opens S05 `/login?verified=1`, or they follow a storefront navigation link.

## 2. Mockup

Not captured yet (spec sync 2).

## 3. Element inventory

| # | Element | Type | Content / data source | Required | Validation |
|---|---|---|---|---|---|
| 1 | Heading | Heading | "Activate your account"; text "Dony created this account after you contacted us. Choose your own password to follow quotes, designs and orders. If you did not contact Dony, ignore the email." | Yes | Static. |
| 2 | Link session | Hidden value | The page reads `access_token` from the address fragment and removes it from the address bar; the tab keeps it in session storage until the account is activated or the link is refused, so a reload or a language change does not lose it | Conditional | At most 8192 characters. |
| 3 | Email | Email input | Shown only when the page was opened without the link session | Conditional | Valid email, at most 254 characters. |
| 4 | 6-digit code | Numeric input | Shown only when the page was opened without the link session | Conditional | Exactly 6 digits. |
| 5 | New password | Secret input | Label "New password (at least 12 characters)" | Yes | 12–128 characters. |
| 6 | Repeat the password | Secret input | Label "Repeat the password" | Yes | Must equal the new password; the page shows "The two passwords do not match." before sending. |
| 7 | Activate account | Primary button | "Saving…" while pending; the form is disabled while pending | Yes | `POST /api/auth/activate`, same-origin only. |
| 8 | Error | Red alert | Server message, or "Activation is temporarily unavailable. Try again later." | Conditional | See section 4. |

## 4. States

| State | What the user sees | Trigger |
|---|---|---|
| Loading | "Loading…" | The page is reading the address |
| Link mode | New password and Repeat the password only | The address, or this tab after a reload, holds the access token |
| Code mode | Email, 6-digit code, New password and Repeat the password | No access token in the address or kept by this tab |
| Pending | "Saving…"; the form is disabled | Request sent |
| Success | The browser opens S05 `/login?verified=1`, which shows the verified notice for the email | Account activated |
| Invalid or expired | "This link or code is invalid or expired. Ask Dony to send a new one." | 409 `INVALID_TOKEN`: the link or code is wrong, used or expired, or the account is not an unactivated account Dony created |
| Invalid input | "Check the submitted details." | 422 `INVALID_INPUT`: password length, the two passwords differ, email or code format; a malformed request gets 400 `MALFORMED_REQUEST` "Check the submitted request." and another origin 403 `ORIGIN_DENIED` |
| Rate limited | "Too many requests. Try again later." | 429 `RATE_LIMITED` from Supabase Auth |
| Unavailable | "This service is temporarily unavailable. Please try again." (503 `AUTH_UNAVAILABLE`), or "Activation is temporarily unavailable. Try again later." when no answer arrives | Other failure |

## 5. Interactions and navigation

| # | Element | User action | System response | Goes to screen |
|---|---|---|---|---|
| 1 | Activate account | Submit | Prove the link session, or verify the email and 6-digit code (invite, email or recovery code); lock the matching active, unclosed Customer account that has `invited_at` set and `verified_at` empty; set the password in Supabase Auth; set `verified_at`; sign the link session out | S05 `/login?verified=1` |

## 6. Screen-level rules

| Rule ID | Rule | Source |
|---|---|---|
| SR-001 | Check access and ownership on the server; never trust submitted customer, company, role, price, stage or provider status. Apply the documented 401/403/404 behavior and field rules. | Project baseline |
| SR-002 | IDs are UUIDs; timestamps are UTC and displayed in Asia/Ho_Chi_Minh. | Project baseline |
| SR-003 | Only an account Dony created and not yet activated can be activated here; an account that is already active, closed or self-registered gets 409 `INVALID_TOKEN`. Staff choose no password for the Customer. | MFG-01 US-7, FR-014; MFG-08 BR-014 |
| SR-004 | No password, token or code is echoed or logged; the password fields are never prefilled. | MFG-01 |

### Acceptance scenarios

1. With the emailed link and two matching passwords of 12–128 characters, the account is activated once and the browser opens S05 `/login?verified=1`.
2. Without the link, the email and 6-digit code activate the account in the same way.
3. Reusing the link after activation returns "This link or code is invalid or expired. Ask Dony to send a new one."
4. Signing up on S04 with the email of an unactivated account returns 409 `ACTIVATION_SENT` and sends the activation link again; the typed password is not used.

## 7. Linked requirements

| FR ID (from the module spec) | What this screen does for it |
|---|---|
| MFG-01/F-USER-014 (FR-014, US-7) | Activation of an account Dony created. |
| MFG-08/F-SALES-003 (FR-003, BR-014) | Add lead creates the account and sends the activation link; Sales Admin may resend it. |

## 8. Responsive and accessibility notes

Support 360px through desktop; stack columns and use labelled horizontal-scroll tables on narrow screens. Controls are keyboard-operable with visible focus, logical headings, associated form labels, and aria-live status/error announcements. Text contrast is at least 4.5:1 (large text 3:1); pointer targets are at least 24px. Preserve user-entered data after recoverable failures. Confirm destructive actions, disable duplicate submit while pending, and enforce idempotency on the server.

## 9. Open questions

| # | Question | Blocking? | Status |
|---|---|---|---|
| 1 | MFG-01 open question 3: the function ID (now F-USER-014), the release priority (Could proposed here, with Add lead) and the screen ID (now S59) were assigned in spec sync 2 and need the owner's confirmation. | No | Open |

## Completion checklist

- [x] Route, actor, module, priority, and mockup status are identified.
- [x] Element fields, actions, validation, and data ownership are documented.
- [x] Loading, error, success and conflict states are documented.
- [x] Navigation and acceptance scenarios are explicit.
- [x] Responsive and accessibility requirements are documented in this screen.
