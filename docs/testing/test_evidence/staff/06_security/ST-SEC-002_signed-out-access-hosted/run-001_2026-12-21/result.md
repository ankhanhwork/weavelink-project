# ST-SEC-002 · run-001 · A signed-out visitor cannot reach Staff data

- Cycle / application / test type / method: outside a QA cycle / Staff / Initial / 06_security
- Requirement and case revision: [S08](../../../../../../../docs/spec/screens/S08-staff-login.md), SR-001 of the Staff screens, revision 1
- Started / finished: 2026-12-21 11:12:51 to 2026-12-21 11:13:46 (+07:00). Tester: Thanh, executed by an AI agent
- Target / app SHA: hosted Production https://weavelink-staff.vercel.app, `main` `67656555` (the latest deployment of `main` that Vercel reported as completed)
- Environment: Google Chrome 159.0.8154.108 on Windows 11, English interface, shared class database behind the site
- Dataset / role: Guest, no account
- Preconditions: Signed out, a new browser session for each screen. The owner asked for a run on the hosted site
- Command: `node tests/e2e/hosted-readonly.mjs run-001_2026-12-21 ST-SEC-002` ([script](../../../../../../../tests/e2e/hosted-readonly.mjs))
- Previous run / bug / fix reference: None
- Outcome and reason: **PASS**. Every step met its expectation

| Step | Expected | Observed | Evidence |
|---|---|---|---|
| 1 | `/` shows no protected record: it opens sign-in, or says "Please sign in" | Sign-in page | This file |
| 2 | `/admin/orders` shows no protected record: it opens sign-in, or says "Please sign in" | Sign-in page | This file |
| 3 | `/admin/orders/{unknown id}` shows no protected record: it opens sign-in, or says "Please sign in" | Sign-in page | This file |
| 4 | `/admin/pipeline` shows no protected record: it opens sign-in, or says "Please sign in" | Sign-in page | This file |
| 5 | `/admin/products` shows no protected record: it opens sign-in, or says "Please sign in" | Sign-in page | This file |
| 6 | `/admin/customers` shows no protected record: it opens sign-in, or says "Please sign in" | Sign-in page | This file |
| 7 | `/admin/contracts` shows no protected record: it opens sign-in, or says "Please sign in" | Stays on the screen with "Please sign in" and no record; 1 data request refused with 401 | [admin-contracts.jpg](admin-contracts.jpg) |
| 8 | `/admin/payments` shows no protected record: it opens sign-in, or says "Please sign in" | Stays on the screen with "Please sign in" and no record; 1 data request refused with 401 | [admin-payments.jpg](admin-payments.jpg) |
| 9 | `/admin/analytics` shows no protected record: it opens sign-in, or says "Please sign in" | Stays on the screen with "Please sign in" and no record; 1 data request refused with 401 | [admin-analytics.jpg](admin-analytics.jpg) |
| 10 | `/admin/production-planning` shows no protected record: it opens sign-in, or says "Please sign in" | Stays on the screen with "Please sign in" and no record; 1 data request refused with 401 | [admin-production-planning.jpg](admin-production-planning.jpg) |
| 11 | `/consultant/pipeline` shows no protected record: it opens sign-in, or says "Please sign in" | Sign-in page | This file |
| 12 | `/consultant/design-workspace` shows no protected record: it opens sign-in, or says "Please sign in" | Sign-in page | This file |
| 13 | `/system/staff` shows no protected record: it opens sign-in, or says "Please sign in" | Sign-in page | This file |
| 14 | `/system/logs` shows no protected record: it opens sign-in, or says "Please sign in" | Sign-in page | This file |
| 15 | `/system/configuration` shows no protected record: it opens sign-in, or says "Please sign in" | Sign-in page | This file |
| 16 | `/profile` shows no protected record: it opens sign-in, or says "Please sign in" | Sign-in page | This file |
| 17 | `/notifications` shows no protected record: it opens sign-in, or says "Please sign in" | Sign-in page | This file |
| 18 | 13 data addresses answer 401 without a session: `/api/auth/session`, `/api/admin/orders`, `/api/admin/orders/{id}`, `/api/sales/pipeline`, `/api/admin/products`, `/api/admin/contracts`, `/api/admin/payments`, `/api/admin/analytics`, `/api/admin/batches`, `/api/system/staff`, `/api/system/logs`, `/api/system/configuration`, `/api/notifications` | 13 of 13 answer 401 AUTHENTICATION_REQUIRED | This file |
| 19 | A made-up session cookie is refused | 401 | This file |
| 20 | The internal addresses `/metrics` and `/.env` are not served | 404 and 404 | This file |
| 21 | Plain http is sent to https, and the browser is told to stay on https | 308 to https:, Strict-Transport-Security set | This file |

## Observations, not logged as defects

- The home response does not set content-security-policy, x-frame-options, x-content-type-options, referrer-policy. No requirement asks for them; they are common hardening.
- `/admin/contracts`, `/admin/payments`, `/admin/analytics`, `/admin/production-planning` stay on the empty screen while the other screens open sign-in. Nothing is disclosed, but the visitor has to find the sign-in link. QA can decide whether to align them.

## Cleanup and final data checks

Read-only. The browser stopped every request other than GET and HEAD, so no record, design, order or visit was written.

## Limits, service usage and follow-up

- One visitor and no load, as test plan §7 requires for hosted sites. Signed-in screens are not covered here.
- Service usage: a small number of page views on Vercel and reads of the shared Supabase through the site. No n8n, email, payment or AI call.
