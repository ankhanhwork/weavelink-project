# Spec Document: Dony Staff Accounts

| Field | Value |
| --- | --- |
| Module ID | `MFG-03` |
| Module name | Dony Staff Accounts |
| Spec version | v1.3 (synced with website 2026-12-22) |
| Author (team member) | Group B |
| Date | 2026-09-23 |
| Status | Final Group B demo specification; client operating approval not claimed |
| Approved by (Client role) | Client approved, 2026-09-30 |
| DBIZ2 source | Historical IDs retained: Function List MFG-03; `F-ACC-001` .. `F-ACC-008`; `UC-S06` .. `UC-S08`; current staff sign-in is S08 and staff administration is S48. DBIZ3 extension: FR-009 / `F-ACC-009` read-only Customer accounts list (`/system/customers`). |

---

## 1. Purpose and scope (mandatory)

MFG-03 allows a Dony System Admin to create, view, update, deactivate and soft-delete accounts for Dony employees. Typical staff roles are `Sales`, `Sales Admin` and `System Admin`.

Dony is one made-to-order garment factory. A company buying uniforms (Business Buyer) and an individual ordering for personal use (Individual buyer) are customers of Dony; neither is provisioned as a tenant or given authority to create Dony staff accounts. Buyer information belongs to the customer/order domain, not this module. The System Admin can see a read-only list of Customer accounts but cannot change them here.

**In scope:** list and inspect Dony staff on S48 (`/system/staff`); invite a new employee on the separate "Add employee" page (`/system/staff/new`); resend an invitation; assign one or more allowed internal roles; suspend or reactivate an employee; update allowlisted profile fields and assigned roles; require work reassignment before suspension or deletion; soft-delete an eligible staff account; revoke affected sessions and retain audit history; view Customer accounts read-only (`/system/customers`).

**Out of scope:** customer self-registration (MFG-01), editing, suspending or closing Customer accounts, customer organization and billing information (MFG-06), product/order mutations, creation of external companies, company provisioning, tenant memberships and customer-managed employee accounts. MVP priority: **Could** (see [MVP scope](../../prd.md)); the staff-account administration UI, invitation sending and acceptance are released in the current website. Demo identities may still be seeded (one Sales Admin, one Sales, one System Admin and one verified Customer).

## 2. Actors (mandatory)

| Actor | Role in this module | Where it comes from |
| --- | --- | --- |
| System Admin | Manages Dony employee accounts and roles | MFG-03; UC-S06/UC-S07/UC-S08 |
| Invited employee | Accepts an invitation and establishes credentials for the assigned Dony roles | MFG-03 invitation contract |
| System | Asks Supabase Auth to send the invitation email, records its delivery status, revokes sessions and writes audit events | MFG-03 function contract |

## 3. User scenarios and acceptance criteria (mandatory)

### US-1 (Could): Add a Dony staff account

1. Given a unique employee email, a full name of 1–100 characters and one to three distinct allowed roles, when a System Admin submits "Add employee" on `/system/staff/new`, then the system atomically creates one staff account in status Invited and one hashed 24-hour invitation covering that role set, makes one delivery attempt through Supabase Auth and returns 201 with the delivery status (Delivered, Failed or Pending).
2. The employee becomes Active only after establishing or authenticating the matching identity and consuming the invitation once.
3. A Customer account cannot acquire an internal role through public registration; internal access requires a System Admin-issued invitation.
4. The same idempotency key and payload return the original result; a changed payload with that key returns 409.
5. Given an Invited employee, when the System Admin uses "Resend invitation", then a new invitation replaces the previous one (the old link and code stop working) and the result shows the new delivery status.

### US-2 (Could): Update staff information, role or status

1. A System Admin may update only allowlisted employee name, work email, role and employment status fields using the current expected version.
2. A change to the assigned roles takes effect only after commit, revokes obsolete sessions and is recorded in the audit log. An active employee uses the union of their granted roles in one Staff session. A permission still requires a matching role and its operation-specific record scope.
3. The last active employee with the System Admin role must retain that grant and cannot be suspended or deleted; the Suspend button is disabled with the hint "The last active System Admin cannot be suspended."
4. Status changes are only Active → Suspended and Suspended → Active. Suspending asks for confirmation, signs the employee out and blocks new authenticated actions while preserving historical ownership and audit records.
5. An employee with open work (assigned customers, design requests, open orders, refund exceptions, open production runs) cannot be suspended; the server rejects the change and the button shows "Reassign open work first."

