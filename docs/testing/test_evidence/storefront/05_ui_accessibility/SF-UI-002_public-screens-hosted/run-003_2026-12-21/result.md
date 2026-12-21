# SF-UI-002 · run-003 · Public Storefront screens on a computer and a phone

- Cycle / application / test type / method: outside a QA cycle / Storefront / Retest / 05_ui_accessibility
- Requirement and case revision: [S01](../../../../../../../docs/spec/screens/S01-home-page.md), [S14](../../../../../../../docs/spec/screens/S14-product-catalog.md), [S05](../../../../../../../docs/spec/screens/S05-customer-login.md), section 8, revision 2
- Started / finished: 2026-12-21 11:34:09 to 2026-12-21 11:34:51 (+07:00). Tester: Thanh, executed by an AI agent
- Target / app SHA: hosted Production https://weavelink-storefront.vercel.app, `main` `67656555` (the latest deployment of `main` that Vercel reported as completed)
- Environment: Google Chrome 159.0.8154.108 on Windows 11, English interface, shared class database behind the site
- Dataset / role: Guest, no account
- Preconditions: Signed out, a new browser session for each screen. The owner asked for a run on the hosted site
- Command: `node tests/e2e/hosted-readonly.mjs run-003_2026-12-21 SF-UI-002` ([script](../../../../../../../tests/e2e/hosted-readonly.mjs))
- Previous run / bug / fix reference: [run-002](../run-002_2026-12-21/result.md). Revision 2 of the case adds the check for text cut off at the edge
- Outcome and reason: **FAIL**. First divergence at step 2

| Step | Expected | Observed | Evidence |
|---|---|---|---|
| 1 | Home at 1440px: no sideways scrolling, no text cut off at the edge, one main heading, a page language, all images loaded with alternative text, every control named, no script error | As expected | [home-1440.jpg](home-1440.jpg) |
| 2 | Home at 360px: no sideways scrolling, no text cut off at the edge, one main heading, a page language, all images loaded with alternative text, every control named, no script error | **Mismatch:** 1 texts cut off, such as "Example order: 120 navy polos," | [home-360.jpg](home-360.jpg) |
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

- Contact at 360px is a real defect, see [run-004](../run-004_2026-12-21/result.md).
- Home at 360px is a false alarm: the reported text is a hidden copy for screen readers. The check was corrected and repeated in run-004.

## Cleanup and final data checks

Read-only. The browser stopped every request other than GET and HEAD, so no record, design, order or visit was written.

## Limits, service usage and follow-up

- One visitor and no load, as test plan §7 requires for hosted sites. Signed-in screens are not covered here.
- Service usage: a small number of page views on Vercel and reads of the shared Supabase through the site. No n8n, email, payment or AI call.
