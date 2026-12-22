# Spec Document: Product Catalog

| Field | Value |
| --- | --- |
| Module ID | `MFG-04` |
| Module name | Product Catalog |
| Spec version | v1.6 (synced with website 2026-12-22; spec sync 2, 2026-12-22, Claude for Long: bilingual product content, Sales product detail, print area to the hem, Home minimum 10); owner answers 2026-12-22 (C-01, C-07) |
| Author (team member) | Group B |
| Date | 2026-09-27 |
| Status | Final Group B demo specification; client operating approval not claimed |
| Approved by (Client role) | Client approved, 2026-09-30 |
| DBIZ2 source | Repository baseline [`function-list.md` §IV MFG-04](../docs/function-list.md): `F-PROD-001` .. `F-PROD-011`; `UC-G01`, `UC-G02`, `UC-C24` .. `UC-C27`; S01, S14, S15, S16, S17, S18, S20, S19. |

---

## 1. Purpose and scope (mandatory)

Provide public discovery of Dony's Published configurable garment bases, the public Home (S01) and Contact (S03) pages, and Dony-scoped catalog, category and design-rule administration. Dony is a made-to-order garment factory: catalogue entries describe garment types, supported materials, colours, print or embroidery methods, price rules and production constraints. They are not finished garments held in stock or available for immediate delivery. MVP priority (see [MVP scope](../../prd.md)): catalog browsing/detail is Must; keyword search, Product Finder, AI Compare, AI advisory and product administration (S16–S18) are Should; the design-rules editor (S19) is Could.

**In scope:** Home storytelling page (S01) and Contact page (S03); browse/search/detail in the "showroom" catalogue; keyword search with a suggestion panel over Published products (Product Finder); Dony AI chat (compare, product advice, shopping policies) for signed-in Customers; create/edit/archive; publish/hide; configure supported options, garment surfaces, no-print zones and finite per-order capacity; manage catalogue categories (`/admin/products/categories`); read-only product list for Sales (`/consultant/products`).

**Removed:** the About Dony page was removed by the owner on 2026-12-20 and is no longer part of the screen catalogue (owner answers 2026-12-22, C-01); `/about` redirects to `/` and the menu no longer shows About.

**Out of scope:** design creation is MFG-05; checkout/order is MFG-06; capacity is a validation limit, not inventory reservation. Standalone AI-written product copy remains outside this module. Policy retrieval applies to approved public Dony sources.

## 2. Actors (mandatory)

| Actor | Role in this module | Where it comes from |
| --- | --- | --- |
| Guest/Member | Browses/searches Published products; after login uses Dony AI to compare products and ask advisory, policy and follow-up questions | MFG-04 resolved contract; UC-G01/UC-G02 |
| Sales Admin | Manages Dony's configurable garment bases, categories and design rules | MFG-04 role boundary |
| Sales | Views a read-only list of Published products | MFG-04 role boundary |
| System | Validates assets, versions and visibility; maintains the search index and the keyword synonym set | MFG-04 function contract |

## 3. User scenarios and acceptance criteria (mandatory)

### US-1 (Must): View product catalog

Valid page/filter returns only Dony's Published configurable garment bases with integer-VND quote inputs and accurate pagination; empty data returns an empty list. The UI does not claim that a finished item is in stock or ready to ship.

**Acceptance criteria**

1. **Given** `/catalog`, **when** it loads, **then** Published garment styles are shown on a clothes rack ("showroom"), one card per style; a shared colour switch (White / Navy / Black) changes every card's photo; the card shows the "From" price at the MOQ and the lowest price a larger order reaches.
2. **Given** the filter panel, **when** any filter (category tile, sub-category, industry, gender, material, print method, size, colour, price range) changes, **then** results reload in place without a page navigation; price applies when the field is left or Enter is pressed. Category tiles show no product count.
3. **Given** a style card, **when** it is opened, **then** S15 shows the product with SKU, sizes, a 360° turntable of 24 photos (downloaded only when the shopper asks to turn it), material → colour selection and a quantity that can be typed or dragged across the price tiers.
4. **Given** a quantity above `max_units_per_order` on S15, **when** it is entered, **then** the page shows "The maximum is 499 pieces per order." with a "Contact Dony for a quote" link to `/contact`, and the price table shows "500+ · Contact Dony for a quote".

### US-2 (Should): Search products

Search accepts a trimmed keyword up to 100 characters plus allowlisted category/size/color/material/price filters; invalid range/sort returns 422/400 without broadening the query. How a keyword is matched against product data, and how suggestions are presented while typing, are specified in US-8 and sections 5.3–5.4.

### US-3 (Should): Add product

Sales Admin creates a Draft with validated fields/assets and idempotency. Duplicate SKU anywhere in Dony's single catalogue conflicts; incomplete Draft is allowed. MOQ below 10, a maximum outside 1–10000 or a MOQ above the maximum returns 422. If an optional unit cost is entered, any tier price below the 30%-margin floor returns 422 with "Every tier must be at least … VND to keep a 30% margin on the unit cost."

### US-4 (Should): Update product info

Dony product-base updates use allowlisted fields and expected version. Any update increases the product version. Rule-affecting changes lazily invalidate unconsumed quotes during checkout without editing quote records directly; submitted order snapshots remain unchanged.

### US-5 (Should): Delete product

Archive is a soft, terminal deletion. Repeating archive succeeds; public visibility ends immediately while historical references remain. A Draft product that has never been published can be hard deleted permanently.

### US-6 (Should): Publish / unpublish product

Publish requires all mandatory data and safe image; hide uses an explicit target state. Archived records never transition.

### US-7 (Should): Manage product catalog

S16, S17, S18, S20, S19 expose permission-derived actions and optimistic concurrency. Product/design rule changes increment version. The product editor groups fields into the tabs Basics, Pricing, Sizes/colours/fabrics, Printing, Images and Production; S19 opens the same editor on the Printing tab.

### US-8 (Should): Find products with everyday keywords

A buyer who does not know Dony's catalogue wording can still reach the right product base. The search accepts Vietnamese written without diacritics (`ao so mi`), shortened or partial wording (`so mi`, `polo`, `kaki`), the two combined (`polo den`, `somi trang`), joined words without spaces (`aothun`) and single-character typing mistakes (`polp`). While the buyer types, a suggestion panel shows matching Published products with the information needed to judge them, and the system states which product attributes it recognised in the query. Every keyword in the query must be satisfied by the product; the system never widens the query to return unrelated products.

**Acceptance criteria**

1. **Given** the search field is focused and empty, **when** the panel opens, **then** it shows at most four featured Published products, each with image, name, colour, material, SKU and price, and no scrolling is required.
2. **Given** a keyword is entered, **when** matches exist, **then** the panel shows at most ten Published products ranked by relevance, displays four at a time with in-panel scrolling, and states the total number of matching products.
3. **Given** a keyword written without diacritics, shortened, joined or containing one wrong character, **when** it corresponds to a catalogue term, **then** the matching products are returned with the same ranking rules as the fully written keyword.
4. **Given** a multi-keyword query, **when** one keyword has no match in a product, **then** that product is excluded.
5. **Given** the query matches nothing, **when** the panel renders, **then** it states that no product matched, offers a corrected term only when a catalogue term is within one edit of the typed term, otherwise offers popular keywords, and offers the design-service route only when that deferred service is enabled; it never lists unrelated products.
6. **Given** a category scope is selected in the search field, **when** the query runs, **then** only products of that category are considered and the scope is shown in the field.
7. **Given** products that are Draft, Hidden or Archived, **when** any query runs, **then** they never appear in suggestions or results, even when their SKU is typed in full.

### US-9 (Should): Compare product bases with AI

