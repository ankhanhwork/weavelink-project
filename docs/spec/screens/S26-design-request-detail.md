# Screen Spec: S26 Design / Request Detail

| Field | Value |
|---|---|
| Screen ID | `S26` |
| Screen name | Design / Request Detail |
| Actor | Customer owner |
| Priority | Could (MVP); released on the website |
| Belongs to module | [MFG-05](../specs/spec-MFG-05.md) |
| Route | `/design-requests/{request_id}[?return_to=/designs…]`; Dony technical adjustment review `/designs/{design_id}` |
| Mockup image | img/S26-01-design-request-detail.png |
| Status | Resolved implementation specification; synced with the website 2026-12-22 (in-website feedback/approval rounds retired 2026-12-20) |


## 1. Purpose

**Shown when:** A Customer opens a request from S25 Requested, from S24 after submitting, or from a notification. The page shows the request's status, contact details, fee and the final design that Dony publishes after agreeing it with the Customer offline. In-website feedback, staff replies and approval rounds are retired (MFG-05 FR-017, FR-018, FR-021).

`/designs/{design_id}` ("Design details") is a related page for a Dony technical adjustment shared for review: it shows the artwork, its source ("Your supplied artwork" or "Dony technical adjustment") and, while undecided, "✓ Approve this design".

**The user leaves this screen when:** They place an order from the final design (S30), go back to S25, or request a new service (S24).

## 2. Mockup

![S26 screen mockup](img/S26-01-design-request-detail.png)

Screenshot of the live website at 1440 × 900 with synthetic demo data, captured 2026-12-22 (spec-sync step 3). Written requirements take precedence.

## 3. Element inventory

| # | Element | Type | Content / data source | Required | Validation |
|---|---|---|---|---|---|
| 1 | Header | Heading | Breadcrumb "My designs › Design request"; request code with Copy; status pill (Sent, Discussing, Fee proposed, Final design ready, Cancelled, Rejected) | Yes | Owner only (404 otherwise). |
| 2 | Request details | Facts | Product, Ordering for, contact number, contact email, best time to contact, requested deadline, committed delivery ("Not set yet"), design fee ("Not assessed yet", 0 for Simple, amount for Complex) | Yes | — |
| 3 | Original requirements / references | Text, images | Requirements and attached references ("No reference images were attached."); "Your original references stay separate from design versions." | Yes | — |
| 4 | Accept this fee | Action | Shown for FeeProposed: "This design has a separate fee. Accept it so Dony can start." | Conditional | Exact current fee and version; "Accepting…". |
| 5 | Final design | Section | Front, back, logo / print file and other files published by Dony with fabric, colour and print method; "This is the design you agreed with Dony. You can place your order now." | After publication | "The product changed after this design was agreed, so it can no longer be ordered as is. Contact Dony for an updated version." when the product changed. |
| 6 | Place order from this design | Action | Open S30 | When the final design is orderable | — |
| 7 | Cancel request | Action | Unassigned: confirm "Cancel this unassigned request? No payment or refund is involved."; assigned: cancellation reason and, if a fee is due, "To cancel, you need to pay the design fee" with "Pay and cancel" (simulated payment) | Before an order exists | MFG-05 FR-013. |
| 8 | Request new service | Link | S24 | No | — |
| 9 | Fee note | Text | "No standalone payment is required. An accepted Complex fee is collected only with your first eligible production order." | Yes | — |

## 4. States

| State | What the user sees | Trigger |
|---|---|---|
| Loading | "Loading your request…" | Read pending |
| Discussing | "Our staff will contact you on your phone or Zalo to discuss the design. The final design appears here once agreed." | Assigned / InProgress |
| Cancelled | "This request is cancelled." | Cancelled |
| Rejected | "Dony could not accept this request." | Rejected |
| Error | Message with "Reload request" | Read failed |

## 5. Interactions and navigation

| # | Element | User action | System response | Goes to screen |
|---|---|---|---|---|
| 1 | Accept this fee | Confirm | Record acceptance; request becomes Approved and follows the lead owner. | S26 |
| 2 | Cancel request / Pay and cancel | Confirm | Cancel per MFG-05 FR-013; the fee is recorded as paid (simulated) when due. | S26 |
| 3 | Place order from this design | Activate | Navigate. | S30 |
| 4 | Approve this design (`/designs/{id}`) | Confirm | Approve the Dony technical adjustment. | `/designs/{id}` |

## 6. Screen-level rules

| Rule ID | Rule | Source |
|---|---|---|
| SR-001 | Check access and ownership on the server; never trust submitted customer, role, price, stage or status values. Apply the documented 401/403/404 behavior and field rules. | Project baseline |
| SR-002 | IDs are UUIDs; timestamps are UTC and displayed in Asia/Ho_Chi_Minh; money and quantities are integers. Mutations use expected versions and idempotency keys where specified. | Project baseline |
| SR-003 | Customer payloads omit CRM notes, internal discussion and private drafts. | MFG-05 FR-004 |
| SR-004 | Payment is simulated; no external gateway is called. | MFG-06 |

### Acceptance scenarios

1. A FeeProposed request shows "Accept this fee"; accepting a fee that changed meanwhile returns 409.
2. Cancelling an unassigned request needs no reason and no fee; an assigned request with an accepted fee requires "Pay and cancel".
3. After Dony publishes the final design, "Place order from this design" opens S30 with that design.

## 7. Linked requirements

| FR ID (from the module spec) | What this screen does for it |
|---|---|
| MFG-05/FR-004 | Request detail for the owner. |
| MFG-05/FR-010, FR-011 | Show the published final design. |
| MFG-05/FR-012, FR-013 | Fee acceptance and cancellation. |
| MFG-05/FR-020 | Source confirmation for an unchanged import (`/designs/{id}`). |

## 8. Responsive and accessibility notes

Support 360px through desktop; stack version history and feedback on narrow screens. Use version/change-note image alternatives, labels, visible keyboard focus, logical headings, polite character counters and aria-live state/error announcements. Text contrast is at least 4.5:1, targets at least 24px. Preserve unsent feedback after recoverable failures; confirm terminal approval and cancellation; disable duplicate submit while pending.

## 9. Confirmed decisions

S26 is a separate detail screen; S25 contains both Saved / Requested list states. Customer review belongs to S26; no S26 list remains. The no-fixed-cap/no-separate-sample-fee policy remains. Assignment may precede committed_due_at. References are not automatically versions; new feedback IDs begin at F-DES-017.
## 9. Open questions

| # | Question | Blocking? | Status |
|---|---|---|---|
| 1 | None. | No | Resolved |

## Completion checklist

- [x] Route, actor, module, priority, and mockup status are identified.
- [x] Element fields, actions, validation, and data ownership are documented.
- [x] Loading, empty, error and success states are documented.
- [x] Navigation and acceptance scenarios are explicit.
- [x] Responsive and accessibility requirements are documented in this screen.
