# ST-UI-004 · run-001 · Products, design rules, production planning and analytics

- Cycle / application / test type / method: Cycle 4 / Staff / Initial / 05_ui_accessibility
- Requirement and case revision: [S16](../../../../../../spec/screens/S16-admin-products.md), [S17](../../../../../../spec/screens/S17-product-create.md), [S18](../../../../../../spec/screens/S18-product-edit.md), [S19](../../../../../../spec/screens/S19-product-design-rules.md), [S46](../../../../../../spec/screens/S46-production-planning.md), [S47](../../../../../../spec/screens/S47-analytics.md) (§8: "Charts have accessible table equivalents"); §8 of each. Case revision 2026-12-21
- Started / finished / time zone / tester: 2026-12-21 03:10 to 03:40 (+07:00). Tester QA (Quốc Anh), executed by an AI agent
- Branch / app SHA / test script SHA / working tree: branch `dev-qa-ui-reliability-ai`, app code `8e1c2d7` (later commits add tests and documents only), no local application changes. Scripts [tools/ui_scan.mjs](../../../../../../../tools/ui_scan.mjs) and [tests/ui/staff-chart-checks.mjs](../../../../../../../tests/ui/staff-chart-checks.mjs), uncommitted when run
- Environment: local `next dev` Staff http://localhost:3001 on the shared class Supabase through `.env` (values not printed); Playwright 1.65.2, Chromium 159.0.8154.6, axe-core 4.14.1 (WCAG 2.0, 2.1, 2.2 A and AA); macOS
- Dataset / role: demo Sales Admin (`DEMO_STAFF_EMAIL`); 1440 × 900 and 360 × 800
- Preconditions and fixture aliases: product `WL-POLO-002` (`35f37346-…`) for edit and design rules; create and edit pages opened, nothing saved. Product pages in [products/](products/scan.json) with screenshots; planning and analytics in [planning-analytics/](planning-analytics/scan.json) with `--private` (they can show customer names and order figures)
- Command or manual procedure: `node tools/ui_scan.mjs --app staff --role salesAdmin --out <this folder>/products /admin/products /admin/products/new /admin/products/<id>/edit /admin/products/<id>/design-rules /admin/products/categories`; the same with `--private` into `planning-analytics/` for `/admin/production-planning /admin/analytics /admin/analytics/intents /admin/analytics/journey`; `/admin/products/new` again into [products-new-retry/](products-new-retry/scan.json); then `node tests/ui/staff-chart-checks.mjs`
- Previous run / bug / fix reference: none
- Outcome and reason: **FAIL**. All pages load and are reachable by keyboard, production planning has no finding, and the S47 charts have a data table. But the product list is wider than the page even at 1440 px and the categories table at 360 px (BUG-35), the product editor's side panel scrolls without keyboard access (BUG-38), and contrast (BUG-34) and faint focus on lists (BUG-37) recur

| Step | Expected | Observed | Evidence link |
|---|---|---|---|
| 1 | Pages load at both widths | All 200. In the first scan `/admin/products/new` showed its designed error state "Products unavailable. Please retry later." (the server took 5.2 s); three reloads and a second scan showed the form | [error state](products/02_admin-products-new_1440.jpg), [retry](products-new-retry/scan.json) |
| 2 | No page-level horizontal scroll | **Mismatch:** S16 product list at **1440 px**: the table (1,499 px with the action column) runs past the card and the page scrolls sideways; S16 categories at 360 px: table 934 px (BUG-35). Product create, edit, design rules, planning and analytics do not scroll | [S16 1440](products/01_admin-products_1440.jpg), [products/scan.json](products/scan.json) |
| 3 | Text contrast at least 4.5:1 | **Mismatch:** the status tabs on S16 (Draft, Published…), the inactive tabs on S47, and the "VN" button (BUG-34) | [scan.json](products/scan.json) |
| 4 | Scrolling regions usable by keyboard | **Mismatch:** the side panel of the product editor (`.pe-side`) on create, edit and design rules scrolls but cannot be focused or scrolled with the keyboard (BUG-38) | [scan.json](products/scan.json) |
| 5 | Every control reachable with a visible focus change | 18 to 150 controls per page (the design-rules page reached the 150-step limit of the walk). **Mismatch:** the S16 sort list and the S47 period and filter lists show no clear change, the same style as BUG-37 | [scan.json](planning-analytics/scan.json) |
| 6 | Charts have accessible table equivalents (S47 §8) | Overview: three charts are labelled images ("Recognized order revenue by period", "Net cash collected by period", "Created orders and new customers by period"), the revenue composition chart is hidden from assistive technology, and a "Daily data table and coverage" section gives the figures as a table. Journey and intents use tables only | This file |
| 7 | Layout matches the contract | Product list with status tabs, filters and actions; editor with sections and side summary; design rules; categories; production planning overview; S47 tabs with KPIs, charts and tables. Planning and analytics checked at reduced size only (private screenshots) | [S16 360](products/06_admin-products_360.jpg) |

## Cleanup and final data checks

Nothing was saved: product create and edit and the design rules were only opened.

## Limits, service usage and follow-up

- Privacy: planning and analytics screenshots are kept outside Git under `.local/ui-raw/`; their `scan.json` records element types instead of text.
- Whether the hidden revenue composition chart's figures appear in text elsewhere was not checked one by one. Chromium only; no screen reader.
- No n8n, Vercel, email or paid calls; the AI analysis panel was not used.
