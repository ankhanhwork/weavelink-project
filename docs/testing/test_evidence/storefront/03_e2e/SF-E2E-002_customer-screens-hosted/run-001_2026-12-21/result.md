# SF-E2E-002 · run-001 · A signed-in Customer opens their screens

- Cycle / application / test type / method: outside a QA cycle / Storefront / Initial / 03_e2e
- Requirement and case revision: [S05](../../../../../../../docs/spec/screens/S05-customer-login.md), S11, S25, S34, S35, revision 1
- Started / finished: 2026-12-21 11:17:57 to 2026-12-21 11:18:31 (+07:00). Tester: Thanh, executed by an AI agent
- Target / app SHA: hosted Production https://weavelink-storefront.vercel.app, `main` `67656555` (the latest deployment of `main` that Vercel reported as completed)
- Environment: Google Chrome 159.0.8154.108 on Windows 11, English interface, shared class database behind the site
- Dataset / role: Customer (Customer)
- Preconditions: The owner signed in by hand in a separate Chrome window. The owner asked for a run on the hosted site
- Command: `node tests/e2e/hosted-readonly.mjs run-001_2026-12-21 SF-E2E-002` ([script](../../../../../../../tests/e2e/hosted-readonly.mjs))
- Previous run / bug / fix reference: None
- Outcome and reason: **PASS**. Every step met its expectation

| Step | Expected | Observed | Evidence |
|---|---|---|---|
| 1 | Catalog opens with its own content, no sign-in page, no refused or failed request and no script error | "PRODUCT CATALOG" | This file |
| 2 | My designs opens with its own content, no sign-in page, no refused or failed request and no script error | "My designs" | This file |
| 3 | My orders opens with its own content, no sign-in page, no refused or failed request and no script error | "MY ORDERS" | This file |
| 4 | Order detail opens with its own content, no sign-in page, no refused or failed request and no script error | One record opened | This file |
| 5 | Profile opens with its own content, no sign-in page, no refused or failed request and no script error | "My info" | This file |
| 6 | Notifications opens with its own content, no sign-in page, no refused or failed request and no script error | "Notifications" | This file |

## Cleanup and final data checks

Read-only. The browser stopped every request other than GET and HEAD. The only exception is the sign-out at the end.

## Limits, service usage and follow-up

- One visitor and no load, as test plan §7 requires for hosted sites. Screens are opened, not operated: no form was sent. No screenshot is kept, because signed-in screens show names, email addresses and uploaded files. Saving, ordering, paying and approving stay covered by the local cases.
- Service usage: a small number of page views on Vercel and reads of the shared Supabase through the site. No n8n, email, payment or AI call.
