# ST-E2E-003 · Initial localhost regression · FAIL

22 December 2026, 16:58–17:06 ICT · Thanh / Codex · Staff `e325b44d` · Windows, Edge, English, localhost:3001. Shared demo data. [Case](../../../test_cases.md) · [Defects](../../../bug_report.md) · [Retest](../run-002_2026-12-22/result.md)

The initial run used the Staff smoke, quote history and accessibility suites plus a read-only screen walkthrough in Playwright. At 1440 × 900 and 360 × 800, axe checked text contrast and keyboard access to scrollable regions. No screenshots were captured for this record.

| Step | Expected | Observed |
|---|---|---|
| 1. Open Staff while signed out, then open Orders with each sales role | Sign-in while signed out. Case and quotation history while signed in. | The smoke runner looked for an absent bundled Chromium despite the Edge setting. Opening Orders manually through Edge redirected to Staff sign-in. Both quotation recovery tests passed. |
| 2. Open the Contracts board as Sales Admin | Show templates or an accurate error and a way to reload | First application failure. A failed read showed “Products are temporarily unavailable.” The board had no reload control. The database failure test independently reproduced `CATALOG_UNAVAILABLE` (BUG-51). |
| 3. Return from case detail with browser Back | Restore the same Pipeline list | Both roles returned to the list URL with case content still visible. A separate check found an empty browser history state. The breadcrumb restored 20 Admin rows and 3 Sales rows (BUG-52). |
| 4. Search by SKU while the Admin product list loads | Find the item without fetching every editor | The list requested full product details per row. Detail, thumbnail and search requests returned intermittent 503 responses. One Admin logout also returned 503. No single cause was established for every failed request (BUG-53). |
| 5. Inspect Sales customer detail on a narrow screen | No sideways page scrolling | A long contact link widened the document by 64 px at 360 px (BUG-54). |
| 6. Check Notifications and System logs | Readable secondary text | axe flagged notification timestamps and the Buyer org ID label at both sizes (BUG-55). |

The Sales quotation tab was already active. An observer installed after opening the case missed the response. Listening before opening the case confirmed HTTP 200 and zero versions. This was a test timing issue. The Admin read returned 210 versions. Both simulated rejected Pipeline edits passed. No business writes, invitations, AI calls or hosted tests were requested by these checks. Browser contexts were closed. The failed logout above does not establish server-side revocation of that session.