On S14 and S15, a signed-in Customer selects 2–3 current Published products inside the Dony AI chat. The first choice limits search to its compare group, such as T-shirts or polos. S15 starts with the current product selected. Show the type, selected products, and side-by-side price tiers, material facts, print options, and order limits. Ground the verdict in the customer's stated needs and available facts. A guest who opens Dony AI sees "Sign in to use Dony AI." with a sign-in link that returns to the current screen; every chat action, including compare, returns 401 `AUTHENTICATION_REQUIRED` without a Customer session.

### US-10 (Should): Ask for product advisory

The same chat handles comparison, product questions and shopping-policy questions in one conversation; the server classifies each free-text question (product, compare, policy, outside scope). Product advice is grounded in Published catalogue evidence and returns four candidates by default and eight maximum. Conversations are stored per Customer account, so they follow the account across devices; a Customer can start a new conversation and reopen earlier ones. After an answer the chat may show suggested follow-up questions.

Policy answers use approved Dony sources retrieved by the AI workflow (narrative passages from Pinecone, structured records such as Google Sheets) when policy retrieval is enabled; otherwise, or when the workflow cannot supply a verified answer, the chat replies "Verified policy information is unavailable for this question. Please contact Dony." Cite the sources used and say when evidence is missing or contradictory. Validate message length before calling AI. Classify free text into product, comparison, policy, or outside scope. An unrelated message gets a short refusal. On the fourth consecutive unrelated turn, show Dony's verified public phone and email. A relevant turn resets the count. Keep the latest five exchanges as context.

### US-11 (Should): Manage catalogue categories

1. **Given** a Sales Admin on `/admin/products/categories`, **when** the page loads, **then** it lists top-level categories and sub-categories with code, Vietnamese and English names, sort order, compare group, price key and the number of non-archived products.
2. **Given** a new category, **when** saved, **then** a sub-category must have a top-level parent and a configured compare group, and a top-level category has no compare group; violations return 422 `INVALID_CATEGORY`, and an existing code returns 409 `DUPLICATE_CATEGORY`.
3. Codes stay fixed and categories are never deleted, because products, model photos and print rules refer to them.

### US-12 (Should): View products as Sales

1. **Given** a Sales user (or a Sales Admin), **when** `/consultant/products` opens, **then** it shows the S16 list layout limited to Published products: search by name or SKU, category filter, sort, page size and pages, with the cover image, category and "From" price, and no status tabs, row menu or edit action.
2. **Given** that list, **when** the Sales user opens a product, **then** `/consultant/products/{id}` shows the product read-only in the S18 sections Basics, Pricing, Sizes colours fabrics, Printing (options, garment surface by size, no-print zones) and Images, without unit cost, production settings or any save, publish, hide or archive action. A product that is not Published returns not found; product images are served only when they belong to a Published product.

### Edge cases

- A query longer than the accepted length is rejected with 422 rather than silently truncated; the entered value is preserved.
- An empty or whitespace-only query returns the featured-product panel, not an error.
- A query that matches nothing returns an empty result set with a stated reason; the system never substitutes popular products as if they were matches.
- Unknown or unsupported scope, filter or sort values are rejected; the query is never broadened to compensate.
- A product that becomes Hidden or Archived becomes ineligible for search in the same commit; any stale physical index entry is suppressed before serving.
- Foreign/missing/nonpublic product UUID returns 404 for the relevant actor.
- Unsafe or oversized image is rejected before reference persistence.
- Quantity beyond `max_units_per_order` returns 422 `CAPACITY_EXCEEDED`; S15/S30 offer "Contact Dony for a quote" (link to S03) for larger volumes (section 5.6.2).
- Hidden or Archived product bases cannot start new design/order/payment work.

## 4. Flows (mandatory)

### 4.1 Usage flow

```mermaid
flowchart LR
  Guest --> Catalog[S14 Catalog]
  Catalog --> Search[Filter/search]
  Search --> Detail[S15 Detail]
  Detail --> Design[Start design]
  Admin[Sales Admin] --> Manage[S16 Manage]
  Manage --> Draft[S17 Create Draft]
  Manage --> Edit[S18 Edit]
  Edit --> Rules[S19 Rules/capacity]
  Rules --> Publish[Publish or hide]
```

### 4.2 Sequence for the main flow

# UC-G01: View product catalog — SD-01: Browse Product Catalog (Guest)

```mermaid
sequenceDiagram
    actor Guest
    participant ProductUI
    participant ProductController
    participant ProductService
    participant ProductCatalogDatabase

    Guest->>ProductUI: access website
    ProductUI->>ProductController: request product catalog
    ProductController->>ProductService: get product list
    ProductService->>ProductCatalogDatabase: retrieve products
    ProductCatalogDatabase-->>ProductService: product list
    ProductService-->>ProductController: return products
    ProductController-->>ProductUI: send catalog data
    ProductUI-->>Guest: display product catalog
```

# UC-G02: Search products — SD-04 – Search and View Product Detail

```mermaid
sequenceDiagram
    actor Customer
    participant ProductUI
    participant ProductController
    participant ProductService
    participant ProductCatalogDatabase

    Customer->>ProductUI: enter search keyword
    ProductUI->>ProductController: submit query
    ProductController->>ProductService: search product
    ProductService->>ProductCatalogDatabase: retrieve product information
    ProductCatalogDatabase-->>ProductService: search result
    alt [Product not found]
        ProductService-->>ProductController: empty result
        ProductController-->>ProductUI: empty result
        ProductUI-->>Customer: display "No product found"
    else [Product found]
        ProductService-->>ProductController: product list
        ProductController-->>ProductUI: product list
        ProductUI-->>Customer: display product list
        Customer->>ProductUI: select product
        ProductUI->>ProductController: request product detail
        ProductController->>ProductService: get product detail
        ProductService->>ProductCatalogDatabase: retrieve product detail
        ProductCatalogDatabase-->>ProductService: product detail
        ProductService-->>ProductController: return detail
        ProductController-->>ProductUI: send product detail
        ProductUI-->>Customer: display product detail
    end
```

### 4.3 Sequence for keyword suggestions (F-PROD-012)

```mermaid
sequenceDiagram
    actor Buyer
    participant SearchUI as S14 Search field
    participant ProductController
    participant SearchService
    participant SearchIndex as Product search index

    Buyer->>SearchUI: focus search field
    SearchUI->>ProductController: request featured suggestions
    ProductController->>SearchService: featured(scope)
    SearchService->>SearchIndex: read Published products by popularity
    SearchIndex-->>SearchService: top products
    SearchService-->>SearchUI: up to 4 products
    SearchUI-->>Buyer: show featured panel

    Buyer->>SearchUI: type keywords
    SearchUI->>ProductController: suggest(query, scope)
    ProductController->>SearchService: normalise, expand synonyms, score
    SearchService->>SearchIndex: match tokens over Published products only
    SearchIndex-->>SearchService: candidates with field scores
    SearchService-->>ProductController: ranked products, recognised attributes
    ProductController-->>SearchUI: up to 10 products + match reasons
    alt No product matches
        SearchUI-->>Buyer: empty state, corrected term or popular keywords
    else Matches found
        SearchUI-->>Buyer: 4 visible rows, scroll for the rest
        Buyer->>SearchUI: open a suggestion
        SearchUI->>ProductController: request product detail (S15)
    end
```

## 5. Functional requirements (mandatory)

### 5.1 Functional requirements

