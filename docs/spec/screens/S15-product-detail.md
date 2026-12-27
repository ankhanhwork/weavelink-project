# Screen Spec: S15 Product Detail

| Field | Value |
|---|---|
| Screen ID | `S15` |
| Screen name | Product Detail |
| Actor | Guest and authenticated user |
| Priority | Must (MVP) |
| Belongs to module | [MFG-04](../specs/spec-MFG-04.md) |
| Route | `/products/{product_id}` (catalogue query parameters are kept for the breadcrumb) |
| Mockup image | img/S15-01-product-detail.png; img/S15-02-ai-comparison-pinned.png (Dony AI panel) |
| Status | Resolved implementation specification; synced with the website 2026-12-22 (owner decisions 2026-11-23 merged into the body); spec sync 2 (2026-12-22, Claude for Long): bilingual product content; spec sync 3 (code at `4a17a2ec`, 2026-12-22): chosen fabric and colour reach the design tool |


## 1. Purpose

**Shown when:** Anyone opens a Published product from S14, a Product Finder suggestion, Dony AI or a link. The page describes a configurable garment base that Dony makes to order: materials, colours, quantity pricing, print methods, sizes and photos. Hidden, Archived or unknown products show the not-found page. The page follows the header language: with English selected the product name, description, garment subtype, collar and sleeve style, sub-category, industries, material labels, weave, pros and cons come from the English copy when it exists, else the Vietnamese value (MFG-04 BR-021); with Vietnamese selected the labels, colour names, size-chart headings, print-method names and print-rule messages are Vietnamese.

**The user leaves this screen when:** They customize the product (S20), order an existing saved design (S30 or S25), request the design service (S24), go back to the catalogue (breadcrumb), or open Dony AI.

## 2. Mockup

![S15 screen mockup](img/S15-01-product-detail.png)

![S15 Dony AI panel opened on a product page](img/S15-02-ai-comparison-pinned.png)

Screenshot of the live website at 1440 × 900 with synthetic demo data, captured 2026-12-22 (spec-sync step 3). Written requirements take precedence.

## 3. Element inventory

| # | Element | Type | Content / data source | Required | Validation |
|---|---|---|---|---|---|
| 1 | Breadcrumb | Navigation | "Catalog › {product name}"; Catalog keeps the catalogue query | Yes | — |
| 2 | Gallery | Image stage + thumbnail strip | 360° turntable (24 photos, 15° apart) for styles that have a spin set in the chosen colour; otherwise the photo of the chosen material and colour (front/back); thumbnails list every material × colour × side photo | Yes | A thumbnail click selects its material and colour. Without a matching photo the base photo shows "Photo shows another colour". No photo: "Image unavailable". |
| 3 | Summary | Text | Sub-category, product name (H1), "From {price} per garment · reference price" and, when cheaper, "{price} from {qty} garments · excluding printing", description | Yes | Same "From" as the S14 card. |
| 4 | Material | Radio group | Material label, grade (Standard/Mid/Premium), composition, gsm, "+{price} per garment vs {cheapest}" or "Lowest price" | When materials exist | Changing material clears a colour it does not offer, with "{colour} is not offered on {material}; choose another colour." |
| 5 | Colour | Radio group (swatches) | Colours of the chosen material | Yes | First colour preselected. |
| 6 | Quantity price | Number input + slider + tier buttons | Quantity from MOQ to the maximum per order; one button per tier showing its unit price; hint "Add n garments to pay …" | Yes | Integer MOQ..maximum (MFG-04 BR-002: MOQ 10, maximum 499 by default). Above the maximum: "The maximum is {n} pieces per order. Contact Dony for a quote" (link to S03). |
| 7 | Full price table | Disclosure | Quantity band → price per garment for the chosen material; last row "{max+1}+ — Contact Dony for a quote" | Yes | Tier base + material surcharge. |
| 8 | Reference note | Text | "Reference prices from the Dony 2025 price list, excluding printing … Dony confirms the official quote." and "Minimum {n} · Maximum {m}" | Yes | Always shown. |
| 9 | Print methods | List | Methods usable on the chosen material and colour with colour limits and gradient notes; "Not available for this fabric and colour" lists blocked methods with the reason | When rules exist | From the product print rules. |
| 10 | Customize this product | Primary link | `/designs/new?product_id={id}&return_to=…&material={fabric}&color={colour}` with the fabric and colour chosen on this page | Yes | S20 requires sign-in. |
| 11 | Order your saved design | Link | Shown only to a Customer who owns an orderable saved design of this product: one design → S30, several → S25 filtered by product | Conditional | Hidden for guests. |
| 12 | Request design service | Link | `/design-requests/new?product_id={id}` | Yes | S24 requires sign-in. |
| 13 | Made to order notes | Text | "Made to order" notice and "How your order works": sample approved before production, contract before deposit, deposit to start and balance after delivery | Yes | Static. |
| 14 | Compare with Dony AI | Button | Opens the chat with this product selected | No | Sign-in required (BR-019). |
| 15 | Detail sections | Disclosures | Highlights (material scores 1–5, pros), Style & features (type, collar, sleeve, gender, sizes, industries, minimum and maximum per order), Fabric & care, Printing & embroidery (options and surcharges), Size guide (size chart or a note) | Yes | Only stored catalogue data. |
| 16 | Worn by models | Photos | Male/female model photos with a note that they are illustrative | Conditional | — |
| 17 | Sticky summary | Bar | Shown after scrolling past the title: thumbnail, name, "From" price, chosen colour and material, sizes, "Size guide", "Customize & get a quote" | Yes | — |

