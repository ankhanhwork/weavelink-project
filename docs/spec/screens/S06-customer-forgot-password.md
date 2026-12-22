# Screen Spec: S06 Forgot Password

| Field | Value |
|---|---|
| Screen ID | `S06` |
| Screen name | Customer Storefront Forgot Password |
| Actor | Guest |
| Priority | Must (MVP) |
| Belongs to module | [MFG-01](../specs/spec-MFG-01.md) |
| Route | `/forgot-password` (Customer storefront only) |
| Mockup image | img/S06-01-customer-forgot-password.png |
| Status | Resolved implementation specification; spec sync 2 (2026-12-22, Claude for Long): activation link for an account Dony created |


## 1. Purpose

**Shown when:** A Customer requests account recovery from the Dony storefront. This page retains the storefront utility bar, customer navigation header and footer. Password recovery returns the same confirmation for known and unknown email addresses. Eligible requests queue a single-use Customer-bound reset link and invalidate the previous Customer link. Staff recovery is isolated to S09; no social-provider recovery is offered.

**The user leaves this screen when:** An authorized action in section 5 succeeds, the user follows a role-allowed global route, or they return to the validated originating route.

## 2. Mockup

![Screen mockup](img/S06-01-customer-forgot-password.png)

Screenshot of the live website at 1440 × 900 with synthetic demo data, captured 2026-12-22 (spec-sync step 3). Written requirements take precedence.

## 3. Element inventory

| # | Element | Type | Content / data source | Required | Validation |
|---|---|---|---|---|---|
| 1 | Screen heading | Heading | Breadcrumb "Sign in › Forgot password"; heading "Forgot your password?"; text "Enter your email address and we'll send you a link to reset your password." | Yes | Static route title. |
| 2 | Route | Navigation target | `/forgot-password` | Yes | Customer portal only; staff recovery uses S09. |
| 3 | Email | Email input | Placeholder "you@example.com" | Yes | Valid email, at most 254 characters; normalized; the page never indicates whether it exists. |
| 4 | Send reset email | Primary action | Label "Sending…" while pending | Yes | Rate-limited: 3 per email and per IP per hour (MFG-01 BR-009); a new request invalidates the previous link. |
| 5 | Response | Status text | "If the account is eligible, a password reset email will be sent." (HTTP 202) | Yes | Same text for existing, unverified and unknown emails. Only a verified Customer receives a reset email, sent by Supabase Auth with a link and a 6-digit code. An unactivated account that Dony created from the Sales pipeline receives the `/activate` link instead (MFG-01 US-7). |
| 6 | Back to sign in | Link | "← Back to sign in" | Yes | Destination: S05. |
| 7 | Help note | Static text | "If an eligible account matches, a reset link will be sent. The link expires in 30 minutes and can only be used once." | Yes | Static. |
| 8 | API errors | Status text | Standard error envelope | Conditional | 422 invalid email; 429 rate limit; 503 "Password recovery is temporarily unavailable. Try again later." |

## 4. States

**Loading, access, errors and retry:** Show a labelled Loading state while reads resolve. A missing or inaccessible route returns a safe 401/403/404 without disclosing protected records. Error states show the API code, message, field_errors and request_id while preserving safe input. Retry transient reads; retry a mutation only with the original idempotency key and identical payload. Preserve safe user input after recoverable failures.

| State | What the user sees | Trigger |
|---|---|---|
| Initial | Email field, Send reset email, back link and help note. | Page opened |
| Success | The neutral response text (element 5); the user may submit again, subject to the rate limit. | HTTP 202 |
| Rate limited | The rate-limit message; no email is sent. | HTTP 429 |
## 5. Interactions and navigation

| # | Element | User action | System response | Goes to screen |
|---|---|---|---|---|
| 1 | Send reset email | Submit | Generic response; Supabase Auth emails a reset link and 6-digit code only to an eligible Customer; the previous link is invalidated. | Stay on S06; the email leads to S07 |
| 2 | Back to sign in | Activate | Navigate. | S05 |

Portal: Guest. Route: /forgot-password. Back preserves the originating route and filters. 

## 6. Screen-level rules

| Rule ID | Rule | Source |
|---|---|---|
| SR-001 | Check access and ownership on the server; never trust submitted customer, company, role, price, stage or provider status. Apply the documented 401/403/404 behavior and field rules. | Project baseline |
| SR-002 | IDs are UUIDs; timestamps are UTC and displayed in Asia/Ho_Chi_Minh; money and quantities are integers. Mutations use expected versions and idempotency keys where specified. | Project baseline |
| SR-003 | Apply the owning module's lifecycle and validation rules; preserve immutable submitted snapshots and design versions. | Project baseline |
| SR-004 | Use documented project assumptions; do not invent factual company, author, client-approval or course identifiers. | Project baseline |

### Acceptance scenarios

1. For existing and unknown emails, show identical confirmation text and response shape in each portal.
2. At fourth request within an hour, return 429 without sending another link.

## 7. Linked requirements

| FR ID (from the module spec) | What this screen does for it |
|---|---|
| MFG-01/F-USER-007 | **Forgot Password** — Render the email-only recovery form. |
| MFG-01/F-USER-008 | **Forgot Password** — Validate recovery input without exposing account existence. |
| MFG-01/F-USER-009 | **Forgot Password** — Record a portal-bound reset request; Supabase Auth sends the reset email (FR-009). |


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