| FR ID | DBIZ2 Subfunction ID | Requirement (system MUST ...) | Actor | Priority |
| --- | --- | --- | --- | --- |
| FR-001 | F-PROD-001 | Return a paginated grid of Dony's Published configurable garment bases using allowlisted category and sort values, with public Home/Catalog/Contact navigation. S01 is a bilingual storytelling Home page (scroll-pinned chapters, 360°/3D garment, studio, work carousel, reviews). S03 `/contact` is read-only: Google map pinned to Dony's place, call and Zalo buttons, email, social links and "what to prepare"; it has no form. The phone, address and email on Home, Contact and the footer come from System configuration (MFG-12, S49), with built-in fallback values when it cannot be read; other contact content is fixed page content. `/about` redirects to `/`. | Guest/Member | Must |
| FR-002 | F-PROD-002 | Return a product detail and options for a canonical product UUID; nonpublic products return 404. | Guest/Member | Must |
| FR-003 | F-PROD-003 | Search using bounded keywords and allowlisted filters without broadening invalid queries. | Guest/Member | Should |
| FR-004 | F-PROD-004 | Show management actions only for Dony Sales Admins. | Sales Admin | Should |
| FR-005 | F-PROD-005 | Render product creation form and upload constraints. | Sales Admin | Should |
| FR-006 | F-PROD-006 | Save a validated Draft product with idempotency and Dony-scoped SKU uniqueness. | Sales Admin | Should |
| FR-007 | F-PROD-007 | Render an authorized product edit model with current version. | Sales Admin | Should |
| FR-008 | F-PROD-008 | Update allowlisted product fields atomically with expected-version checks. | Sales Admin | Should |
| FR-009 | F-PROD-009 | Require explicit confirmation before archiving a product. | Sales Admin | Should |
| FR-010 | F-PROD-010 | Soft-archive a product while retaining historical references, or hard-delete if it is a Draft that has never been published. | Sales Admin | Should |
| FR-011 | F-PROD-011 | Change product visibility to an explicitly requested valid state. | Sales Admin | Should |
| FR-012 | F-PROD-012 | Match a natural keyword query against Published products using diacritic-insensitive, partial, joined and single-edit tolerant matching over an allowlisted set of product fields. | Guest/Member | Should |
| FR-013 | F-PROD-012 | Return an empty-query suggestion payload of at most four featured Published products with image, name, colour, material, SKU and price. | Guest/Member | Should |
| FR-014 | F-PROD-012 | Return at most ten ranked suggestions for a non-empty query, with the total match count and the same product fields as FR-013. | Guest/Member | Should |
| FR-015 | F-PROD-012 | Return the product attributes recognised in the query (colour, category, material, feature) as match reasons, derived only from catalogue data and the versioned synonym set. | Guest/Member | Should |
| FR-016 | F-PROD-012 | Restrict a query to one category when a scope is supplied, rejecting any scope value outside the allowlist. | Guest/Member | Should |
| FR-017 | F-PROD-012 | Keep the search index consistent with product visibility and version: index on publish, refresh on version increase, remove on hide/archive. | System | Should |
| FR-018 | F-PROD-013 | Allow a signed-in Customer to pick 2-3 Published products of the same compare group in the S14/S15 Dony AI chat and open a comparison table with pricing by quantity tier, material attributes, pros/cons, and a consolidated verdict. | Member | Should |
| FR-019 | F-PROD-013 | Filter the in-chat picker to the first selected garment type and reject mixed types again on the server. | Guest/Member | Should |
| FR-020 | F-PROD-013 / F-PROD-014 | Require a Customer session for every Dony AI action (compare, advisory, policy, history); show guests a sign-in prompt with a safe `return_to` to the current screen. | Guest/Member | Should |
| FR-021 | F-PROD-014 | Support free-form advisory mode without requiring product pre-selection or compare mode by extracting intent from the Published catalog and limiting candidate suggestions to 4 by default and 8 maximum before generating a response. | Guest/Member | Should |
| FR-022 | F-PROD-013 / F-PROD-014 | When a follow-up question is asked during a comparison and matches one of five technical criteria (breathability / sweat management, wash durability, wrinkle resistance, abrasion resistance, or suitable print method), answer directly from the corresponding field on the products being compared, not from general knowledge. | Guest/Member | Should |
| FR-023 | F-PROD-013 / F-PROD-014 | When the question concerns print suitability or multi-colour/fine-detail execution, compare `PrintMethod` data against the target product `material_label`, and if the selected method is unsuitable, warn the user and suggest a replacement method. | Guest/Member | Should |
| FR-024 | F-PROD-013 / F-PROD-014 | Reuse the existing `capacity` / MOQ fields from `Product` to answer feasibility questions about quantities and timing without introducing a new factory-capacity-by-month concept. | Guest/Member | Should |
| FR-025 | F-PROD-013 / F-PROD-014 | Ground every AI conclusion (price, material, durability, printing, etc.) in `MaterialProfile`, `PrintMethod`, and `Product` data; if required data is missing, return the fixed fallback: "Chưa đủ dữ liệu, Dony sẽ liên hệ trực tiếp." | System | Should |
| FR-026 | F-PROD-015 (DBIZ3 extension) | Store Dony AI conversations per Customer account, list them, start a new conversation and reopen an earlier one; return suggested follow-up questions. | Member | Should |
| FR-027 | F-PROD-016 (DBIZ3 extension) | Let a Sales Admin create and edit catalogue categories and sub-categories (names, sort order, compare group, price key) without deleting them. | Sales Admin | Should |
| FR-028 | F-PROD-017 (DBIZ3 extension) | Show Sales a read-only paginated list of Published products and a read-only detail of each Published product (no unit cost, production settings or edit actions). | Sales | Should |

### 5.1.1 Field-level input / output contract

Each comma-separated item below is a named field. `Optional` means the field may be omitted; any condition that changes requiredness is stated in the validation column. This table is the authoritative contract used by the acceptance scenarios and screen specifications.

