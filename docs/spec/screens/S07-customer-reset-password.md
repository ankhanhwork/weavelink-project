# Screen Spec: S07 Reset Password

| Field | Value |
|---|---|
| Screen ID | `S07` |
| Screen name | Customer Storefront Reset Password |
| Actor | Guest with single-use token |
| Priority | Must (MVP) |
| Belongs to module | [MFG-01](../specs/spec-MFG-01.md) |
| Route | `/reset-password` (Customer storefront only; opened from the reset link or with the emailed 6-digit code); `/activate` (§3.2, account Dony created) |
| Mockup image | img/S07-01-customer-reset-password.png |
| Status | Resolved implementation specification; spec sync 2 (2026-12-22, Claude for Long): §3.2 Activate your account (`/activate`) |


## 1. Purpose

**Shown when:** A Customer opens the reset link from the recovery email (Supabase Auth recovery session, Customer-bound state) or enters the emailed 6-digit code; either authorizes one password reset for 30 minutes. This page uses the storefront header and footer. Successful reset revokes all sessions and consumes the token, then returns to S05. Staff reset is isolated to S10. Provider/social login is unsupported.

**The user leaves this screen when:** An authorized action in section 5 succeeds, the user follows a role-allowed global route, or they return to the validated originating route.

## 2. Mockup

![Screen mockup](img/S07-01-customer-reset-password.png)

Screenshot of the live website at 1440 × 900 with synthetic demo data, captured 2026-12-22 (spec-sync step 3). Written requirements take precedence.

## 3. Element inventory

### 3.1 Reset password (`/reset-password`)

| # | Element | Type | Content / data source | Required | Validation |
|---|---|---|---|---|---|
| 1 | Screen heading | Heading | Breadcrumb "Sign in › Set a new password"; heading "Set a new password"; text "Create a new password for your Dony account to continue accessing your orders and designs." | Yes | Static route title. |
| 2 | Route | Navigation target | `/reset-password`. The emailed link opens `/reset-password?state={state}#access_token=…&type=recovery`; the page reads and removes these values from the address bar. | Yes | The link state must belong to the Customer portal. |
| 3 | Email + 6-digit code | Email input, numeric input | Shown only when the page was opened without a valid link; status "Enter the email and 6-digit code from your reset email." | Conditional | Valid email; exactly 6 digits. |
| 4 | New password | Secret input | Placeholder "Enter new password"; hint "12–128 characters. Spaces allowed." | Yes | 12..128 characters, spaces allowed. |
| 5 | Confirm new password | Secret input | Placeholder "Re-enter new password" | Yes | Exact match; the browser shows "The two passwords do not match." before sending. |
| 6 | Update password | Primary action | Label "Updating…" while pending | Yes | Disabled until the link check finishes, while pending and after success. |
| 7 | Reset effect | Server rule | — | Yes | A successful reset consumes the link or code and revokes every existing session of the user. |
| 8 | Return to sign in | Link | Shown after success | Conditional | Destination: S05. |
| 9 | Request a new link | Link | Shown until success | Yes | Destination: S06. |
| 10 | Help note | Static text | "This reset link or 6-digit code is valid for 30 minutes and can only be used once." | Yes | Static. |
| 11 | API errors | Red alert | Standard error envelope | Conditional | 422 invalid input or weak password; 409 `INVALID_TOKEN` "This link or code is invalid or expired. Request a new reset email."; 503 temporarily unavailable. All secret fields and the code are cleared after each attempt. |

### 3.2 Activate your account (`/activate`)

Opened from the email Dony sends when a Sales Admin adds a lead with a new email, or again when that person tries to sign up or recover the password before activating (MFG-01 US-7, FR-014). Its screen is [S59](S59-activate-account.md) (function F-USER-014).

| # | Element | Type | Content / data source | Required | Validation |
|---|---|---|---|---|---|
| 12 | Heading | Heading | "Activate your account"; "Dony created this account after you contacted us. Choose your own password to follow quotes, designs and orders. If you did not contact Dony, ignore the email." | Yes | Static. |
| 13 | Email + 6-digit code | Email input, numeric input | Shown only when the page was opened without the link session (the link's access token is read from the address and removed) | Conditional | Valid email (≤254); exactly 6 digits. |
| 14 | New password / Repeat the password | Secret inputs | "New password (at least 12 characters)" | Yes | 12–128 characters; must match ("The two passwords do not match."). |
| 15 | Activate account | Primary action | "Saving…" while pending | Yes | On success the account is verified and the browser opens S05 `/login?verified=1`. |
| 16 | Errors | Red alert | Server message | Conditional | 409 `INVALID_TOKEN` "This link or code is invalid or expired. Ask Dony to send a new one."; 422 invalid input; 429 rate limited; "Activation is temporarily unavailable. Try again later." |

## 4. States

**Loading, access, errors and retry:** Show a labelled Loading state while reads resolve. A missing or inaccessible route returns a safe 401/403/404 without disclosing protected records. Error states show the API code, message, field_errors and request_id while preserving safe input. Retry transient reads; retry a mutation only with the original idempotency key and identical payload. Preserve safe user input after recoverable failures.

| State | What the user sees | Trigger |
|---|---|---|
| Checking | "Checking your reset link…"; the form is disabled. | Page opening |
| Link mode | New password and confirmation only. | Valid recovery link |
| Code mode | Email, 6-digit code, new password and confirmation. | No valid link in the address |
| Success | Server message; the form stays disabled; "Return to sign in" link. | Password updated |
| Invalid or expired | Red alert with `INVALID_TOKEN` message and "Request a new link". | Used, expired or wrong link/code |
## 5. Interactions and navigation

| # | Element | User action | System response | Goes to screen |
|---|---|---|---|---|
| 1 | Update password | Submit | Validate the link or code and the password match, update the password, revoke all sessions. | Stay; then "Return to sign in" → S05 |
| 2 | Request new link | Activate | Discard token route and open recovery. | S06 |

Portal: Guest with single-use token. Route: /reset-password (opened from the reset link, or entered with the emailed 6-digit code). Back preserves the originating route and filters.

## 6. Screen-level rules

| Rule ID | Rule | Source |
|---|---|---|
| SR-001 | Check access and ownership on the server; never trust submitted customer, company, role, price, stage or provider status. Apply the documented 401/403/404 behavior and field rules. | Project baseline |
| SR-002 | IDs are UUIDs; timestamps are UTC and displayed in Asia/Ho_Chi_Minh; money and quantities are integers. Mutations use expected versions and idempotency keys where specified. | Project baseline |
| SR-003 | Apply the owning module's lifecycle and validation rules; preserve immutable submitted snapshots and design versions. | Project baseline |
| SR-004 | Use documented project assumptions; do not invent factual company, author, client-approval or course identifiers. | Project baseline |

### Acceptance scenarios

1. With a valid link or email + code and matching valid passwords, the reset succeeds once and all existing sessions are revoked.
2. With expired/reused token or mismatch, reject safely; no password or token is echoed.

## 7. Linked requirements

| FR ID (from the module spec) | What this screen does for it |
|---|---|
| MFG-01/F-USER-010 | **Reset Password** — Verify token purpose, expiry and consumption state. |
| MFG-01/F-USER-011 | **Reset Password** — Atomically replace the password and revoke sessions. |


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
