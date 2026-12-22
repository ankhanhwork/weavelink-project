# SYS-E2E-002 · run-005 · Design request journey in the browser

- Cycle / application / test type / method: Cycle 3 / Storefront and Staff (shared) / Initial / 03_e2e
- Requirement and case revision: [MFG-05](../../../../../../../docs/spec/specs/spec-MFG-05.md); [S24](../../../../../../../docs/spec/screens/S24-design-service-request.md); [S26](../../../../../../../docs/spec/screens/S26-design-request-detail.md) ; [S27](../../../../../../../docs/spec/screens/S27-admin-sales-pipeline.md) §3.11; [S54](../../../../../../../docs/spec/screens/S54-sales-case-page.md); [S29](../../../../../../../docs/spec/screens/S29-staff-design-workspace.md). Case revision 2026-12-22 (final design published by Staff; the in-app review round was retired on 2026-12-19)
- Started / finished / time zone / tester: 2026-12-22 22:19:05 (+07:00) to 2026-12-22 22:19:40 (+07:00). Tester QA (Quốc Anh), executed by an AI agent
- Branch / app SHA / test script SHA / working tree: app `4a17a2ec` with local application changes. Script [tests/e2e/sys-e2e-002.e2e.mjs](../../../../../../../tests/e2e/sys-e2e-002.e2e.mjs) at `4a17a2ec` plus uncommitted changes when first run
- Environment: local `next dev` Storefront http://localhost:3000 and Staff http://localhost:3002, backed by the shared class Supabase through `.env` (values not printed)
- Dataset / role: Demo Customer (`DEMO_CUSTOMER_EMAIL`) and demo Sales Admin (`DEMO_STAFF_EMAIL`) in separate browser sessions; a Published polo; generated PNG artwork
- Preconditions and fixture aliases: Both local apps running. The demo Customer has one open, classified and owned lead. Chromium 159.0.8154.6, 1440 × 900, English interface
- Command or manual procedure: `RUN_DIR=<this run folder> npx playwright test -c tests/e2e/playwright.config.mjs sys-e2e-002` from the repository root
- Previous run / bug / fix reference: none
- Outcome and reason: **FAIL**. First divergence at step 2

| Step | Expected | Observed | Evidence link |
|---|---|---|---|
| 1 | Signed-out visitor chooses Request design service on a product → sign-in, then back to the form for that product | Login page, then the request form with the chosen product | [01_request-form.png](01_request-form.png) |
| 2 | Requirements under 20 characters and a deadline two days ahead → both fields are marked and the typed text is kept | **Mismatch:** expect(locator).toBeVisible() failed  Locator: locator('#err_requirements') | [02_failure.png](02_failure.png) |

## Cleanup and final data checks

The request ends Delivered and its final design stays in the demo Customer's gallery and on the open lead (terminal, kept; no order is placed, so the accepted fee is not charged). If the journey stops before assignment, the request is cancelled. Both sessions are signed out.

## Limits, service usage and follow-up

- Request shapes and responses are summarized; cookies, passwords and tokens are never recorded.
- Supabase: reached only through the local apps' own APIs (no direct SQL, no MCP). No n8n, Vercel, email or paid calls.
- Writes to the shared class database, all synthetic: one design request, one design with two published versions, the accepted fee, and the related events and notifications. Images go from the browser to Storage through signed links, as in normal use; the links are not recorded.
- Desktop Chromium only. Narrow screens and other browsers are not covered.
