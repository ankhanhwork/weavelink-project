# ST-UI-003 · run-003 · Retest

2026-12-22 · 19:30–19:32 ICT (+07:00) · 65f1fe0e · Thanh / Codex · Windows · outside a release cycle

[S36](../../../../../../spec/screens/S36-staff-orders.md)–[S45](../../../../../../spec/screens/S45-contract-template-edit.md) · [Previous run](../run-002_2026-12-22/result.md) · [Case register](../../../test_cases.md)

**PASS**. 18/18 viewport checks, developer scope only. BUG-56–58

Local production build on localhost:3001, branch dev-thanh-staff-qa. Edge 159, English, 1440 × 900 and 360 × 800. Demo sessions only. Navigate to the indicated pages, wait for the main content, compare viewport and document widths, press Tab and scan using axe-core A/AA tags through WCAG 2.2. Expect no page overflow or serious or critical finding. Rows replace record IDs with {id}. Only local Vercel measurement scripts are excluded from the network assessment. No business writes or workflow calls. Logout 200 followed by session 401.

| Role | Route | Width | HTTP | Page width | Findings |
|---|---|---|---|---|---|
| Sales Admin | `/admin/orders` | 1440 | 200 | 1440 | None |
| Sales Admin | `/admin/orders` | 360 | 200 | 360 | None |
| Sales Admin | `/admin/orders/{id}` | 1440 | 200 | 1440 | None |
| Sales Admin | `/admin/orders/{id}` | 360 | 200 | 360 | None |
| Sales Admin | `/admin/contracts` | 1440 | 200 | 1440 | None |
| Sales Admin | `/admin/contracts` | 360 | 200 | 360 | None |
| Sales Admin | `/admin/contracts/{id}` | 1440 | 200 | 1440 | None |
| Sales Admin | `/admin/contracts/{id}` | 360 | 200 | 360 | None |
| Sales Admin | `/admin/contracts?tab=templates` | 1440 | 200 | 1440 | None |
| Sales Admin | `/admin/contracts?tab=templates` | 360 | 200 | 360 | None |
| Sales Admin | `/admin/contracts/templates/new` | 1440 | 200 | 1440 | None |
| Sales Admin | `/admin/contracts/templates/new` | 360 | 200 | 360 | None |
| Sales Admin | `/admin/contracts/templates/{id}/edit` | 1440 | 200 | 1440 | None |
| Sales Admin | `/admin/contracts/templates/{id}/edit` | 360 | 200 | 360 | None |
| Sales Admin | `/admin/payments` | 1440 | 200 | 1440 | None |
| Sales Admin | `/admin/payments` | 360 | 200 | 360 | None |
| Sales Admin | `/admin/payments/{id}` | 1440 | 200 | 1440 | None |
| Sales Admin | `/admin/payments/{id}` | 360 | 200 | 360 | None |

Both retired order links led to Pipeline or the case page. The contract table scrolled inside its region. Keyboard checks covered payment filters and template PDF focus. Only the sample preview was allowed. Nothing was saved.

The developer variant covers rendering, overflow, automated accessibility and selected keyboard paths. No full mockup comparison, screen reader or exhaustive manual tab cycle. Independent review is pending.
