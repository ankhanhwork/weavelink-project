# Screen Spec: S53 Sales Product List

| Field | Value |
|---|---|
| Screen ID | `S53` |
| Screen name | Sales Product List |
| Actor | Sales |
| Priority | Should (DBIZ3 extension) |
| Belongs to module | [MFG-04](../specs/spec-MFG-04.md) |
| Route | `/consultant/products?q=&category=&sort=&page=&page_size=`; detail `/consultant/products/{id}?from={list url}#basics\|pricing\|options\|print\|images` |
| Mockup image | img/S53-01-sales-products.png |
| Status | New screen spec 2026-12-22 (spec-sync step 2), written from the current website; spec sync 2 (2026-12-22, Claude for Long): S16 list layout and read-only product detail |


## 1. Purpose

**Shown when:** A Sales user (or a Sales Admin) opens "Product" from the staff menu. The page uses the S16 list layout limited to Published products, so Sales can answer customers about bases, minimums, prices, fabrics and print options. Opening a row shows the product read-only in the S18 sections. Nothing can be edited (MFG-04 FR-028, US-12).

**The user leaves this screen when:** They follow "Back to products" or the staff menu.

## 2. Mockup

![S53 Sales product list](img/S53-01-sales-products.png)

Screenshot of the live website at 1440 × 900 with synthetic demo data, captured 2026-12-22 (spec-sync step 3), before the list took the S16 layout and before the detail page existed; the image is out of date. Written requirements take precedence.

## 3. Element inventory

### 3.1 Product list (`/consultant/products`)

| # | Element | Type | Content / data source | Required | Validation |
|---|---|---|---|---|---|
| 1 | Heading | Heading | Breadcrumb "Catalog / Products", heading "Products", text "Look up published products, prices and options when advising customers." | Yes | — |
| 2 | Search | Search input | "Search by name or SKU" | No | At most 100 characters; applied after 0.4 s. |
| 3 | Category | Select | "All categories" + categories of Published products | No | Applied at once. |
| 4 | Sort | Select | Last updated (default), Name, Base price, Date added | No | Allowlisted (`name`, `unit_price_vnd`, `created_at`); other values 400. |
| 5 | Clear filters | Link | `/consultant/products` | No | — |
| 6 | Products table | Table (cards on small screens) | Count and the label "Published"; Product (cover thumbnail, name, SKU), Category, "From price · catalog (VND)" with tier and material parts, Per order capacity, MOQ, Status | Yes | Published only. The cover is the first front photo (white first) or the first product image; images Staff cannot read are skipped. Clicking a row opens the detail with `from` = current list URL. |
| 7 | Pagination | Table footer | Page size 10 / 20 / 50 / 100, page links | Yes | `page` ≥ 1; `page_size` 1–100. |

There are no status tabs, Version or Last updated columns, row menu, archive note, Create product or Categories links.

### 3.2 Product detail (`/consultant/products/{id}`)

| # | Element | Type | Content / data source | Required | Validation |
|---|---|---|---|---|---|
| 8 | Heading | Heading | "Catalog / Products", product name with the status badge "Published", SKU; "Back to products" (returns to the `from` list URL when it is a `/consultant/products` URL) | Yes | Only Published products; anything else returns not found. |
| 9 | Section tabs | Tabs | Basics, Pricing, Sizes colours fabrics, Printing, Images; the open tab is kept in the URL hash | Yes | — |
| 10 | Basics | Facts | Category, Sub-category, Branch, Garment subtype, Audience, Collar style, Sleeve style, Industries, Description, Curated keywords | Yes | Content in the selected staff language: English copy when present, else the Vietnamese value (MFG-04 BR-021). |
| 11 | Pricing | Facts and table | MOQ, per-order capacity; "Customer price per garment (VND)" by fabric and quantity tier (tier price + fabric surcharge, excluding printing) | Yes | No unit cost is shown. |
| 12 | Sizes, colours, fabrics | Chips | Sizes; colours per fabric with swatches | Yes | — |
| 13 | Printing | Tables and canvas | Print methods, sides and surcharges; garment surface by size (mm); no-print zones drawn on the calibrated photo (the style's standard exclusions when none are drawn), view only | Yes | The drawing canvas only pans; no shape can be added or changed. |
| 14 | Images | Tiles | Photos by fabric, colour and side, or the product images | Yes | Images are served only when they belong to a Published product. |
| 15 | Catalog preview and Summary | Side panel | Cover, name, SKU, category, "From" price; MOQ / capacity, sizes, colours, materials | Yes | — |

No production settings and no save, publish, hide, archive or delete action exist.

## 4. States

| State | What the user sees | Trigger |
|---|---|---|
| Loading | "Loading product…" (detail) | Read pending |
| Empty | "No products match the filters." | No row |
| Not found | "Product not found." with Retry and "Back to products" | Product not Published or unknown |
| Error | Alert with the server message | 403 or read failed |
| Access denied | "Access denied. Sales access is required." | Signed-in staff without the Sales or Sales Admin role |
| Signed out | Redirect to S08 with `return_to=/consultant/products` | No staff session |

## 5. Interactions and navigation

| # | Element | User action | System response | Goes to screen |
|---|---|---|---|---|
| 1 | Search, category, sort, page | Activate | Reload the list; URL updated. | S53 |
| 2 | Row | Activate | Open the read-only detail with `from`. | S53 detail |
| 3 | Section tab | Activate | Show the section; URL hash updated. | S53 detail |
| 4 | Back to products | Activate | Return to the list with its filters. | S53 |

## 6. Screen-level rules

| Rule ID | Rule | Source |
|---|---|---|
| SR-001 | Check access and ownership on the server; never trust submitted customer, role, price, stage or status values. Apply the documented 401/403/404 behavior and field rules. | Project baseline |
| SR-002 | IDs are UUIDs; timestamps are UTC and displayed in Asia/Ho_Chi_Minh; money and quantities are integers. Mutations use expected versions and idempotency keys where specified. | Project baseline |
| SR-003 | Sales or Sales Admin may read; no edit action exists. Unit cost and production settings stay with Sales Admin (S18). | MFG-04 FR-028 |
| SR-004 | The list, detail and images return Published products only; a Draft, Hidden or Archived product returns 404. | MFG-04 FR-028 |

### Acceptance scenarios

1. A Sales user sees only Published products, can search, filter by category, sort and page, and has no status tabs or edit control.
2. Opening a product shows Basics, Pricing, Sizes colours fabrics, Printing and Images read-only, without unit cost or production settings.
3. Opening a Hidden product's detail URL or one of its images returns not found.
4. A Customer session cannot open the page.

## 7. Linked requirements

| FR ID (from the module spec) | What this screen does for it |
|---|---|
| MFG-04/FR-028 | Read-only Published product list and product detail for Sales. |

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
