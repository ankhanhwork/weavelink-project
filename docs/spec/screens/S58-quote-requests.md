# Screen Spec: S58 My Quote Requests

| Field | Value |
|---|---|
| Screen ID | `S58` |
| Screen name | My Quote Requests |
| Actor | Customer (signed in) |
| Priority | Must (MVP) |
| Belongs to module | [MFG-06](../specs/spec-MFG-06.md) (quote request, BR-024); prices are set by Sales Admin in [MFG-08](../specs/spec-MFG-08.md) (FR-011) |
| Route | `/quote-requests`; without a session the page redirects to `/login?return_to=%2Fquote-requests` |
| Mockup image | Not captured yet (spec sync 2) |
| Status | New 2026-12-22, written from the code at `1ae5be3d` by Claude (spec sync 2, for Long). |


## 1. Purpose

**Shown when:** The Customer has sent a quote request from the order form ([S30](S30-create-order.md)) because the total quantity is above the product's maximum per order ("Request a quote"), or opens "My quote requests" from My orders ([S34](S34-customer-orders.md)). Large orders have no automatic price: a Sales Admin enters one total price, valid for 7 days (MFG-06 BR-024, MFG-08 BR-013). This page lists the Customer's requests, shows each Dony price and lets the Customer order at exactly that price.

**The user leaves this screen when:** They choose "Order at this price" (to the order summary [S33](S33-order-summary.md)), "Request a new quote" for an expired price (to S30), "Open my designs" when the list is empty (to [S25](S25-design-gallery.md)), or the breadcrumb "My orders" (S34).

## 2. Mockup

Not captured yet (spec sync 2).

## 3. Element inventory

| # | Element | Type | Content / data source | Required | Validation |
|---|---|---|---|---|---|
| 1 | Breadcrumb and heading | Heading | Breadcrumb "My orders / My quote requests"; kicker "My account"; heading "My quote requests"; text "Large orders are priced by Dony. A price is valid for 7 days." | Yes | Static. |
| 2 | Request card | Card | One card per request of the signed-in Customer, newest first, at most 50 (`GET /api/orders/quote-requests`): product name (heading), "{quantity} pcs", request date (dd/mm/yyyy, Asia/Ho_Chi_Minh) and the status pill | Yes | Only the Customer's own requests. |
| 3 | Status pill | Label | Derived on the server: "Waiting for Dony to quote" (Requested: no price yet), "Quoted" (a price whose validity has not ended), "Quote expired" (Expired: the 7 days have passed), "Ordered" (a quote made from this request was used to create an order) | Yes | — |
| 4 | Sizes | Text | Quantities per size from the request, for example "S: 10 · M: 20" (sizes with 0 are left out) | Conditional | Shown when the request has size quantities. |
| 5 | Total price | Value | "Total price" in VND (delivery and fees included) | Conditional | Shown once Dony has entered a price. |
| 6 | Valid until | Value | Date and time the price ends (vi-VN, Asia/Ho_Chi_Minh) | Conditional | Only for a Quoted request. |
| 7 | Order at this price | Primary button | `POST /api/orders/quote-requests/{id}` creates a normal server quote whose total is exactly the Dony price, then the page opens `/orders/summary?quote_id={id}` (S33). The quote expires after 30 minutes or when the Dony price ends, whichever is first; it is never offered a batch or flexible terms (BR-024). | Conditional | Only for a Quoted request; all buttons are disabled while one is pending. |
| 8 | Request a new quote | Link | Opens the order form for the same design, `/orders/new?design_id={id}` (S30) | Conditional | Only for an Expired request. |
| 9 | Error alert | Red alert | Server message, or "Quote requests are unavailable." (list) / "The order could not be started." (Order at this price) | Conditional | See section 4. |

## 4. States

