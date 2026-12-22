# Screen Spec: S48 Dony Staff Accounts

| Field | Value |
|---|---|
| Screen ID | `S48` |
| Screen name | Dony Staff Accounts |
| Actor | System Admin |
| Priority | Could |
| Belongs to module | [MFG-03](../specs/spec-MFG-03.md) |
| Route | List `/system/staff` (menu "Staff accounts"; also the staff home for this role); Add employee `/system/staff/new` |
| Mockup image | img/S48-01-staff-accounts.png |
| Status | Synced with the website 2026-12-22 (spec-sync step 2). |


## 1. Purpose

**Shown when:** The System Admin opens Staff accounts to see, invite, edit, suspend, reactivate or remove Dony employees. "Add employee" opens a separate page.

**The user leaves this screen when:** They open Add employee, follow a staff-menu link, or sign out.

## 2. Mockup

![S48 screen mockup](img/S48-01-staff-accounts.png)

Screenshot of the live website at 1440 × 900 with synthetic demo data, captured 2026-12-22 (spec-sync step 3). Written requirements take precedence.

## 3. Element inventory

### 3.1 Staff list (`/system/staff`)

| # | Element | Type | Content / data source | Required | Validation |
|---|---|---|---|---|---|
| 1 | Heading | Heading | "System / Staff accounts"; "Dony Staff Accounts"; "Add employee" | Yes | — |
| 2 | Filters | Toolbar | Search "Name or email"; Role ("All roles", Sales, Sales Admin, System Admin); Status ("Current accounts", Active, Invited, Invitation expired, Suspended, Deleted); "Clear filters" | No | — |
| 3 | Staff table | Table | Employee (name, work email), Role(s), Status, Open work, Actions | Yes | — |
| 4 | Edit | Dialog | Full name, Work email, Roles (checkboxes Sales, Sales Admin, System Admin); "Save changes" | — | "The last active System Admin keeps this role."; "For an invited employee, a role or email change cancels the pending link; resend the invitation afterwards." Success: "Saved {name}. Their open Staff sessions were signed out if their role or email changed." |
| 5 | Resend invitation | Action | For Invited / Invitation expired: "New invitation for {email}; the previous link no longer works." plus delivery status | — | Delivery: sent / queued / "The invitation was created but the email could not be sent. Use Resend invitation to retry." |
| 6 | Suspend / Reactivate | Action | Confirm "Suspend {name}? They are signed out and cannot use the Staff Portal until reactivated." | — | "The last active System Admin cannot be suspended." |
| 7 | Remove | Dialog | Soft delete explanation; "Type the work email to confirm"; "Remove employee" | — | Blocked with open work: "This employee still has open work. Reassign or resolve it first:" ("Reassign open work first."); "This is the last active System Admin and cannot be removed." |

### 3.2 Add employee (`/system/staff/new`)

| # | Element | Type | Content / data source | Required | Validation |
|---|---|---|---|---|---|
| 1 | Heading | Heading | "System / Staff accounts / Add employee"; "Employee details"; "Back to staff accounts" | Yes | — |
| 2 | Full name, Work email | Inputs | — | Yes | Duplicate email: "Open existing staff account". |
| 3 | Roles | Checkboxes | Sales, Sales Admin, System Admin | At least one | — |
| 4 | Send invitation | Submit | "Sending…"; "Invitation links expire after 24 hours." | — | The invitee accepts on S08 `/staff/invitation` with the emailed link or 6-digit code (Supabase Auth email). |

## 4. States

| State | What the user sees | Trigger |
|---|---|---|
| Loading | "Loading staff accounts…" | Read pending |
| Empty | "No staff accounts match these filters." | Filters |
| Unavailable | "Staff accounts are unavailable." with "Retry" | Read error |
| Conflict | Reload message | `VERSION_CONFLICT` |
| Request failed | "Request failed. Try again." | Server error |

## 5. Interactions and navigation

| # | Element | User action | System response | Goes to screen |
|---|---|---|---|---|
| 1 | Add employee | Activate | Navigate | S48 (`/new`) |
| 2 | Send invitation | Submit | Invited account; invitation email by Supabase Auth | S48 |
| 3 | Remove | Confirm | Soft delete; sessions signed out; history kept | S48 |

## 6. Screen-level rules

| Rule ID | Rule | Source |
|---|---|---|
| SR-001 | Check access and ownership on the server; never trust submitted customer, role, price, stage or status values. Apply the documented 401/403/404 behavior and field rules. | Project baseline |
| SR-002 | IDs are UUIDs; timestamps are UTC and displayed in Asia/Ho_Chi_Minh; money and quantities are integers. Mutations use expected versions and idempotency keys where specified. | Project baseline |
| SR-003 | System Admin only. | MFG-03 |
| SR-004 | There is always at least one active System Admin. | MFG-03 |
| SR-005 | Removal is a soft delete and cannot be undone; a removed email cannot be invited again. | MFG-03 |

### Acceptance scenarios

1. Removing a Sales with open leads is refused and lists the open work.
2. Changing a staff member's role signs out their open sessions.

## 7. Linked requirements

| FR ID (from the module spec) | What this screen does for it |
|---|---|
| MFG-03 | Staff list, invite, edit, suspend, reactivate, remove. |

## 8. Responsive and accessibility notes

Support 360px through desktop; stack columns and use labelled horizontal-scroll tables on narrow screens. Controls are keyboard-operable with visible focus, logical headings, associated form labels, and aria-live status/error announcements. Text contrast is at least 4.5:1 (large text 3:1); pointer targets are at least 24px. Preserve user-entered data after recoverable failures. Confirm destructive actions, disable duplicate submit while pending, and enforce idempotency on the server.

## 9. Open questions

| # | Question | Blocking? | Status |
|---|---|---|---|
| 1 | None. | No | Resolved |

## Completion checklist

- [x] Route, actor, module, priority, and mockup status are identified.
- [x] Element fields, actions, validation, and data ownership are documented.
- [x] Loading, empty, error, success and conflict states are documented.
- [x] Navigation and acceptance scenarios are explicit.
- [x] Responsive and accessibility requirements are documented in this screen.
