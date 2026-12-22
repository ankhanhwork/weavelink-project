# Spec Document: Profile & Settings

| Field | Value |
| --- | --- |
| Module ID | `MFG-02` |
| Module name | Profile & Settings |
| Spec version | v1.1 (synced with website 2026-12-22); owner answers 2026-12-22 (C-09) |
| Author (team member) | Group B |
| Date | 2026-09-19 |
| Status | Final Group B demo specification; client operating approval not claimed |
| Approved by (Client role) | Client approved, 2026-09-30 |
| DBIZ2 source | Repository baseline [`function-list.md` §II MFG-02](../docs/function-list.md): `F-PROF-001` .. `F-PROF-005`; `UC-M05`, `UC-M07`, `UC-M08`; S11, S12. |

---

## 1. Purpose and scope (mandatory)

MVP priority: **Should** (see [MVP scope](../../prd.md)). S11/S12 are released on both portals: the storefront account menu opens "My info" (`/profile`) and the staff account menu opens "My Profile" (`/profile` on the staff portal); both link to `/profile/change-password`. Account recovery remains available through MFG-01.

Authenticated active members (Customers and Dony employees) view and maintain their own identity details and change a known password. Buyer organization and buyer type are captured on design requests and orders, not on the profile. The server derives identity from the session. This module cannot assign internal Dony roles or transfer ownership.

**In scope:** view profile; edit full name; request a verified email change (staff portal only); change password after current-password verification; sign out from the Security card.

**Decision (owner answers 2026-12-22, C-09):** a Customer cannot change the account email on the website; they contact Dony. The storefront shows the email read-only. Email change is offered only to Dony employees.

**Out of scope:** recovery without a current password is MFG-01; role/membership management is MFG-03.

## 2. Actors (mandatory)

| Actor | Role in this module | Where it comes from |
| --- | --- | --- |
| Member | Views and edits own profile/password (Customer on the storefront, Dony employee on the staff portal) | MFG-02 resolved contract; UC-M05/UC-M07/UC-M08 |
| System | Asks Supabase Auth to send the email-change confirmation, applies the verified swap and revokes other sessions | MFG-02 function contract |

## 3. User scenarios and acceptance criteria (mandatory)

### US-1 (Should): View profile

1. **Given** an authenticated member, **when** S11 loads, **then** return only the session owner's full name, email, pending email (if a staff email change is still valid), role, roles and version.
2. **Given** no valid session, **when** requested, **then** return 401.

### US-2 (Should): Manage profile

1. **Given** the current version, **when** S11 loads, **then** the Full name field is prefilled from the own profile only and "Save name" stays disabled until the trimmed name differs.
2. **Given** a client submits any field outside the allowlist for the chosen action (for example role or company), **when** processed, **then** return 422 and make no change.

### US-3 (Should): Edit profile

1. **Given** a valid full-name update, **when** saved, **then** trim and persist it with an incremented version.
2. **Given** a Dony employee on the staff portal submits a new email and the correct current password, **when** saved, **then** return 202, keep the old email active, store the pending email for 24 hours and ask Supabase Auth to send the confirmation; an email already used or pending for another user returns 409 `EMAIL_IN_USE`. When the confirmation completes within 24 hours, the email is swapped and the employee's other sessions are revoked.
3. **Given** two edits with the same version, **when** they race, **then** one succeeds and the stale request returns 409.
4. **Given** a Customer on the storefront, **when** an email change is submitted, **then** return 422; the storefront shows the email read-only.

### US-4 (Should): Change password

1. **Given** the correct current password and matching compliant new password, **when** committed, **then** replace the hash and revoke other sessions while keeping the current session.
2. **Given** a weak password, a mismatch or a new password equal to the current one, **when** submitted, **then** return 422 and persist nothing; **given** a wrong current password, **then** return 403 `REAUTHENTICATION_FAILED` ("Check your current password.") and persist nothing. Secret fields are cleared after any failure.

### Edge cases

- Duplicate pending email returns 409; an expired, replaced or consumed confirmation is rejected and keeps the old email.
- Concurrent pending-email claims serialize at commit; global uniqueness is rechecked.
- Database outage returns 503 while retaining only nonsecret form values.

## 4. Flows (mandatory)

### 4.1 Usage flow

```mermaid
flowchart LR
  Login[Authenticated member] --> View[View S11]
  View --> Edit[Edit name or email]
  Edit --> Save{Email changed?}
  Save -->|No| Updated[Updated profile]
  Save -->|Yes| Verify[Verify pending email]
  Verify --> Updated
  View --> Password[Open S12]
  Password --> Changed[Verify current password and save]
```

### 4.2 Sequence for the main flow

```mermaid
sequenceDiagram
  actor Member
  participant UI as Profile UI
  participant Service as Profile Service
  participant DB as User Store
  participant Mail as Supabase Auth email
  Member->>UI: submit allowed fields + version
  UI->>Service: session-owned update
  Service->>DB: lock and validate
  alt email changes
    Service->>DB: save pending email/token
    Service->>Mail: request email-change confirmation (staff only)
  else name only
    Service->>DB: update name/version
  end
  Service-->>UI: refreshed profile
```


## 5. Functional requirements (mandatory)

| FR ID | DBIZ2 Subfunction ID | Requirement (system MUST ...) | Actor | Priority |
| --- | --- | --- | --- | --- |
| FR-001 | F-PROF-001 | Return only the session owner's profile. | Member | Should |
| FR-002 | F-PROF-002 | Render the own-profile edit model. | Member | Should |
| FR-003 | F-PROF-003 | Save allowlisted name changes (both portals) and staff email changes with version and verification controls. | Member | Should |
| FR-004 | F-PROF-004 | Render the secure password-change form. | Member | Should |
| FR-005 | F-PROF-005 | Verify the current password, replace the hash and revoke other sessions. | Member | Should |

