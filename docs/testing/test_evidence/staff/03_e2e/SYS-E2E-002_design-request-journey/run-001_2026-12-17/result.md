# SYS-E2E-002 · run-001 · Design request journey in the browser

- Cycle / application / test type / method: Cycle 3 / Storefront and Staff (shared) / Initial / 03_e2e
- Requirement and case revision: [MFG-05](../../../../../../../docs/spec/specs/spec-MFG-05.md); [S24](../../../../../../../docs/spec/screens/S24-design-service-request.md); [S26](../../../../../../../docs/spec/screens/S26-design-request-detail.md) acceptance 1, 3, 4, 7 and 8; [S27](../../../../../../../docs/spec/screens/S27-admin-sales-pipeline.md) §3.11; [S29](../../../../../../../docs/spec/screens/S29-staff-design-workspace.md). Case revision 2026-12-17
- Started / finished / time zone / tester: 2026-12-17 15:35:04 (+07:00) to 2026-12-17 15:36:17 (+07:00). Tester QA (Quốc Anh), executed by an AI agent
- Branch / app SHA / test script SHA / working tree: app `1e977f7`, no local application changes. Script [tests/e2e/sys-e2e-002.e2e.mjs](../../../../../../../tests/e2e/sys-e2e-002.e2e.mjs) at `1e977f7` plus uncommitted changes when first run
- Environment: local `next dev` Storefront http://localhost:3000 and Staff http://localhost:3001, backed by the shared class Supabase through `.env` (values not printed)
- Dataset / role: Demo Customer (`DEMO_CUSTOMER_EMAIL`) and demo Sales Admin (`DEMO_STAFF_EMAIL`) in separate browser sessions; a Published polo; generated PNG artwork
- Preconditions and fixture aliases: Both local apps running. The demo Customer has one open, classified and owned lead. Chromium 159.0.8154.6, 1440 × 900, English interface
- Command or manual procedure: `RUN_DIR=<this run folder> npx playwright test -c tests/e2e/playwright.config.mjs sys-e2e-002` from the repository root
- Previous run / bug / fix reference: none
- Outcome and reason: **PASS**. Every step met its expectation

| Step | Expected | Observed | Evidence link |
|---|---|---|---|
| 1 | Signed-out visitor chooses Request design service on a product → sign-in, then back to the form for that product | Login page, then the request form with the chosen product | [01_request-form.png](01_request-form.png) |
| 2 | Requirements under 20 characters, then a deadline two days ahead → a clear error each time and the typed text is kept | INVALID_REQUIREMENTS: Requirements must contain 20–5000 characters.; INVALID_DEADLINE: Choose a valid date at least three calendar days ahead. | [02_validation.png](02_validation.png) |
| 3 | A valid request with a reference image → the request page shows Submitted and the reference image | Request DR-8C5EA239, Submitted, reference image displayed | [03_submitted.png](03_submitted.png) |
| 4 | Sales Admin signs in, finds the request by its DR number in the Sales Pipeline and opens the full case | DR-8C5EA239 found; Submitted, same requirements as the Customer typed | [04_staff-case.png](04_staff-case.png) |
| 5 | Sales Admin starts the review and assesses it as Complex with a 150,000 VND fee → Fee proposed | Under review → Fee proposed; Design fee 150.000 VND · proposal v1, awaiting customer | [05_fee-proposed.png](05_fee-proposed.png) |
| 6 | Customer sees the proposed fee and accepts it → Assigned, and the request can no longer be cancelled | Fee 150.000 ₫; asked "confirm: Accept the design service fee of 150.000 ₫?"; then Assigned, no Accept or Cancel button | [06_fee-accepted.png](06_fee-accepted.png) |
| 7 | Staff opens the design workspace from the request and saves version 1 as a private draft | Version 1 · Draft, artwork displayed | [07_draft-v1.png](07_draft-v1.png) |
| 8 | The Customer cannot see the private draft | No shared versions yet, nothing to approve | [08_draft-hidden.png](08_draft-hidden.png) |
| 9 | Staff shares version 1 → the Customer sees the proof with its fabric and can approve or ask for changes | Shared For Review; 100% cotton · Black fabric · Direct print | [09_shared-v1.png](09_shared-v1.png) |
| 10 | Customer requests a revision → it appears in the conversation and version 1 can no longer be approved | Change request and colour shown; no approve button | [10_revision-requested.png](10_revision-requested.png) |
| 11 | Approving version 1 from a tab opened earlier → refused, the revision request stands | REVIEW_CONFLICT: This version was already decided or has changed. Reload the request. | [11_old-tab-refused.png](11_old-tab-refused.png) |
| 12 | Staff reads the revision request, replies, then saves and shares version 2 | Reply saved; Version 2 · SharedForReview; version 1 is Superseded | [12_shared-v2.png](12_shared-v2.png) |
| 13 | Customer sees version 2 as current, version 1 as previous and the reply, then approves version 2 | Asked "confirm: Approve design V2? This exact version becomes the delivered design."; then Approved, with an order link (not used) | [13_approved-v2.png](13_approved-v2.png) |
| 14 | Both sites agree: the request is Delivered, the design is orderable, and the fee is accepted | Customer Delivered, Staff Delivered; design Orderable; Design fee 150.000 VND · accepted (proposal v1) 17/12/2026 | [14_staff-delivered.png](14_staff-delivered.png) |

## Cleanup and final data checks

The request ends Delivered and its approved design stays in the demo Customer's gallery and on the open lead (terminal, kept; no order is placed, so the accepted fee is not charged). If the journey stops before assignment, the request is cancelled. Both sessions are signed out.

## Limits, service usage and follow-up

- Request shapes and responses are summarized; cookies, passwords and tokens are never recorded.
- Supabase: reached only through the local apps' own APIs (no direct SQL, no MCP). No n8n, Vercel, email or paid calls.
- Writes to the shared class database, all synthetic: one design request, one design with two versions, one feedback, one reply, the accepted fee, and the related events and notifications. Images go from the browser to Storage through signed links, as in normal use; the links are not recorded.
- Observation: the browser asked twice whether to leave the design workspace although version 1 and version 2 were already saved ([07_draft-v1.png](07_draft-v1.png) still shows the chosen file). Logged as BUG-22. The request form still mentions Reseller Shops ([01_request-form.png](01_request-form.png)), logged as BUG-23.
- Desktop Chromium only. Narrow screens and other browsers are not covered.