### US-3 (Could): Deactivate or delete a staff account

1. The confirmation view identifies the employee by work email, roles and status, lists open-work counts and requires the System Admin to type the employee's work email; a mismatch returns 422 `CONFIRMATION_MISMATCH`.
2. An employee with active customer assignments, design requests, orders, payment reconciliation or production exceptions must have that work reassigned or resolved first.
3. Successful removal is a soft delete, revokes sessions and preserves historical records.
4. Deleting a Dony employee never deletes a Customer, Business Buyer, Individual buyer, legacy Reseller Shop record, design, contract or order.

### US-4 (Could): Manage Dony staff accounts

1. S48 returns a staff list of 20 rows per page with Search (name or email), Role (any granted role) and Status filters and open-work counts. Without a status filter it shows current accounts (not Deleted); choosing Deleted shows deleted accounts.
2. Only an authenticated employee holding the System Admin role can use staff-management actions; others receive 403.
3. Supplying another user's identifier never bypasses server-derived authorization; inaccessible records return 404.

### US-5 (Could): View Customer accounts (DBIZ3 extension)

1. Given a System Admin, when `/system/customers` opens, then list Customer accounts newest first, 20 per page, with name, email, status (Verified, Pending verification, Inactive, Closed), created time and verified time.
2. The list can be searched by name or email and filtered by status; there are no edit, suspend or delete actions.
3. A closed account shows no name or email.
4. A user without the System Admin role sees no data.

### Edge cases

- Expired, superseded or replayed invitations cannot activate an account.
- A Customer identity matching the invited email must authenticate before accepting the internal role.
- Duplicate active staff account or pending invitation returns 409.
- Concurrent updates use expected versions; one succeeds and stale writes return 409.
- Resending an invitation invalidates the earlier token.
- Failed email delivery leaves a visible retryable delivery state without creating another employee.

## 4. Flows (mandatory)

### 4.1 Usage flow

```mermaid
flowchart LR
  Admin[System Admin] --> List[S48 Dony staff list]
  List --> Create[Enter employee and allowed role]
  Create --> Invite[Create inactive staff and send invitation]
  Invite --> Accept[Employee authenticates and accepts]
  Accept --> Active[Staff account Active]
  Active --> Update[Update role or staff details]
  Active --> Check{Open work reassigned?}
  Check -->|No| Active
  Check -->|Yes| Suspend[Suspend or soft-delete]
```

### 4.2 Sequence for the main flow

```mermaid
sequenceDiagram
  actor Admin as System Admin
  actor Employee as Invited Dony employee
  participant Service as Staff Account Service
  participant DB as Identity Store
  participant Mail as Supabase Auth email
  Admin->>Service: employee details, internal role, idempotency key
  Service->>DB: validate unique email and allowed role
  Service->>DB: create inactive staff account and hashed invitation
  Service->>Mail: one delivery attempt, store delivery status
  Employee->>Service: authenticate or establish credentials and consume token
  Service->>DB: activate staff account atomically
  Service-->>Employee: role-based Dony access
```

## 5. Functional requirements (mandatory)

| FR ID | DBIZ2 Subfunction ID | Requirement (system MUST ...) | Actor | Priority |
| --- | --- | --- | --- | --- |
| FR-001 | F-ACC-001 | List Dony staff accounts with pagination and allowlisted role, status and text filters. | System Admin | Could |
| FR-002 | F-ACC-002 | Render the Dony employee creation form with identity and allowed internal-role fields. | System Admin | Could |
| FR-003 | F-ACC-003 | Generate and deliver a hashed, single-use 24-hour employee invitation (link and 6-digit code) without exposing its raw token. | System | Could |
| FR-004 | F-ACC-004 | Atomically create one Invited Dony staff account with its role grants and invitation, with idempotency; Supabase Auth sends the invitation email (FR-003). | System Admin / System | Could |
| FR-005 | F-ACC-005 | Return authorized staff detail with role, status and open-work counts. | System Admin | Could |
| FR-006 | F-ACC-006 | Update allowlisted staff fields, role or status with expected-version checks, last-admin protection and audit. | System Admin | Could |
| FR-007 | F-ACC-007 | Show identity, role and operational consequences before staff deactivation or deletion. | System Admin | Could |
| FR-008 | F-ACC-008 | Soft-delete or deactivate an eligible employee, revoke sessions and retain historical references. | System Admin | Could |
| FR-009 | F-ACC-009 (DBIZ3 extension) | List Customer accounts read-only with search, status filter and pagination. | System Admin | Could |

