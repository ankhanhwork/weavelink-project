# ST-UI-004 · run-002 · Regression

2026-12-22 · 19:07–19:11 ICT (+07:00) · cb1185bc · Thanh / Codex · Windows · outside a release cycle

[S16](../../../../../../spec/screens/S16-admin-products.md)–[S19](../../../../../../spec/screens/S19-product-design-rules.md), [S46](../../../../../../spec/screens/S46-production-planning.md), [S47](../../../../../../spec/screens/S47-analytics.md) · [Previous run](../run-001_2026-12-21/result.md) · [Case register](../../../test_cases.md)

**FAIL**. Additional keyboard or contrast findings. BUG-56–57.

Local production build on localhost:3001, branch dev-thanh-staff-qa. Edge 159, English, 1440 × 900 and 360 × 800. Demo sessions only. Navigate to the indicated pages, wait for the main content, compare viewport and document widths, press Tab and scan using axe-core A/AA tags through WCAG 2.2. Expect no page overflow or serious or critical finding. Rows replace record IDs with {id}. Only local Vercel measurement scripts are excluded from the network assessment. No business writes or workflow calls. Logout 200 followed by session 401.

| Role | Route | Width | HTTP | Page width | Findings |
|---|---|---|---|---|---|
| Sales Admin | `/admin/production-planning` | 1440 | 200 | 1440 | color-contrast serious 8, label-content-name-mismatch serious 1 |
| Sales Admin | `/admin/production-planning` | 360 | 200 | 360 | color-contrast serious 8, label-content-name-mismatch serious 1 |
| Sales Admin | `/admin/analytics` | 1440 | 200 | 1440 | label-content-name-mismatch serious 1 |
| Sales Admin | `/admin/analytics` | 360 | 200 | 360 | label-content-name-mismatch serious 1 |
| Sales Admin | `/admin/analytics/intents` | 1440 | 200 | 1440 | label-content-name-mismatch serious 1 |
| Sales Admin | `/admin/analytics/intents` | 360 | 200 | 360 | label-content-name-mismatch serious 1 |
| Sales Admin | `/admin/analytics/journey` | 1440 | 200 | 1440 | label-content-name-mismatch serious 1 |
| Sales Admin | `/admin/analytics/journey` | 360 | 200 | 360 | label-content-name-mismatch serious 1 |
| Sales Admin | `/admin/products` | 1440 | 200 | 1440 | label-content-name-mismatch serious 1 |
| Sales Admin | `/admin/products` | 360 | 200 | 360 | label-content-name-mismatch serious 1 |
| Sales Admin | `/admin/products/new` | 1440 | 200 | 1440 | None |
| Sales Admin | `/admin/products/new` | 360 | 200 | 360 | label-content-name-mismatch serious 1 |
| Sales Admin | `/admin/products/{id}/edit` | 1440 | 200 | 1440 | label-content-name-mismatch serious 1 |
| Sales Admin | `/admin/products/{id}/edit` | 360 | 200 | 360 | label-content-name-mismatch serious 1 |
| Sales Admin | `/admin/products/{id}/design-rules` | 1440 | 200 | 1440 | None |
| Sales Admin | `/admin/products/{id}/design-rules` | 360 | 200 | 360 | label-content-name-mismatch serious 1 |
| Sales Admin | `/admin/products/categories` | 1440 | 200 | 1440 | label-content-name-mismatch serious 1 |
| Sales Admin | `/admin/products/categories` | 360 | 200 | 360 | label-content-name-mismatch serious 1 |

Planning avatars had low contrast. The shared bell used a different accessible count. A product image returned 503 when the custom server ran from the repository root. Verify using the supported app working directory before attributing this to the product.
