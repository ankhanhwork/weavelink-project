# Spec Document: Identity & Access

| Field | Value |
| --- | --- |
| Module ID | `MFG-01` |
| Module name | Identity & Access |
| Spec version | v1.2 (synced with website 2026-12-22; spec sync 2, 2026-12-22, Claude for Long: activation of accounts Dony creates from the Sales pipeline, staff session-ended notice) |
| Author (team member) | Group B |
| Date | 2026-09-19 |
| Status | Final Group B demo specification; client operating approval not claimed |
| Approved by (Client role) | Client approved, 2026-09-30 |
| DBIZ2 source | Repository baseline [`function-list.md` §I MFG-01](../docs/function-list.md): `F-USER-001` .. `F-USER-011`; `UC-G03`, `UC-M01` .. `UC-M04`; S04, S05, S06, S07, S11 and S14. DBIZ3 extension: `F-USER-012`, `F-USER-013`, `UC-M09` (S13 notifications). |

---

## 1. Purpose and scope (mandatory)

This module provides Customer registration, verification, email/password authentication, sign-out and password recovery through separate Customer storefront and Dony employee CRM portal entry points. Customer screens use the public storefront shell and navigation; staff screens use the internal Dony CRM shell and never show store/cart navigation. Public registration creates Customer capability only. A Customer may represent a company commissioning uniforms for internal use (Business Buyer) or an individual ordering for personal use (Individual buyer, B2C). Reseller Shop is no longer offered for new requests, orders or classifications since 2026-12-17; older records keep their label. This buyer context does not grant an internal Dony role. Sales, Sales Admin and System Admin access is provisioned only by MFG-03 through the System Admin staff screen and an emailed invitation that the employee accepts on `/staff/invitation`. Google, Facebook and other external identity-provider login are not supported.

**In scope:** register and verify a Customer (`/sign-up`, `/verify-email`, `/auth/callback`); activate a Customer account that Dony created from the Sales pipeline (`/activate`, US-7); accept a staff invitation (`/staff/invitation`); authenticate existing Customers and active Dony employees through their respective portal routes; route a signed-in employee from the staff portal root `/` to the workspace of their role; revoke a session; request and complete portal-bound email recovery; show each authenticated recipient their persisted in-app notifications on both portals (S13).

**Out of scope:** profile maintenance is MFG-02; staff provisioning is MFG-03; phone/SMS verification is disabled.

**Depends on:** Supabase Auth (password storage and the verification, recovery, email-change and invitation emails it sends), WeaveLink server-side session storage and authorization. Business events (design, order, contract) produce in-app notifications; only order placed and delivery verified also send an email, owned by MFG-06 and MFG-07 (owner decision 2026-12-22).

## 2. Actors (mandatory)

| Actor | Role in this module | Where it comes from |
| --- | --- | --- |
| Guest | Registers, verifies, signs in and recovers access | MFG-01 resolved contract; UC-G03/UC-M01/UC-M02/UC-M03 |
| Invited Dony employee | Accepts a token-bound invitation, signs in and recovers access through the employee portal | MFG-01/MFG-03 boundary |
| Member | Authenticated active user; signs out | MFG-01 resolved contract; UC-M04 |
| Customer | Capability created by public registration | MFG-01 role boundary |
| System | Issues sessions, asks Supabase Auth to send account emails, enforces limits and shapes the notification inbox | MFG-01 function contract |

## 3. User scenarios and acceptance criteria (mandatory)

### US-1 (Must): Register account

1. **Given** a new normalized email and valid fields, **when** submitted, **then** one pending Customer and verification event are created atomically.
2. **Given** a duplicate email, **when** registration is retried, **then** return 409 `EMAIL_IN_USE`, create no other account and send no email; the form keeps the entered values, marks the Email field and offers a sign-in link (owner decision 2026-11-29).
3. **Given** a rate-limited resend verification request for a known or unknown email, **when** accepted, **then** return the same generic acknowledgement and queue mail only for an eligible pending account.
4. **Given** a valid unconsumed verification link (opened through `/auth/callback`) or its 6-digit email code (entered on `/verify-email`), **when** used within 24 hours, **then** the pending Customer is activated exactly once and the page confirms "Email verified. You can sign in."; an invalid or expired code returns 409 `INVALID_TOKEN` and the page offers "Resend verification code".
5. **Given** a pending Customer whose email Supabase Auth already confirmed, **when** that Customer signs in with the correct password, **then** the account is activated during sign-in even if the callback page was skipped.
6. **Given** more than 10 registration requests from one IP in one hour, or more than 3 resend/recovery requests for one email or IP in one hour, **when** another request arrives, **then** return 429 `RATE_LIMITED`.

