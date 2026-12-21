# ST-UI-001 · run-001 · Staff sign-in screens on a computer and a phone

- Cycle / application / test type / method: outside a QA cycle / Staff / Initial / 05_ui_accessibility
- Requirement and case revision: [S08](../../../../../../../docs/spec/screens/S08-staff-login.md), section 8, revision 1
- Started / finished: 2026-12-21 11:01:29 to 2026-12-21 11:02:28 (+07:00). Tester: Thanh, executed by an AI agent
- Target / app SHA: hosted Production https://weavelink-staff.vercel.app, `main` `67656555` (the latest deployment of `main` that Vercel reported as completed)
- Environment: Google Chrome 159.0.8154.108 on Windows 11, English interface, shared class database behind the site
- Dataset / role: Guest, no account
- Preconditions: Signed out, a new browser session for each screen. The owner asked for a run on the hosted site
- Command: `node tests/e2e/hosted-readonly.mjs public run-001_2026-12-21` ([script](../../../../../../../tests/e2e/hosted-readonly.mjs))
- Previous run / bug / fix reference: None
- Outcome and reason: **PASS**. Every step met its expectation

| Step | Expected | Observed | Evidence |
|---|---|---|---|
| 1 | Sign in at 1440px: no sideways scrolling, one main heading, a page language, all images loaded with alternative text, every control named, no script error | As expected | [sign-in-1440.jpg](sign-in-1440.jpg) |
| 2 | Sign in at 360px: no sideways scrolling, one main heading, a page language, all images loaded with alternative text, every control named, no script error | As expected | [sign-in-360.jpg](sign-in-360.jpg) |
| 3 | Forgot password at 1440px: no sideways scrolling, one main heading, a page language, all images loaded with alternative text, every control named, no script error | As expected | [forgot-password-1440.jpg](forgot-password-1440.jpg) |
| 4 | Forgot password at 360px: no sideways scrolling, one main heading, a page language, all images loaded with alternative text, every control named, no script error | As expected | [forgot-password-360.jpg](forgot-password-360.jpg) |
| 5 | The sign-in form works with the keyboard: Tab reaches email, password and Sign in, each with a visible focus mark | Email address → Password → Sign in* | This file |

## Cleanup and final data checks

Read-only. The browser stopped every request other than GET and HEAD, so no record, design, order or visit was written.

## Limits, service usage and follow-up

- One visitor and no load, as test plan §7 requires for hosted sites. Signed-in screens are not covered here.
- Service usage: a small number of page views on Vercel and reads of the shared Supabase through the site. No n8n, email, payment or AI call.
