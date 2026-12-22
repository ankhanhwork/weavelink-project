# ST-UI-003 · run-002 · Regression

2026-12-22 · 19:07–19:11 ICT (+07:00) · cb1185bc · Thanh / Codex · Windows · outside a release cycle

[S36](../../../../../../spec/screens/S36-staff-orders.md)–[S45](../../../../../../spec/screens/S45-contract-template-edit.md) · [Previous run](../run-001_2026-12-21/result.md) · [Case register](../../../test_cases.md)

**FAIL**. Additional keyboard or contrast findings. BUG-56–58.

Local production build on localhost:3001, branch dev-thanh-staff-qa. Edge 159, English, 1440 × 900 and 360 × 800. Demo sessions only. Navigate to the indicated pages, wait for the main content, compare viewport and document widths, press Tab and scan using axe-core A/AA tags through WCAG 2.2. Expect no page overflow or serious or critical finding. Rows replace record IDs with {id}. Only local Vercel measurement scripts are excluded from the network assessment. No business writes or workflow calls. Logout 200 followed by session 401.

| Role | Route | Width | HTTP | Page width | Findings |
|---|---|---|---|---|---|
| Sales Admin | `/admin/orders` | 1440 | 200 | 1440 | label-content-name-mismatch serious 2 |
| Sales Admin | `/admin/orders` | 360 | 200 | 360 | label-content-name-mismatch serious 2 |
| Sales Admin | `/admin/orders/{id}` | 1440 | 200 | 1440 | color-contrast serious 22, label-content-name-mismatch serious 1, scrollable-region-focusable serious 1 |
| Sales Admin | `/admin/orders/{id}` | 360 | 200 | 360 | color-contrast serious 9, label-content-name-mismatch serious 1, scrollable-region-focusable serious 1 |
| Sales Admin | `/admin/contracts` | 1440 | 200 | 1440 | label-content-name-mismatch serious 1 |
| Sales Admin | `/admin/contracts` | 360 | 200 | 360 | label-content-name-mismatch serious 1 |
| Sales Admin | `/admin/contracts/{id}` | 1440 | 200 | 1440 | label-content-name-mismatch serious 1 |
| Sales Admin | `/admin/contracts/{id}` | 360 | 200 | 360 | label-content-name-mismatch serious 1 |
| Sales Admin | `/admin/contracts?tab=templates` | 1440 | 200 | 1440 | label-content-name-mismatch serious 1 |
| Sales Admin | `/admin/contracts?tab=templates` | 360 | 200 | 360 | label-content-name-mismatch serious 1 |
| Sales Admin | `/admin/contracts/templates/new` | 1440 | 200 | 1440 | label-content-name-mismatch serious 1 |
| Sales Admin | `/admin/contracts/templates/new` | 360 | 200 | 360 | label-content-name-mismatch serious 1 |
| Sales Admin | `/admin/contracts/templates/{id}/edit` | 1440 | 200 | 1440 | label-content-name-mismatch serious 1 |
| Sales Admin | `/admin/contracts/templates/{id}/edit` | 360 | 200 | 360 | label-content-name-mismatch serious 1 |
| Sales Admin | `/admin/payments` | 1440 | 200 | 1440 | label-content-name-mismatch serious 1 |
| Sales Admin | `/admin/payments` | 360 | 200 | 360 | label-content-name-mismatch serious 1 |
| Sales Admin | `/admin/payments/{id}` | 1440 | 200 | 1440 | label-content-name-mismatch serious 1 |
| Sales Admin | `/admin/payments/{id}` | 360 | 200 | 360 | label-content-name-mismatch serious 1 |

Case history could not scroll by keyboard. Case steps, placeholder text and times failed contrast. The unread label omitted the visible 99+ badge.