### US-2 (Must): Log in

1. **Given** a verified active user, **when** credentials are correct, **then** create a revocable session with active capabilities.
2. **Given** an unknown email or a wrong password, **when** attempts one through five occur in 15 minutes, **then** return the same generic 401 `AUTHENTICATION_FAILED`; a sixth attempt for the same account or IP in the window returns 429 `RATE_LIMITED`. A successful sign-in clears the counter.
3. **Given** an unverified Customer account and the correct password, **when** login is attempted on `/login`, **then** no session is created, the response is 403 `EMAIL_NOT_VERIFIED` ("Your email is not verified yet…") and only then the login form shows the Resend verification form prefilled with that email (owner decision 2026-11-23). A wrong password never reveals verification state.
4. **Given** an external redirect, **when** login succeeds, **then** discard it and use an allowlisted internal route.
5. Customer accounts use `/login` on the Dony storefront; Dony employees use `/staff/login` on the separate internal CRM. Employee accounts cannot use public registration and have no Google/Facebook or other provider sign-in.
6. **Given** a signed-in employee without a valid return route, **when** login succeeds or the staff root `/` is opened, **then** route Sales to `/consultant/pipeline`, Sales Admin to `/admin/pipeline` and System Admin to `/system/staff`; a visitor without a staff session is sent to `/staff/login`. An employee holding several roles is routed by the first of Sales Admin, Sales, System Admin.
7. **Given** a valid invitation link or the 6-digit code from the invitation email, **when** the invited employee opens `/staff/invitation`, sets a 12–128 character password (skipped if the identity already has one) and accepts, **then** the StaffAccount becomes Active; a used, replaced or expired invitation returns 409 `INVALID_TOKEN` and a wrong code returns 409 `INVALID_CODE`.

### US-3 (Must): Forgot password

1. **Given** any valid email syntax, **when** recovery is requested, **then** return the same acknowledgement.
2. **Given** an eligible account, **when** accepted, **then** queue a single-use 30-minute reset email containing a link and an equivalent 6-digit code.

### US-4 (Must): Reset password

1. **Given** a valid token and matching compliant password, **when** reset commits, **then** consume the token, replace the hash and revoke every session atomically.
2. **Given** concurrent use of one token, **when** both submit, **then** one succeeds and the other returns 409.

### US-5 (Must): Log out

1. **Given** an active Customer session, **when** the Logout action in the storefront account menu runs, **then** revoke it, clear the cookie and route to S05; the internal CRM shell exposes its own Logout action and returns the employee to S08. Logout is a shell/header action, not the MFG-02 profile screen S11.
2. **Given** an already-revoked session, **when** repeated, **then** succeed as an idempotent no-op.

### US-6 (Must): View notifications

1. **Given** an authenticated Customer (storefront `/notifications`) or Dony employee (staff `/notifications`), **when** S13 opens, **then** return only that recipient's persisted in-app notifications, newest first, 20 per page, with an All / Unread filter, the total and the unread count; the recipient is derived from the session, never from client input.
2. **Given** an unread notification, **when** the recipient marks it read or uses "mark all read", **then** store `read_at` once per notification; repeating the action is an idempotent no-op and a foreign ID returns 404.
3. **Given** a notification with a target route, **when** the recipient clicks it, **then** the server re-checks the target, marks the notification read and redirects (303) to the target screen; an inaccessible or obsolete target returns 404 without disclosing data. A staff click without a session goes to `/staff/login` and returns to the notification after sign-in.
4. **Given** notifications about the reader's own actions or minor steps (for example a payment the Customer just made, or order steps Dony staff perform themselves), **when** the inbox is listed, **then** they stay stored but are not shown ("quieter notifications").
5. **Given** several updates of the same order for one employee, **when** the staff inbox is listed, **then** they appear as one row titled with the order number and buyer, showing the newest update and how many earlier ones it groups; reading or opening that row marks all its updates read.
6. Notifications are created by the owning modules' committed events and deduplicated per event/recipient. The in-app inbox is the authoritative channel for business events; order placed and delivery verified also send one email each (owner decision 2026-12-22).

### US-7: Activate an account Dony created

