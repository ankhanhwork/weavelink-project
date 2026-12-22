# Screen Spec: S25 Design Gallery

| Field | Value |
|---|---|
| Screen ID | `S25` |
| Screen name | Design Gallery |
| Actor | Customer owner |
| Priority | Must (MVP) for Saved; Could for Requested |
| Belongs to module | [MFG-05](../specs/spec-MFG-05.md) |
| Route | `/designs?tab=saved\|requested&product_id=&status=&page=&page_size=` (`/designs` defaults to Saved) |
| Status | Resolved implementation specification; synced with the website 2026-12-22 |


## 1. Purpose

**Shown when:** A signed-in Customer opens "My designs" from the storefront header. Two tabs: **Saved** — "Your own designs, and finished designs Dony made for you"; **Requested** — "Work you asked Dony to design". Each design keeps every saved version; orders keep the exact version they used.

**The user leaves this screen when:** They open a design in S20, order it (S30), open a request (S26), start a new design from the catalogue (S14), or follow the header.

## 2. Mockup

![S25 screen mockup](img/S25-01-design-gallery.png)

The image is historical; the live page adds a header band, filters and the card/table layout switch.

## 3. Element inventory

| # | Element | Type | Content / data source | Required | Validation |
|---|---|---|---|---|---|
| 1 | Header band | Heading | Breadcrumb "My account › My designs", "My designs", "New design" → S14 | Yes | — |
| 2 | Tabs | Tabs | Saved / Requested with counts | Yes | `tab` allowlisted. |
| 3 | Filters | Selects | Product ("All products", the Customer's products); Status — Saved: Ready to order, Product updated, Not available to order; Requested: Submitted, Under review, Fee proposed, Approved, Assigned, In progress, Delivered, Cancelled, Rejected; "Clear filters" | No | Allowlisted values (422 otherwise). |
| 4 | Layout | Toggle | Card view / Table view | No | — |
| 5 | Saved design card / row | Card or row | Preview (loads when visible; "Preview coming soon"), product, fabric · colour, print, version, updated time, provenance ("Your design" / "Designed by Dony"), status note, actions "Design" (S20) and "Order" (S30) | Yes | Notes: "Product updated · open to re-save" (own design on an older product version), "Product updated · contact Dony" (Dony design), "Not available to order" (product not on sale). |
| 6 | Requested card / row | Card or row | Request code, product, status, submitted time, "Open →" | Yes | — |
| 7 | Pagination | Footer | Page size 10 / 20 / 50 (Saved) | Conditional | — |

## 4. States

| State | What the user sees | Trigger |
|---|---|---|
| Loading | "Loading your designs…" | Request pending |
| Empty Saved | "No saved designs yet" "Pick a garment in the catalog and start your first design." with "Browse catalog" | No design |
| Empty Requested | "Ask Dony to design for you from a product page." | No request |
| No match | "No matching saved designs" / "No matching requests" "Try a different product or status." | Filters |
| Error / expired | Message with Retry or "Sign in again" | Error / 401 |

## 5. Interactions and navigation

| # | Element | User action | System response | Goes to screen |
|---|---|---|---|---|
| 1 | Design | Activate | Open the design in the editor. | S20 |
| 2 | Order | Activate | Open the order form (only when orderable). | S30 |
| 3 | Open request | Activate | Navigate. | S26 |
| 4 | New design / Browse catalog | Activate | Navigate. | S14 |

## 6. Screen-level rules

| Rule ID | Rule | Source |
|---|---|---|
| SR-001 | Check access and ownership on the server; never trust submitted customer, role, price, stage or status values. Apply the documented 401/403/404 behavior and field rules. | Project baseline |
| SR-002 | IDs are UUIDs; timestamps are UTC and displayed in Asia/Ho_Chi_Minh; money and quantities are integers. Mutations use expected versions and idempotency keys where specified. | Project baseline |
| SR-003 | Only the owner's designs and requests are listed; private Drafts and CRM data are never shown. | MFG-05 FR-004 |
| SR-004 | A self-design on an older product version must be re-saved before ordering; a Dony design stays orderable unless the product is off sale (shows "contact Dony"). | MFG-05 BR-015 |

### Acceptance scenarios

1. Filtering Saved by "Product updated" lists only designs saved on an older product version.
2. A Dony-delivered design appears in Saved with "Designed by Dony".
3. Switching to Table view shows the same rows; the choice does not change the URL filters.

## 7. Linked requirements

| FR ID (from the module spec) | What this screen does for it |
|---|---|
| MFG-05/FR-004 | Saved / Requested gallery. |
| MFG-05/BR-015 | Product-updated notes. |
| MFG-06/FR-001 | Order entry from a saved design. |

## 8. Responsive and accessibility notes

Support 360px through desktop with labelled tabs, keyboard-operable cards/actions, visible focus, image alternatives, 4.5:1 contrast, 24px targets and aria-live states. Announce disabled Requested availability and distinguish lifecycle badges with text. Preserve tab/filters after recoverable errors.

## 9. Confirmed decisions

S25 holds both list states (Saved / Requested); S26 is the separate detail screen.


## Owner decision 2026-11-23 — My designs review

Where this differs from the text above, this section applies.

- One record per design; its saved versions live inside the design (S20 Versions tab), not as separate rows.
- Saved and Requested tabs offer the same two views, cards and table, with the choice kept for this browser.
- Clicking a card or row opens the design's detail screen: the editor (S20) for the customer's own designs, the request detail (S26) for requests. There are no separate View, Edit, Versions or ••• actions.
- The only button on a saved design is **Order**, which opens S30 (/orders/new?design_id=…). When the design was saved on an older product version, Order is replaced by "Product updated · open to re-save".
- Lists use the shared table footer: rows per page where supported, "x–y of N" and numbered pages with the current page highlighted.
## 9. Open questions

| # | Question | Blocking? | Status |
|---|---|---|---|
| 1 | None. | No | Resolved |

