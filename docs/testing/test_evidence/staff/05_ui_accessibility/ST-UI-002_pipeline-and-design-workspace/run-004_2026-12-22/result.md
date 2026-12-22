# ST-UI-002 · run-004 · Retest

2026-12-22 · 19:30–19:32 ICT (+07:00) · 65f1fe0e · Thanh / Codex · Windows · outside a release cycle

[S27](../../../../../../spec/screens/S27-admin-sales-pipeline.md), [S28](../../../../../../spec/screens/S28-sales-pipeline.md), [S29](../../../../../../spec/screens/S29-staff-design-workspace.md) · [Previous run](../run-003_2026-12-22/result.md) · [Case register](../../../test_cases.md)

**PASS**. 16/16 viewport checks, developer scope only. BUG-56–59

Local production build on localhost:3001, branch dev-thanh-staff-qa. Edge 159, English, 1440 × 900 and 360 × 800. Demo sessions only. Navigate to the indicated pages, wait for the main content, compare viewport and document widths, press Tab and scan using axe-core A/AA tags through WCAG 2.2. Expect no page overflow or serious or critical finding. Rows replace record IDs with {id}. Only local Vercel measurement scripts are excluded from the network assessment. No business writes or workflow calls. Logout 200 followed by session 401.

| Role | Route | Width | HTTP | Page width | Findings |
|---|---|---|---|---|---|
| Sales Admin | `/admin/pipeline` | 1440 | 200 | 1440 | None |
| Sales Admin | `/admin/pipeline` | 360 | 200 | 360 | None |
| Sales Admin | `/admin/pipeline?view=list` | 1440 | 200 | 1440 | None |
| Sales Admin | `/admin/pipeline?view=list` | 360 | 200 | 360 | None |
| Sales Admin | `/admin/pipeline/case/{id}` | 1440 | 200 | 1440 | None |
| Sales Admin | `/admin/pipeline/case/{id}` | 360 | 200 | 360 | None |
| Sales Admin | `/admin/design-requests` | 1440 | 200 | 1440 | None |
| Sales Admin | `/admin/design-requests` | 360 | 200 | 360 | None |
| Sales Admin | `/consultant/design-workspace/{id}` | 1440 | 200 | 1440 | None |
| Sales Admin | `/consultant/design-workspace/{id}` | 360 | 200 | 360 | None |
| Sales | `/consultant/pipeline` | 1440 | 200 | 1440 | None |
| Sales | `/consultant/pipeline` | 360 | 200 | 360 | None |
| Sales | `/consultant/pipeline/case/{id}` | 1440 | 200 | 1440 | None |
| Sales | `/consultant/pipeline/case/{id}` | 360 | 200 | 360 | None |
| Sales | `/consultant/design-workspace` | 1440 | 200 | 1440 | None |
| Sales | `/consultant/design-workspace` | 360 | 200 | 360 | None |

Sales and Sales Admin each opened a case from their own scope. Board and list keyboard scrolling, Back and the Activity region passed. The assignment modal was labelled. 13 Tab and 13 reverse Tab presses moved within the dialog or to browser chrome, never to an underlying control. Escape restored focus. Direct design context loaded without the previous 401. The bare workspace now gives local guidance without a 422.

The developer variant covers rendering, overflow, automated accessibility and selected keyboard paths. No full mockup comparison, screen reader or exhaustive manual tab cycle. Independent review is pending.
