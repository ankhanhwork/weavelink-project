# SF-UI-004 · run-002 · Design tool and design requests

- Cycle / application / test type / method: Cycle 4 / Storefront / Retest (test tool corrected) / 05_ui_accessibility
- Requirement and case revision: [S20](../../../../../../spec/screens/S20-design-tool.md), [S24](../../../../../../spec/screens/S24-design-service-request.md), [S25](../../../../../../spec/screens/S25-design-gallery.md), [S26](../../../../../../spec/screens/S26-design-request-detail.md); §8 of each. Case revision 2026-12-21
- Started / finished / time zone / tester: 2026-12-21 01:44 to 02:05 (+07:00). Tester QA (Quốc Anh), executed by an AI agent
- Branch / app SHA / test script SHA / working tree: branch `dev-qa-ui-reliability-ai`, app code `8e1c2d7` (later commits add tests and documents only), no local application changes. Scripts [tools/ui_scan.mjs](../../../../../../../tools/ui_scan.mjs) and [tests/ui/storefront-customer-checks.mjs](../../../../../../../tests/ui/storefront-customer-checks.mjs), uncommitted when run
- Environment: local `next dev` Storefront http://localhost:3000 on the shared class Supabase through `.env` (values not printed); Playwright 1.65.2, Chromium 159.0.8154.6, axe-core 4.14.1 (WCAG 2.0, 2.1, 2.2 A and AA); macOS
- Dataset / role: demo Customer (`DEMO_CUSTOMER_EMAIL`), 1440 × 900 and 360 × 800
- Preconditions and fixture aliases: Product: Published polo `WL-POLO-002`; saved design `3f8e5e4a-…` (Delivered); design request `05326d39-…`. Nothing was saved
- Command or manual procedure: `node tools/ui_scan.mjs --app storefront --role customer --out <this folder> /designs/new?product_id=<polo> /designs/<design> /designs /design-requests/new?product_id=<polo> /design-requests/<request>`, then `node tests/ui/storefront-customer-checks.mjs forms <design> <polo>` (empty submits and the design tool Tab walk)
- Previous run / bug / fix reference: run-001 (tool limitation)
- Outcome and reason: **FAIL**. No sideways scroll, contrast and target size pass, all main design tool actions (Design, Mockups, Try on, Upload, Text, Layers, Versions, Save, Save & order) are reachable by Tab, and the design request form stops an empty submit at the first field. But the design tool's two panel resize handles are focusable separators without the required value attributes and without a visible focus change (BUG-31, scanner: critical), and BUG-25 applies

| Step | Expected | Observed | Evidence link |
|---|---|---|---|
| 1 | Pages load at both widths without horizontal scroll | All 200, loaded, no horizontal scroll | [scan.json](scan.json) |
| 2 | Screens match their contract | S20 follows the written layout in its contract §8 ("Printify-style editor": top bar with Design / Mockups / Try on, save state, Save, Save & order; left tool rail Product, Upload, Text, Layers, Versions), which takes precedence over the older mockup. Print methods that the fabric does not allow are shown disabled with the reason. S24, S25 and S26 show their contract elements | [S20 1440](01_designs-new-product-id-35f37346-e794-57d5-b077-84d35fa8d11f_1440.jpg), [S20 360](06_designs-new-product-id-35f37346-e794-57d5-b077-84d35fa8d11f_360.jpg), [S24](04_design-requests-new-product-id-35f37346-e794-57d5-b077-84d35_1440.jpg), [S26](05_design-requests-05326d39-a96d-4760-96e4-24eee2bc048b_1440.jpg) |
| 3 | Every control reachable by Tab with a visible focus change | 20 to 71 controls per page, full cycle. **Mismatch** on S20 at 1440: the two handles "Resize tools panel" and "Resize properties panel" take focus but show no change (BUG-31) | [scan.json](scan.json) |
| 4 | No serious or critical scanner finding | **Mismatch:** S20 at 1440, `aria-required-attr` (critical) on both resize handles: a focusable `separator` needs `aria-valuenow` (BUG-31). BUG-25 on every page | [scan.json](scan.json) |
| 5 | Empty design request submit stops at the field, announced | Stopped by browser validation: the first required list gets focus with "Please select an item in the list"; two required text fields also flagged | [screenshot](11_errors-design-request_360.jpg) |

Screenshots of S25 `/designs` are kept outside Git: the gallery shows a saved design file that is a photo of a printed document.

## Cleanup and final data checks

Nothing was saved: the design tool was only opened and the request form was submitted empty.

## Limits, service usage and follow-up

- Chromium only; no screen reader. Canvas drawing by keyboard (moving artwork) was not tested.
- Privacy: the shared demo Customer account holds a person's name and phone number in its profile and last order details, and its saved design files are photos of printed documents. These may be real. Screenshots that show them (listed above) are kept outside Git under `.local/ui-raw/`; `scan.json` files contain none of them. Raised with the lead in the QA tracker.
- No n8n, Vercel, email or paid calls (no background removal or try-on was started).
