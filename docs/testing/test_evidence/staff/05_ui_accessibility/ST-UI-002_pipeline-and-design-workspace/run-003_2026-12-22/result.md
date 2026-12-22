# ST-UI-002 · run-003 · Regression

2026-12-22 · 19:07–19:11 ICT (+07:00) · cb1185bc · Thanh / Codex · Windows · outside a release cycle

[S27](../../../../../../spec/screens/S27-admin-sales-pipeline.md), [S28](../../../../../../spec/screens/S28-sales-pipeline.md), [S29](../../../../../../spec/screens/S29-staff-design-workspace.md) · [Previous run](../run-002_2026-12-21/result.md) · [Case register](../../../test_cases.md)

**FAIL**. Additional keyboard or contrast findings. BUG-56–59.

Local production build on localhost:3001, branch dev-thanh-staff-qa. Edge 159, English, 1440 × 900 and 360 × 800. Demo sessions only. Navigate to the indicated pages, wait for the main content, compare viewport and document widths, press Tab and scan using axe-core A/AA tags through WCAG 2.2. Expect no page overflow or serious or critical finding. Rows replace record IDs with {id}. Only local Vercel measurement scripts are excluded from the network assessment. No business writes or workflow calls. Logout 200 followed by session 401.

| Role | Route | Width | HTTP | Page width | Findings |
|---|---|---|---|---|---|
| Sales Admin | `/admin/pipeline` | 1440 | 200 | 1440 | color-contrast serious 1, label-content-name-mismatch serious 16 |
| Sales Admin | `/admin/pipeline` | 360 | 200 | 360 | color-contrast serious 1, label-content-name-mismatch serious 12 |
| Sales Admin | `/admin/pipeline?view=list` | 1440 | 200 | 1440 | label-content-name-mismatch serious 2 |
| Sales Admin | `/admin/pipeline?view=list` | 360 | 200 | 360 | label-content-name-mismatch serious 2 |
| Sales Admin | `/admin/pipeline/case/{id}` | 1440 | 200 | 1440 | color-contrast serious 17, label-content-name-mismatch serious 1, scrollable-region-focusable serious 1 |
| Sales Admin | `/admin/pipeline/case/{id}` | 360 | 200 | 360 | color-contrast serious 10, label-content-name-mismatch serious 1, scrollable-region-focusable serious 1 |
| Sales Admin | `/admin/design-requests` | 1440 | 200 | 1440 | None |
| Sales Admin | `/admin/design-requests` | 360 | 200 | 360 | label-content-name-mismatch serious 1 |
| Sales Admin | `/consultant/design-workspace/{id}` | 1440 | 200 | 1440 | label-content-name-mismatch serious 1 |
| Sales Admin | `/consultant/design-workspace/{id}` | 360 | 200 | 360 | label-content-name-mismatch serious 1 |
| Sales | `/consultant/pipeline` | 1440 | 200 | 1440 | label-content-name-mismatch serious 5 |
| Sales | `/consultant/pipeline` | 360 | 200 | 360 | label-content-name-mismatch serious 5 |
| Sales | `/consultant/pipeline/case/{id}` | 1440 | 200 | 1440 | None |
| Sales | `/consultant/pipeline/case/{id}` | 360 | 200 | 360 | None |
| Sales | `/consultant/design-workspace` | 1440 | 200 | 1440 | None |
| Sales | `/consultant/design-workspace` | 360 | 200 | 360 | None |

The List control announced Table view. Card and folded column labels omitted visible text. Activity did not receive focus. A direct design link forced Sales scope for Sales Admin (401). A bare workspace sent an undefined lead (422). The historical Sales case was outside this account’s records, so the retest uses the first assigned row.
