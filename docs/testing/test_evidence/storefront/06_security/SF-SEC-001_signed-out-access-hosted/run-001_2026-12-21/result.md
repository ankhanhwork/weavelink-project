# SF-SEC-001 · run-001 · A signed-out visitor cannot reach customer data

- Cycle / application / test type / method: outside a QA cycle / Storefront / Initial / 06_security
- Requirement and case revision: [S05](../../../../../../../docs/spec/screens/S05-customer-login.md), SR-001 of the customer screens, revision 1
- Started / finished: 2026-12-21 11:03:53 to 2026-12-21 11:04:58 (+07:00). Tester: Thanh, executed by an AI agent
- Target / app SHA: hosted Production https://weavelink-storefront.vercel.app, `main` `67656555` (the latest deployment of `main` that Vercel reported as completed)
- Environment: Google Chrome 159.0.8154.108 on Windows 11, English interface, shared class database behind the site
- Dataset / role: Guest, no account
- Preconditions: Signed out, a new browser session for each screen. The owner asked for a run on the hosted site
- Command: `node tests/e2e/hosted-readonly.mjs public run-001_2026-12-21` ([script](../../../../../../../tests/e2e/hosted-readonly.mjs))
- Previous run / bug / fix reference: None
- Outcome and reason: **PASS**. Every step met its expectation

| Step | Expected | Observed | Evidence |
|---|---|---|---|
| 1 | `/orders` shows no protected record: it opens sign-in, or says "Please sign in" | Sign-in page | This file |
| 2 | `/orders/{unknown id}` shows no protected record: it opens sign-in, or says "Please sign in" | Sign-in page | This file |
| 3 | `/orders/new?design_id={unknown id}` shows no protected record: it opens sign-in, or says "Please sign in" | Sign-in page | This file |
| 4 | `/designs` shows no protected record: it opens sign-in, or says "Please sign in" | Sign-in page | This file |
| 5 | `/design-requests/{unknown id}` shows no protected record: it opens sign-in, or says "Please sign in" | Sign-in page | This file |
| 6 | `/profile` shows no protected record: it opens sign-in, or says "Please sign in" | Sign-in page | This file |
| 7 | `/notifications` shows no protected record: it opens sign-in, or says "Please sign in" | Sign-in page | This file |
| 8 | 8 data addresses answer 401 without a session: `/api/auth/session`, `/api/auth/profile`, `/api/orders`, `/api/orders/{id}`, `/api/designs`, `/api/designs/workspace`, `/api/design-requests/{id}`, `/api/notifications` | 8 of 8 answer 401 AUTHENTICATION_REQUIRED | This file |
| 9 | A made-up session cookie is refused | 401 | This file |
| 10 | The internal addresses `/metrics` and `/.env` are not served | 404 and 404 | This file |
| 11 | Plain http is sent to https, and the browser is told to stay on https | 308 to https:, Strict-Transport-Security set | This file |

## Observations, not logged as defects

- The home response does not set content-security-policy, x-frame-options, x-content-type-options, referrer-policy. No requirement asks for them; they are common hardening.

## Cleanup and final data checks

Read-only. The browser stopped every request other than GET and HEAD, so no record, design, order or visit was written.

## Limits, service usage and follow-up

- One visitor and no load, as test plan §7 requires for hosted sites. Signed-in screens are not covered here.
- Service usage: a small number of page views on Vercel and reads of the shared Supabase through the site. No n8n, email, payment or AI call.