| FR ID | Input field | Type | Required | Output field | Type | Notes / validation |
| --- | --- | --- | --- | --- | --- | --- |
| FR-001 | q, cat, sub, industry, audience, print, size, color, material, min/max price, sort, page, page_size | Allowlisted values / integers | Optional | Published style cards, facets, category tree, industries, suggestions | Paginated object | page >=1; size 1-100; unknown category/sub-category/industry 422; sort ∈ relevance, name, created_at, price low→high, price high→low |
| FR-002 | product UUID | UUID | Yes | product detail/options | Object | Nonpublic product 404 |
| FR-003 | keyword, filters, price range, page | String / allowlisted values | Optional | search results | Paginated object | Keyword <=100; invalid values rejected |
| FR-004 | authenticated Dony Sales Admin session | Session | Yes | S16 management list/actions | View model | Non-Dony-admin access prohibited |
| FR-005 | authorized session | Session | Yes | S17 creation model | View model | Includes upload constraints |
| FR-006 | name, SKU, base unit price, volume tiers, per-garment option surcharges, MOQ, attributes, capacity, image UUIDs, optional `english` copy (name ≤120, description ≤10000, keywords ≤2000, sub_type ≤120, collar_style ≤60, sleeve_style ≤60 characters), key | Fields / integer / arrays / object / key | Yes (`english` optional) | Draft UUID/version and normalized price model | Object | Unknown `english` keys or over-long values 422 (`english.{field}`); VND values are nonnegative integers; 1..10 tiers; first tier starts at the product MOQ; subsequent lower bounds strictly increase; capacity 1..10000; MOQ is explicit and <= capacity; invalid fields 422; duplicate SKU 409 |
| FR-007 | Dony product UUID / Sales Admin session | UUID / session | Yes | S18 edit model/version | View model | Foreign product inaccessible |
| FR-008 | allowlisted changes, expected version | Values / integer | Yes | updated product/version | Object | Atomic; stale 409; relevant quote invalidation |
| FR-009 | Dony product UUID/version | UUID / integer | Yes | confirmation/impact model | View model | Explicit confirmation |
| FR-010 | product UUID, confirmation, version | UUID / boolean / integer | Yes | archived product or 204 No Content | Object or None | Soft archive; hard delete if Draft; repeated success |
| FR-011 | product UUID, target state, version | UUID / enum / integer | Yes | visibility state | Object | Archived is terminal |
| FR-012 | q | String | Optional | ranked product list | Array | Trimmed 1..100 characters; longer input 422; empty input routes to FR-013 |
| FR-013 | scope (optional) | Allowlisted category | Optional | featured products | Array, max 4 | Published only; ordered by server-owned popularity, not by price |
| FR-014 | q, scope, limit | String / enum / integer | Optional | suggestions, total_matches | Array (max 10) + integer | Client cannot raise the cap; total_matches counts all matches, not the returned page |
| FR-015 | q | String | Optional | match_reasons | Array of {type, label} | type ∈ colour, category, material, feature; label comes from catalogue values |
| FR-016 | scope | Allowlisted category | Optional | filtered result set | Array | Unknown value 422; never falls back to all categories |
| FR-017 | product_id, version, status | UUID / integer / enum | Yes | index entry state | Object | Search eligibility changes atomically with visibility/version; stale index entries must never be served |
| FR-018 | compare_selection, compare_group, product_ids | Array of UUIDs / enum / strings | Yes (2-3 products) | comparison view model | Object | Products must share the same garment type |
| FR-019 | compare_group, compare_selection | Enum / array | Yes | UI state | Object | Other garment types are excluded from the picker |
| FR-020 | session, compare_context, question, return_to | Session / object / string / string | Yes | chat response or 401 | Object | No Customer session: 401 `AUTHENTICATION_REQUIRED` ("Sign in to use Dony AI.") |
| FR-021 | intent_query, catalog_context | String / object | Yes | advisory candidate list + response | Object | Candidate count defaults to 4 and caps at 8 |
| FR-022 | follow_up_question, active_compare_set | String / array | Yes | direct answer | String | Must answer against selected products only; no generic answer |
| FR-023 | print_question, selected_material_label, print_method | String / string / string | Yes | method recommendation | Object | Warn if selected method is incompatible with `material_label` and propose alt |
| FR-024 | quantity_request, product, time_horizon | String / object / string | Optional | feasibility response | String | Uses `capacity` / MOQ from Product; no new factory-capacity field |
| FR-025 | compare_data, product_data, material_data, print_data | Object / arrays | Yes | AI verdict / response | Object | Must ground in Product + MaterialProfile + PrintMethod; if data incomplete use fallback text |
| FR-026 | mode (`new_conversation`, `suggest`), conversation_id | Enum / UUID | Optional | conversation_id, exchanges, conversations, suggestions | Object | Customer session only; history uses the latest five exchanges as context |
| FR-027 | code, parent_code, name_vi, name_en, sort_order, compare_group, price_key | Strings / integer | Yes | saved category | Object | Sales Admin only; 409 `DUPLICATE_CATEGORY`; 422 `INVALID_CATEGORY`; no delete |
| FR-028 | list: q, category, sort, page, page_size; detail: product UUID | String / string / enum / integers / UUID | Optional (UUID for detail) | list: products (name, sku, category, min_order_quantity, max_units_per_order, price_from with tier and material parts, cover_asset_id), total, categories; detail: status, product (content in the selected language, tiers, sizes, colours per fabric, print options, print areas, no-print shapes, images), photos | Paginated object / object | Sales or Sales Admin; Published only (other status 404); q at most 100 characters; sort ∈ name, unit_price_vnd, created_at; page_size 1–100 (default 20); unknown query keys 400; images readable only when they belong to a Published product |

### 5.2 Business rules

| Rule ID | Rule | Why it exists |
| --- | --- | --- |
| BR-001 | SKU is unique across Dony's single product catalogue; canonical public route uses globally unique UUID. Buyers do not own separate product catalogues. | Avoid duplicate Dony catalog entries without implying multi-tenant product ownership. |
| BR-002 | Base prices and surcharges are nonnegative integer VND; capacity is integer 1-10000; `min_order_quantity` is an integer 10..capacity. The Dony reference price list (section 5.6.2) sets MOQ 10 and capacity 499 for every product; Staff may adjust both per product. | Keep pricing and production quantities bounded and deterministic. |
| BR-003 | Publish requires name, SKU, volume_pricing_tiers, category, safe image, sizes, colors, materials and capacity. | Prevent incomplete public products. |
| BR-004 | Images are PNG/JPEG/WebP, actual MIME checked/scanned, <=10 MiB each and <=5/request. | Protect users and storage. |
| BR-005 | Lifecycle is Draft → Published ↔ Hidden → Archived; archive is terminal. Drafts can be hard deleted. | Make visibility transitions explicit and allow cleanup of mistakes. |
| BR-006 | Rule/product changes increase product version, lazily invalidating unsubmitted quotes at checkout; submitted orders retain immutable snapshots. | Preserve current quotes and historical order values securely without cross-module side effects. |
| BR-007 | The product editor owns sizes, colors, materials, print methods, surcharges and capacity; S19 (Printing tab) owns the calibrated garment surface per size and side and the no-print zones (buttons, zips, pockets) drawn on the calibrated photo. Printable zones come from the calibrated photos and frames and are versioned with the product. Since 2026-12-22 (owner request; migration `20261222231000_print_area_to_hem`) the print area of each of the 12 Published products reaches close to the hem, and each side has a stored "Print boundary" outline traced on the photos and kept inside the smallest size: artwork must stay inside it (on the garment body; MFG-05 BR-016). The outline is saved with the product version but is not shown or edited in S19; earlier product versions keep their own areas and shapes. 3D model preview is an MFG-05 feature for the styles with a model. | Define supported customization scope. |
| BR-008 | An order's aggregate garment quantity is the sum across all sizes. Select exactly one volume tier using that aggregate; its unit price applies to every garment in the order (not marginal/progressive pricing). Each selected `option_surcharge_vnd` is per garment and is multiplied by that garment quantity. Merchandise subtotal sums all size/option combinations; shipping, tax and design fee are separate lines. MOQ validation is against aggregate quantity, not each size. | Make mixed-size quotes deterministic and prevent tier/surcharge ambiguity. |
| BR-009 | Only current `Published` products are eligible for search; a visibility change removes or restores eligibility immediately. Stale physical index entries are suppressed before serving, even if index maintenance is asynchronous. | Keep non-public catalogue data out of discovery (aligned with BR-005). |
| BR-010 | Relevance never overrides a hard constraint: category scope, allowlisted filters and price bounds constrain eligible matches server-side before counts and result limits are calculated. MOQ and per-order capacity remain order validation rules; discovery does not assume an order quantity. | Ranking is a presentation order, not an authorisation or validation rule. |
| BR-011 | The keyword synonym set is server-owned and versioned; every published change records `synonym_set_version` and is validated against the search test set before release. | An uncontrolled synonym edit can silently break search quality. |
| BR-012 | Search results and suggestions read current catalogue data; the index stores `product_version` so a stale entry can be detected and refreshed. | Prevent showing outdated names, materials or prices. |
| BR-013 | Search never generates product wording; match reasons and highlighted text are derived from stored catalogue values and the synonym set only. | Avoid fabricated product claims in a made-to-order context. |
| BR-014 | AI Copilot may read only Published products; it must not analyze or display Draft, Hidden, or Archived items. | Prevent AI from reasoning over non-public catalog data or stale product states. |
| BR-015 | Comparison is only allowed among products of the same garment type; a single compare session supports at most 3 products. | Preserve meaningful comparison scope and align with product grouping rules. |
| BR-016 | Colours are variants of one product, not separate Product records; all colours on one product share the same price table. Which colours are offered depends on the selected material (section 5.6.3). | Keep color variation simple and consistent with the price model. |
| BR-017 | AI conversation context is limited to the most recent 5 Q&A exchanges in a sliding window to control token growth. | Bound conversational memory and keep the feature responsive. |
| BR-018 | When a product has an optional unit cost, every tier price must keep at least a 30% margin on price (floor rounded up to 1,000 VND) (owner decision 2026-12-16). | Prevent loss-making price tiers. |
| BR-019 | Dony AI is available only to signed-in Customers; guests can browse and search but cannot chat or compare with AI. | Tie AI use and history to an account and bound AI cost. |
| BR-020 | Catalogue category codes are fixed and categories are not deleted; a sub-category always has one compare group. | Products, photos, print rules and comparison depend on them. |
| BR-021 | Product content is bilingual (2026-12-22). The stored product fields are the Vietnamese content; an optional English copy of name, description, keywords, garment subtype, collar style and sleeve style is saved with each product version (S17/S18 "Product content language"), and each material may hold an English label, weave, pros and cons. When English is selected, S14, S15, S24, Product Finder and the Sales product detail show the English copy and the English category, sub-category, industry and material names, falling back to the Vietnamese value when no English text exists; print-method names and print-rule messages follow the selected language. Search also indexes the English name and keywords. | One catalogue serves both storefront languages without separate products. |

