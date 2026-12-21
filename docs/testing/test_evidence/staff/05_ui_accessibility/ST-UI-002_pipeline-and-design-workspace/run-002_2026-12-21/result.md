# ST-UI-002 · run-002 · Sales pipeline, case pages and design workspace

- Cycle / application / test type / method: Cycle 4 / Staff / Retest (fixture corrected) / 05_ui_accessibility
- Requirement and case revision: [S27](../../../../../../spec/screens/S27-admin-sales-pipeline.md), [S28](../../../../../../spec/screens/S28-sales-pipeline.md), [S29](../../../../../../spec/screens/S29-staff-design-workspace.md); §8 of each. Case revision 2026-12-21
- Started / finished / time zone / tester: 2026-12-21 02:45 to 03:00 (+07:00). Tester QA (Quốc Anh), executed by an AI agent
- Branch / app SHA / test script SHA / working tree: branch `dev-qa-ui-reliability-ai`, app code `8e1c2d7` (later commits add tests and documents only), no local application changes. Scripts [tools/ui_scan.mjs](../../../../../../../tools/ui_scan.mjs) and [tests/ui/staff-dialog-checks.mjs](../../../../../../../tests/ui/staff-dialog-checks.mjs), uncommitted when run
- Environment: local `next dev` Staff http://localhost:3001 on the shared class Supabase through `.env` (values not printed); Playwright 1.65.2, Chromium 159.0.8154.6, axe-core 4.14.1 (WCAG 2.0, 2.1, 2.2 A and AA); macOS
- Dataset / role: Demo Sales Admin (`DEMO_STAFF_EMAIL`) in [sales-admin/](sales-admin/scan.json); second synthetic Sales `demo.user02` in [sales/](sales/scan.json); 1440 × 900 and 360 × 800
- Preconditions and fixture aliases: Sales Admin case: design request `05326d39-…` (Assigned); Sales case: order `3e3a58a0-…` (Closed Won, owned by `demo.user02`); design workspace for design `2ddfaf84-…`
- Command or manual procedure: `node tools/ui_scan.mjs --app staff --role salesAdmin --private --out <this folder>/sales-admin /admin/pipeline /admin/pipeline?view=list /admin/pipeline/case/<request> /admin/design-requests /consultant/design-workspace/<design>`, the same as `salesB` for `/consultant/pipeline`, its case and `/consultant/design-workspace`, then `node tests/ui/staff-dialog-checks.mjs <request>`
- Previous run / bug / fix reference: run-001 (fixture error)
- Outcome and reason: **FAIL**. Case pages, board, design requests and design workspace load; every control is reachable with a visible focus change and the Reassign dialog handles focus correctly. But text contrast fails in three places (BUG-34), the table view scrolls the whole page sideways at 360 px (BUG-35), and the Sales board scrolls sideways without keyboard access (BUG-36)

| Step | Expected | Observed | Evidence link |
|---|---|---|---|
| 1 | Pages load for both roles | All 200; both case pages show the case | [sales-admin](sales-admin/scan.json), [sales](sales/scan.json) |
| 2 | No page-level horizontal scroll at 360 px | **Mismatch:** Sales Admin table view (`?view=list`): the filter options (496 px) and the table make the whole page scroll sideways; the header stays 360 px wide (BUG-35). Board, case pages and workspace do not scroll | [sales-admin/scan.json](sales-admin/scan.json) |
| 3 | Text contrast at least 4.5:1 | **Mismatch:** the inactive "VN" language button on every signed-in page, and the empty-column text on the board (6 and 8 nodes) (BUG-34) | [scan.json](sales-admin/scan.json) |
| 4 | Scrolling regions usable by keyboard | **Mismatch:** the Sales board (`.pipeline-board`) scrolls sideways at both widths but cannot be focused or scrolled with the keyboard (BUG-36). The Sales Admin board has no finding | [sales/scan.json](sales/scan.json) |
| 5 | Every control reachable by Tab with a visible focus change | 12 to 67 controls per page, full cycle, all with a visible change | [scan.json](sales-admin/scan.json) |
| 6 | Dialogs take focus and return it (contract §8) | Reassign opens a labelled native modal dialog, focus moves inside, Escape closes it and focus returns to Reassign. The other openers (Mark as lost, Mark as dropped) were not pressed because they may change the lead | This file |
| 7 | Layout matches the contract | Board with stage columns, table view, customer-type tabs, filters, case page with Reassign and close actions, design requests list, workspace. Checked at reduced size; no detailed mockup comparison because the screenshots cannot be shared | Outside Git |

## Cleanup and final data checks

Nothing was saved: the Reassign dialog was opened and closed with Escape.

## Limits, service usage and follow-up

- Privacy: these pages list customers' names, phones and emails, including the shared demo Customer data that may be real (see the QA tracker). The scan ran with `--private`: screenshots stay outside Git under `.local/ui-raw/`, and `scan.json` records element types and classes instead of their text.
- Chromium only; no screen reader. Drag and drop on the board was not tested.
- No n8n, Vercel, email or paid calls.