A Sales Admin's "+ Add lead" (MFG-08, owner decision 2026-12-21) creates a Customer account for a new email without a password; it stays unactivated (`invited_at` set, `verified_at` empty) until the person sets their own password.

1. **Given** such an account, **when** Dony adds the lead, **then** Supabase Auth emails a link to `/activate` (with an equivalent 6-digit code).
2. **Given** the emailed link, **when** `/activate` opens, **then** the page "Activate your account" ("Dony created this account after you contacted us. Choose your own password to follow quotes, designs and orders. If you did not contact Dony, ignore the email.") asks only for a new password (12–128 characters) and its repetition; without the link session it also asks for the email and the 6-digit code. "Activate account" sets the password, marks the account verified and opens S05 `/login?verified=1`.
3. **Given** an invalid, used or expired link or code, **when** submitted, **then** return 409 `INVALID_TOKEN` "This link or code is invalid or expired. Ask Dony to send a new one."; mismatched passwords show "The two passwords do not match."; 429 when Supabase Auth rate-limits.
4. **Given** an unactivated account Dony created, **when** someone registers with that email on S04, **then** the typed password is ignored, the activation link is sent again and the response is 409 `ACTIVATION_SENT` "Dony already created an account for this email. We sent you a link: open it to set your password."
5. **Given** an unactivated account Dony created, **when** password recovery is requested for that email on S06, **then** the activation link is sent instead of a reset email and the response stays the generic acknowledgement.

### Edge cases

- Expired, consumed or replaced tokens are rejected without revealing account details.
- A recovery email that Supabase Auth fails to send still returns the generic acknowledgement and is logged; the user can request again.
- Recoverable errors preserve nonsecret input; passwords/tokens are never echoed.
- Missing authentication returns 401, prohibited action 403 and inaccessible object 404.

## 4. Flows (mandatory)

### 4.1 Usage flow

```mermaid
flowchart LR
  Start([Start]) --> Registered{Registered?}
  Registered -->|No| SignUp[Sign up and verify]
  Registered -->|Yes| SignIn[Sign in]
  SignUp --> SignIn
  SignIn --> Catalog[Open catalog]
  SignIn --> Forgot[Request recovery]
  Forgot --> Reset[Reset password]
  Reset --> SignIn
```

### 4.2 Sequence for the main flow

# UC-G03: Register account — SD-02: Sign Up

```mermaid
sequenceDiagram
    actor Guest
    participant AuthUI
    participant AuthController
    participant AuthService
    participant UserAccountDatabase

    Guest->>AuthUI: enter registration information
    AuthUI->>AuthController: submit registration
    AuthController->>AuthService: register user
    AuthService->>UserAccountDatabase: register normalized email idempotently
    alt [email is new]
        UserAccountDatabase-->>AuthService: create Customer account
        AuthService->>AuthService: queue verification message
        AuthService-->>AuthController: registration accepted
        AuthController-->>AuthUI: HTTP 202 acknowledgement
        AuthUI-->>Guest: display verification next step
    else [email already registered]
        UserAccountDatabase-->>AuthService: no mutation
        AuthService-->>AuthController: email in use
        AuthController-->>AuthUI: HTTP 409 EMAIL_IN_USE
        AuthUI-->>Guest: keep entered values, mark Email field, offer sign-in link
    end
```

# UC-M01: Log in — SD-03: Log In

```mermaid
sequenceDiagram
    actor Customer
    participant AuthUI
    participant AuthController
    participant AuthService
    participant UserAccountDatabase
    participant SessionStore

    Customer->>AuthUI: enter login credentials
    AuthUI->>AuthController: submit login request
    AuthController->>AuthService: authenticate user
    AuthService->>UserAccountDatabase: find user and verification state
    alt [account/IP rate limit reached]
        AuthService-->>AuthController: rate limited
        AuthController-->>AuthUI: HTTP 429
        AuthUI-->>Customer: display rate-limit response, no session
    else [unknown identity, invalid credentials, or unverified Customer]
        AuthService-->>AuthController: generic authentication failure
        AuthController-->>AuthUI: HTTP 401 generic response
        AuthUI-->>Customer: display generic login failure
        opt [resend verification requested]
            Customer->>AuthUI: activate Resend verification
            AuthUI->>AuthController: submit resend request
            AuthController->>AuthService: apply resend rate limit and queue if eligible
            AuthService-->>AuthController: generic accepted response
            AuthController-->>AuthUI: HTTP 202 generic acknowledgement
            AuthUI-->>Customer: display generic resend confirmation
        end
    else [verified active account and valid credentials]
        AuthService->>SessionStore: create revocable secure session
        SessionStore-->>AuthService: session created
        AuthService-->>AuthController: authentication success and session cookie
        AuthController-->>AuthUI: HTTP 200, Set-Cookie HttpOnly, Secure, SameSite=Lax
        AuthUI-->>Customer: redirect to allowlisted internal route
    end
```