### 5.1 Input / Output contract

| FR ID | Input field | Type | Required | Output field | Type | Notes / validation |
| --- | --- | --- | --- | --- | --- | --- |
| FR-001 | authenticated session | Session | Yes | full_name, email, pending_email, role, roles, version | Object | 401 unauthenticated; ignores client user_id |
| FR-002 | own profile read | Session/object | Yes | S11 edit model | View model | Full name editable; email read-only on the storefront |
| FR-003 | action (`name` or `email`), full_name, email, current_password for email, expected_version | Strings / integer | By action | message (200 name saved, 202 email pending) | Object | 422 invalid or extra field; 403 wrong current password; 409 `EMAIL_IN_USE` or `VERSION_CONFLICT`; `email` only on the staff portal |
| FR-004 | authenticated session | Session | Yes | S12 form model | View model | Current/new/confirmation; no secret returned |
| FR-005 | action `password`, current_password, password, confirmation, expected_version | Strings / integer | Yes | message | Object | Same-origin; 403 wrong current password; 422 weak/mismatch/same as current; replace password in Supabase Auth; revoke other sessions |

### 5.2 Business rules

| Rule ID | Rule | Why it exists |
| --- | --- | --- |
| BR-001 | Full name is trimmed and 1-100 characters. | Keep identity data bounded. |
| BR-002 | Email is normalized/globally unique; old email remains active until verified swap. | Avoid lockout and duplicates. |
| BR-003 | Email change requires reauthentication with the current password and a confirmation completed within 24 hours; it is available to active Dony employees only. | Prove control of both account and address. |
| BR-004 | Successful email change revokes the employee's other sessions; Supabase Auth sends the confirmation emails. | Surface sensitive change. |
| BR-005 | Password is 12-128 characters; changing it requires current password and revokes other sessions. | Protect credentials. |
| BR-006 | Mutations require optimistic version checks; optional text is null or trimmed text. | Prevent lost updates. |

## 6. Key entities (mandatory)

| Entity | Attributes (from Input/Output fields) | Relationships |
| --- | --- | --- |
| User | id, email, pending_email, pending_email_session, pending_email_version, pending_email_expires_at, full_name, auth_user_id, active, timestamps, version | Password held by Supabase Auth; role fields not editable here |
| OneTimeToken | user_id, purpose, token_hash, expires_at, consumed_at | The email-change confirmation token is issued and consumed by Supabase Auth |
| Session | id, user_id, revoked_at | Other sessions revoked after sensitive change |

## 7. Screens involved

| Screen ID | Screen name | Priority | Screen Spec file |
| --- | --- | --- | --- |
| S11 | Profile view/edit ("My info" on the storefront, "My Profile" on the staff portal) | Should | `screens/S11-profile.md` |
| S12 | Password change | Should | `screens/S12-change-password.md` |
| S13 | Notifications | Must | `screens/S13-notifications.md` |

## 8. Success criteria (mandatory)

| SC ID | Criterion | How it is measured |
| --- | --- | --- |
| SC-001 | Every profile read/update is restricted to the session owner. | Attempt cross-user IDs and signed-out requests. |
| SC-002 | Email changes only after valid token consumption and uniqueness recheck. | Token expiry/replay/concurrent-claim tests. |
| SC-003 | Stale concurrent edits cannot overwrite a winner; all five functions map to FRs. | Version-race and traceability checks. |
| SC-004 | After a password change, a second signed-in browser of the same member is signed out and the current one stays signed in. | Two browsers, one account; change password in one, reload the other. |

## 9. Assumptions

- This is a DBIZ 3 classroom demo by Group B approved by Group B, with no client approver.
- Demo identity/contact data are fictional labeled samples.
- Supabase Auth sends the email-change confirmation; customers cannot change the account email on the website; they contact Dony (C-09).

## 10. Open questions

| # | Question | Blocking? | Owner | Status |
| --- | --- | --- | --- | --- |
| 1 | Administrative project inputs | No | Group B | Group B; DBIZ 3; approved by Group B; no client approver; classroom demo with fictional labeled data. |
| 2 | Profile and settings behavior | No | Group B | Resolved — no remaining open questions; editable fields, verification, password and concurrency rules are specified in sections 3, 5 and 9. |
| 3 | Can a Customer change the account email on the website? Owner answers 2026-12-22 (C-09): no, by decision; they contact Dony. | No | Group B | Resolved |

## 11. Traceability to DBIZ2

The repository DBIZ2 baseline is [`docs/spec/docs/function-list.md`](../docs/function-list.md), section II MFG-02. Each historical function ID below identifies a concrete source-table row and its linked use case/screen reference.

| Spec section | DBIZ2 source | Location |
| --- | --- | --- |
| View profile | `UC-M05`; `F-PROF-001` | S11; Sections 3 and 5 |
| Edit profile | `UC-M07`; `F-PROF-002` .. `003` | S11; Sections 3 and 5 |
| Change password | `UC-M08`; `F-PROF-004` .. `005` | S12; Sections 3 and 5 |

## Completion checklist

- [x] Scope, actors, scenarios, flows and edge cases are defined.
- [x] Function, entity, screen and ID traceability is complete.
- [x] No unresolved placeholders remain.
