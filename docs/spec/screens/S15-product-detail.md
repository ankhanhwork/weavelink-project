# Screen Spec: S15 Product Detail

| Field | Value |
|---|---|
| Screen ID | `S15` |
| Screen name | Product Detail |
| Actor | Guest and authenticated user |
| Priority | Must (MVP) |
| Belongs to module | [MFG-04](../specs/spec-MFG-04.md) |
| Route | `/products/{product_id}` |
| Mockup image | img/S15-01-product-detail.png |
| Status | Resolved implementation specification |


## 1. Purpose

**Shown when:** The product detail shows a current Published Dony garment base, supported materials, colours, customization methods, capacity and safe images. It describes what Dony can manufacture to order; it is not a ready-made item or stock record. Hidden, Archived or inaccessible products return not found. All identifiers and permissions come from the server session; list filters are allowlisted and recoverable failures preserve entered values.

**The user leaves this screen when:** An authorized action in section 5 succeeds, the user follows a role-allowed global route, or they return to the validated originating route.

## 2. Mockup

![S15 product detail with AI Compare](img/S15-01-product-detail.png)

![S15 pinned comparison panel](img/S15-02-ai-comparison-pinned.png)

Written requirements take precedence over illustrative mockup content. Product names, counts, prices, material ratings and lead times in these images are sample content, not approved catalogue facts or delivery promises. The design-service action remains subject to MFG-05 release scope.

### Mockup deviations

- Hide the “Request design service” action in MVP; S24 is post-MVP.

## 3. Element inventory

| # | Element | Type | Content / data source | Required | Validation |
|---|---|---|---|---|---|
| 1 | Screen heading | Heading | Product Detail | Yes | Static route title. |
| 2 | Route | Navigation target | /products/{product_id} | Yes | Access checked on server. |
| 3 | product_id | Field / control | UUID path | As specified | product_id: UUID path; inaccessible/unpublished product returns 404. |
| 4 | name, SKU, category | Field / control | Read-only Dony product-base data. | As specified | Describes a configurable garment base, not a finished item in stock. |
| 5 | unit_price_vnd | Field / control | integer >=0 | As specified | unit_price_vnd: integer >=0; no client price edits. |
| 6 | sizes/colors/materials/capacity | Field / control | only currently supported options | As specified | sizes/colors/materials/capacity: only currently supported options; no checkout if Hidden/Archived. |
| 7 | API errors | Field / control | standard API error envelope | As specified | 400 malformed; 422 invalid fields; 409 stale/duplicate; 429 rate limit; 503 dependency failure |
| 8 | Customize | Action | Customer opens a design bound to current product_version; Guest/non-Customer authenticates with safe return_to. | Available when authorized | Destination: S20 or S05 |
| 9 | Request design service | Action | Customer opens DesignRequest form; Guest/non-Customer authenticates with safe return_to. | Available when authorized | Destination: S24 or S05 |
| 10 | Back to results | Action | Preserve catalog filters. | Available when authorized | Destination: S14 |
| 11 | Compare with AI | Action | Pin the current product as the starting context and open AI Copilot in compare mode; allow selecting up to 3 additional Published products from the same `branch` only. | Available when authorized | Destination: AI Copilot compare panel |
| 12 | AI Copilot compare panel | Component | Side-drawer or popup with AI-generated comparison table, material and print insights, and a verdict grounded in Product/MaterialProfile/PrintMethod. | Available when authorized | Must keep the current product as the context anchor |

### Pinned AI Compare extension (Should)