### 5.3 Keyword matching model (F-PROD-012)

**Normalisation.** Both the query and the indexed text are lowercased, stripped of Vietnamese diacritics (`đ` → `d`) and split on non-alphanumeric characters. Each product keeps an accented and an unaccented copy of its indexed text, so `trang` and `trắng` reach the same products.

**Indexed fields and weights.** Matching runs over an allowlisted set of product fields. No free-text field outside this list is indexed.

| Field | Weight | Content |
| --- | --- | --- |
| `sku` | 12 | SKU with and without separators |
| `name` | 9 | Stored product name and its English copy (BR-021), if present |
| `category` | 7 | Stored category label and existing translations, if present |
| `keywords` | 6 | Curated trade terms and use cases for the product, and the English keywords copy (BR-021), if present |
| `colour` | 6 | Supported colour names |
| `material` | 5 | Fabric and composition |
| `subcategory` | 7 | Sub-category label (section 5.6.1) |
| `industry` | 6 | Industry / use labels linked to the product |
| `audience` | 5 | Nam / Nữ / Unisex |
| `style` | 5 | Collar and sleeve style |
| `size` | 4 | Supported size labels |

**Match types.** Typo tolerance is limited to one insertion, deletion or substitution (edit distance <=1) on an unknown token of at least four characters; two-edit tolerance is excluded to keep US-8 and FR-012 consistent with the supplied proposal. For each query token the highest-scoring match across fields is taken; the field weight is multiplied by the factor below.

| Match type | Factor | Example |
| --- | --- | --- |
| Whole token equal | 1.00 | `polo` → Polo |
| Token is the start of an indexed word | 0.86 | `phan` → `phản`, `so` → `sơ` |
| Token inside an indexed word | 0.62 | `mi` → `sơ mi` |
| Token equals an indexed phrase written without spaces | 0.58 | `somi` → `sơ mi`, `aothun` → `áo thun` |
| One character wrong, token ≥ 4 characters | 0.50 | `polp` → `polo` |

**Rules that govern matching.**

1. **All recognised tokens must match (AND).** `polo den` returns only polo products that also offer black; a product missing either token is excluded. A token that matches no indexed word, synonym or single-edit correction anywhere in the catalogue is *unrecognised*: it is dropped from matching and returned as `ignored_terms`, and the panel states "Ignored: …" (section 5.6.6). A query whose tokens are all unrecognised is a no-match.
2. **No spelling correction for known terms.** If the token already exists as an indexed word anywhere in the catalogue, the typo rule is skipped for that token. Without this rule `polo` is treated as a misspelling of `poly` in a fabric name and unrelated products enter the result set.
3. **Synonym expansion is one level and versioned.** A token may expand to catalogue terms (`somi`/`sm` → `sơ mi`; `bh` → `bảo hộ`; `pq` → `phản quang`; `mu` → `nón`; `white` → `trắng`). Expansions never widen the AND rule: an expanded token still has to match. Alternatives are OR within that token; every word in a multiword expansion must match the same product. Different original query tokens remain AND.
4. **Ranking.** Let `R` be the sum of per-token scores and `P` be the server-owned curated popularity score normalized to 0..1. Product score = `R × (1 + 0.10 × P)`, so popularity can add at most 10% of relevance. An exact full SKU match is ranked first. Remaining ties are broken by popularity score, then by name. Popularity is a static, versioned server configuration for Published products and popular keywords; it is not derived from query, click or view telemetry, and has no administration screen in this release.
5. **Caps.** The suggestion payload returns at most ten products; the full result page uses the module's normal pagination. The client cannot raise either cap.
6. **Scope and filters.** A category scope and the allowlisted S14 filters are applied as hard constraints before counts, pagination and suggestion limits; an invalid filter value is rejected with 422 (malformed input or unsupported sort: 400). Counts, featured products and suggestions use the same active constraints as the grid.

### 5.4 Suggestion panel states and content (F-PROD-012)

| State | Trigger | What the panel shows |
| --- | --- | --- |
| Featured | Field focused, query empty | Header with the number of Published products, a row of popular keywords, recent searches from the current session, then **up to four** featured products, sized so no scrolling is needed |
| Results | Query has at least one match | Header with the query, the total match count and a notice that the list scrolls; recognised-attribute chips; up to **ten** products in a viewport **four rows** tall; footer link to the full result page |
| No match | Query has no match | Statement that nothing matched, a corrected term when one is within a single edit of a catalogue term, otherwise popular keywords, plus the design-service route only when that deferred service is enabled |
| Rejected input | Query longer than the accepted length, or invalid scope/filter | Field-level error; the entered value is preserved and no query is run |

**Row content (identical in both product states):** product image, product name with the matched part highlighted, secondary name line if already stored, colour swatches with colour names (a colour that matched the query is listed first and emphasised), material, SKU and price, plus minimum order quantity.

**Same-screen boundary.** The suggestion panel is attached to the existing S14 catalogue search input. A filled query does not create a Product Finder page, new route or replacement heading/layout. Keep the catalogue grid and filters behind the expanded panel.

**Interaction requirements.** Arrow keys move the active row and scroll it into view; Enter opens the active suggestion (S15) or runs the full search when no row is active; Escape closes the panel; a clear control empties the field. The active row is distinguished by background colour, not by border alone. Suggestions are requested 250 ms after the latest input, and the panel renders within 150 ms of the response.

**Viewport rule.** Keep four visible product rows out of at most ten suggestions, with an explicit total count, visible scrollbar, list-edge fade and keyboard scrolling. This does not change the normal paginated grid.


**Consistency with the existing catalogue.** F-PROD-012 is a Should extension; F-PROD-003 remains the Must paginated search. When enabled, both use the same matching rules and active category/size/colour/material/price constraints; full results default to relevance, while an explicit existing allowlisted sort changes presentation only. A suggestion total counts all eligible matches before the ten-row cap. An empty query applies the same constraints to featured products. Search and suggestions require no login and introduce no new analytics collection.

**Current-data and UI boundary.** Publication/version changes must affect public search eligibility in the same commit; an asynchronous physical index must verify current visibility/version and suppress stale entries until refreshed. A delayed response for a previous query/filter must not replace the current panel. Selecting a product rechecks Published status through [S15](../screens/S15-product-detail.md). Prices use current MFG-04 merchandise pricing as catalogue information, not a quote; MOQ and per-order capacity are validated later. The optional design-service link follows [S24](../screens/S24-design-service-request.md) and its authentication/release rules; hiding that deferred route must not prevent ordinary search. Recent searches stay in the current browser session, are cleared with that session, and are not sent to MFG-11.

### 5.5 AI Compare and advisory (F-PROD-013 / F-PROD-014)

Product Finder remains F-PROD-012 with FR-012..017. AI Compare uses F-PROD-013 and UC-G04; advisory uses F-PROD-014 and UC-G05. FR-018..026 add the new requirements without renumbering existing IDs; these are new DBIZ3 identifiers, not asserted DBIZ2 mappings. FR-025 is a mandatory grounding constraint when this Should extension is enabled, not an independent Must AI release target.

Recheck current Published visibility and same-type selection at the application boundary before serving comparison data; disabled UI controls alone are insufficient. Ground conclusions in Product, MaterialProfile and PrintMethod. A Product may offer multiple materials: use the relevant supported material and its matching profile, and do not apply one profile's claims to every option. Unavailable profiles use the fixed fallback. Colours are variants of one product and share the same price table in MVP; colour selection adds no surcharge. Other existing material/print surcharges and aggregate quantity tiers remain governed by BR-008. Display catalogue prices and assumptions, not a confirmed quote.