## 4. States

| State | What the user sees | Trigger |
|---|---|---|
| Not found | Storefront not-found page. | Product not Published or unknown |
| Error | Error page with retry. | Read failed |
| Signed-in owner of saved designs | Element 11 appears. | Orderable saved design exists |
| Quantity out of range | Hint with the minimum and maximum, or the contact link above the maximum. | Input outside MOQ..maximum |

## 5. Interactions and navigation

| # | Element | User action | System response | Goes to screen |
|---|---|---|---|---|
| 1 | Material, colour, thumbnail | Activate | Update the gallery, price block, print methods and sticky bar in the browser. | S15 |
| 2 | Customize this product / Customize & get a quote | Activate | Navigate (sign-in first if needed); the design tool opens with the chosen fabric and colour, also after sign-in. | S20 |
| 3 | Order your saved design | Activate | Navigate. | S30 or S25 |
| 4 | Request design service | Activate | Navigate (sign-in first if needed). | S24 |
| 5 | Compare with Dony AI | Activate | Open the chat with this product. | Dony AI chat |
| 6 | Contact Dony for a quote | Activate | Navigate. | S03 |

## 6. Screen-level rules

| Rule ID | Rule | Source |
|---|---|---|
| SR-001 | Only Published products are shown; others return not found. | MFG-04 FR-002 |
| SR-002 | Prices are integer VND reference prices excluding printing; the official price is the quote on S33. | MFG-04 BR-002, MFG-06 FR-002 |
| SR-003 | Quantity tiers 10–49 / 50–99 / 100–299 / 300–499 use 100 / 95 / 90 / 85 % of the base price; 500+ is quoted by Dony. | MFG-04 (tiers) |
| SR-004 | Do not invent product claims or lead times. | Project baseline |

### Acceptance scenarios

1. A Published product renders its materials, colours, price block and sections; a Hidden or Archived product returns not found.
2. Picking a material changes the colours, prices and print methods; a colour not offered on the new material is cleared with a message.
3. Typing a quantity above the maximum shows the contact-for-quote link instead of a price.
4. A signed-in Customer with one orderable saved design of this product sees "Order your saved design" linking to S30.

## 7. Linked requirements

| FR ID (from the module spec) | What this screen does for it |
|---|---|
| MFG-04/FR-002 | Product detail and options for a Published product; others 404. |
| MFG-04/FR-018..FR-025 | Dony AI compare opened with this product. |
| MFG-06/FR-001 | "Order your saved design" order entry. |

## 8. Responsive and accessibility notes

Support 360px through desktop; stack columns and use labelled horizontal-scroll tables on narrow screens. Controls are keyboard-operable with visible focus, logical headings, associated form labels, and aria-live status/error announcements. Text contrast is at least 4.5:1 (large text 3:1); pointer targets are at least 24px. Preserve user-entered data after recoverable failures. Confirm destructive actions, disable duplicate submit while pending, and enforce idempotency on the server.

## 9. Open questions

| # | Question | Blocking? | Status |
|---|---|---|---|
| 1 | AI workflow contract and conversation storage | No | Resolved in MFG-04 section 5.5 and FR-026. |


## Completion checklist

- [x] Route, actor, module, priority, and mockup status are identified.
- [x] Element fields, actions, validation, and data ownership are documented.
- [x] Loading, empty, forbidden, error, retry, success, and conflict states are documented.
- [x] Navigation and acceptance scenarios are explicit.
- [x] Responsive and accessibility requirements are documented in this screen.
- [x] MFG-04 AI integration contract and conversation handling are defined; provider/model and endpoint configuration remain Plan choices.
