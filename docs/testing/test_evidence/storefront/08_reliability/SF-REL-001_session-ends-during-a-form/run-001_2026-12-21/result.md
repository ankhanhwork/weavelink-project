# SF-REL-001 · run-001 · Customer session ends while a form is open

- Cycle / application / test type / method: Cycle 4 / Storefront / Initial / 08_reliability
- Requirement and case revision: [MFG-01](../../../../../../spec/specs/spec-MFG-01.md) BR-004, acceptance "Missing authentication returns 401"; §4 and §8 of [S24](../../../../../../spec/screens/S24-design-service-request.md) and [S33](../../../../../../spec/screens/S33-order-summary.md) ("Preserve user-entered data after recoverable failures"). Case revision 2026-12-21
- Started / finished / time zone / tester: 2026-12-21 04:00 to 04:20 (+07:00). Tester QA (Quốc Anh), executed by an AI agent
- Branch / app SHA / test script SHA / working tree: branch `dev-qa-ui-reliability-ai`, app code `8e1c2d7` (later commits add tests and documents only), no local application changes. Script [tests/reliability/session-revoked.mjs](../../../../../../../tests/reliability/session-revoked.mjs), uncommitted when run
- Environment: local `next dev` Storefront http://localhost:3000 on the shared class Supabase through `.env` (values not printed); Playwright 1.65.2, Chromium 159.0.8154.6, 1440 × 900; macOS
- Dataset / role: demo Customer (`DEMO_CUSTOMER_EMAIL`)
- Preconditions and fixture aliases: design `3f8e5e4a-…`, product `WL-POLO-002`. The session is ended the way a second tab would end it: the same session signs out through `/api/auth/logout` while the form stays open. The 30-minute idle expiry itself was not waited for
- Command or manual procedure: `node tests/reliability/session-revoked.mjs storefront <design> <product> <shot folder>`
- Previous run / bug / fix reference: none
- Outcome and reason: **FAIL**. The server refuses both submits with 401 and writes nothing, the page says the session ended, and the typed request stays on the page. But the page offers no way to sign in: the message has no link and the header still shows the signed-in menu (BUG-39). After signing in from `/login` the Customer returns to the form, but what was typed is gone

| Step | Expected | Observed | Evidence link |
|---|---|---|---|
| 1 | S24: fill the design request, end the session, submit → 401, nothing created | `POST /api/design-requests` 401; no request created | This file |
| 2 | The page says the session ended | Alert "AUTHENTICATION_REQUIRED: Your session has ended. Sign in again." with a request id | [screenshot](01_s24-session-ended.jpg) |
| 3 | The page offers sign-in | **Mismatch:** no visible sign-in link; the header still shows Home, Catalog, My designs, My orders, the bell and the account button. A sign-in link with the right return path exists in the page but is hidden (BUG-39) | [screenshot](01_s24-session-ended.jpg) |
| 4 | Input kept where the contract keeps it | The requirement text and phone stay in the form after the refusal | This file |
| 5 | After sign-in the Customer returns to the form | `/login?return_to=/design-requests/new?product_id=…` signs in and lands back on the form, but the typed values are empty again | This file |
| 6 | S33: open a fresh quote's summary, end the session, press Place order → 401, no order | `POST /api/orders` 401, alert "Your session has ended. Sign in again."; the Customer's order count is 98 before and 98 after | Screenshot outside Git (personal data) |

## Cleanup and final data checks

No design request and no order were created. One synthetic quote (`19573a64-…`, 50 garments) was created for step 6 and left to expire. The test sessions were signed out.

## Limits, service usage and follow-up

- Idle (30 minutes) and absolute (24 hours) expiry were not waited for; signing out from another tab ends the same server session.
- The S33 screenshot shows the demo account's name and is kept outside Git under `.local/ui-raw/`.
- No n8n, Vercel, email or paid calls.
