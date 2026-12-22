# Screen Spec: S14 Product Catalog

| Field | Value |
|---|---|
| Screen ID | `S14` |
| Screen name | Product Catalog |
| Actor | Guest/Member |
| Priority | Must (MVP); keyword search, Product Finder and Dony AI are Should |
| Belongs to module | [MFG-04](../specs/spec-MFG-04.md) |
| Route | `/catalog?q=&cat=&sub=&industry=&audience=&material=&min_price=&max_price=&sort=&page=` |
| Mockup image | img/S14-01-product-catalog.png; img/S14-02-compare-selection.png (compare selection); img/S14-03-ai-comparison-guest.png (Dony AI sign-in prompt for a guest); img/S14-04-ai-advisory.png (Dony AI advisory); img/S14-05-product-finder.png (Product Finder) |
| Status | Resolved implementation specification; synced with the website 2026-12-22 (owner decisions 2026-11-23 merged into the body); spec sync 2 (2026-12-22, Claude for Long): bilingual product content |


## 1. Purpose

**Shown when:** Anyone opens Catalog from the storefront header or a Home call to action. The page lists Dony's Published garment styles (configurable garment bases made to order, not stock) with category tiles, search with a suggestion panel (Product Finder), filters, sort and pages. One language per page (header toggle); product data (names, materials, sub-categories) comes from the catalogue. With English selected, product names, sub-categories, industries, materials and category headings use the catalogue's English copy, falling back to the Vietnamese value (MFG-04 BR-021); Product Finder also matches the English name and keywords. Every filter is a query parameter, so a filtered list can be bookmarked and the browser Back button restores it.

**The user leaves this screen when:** They open a product (S15), use Dony AI from the floating chat, or follow another storefront route.

## 2. Mockup

![S14 catalogue with AI Compare](img/S14-01-product-catalog.png)

![S14 compare selection mode](img/S14-02-compare-selection.png)

![S14 Dony AI panel for a guest (sign-in prompt)](img/S14-03-ai-comparison-guest.png)

![S14 authenticated advisory panel](img/S14-04-ai-advisory.png)

![S14 existing catalogue with a populated search and matching suggestions (Should)](img/S14-05-product-finder.png)

Screenshot of the live website at 1440 × 900 with synthetic demo data, captured 2026-12-22 (spec-sync step 3). Written requirements take precedence. S14-03 shows what a guest now sees when opening Dony AI: the sign-in prompt.

## 3. Element inventory

| # | Element | Type | Content / data source | Required | Validation |
|---|---|---|---|---|---|
| 1 | Screen heading | Heading | Breadcrumb "Catalog"; kicker heading "Product Catalog"; display line "Pick a base. We sew the rest."; lead text | Yes | Static. |
| 2 | Hero figures | Facts | Number of garment styles, lowest minimum order ("pieces minimum"), lowest price per garment | Yes | Computed from Published styles. |
| 3 | Search (Product Finder) | Combobox | `q`, placeholder "Try somi trang or polo den"; clear button | No | Trimmed, at most 100 characters ("Use at most 100 characters."). Suggestions after 250 ms. |
| 4 | Category tiles | Links | "All styles" + the level-1 categories (`cat`), each with a picture; the open category shows its "Types" (`sub`) | Yes | Allowlisted codes; unknown code 422. Tiles show no counts. |
| 5 | Filters panel | Form, foldable groups | Industry (`industry`, chips with counts, "Show all n industries"), Gender (`audience`: All, Men, Women, Unisex), Material (`material`), Price per garment ₫ (`min_price`, `max_price`) | No | Each choice applies at once; price applies on blur or Enter. "Clear all" returns to `/catalog`. The panel scrolls inside itself; a folded group shows its chosen value. |
| 6 | Hide/Show filters | Toggle | Hides the panel and widens the grid | No | — |
| 7 | Sort | Select | Best match (only while searching), Default (A–Z), Newest, Price: low to high, Price: high to low | Yes | Allowlisted; price sorts use the "From" price. |
| 8 | Shop with Dony AI | Button | Opens the Dony AI chat in compare mode | No | Signed-in Customers only (BR-019). |
| 9 | Active filters | Chips | One chip per active filter with "Remove filter {label}" | Conditional | Removing a chip reloads without that filter. |
| 10 | Ignored words | Status | "Ignored: {words} — no product mentions this word." | Conditional | From the search result. |
| 11 | Result count | Status | "Showing {n} of {total} garment styles" | Yes | — |
| 12 | Product card | Card link | Image, sub-category label, "Min. {n} pcs", style name, SKU, materials, sizes, colour swatches, "From {price} ₫ / garment" and, when cheaper, "{price} ₫ from {qty} pieces · excluding printing" | Yes | Published products only; "From" = lowest tier at MOQ + cheapest material surcharge. |
| 13 | Pagination | Links | "← Previous", "Page n of m", "Next →" | Conditional | `page` ≥ 1. |

### Product Finder (Should)

Product Finder is the focused/populated state of the search field on this page, not a separate screen. Suggestions use the same matching rules as the grid (MFG-04 FR-012..FR-016: diacritic-insensitive, partial, joined, single-edit typos, synonyms) and the current category.

| Panel state | Content and behavior |
|---|---|
| Empty query, focused | Recent searches (this browser session, up to 5), Popular keywords, Recently viewed (up to 3 products opened from the finder in this session) and Featured products (at most four). |
| Matching query | Match count, recognised attribute chips ("colour: …", "material: …"), up to ten suggestions with image, highlighted name, SKU, colours, material, price and minimum; "View all results" runs the full search. |
| No match | "No matching products." with "Did you mean:" corrections or popular keywords as buttons. |
| Loading / error | "Finding products…" or the error message; late responses for an older query are discarded. |

