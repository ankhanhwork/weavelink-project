# Screen Spec: S46 Production Planning

| Field | Value |
| --- | --- |
| Screen ID | `S46` |
| Screen name | Production Planning |
| Actor | Sales Admin |
| Priority | Could (MVP) |
| Belongs to module | [MFG-10](../specs/spec-MFG-10.md) (Batch v5.1) |
| Route | `/admin/production-planning?tab=overview\|batches\|settings` (menu "Production Planning"; breadcrumb "Sales / Production planning"). The old route `/admin/merge-batches` is not used. |
| Mockup image | img/S46-01-production-planning.png |
| Status | Synced with the website 2026-12-22 (spec-sync step 2). Replaces the v4 merge recommendations console. |


## 1. Purpose

**Shown when:** The Sales Admin opens Production Planning from the staff menu. It runs MFG-10 batches: a batch sews several small orders of the same garment, fabric and colour together. The page shows what needs a decision, every batch with its members, and the batch settings, capacity and Dony cost estimates.

**The user leaves this screen when:** They open an order (pipeline case S54) or follow a staff-menu link.

## 2. Mockup

![S46 screen mockup](img/S46-01-production-planning.png)

Screenshot of the live website at 1440 × 900 with synthetic demo data, captured 2026-12-22 (spec-sync step 3). Written requirements take precedence.

## 3. Element inventory

### 3.1 Overview tab

| # | Element | Type | Content / data source | Required | Validation |
|---|---|---|---|---|---|
| 1 | Needs your decision | List | "Needs your decision · N" batches that can be confirmed, extended or cancelled; "Nothing waiting on you" | Yes | — |
| 2 | Summary figures | Tiles | Open batches, Garments in batches, Average fill, Confirmed to sew, Needs attention | Yes | — |
| 3 | Closing soon | List | Batches by closing date; "All batches →"; "No open batch." | Yes | — |
| 4 | Business value | Tiles | Revenue in batches, Customer savings ("Given to customers"), Dony costs saved ("Saved for Dony"), Longest sewing run, Largest batch; "Value appears once customers join a batch." | Yes | Uses the Dony cost estimates in Settings. |

### 3.2 Batches tab

| # | Element | Type | Content / data source | Required | Validation |
|---|---|---|---|---|---|
| 1 | View | Toggle | Board / Cards / Table | Yes | — |
| 2 | Search and filter | Inputs | "Search batches" / "Search product or colour"; Filter by state (Open, Reserved, Signing, Confirmed, Shortfall, Closed); Sort (Closing soonest, Most filled, Largest) | No | — |
| 3 | Batch card / row | Card | Garment, Fabric, colour, target, Progress ("Ready vs target", Ready, Waiting for sample, Reserved, Signed), "Floor {n}", Closes, Sign by, Extension, Status; "Below floor" warning | Yes | "No batch matches."; "No batches yet. One opens when a customer joins a batch while creating an order." |
| 4 | Batch drawer | Panel | Summary and "Orders in this batch" (Order, Qty, Needed by, Promise, State, Customer keeps); "No active orders." | Yes | — |
| 5 | Confirm run | Button | Confirms the batch for sewing | When allowed | Server: "Confirm only after the signing window, with signed garments at or above the floor." |
| 6 | Extend | Button | Extends the closing date once | When allowed | One extension per batch. |
| 7 | Cancel batch | Button | Confirm "Cancel this batch? Customers will be asked to order alone or cancel."; Reason (optional) | When allowed | — |

### 3.3 Settings tab

| # | Element | Type | Content / data source | Required | Validation |
|---|---|---|---|---|---|
| 1 | Batch rules | Form | Batch sizes (add "New batch size", remove), Floor / "Minimum to run" per size, Open for, Signing window, Sample response, Minimum orders, Extension | Yes | "Each size must be between 11 and 300 garments." |
| 2 | Days off | List | "Weekends are always days off. Add public holidays here."; Date, Reason; Add / Remove | No | — |
| 3 | Capacity | Table | Garment, Fabric, Output per day, Finishing days; Save per row ("Capacity saved.") | Yes | Positive integers. |
| 4 | Dony costs | Form | Sewing setup, Cutting, Coordination, Fabric lot saving (VND per batch); "Estimates for the Business value figures. Replace them with measured values." | Yes | Integers. |
| 5 | Save settings / Discard | Buttons | "Unsaved changes", "Settings saved." | — | "Could not save." |

## 4. States

| State | What the user sees | Trigger |
|---|---|---|
| Loading | "Loading…" | Read pending |
| Load failed | "Could not load batches." / "Could not load settings." | Read error |
| Action failed | "Action failed." | Server refusal |

## 5. Interactions and navigation

| # | Element | User action | System response | Goes to screen |
|---|---|---|---|---|
| 1 | Tabs | Activate | Switch tab; URL `tab` updates | S46 |
| 2 | Batch card | Activate | Open the drawer | S46 |
| 3 | Confirm / Extend / Cancel | Activate | Batch state changes; members are notified in the app | S46 |

## 6. Screen-level rules

| Rule ID | Rule | Source |
|---|---|---|
| SR-001 | Check access and ownership on the server; never trust submitted customer, role, price, stage or status values. Apply the documented 401/403/404 behavior and field rules. | Project baseline |
| SR-002 | IDs are UUIDs; timestamps are UTC and displayed in Asia/Ho_Chi_Minh; money and quantities are integers. Mutations use expected versions and idempotency keys where specified. | Project baseline |
| SR-003 | Sales Admin only. | MFG-10 |
| SR-004 | A batch is confirmed only after its signing window, with signed garments at or above the floor; it can be extended once; a cancelled batch asks customers to order alone or cancel. | MFG-10 |
| SR-005 | Other customers' artwork, identities and prices are never shown to customers. | MFG-10 |

### Acceptance scenarios

1. A batch below the floor after the signing window cannot be confirmed; Extend is offered once.
2. Cancelling a batch puts its orders in the order-alone choice on S35.

## 7. Linked requirements

| FR ID (from the module spec) | What this screen does for it |
|---|---|
| MFG-10 | Batch console, decisions, settings, capacity and cost estimates (batch settings moved here from S49). |

## 8. Responsive and accessibility notes

Support 360px through desktop; stack columns and use labelled horizontal-scroll tables on narrow screens. Controls are keyboard-operable with visible focus, logical headings, associated form labels, and aria-live status/error announcements. Text contrast is at least 4.5:1 (large text 3:1); pointer targets are at least 24px. Preserve user-entered data after recoverable failures. Confirm destructive actions, disable duplicate submit while pending, and enforce idempotency on the server.

## 9. Open questions

| # | Question | Blocking? | Status |
|---|---|---|---|
| 1 | The official delivery date after a batch closes is not computed or printed in the contract; see C-11 in `docs/build/spec-sync.md`. | No | Open |

## Completion checklist

- [x] Route, actor, module, priority, and mockup status are identified.
- [x] Element fields, actions, validation, and data ownership are documented.
- [x] Loading, empty, error, success and conflict states are documented.
- [x] Navigation and acceptance scenarios are explicit.
- [x] Responsive and accessibility requirements are documented in this screen.
