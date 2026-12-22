# Spec Document: System Operations

| Field | Value |
| --- | --- |
| Module ID | `MFG-12` |
| Module name | System Operations |
| Spec version | v1.5 (synced with website 2026-12-22; spec sync 2, 2026-12-22, Claude for Long: S49 fixed-policies section hidden, C-14) |
| Author (team member) | Group B |
| Date | 2026-09-26 |
| Status | Built on the website: S49 configuration and S50 logs; backup and restore not offered |
| Approved by (Client role) | Client approved, 2026-09-30 |
| DBIZ2 source | Function List MFG-12, `F-SYS-001`–`F-SYS-008`; UC-S09, UC-S10, UC-S11; screens S49, S50 |

---

## 1. Purpose and scope (mandatory)

System Admins inspect redacted audit events and change typed system configuration. System Admin access does not grant customer-design/order mutation or Dony financial export. Every configuration save requires the System Admin's current password.

MVP priority: **Won't**; the functions are built on the website but are not part of the required MVP path. S50 (`/system/logs`, "System logs") is the audit log viewer; S49 (`/system/configuration`, "System configuration") holds editable settings and a Backup and restore section (the read-only fixed-policies section is hidden since 2026-12-22, C-14).

**Backup and restore are not offered.** S49 states: "Backups and restore are not available: the current Supabase plan has no point-in-time recovery." FR-003–FR-005 and BR-002–BR-004 are retired (see section 5).

Audit events are append-only; S50 searches the last 365 days. The website writes audit events for staff account actions (MFG-03) and configuration saves; both are INFO with outcome Succeeded. Sign-in activity, denied actions and job failures are not written to the audit log yet.

Configuration stores secret references, never secret values. Editable settings are: public phone number and public address (S49 says they are shown on the Storefront contact page and footer; empty hides them; today the Storefront footer uses them while the contact page uses fixed content, see `docs/build/spec-sync.md` C-07), suggested Complex design fee `design_service_fee_vnd` (default 200000 VND, integer 1..9999999999; pre-fills the Sales Admin fee for new Complex assessments only), shipping per new quote `shipping_vnd` (integer 0..9999999999 VND) and the SMTP and VNPay environment references. The references are stored only: payments are simulated (MFG-06) and the order emails read the mailbox from server environment variables, so neither reference is used. Batch settings belong to Sales Admin in S46 (MFG-10), not to S49.

## 2. Actors (mandatory)

| Actor | Role in this module | Where it comes from |
| --- | --- | --- |
| System Admin | Searches redacted logs and edits allowlisted configuration | MFG-12 resolved permissions; UC-S09/UC-S11 |
| System | Maintains the audit journal and sends in-app configuration notices | MFG-12 function contract |

## 3. User scenarios and acceptance criteria (mandatory)

### US-1: Monitor system logs (Won't for MVP)

System Admin searches S50 by level (INFO, WARN, ERROR), action, outcome (Succeeded, Rejected, Failed), target (StaffAccount, SystemConfig) and target ID, buyer organization ID, free text ("Actor, action, target or request ID", at most 100 characters) and date range, with pagination (default 25 rows, at most 100). Results redact passwords, tokens and card details. Dates are sent in UTC and shown in Asia/Ho_Chi_Minh.

1. **Given** no events match valid filters, **when** searched, **then** "No audit events match these filters." is shown with pagination metadata.
2. **Given** an unknown filter, an invalid value, a start after the end, a range longer than 366 days or invalid paging, **when** submitted, **then** 422 `INVALID_FILTER` is returned.
3. **Given** a System Admin saves the configuration or changes a staff account, **when** the log is searched, **then** the event shows actor, action (for example `ConfigUpdate`), outcome, level, target and request ID, and contains no secret values.
4. **Given** a user without the System Admin role, **when** S50 or `/api/system/logs` is requested, **then** access is denied.

### US-2: Backup and restore data (Retired 2026-12-22)

Retired 2026-12-22 — not offered on the website: the current Supabase plan has no point-in-time recovery. S49 shows the Backup and restore section with the reason only.

1. **Given** a System Admin opens S49, **when** the page loads, **then** the Backup and restore section says backups and restore are not available and offers no controls.

### US-3: Configure system (Won't for MVP)

Admin edits only allowlisted typed settings. The whole proposed configuration is validated before atomic activation.