## 5. Functional requirements (mandatory)

| FR ID | DBIZ2 Subfunction ID | Requirement (system MUST ...) | Actor | Priority |
| --- | --- | --- | --- | --- |
| FR-001 | F-USER-001 | Render the registration form and verification guidance. | Guest | Must |
| FR-002 | F-USER-002 | Validate fields and atomically create one pending Customer. | Guest | Must |
| FR-003 | F-USER-003 | Ask Supabase Auth to send the verification email (link and 6-digit code) and accept either on `/auth/callback` or `/verify-email`. | Guest / System | Must |
| FR-004 | F-USER-004 | Render separate Customer and Dony Employee email/password portal modes, portal-specific recovery and invitation acceptance on `/staff/invitation`; do not offer external identity providers. | Guest / invited employee | Must |
| FR-005 | F-USER-005 | Authenticate, rate-limit, establish a secure server session and route staff to their role workspace. | Guest | Must |
| FR-006 | F-USER-006 | Revoke the current session idempotently. | Member | Must |
| FR-007 | F-USER-007 | Render the email-only recovery form. | Guest / Member | Must |
| FR-008 | F-USER-008 | Validate recovery input without exposing account existence. | Guest / Member | Must |
| FR-009 | F-USER-009 | Record a hashed portal-bound reset request and ask Supabase Auth to send the reset email. | System | Must |
| FR-010 | F-USER-010 | Verify token purpose, expiry and consumption state. | Guest | Must |
| FR-011 | F-USER-011 | Atomically replace the password and revoke sessions. | Valid token holder | Must |
| FR-012 | F-USER-012 | List the session owner's persisted in-app notifications with unread count, All/Unread filter, pagination, hidden own-action events, staff grouping per order and reauthorized target links that mark the notification read on open. | Member | Must |
| FR-013 | F-USER-013 | Mark an owned notification, or all owned unread notifications, read idempotently. | Member | Must |
| FR-014 | F-USER-014 (DBIZ3 extension; screen S59) | Let the owner of a Customer account created by Dony from the Sales pipeline activate it by setting a password through the emailed link or code on `/activate`; resend that link when the email is used on sign-up or recovery. | Guest (invited Customer) | Not set (open question 3) |

### 5.1 Input / Output contract

| FR ID | Input field | Type | Required | Output field | Type | Notes / validation |
| --- | --- | --- | --- | --- | --- | --- |
| FR-001 | route/session context | Session context | Yes | registration form | View model | Name, email, password, confirmation |
| FR-002 | full_name, email, password, confirmation | Strings | Yes | registration acknowledgement | Object | New normalized address: create pending Customer and send verification (202). Existing address: no change; 409 `EMAIL_IN_USE` (owner decision 2026-11-29). 10 requests/IP/hour, then 429. |
| FR-003 | server user; resend email; link session or email + 6-digit code | UUID / email / token | Yes | verified status | Object | Single-use, 24 hours, issued by Supabase Auth; the email shows a link and an equivalent 6-digit code; resend limited to 3 per email or IP per hour with a generic 202 |
| FR-004 | route/session context | Session context | Yes | login model | View model | Includes recovery link |
| FR-005 | email, password, return_to | Strings / URL | Yes | session cookie, return_to | Object | Generic 401; unverified Customer with correct password 403 `EMAIL_NOT_VERIFIED`; sixth attempt per account/IP in 15 minutes 429; return_to allowlisted, otherwise role home |
| FR-006 | secure-cookie session | Session | Yes | session_invalidated | Boolean | Clear cookie; repeated call succeeds |
| FR-007 | route context | Route context | Yes | recovery form | View model | Email only |
| FR-008 | email | String | Yes | accepted | Boolean/status | Three requests/account/IP/hour; generic response |
| FR-009 | server user, portal | UUID / enum | Yes | reset request and email | Object | Hashed portal-bound 30-minute request; a new request replaces the previous one; delivery failure is logged, response stays generic |
| FR-010 | reset token | Opaque token | Yes | validity status | Enum | Purpose/expiry/consumption checked; one concurrent winner |
| FR-011 | token, new_password, confirmation | Token / strings | Yes | confirmation | Object | Consume token, replace hash, revoke sessions; 409/422 as specified |
| FR-012 | session, page, unread? | Session / integer / `1` | Session required | notifications (with reference and can_open), total, unread, page, page_size | Paginated object | page 1–10000; page_size fixed at 20; other query keys 422 `INVALID_FILTER`; recipient from session only; target routes reauthorized on open |
| FR-013 | notification_id or all=true, session | UUID / boolean / session | Yes | read_at or marked count | Object | Owner only; foreign ID 404; repeated call returns the original read_at; a staff order row marks every update of that order |
| FR-014 | access_token (link session) or email + 6-digit code; password, confirmation | Token / strings | Yes | email | Object | Only an active, unclosed Customer account with `invited_at` set and `verified_at` empty; password 12–128 and equal to confirmation (else 422); invalid/expired link or code 409 `INVALID_TOKEN`; Supabase rate limit 429; same-origin request only; on success set `verified_at` and sign the link session out |

