# Screen Spec: S16 Product List (Sales Admin)

| Field | Value |
|---|---|
| Screen ID | `S16` |
| Screen name | Product List (Sales Admin) |
| Actor | Sales Admin (Sales has the read-only list S53) |
| Priority | Should (MVP) |
| Belongs to module | [MFG-04](../specs/spec-MFG-04.md) |
| Route | `/admin/products?status=&q=&category=&sort=&page=&page_size=` |
| Mockup image | img/S16-01-admin-products.png |
| Status | Resolved implementation specification; synced with the website 2026-12-22; spec sync 2 (2026-12-22, Claude for Long): cover images, Sales view |


## 1. Purpose

**Shown when:** A Sales Admin opens Products from the staff menu (Catalog). The page lists every product in every status so the Sales Admin can find, open, publish, hide, archive or delete products. Filters live in the query string.

**The user leaves this screen when:** They create a product (S17), open a product (S18), open Categories (S52) or follow the staff menu.

## 2. Mockup

![S16 screen mockup](img/S16-01-admin-products.png)

Screenshot of the live website at 1440 × 900 with synthetic demo data, captured 2026-12-22 (spec-sync step 3). Written requirements take precedence.

## 3. Element inventory

| # | Element | Type | Content / data source | Required | Validation |
|---|---|---|---|---|---|
| 1 | Heading | Heading | Breadcrumb "Catalog / Products", heading "Products", text "Manage your configurable garment bases." | Yes | — |
| 2 | Categories / Create product | Links | "Categories" → S52; "Create product" → S17 with `from` = current list URL | Yes | — |
| 3 | Status tabs | Tabs | All, Draft, Published, Hidden, Archived, with counts | Yes | Switch in place; URL updated. |
| 4 | Search | Search input | "Search by name or SKU" | No | At most 100 characters; applied after 0.4 s. |
| 5 | Category | Select | "All categories" + categories | No | Applied at once. |
| 6 | Sort | Select | Last updated (default), Name, Base price, … | No | Allowlisted. |
| 7 | Clear filters | Link | `/admin/products` | No | — |
| 8 | Products table | Table (cards on small screens) | Product (cover thumbnail, name, SKU), Category, "From price · catalog (VND)" with tier and material parts, Status badge, Version, Updated (Asia/Ho_Chi_Minh) | Yes | Clicking a row opens S18. The cover is the first front photo (white first), else the first product image, returned with the list; images Staff cannot read are skipped. |
| 9 | Row menu (•••) | Menu | Open product; Published → Hide, Archive; Hidden → Publish, Archive; Draft → Publish, Delete; other statuses show a disabled Delete with "Only unused, never published draft products can be permanently deleted." | Yes | Every action asks for confirmation and sends `expected_version` and an idempotency key. |
| 10 | Pagination | Table footer | Page size 10 / 20 / 50 / 100, page links | Yes | — |
| 11 | Note | Text | "Archiving a product preserves its history. Hard delete is only available for draft products that have never been published and are not used in any orders." | Yes | — |

## 4. States

| State | What the user sees | Trigger |
|---|---|---|
| Loading | "Loading products…" | Request pending |
| Empty | "No products match the filters." with Clear filters and Create product | No row |
| Error | Alert "{code}: {message}" | Request or action failed |
| Conflict | Version conflict message; reload the list | 409 `VERSION_CONFLICT` |

## 5. Interactions and navigation

| # | Element | User action | System response | Goes to screen |
|---|---|---|---|---|
| 1 | Tabs, search, category, sort, page | Activate | Reload the list; URL updated. | S16 |
| 2 | Row / Open product | Activate | Navigate with `from`. | S18 |
| 3 | Publish / Hide / Archive / Delete | Confirm | Change status (Publish checks the S17 checklist on the server); Archive is permanent; Delete only a never-published unused Draft. | S16 |
| 4 | Create product | Activate | Navigate. | S17 |
| 5 | Categories | Activate | Navigate. | S52 |

## 6. Screen-level rules

| Rule ID | Rule | Source |
|---|---|---|
| SR-001 | Check access and ownership on the server; never trust submitted customer, role, price, stage or status values. Apply the documented 401/403/404 behavior and field rules. | Project baseline |
| SR-002 | IDs are UUIDs; timestamps are UTC and displayed in Asia/Ho_Chi_Minh; money and quantities are integers. Mutations use expected versions and idempotency keys where specified. | Project baseline |
| SR-003 | Only Sales Admin may open this page and change product status; Sales gets 403 and uses S53, the same list limited to Published products with a read-only detail. | MFG-04 FR-004..FR-011 |

### Acceptance scenarios

1. Each status tab lists only products in that status; search and category filters keep the URL.
2. Hide removes a Published product from S14 at once; Archive asks for confirmation and cannot be undone.
3. Delete is offered only for never-published, unused Drafts.
4. A stale version returns 409 and the list reloads.

## 7. Linked requirements

| FR ID (from the module spec) | What this screen does for it |
|---|---|
| MFG-04/FR-004..FR-011 | Staff product list, lifecycle actions and versioned updates. |

## 8. Responsive and accessibility notes

Support 360px through desktop; stack columns and use labelled horizontal-scroll tables on narrow screens. Controls are keyboard-operable with visible focus, logical headings, associated form labels, and aria-live status/error announcements. Text contrast is at least 4.5:1 (large text 3:1); pointer targets are at least 24px. Preserve user-entered data after recoverable failures. Confirm destructive actions, disable duplicate submit while pending, and enforce idempotency on the server.

## 9. Open questions

| # | Question | Blocking? | Status |
|---|---|---|---|
| 1 | No unresolved screen behavior questions remain; routes, fields, permissions, and defaults are resolved in this specification and its linked module requirements. | No | Resolved |

## Completion checklist

- [x] Route, actor, module, priority, and mockup status are identified.
- [x] Element fields, actions, validation, and data ownership are documented.
- [x] Loading, empty, forbidden, error, retry, success, and conflict states are documented.
- [x] Navigation and acceptance scenarios are explicit.
- [x] Responsive and accessibility requirements are documented in this screen.
- [x] No unresolved screen-level decisions remain.