1. **Given** a save includes an unknown key, an invalid value (fee outside 1..9999999999, shipping outside 0..9999999999, phone not 8–15 digits with optional +, address over 250 characters) or an environment reference that does not exist, **when** submitted, **then** it returns 422 `INVALID_INPUT` with field errors and the prior version remains active.
2. **Given** the current password is missing or wrong, **when** Save settings is chosen, **then** 401 `AUTHENTICATION_FAILED` is returned ("Enter your current password to confirm.") and nothing changes.
3. **Given** two valid changes race at one expected version, **when** submitted, **then** one activates and the other returns 409 `VERSION_CONFLICT`.
4. **Given** a valid save, **when** it commits, **then** S49 shows "Saved as version {n}. Sales Admins and System Admins were notified." and every active Sales Admin and System Admin receives an in-app notice "System configuration updated" naming the version and the changed keys, without values.
5. **Given** no field changed, **when** Save settings is chosen, **then** "No changes to save." is shown.
6. **Given** unsaved edits, **when** the System Admin leaves S49, **then** the page offers Discard or Stay.

### Edge cases

- Failed validation never partially activates configuration.
- S49 shows no production policy (hidden 2026-12-22, owner answer to C-14); there is no field to edit it.

## 4. Flows (mandatory)

### 4.1 Usage flow

```mermaid
flowchart LR
  Admin[System Admin] --> Logs[Filter redacted audit logs on S50]
  Admin --> Config[Edit typed configuration on S49]
  Config --> Reauth[Enter current password]
  Reauth --> Validate[Validate complete version]
  Validate --> Activate[Activate atomically and audit]
  Activate --> Notice[In-app notice of changed keys to Sales Admins and System Admins]
```

### 4.2 Sequence for the main flow

```mermaid
sequenceDiagram
    actor SystemAdmin as System Admin
    participant OperationsUI as S49, S50
    participant OperationsModule as System operations module
    participant OperationalDB as Database
    SystemAdmin->>OperationsUI: Request audit search or configuration
    OperationsUI->>OperationsModule: Authorized request with filters
    OperationsModule->>OperationalDB: Derive admin privilege, read redacted logs/config
    OperationalDB-->>OperationsModule: Scoped operational data
    OperationsModule-->>OperationsUI: View model with secrets masked
    alt Configuration changed
        SystemAdmin->>OperationsModule: Allowlisted values, current password and expected version
        OperationsModule->>OperationalDB: Validate full patch and atomically activate version
        OperationsModule->>OperationalDB: Append audit event, outbox event and in-app notices
    end
```

## 5. Functional requirements (mandatory)

| FR ID | DBIZ2 Subfunction ID | Requirement (system MUST ...) | Actor | Priority |
| --- | --- | --- | --- | --- |
| FR-001 | F-SYS-001 | Display paginated redacted audit events with allowlisted filters and default last-30-day UTC range (range at most 366 days, events from the last 365 days); API timestamps use UTC ISO 8601 and the UI displays Asia/Ho_Chi_Minh. | System Admin | Won't (MVP) |
| FR-002 | F-SYS-002 | Search redacted audit events by text, allowlisted fields, severity, date and pagination. | System Admin | Won't (MVP) |
| FR-003 | F-SYS-003 | Retired 2026-12-22 — backup status is not offered; S49 only states that backups and restore are not available. | System Admin | Won't (MVP) |
| FR-004 | F-SYS-004 | Retired 2026-12-22 — backups are not offered (no point-in-time recovery on the current Supabase plan). | System Admin | Won't (MVP) |
| FR-005 | F-SYS-005 | Retired 2026-12-22 — restore is not offered (no point-in-time recovery on the current Supabase plan). | System Admin | Won't (MVP) |
| FR-006 | F-SYS-006 | Show typed allowlisted settings, masked environment references with their status, active version and validation guidance; production policies are not shown (C-14); design_service_fee_vnd is the suggested Complex assessment fee, not a submission charge. | System Admin | Won't (MVP) |
| FR-007 | F-SYS-007 | Check the current password, validate the entire typed config patch, atomically activate the new version and audit; reject unknown keys; design_service_fee_vnd changes affect future assessments only, never existing proposals or accepted fees; shipping_vnd affects new quotes only. | System Admin | Won't (MVP) |
| FR-008 | F-SYS-008 | Notify active Sales Admins and System Admins in-app of the committed configuration version and changed key names, excluding values. | System | Won't (MVP) |