### 5.2 Business rules

| Rule ID | Rule | Why it exists |
| --- | --- | --- |
| BR-001 | Email is case-normalized and globally unique. | Prevent duplicate identities. |
| BR-002 | Client-supplied role, user ID or buyer-organization identifier is never authority; internal Dony roles come only from an active StaffAccount created through MFG-03. | Prevent privilege escalation. |
| BR-003 | Password is 12-128 characters, spaces allowed, stored only as a hash. | Protect credentials. |
| BR-004 | Sessions use Secure, HttpOnly, SameSite=Lax cookies, CSRF protection, 30-minute idle and 24-hour absolute expiry. | Bound session exposure. |
| BR-005 | Tokens are random, purpose-bound, single-use and replaced on resend; WeaveLink stores only hashes of its own tokens. A verification, reset or invitation email (sent by Supabase Auth) presents a link and an equivalent 6-digit code; using either form consumes it. | Prevent token replay/leakage. |
| BR-006 | UUIDs, UTC timestamps, version checks and idempotency apply. | Make retries and concurrency deterministic. |
| BR-007 | Customer and employee recovery routes use generic responses and hashed single-use 30-minute tokens (link or 6-digit code); each token is bound to the portal that issued it and returns there after reset. | Prevent enumeration and portal confusion. |
| BR-008 | Authentication is first-party email/password only. Google, Facebook and other social/third-party sign-in flows are unsupported. | Match the registration, invitation and recovery model. |
| BR-009 | Sign-in attempts are limited to 5 per account and 5 per IP in a 15-minute window; registration to 10 per IP per hour; verification resend and password recovery to 3 per email and per IP per hour. | Slow down guessing and email abuse. |
| BR-010 | The in-app inbox hides events the reader caused or that are routine for them, and groups a staff member's updates of one order into one row; hidden rows stay stored. | Keep notifications useful. |

## 6. Key entities (mandatory)

| Entity | Attributes (from Input/Output fields) | Relationships |
| --- | --- | --- |
| User | id, email, full_name, auth_user_id, customer_capability, verified_at, active, closed_at, version | Password hash held by Supabase Auth and linked through auth_user_id; no single global staff role |
| StaffAccount | id, user_id, work_email, roles, status, version | One internal Dony employee account with one or more distinct roles (`Sales`, `Sales Admin`, `System Admin`) provisioned by MFG-03; separate from Customer registration. An active Staff session can use all granted roles at once. Each operation still applies its role-specific authorization and record scope. |
| SystemCapability | user_id, role, active | System Admin is separate |
| Session | id, user_id, token_hash, expiries, revoked_at | Raw token not stored/logged |
| OneTimeToken | user_id, purpose, token_hash, expires_at, consumed_at | Single-use and purpose-bound; stored as `password_recovery_requests` (portal, link_hash) and staff invitations; verification codes live in Supabase Auth |
| Notification | id, recipient_user_id, source_event_id, type, title, body, target_route?, email_delivery_state, created_at, read_at? | Unique per source event and recipient; created by owning modules' events; `email_delivery_state` is stored but not used by the two order emails |

## 7. Screens involved

