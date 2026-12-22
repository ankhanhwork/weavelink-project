# Screen Spec: S43 Contract Templates and Contracts

| Field | Value |
|---|---|
| Screen ID | `S43` |
| Screen name | Contract Templates and Contracts |
| Actor | Sales Admin; Sales (read-only) |
| Priority | Could |
| Belongs to module | [MFG-09](../specs/spec-MFG-09.md) |
| Route | Sales Admin: `/admin/contracts?tab=templates\|contracts` (menu "Contract"); Sales: `/consultant/contracts?tab=templates\|contracts` (menu "Contracts", read-only) |
| Mockup image | img/S43-01-contract-templates.png |
| Status | Synced with the website 2026-12-22 (spec-sync step 2). Updated 2026-12-22 by Claude (spec sync 2, for Long): load failure with Retry and plain contract errors. |


## 1. Purpose

**Shown when:** The Sales Admin opens Contract from the staff menu to manage contract templates and see generated contracts. A Sales opens Contracts to view the active templates and the contracts of their assigned orders.

**The user leaves this screen when:** They create a template ([S44](S44-contract-template-create.md)), open one ([S45](S45-contract-template-edit.md)), open a contract ([S39](S39-admin-contract.md), Sales Admin only) or an order (pipeline case S54).

## 2. Mockup

![S43 screen mockup](img/S43-01-contract-templates.png)

Screenshot of the live website at 1440 × 900 with synthetic demo data, captured 2026-12-22 (spec-sync step 3). Written requirements take precedence.

## 3. Element inventory

| # | Element | Type | Content / data source | Required | Validation |
|---|---|---|---|---|---|
| 1 | Header | Heading | "Contracts"; Sales Admin: "Manage contract templates and generated contracts. Published template versions and signed contracts cannot be edited." Sales: "View active contract templates and the contracts of your assigned orders. Only Sales Admin can create or edit templates." | Yes | — |
| 2 | Tabs | Tabs | Templates / Contracts (`tab`) | Yes | — |
| 3 | Templates filters | Inputs | "Search template name", Language (English / Tiếng Việt), Status (Draft, Active, Archived), "Clear filters" | No | — |
| 4 | Templates table | Table | Template, Language, Status, Version ("Active v{n}", "Latest, not published"), Used by ("Used by N contracts" / "Not used yet"), Updated ("Published …", "Archived …"); actions Edit / View, Publish, Archive (confirm "Archive "{name}"? It can no longer be used for new contracts; existing contracts keep their version.") | Yes | Sales: View only. |
| 5 | Create a template | Link | Opens S44 | Sales Admin | — |
| 6 | Contracts filters | Inputs | "Search order number or contract ID", Status (Ready, Signed, Superseded, Voided); legend "Ready → Signed · replacing an unsigned version supersedes it" | No | — |
| 7 | Contracts table | Table | Contract, Order, Customer, Version, Template ("Original fixed template" for old contracts), Status; Sales Admin row menu "Open contract", "Open order"; 20 per page | Yes | Sales: own assigned orders only, no row menu. |

## 4. States

| State | What the user sees | Trigger |
|---|---|---|
| Loading | "Loading contracts…" | Read pending |
| Empty | "No contracts match." | Filters |
| Action failed | "Template action failed." | Publish or archive refused |
| Load failed | "Contracts are temporarily unavailable." (or the server's message) with "Retry"; the tables are hidden | The list cannot be read. The server answers 409 `VERSION_CONFLICT` ("Reload the contract before continuing."), 409 `CONTRACT_CONFLICT`, 422 `INVALID_CONTRACT` or 503 `CONTRACTS_UNAVAILABLE` instead of a raw database error (MFG-09). |

## 5. Interactions and navigation

| # | Element | User action | System response | Goes to screen |
|---|---|---|---|---|
| 1 | Create a template | Activate | Navigate | S44 |
| 2 | Edit / View | Activate | Sales Admin: `/admin/contracts/templates/{id}/edit`; Sales: `/consultant/contracts/templates/{id}` | S45 |
| 3 | Publish / Archive | Confirm | Status changes; existing contracts keep their version | S43 |
| 4 | Open contract | Activate | Navigate | S39 |

## 6. Screen-level rules

| Rule ID | Rule | Source |
|---|---|---|
| SR-001 | Check access and ownership on the server; never trust submitted customer, role, price, stage or status values. Apply the documented 401/403/404 behavior and field rules. | Project baseline |
| SR-002 | IDs are UUIDs; timestamps are UTC and displayed in Asia/Ho_Chi_Minh; money and quantities are integers. Mutations use expected versions and idempotency keys where specified. | Project baseline |
| SR-003 | Only Sales Admin creates, edits, publishes or archives templates. Sales see active templates and their own contracts read-only. | MFG-09 |
| SR-004 | Published versions and signed contracts are never edited. | MFG-09 |

### Acceptance scenarios

1. A Sales sees no Create, Publish or Archive actions.
2. Archiving a template keeps existing contracts on their version.

## 7. Linked requirements

| FR ID (from the module spec) | What this screen does for it |
|---|---|
| MFG-09 | Template list, publish, archive; contract list. |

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