### 5.1 Input / Output contract

| FR ID | Input field | Type | Required | Output field | Type | Notes / validation |
| --- | --- | --- | --- | --- | --- | --- |
| FR-001 | `page`, `page_size`, `role`, `status`, `q` | Integer / Integer / Enum / Enum / String | No | `staff_accounts`, `total`, `page`, `page_size` | Array<StaffSummary> / Integer | System Admin only; page 1–1000; page_size 10, 20 or 50 (S48 uses 20); role is Sales, Sales Admin or System Admin; status Invited, Active, Suspended or Deleted; q ≤100 characters; other keys 422 `INVALID_FILTER`. |
| FR-002 | authenticated System Admin session | Session | Yes | `staff_creation_form` | ViewModel | Full name, work email and at least one allowed role; no company/tax/address fields. |
| FR-003 | `staff_account_id`, `email`, `roles` | UUID / Email / Nonempty set of enums | Yes | `invitation_id`, `expires_at`, `delivery_status` | UUID / DateTime / Enum | Token hashed, single-use and valid for 24 hours; Supabase Auth emails a link to `/staff/invitation` and an equivalent 6-digit code (a sign-in code if the email already has an identity). delivery_status is Delivered, Failed or Pending. The invitation records the complete assigned role set. |
| FR-004 | `full_name`, `work_email`, `roles`, `Idempotency-Key` header | String / Email / Set of 1–3 enums / UUID | Yes | `staff_account_id`, `invitation_id`, `status`, `delivery_status` | UUID / UUID / Enum | Creates one Invited employee with distinct role grants; missing key 400 `IDEMPOTENCY_KEY_REQUIRED`; field errors 422. |
| FR-005 | `staff_account_id` | UUID | Yes | `staff_account`, `open_work_counts` | StaffAccount / Object | Omit secrets and raw tokens; inaccessible record returns 404. |
| FR-006 | `staff_account_id`, `expected_version`, allowlisted changes | UUID / Integer / Object | Yes | `updated_staff_account`, `version` | Object / Integer | Stale version 409; protect last active System Admin; revoke obsolete sessions after role/status change. |
| FR-007 | `staff_account_id`, `expected_version`, `confirmation` | UUID / Integer / String | Yes | `eligibility`, `blocking_work`, `consequences` | Boolean / Object / Object | Confirmation is the typed work email; unresolved work or last active System Admin blocks removal. |
| FR-008 | `staff_account_id`, `expected_version`, `idempotency_key` | UUID / Integer / UUID | Yes | `status`, `revoked_session_count`, `audit_event_id` | Enum / Integer / UUID | Soft-delete only; retain history; repeated execution is idempotent. |
| FR-009 | `search`, `status`, `page` | String / Enum / Integer | No | accounts (full_name, email, status, created_at, verified_at), has_more | Array / Boolean | System Admin only; 20 per page; status Verified, Pending verification, Inactive or Closed; read-only. |

### 5.2 Business rules

| Rule ID | Rule | Why it exists |
| --- | --- | --- |
| BR-001 | Staff roles are `Sales`, `Sales Admin` and `System Admin`; all are internal Dony roles. Each employee has one or more distinct roles, all effective concurrently when Active. Role filters match any granted role. | Prevent customer organizations from being treated as system tenants. |
| BR-002 | Staff lifecycle is Invited → Active ↔ Suspended → Deleted; Deleted is terminal. Invited becomes Active only by accepting the invitation. | Make employee access transitions deterministic. |
| BR-003 | An invitation is hashed, single-use and valid for 24 hours, delivered as a link and an equivalent 6-digit code; resend invalidates the earlier token. | Prevent invitation replay. |
| BR-004 | Public registration creates only a Customer identity; an internal role requires a System Admin invitation. | Prevent privilege self-enrolment. |
| BR-005 | The last active System Admin is protected and operational work must be reassigned before staff suspension or removal. | Preserve continuity and accountability. |
| BR-006 | Deletion is soft; sessions are revoked and historical assignments, actions and business records remain. | Preserve audit and transaction history. |
| BR-007 | A Customer account (Business Buyer, Individual buyer or legacy Reseller Shop) is customer data and cannot be created, activated, suspended or deleted through MFG-03; the System Admin sees it read-only. | Keep account administration aligned with Dony's business model. |