The five technical follow-up criteria are answered from the corresponding fields of the active comparison set. For multi-colour/fine-detail printing, check material compatibility and warn about an unsuitable method, suggesting a supported alternative only when evidenced. Existing MOQ/per-order capacity can establish quantity limits; they cannot establish factory availability or promise a delivery date without supporting product data. This feature does not change MFG-10 throughput/scheduling policy.

The backend calls the external AI workflow service over synchronous HTTPS using a versioned JSON request/response contract. A request identifies compare or advisory mode, carries the user's question when present, only the required allowlisted Published Product/MaterialProfile/PrintMethod facts and product IDs/versions, and the latest five Q&A exchanges. The workflow has no direct database access. Its response uses a fixed schema containing the answer, candidate product IDs when applicable, and evidence references to supplied product fields; the backend validates the schema, evidence and current Published status before returning it. Provider/model and endpoint credentials are Plan/runtime configuration; credentials remain backend-only. Use a 15-second timeout, no automatic retry, and a safe recoverable error on timeout or dependency failure; do not expose raw provider errors or log prompts/responses. Keep conversations server-side per Customer account (several conversations per account, each with its selection and exchanges); send only the latest five exchanges to the workflow. A shared request budget and at most two concurrent AI calls bound cost; when the budget is used up the chat returns a recoverable "unavailable" error. Four consecutive outside-scope questions add Dony's phone and email to the refusal. MFG-11's existing authenticated-only evidence boundary remains unchanged.


### 5.6 Catalogue structure, reference pricing, materials and print compatibility (owner decision 2026-11-23)

This section records the owner-approved restructure of the Dony catalogue. Where it differs from earlier text in this spec, this section applies. Source data: dongphuc.dony.vn (price list "giá tham khảo 2025", product and fabric pages, read 2026-11-23) and DONY_B2B_Catalog_Database_Design_Spec.md. Details and full tables: `docs/build/catalog-pricing-proposal.md`.

#### 5.6.1 Categories and industries

- Six level-1 categories: CAT01 Áo thun & Polo, CAT02 Áo sơ mi, CAT03 Áo khoác, CAT06 Đồng phục bảo hộ, CAT07 Đồng phục thể thao, CAT08 Mũ nón & Phụ kiện. CAT04 Quần and CAT05 Váy/Đầm/Vest are out of scope; protective trousers stay in CAT06.
- Each product belongs to exactly one level-2 sub-category; the level-1 category is derived from it.
- Industries (công ty, công sở, ngân hàng, học sinh, spa, nhà hàng, khách sạn, cafe, team building, công nhân, bảo vệ) are filters and landing collections, not categories. A product may belong to several industries without duplicating its record.
- Catalogue, filters and search use the same Published product set and the same category tree.

#### 5.6.2 Reference price list

- Pricing keeps BR-008: one volume tier by aggregate quantity + per-garment material surcharge + per-garment print surcharge.
- Tier base price = the low end of Dony's published range for the category. Materials have a price grade: Phổ thông (+0), Tiêu chuẩn, Cao cấp. The Cao cấp surcharge is the smallest high–low gap across the category's tiers rounded down to 5,000 VND; Tiêu chuẩn is half of it rounded down to 5,000 VND, so no displayed price exceeds Dony's published high end.
- MOQ: 10 for every product, so B2C Individual buyers can place small orders. `max_units_per_order` = 499 for every product. Above that the product shows "Contact Dony for a quote" instead of a price (Owner decision 2026-12-16; replaces MOQ 30/50/500 and headwear maximum 999).
- Volume tiers: 10–49, 50–99, 100–299, 300–499. The 10–49 price is the former first-tier price +15%; 50–99 is 95%, 100–299 is 90% and 300–499 is 85% of the 10–49 price. All are rounded to 1,000 VND (Owner decision 2026-12-16). Staff edit MOQ, capacity and tiers per product on the Staff product editor; the first tier must start at the MOQ.
- Polo uses the T-shirt table; protective trousers temporarily use Dony's trousers table (to be confirmed by Dony); sportswear and aprons stay Draft until Dony publishes prices.
- Every price table carries the note: reference prices from the Dony 2025 price list, excluding printing; prices vary by material, technique and quantity; Dony confirms the official quote. Lead times are not displayed or promised.

#### 5.6.3 Materials and colours

- The material library follows Dony's fabric pages (about 35 fabrics). Each material stores code, name, family, composition percentages, weave, GSM, price grade, scores 1–5 (breathability, wash durability, wrinkle resistance, abrasion resistance, stretch, shape retention), pros, cons, suited industries and seasons, swatch image and status (active / needs_confirmation / inactive). Values not yet confirmed by Dony are marked needs_confirmation.
- Reflective tape is a product option of protective wear, not a body fabric.
- Each material has its own colour library: name, internal code, supplier code, preview HEX (not a production standard), colour group, light/dark background flag, status. A product offers only the colours mapped to it for each material.
- Colour assortment (2026-12-21/22): the eight-colour expansion (migration `20261221175232`) was withdrawn by the owner and migration `20261221175944` restored White, Black and Navy on every Published product, each change as a new product version with earlier snapshots kept. The fabric colour library keeps Grey, Burgundy, Royal blue, Green and Orange for every material with status needs_confirmation; Sales Admin may map them to a product.
- Selection order on S15, S20 and S30: material → colour → print method → logo position → sizes and quantities. Changing the material clears a colour that the new material does not offer, with a message. Colour never changes the price.

#### 5.6.4 Print methods by material

- Methods: DTG, screen print, heat-transfer vinyl, sublimation, machine embroidery (DTF pending Dony confirmation).
- Each method stores rules: minimum cotton %, minimum polyester %, light-background only, maximum colours, gradient support, recommended quantity range. Dony reference: DTG cotton ≥ 80%, unlimited colours, gradients, from 1; screen print up to 8 colours, gradients by halftone (workshop confirms), from about 50; vinyl up to 5 colour layers, no gradients, about 1–50; sublimation polyester ≥ 65% on light backgrounds, unlimited colours, gradients, from 1; embroidery up to 15 thread colours, gradients by colour-changing thread (workshop confirms), from about 10. Limits widened by owner decision 2026-11-25 following public vendor practice; prices unchanged.
- Sales Admin may record per-material overrides (allowed / not allowed, with reason) and enables methods per product with position, size and surcharge.
- A method is offered only when all four conditions hold: the product enables it; the material meets the composition rules and is not overridden as not allowed; the selected colour is allowed (light-only methods need a light colour); the artwork does not exceed the colour limit or need unsupported gradients. A quantity outside the recommended range only shows a warning. The server re-checks all four conditions when creating a quote.

#### 5.6.5 Compare groups

- Only products that can replace each other are compared. Each sub-category has exactly one compare group; groups are not derived from level-1 categories.
- Groups: Áo đồng phục (T-shirts, polos, shirts, sports tops); Áo khoác (all jackets, windbreakers, protective jackets); Áo & gile bảo hộ; Quần bảo hộ; Bộ bảo hộ (sets, coveralls); Đồ thể thao (sports trousers, sets, gym wear); Mũ nón; Tạp dề. Headwear is never compared with aprons.
- Each group has its own criteria list sent to the AI workflow. The first selected product sets the group; cards of other groups are disabled with the reason "Only compare within: <group>"; a group with one Published product shows no compare checkbox. The server rechecks group, Published status and version.
- Advisory may suggest products from several groups; "Compare these" accepts only one group and Copilot says so when the suggestions span groups.

#### 5.6.6 Search and advisory additions

- Indexed fields add sub-category, industry, audience, style and size (section 5.3 table). Unrecognised tokens are ignored and reported; if nothing matches, the panel shows popular keywords as labelled alternatives (never as matches).
- The synonym set adds industry, gender and English–Vietnamese garment terms.
- Advisory first extracts intent (industry, season/environment, priority criteria, quantity, budget) from the question, then selects candidates from Published products using that intent and material data; it returns the requested candidate count or states why fewer qualify.

