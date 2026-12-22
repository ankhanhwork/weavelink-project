# Screen Spec: S55 Customer Directory

| Field | Value |
|---|---|
| Screen ID | `S55` |
| Screen name | Customer Directory |
| Actor | Sales Admin; Sales |
| Priority | Could (MVP) |
| Belongs to module | [MFG-08](../specs/spec-MFG-08.md) (FR-010) |
| Route | `/admin/customers?q=` (Sales Admin, menu "Customer") and `/consultant/customers?q=` (Sales, menu "Customers") |
| Mockup image | img/S55-01-customer-directory.png |
| Status | New in spec-sync step 2 (2026-12-22), written from the current website. Updated in spec sync 2 (code `1ae5be3d`, 2026-12-22, Claude (spec sync 2, for Long)): accounts invited by Add lead appear only after activation. |


## 1. Purpose

**Shown when:** A Sales Admin or Sales opens Customer(s) from the staff menu. It is a read-only CRM list of customers with their order totals.

**The user leaves this screen when:** They open a customer ([S56](S56-customer-profile.md)) or follow a staff-menu link.

## 2. Mockup

![S55 Customer directory](img/S55-01-customer-directory.png)

Screenshot of the live website at 1440 × 900 with synthetic demo data, captured 2026-12-22 (spec-sync step 3). Written requirements take precedence.

## 3. Element inventory

| # | Element | Type | Content / data source | Required | Validation |
|---|---|---|---|---|---|
| 1 | Header | Heading | "CRM / Customers"; "Open a customer to see orders, spend, designs and account history." | Yes | — |
| 2 | Customer overview | Metric tiles | Customers, With orders, Active orders, Total paid | Yes | Paid = settled payments minus refunds. |
| 3 | Search | Search input | "Name or email"; "Search", "Clear filters" | No | Trimmed. |
| 4 | Customers table | Table | Customer, Orders, Active orders, Last order, Total paid, Assignment ("Currently assigned" / "Previously assigned" with date ranges), "Open" | Yes | Sales gets totals only for customers currently assigned to them. A person added through Add lead (S27) whose account is not activated yet is not listed (MFG-08 BR-014). |

## 4. States

| State | What the user sees | Trigger |
|---|---|---|
| Empty | "No customers in your scope." | No rows |
| No match | "No customers match this search." | Search |
| Forbidden | "You cannot access customers." | Wrong role |
| Error | "Customers are temporarily unavailable." | Read failure |

## 5. Interactions and navigation

| # | Element | User action | System response | Goes to screen |
|---|---|---|---|---|
| 1 | Search | Submit | Filters by name or email (`q`) | S55 |
| 2 | Open | Activate | Opens the profile | S56 |

## 6. Screen-level rules

| Rule ID | Rule | Source |
|---|---|---|
| SR-001 | Check access and ownership on the server; never trust submitted customer, role, price, stage or status values. Apply the documented 401/403/404 behavior and field rules. | Project baseline |
| SR-002 | IDs are UUIDs; timestamps are UTC and displayed in Asia/Ho_Chi_Minh; money and quantities are integers. Mutations use expected versions and idempotency keys where specified. | Project baseline |
| SR-003 | Read-only. Sales Admin sees every customer; a Sales sees customers in their assignment history and totals only for current ones. | MFG-08 FR-010, BR-003 |
| SR-004 | Money counts settled payments only; pending or failed attempts never add to spend. | MFG-07 |

### Acceptance scenarios

1. A Sales sees a customer reassigned away as "Previously assigned" without totals.
2. A failed payment attempt does not change Total paid.

## 7. Linked requirements

| FR ID (from the module spec) | What this screen does for it |
|---|---|
| MFG-08/FR-010 | Read-only customer list. |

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
