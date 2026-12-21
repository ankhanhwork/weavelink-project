# ST-E2E-001 · run-001 · A signed-in employee opens their screens

- Cycle / application / test type / method: outside a QA cycle / Staff / Initial / 03_e2e
- Requirement and case revision: [S08](../../../../../../../docs/spec/screens/S08-staff-login.md), S16, S27, S36, S41, S46, S47, revision 1
- Started / finished: 2026-12-21 11:18:31 to 2026-12-21 11:18:56 (+07:00). Tester: Thanh, executed by an AI agent
- Target / app SHA: hosted Production https://weavelink-staff.vercel.app, `main` `67656555` (the latest deployment of `main` that Vercel reported as completed)
- Environment: Google Chrome 159.0.8154.108 on Windows 11, English interface, shared class database behind the site
- Dataset / role: Staff (undefined)
- Preconditions: The owner signed in by hand in a separate Chrome window. The owner asked for a run on the hosted site
- Command: `node tests/e2e/hosted-readonly.mjs run-001_2026-12-21 ST-E2E-001` ([script](../../../../../../../tests/e2e/hosted-readonly.mjs))
- Previous run / bug / fix reference: None
- Outcome and reason: **FAIL**. First divergence at step 1

| Step | Expected | Observed | Evidence |
|---|---|---|---|
| 1 | Pipeline opens with its own content, no sign-in page, no refused or failed request and no script error | **Mismatch:** sign-in page; 401 /api/sales/pipeline | This file |
| 2 | Customers opens with its own content, no sign-in page, no refused or failed request and no script error | "Customers" | This file |
| 3 | Design workspace opens with its own content, no sign-in page, no refused or failed request and no script error | **Mismatch:** 422 /api/consultant/design-workspace | This file |
| 4 | Products opens with its own content, no sign-in page, no refused or failed request and no script error | "Product" | This file |
| 5 | Contracts opens with its own content, no sign-in page, no refused or failed request and no script error | **Mismatch:** 503 /api/admin/contracts | This file |
| 6 | Profile opens with its own content, no sign-in page, no refused or failed request and no script error | "My profile" | This file |
| 7 | Notifications opens with its own content, no sign-in page, no refused or failed request and no script error | "Notifications 73 unread" | This file |

## Analysis added after the run, 2026-12-21

- Script error: the account was a Sales Admin, but the script read the role wrongly and opened the Sales screens under `/consultant`. Steps 1, 3 and 5 therefore do not describe the Sales Admin screens. The refusal in step 1 is expected. Step 3 needs a design or lead in the address. The role check is corrected.
- Proposed defect, Low, for QA to number: step 5 answers 503 with "Products are temporarily unavailable" instead of a refusal. The database refused the account (`AUTHENTICATION_REQUIRED`, SQLSTATE 28000, 11:18:49), and `errorResponse` in `apps/staff/src/lib/product-admin.ts` turns every unknown database error into that message. The same code is on `dev`. No data was shown, and the menu does not lead a Sales Admin there.
- A second attempt at 11:22 stopped without a result: the test browser could not open a new page while Windows was almost out of memory. The case still needs a retest.

## Cleanup and final data checks

Read-only. The browser stopped every request other than GET and HEAD. The only exception is the sign-out at the end.

## Limits, service usage and follow-up

- One visitor and no load, as test plan §7 requires for hosted sites. Screens are opened, not operated: no form was sent. No screenshot is kept, because signed-in screens show names, email addresses and uploaded files. Saving, ordering, paying and approving stay covered by the local cases.
- Service usage: a small number of page views on Vercel and reads of the shared Supabase through the site. No n8n, email, payment or AI call.
