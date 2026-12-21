# SF-UI-007 · run-002 · Public pages and catalogue

- Cycle / application / test type / method: Cycle 4 / Storefront / Retest (test tool corrected) / 05_ui_accessibility
- Requirement and case revision: [S01](../../../../../../spec/screens/S01-home-page.md), [S03](../../../../../../spec/screens/S03-contact.md) S03-002, [S14](../../../../../../spec/screens/S14-product-catalog.md), [S15](../../../../../../spec/screens/S15-product-detail.md); §8 of each. Case revision 2026-12-21
- Started / finished / time zone / tester: 2026-12-21 00:57 to 01:20 (+07:00). Tester QA (Quốc Anh), executed by an AI agent
- Branch / app SHA / test script SHA / working tree: branch `dev-qa-ui-reliability-ai`, app code `8e1c2d7` (commit `f15258d9` adds documents only), no local application changes. Scripts [tools/ui_scan.mjs](../../../../../../../tools/ui_scan.mjs) and [tests/ui/storefront-public-checks.mjs](../../../../../../../tests/ui/storefront-public-checks.mjs), uncommitted when run
- Environment: local `next dev` Storefront http://localhost:3000 on the shared class Supabase through `.env` (values not printed); Playwright 1.65.2, Chromium 159.0.8154.6, axe-core 4.14.1 (WCAG 2.0, 2.1, 2.2 A and AA tags); macOS
- Dataset / role: Guest at 1440 × 900 and 360 × 800; then the demo Customer (`DEMO_CUSTOMER_EMAIL`) for `/`, `/catalog` and the product page ([customer/](customer/scan.json))
- Preconditions and fixture aliases: Storefront running. Product: Published polo `WL-POLO-002` (`35f37346-…`)
- Command or manual procedure: `node tools/ui_scan.mjs --app storefront --role guest --out <this folder> / /about /contact /catalog /products/<id>`, the same with `--role customer` into `customer/`, then `node tests/ui/storefront-public-checks.mjs <id>`; screenshots compared by the tester with the mockups and contracts
- Previous run / bug / fix reference: run-001 (test tool error)
- Outcome and reason: **FAIL**. No page scrolls sideways, contrast and target size pass, every control is reachable by keyboard with a visible focus change, and the Finder works by keyboard. But the scanner reports serious findings on every page (BUG-25) and on the product page (BUG-26, BUG-27); the AI panel does not take focus (BUG-28); the floating buttons cover the product action at 360 px (BUG-29); and Contact and Home show contact details and a minimum quantity that differ from the configured ones (BUG-30)

| Step | Expected | Observed | Evidence link |
|---|---|---|---|
| 1 | Each page loads at 1440 and 360 px for a guest and for the Customer | All 200. `/about` redirects to `/` (see SF-UI-001). The Customer sees the same pages with the signed-in header | [scan.json](scan.json), [customer/scan.json](customer/scan.json) |
| 2 | No page-level horizontal scroll at 360 px | None on any page (scroll width 360) | [scan.json](scan.json) |
| 3 | Screens match their contract; listed mockup deviations are expected | Home, Catalog, Contact and Product detail were redesigned at the owner's request on 2026-12-19 and 2026-12-20 (build log, `feat/homepage-storytelling` and `feat/compact-layout`), so the mockups no longer apply to layout. Contract elements are present: catalogue search, filters, sort, cards with name, SKU, material, sizes and price, compare entry ("Shop with Dony AI"), product detail with price tiers, materials and Customize action. Product images on the catalogue appear blank in the screenshot because they were still loading at capture (each of the 12 image URLs returns 200 in about 1 s); the scanner now waits for images | [Home 1440](01_home_1440.jpg), [Catalog 1440](04_catalog_1440.jpg), [Contact 1440](03_contact_1440.jpg), [Product 360](10_products-35f37346-e794-57d5-b077-84d35fa8d11f_360.jpg) |
| 4 | Contact shows only configured public contacts (S03-002, elements 3–4) and public facts agree with the catalogue | **Mismatch:** the Contact page body and the homepage list workshop F5/2B Liên Ấp 2-6 and hotline 0902 977 756 (hard-coded in `home/content.ts`), while the footer on the same page and the S03 contract use the configured C2/1F Quách Điêu and 090 189 3234. Home and Contact also say orders start from 30 pieces; the catalogue and the price rules say 10 (BUG-30) | [Contact 1440](03_contact_1440.jpg) |
| 5 | No serious or critical scanner finding | **Mismatch:** `label-content-name-mismatch` (serious) on the header and footer brand link on every page (BUG-25). Product page: `aria-prohibited-attr` (serious, 12 rating values) (BUG-26) and, at 1440, `aria-hidden-focus` (serious) on the hidden sticky bar (BUG-27). No contrast or target-size finding | [scan.json](scan.json) |
| 6 | Every control reachable by Tab, with a visible focus change | 30–67 controls per page, full cycle each time. The first scan listed 9 catalogue controls without a change; checked by hand, they do have one: the category circle gets a blue dashed ring and the search box a yellow ring (the change is on a child element or fades in). The scanner was corrected to look at children and wait for transitions; a check run then reports 0 | [focus](12_category-focus_1440.jpg), [no focus](13_category-no-focus_1440.jpg) |
| 7 | Finder by keyboard (S14 §3): arrows move the active row, Enter opens it, Escape closes | Typing `polo` opens the list (7 options, `aria-expanded=true`); ArrowDown sets `aria-activedescendant` to the polo row; Escape closes the list and keeps the text; ArrowDown + Enter opens the polo's S15 page | This file |
| 8 | Dialogs take focus and return it on close | **Mismatch:** "Shop with Dony AI" opens a `dialog`, but focus stays on the button behind it; Escape closes it and focus returns to the button (BUG-28). No question was sent | This file |
| 9 | The main action is fully usable at 360 px | **Mismatch:** on the product page the Zalo button covers the right end of "Customize this product" (the point at 90 % of its width hits the Zalo link); the AI and call buttons cover the image thumbnails (BUG-29) | [screenshot](11_product-cta-overlap_360.jpg) |

## Cleanup and final data checks

Read-only apart from one Customer sign-in and sign-out. Ordinary page-view analytics may be written by the app, as in normal browsing.

## Limits, service usage and follow-up

- Chromium only; no screen reader was used, so announcements are inferred from roles and attributes.
- Mockup comparison is a visual judgment on reduced screenshots; the full-resolution PNGs are outside Git under `.local/ui-raw/`.
- No n8n, Vercel, email or paid calls; the AI panel was opened but nothing was asked.
- BUG-30 needs an owner decision on which contact details and minimum quantity are correct.
