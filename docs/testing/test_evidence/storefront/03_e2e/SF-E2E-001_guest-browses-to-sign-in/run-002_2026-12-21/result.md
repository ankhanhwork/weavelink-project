# SF-E2E-001 · run-002 · A guest finds a product and is asked to sign in

- Cycle / application / test type / method: outside a QA cycle / Storefront / Retest / 03_e2e
- Requirement and case revision: [S01](../../../../../../../docs/spec/screens/S01-home-page.md), [S14](../../../../../../../docs/spec/screens/S14-product-catalog.md), [S15](../../../../../../../docs/spec/screens/S15-product-detail.md), [S05](../../../../../../../docs/spec/screens/S05-customer-login.md), revision 1
- Started / finished: 2026-12-21 11:10:20 to 2026-12-21 11:11:26 (+07:00). Tester: Thanh, executed by an AI agent
- Target / app SHA: hosted Production https://weavelink-storefront.vercel.app, `main` `67656555` (the latest deployment of `main` that Vercel reported as completed)
- Environment: Google Chrome 159.0.8154.108 on Windows 11, English interface, shared class database behind the site
- Dataset / role: Guest; 12 Published styles
- Preconditions: Signed out, one new browser session. The owner asked for a run on the hosted site
- Command: `node tests/e2e/hosted-readonly.mjs run-002_2026-12-21 SF-E2E-001` ([script](../../../../../../../tests/e2e/hosted-readonly.mjs))
- Previous run / bug / fix reference: [run-001](../run-001_2026-12-21/result.md), a script error: too many pages opened at once and the next click came too early
- Outcome and reason: **PASS**. Every step met its expectation

| Step | Expected | Observed | Evidence |
|---|---|---|---|
| 1 | Home opens with the main navigation, Sign in and Sign up | 200, 4 navigation links | [01_home.jpg](01_home.jpg) |
| 2 | Catalog in the navigation shows as many products as the catalog data | 12 cards, 12 in the data | [02_catalog.jpg](02_catalog.jpg) |
| 3 | Sorting by price, low to high, puts the cards in price order | 49000, 49000, 115000, 115000, 115000, 130000, 196000, 196000, 219000, 219000, 253000, 283000 | This file |
| 4 | The Headwear category shows only its own styles | 2 shown, 2 announced | This file |
| 5 | The Finder finds a product by its SKU | 1 suggestion for WL-WORK-104 | [03_finder.jpg](03_finder.jpg) |
| 6 | The product page shows the name, the SKU price and the photos, and survives a reload | "Workwear shirt", 196.000 ₫ shown | [04_product.jpg](04_product.jpg) |
| 7 | Customize asks the guest to sign in and remembers the product | "Customize this product" opens sign-in, return address /designs/new | [05_sign-in.jpg](05_sign-in.jpg) |
| 8 | An unknown product answers 404 with a way back | 404 | [06_not-found.jpg](06_not-found.jpg) |
| 9 | No page of the journey raised a script error or a server error | None | This file |

## Observations, not logged as defects

- The browser logged an animation between two pages that the next click cut short. Nothing is visible to the visitor.

## Cleanup and final data checks

Read-only. The browser stopped every request other than GET and HEAD, so no record, design, order or visit was written.

## Limits, service usage and follow-up

- One visitor and no load, as test plan §7 requires for hosted sites. Signed-in screens are not covered here.
- Service usage: a small number of page views on Vercel and reads of the shared Supabase through the site. No n8n, email, payment or AI call.