Arrow keys move the active suggestion; Enter opens it on S15, or runs the full search when none is active; Escape closes the panel. No search query is tracked on the server.

### Dony AI (Should)

A floating "Open AI Copilot · Drag to move" launcher sits at the bottom right of every storefront page with hotline and Zalo; its position is kept in the browser. The chat ("Shopping assistant") combines three uses: compare products, ask about products, ask about shopping policies (MFG-04 US-9/US-10).

- **Sign-in required**: a guest sees "Sign in to use Dony AI." and a Sign in link with `return_to` to the current page; the API returns 401 `AUTHENTICATION_REQUIRED` (FR-020, BR-019).
- **Compare**: "Find products to compare" searches Published products; the first product sets the garment type and later choices are limited to it (FR-019). 2–3 products; "Compare these" shows the comparison table (prices by tier, material attributes, the criteria Breathability / sweat, Machine-wash durability, Wrinkle resistance, Abrasion resistance, Shape retention, Stretch as 1–5 dots) above the verdict.
- **Advisory and policy**: free text ("Ask about fabric, fit or printing…", "Ask about shopping policies…"); candidate cards show image, name, material, reason, "From" price, "Compare these" and "View product".
- **History** (FR-026): conversations are stored per account; "Chat history" lists saved conversations, "New chat" starts one; the last five exchanges are sent as context; suggested follow-up questions are offered.
- **Insufficient data**: the answer says that Dony will contact the customer directly (MFG-04 FR-025 fallback).

## 4. States

| State | What the user sees | Trigger |
|---|---|---|
| Loading | Six card placeholders labelled "Loading products…" | List request pending |
| Empty | "No matching products." "Try another category or clear the filters." with "Clear all". | No match |
| Error | Red alert with the message and "Clear filters and retry". | Request failed or 422 invalid filter |
| AI loading / unavailable | "Loading your chat…"; "AI Copilot is unavailable right now." / "Chat is temporarily unavailable." with "Edit and retry". | Chat request pending or failed |
| AI guest | Sign-in prompt. | No Customer session |

## 5. Interactions and navigation

| # | Element | User action | System response | Goes to screen |
|---|---|---|---|---|
| 1 | Category, filter, sort, page | Activate | Update the query string and reload the list. | S14 |
| 2 | Search | Type / Enter | Suggestions; Enter or "View all results" runs the full search. | S14 or S15 |
| 3 | Product card | Activate | Open the product, keeping the catalogue query for Back. | S15 |
| 4 | Shop with Dony AI | Activate | Open the chat in compare mode (or the sign-in prompt). | Dony AI chat |
| 5 | View product (chat) | Activate | Open the current Published product. | S15 |

Portal: Guest/Member. Route: `/catalog`.

## 6. Screen-level rules

| Rule ID | Rule | Source |
|---|---|---|
| SR-001 | Only Published products appear in the grid, suggestions and chat; unknown filter values return 422 without broadening the query. | MFG-04 FR-001, FR-016 |
| SR-002 | Prices are integers in VND; "From" uses the lowest quantity tier at the product minimum plus the cheapest material surcharge; prices exclude printing and are reference prices. | MFG-04 BR-002, §5.6.2 |
| SR-003 | Every Dony AI action needs a Customer session. | MFG-04 BR-019 |
| SR-004 | Do not invent product claims; AI answers are grounded in catalogue data. | MFG-04 FR-025 |

### Acceptance scenarios

1. Category, industry, gender, material, price and sort return only Published products and the query string keeps the state.
2. Draft, Hidden and Archived products never appear, including exact SKU matches.
3. Unaccented, partial, joined and single-typo queries find the expected products; suggestions and the full search agree.
4. Empty-query panel shows at most four featured products; a query shows at most ten suggestions with the total count.
5. A query longer than 100 characters or an unknown filter is rejected without broadening.
6. A guest opening Dony AI sees the sign-in prompt; after sign-in the same page opens the chat.
7. Compare accepts 2–3 products of one garment type only and shows the table above the verdict.
8. Reopening the chat lists earlier conversations of the account; a new chat starts empty.

## 7. Linked requirements

| FR ID (from the module spec) | What this screen does for it |
|---|---|
| MFG-04/FR-001 | Paginated grid of Published styles with allowlisted category, filters and sort. |
| MFG-04/FR-003 | Keyword search with validated filters and preserved query state. |
| MFG-04/FR-012..FR-017 | Product Finder suggestions, match reasons, scope and Published-only search. |
| MFG-04/FR-018..FR-025 | Dony AI compare, advisory and grounded answers, sign-in required. |
| MFG-04/FR-026 | Dony AI conversation history per account. |

## 8. Responsive and accessibility notes

Support 360px through desktop; stack columns and use labelled horizontal-scroll tables on narrow screens. Controls are keyboard-operable with visible focus, logical headings, associated form labels, and aria-live status/error announcements. Text contrast is at least 4.5:1 (large text 3:1); pointer targets are at least 24px. Preserve user-entered data after recoverable failures. Confirm destructive actions, disable duplicate submit while pending, and enforce idempotency on the server.

## 9. Open questions

| # | Question | Blocking? | Status |
|---|---|---|---|
| 1 | AI workflow contract and conversation storage | No | Resolved in MFG-04 section 5.5 and FR-026 (conversations stored per Customer account). |


## Completion checklist

- [x] Route, actor, module, priority, and mockup status are identified.
- [x] Element fields, actions, validation, and data ownership are documented.
- [x] Loading, empty, forbidden, error, retry, success, and conflict states are documented.
- [x] Navigation and acceptance scenarios are explicit.
- [x] Responsive and accessibility requirements are documented in this screen.
- [x] MFG-04 AI integration contract and conversation handling are defined; provider/model and endpoint configuration remain Plan choices.