#### 5.6.7 Review 2 additions (owner decision 2026-11-23)

- Sportswear uses the T-shirt reference price list; aprons use the headwear reference price list (MOQ and maximum now follow 5.6.2: 10 and 499). Both are synthetic classroom values awaiting Dony confirmation.
- Every in-scope sub-category has at least one Published product. Trousers and sets (protective trousers, protective sets, coveralls, sports trousers, sports sets) are out of scope and are not listed.
- The Copilot shows only questions and answers, restores the previous conversation once, and uses one fixed sentence when data is insufficient (S14).
- Catalog sort options: Best match, Default (A–Z), Newest, price low to high and price high to low, based on the displayed "From" price (S14).
- Variant images are kept per product × material × colour; until an image exists, the product image is used (S15).


### Production fields used by MFG-10 Batch

The Production tab of the product editor holds the fields below; a product with `merge_enabled` ("Enable flexible production terms"), a production type key and a saved capacity profile can be offered for Batch production. MFG-10 v5.1 owns how they are used. After MFG-10 activation, Sales Admin maintains `merge_enabled` per product and an inclusive `small_order_max_quantity` for eligible flexible quotes. A disabled product has no flexible option. When enabled, the threshold must be an integer between the product MOQ and its existing per-order capacity; quantity is aggregated across sizes. These fields do not change ordinary MOQ, volume pricing or order quantity bounds. Product/rule edits use the existing expected-version check, invalidate unsubmitted quotes and preserve submitted commercial snapshots.

Sales Admin also enters `daily_output_capacity` as a positive integer garments per Monday–Friday working day for a saved production-type/material capacity profile. Same-profile products share the profile rather than multiplying factory capacity by SKU. This throughput is different from existing per-order capacity and small-order quantity threshold. An absent/zero/invalid profile cannot produce a flexible quote or feasible scheduling estimate; show the missing configuration and reject invalid writes with 422. Capacity edits increment the profile/version and require revalidation of unstarted proposed/approved allocations, without rewriting accepted customer price or maximum due date. Started assignments retain their audit snapshot. MFG-10 calculates quantities, required workdays and residual scheduled slots; Admin reviews separate decoration and approves actual production.

Maintain a production-type identity for matching garments of the same type and the selected material identity; MFG-10 matches the shared sewing stage using these identities, not print/embroidery method or artwork. Decoration remains per-order work. The product edit contract accepts merge_enabled, inclusive small_order_max_quantity, production-type/material profile linkage and its positive daily_output_capacity after feature activation; require both expected product and profile versions for a joint update. Disabled products may omit the flexible settings; enabling requires valid threshold and saved capacity profile. Keep type/material identities canonical rather than comparing free-form labels. Expose the merge fields through [S19 Product Design Rules](../screens/S19-product-design-rules.md), reached from S18; MFG-10 owns recommendation, benefit and human approval rules. This extension remains outside standard-order MVP and adds no data-file changes.

### Analytics evidence integration (MFG-11)