### 5.1 Input / Output contract

| FR ID | Input field | Type | Required | Output field | Type | Notes / validation |
| --- | --- | --- | --- | --- | --- | --- |
| FR-001 | severity, action, outcome, target_type, target_id, buyer_organization_id, from/to (UTC), page/page_size | Enums/IDs/dates/integers | Optional | redacted audit rows, action list and pagination | Paginated object | page 1–1000; page_size 1–100 (default 25); range ≤366 days; otherwise 422 `INVALID_FILTER` |
| FR-002 | `q` search text ≤100 chars (actor, action, target or request ID) with the FR-001 filters | Text/enums/filters | Optional | filtered redacted results | Paginated object | System Admin only |
| FR-003 | Retired | — | — | `backup.available=false` with reason | Object | Shown in the S49 configuration response |
| FR-006 | session-derived Admin privilege | Session | Yes | typed values, reference status ("Reference configured" / "Not configured"), active version, backup availability | View model | The response still carries the fixed `policies` object, which S49 no longer displays |
| FR-007 | `values` (company_phone, company_address, design_service_fee_vnd, shipping_vnd, smtp_secret_reference, vnpay_secret_reference), `expected_version`, `current_password` | Object/integer/text | Yes | activated version | Object | Invalid 422 `INVALID_INPUT`; wrong password 401 `AUTHENTICATION_FAILED`; stale 409 `VERSION_CONFLICT`; prior config preserved |
| FR-008 | server-generated committed change log | Internal event | Yes | outbox event and in-app notifications | UUIDs | Active Sales Admin and System Admin recipients; no values; no email |

### 5.2 Business rules

| Rule ID | Rule | Why it exists |
| --- | --- | --- |
| BR-001 | Audit events are append-only, searchable for 365 days and exclude passwords, tokens and full card data. Severity derives from outcome; DEBUG is not persisted. Today only staff account actions and configuration saves are written. | Protect sensitive data and retain operations evidence. |
| BR-002 | Retired 2026-12-22 — no backups are run by the website (no point-in-time recovery on the current Supabase plan). | — |
| BR-003 | Retired 2026-12-22 — restore is not offered. | — |
| BR-004 | Retired 2026-12-22 — restore is not offered and payments are simulated (MFG-06); there are no provider events to reconcile. | — |
| BR-005 | Config patch is allowlisted, fully validated, confirmed with the current password and atomically activated; secrets are references only and a reference must name an existing environment variable `WEAVELINK_SMTP_REF_*` or `WEAVELINK_VNPAY_REF_*`. | Prevent partial, unsafe configuration changes. |
| BR-006 | S49 does not show or edit production policy; the section that described the retired v4.2 flexible-order policy was hidden on 2026-12-22 (owner answer to C-14). Batch settings, product batch enablement and capacity belong to Sales Admin (MFG-04 S19, MFG-10 S46). | Preserve commercial commitments and authority boundaries. |

Configuration notices list the version and changed key names only; values are excluded. Notices are in-app only; no email is sent.

### Analytics evidence integration (MFG-11)

MFG-11 analytics events/results are not the general audit log. Its confirmed rolling 12-month reporting window and 366-day maximum span use MFG-11 5.7: raw analytics events live 13 calendar months, needed normalized facts survive while supporting reportable cohorts/open work, results expire after seven days and successful export files after seven days (each download URL remains valid for at most 10 minutes, capped by file expiry). This module's 365-day audit retention is unchanged. Analytics AI chats are saved per Sales Admin account in the application database (MFG-11 D-04, revised 2026-12-22); their content is never part of logs or exports, and System Admin has no access to it. Cleanup must preserve source commercial records and needed cohort evidence. Do not activate MFG-12 management screens merely to collect standard-order evidence. System Admin diagnostics for analytics/AI contain only safe request IDs, status/error codes and timing; omit prompt bodies, commercial answers, customer text and secrets. System Admin has no implicit permission to commercial result/cache/export records. Backup and restore are not offered, so no analytics rebuild after restore applies. The analytics AI provider is configured in the Staff environment (MFG-11), not on S49.

## 6. Key entities (mandatory)

