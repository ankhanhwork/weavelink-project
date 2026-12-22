# Screen Spec: S05 Log In

| Field | Value |
|---|---|
| Screen ID | `S05` |
| Screen name | Customer Storefront Log In |
| Actor | Guest / Customer |
| Priority | Must (MVP) |
| Belongs to module | [MFG-01](../specs/spec-MFG-01.md) |
| Route | `/login` (Customer storefront only) |
| Mockup image | img/S05-01-customer-login.png |
| Status | Resolved implementation specification |


## 1. Purpose

**Shown when:** A Guest or Customer opens the storefront sign-in route `/login`. A visitor who already has a valid Customer session is redirected on the server to the allowlisted `return_to` or `/` without seeing the form. Staff sign-in is S08 (`/staff/login`) and staff invitation acceptance is `/staff/invitation` (S08).

**The user leaves this screen when:** Authentication succeeds and the server redirects to an allowlisted Customer route or the storefront default.

## 2. Mockup

![S05 historical reference](img/S05-01-customer-login.png)

### Mockup deviations

- The storefront header has no "Request design service" action; S24 opens from a product page.
- The mockup omits the resend-verification action and the verified notice; implement them below.
- Omit Google/Facebook sign-in controls; social sign-in is not available.

## 3. Element inventory

| # | Element | Type | Content / data source | Required | Validation |
|---|---|---|---|---|---|
| 1 | Screen heading | Heading | Kicker "WEAVELINK · STOREFRONT", heading "Sign in", text "Sign in to your customer account." | Yes | Static route title. |
| 2 | Route / portal | Navigation target | `/login`, Customer storefront | Yes | Route-derived; never accept a client-supplied role. |
| 3 | Email address | Email input | Email | Yes | At most 254 characters; trim and case-normalize. After verification (`?verified=1`) the verified email is filled in. |
| 4 | Password | Secret input with show/hide toggle | Secret | Yes | At most 256 characters; cleared after every attempt; never logged or echoed. |
| 5 | return_to | Field / control | Internal URL, optional | As specified | Allowlisted route only; reject external redirects. |
| 6 | Create account | Action | Open Customer registration | Yes | Destination: S04. |
| 7 | Verification state | Server result | 403 `EMAIL_NOT_VERIFIED` | As specified | Only returned when the password is correct but the email is not verified; no session is created. |
| 8 | Failed attempts | Server counter | Server counter | As specified | Limit 5 per account and 5 per IP within 15 minutes (MFG-01 BR-009); return 429. |
| 9 | Sign in | Primary action | Verify credentials, establish session, redirect; label "Signing in…" and status "Checking your details…" while pending | Yes | Secure HttpOnly session cookie; destination is the allowlisted return_to or S14 `/catalog`. |
| 10 | Forgot password? | Link | Open Customer recovery | Yes | Destination: S06. |
| 11 | Resend verification | Secondary action with "Email for verification" field | Generic, rate-limited resend request | As specified | Shown only after a 403 `EMAIL_NOT_VERIFIED` result, with that email filled in; the acknowledgement is generic and shows the local time. |
| 13 | Verified notice | Toast | "Email verified successfully / Your account is ready!" | Conditional | Shown for about 4.5 seconds when arriving from S04 verification (`?verified=1`); the query is removed from the address bar. |
| 12 | Social sign-in | Provider controls | None | No | Not available; omit provider controls. |

## 4. States

**Loading, access, errors and retry:** Show a labelled Loading state while reads resolve. A missing or inaccessible route returns a safe 401/403/404 without disclosing protected records. Error states show the API code, message, field_errors and request_id while preserving safe input. Retry transient reads; retry a mutation only with the original idempotency key and identical payload. Preserve safe user input after recoverable failures.

| State | What the user sees | Trigger |
|---|---|---|
| Empty | Not applicable; sign-in is a form and has no list data. | Static form route |
| Success | Authenticated Customer session and allowlisted destination. | Valid verified credentials |
| Verification required | Red alert with the server message and the Resend verification form. | 403 `EMAIL_NOT_VERIFIED` (correct password, unverified email) |
| Invalid credentials | Red alert with a generic message; the password is cleared. | 401 for an unknown email or wrong password |
| Already signed in | No form; server redirect to `return_to` or `/`. | Valid Customer session |
| Rate limited | Generic rate-limit response; no session is created. | Account/IP limit is reached |

## 5. Interactions and navigation

| Action | Result | Destination / rule |
|---|---|---|
| Sign in | Validate credentials and verification status; on success create session and secure cookie. | Allowlisted return_to or S14 |
| Resend verification | Submit a rate-limited request and show generic acknowledgement. | Remain on S05 |
| Forgot password | Start Customer password recovery. | S06 |
| Create account | Open registration. | S04 |

## 6. Screen-level rules

| Rule ID | Rule | Source |
|---|---|---|
| SR-001 | Check access and ownership on the server; never trust submitted customer, company, role, price, stage or provider status. Apply the documented 401/403/404 behavior and field rules. | Project baseline |
| SR-002 | IDs are UUIDs; timestamps are UTC and displayed in Asia/Ho_Chi_Minh; money and quantities are integers. Mutations use expected versions and idempotency keys where specified. | Project baseline |
| SR-003 | Apply the owning module's lifecycle and validation rules; preserve immutable submitted snapshots and design versions. | Project baseline |
| SR-004 | Use documented project assumptions; do not invent factual company, author, client-approval or course identifiers. | Project baseline |
- Do not create a session for an unverified account.
- Use the same 401 response for an unknown account and a wrong password. Only a correct password for an unverified account returns 403 `EMAIL_NOT_VERIFIED` (MFG-01 FR-005).
- Resend requests are rate-limited and return a generic acknowledgement.
- After five failed attempts per account or per IP within 15 minutes, return 429.
- Staff sign-in is available only on S08.

## 7. Linked requirements

| Requirement | Summary |
|---|---|
| MFG-01/FR-004 | Render the Customer sign-in mode and portal-specific recovery route. |
| MFG-01/FR-005 | Authenticate, rate-limit, and establish a secure session only for verified accounts. |
| MFG-01/US-1 | Register, verify email, and resend verification; resend does not reveal account existence. |
| MFG-01/US-2 | Sign in, handle unverified accounts, and establish a session only after successful verification. |

## 8. Responsive and accessibility notes

Use associated labels, keyboard-operable controls, visible focus, inline validation, and an announced authentication result. Keep the form usable at narrow viewport widths.

## 9. Open questions

None.

## Completion checklist

- [x] Route, actor, module, priority, and mockup status are identified.
- [x] Element fields, actions, validation, and data ownership are documented.
- [x] Loading, empty, error and success states are documented.
- [x] Navigation and acceptance scenarios are explicit.
- [x] Responsive and accessibility requirements are documented in this screen.
