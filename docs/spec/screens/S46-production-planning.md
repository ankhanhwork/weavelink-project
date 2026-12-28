# Screen Spec: S46 Production Planning

| Field | Value |
| --- | --- |
| Screen ID | `S46` |
| Screen name | Production Planning |
| Actor | Sales Admin |
| Priority | Could (MVP) |
| Belongs to module | [MFG-10](../specs/spec-MFG-10.md) (Batch v5.1) |
| Route | `/admin/production-planning?tab=batches\|overview\|settings[&view=list]` (menu "Production Planning"; default tab Batches) and the batch page `/admin/production-planning/batch/{batch_id}`. The old route `/admin/merge-batches` is not used. |
| Mockup image | img/S46-01-production-planning.png |
| Status | Synced with the website 2026-12-22 (spec-sync step 2). Replaces the v4 merge recommendations console. Updated 2026-12-22 by Claude (spec sync 2, for Long): board and list laid out like Sales Pipeline, batch page with "Extra orders" (Sales Admin adds paid orders to a run), per-batch value and signing status. Owner answers 2026-12-22 applied (C-29). |


## 1. Purpose

**Shown when:** The Sales Admin opens Production Planning from the staff menu. It runs MFG-10 batches: a batch sews several small orders of the same garment, fabric and colour together. The page shows every batch on a board or list laid out like the Sales Pipeline (S27), what needs a decision, and the batch settings, capacity and Dony cost estimates. Each batch opens on its own batch page with its members, the paid orders that can be added to its run, and its value.

**The user leaves this screen when:** They open an order (pipeline case S54) or follow a staff-menu link.

## 2. Mockup

![S46 screen mockup](img/S46-01-production-planning.png)

Screenshot of the live website at 1440 × 900 with synthetic demo data, captured 2026-12-22 (spec-sync step 3). It shows the earlier layout (Overview first, Board / Cards / Table, drawer) and is out of date; there is no image of the batch page yet. Written requirements take precedence.

## 3. Element inventory

### 3.1 Header and tabs

| # | Element | Type | Content / data source | Required | Validation |
|---|---|---|---|---|---|
| 1 | Header | Heading | "Production planning"; "Batches customers joined, and paid orders that can be added to them." | Yes | — |
| 2 | Section tabs | Tabs | Batches (badge: number of batches that need a decision), Overview, Settings; the URL `tab` keeps the choice | Yes | Default Batches. |

### 3.2 Batches tab

| # | Element | Type | Content / data source | Required | Validation |
|---|---|---|---|---|---|
| 1 | Layout | Toggle | Board / List; the URL `view=list` keeps List | Yes | Default Board. |
| 2 | Search and sort | Inputs | "Search product or colour" (product name, SKU, colour, fabric); Sort (Closing soonest, Most filled, Largest) | No | — |
| 3 | Quick filters | Toggle chips | "Needs your decision" (Below floor, can be confirmed, or a contract is missing) and "Can add orders" (at least one paid order fits the run), each with its count | No | A chip with count 0 is disabled. |
| 4 | Board | Columns | Open, Below floor, Signing, Confirmed, Closed (Cancelled and Completed), each with its count; "No batches" in an empty column | Yes | — |
| 5 | Batch card | Card | Initials avatar, product name, colour · fabric, fill meter with the floor marker, "{ready} / {target} · +{reserved} waiting · {n} orders", the stage date ("Closes in {n} days", "Sign by {date}", "Closed {date}"), "{n} can add" when paid orders fit the run; a Below-floor card is highlighted | Yes | Activating the card or its name opens the batch page. |
| 6 | List | Table | Batch, Status, Progress, Orders, Signed, Closes, Can add | Yes | Activating a row opens the batch page. |
| 7 | Empty states | Text | "No batches yet. One opens when a customer joins a batch while creating an order."; "No batch matches." | — | — |

The board and list have no action buttons; Confirm, Extend and Cancel are on the batch page (§3.4) and in "Needs your decision" (§3.3).

