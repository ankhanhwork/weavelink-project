# Screen Spec: S49 System Configuration and Backup/Restore

| Field | Value |
|---|---|
| Screen ID | `S49` |
| Screen name | System Configuration and Backup/Restore |
| Actor | System Admin |
| Priority | Won't (MVP); released on the website |
| Belongs to module | [MFG-12](../specs/spec-MFG-12.md) |
| Route | `/system/configuration` (menu "Configuration") |
| Mockup image | img/S49-01-system-configuration.png |
| Status | Synced with the website 2026-12-22 (spec-sync step 2); spec sync 2 (2026-12-22, Claude for Long): fixed policies section hidden (C-14); owner answers 2026-12-22 (C-07, C-14) |


## 1. Purpose

**Shown when:** The System Admin opens Configuration to change settings that affect how Dony works. "Each save creates a new version; earlier versions stay in the log." Batch settings are not here; they are on [S46](S46-production-planning.md) Settings.

**The user leaves this screen when:** They choose "View logs" ([S50](S50-system-logs.md)) or a staff-menu link.

## 2. Mockup

![S49 screen mockup](img/S49-01-system-configuration.png)

Screenshot of the live website at 1440 × 900 with synthetic demo data, captured 2026-12-22 (spec-sync step 3). Written requirements take precedence.

## 3. Element inventory

| # | Element | Type | Content / data source | Required | Validation |
|---|---|---|---|---|---|
| 1 | Heading | Heading | "System / Configuration"; "System Configuration"; "Active version {n}"; "View logs" | Yes | — |
| 2 | Editable settings | Form | Suggested Complex design fee (VND) (pre-fills the Sales Admin fee prompt for new Complex assessments; Simple stays 0 VND); Public phone number, Public address and Public email (optional) (shown on the Storefront Home, Contact page and footer; empty hides it); Shipping per new quote (VND) | Yes | Integers ≥ 0; text limits per MFG-12; public email a valid address of at most 254 characters. |
| 3 | Your current password | Input | Required to save | Yes | 401 `AUTHENTICATION_FAILED` when wrong. |
| 4 | Save settings | Submit | "Saved as version {n}. Sales Admins and System Admins were notified." | — | "No changes to save."; 409 `VERSION_CONFLICT`. |
| 5 | Fixed policies | — | Not shown since 2026-12-22 (owner answer to C-14): the section described the retired v4.2 flexible policy. Production policy lives with Sales Admin (MFG-10, S46). | — | — |
| 6 | Backup and restore | Text | "Backups and restore are not available: the current Supabase plan has no point-in-time recovery (MFG-12 FR-003–005)." | Yes | — |

## 4. States

| State | What the user sees | Trigger |
|---|---|---|
| Loading | "Loading configuration…" | Read pending |
| Unavailable | "Configuration is unavailable." with "Retry" | Read error |
| Save failed | "Saving failed. Try again." | Server error |

## 5. Interactions and navigation

| # | Element | User action | System response | Goes to screen |
|---|---|---|---|---|
| 1 | Save settings | Submit with password | New active version; in-app notice to Sales Admins and System Admins; audit event | S49 |
| 2 | View logs | Activate | Navigate | S50 |

## 6. Screen-level rules

| Rule ID | Rule | Source |
|---|---|---|
| SR-001 | Check access and ownership on the server; never trust submitted customer, role, price, stage or status values. Apply the documented 401/403/404 behavior and field rules. | Project baseline |
| SR-002 | IDs are UUIDs; timestamps are UTC and displayed in Asia/Ho_Chi_Minh; money and quantities are integers. Mutations use expected versions and idempotency keys where specified. | Project baseline |
| SR-003 | System Admin only; saving needs the current password. | MFG-12 FR-007 |
| SR-004 | New values apply to new quotes and assessments only; existing ones never change. | MFG-12 |

### Acceptance scenarios

1. Saving with a wrong password is refused and nothing changes.
2. Clearing the public phone hides it on the Storefront Home, Contact page and footer.
3. When the configuration cannot be read, the Storefront shows the built-in fallback contacts.

## 7. Linked requirements

| FR ID (from the module spec) | What this screen does for it |
|---|---|
| MFG-12 | Versioned configuration and backup status. SMTP and VNPay references are not shown or accepted; order emails use server environment variables and old stored values are ignored (C-14). |

## 8. Responsive and accessibility notes

Support 360px through desktop; stack columns and use labelled horizontal-scroll tables on narrow screens. Controls are keyboard-operable with visible focus, logical headings, associated form labels, and aria-live status/error announcements. Text contrast is at least 4.5:1 (large text 3:1); pointer targets are at least 24px. Preserve user-entered data after recoverable failures. Confirm destructive actions, disable duplicate submit while pending, and enforce idempotency on the server.

## 9. Open questions

| # | Question | Blocking? | Status |
|---|---|---|---|
| 1 | Fixed policies showed the retired v4.2 flexible policy and SMTP/VNPay references were editable though unused (C-14). Owner answers 2026-12-22: the fixed-policies section is hidden and the SMTP/VNPay references are removed. | No | Resolved |

## Completion checklist

- [x] Route, actor, module, priority, and mockup status are identified.
- [x] Element fields, actions, validation, and data ownership are documented.
- [x] Loading, empty, error, success and conflict states are documented.
- [x] Navigation and acceptance scenarios are explicit.
- [x] Responsive and accessibility requirements are documented in this screen.