For the Should analytics extension, S15 contributes a validated `product_viewed` interaction only when an eligible product detail is actually displayed to an authenticated Customer, excluding guest activity, prefetch/catalog impressions and staff previews. Product-entry identity and explicit links to new design intents follow MFG-11 5.3; an entry that never starts a design remains in the product-entry denominator. Preserve product ID and source time/version according to [MFG-11 section 5.4](spec-MFG-11.md#54-event-evidence-and-instrumentation). Analytics keeps historical hidden/archived product references independently of public Published-only catalog access. The confirmed first release collects no guest analytics and performs no guest-to-login linking, fingerprinting or guessed customer links. Public catalog access remains available; login starts eligible tracking only from authenticated displays onward, never from replayed guest views. Catalog browsing remains usable when analytics is unavailable.

## 6. Key entities (mandatory)

| Entity | Attributes (from Input/Output fields) | Relationships |
| --- | --- | --- |
| Product | id, name, sku, description, category, branch, sub_type, material_label, available_colors, volume_pricing_tiers, options, design_rules, capacity, images, status, version | Dony-owned configurable garment base; Dony-wide unique SKU; immutable ordered snapshot; tiers must have at least one entry starting at quantity 1. It is not finished-goods inventory. `branch` groups products into `Đồng phục` or `Đồ bảo hộ lao động`; `sub_type` refines the branch, and `material_label` is the exact join key to `MaterialProfile`. Material-specific grounding applies to the selected supported option; existing multi-material product options remain valid. |
| Asset | id, owner_user_id or Dony ownership, MIME, scan status, storage key | Private; customer artwork requires ownership, while Dony catalogue assets require staff authorization; served by expiring URL. |
| ProductVersion | product_id, version, rule/price snapshot | Quotes reference current version |
| ProductSearchIndex | product_id, product_version, indexed_text (accented and unaccented), field weights, curated popularity score, updated_at | Logical derived search projection of current Published product data, not a mandated physical table. Popularity comes from a separate static, versioned server configuration, not query/click/view telemetry. Visibility/version checks suppress stale entries before serving; publish/edit/hide/archive update search eligibility atomically. Physical indexing is a Plan decision |
| SearchSynonymSet | version, entries (input terms → catalogue terms), updated_by, updated_at | Server-owned and versioned; referenced by every suggestion response so a result can be reproduced |
| ChatMessage | question, answer, action?, out_of_scope flag | Stored as entries of the conversation's `exchanges` array; the latest five are sent as context. |
| ChatSession | conversation_id, user_id, selection (product UUIDs), exchanges, version, updated_at | Stored as `catalog_account_conversations`; one Customer account may own several conversations; there are no guest conversations. |
| CatalogCategory | code, parent_code, name_vi, name_en, sort_order, compare_group, price_key | Two-level category tree; sub-categories map to one compare group. |
| PrintMethod | name, multicolor_support, fine_detail_support, compatible_materials[], incompatible_materials[], notes | Used to validate whether a requested print method fits a product's material; consult `material_label` and `Product` when generating recommendations. |
| MaterialProfile | material_label (key), durability, breathability, wash_durability, wrinkle_resistance, abrasion_resistance, stain_resistance, suited_occupations[], suited_seasons[], pros[], cons[], printable_methods[] | Provides the technical grounding for AI comparison, pricing context, and print suitability; must align exactly with Product.material_label. |

## 7. Screens involved

| Screen ID | Screen name | Priority | Screen Spec file |
| --- | --- | --- | --- |
| S01 | Home storytelling page and catalog entry | Must | `screens/S01-home-page.md` |
| S03 | Contact | Should | `screens/S03-contact.md` |
| S14 | Product catalog, Product Finder, AI Compare and advisory | Must (search/Finder/AI: Should) | `screens/S14-product-catalog.md` |
| S15 | Product detail, design entry and pinned AI Compare | Must (AI: Should) | `screens/S15-product-detail.md` |
| S16 | Product management | Should | `screens/S16-admin-products.md` |
| S17 | Product creation | Should | `screens/S17-product-create.md` |
| S18 | Product edit/archive | Should | `screens/S18-product-edit.md` |
| S19 | Design rules: garment surfaces and no-print zones | Could | `screens/S19-product-design-rules.md` |
| S52 | Category management (`/admin/products/categories`) | Should | `screens/S52-product-categories.md` |
| S53 | Sales product list and read-only product detail (`/consultant/products`, `/consultant/products/{id}`) | Should | `screens/S53-sales-products.md` |

## 8. Success criteria (mandatory)

| SC ID | Criterion | How it is measured |
| --- | --- | --- |
| SC-001 | MVP users can browse and view only eligible products; search (Should) applies the same eligibility. | Verify Published/Active filtering and empty results. |
| SC-002 | Publish/archive/version/capacity behavior is deterministic under retry/concurrency. | Exercise lifecycle, version and capacity boundaries. |
| SC-003 | Unsafe assets and unauthorized access are blocked; all fourteen functions map to FRs. | Test asset validation and authorization; compare F-PROD IDs with FRs. |
| SC-004 | Everyday keyword input reaches the right product base. | Run the agreed keyword test set (unaccented, shortened, joined, one-character typo, colour plus category, SKU) and record the first match for each case. Pass: the expected product is the first match for every keyword in the set (`tests/product-search.test.mjs`, 9 keywords, for example "ao so mi", "somi trang", "polp", "polo den", a full SKU). |
| SC-005 | Search never exposes non-public products and never widens a rejected query. | Include Draft/Hidden/Archived products in the test catalogue and assert they are absent from every suggestion and result, including a full-SKU query; assert invalid scope/filter values return 422. |
| SC-006 | Suggestions are fast enough to type against, and unproductive searches are visible. | With 50 Published products, run at least 1,000 requests at 20 concurrent users in the documented staging environment; measure p95 end-to-end and response-to-panel latency against section 9 targets. Measure zero-result share on the controlled discovery keyword test set, excluding intentional no-match/security cases. This does not authorize runtime query analytics. |
| SC-007 | AI Compare/advisory honors scope, access and evidence boundaries. | Check 2–3 Published products of one compare group, S15 pinning, guest sign-in prompt and 401 for every chat call, candidate caps, five-exchange context, colour-invariant pricing, technical/print grounding and missing-data fallback. |
| SC-008 | Price and quantity rules hold on S15 and in the editor. | Enter 9, 10, 499 and 500 on S15; save a tier below the 30% margin floor in the editor and expect 422. |

## 9. Assumptions

- AI Compare and product advisory call an external AI workflow service from the backend under the HTTPS JSON contract in section 5.5. Group B manages the workflow; Plan selects the provider/model and supplies endpoint configuration and backend credentials.
- DBIZ 3 classroom demo by Group B; approved by Group B; no client approver; demo company/contact data are fictional samples.
- Catalog browsing/detail is MVP Must; pre-seed at least one complete Published Dony product base with valid sizes/variants, materials/colours/print options, pricing, media assets and compatible design rules. Seed data remains the demo source even after product administration (Should) is released; design-rule administration (S19) is Could.
- Classroom sample seed used to make the MVP runnable: SKU `DEMO-TEE-001`, MOQ 10, capacity 10000; supported sizes S/M/L/XL, colours White/Navy/Black, and materials 100% cotton or 65/35 cotton-polyester; total-order quantity tiers 1-49 at 150000 VND/garment, 50-199 at 130000 VND/garment, and 200-10000 at 110000 VND/garment. The first tier begins at 1 to satisfy the tier model; MOQ 10 still blocks smaller orders. Front and back each have a 300 × 400 mm printable area for every seeded size; supported print option is direct print, surcharged 15000 VND/garment on front and 25000 VND/garment on back. This is fictional course-demo data, not Dony's real product catalogue or price list. For 10 garments with front print: merchandise subtotal = 10 × (150000 + 15000) = 1650000 VND.
- Capacity is a validation ceiling and does not represent stock.
- Product Finder targets for the classroom release: panel rendering below 150 ms after receiving the response and below 500 ms end to end; p95 is measured over at least 1,000 requests at 20 concurrent users with 50 Published products in the documented staging environment. The zero-result rate is below 5% on the controlled discovery keyword test set, excluding intentional no-match/security cases. The keyword test set must pass before each synonym-set release. Suggestions debounce for 250 ms. Popularity is a static, versioned server configuration with no runtime search/view telemetry.
- The supplied search proposal reports a browser prototype using fictional demo data; no prototype or test results accompany this merge. Treat SC-004 to SC-006 as verification targets, not completed validation. Catalogue scale and physical index storage are Plan decisions.
- Curated `keywords` per product are catalogue content maintained by Sales Admin, not free text written by the system.

- The Should AI Compare demo extension requires at least roughly 20-25 and up to 50 Published demo products, split across two branches (`Đồng phục` and `Đồ bảo hộ lao động`) with varied garment types × material options to make the AI comparison meaningful. The AI Compare demo keeps the uniform branch intentionally narrow with four garment types: Thun, Polo, Sơ mi, and Khoác; additional categories such as Ba Lỗ, Mũ Nón, Tạp Dề, and Váy-Đầm are not included in this phase. Confirmed for the AI Compare demo in this merge; retain DEMO-TEE-001 for the original catalogue flow. Protective gloves and masks are excluded from this MaterialProfile-based fabric comparison phase. This documentation update does not modify data/ or claim the expanded seed already exists.

## 10. Open questions

| # | Question | Blocking? | Owner | Status |
| --- | --- | --- | --- | --- |
| 1 | Are any product lifecycle, visibility, image, capacity or quote-invalidation decisions still undecided? | No | Group B | Resolved for the original catalogue lifecycle; search-specific implementation questions are listed below. |
| 2 | Where does keyword matching run? | No | Group B (Plan step) | Resolved in the website: an in-application index built per request from current Published data (sized for the classroom catalogue), so visibility and version are always current. |
| 3 | Who owns the synonym set and where is it stored? | No | Group B | Resolved in the website: a versioned repository configuration (`synonym_set_version`) without an administration screen. |
| 4 | What popularity metric, score contribution, debounce interval and latency measurement load will be used? | No | Group B | Resolved: use static versioned server-curated popularity (no query/click/view telemetry), cap its score contribution at 10% of relevance, debounce 250 ms, and measure p95 over at least 1,000 requests at 20 concurrent users with 50 Published products in staging; see sections 5.3–5.4 and 9. |
| 5 | What AI workflow contract, catalogue handoff, configuration, timeout/error behavior and conversation storage will be used? | No | Group B (Plan step for provider/model and endpoint configuration) | Resolved: synchronous HTTPS JSON, allowlisted Published catalogue facts and versioned IDs only, schema/evidence validation, backend-only credentials, 15-second timeout with no retry and a safe recoverable error, and server-side session context with a 30-minute TTL capped at five exchanges; see section 5.5. |

## 11. Traceability to DBIZ2

The repository DBIZ2 baseline is [`docs/spec/docs/function-list.md`](../docs/function-list.md), section IV MFG-04. Each historical function ID below identifies a concrete source-table row; the linked use case and screen references identify the corresponding repository figures/specifications. DBIZ3 additions explicitly state that they have no DBIZ2 predecessor.

| Spec section | DBIZ2 source | Location |
| --- | --- | --- |
| Scope and actors | Function List MFG-04 | Function entries; IDs appear in FR table |
| Browse and detail | UC-G01; F-PROD-001..002 | S14, S15; sections 3 and 5 |
| Search | UC-G02; F-PROD-003 | S14; sections 3 and 5 |
| Keyword search and suggestions | New in DBIZ 3; `F-PROD-012` (no DBIZ2 predecessor) | S14; US-8, sections 4.3, 5.1–5.4 |
| AI Compare / advisory | New in DBIZ3; F-PROD-013/014, UC-G04/G05 (no asserted DBIZ2 predecessor) | S14, S15; US-9/10, FR-018..025, BR-014..017, section 5.5 |
| Dony AI history, categories, Sales product list | DBIZ3 extension; F-PROD-015 (FR-026), F-PROD-016 (FR-027), F-PROD-017 (FR-028) | S14, S15, S52, S53; US-9..12 |
| Administration | UC-C24..UC-C27; F-PROD-004..011 | S16, S17, S18, S20, S19; sections 3 and 5 |

## Completion checklist

- [x] Scope, actors, scenarios, flows and edge cases are defined.
- [x] All functions, entities, screens and lifecycle rules are traceable.
- [x] MVP priority and demo assumptions are explicit.
- [x] Keyword search is specified end to end: scenario, flow, functional requirements, matching model, panel states and measurable criteria.
- [x] Physical search index and synonym storage are resolved in section 10.