### 3.3 Overview tab

| # | Element | Type | Content / data source | Required | Validation |
|---|---|---|---|---|---|
| 1 | Needs your decision | List | "Needs your decision · N" batches that can be confirmed, or are Below floor (Extend, Cancel); "Nothing waiting on you" | Yes | — |
| 2 | Summary figures | Tiles | Open batches, Garments in batches, Average fill, Confirmed to sew | Yes | — |
| 3 | Closing soon | List | Batches by closing date; "All batches →"; "No open batch." | Yes | — |
| 4 | Business value | Tiles | "Saved for Dony" ("{n} setups avoided"), "Given to customers" ("{n} orders"), Revenue in batches; "Value appears once customers join a batch." | Yes | Uses the Dony cost estimates in Settings; counts Open, Signing and Confirmed batches, including orders added to a run (MFG-10 §5.4). |

### 3.4 Batch page

Route `/admin/production-planning/batch/{batch_id}`, laid out like a Sales Pipeline case (S54).

| # | Element | Type | Content / data source | Required | Validation |
|---|---|---|---|---|---|
| 1 | Breadcrumb and header | Heading | "Production planning / {product name}"; product name; "{SKU} · {colour} · {fabric}"; status pill; "Extended" when extended once | Yes | "Batch not found." for an unknown id. |
| 2 | Stage bar | Steps | Open → Signing → Confirmed → Completed; a Below-floor or Cancelled batch shows its status instead | Yes | — |
| 3 | Fill meter, advice and actions | Panel | Meter; one advice line (for example "{signed} signed — at or above the floor of {floor}." or "Make the contract for {orders}. The batch waits for it."); Confirm run, Extend, Cancel batch when allowed | Yes | Server: "Confirm only after the signing window, with signed garments at or above the floor."; one extension per batch; Cancel asks "Cancel this batch? Customers will be asked to order alone or cancel." |
| 4 | Facts | List | Ready ({ready} / {target}), Floor, Signed, Waiting for sample, Maximum, Closes / Closed, Sign by ("Set when the batch closes"), Earliest needed | Yes | — |
| 5 | Signing status | Note | While Signing: "{paid} of {n} orders signed and paid. Every order signs by {date}; when you confirm, unsigned orders expire and are cancelled." | When Signing | — |
| 6 | Tab "Orders in this batch" | Table | Order (link to S54), Qty, State ("Waiting for sample", "Missed this batch, customer decides", "Contract not signed", "Signed, deposit unpaid", "Signed and paid", Left, Expired), Needed by, Batch price, Customer saves; "No active orders." | Yes | State combines the registration with the order status. |
| 7 | Tab "Extra orders" | Tables | "Paid orders of the same product, fabric and colour. The customer's price and due date stay the same." "Added to this run · N": Order, Qty, Due, Run delivers, Fit ("In time", "Would delay the batch", "Too late"), Remove. "Can be added": Order, Qty, Due, Run delivers, "Add to this run". "No order can be added to this batch." The tab count is added + can be added. | Yes | Only orders that fit are listed under "Can be added" (MFG-10 BR-018). Remove shows only while the added order has not started production. Server: `ORDER_DOES_NOT_FIT` "This order no longer fits this run. Refresh and check again."; `ORDER_ALREADY_ADDED`; `ORDER_NOT_REMOVABLE` "Remove an order only before its production starts." |
| 8 | Tab "Value" | Tiles | "Dony's saving" total with "{n} setups avoided", Fabric lot saving, Coordination cost, "Estimate from saved parameters."; "Customers' saving" with Revenue in this batch and Orders | Yes | Same formula as the Overview (MFG-10 §5.4). |

### 3.5 Settings tab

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
| Action failed | Server message, or "Action failed." | Server refusal |
| Batch not found | "Batch not found." | Batch page with an unknown id |

## 5. Interactions and navigation

