# Screen Spec: S11 User Profile

| Field | Value |
|---|---|
| Screen ID | `S11` |
| Screen name | User Profile |
| Actor | Member (Customer on the storefront; Dony employee on the staff portal) |
| Priority | Should (MVP) |
| Belongs to module | [MFG-02](../specs/spec-MFG-02.md) |
| Route | `/profile` on the storefront ("My info") and on the staff portal |
| Mockup image | img/S11-01-profile.png |
| Status | Resolved implementation specification; synced with the website 2026-12-22; owner answers 2026-12-22 (C-09) |


## 1. Purpose

**Shown when:** A signed-in user opens their own profile from the account menu. Both portals use the same profile API (MFG-02) and the same session-owner rule.

- **Storefront ("My info")**: the Customer edits the full name; email is read-only (customers cannot change the account email on the website; they contact Dony, MFG-02 US-3.4); account type is shown; Change password and Sign out are on the page.
- **Staff portal ("Profile")**: the employee edits the full name, sees all roles, and requests an email change that Supabase Auth confirms by email; Change password is on the page; sign-out is in the header account menu.

**The user leaves this screen when:** They open Change password (S12), sign out, or follow another menu route.

## 2. Mockup

![S11 screen mockup](img/S11-01-profile.png)

Screenshot of the live website at 1440 × 900 with synthetic demo data, captured 2026-12-22 (spec-sync step 3). Written requirements take precedence.

## 3. Element inventory

| # | Element | Type | Content / data source | Required | Validation |
|---|---|---|---|---|---|
| 1 | Screen heading | Heading | Storefront: breadcrumb "My info", heading "My info", text "Your account details at Dony."; staff: heading "Profile" | Yes | Static route title. |
| 2 | Email | Read-only text | Current email ("Current email" on staff) | Yes | Never editable on the storefront. |
| 3 | Pending email | Read-only text | `pending_email` ("Pending email verification" on staff) | Conditional | Shown only while an email change waits for confirmation. |
| 4 | Account type / Roles | Read-only text or badges | Storefront: roles joined ("Account type"); staff: one badge per role (Sales, Sales Admin, System Admin) | Yes | Not editable by the user. |
| 5 | Full name | Text input | `full_name` | Yes | Trim; 1..100 characters. The storefront note says: "Your full name is also the name you type when signing a contract." |
| 6 | Save name | Action | `action=name`, `expected_version` | Yes | Storefront: disabled until the name changes. Stale version → 409 `VERSION_CONFLICT`, the page reloads the profile. |
| 7 | New email address + Current password | Email input, secret input | `action=email` (staff portal only) | Staff only | Valid unique email, at most 254 characters; current password required; 409 `EMAIL_IN_USE`; wrong password 403 `REAUTHENTICATION_FAILED`. |
| 8 | Send confirmation | Action | Request the email change (staff only) | Staff only | Returns 202; Supabase Auth sends the confirmation email; the current email stays active until confirmed. |
| 9 | Change password | Link | Open S12 | Yes | Destination: S12. |
| 10 | Sign out | Action | Storefront page button; staff header menu | Yes | Revokes the current session and returns to the portal sign-in route. |
| 11 | Notices | Status / alert | "Password changed. Other sessions have been signed out." after S12; server messages after saves | Conditional | Shown once; query removed from the address bar. |

## 4. States

**Loading, access, errors and retry:** "Loading your information…" while the profile loads. A missing session redirects to the portal sign-in route with `return_to=/profile`. A failed load shows "Your information could not be loaded. Try again." with a "Try again" button (storefront). Password inputs are cleared after every submit.

| State | What the user sees | Trigger |
|---|---|---|
| Loaded | Account details and the actions above. | Profile read succeeds |
| Name saved | Server message; profile reloads. | 200 |
| Email pending (staff) | Server message and the Pending email row. | 202 |
| Email confirmation link failed (staff) | "The confirmation link could not be used. Request a new email change." | Returning from the email link with an error fragment |
| Conflict | Server message; the profile reloads with the newest version. | 409 `VERSION_CONFLICT` |

## 5. Interactions and navigation

| # | Element | User action | System response | Goes to screen |
|---|---|---|---|---|
| 1 | Save name | Submit | Check `expected_version`, update full_name. | S11 |
| 2 | Send confirmation (staff) | Submit new email + current password | Verify the password, store the pending email, Supabase Auth sends the confirmation; after confirmation the employee's other sessions are revoked. | S11 |
| 3 | Change password | Activate | Navigate. | S12 |
| 4 | Sign out | Activate | Revoke the current session. | S05 (storefront) / S08 (staff) |

## 6. Screen-level rules

| Rule ID | Rule | Source |
|---|---|---|
| SR-001 | The server reads and changes only the session owner's profile; a submitted user ID is ignored. | MFG-02 FR-001 |
| SR-002 | Mutations carry `expected_version`; stale versions return 409. | MFG-02 BR-006 |
| SR-003 | Email change is available only on the staff portal (MFG-02 BR-003); a Customer contacts Dony (owner answers 2026-12-22, C-09). | MFG-02 |
| SR-004 | Roles are read-only here; roles are managed on S48. | MFG-03 |

### Acceptance scenarios

1. A user can update only their own full name; a stale `expected_version` returns 409 without overwriting.
2. The storefront page shows no email-change form; the staff page sends an email change only with the correct current password.
3. Roles cannot be edited; Sign out revokes the current server session.

## 7. Linked requirements

| FR ID (from the module spec) | What this screen does for it |
|---|---|
| MFG-02/FR-001 | Return only the session owner's profile. |
| MFG-02/FR-002 | Render the own-profile edit model; email read-only on the storefront. |
| MFG-02/FR-003 | Save name changes (both portals) and staff email changes with version and verification controls. |
| MFG-01/FR-006 | Sign out. |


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

### Email-change authorization (staff portal only)

Requesting a pending email requires the current password; secret input is cleared after every submit. Saving the full name alone requires no password. Supabase Auth confirms the new address by email; an invalid or expired link leaves the current email active. Roles remain read-only.
