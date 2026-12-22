# Screen Spec: S04 Sign Up

| Field | Value |
|---|---|
| Screen ID | `S04` |
| Screen name | Sign Up |
| Actor | Guest |
| Priority | Must (MVP) |
| Belongs to module | [MFG-01](../specs/spec-MFG-01.md) |
| Route | `/sign-up` |
| Mockup image | img/S04-01-customer-sign-up.png |
| Status | Resolved implementation specification; spec sync 2 (2026-12-22, Claude for Long): email of an account Dony created (ACTIVATION_SENT) |


## 1. Purpose

**Shown when:** A Guest opens `/sign-up` on Dony's public storefront to create a Customer account. The page keeps the shared storefront header (brand, navigation, language toggle, account menu) and footer. The registrant may buy for a company (Business Buyer) or for themselves (Individual buyer); the buyer type is declared later on a design request or order, not here. Registration never creates a Sales, Sales Admin or System Admin account and never provisions a company as a system tenant.

The same screen covers email verification (MFG-01 FR-003): after a successful sign-up the form is replaced by one verification step on the same page, the standalone code page `/verify-email` accepts the 6-digit code later, and the link in the email opens the technical route `/auth/callback`. Supabase Auth sends the verification email.

**The user leaves this screen when:** The email is verified (link or code) and the browser goes to S05 `/login?verified=1`, or the user follows "Sign in".

## 2. Mockup

![S04 screen mockup](img/S04-01-customer-sign-up.png)

Screenshot of the live website at 1440 × 900 with synthetic demo data, captured 2026-12-22 (spec-sync step 3). Written requirements take precedence.

## 3. Element inventory

| # | Element | Type | Content / data source | Required | Validation |
|---|---|---|---|---|---|
| 1 | Screen heading | Heading | Kicker "WEAVELINK · STOREFRONT", heading "Sign Up", intro "Create a customer account to start your made-to-order journey." | Yes | Static route title. |
| 2 | Route | Navigation target | `/sign-up`; verification code page `/verify-email`; link handler `/auth/callback` | Yes | Public routes; no session required. |
| 3 | Full name | Text input | `full_name` | Yes | Trim; 1..100 characters. |
| 4 | Email | Email input | `email` | Yes | Valid email format, at most 254 characters; case-normalized; globally unique. |
| 5 | Password | Secret input with show/hide toggle | `password`; hint "12–128 characters. Spaces allowed." | Yes | 12..128 characters, spaces allowed; never echoed or logged. |
| 6 | Confirm password | Secret input with show/hide toggle | `confirmation` | Yes | Must match Password exactly; the browser checks first ("The two passwords do not match.") and the server checks again. |
| 7 | Create account | Primary action | Label "Creating account…" while pending | Yes | Disabled while pending. |
| 8 | Email-in-use message | Inline field error | "This email is already in use. Enter a different email or Sign in." | Conditional | Shown on 409 `EMAIL_IN_USE`; the Email field is scrolled into view, focused and marked invalid; every entered value is kept. |
| 9 | Verification step | Replaces the form after success | Server message; "We sent a verification email to {email}. Open its link, or enter its 6-digit code here." | Conditional | Shown after HTTP 202; the email is shown once and is not editable. |
| 10 | 6-digit code | Numeric input + "Verify email" | `code` | Yes in the verification step | Exactly 6 digits; link and code expire after 24 hours; a used code cannot be reused. |
| 11 | Resend verification code | Secondary action | Generic acknowledgement with the local time (Asia/Ho_Chi_Minh) | No | Rate-limited (MFG-01 BR-009: 3 per email and per IP per hour); the response never reveals whether an account exists. |
| 12 | Sign in link | Link | "Already have an account? Sign in" | Yes | Destination: S05. |
| 13 | API errors | Inline alert | Standard error envelope | Conditional | 422 invalid fields or mismatched confirmation; 409 `EMAIL_IN_USE`; 409 `ACTIVATION_SENT` "Dony already created an account for this email. We sent you a link: open it to set your password." when Dony created an unactivated account for this email from the Sales pipeline (the typed password is ignored and the `/activate` link is sent again, MFG-01 US-7); 429 rate limit (10 registrations per IP per hour); 503 "Registration is temporarily unavailable." |