| Entity | Attributes (from Input/Output fields) | Relationships |
| --- | --- | --- |
| AuditEvent | id, actor_id, buyer_organization_id?, target_type/id?, action, outcome, severity, request_id, timestamp, redacted_details | Append-only event; searchable for 365 days. Optional buyer organization is context only, not a tenant scope. |
| Backup | Retired 2026-12-22 — not built | — |
| SystemConfig | version, typed_values (company_phone, company_address, design_service_fee_vnd, shipping_vnd, smtp/vnpay secret references), activated_at, actor_id | New version atomically replaces active version; prior remains auditable. |
| Notification | recipient, type `SystemConfigActivated`, title, body | One per active Sales Admin and System Admin for each saved version. |
| Restore journal | Retired 2026-12-22 — not built | — |

## 7. Screens involved

| Screen ID | Screen name | Priority | Screen Spec file |
| --- | --- | --- | --- |
| S49 | System configuration (`/system/configuration`): editable settings, Backup and restore (not available) | Won't (MVP) | Module screen |
| S50 | System logs (`/system/logs`) | Won't (MVP) | Module screen |

## 8. Success criteria (mandatory)

| SC ID | Criterion | How it is measured |
| --- | --- | --- |
| SC-001 | Audit results remain useful while secrets and sensitive payment data are redacted. | Save the configuration and change a staff account, then search S50 by action, target, request ID and date; confirm actor, outcome, level and no secret values; confirm invalid filters return 422 `INVALID_FILTER`. |
| SC-002 | Retired 2026-12-22 — backup and restore are not offered. | S49 shows the not-available message and no controls. |
| SC-003 | Invalid/stale config never activates; valid config activates atomically and notification excludes values. | Submit invalid values (422), a wrong password (401), a stale version (409) and a valid change; confirm the version number, the `ConfigUpdate` audit event and one in-app notice per active Sales Admin and System Admin. |

## 9. Assumptions

- System Admin identity and recent reauthentication are available from the shared identity service.
- Backup and restore stay unavailable until the hosting plan offers point-in-time recovery.
- Health endpoints (`/api/health/live`, `/api/health/ready`) and request IDs in API errors support operations monitoring; they are not System Admin screens.
- MVP priority is Won't; role-specific Sales Admin, Sales, System Admin and verified Customer identities are pre-provisioned as listed in the [MVP scope](../../prd.md). The System Admin identity is bootstrap/recovery-only; Sales Admin operates the MVP order path.

## 10. Open questions

| # | Question | Blocking? | Owner | Status |
| --- | --- | --- | --- | --- |
| 1 | Resolved decisions: Group B; course DBIZ 3; approved by Group B; no client approver; course/demo use only; MVP priority Won't. | No | Group B | Resolved |
| 2 | No remaining open questions. | No | Group B | Resolved |
| 3 | The read-only fixed policy text on S49 still shows the retired v4.2 flexible-order policy (`docs/build/spec-sync.md` C-14). | No | Group B | Resolved 2026-12-22: the section is hidden (C-14). |
| 4 | The SMTP and VNPay references are still editable but unused (the order emails read the mailbox from server environment variables; payments are simulated). Keep or remove them? | No | Group B | Open |

## 11. Traceability to DBIZ2

The repository DBIZ2 baseline is [`docs/spec/docs/function-list.md`](../docs/function-list.md), section XII MFG-12. Each historical function ID below identifies a concrete source-table row and its linked use case/screen reference.

| Spec section | DBIZ2 source | Location |
| --- | --- | --- |
| 1–2 Scope and actors | MFG-12 Function List MFG-12 | `F-SYS-001`–`F-SYS-008` |
| 3 Scenarios | UC-S09, UC-S10 (retired), UC-S11 | Use-case labels and resolved operations |
| 4 Flows | Logs, configuration | Current MFG-12 contract |
| 5–6 FRs and entities | `F-SYS-001`–`F-SYS-008` | Function List MFG-12 |
| 7 Screens | S49, S50 | Screen List and module contract |

## Completion checklist

- [x] All eight MFG-12 functions have FR rows and typed contracts.
- [x] Audit and config security rules are recorded; backup, restore and payment reconciliation are retired.
- [x] MVP exclusion is reflected without removing complete-system requirements.
- [x] Resolved inputs are recorded and no unresolved placeholders remain.
- [x] Traceability identifies use cases, functions and screens.

Template source: DBIZ3 Product Design Package specification template.

DBIZ3, FTU.
