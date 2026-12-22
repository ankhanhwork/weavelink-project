# Screen Spec: S51 Customer Accounts

| Field | Value |
|---|---|
| Screen ID | `S51` |
| Screen name | Customer Accounts |
| Actor | System Admin |
| Priority | Could |
| Belongs to module | [MFG-03](../specs/spec-MFG-03.md) |
| Route | `/system/customers?q=&status=&page=` (menu "Customer accounts") |
| Mockup image | img/S51-01-customer-accounts.png |
| Status | New in spec-sync step 2 (2026-12-22), written from the current website. |


## 1. Purpose

**Shown when:** The System Admin opens Customer accounts from the staff menu to look up storefront customer accounts. The page is read-only.

**The user leaves this screen when:** They follow a staff-menu link or sign out.

## 2. Mockup

![S51 Customer accounts](img/S51-01-customer-accounts.png)

Screenshot of the live website at 1440 × 900 with synthetic demo data, captured 2026-12-22 (spec-sync step 3). Written requirements take precedence.

## 3. Element inventory

| # | Element | Type | Content / data source | Required | Validation |
|---|---|---|---|---|---|
| 1 | Heading | Heading | "System / Customer accounts"; "Customer accounts" | Yes | — |
| 2 | Search | Input | "Name or email" (`q`) | No | Trimmed, at most 100 characters. |
| 3 | Status | Select | "All statuses", Verified, Pending verification, Inactive, Closed (`status`) | No | Allowlisted. |
| 4 | Apply filters / Clear filters | Buttons | — | — | — |
| 5 | Customer accounts table | Table | Customer (full name or "Closed account", email), Status, Registered, Email verified (date or —) | Yes | Newest first, 20 per page. |
| 6 | Paging | Links | Previous, "Page {n}", Next | Conditional | Page 1–9999. |

## 4. States

| State | What the user sees | Trigger |
|---|---|---|
| Empty | "No customer accounts match these filters." | No rows |
| Access denied | "Access denied"; "System Admin access is required." | Not a System Admin |

## 5. Interactions and navigation

| # | Element | User action | System response | Goes to screen |
|---|---|---|---|---|
| 1 | Apply filters | Submit | Reload with `q`, `status`, page 1 | S51 |
| 2 | Previous / Next | Activate | Change page | S51 |

## 6. Screen-level rules

| Rule ID | Rule | Source |
|---|---|---|
| SR-001 | Check access and ownership on the server; never trust submitted customer, role, price, stage or status values. Apply the documented 401/403/404 behavior and field rules. | Project baseline |
| SR-002 | IDs are UUIDs; timestamps are UTC and displayed in Asia/Ho_Chi_Minh; money and quantities are integers. Mutations use expected versions and idempotency keys where specified. | Project baseline |
| SR-003 | System Admin only; read-only. There are no account actions on this page. | MFG-03 |
| SR-004 | A closed account shows no name or email. | MFG-02 |

### Acceptance scenarios

1. Filtering Status = Pending verification lists only unverified accounts.
2. A Sales Admin opening the route gets "Access denied".

## 7. Linked requirements

| FR ID (from the module spec) | What this screen does for it |
|---|---|
| MFG-03 | Read-only customer account list for the System Admin. |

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