| State | What the user sees | Trigger |
|---|---|---|
| Loading | "Loading…" | First read |
| Empty | "No quote requests yet." and the link "Open my designs" (`/designs`) | The Customer has no quote request |
| List | One card per request (elements 2–8) | Requests exist |
| Load error | Red alert with the server message or "Quote requests are unavailable." | Read failure; 401 `AUTHENTICATION_REQUIRED` "Your session has ended. Sign in again."; 403 `CUSTOMER_REQUIRED` |
| Order not started | Red alert; the cards stay and the buttons are enabled again | 409 `QUOTE_UNAVAILABLE` "This price is not available. Send a new quote request." (no price or expired); 409 `ALREADY_ORDERED` "This quote has already been ordered."; 409 `DESIGN_UNAVAILABLE` "The design changed after Dony priced it. Send a new quote request."; 409 `INVALID_TOTAL` "This price does not cover delivery and fees. Contact Dony."; 404 `NOT_FOUND` "Quote request not found."; 403 `ORIGIN_DENIED`; 503 `ORDER_UNAVAILABLE` |
| Signed out | Redirect to S05 `/login?return_to=%2Fquote-requests` | No Customer session when the page opens |

## 5. Interactions and navigation

| # | Element | User action | System response | Goes to screen |
|---|---|---|---|---|
| 1 | Order at this price | Activate | Check that the request is the Customer's, priced, still valid and not ordered, and that the design version is unchanged; create the quote (same design version, shipping, design fee and sample fee as usual, the rest as merchandise) | S33 |
| 2 | Request a new quote | Activate | Open the order form for the same design | S30 |
| 3 | Open my designs | Activate | Open the gallery | S25 |
| 4 | Breadcrumb "My orders" | Activate | Open the order list | S34 |

A request is created on S30 ("Request a quote", `POST /api/orders/quote-requests` with the form details and an Idempotency-Key); the browser then opens this page. An open request for the same design is reused, and a total within the product capacity is refused with 422 `QUOTE_NOT_NEEDED` "This quantity is priced automatically. Use Get quote." (MFG-06 US-1 3a).

## 6. Screen-level rules

| Rule ID | Rule | Source |
|---|---|---|
| SR-001 | Check access and ownership on the server; never trust submitted customer, role, price, stage or status values. Apply the documented 401/403/404 behavior and field rules. | Project baseline |
| SR-002 | IDs are UUIDs; timestamps are UTC and displayed in Asia/Ho_Chi_Minh; money and quantities are integers. Mutations use expected versions and idempotency keys where specified. | Project baseline |
| SR-003 | The Customer cannot write a price. Only a Sales Admin sets the total (100,000–9,999,999,999 VND), valid 7 days; the Customer orders at exactly that total. | MFG-06 BR-024, MFG-08 BR-013 |
| SR-004 | The status is derived on the server (Requested, Quoted, Expired, Ordered); it is never stored or sent by the browser. | MFG-06 BR-024 |

### Acceptance scenarios

1. A request that Dony has not priced shows "Waiting for Dony to quote", no price and no button.
2. A Quoted request shows the total and "Valid until"; "Order at this price" opens S33 with a quote whose total equals the Dony price.
3. After the 7 days the same request shows "Quote expired" and "Request a new quote"; ordering it returns 409 `QUOTE_UNAVAILABLE`.
4. Once an order was created from the request it shows "Ordered" and no action.

## 7. Linked requirements

| FR ID (from the module spec) | What this screen does for it |
|---|---|
| MFG-06/F-PAY-002 (FR-002, BR-024) | Lists quote requests and turns a Dony price into a normal quote. |
| MFG-08/F-SALES-011 (FR-011) | Shows the price a Sales Admin entered on the Sales Pipeline. |

## 8. Responsive and accessibility notes

Support 360px through desktop; stack columns and use labelled horizontal-scroll tables on narrow screens. Controls are keyboard-operable with visible focus, logical headings, associated form labels, and aria-live status/error announcements. Text contrast is at least 4.5:1 (large text 3:1); pointer targets are at least 24px. Preserve user-entered data after recoverable failures. Confirm destructive actions, disable duplicate submit while pending, and enforce idempotency on the server.

## 9. Open questions

| # | Question | Blocking? | Status |
|---|---|---|---|
| 1 | The Customer gets no in-app notification when Dony prices a request; they must open this page to see the price and its 7-day validity. Is that intended? | No | Open |
| 2 | The list shows at most the 50 newest requests and has no paging or filter. Is that enough? | No | Open |

## Completion checklist

- [x] Route, actor, module, priority, and mockup status are identified.
- [x] Element fields, actions, validation, and data ownership are documented.
- [x] Loading, empty, error, success and conflict states are documented.
- [x] Navigation and acceptance scenarios are explicit.
- [x] Responsive and accessibility requirements are documented in this screen.