Compare with AI pins the current Published product as the comparison anchor and opens AI Copilot. Add 1-3 additional Published products from the same `branch` to reach the 2-4-product comparison set; keep the anchor pinned while this S15 comparison is active. Other branches are disabled. Product/MaterialProfile/PrintMethod supply the comparison table, technical follow-ups, print warnings and grounded verdict under [MFG-04 section 5.5](../specs/spec-MFG-04.md#55-ai-compare-and-advisory-f-prod-013--f-prod-014).

Guests may read results but must sign in through S05 before sending questions, using a safe `return_to` that restores the product/compare context. Keep only the latest five Q&A exchanges; do not treat the conversation as MFG-11 guest analytics. All colours of one product use the same MVP price table; other material/print surcharges retain BR-008. Missing evidence shows "Chưa đủ dữ liệu, Dony sẽ liên hệ trực tiếp." If a product becomes nonpublic, do not serve its stale facts as a current comparison.

## 4. States

**Loading, access, errors and retry:** Show a labelled Loading state while reads resolve. A missing or inaccessible route returns a safe 401/403/404 without disclosing protected records. Error states show the API code, message, field_errors and request_id while preserving safe input. Retry transient reads; retry a mutation only with the original idempotency key and identical payload. Preserve safe user input after recoverable failures.

| State | What the user sees | Trigger |
|---|---|---|
| Empty | Show a safe unavailable-product state with a link back to the catalog; do not expose unpublished data. | Screen has no eligible or matching record |
| Success | Refresh the committed Product Detail data and show the next action permitted by its lifecycle and actor. | Valid action commits |
| Conflict | The Product Detail data or lifecycle changed concurrently; reload authoritative state and do not replay a stale mutation. | Stale version, duplicate or invalid lifecycle transition |
| AI loading | Show labelled comparison/advisory progress without presenting an older response as current. | AI request pending |
| AI unavailable/error | Preserve safe query/selection state, show a recoverable error and keep ordinary catalogue/detail usable. | Webhook unconfigured or request fails |
| AI insufficient data | Show "Chưa đủ dữ liệu, Dony sẽ liên hệ trực tiếp." for unsupported conclusions. | Required grounding evidence missing |

## 5. Interactions and navigation

| # | Element | User action | System response | Goes to screen |
|---|---|---|---|---|
| 1 | Customize | Activate | Customer opens a design bound to current product_version; Guest/non-Customer authenticates with safe return_to. | S20 or S05 |
| 2 | Request design service | Activate | Customer opens DesignRequest form; Guest/non-Customer authenticates with safe return_to. | S24 or S05 |
| 3 | Back to results | Activate | Preserve catalog filters. | S14 |
| 4 | Compare with AI | Activate | Pin the current product as the comparison anchor and open AI Copilot compare mode; the user may add 1-3 more Published products from the same `branch`, while other branch items remain disabled. | AI Copilot compare panel |
| 5 | AI Copilot follow-up | Activate | When the comparison panel is open, guests may read the comparison but must login before free-form questions. Chat stays scoped to the active compare set and the last 5 Q&A exchanges. | S15 or login flow |

Portal: Guest and authenticated user. Route: /products/{product_id}. Back preserves the originating route and filters. 

## 6. Screen-level rules

| Rule ID | Rule | Source |
|---|---|---|
| SR-001 | Check access and ownership on the server; never trust submitted customer, company, role, price, stage or provider status. Apply the documented 401/403/404 behavior and field rules. | Project baseline |
| SR-002 | IDs are UUIDs; timestamps are UTC and displayed in Asia/Ho_Chi_Minh; money and quantities are integers. Mutations use expected versions and idempotency keys where specified. | Project baseline |
| SR-003 | Apply the owning module's lifecycle and validation rules; preserve immutable submitted snapshots and design versions. | Project baseline |
| SR-004 | Use documented project assumptions; do not invent factual company, author, client-approval or course identifiers. | Project baseline |

### Acceptance scenarios

1. Published product detail shows supported options and integer VND price from server.
2. Hidden/Archived/inaccessible product id returns 404; no checkout action is offered.

3. S15 remains pinned when adding 1-3 same-branch products; cross-branch/fifth selections are blocked and Published state is rechecked.
4. Guests can read results; questions require login with restored context, and follow-ups stay grounded in the active products and latest five exchanges.
5. Missing material/print evidence uses the fixed fallback; changing colour does not alter the MVP price table and a comparison does not create a quote or delivery commitment.

## 7. Linked requirements

| FR ID (from the module spec) | What this screen does for it |
|---|---|
| MFG-04/F-PROD-002 | **View Catalog** — Return a product detail and options for a canonical product UUID; nonpublic products return 404. |
| MFG-04/F-PROD-013 (FR-018..020, FR-022..025) | Same-branch comparison, guest view/login-gated follow-up and grounded technical answers. |

## 8. Responsive and accessibility notes

Support 360px through desktop; stack columns and use labelled horizontal-scroll tables on narrow screens. Controls are keyboard-operable with visible focus, logical headings, associated form labels, and aria-live status/error announcements. Text contrast is at least 4.5:1 (large text 3:1); pointer targets are at least 24px. Preserve user-entered data after recoverable failures. Confirm destructive actions, disable duplicate submit while pending, and enforce idempotency on the server.

## 9. Open questions

| # | Question | Blocking? | Status |
|---|---|---|---|
| 1 | AI workflow contract and conversation storage | No | Resolved in MFG-04 section 5.5; provider/model and endpoint configuration remain Plan choices. |


## Owner decision 2026-11-23 — catalogue restructure

Applies MFG-04 section 5.6; where this differs from text above, this section applies.

- Selection order: material → colour → print method → logo position → sizes and quantities (MFG-04 5.6.3–5.6.4). Changing the material clears a colour it does not offer, with a message; print methods that fail a condition are hidden and the reason is shown when a selected method becomes invalid.
- The price table follows the selected material: tier base + material surcharge, MOQ and maximum per order; above the maximum the page shows "Contact Dony for a quote". The reference-price note is always shown. No lead time is displayed.
- A size chart for the product (audience, unit, measurements) is shown when available.
- Pinned AI Compare uses the product's compare group.

## Owner decision 2026-11-23 — product page review 2

Where this differs from the text above, including the restructure section, this section applies.

- The image gallery follows the selected material and colour; each style × material × colour variant has its own image when available (product_variant_images), otherwise the product image is shown.
- Below the purchase area the page shows product detail sections (description, material, size chart, printing, ordering notes). When the customer scrolls past the purchase area, a sticky summary bar shows the product, selected options, price and the main actions.
- "Compare" opens the catalog in compare mode with this product already selected (/catalog#compare=<product_id>); the product stays pinned as the Copilot context on this page.
- The breadcrumb follows Home / Catalog / category / product; search applies as the customer types (no Search, Apply or View product buttons).

## Completion checklist

- [x] Route, actor, module, priority, and mockup status are identified.
- [x] Element fields, actions, validation, and data ownership are documented.
- [x] Loading, empty, forbidden, error, retry, success, and conflict states are documented.
- [x] Navigation and acceptance scenarios are explicit.
- [x] Responsive and accessibility requirements are documented in this screen.
- [x] MFG-04 AI integration contract and conversation handling are defined; provider/model and endpoint configuration remain Plan choices.