## 6. Key entities (mandatory)

| Entity | Attributes (from Input/Output fields) | Relationships |
| --- | --- | --- |
| StaffAccount | id, user_id, full_name, work_email, roles, status, invited_at, activated_at, deleted_at, version | One internal Dony employee identity with a nonempty role set; may own historical assignments and audit events. |
| StaffInvitation | id, staff_account_id, email, roles_snapshot, token_hash, expires_at, accepted_at, delivery_status, version | Single-use activation invitation for one employee. Changing the assigned role set invalidates an outstanding invitation. |
| StaffWorkSummary | staff_account_id, active_customer_assignments, active_design_requests, active_orders, payment_exceptions, production_exceptions | Used to determine safe reassignment and removal. |

`BuyerOrganization` is deliberately not an MFG-03 entity. It is customer/order information. The read-only Customer accounts list (FR-009) reads the MFG-01 `User` entity.

## 7. Screens involved

| Screen ID | Screen name | Priority | Screen Spec file |
| --- | --- | --- | --- |
| S08 | Dony employee CRM login and invitation acceptance | Must | `screens/S08-staff-login.md` |
| S48 | Dony Staff Accounts (`/system/staff`) and Add employee (`/system/staff/new`) | Could | `screens/S48-staff-accounts.md` |
| S51 | Customer accounts (`/system/customers`), read-only | Could | `screens/S51-customer-accounts.md` |

## 8. Success criteria (mandatory)

| SC ID | Criterion | How it is measured |
| --- | --- | --- |
| SC-001 | No Customer (Business Buyer or Individual buyer) can self-assign an internal Dony role. | Exercise public registration and invitation authorization tests. |
| SC-002 | Every active internal role was assigned through an auditable System Admin action. | Compare active staff accounts with invitation and audit records. |
| SC-003 | Last-admin and open-work guards prevent unsafe suspension or removal while eligible removals revoke access and preserve history. | Test removal guards, session revocation and retained references. |
| SC-004 | Resending an invitation makes the earlier link and code fail with 409 `INVALID_TOKEN` / `INVALID_CODE`. | Invite, resend, then try the first email's code. |
| SC-005 | `/system/customers` lists Customer accounts with the four statuses and offers no mutating action. | Open as System Admin and as Sales Admin; compare. |

## 9. Assumptions

- Dony is the only manufacturer and system operator represented by WeaveLink.
- A Business Buyer orders made-to-order uniforms or garments for internal use.
- An Individual buyer orders garments for personal use. Reseller Shop is no longer offered for new records since 2026-12-17; older records keep the label.
- Legal, organization and contact values used in the classroom demo are fictional samples.
- Sales Admin owns the operational order path; System Admin manages staff accounts and system operations. Full MFG-03 is released in the current website.

## 10. Open questions

| # | Question | Blocking? | Owner | Status |
| --- | --- | --- | --- | --- |
| 1 | Are staff roles, customer boundaries or account lifecycle decisions still unresolved? | No | Group B | Resolved in sections 1–6. |

## 11. Traceability to DBIZ2

The repository DBIZ2 baseline is [`docs/spec/docs/function-list.md`](../docs/function-list.md), section III MFG-03. Each historical function ID below identifies a concrete source-table row and its linked use case/screen reference.

| Spec section | DBIZ2 source | Location |
| --- | --- | --- |
| Scope and actors | Function List MFG-03 | Function entries; reinterpreted as Dony employee accounts using the confirmed business model. |
| Scenarios | UC-S06, UC-S07, UC-S08 | Add, update and delete Dony staff accounts. |
| Requirements and entities | F-ACC-001..008; F-ACC-009 (DBIZ3 extension, use case UC-S12 View customer accounts) | Sections 5–6 preserve the eight historical function IDs; F-ACC-009 is FR-009. |
| Screens | S08, S48, S51 | Invitation acceptance, Dony staff administration and the read-only Customer account list. |

## Completion checklist

- [x] MFG-03 manages Dony employees only.
- [x] Business Buyers and Individual buyers are customers, not tenants.
- [x] Sales, Sales Admin and System Admin roles are explicit.
- [x] Lifecycle, invitation, concurrency, deletion and traceability rules are complete.
- [x] No company-provisioning behavior remains.