| # | Element | User action | System response | Goes to screen |
|---|---|---|---|---|
| 1 | Tabs / Layout | Activate | Switch tab or Board / List; URL `tab` / `view` updates | S46 |
| 2 | Batch card, list row, Overview item | Activate | Open the batch page | S46 batch page |
| 3 | Confirm / Extend / Cancel | Activate | Batch state changes and the list reloads. Cancelling sends each member Customer one in-app notice and takes added orders out of the run (MFG-10 US-4) | S46 |
| 4 | Add to this run | Activate | Adds the paid order to the batch's run; nothing is shown to the Customer | S46 batch page |
| 5 | Remove | Activate | Takes the added order out of the run | S46 batch page |
| 6 | Order link | Activate | Open the order's pipeline case | S54 |
| 7 | Breadcrumb "Production planning" | Activate | Back to the board | S46 |

## 6. Screen-level rules

| Rule ID | Rule | Source |
|---|---|---|
| SR-001 | Check access and ownership on the server; never trust submitted customer, role, price, stage or status values. Apply the documented 401/403/404 behavior and field rules. | Project baseline |
| SR-002 | IDs are UUIDs; timestamps are UTC and displayed in Asia/Ho_Chi_Minh; money and quantities are integers. Mutations use expected versions and idempotency keys where specified. | Project baseline |
| SR-003 | Sales Admin only. | MFG-10 |
| SR-004 | A batch is confirmed only after its signing window, with signed garments at or above the floor and no contract still owed by Dony; it can be extended once; it becomes Completed when every order in the run has shipped; a cancelled batch asks customers to order alone or cancel. | MFG-10 |
| SR-005 | Other customers' artwork, identities and prices are never shown to customers. | MFG-10 |
| SR-006 | An order added to a run keeps its own price, contract and due date; the Customer is not told and no order event is recorded. Added orders never count toward the target, floor or minimum orders, but take room under the maximum. | MFG-10 BR-018, BR-019 |
| SR-007 | Batches and their orders stay visible after their product is hidden from the catalog. | Migration `20261222210000` |

### Acceptance scenarios

1. A batch below the floor after the signing window cannot be confirmed; Extend is offered once.
2. Cancelling a batch puts its orders in the order-alone choice on S35 and sends each member Customer a notice.
3. A paid order of the same product, fabric and colour whose run delivery is later than its due date is not offered under "Can be added".
4. In a closed batch, an order that would add a sewing day is not offered.

## 7. Linked requirements

| FR ID (from the module spec) | What this screen does for it |
|---|---|
| MFG-10 FR-002, FR-003, FR-007, FR-008, FR-009 | Batch board and batch page, decisions, extra orders, per-batch value, settings, capacity and cost estimates (batch settings moved here from S49). |

## 8. Responsive and accessibility notes

Support 360px through desktop; stack columns and use labelled horizontal-scroll tables on narrow screens. Controls are keyboard-operable with visible focus, logical headings, associated form labels, and aria-live status/error announcements. Text contrast is at least 4.5:1 (large text 3:1); pointer targets are at least 24px. Preserve user-entered data after recoverable failures. Confirm destructive actions, disable duplicate submit while pending, and enforce idempotency on the server.

## 9. Open questions

| # | Question | Blocking? | Status |
|---|---|---|---|
| 1 | The official delivery date after a batch closes is not computed or printed in the contract; see C-11 in `docs/build/spec-sync.md`. | No | Resolved 2026-12-22: computed at close, shown on S35 and printed in the contract (MFG-10 §5.3). |
| 2 | The official delivery date counts only the members' Ready garments; garments of orders added to the run before close are not counted. See MFG-10 Open question 5. | No | Resolved 2026-12-22 (owner answer C-29): they are counted. |

## Completion checklist

- [x] Route, actor, module, priority, and mockup status are identified.
- [x] Element fields, actions, validation, and data ownership are documented.
- [x] Loading, empty, error, success and conflict states are documented.
- [x] Navigation and acceptance scenarios are explicit.
- [x] Responsive and accessibility requirements are documented in this screen.
