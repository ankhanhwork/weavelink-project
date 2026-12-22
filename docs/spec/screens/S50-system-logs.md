# Screen Spec: S50 System Log Viewer

| Field | Value |
|---|---|
| Screen ID | `S50` |
| Screen name | System Log Viewer |
| Actor | System Admin |
| Priority | Won't (MVP); released on the website |
| Belongs to module | [MFG-12](../specs/spec-MFG-12.md) |
| Route | `/system/logs` (menu "System logs") |
| Mockup image | img/S50-01-system-logs.png |
| Status | Synced with the website 2026-12-22 (spec-sync step 2). |


## 1. Purpose

**Shown when:** The System Admin opens System logs: "Read-only audit events from the last 365 days. Passwords, tokens and card data are never recorded."

**The user leaves this screen when:** They open a target or follow a staff-menu link.

## 2. Mockup

![S50 screen mockup](img/S50-01-system-logs.png)

Screenshot of the live website at 1440 × 900 with synthetic demo data, captured 2026-12-22 (spec-sync step 3). Written requirements take precedence.

## 3. Element inventory

| # | Element | Type | Content / data source | Required | Validation |
|---|---|---|---|---|---|
| 1 | Heading | Heading | "System / Logs"; "System Log Viewer" | Yes | — |
| 2 | Filters | Toolbar | Search "Actor, action, target or request ID"; Date range; Level ("All levels", INFO, WARN, ERROR); Action ("All actions"); Outcome ("All outcomes", Succeeded, Rejected, Failed); "Clear filters" | No | Last 365 days only. |
| 3 | Audit events table | Table | Time, Level, Actor, Action, Target, Outcome, Request ID; "Show" / "Hide" details (Target ID, Buyer org ID, Details); "Open target" | Yes | — |

## 4. States

| State | What the user sees | Trigger |
|---|---|---|
| Loading | "Loading logs…" | Read pending |
| Empty | "No audit events match these filters." | Filters |
| Unavailable | "Logs are unavailable." with "Retry" | Read error |

## 5. Interactions and navigation

| # | Element | User action | System response | Goes to screen |
|---|---|---|---|---|
| 1 | Show / Hide | Activate | Expand details | S50 |
| 2 | Open target | Activate | Opens the related page where one exists (e.g. Configuration) | S49 |

## 6. Screen-level rules

| Rule ID | Rule | Source |
|---|---|---|
| SR-001 | Check access and ownership on the server; never trust submitted customer, role, price, stage or status values. Apply the documented 401/403/404 behavior and field rules. | Project baseline |
| SR-002 | IDs are UUIDs; timestamps are UTC and displayed in Asia/Ho_Chi_Minh; money and quantities are integers. Mutations use expected versions and idempotency keys where specified. | Project baseline |
| SR-003 | System Admin only; read-only. | MFG-12 |
| SR-004 | Secrets, passwords, tokens and card data are never logged or shown. | MFG-12 |

### Acceptance scenarios

1. Filtering Outcome = Rejected lists only rejected events.

## 7. Linked requirements

| FR ID (from the module spec) | What this screen does for it |
|---|---|
| MFG-12 | Audit log viewer. |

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