| Screen ID | Screen name | Priority | Screen Spec file |
| --- | --- | --- | --- |
| S04 | Registration, with email verification on `/verify-email` and `/auth/callback` | Must | `screens/S04-customer-sign-up.md` |
| S05 | Customer storefront login | Must | `screens/S05-customer-login.md` |
| S06 | Customer storefront recovery request | Must | `screens/S06-customer-forgot-password.md` |
| S07 | Customer storefront password reset | Must | `screens/S07-customer-reset-password.md` |
| S08 | Dony employee CRM login and invitation acceptance (`/staff/login`, `/staff/invitation`) | Must | `screens/S08-staff-login.md` |
| `/activate` | Activate an account Dony created (US-7, FR-014); described in S07 §3.2 | Not set | `screens/S07-customer-reset-password.md` |
| S09 | Dony employee CRM recovery request | Must | `screens/S09-staff-forgot-password.md` |
| S10 | Dony employee CRM password reset | Must | `screens/S10-staff-reset-password.md` |
| S13 | Notifications (storefront and staff portal) | Must | `screens/S13-notifications.md` |
| S11 | Profile page (MFG-02, MVP Should); no separate logout page | Should | `screens/S11-profile.md` |
| Storefront / CRM shell | Logout action | Must | Header/account-menu action; no separate screen |
| S14 | Safe default catalog destination | Must | `screens/S14-product-catalog.md` |

## 8. Success criteria (mandatory)

| SC ID | Criterion | How it is measured |
| --- | --- | --- |
| SC-001 | All thirteen functions map one-to-one to FRs and retries/concurrency are deterministic. | Contract, idempotency and race tests. |
| SC-002 | Login, resend and recovery do not disclose account existence; registration reports an email already in use (owner decision 2026-11-29). | Compare status, body and timing class for new/existing addresses and known/unknown credentials. |
| SC-003 | Passwords, raw tokens and session secrets never appear in responses/logs/demo data. | Security and log inspection. |
| SC-004 | Each limit in BR-009 returns 429 on the first request over the limit and allows requests again after the window. | Scripted attempts against `/api/auth/login`, `/api/auth/register`, `/api/auth/resend-verification`, `/api/auth/recover`. |
| SC-005 | A Customer and an employee each see only their own notifications; clicking one marks it read and opens its target; a staff order's updates show as one row. | Two test accounts; inspect `/notifications` on both portals before and after a click. |

## 9. Assumptions

- This is a DBIZ 3 classroom demo by Group B; no client approver is assigned.
- Organization/contact data are fictional labeled samples.
- Email is the only verification/recovery channel; Supabase Auth sends these emails.

## 10. Open questions

| # | Question | Blocking? | Owner | Status |
| --- | --- | --- | --- | --- |
| 1 | Administrative project inputs | No | Group B | Group B; DBIZ 3; approved by Group B; no client approver; classroom demo with fictional labeled data. |
| 2 | Identity and access behavior | No | Group B | Resolved — no remaining open questions; roles, lifetimes, session policy, limits and email-only recovery are specified in sections 3, 5 and 9. |
| 3 | Account activation on `/activate` (US-7, FR-014, added 2026-12-22 with "+ Add lead") has no function ID in `function-list.md`, no release priority and no screen ID of its own. Which function ID, priority and screen should it have? | No | Group B | Partly answered (spec sync 2, 2026-12-22): function F-USER-014, screen S59; the Could label awaits owner confirmation (PRD §7) |

## 11. Traceability to DBIZ2

The repository DBIZ2 baseline is [`docs/spec/docs/function-list.md`](../docs/function-list.md), section I MFG-01. Each historical function ID below identifies a concrete source-table row; notifications are explicitly marked as DBIZ3 extensions.

| Spec section | DBIZ2 source | Location |
| --- | --- | --- |
| Registration | `UC-G03`; `F-USER-001` .. `003` | S04; Sections 3 and 5 |
| Login | `UC-M01`; `F-USER-004` .. `005` | S05 (Customer), S08 (employee); Sections 3 and 5 |
| Notifications | `UC-M09`; `F-USER-012` .. `013` (DBIZ3 extension) | S13; Sections 3 and 5 |
| Logout | `UC-M04`; `F-USER-006` | Storefront account menu / internal CRM shell; Sections 3 and 5; not S11 |
| Recovery | `UC-M02`, `UC-M03`; `F-USER-007` .. `011` | S06, S07 (Customer), S09, S10 (employee); Sections 3 and 5 |

## Completion checklist

- [x] Scope, actors, scenarios, flows and edge cases are defined.
- [x] Function, entity, screen and ID traceability is complete.
- [x] Assumptions and resolved decisions are explicit.
- [x] No unresolved placeholders remain.
