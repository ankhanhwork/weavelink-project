# SF-REL-002 · run-001 · Connection lost, server errors and retries when placing an order and submitting a design request

- Cycle / application / test type / method: Cycle 4 / Storefront / Initial / 08_reliability
- Requirement and case revision: §8 of [S30](../../../../../../spec/screens/S30-create-order.md), [S33](../../../../../../spec/screens/S33-order-summary.md) and [S24](../../../../../../spec/screens/S24-design-service-request.md): "Preserve user-entered data after recoverable failures. Confirm destructive actions, disable duplicate submit while pending, and enforce idempotency on the server"; [MFG-06](../../../../../../spec/specs/spec-MFG-06.md) cancellation rule (owner decision 2026-12-18). Case revision 2026-12-21
- Started / finished / time zone / tester: 2026-12-21 05:00 to 05:40 (+07:00). Tester QA (Quốc Anh), executed by an AI agent
- Branch / app SHA / test script SHA / working tree: branch `dev-qa-ui-reliability-ai`, app code `8e1c2d7` (later commits add tests and documents only), no local application changes. Script [tests/reliability/submit-failures.mjs](../../../../../../../tests/reliability/submit-failures.mjs), uncommitted when run
- Environment: local `next dev` Storefront http://localhost:3000 (and Staff http://localhost:3001 for cleanup) on the shared class Supabase through `.env` (values not printed); Playwright 1.65.2, Chromium 159.0.8154.6, 1440 × 900; macOS. Failures are made in the browser with Playwright request routing: the request is dropped before the server ("offline"), answered 500 without reaching the server, or sent to the server with its answer dropped ("lost")
- Dataset / role: demo Customer (`DEMO_CUSTOMER_EMAIL`); demo Sales Admin for cleanup
- Preconditions and fixture aliases: design `3f8e5e4a-…` (polo, from a delivered design request), product `WL-POLO-002`; two fresh synthetic quotes for S33
- Command or manual procedure: `node tests/reliability/submit-failures.mjs <design> <product> <shot folder>` (one earlier start stopped at the first step on a script error, before anything was sent)
- Previous run / bug / fix reference: none
- Outcome and reason: **FAIL**. No duplicate was ever created: one order and one request per flow, and the order button shows "Submitting…" and is disabled while pending. But network failures show the raw text "Failed to fetch" (BUG-41); when an order's answer is lost, the retry tells the Customer to request a new quote although the order exists (BUG-42); and the design request button stays enabled while pending (BUG-43). Cleanup also showed that the Customer cannot cancel these free orders (BUG-44)

| Step | Expected | Observed | Evidence link |
|---|---|---|---|
| 1 | S33 Place order, connection drops: clear error, page and button usable | Alert "Failed to fetch"; page stays, button enabled; no order. **Mismatch:** the message does not say what happened or what to do (BUG-41) | Screenshot outside Git (personal data) |
| 2 | S33 server error 500 | Alert "INTERNAL: Simulated server error"; button enabled; no order | Outside Git |
| 3 | S33 answer lost after the server created the order | The server created SO-2026-0127 (201); the page shows "Failed to fetch" and stays on the summary | Outside Git |
| 4 | Retry after the lost answer: exactly one order and the Customer learns it exists | One order only (count +1). **Mismatch:** the retry shows "QUOTE_UNAVAILABLE: Quote expired or already submitted. Request a new quote." and no link to the order, so the Customer may request a new quote and order twice (BUG-42) | Outside Git |
| 5 | S33 slow server (3 s) and a double click: one request, button disabled while pending | One `POST /api/orders`; the button reads "Submitting…" and is disabled; one order (SO-2026-0128); the page opens the order | This file |
| 6 | S24 connection drops, 500, answer lost: error shown, input kept | "Failed to fetch" / "INTERNAL: Simulated server error" / "Failed to fetch"; the requirement text stays each time; button enabled again | [offline](s24-offline.jpg), [500](s24-500.jpg), [lost](s24-lost.jpg) |
| 7 | Retry after the lost answer: the same request, not a second one | The form resends with the same Idempotency-Key (4 sends, one key); the server returns the request it already made; a success dialog opens; one request | [retry](s24-retry.jpg) |
| 8 | S24 slow server and a double click: button disabled while pending, one request | One `POST`, one request. **Mismatch:** the Submit button is still enabled half a second into the 3-second wait (BUG-43); the form's own guard prevents the second send | This file |
| 9 | Cleanup: the Customer cancels the two test orders (no payment, no fee, Awaiting digital approval) | **Mismatch:** both refused with 409 `CANCEL_REQUEST_REQUIRED` "Design work has started. Use Cancel request on this page.", although the cancellation fee shown is 0 VND and MFG-06 lets the Customer cancel at once when nothing is chargeable (BUG-44). Cancelled instead by the Sales Admin ("Dony may still cancel by itself at no charge"): both Cancelled, no payment created | This file |

## Cleanup and final data checks

Read-only check after cleanup: SO-2026-0127 and SO-2026-0128 Cancelled with no payment; the two synthetic requests with "SF-REL-002" in their text Cancelled by the Customer; the source design request `b5773c96-…` still Delivered (untouched). Two synthetic quotes left to expire.

## Limits, service usage and follow-up

- Failures were simulated in the browser; a real network loss between the app server and the database was not tested.
- S33 screenshots show the demo account's name and are kept outside Git under `.local/ui-raw/`.
- BUG-44 may need the owner to confirm whether orders from a free (Simple) design request count as "design work started".
- No n8n, Vercel, email or paid calls.