**`/verify-email` (code page):** heading "Verify email", text "Enter the 6-digit code from your verification email. The code and link expire after 24 hours.", fields Email and 6-digit code, action "Verify email", then "Didn't get a code, or did it expire?" with an Email field and "Resend verification code", and a "Return to sign in" link.

**`/auth/callback` (link handler):** reads the Supabase session from the link, shows "Checking your verification link…", verifies the account and continues to S05. An invalid or expired link shows "This verification link is invalid or expired. Enter the 6-digit code from the email or request another email." with a link "Enter a 6-digit code instead" to `/verify-email`.

## 4. States

**Loading, access, errors and retry:** While a request runs the form is disabled and the button shows its pending label. Errors appear in a red alert under the form. After a failed request the password fields are cleared, except on `EMAIL_IN_USE`, where every entered value is kept.

| State | What the user sees | Trigger |
|---|---|---|
| Initial | Full name, Email, Password, Confirm password, Create account and the Sign in link. | Page opened |
| Verification pending | The form is replaced by the verification step (element 9–11). | HTTP 202 from registration |
| Verified | Browser goes to S05 `/login?verified=1`; S05 fills the email, focuses the password and shows "Email verified successfully / Your account is ready!" for about 4.5 seconds. | Valid code or link |
| Email in use | Element 8; values kept. | HTTP 409 `EMAIL_IN_USE` |
| Invalid input | Red alert with the server message; password fields cleared. | HTTP 422 |
| Invalid code | Red alert with the server message; the code field is cleared. | Wrong, used or expired code |
| Rate limited | Red alert with the rate-limit message. | HTTP 429 |

## 5. Interactions and navigation

| # | Element | User action | System response | Goes to screen |
|---|---|---|---|---|
| 1 | Create account | Submit | Validate; create one Customer identity pending verification; Supabase Auth sends the email with link and 6-digit code. | Verification step on S04 |
| 2 | Verify email | Submit code | Activate the Customer exactly once. | S05 `/login?verified=1` |
| 3 | Verification link | Open from email | `/auth/callback` verifies and continues. | S05 `/login?verified=1` |
| 4 | Resend verification code | Activate | Rate-limited resend; generic acknowledgement with time. | Stay |
| 5 | Sign in | Activate | Navigate. | S05 |

Portal: Guest. Routes: `/sign-up`, `/verify-email`, `/auth/callback`.

## 6. Screen-level rules

| Rule ID | Rule | Source |
|---|---|---|
| SR-001 | Check access and ownership on the server; never trust a submitted role. Registration creates only a Customer identity. | Project baseline |
| SR-002 | IDs are UUIDs; timestamps are UTC and displayed in Asia/Ho_Chi_Minh. | Project baseline |
| SR-003 | An unverified account cannot sign in (S05 returns 403 `EMAIL_NOT_VERIFIED`). | MFG-01 FR-005 |
| SR-004 | Verification and resend responses never reveal whether another account exists, except the explicit `EMAIL_IN_USE` result on registration (owner decision 2026-11-29). | MFG-01 |

### Acceptance scenarios

1. With valid fields and matching confirmation, registration returns 202, creates only a Customer account and the page shows the verification step with the entered email.
2. Entering the 6-digit code (on S04 or `/verify-email`) or opening the link within 24 hours activates the account once and opens S05 with the email filled and the verified notice.
3. With an email that is already registered, return 409 `EMAIL_IN_USE`, create nothing, keep every value and mark the Email field.
4. Mismatched passwords show "The two passwords do not match." without a request.
5. "Resend verification code" shows the same acknowledgement for any email and is limited per BR-009.

## 7. Linked requirements

| FR ID (from the module spec) | What this screen does for it |
|---|---|
| MFG-01/FR-001 | Render the registration form and verification guidance. |
| MFG-01/FR-002 | Validate fields and create one pending Customer; report an email that is already registered. |
| MFG-01/FR-003 | Supabase Auth sends the verification email; accept the link on `/auth/callback` or the code on S04 or `/verify-email`; resend. |
| MFG-01/BR-009 | Registration and resend rate limits. |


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
