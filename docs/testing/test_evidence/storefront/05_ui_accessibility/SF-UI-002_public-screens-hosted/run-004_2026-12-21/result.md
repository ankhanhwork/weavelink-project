# SF-UI-002 · run-004 · Public Storefront screens on a computer and a phone

- Cycle / application / test type / method: outside a QA cycle / Storefront / Retest / 05_ui_accessibility
- Requirement and case revision: [S01](../../../../../../../docs/spec/screens/S01-home-page.md), [S14](../../../../../../../docs/spec/screens/S14-product-catalog.md), [S05](../../../../../../../docs/spec/screens/S05-customer-login.md), section 8, revision 2
- Started / finished: 2026-12-21 11:35:54 to 2026-12-21 11:36:36 (+07:00). Tester: Thanh, executed by an AI agent
- Target / app SHA: hosted Production https://weavelink-storefront.vercel.app, `main` `67656555` (the latest deployment of `main` that Vercel reported as completed)
- Environment: Google Chrome 159.0.8154.108 on Windows 11, English interface, shared class database behind the site
- Dataset / role: Guest, no account
- Preconditions: Signed out, a new browser session for each screen. The owner asked for a run on the hosted site
- Command: `node tests/e2e/hosted-readonly.mjs run-004_2026-12-21 SF-UI-002` ([script](../../../../../../../tests/e2e/hosted-readonly.mjs))
- Previous run / bug / fix reference: [run-003](../run-003_2026-12-21/result.md), which also reported a hidden text on Home by mistake
- Outcome and reason: **FAIL**. First divergence at step 6

| Step | Expected | Observed | Evidence |
|---|---|---|---|
| 1 | Home at 1440px: no sideways scrolling, no text cut off at the edge, one main heading, a page language, all images loaded with alternative text, every control named, no script error | As expected | [home-1440.jpg](home-1440.jpg) |
| 2 | Home at 360px: no sideways scrolling, no text cut off at the edge, one main heading, a page language, all images loaded with alternative text, every control named, no script error | As expected | [home-360.jpg](home-360.jpg) |
| 3 | Catalog at 1440px: no sideways scrolling, no text cut off at the edge, one main heading, a page language, all images loaded with alternative text, every control named, no script error | As expected | [catalog-1440.jpg](catalog-1440.jpg) |
| 4 | Catalog at 360px: no sideways scrolling, no text cut off at the edge, one main heading, a page language, all images loaded with alternative text, every control named, no script error | As expected | [catalog-360.jpg](catalog-360.jpg) |
| 5 | Contact at 1440px: no sideways scrolling, no text cut off at the edge, one main heading, a page language, all images loaded with alternative text, every control named, no script error | As expected | [contact-1440.jpg](contact-1440.jpg) |
| 6 | Contact at 360px: no sideways scrolling, no text cut off at the edge, one main heading, a page language, all images loaded with alternative text, every control named, no script error | **Mismatch:** 22 texts cut off, such as "Have a uniform question? We ha" | [contact-360.jpg](contact-360.jpg) |
| 7 | Sign in at 1440px: no sideways scrolling, no text cut off at the edge, one main heading, a page language, all images loaded with alternative text, every control named, no script error | As expected | [sign-in-1440.jpg](sign-in-1440.jpg) |
| 8 | Sign in at 360px: no sideways scrolling, no text cut off at the edge, one main heading, a page language, all images loaded with alternative text, every control named, no script error | As expected | [sign-in-360.jpg](sign-in-360.jpg) |
| 9 | Sign up at 1440px: no sideways scrolling, no text cut off at the edge, one main heading, a page language, all images loaded with alternative text, every control named, no script error | As expected | [sign-up-1440.jpg](sign-up-1440.jpg) |
| 10 | Sign up at 360px: no sideways scrolling, no text cut off at the edge, one main heading, a page language, all images loaded with alternative text, every control named, no script error | As expected | [sign-up-360.jpg](sign-up-360.jpg) |
| 11 | The sign-in form works with the keyboard: Tab reaches email, password and Sign in, each with a visible focus mark | Email address → Password → Show password → Forgot password? → Sign in* | This file |

## Observations, not logged as defects

- 4 controls are smaller than 24 × 24 px: Catalog 1440px a "Home"; Catalog 1440px a "Clear all"; Catalog 360px a "Home"; Catalog 360px a "Clear all".

## Analysis added after the run, 2026-12-21

- Proposed defect, Medium, for QA to number: on a phone the Contact screen hides part of its text, and it cannot be reached by scrolling. At 360, 390 and 430px the heading runs 115, 85 and 45px past the visible edge. Phone numbers, links and the contact form are affected too. See [contact-360.jpg](contact-360.jpg).
- Likely cause: the panel in `apps/storefront/src/app/contact/page.tsx` always uses two columns (`grid-cols-[1fr_1.1fr]`) and hides what does not fit.
- `dev` `09d44b5e`, checked on localhost at 375px: the heading now fits, but the email addresses and links are still cut off, by up to 80px for `dongphuc@dony.vn`. The same two columns are used there.

## Cleanup and final data checks

Read-only. The browser stopped every request other than GET and HEAD, so no record, design, order or visit was written.

## Limits, service usage and follow-up

- One visitor and no load, as test plan §7 requires for hosted sites. Signed-in screens are not covered here.
- Service usage: a small number of page views on Vercel and reads of the shared Supabase through the site. No n8n, email, payment or AI call.
