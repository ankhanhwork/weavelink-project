# ST-UI-003 · run-001 · Orders, contracts, payments and templates

- Cycle / application / test type / method: Cycle 4 / Staff / Initial / 05_ui_accessibility
- Requirement and case revision: [S36](../../../../../../spec/screens/S36-staff-orders.md), [S37](../../../../../../spec/screens/S37-staff-order-detail.md), [S38](../../../../../../spec/screens/S38-customer-contract.md) staff side [S39](../../../../../../spec/screens/S39-admin-contract.md), [S41](../../../../../../spec/screens/S41-payment-transactions.md), [S42](../../../../../../spec/screens/S42-payment-transaction-detail.md), [S43](../../../../../../spec/screens/S43-contract-templates.md), [S44](../../../../../../spec/screens/S44-contract-template-create.md), [S45](../../../../../../spec/screens/S45-contract-template-edit.md); §8 of each. Case revision 2026-12-21
- Started / finished / time zone / tester: 2026-12-21 02:25 to 02:40 (+07:00). Tester QA (Quốc Anh), executed by an AI agent
- Branch / app SHA / test script SHA / working tree: branch `dev-qa-ui-reliability-ai`, app code `8e1c2d7` (later commits add tests and documents only), no local application changes. Scripts [tools/ui_scan.mjs](../../../../../../../tools/ui_scan.mjs) and [tests/ui/staff-dialog-checks.mjs](../../../../../../../tests/ui/staff-dialog-checks.mjs), uncommitted when run
- Environment: local `next dev` Staff http://localhost:3001 on the shared class Supabase through `.env` (values not printed); Playwright 1.65.2, Chromium 159.0.8154.6, axe-core 4.14.1 (WCAG 2.0, 2.1, 2.2 A and AA); macOS
- Dataset / role: Demo Sales Admin; 1440 × 900 and 360 × 800
- Preconditions and fixture aliases: Order SO-2026-0117 (`10b26113-…`, Cancelled) and its contract `dc322a26-…`; payment `23e2b2f4-…`; Active template `14d2ccd6-…`. Template create and edit pages opened, nothing saved
- Command or manual procedure: `node tools/ui_scan.mjs --app staff --role salesAdmin --private --out <this folder> /admin/orders /admin/orders/<order> /admin/contracts /admin/contracts/<contract> /admin/contracts?tab=templates /admin/contracts/templates/new /admin/contracts/templates/<template>/edit /admin/payments /admin/payments/<payment>`
- Previous run / bug / fix reference: none
- Outcome and reason: **FAIL**. Every page loads and is reachable by keyboard, and the retired Staff Orders addresses redirect to the Sales Pipeline as designed. But the contract detail and template edit pages scroll sideways at 360 px (BUG-35), contrast fails on the language button and the inactive Contracts tab (BUG-34), and focus is hard to see on the payment filters and missing on the template preview (BUG-37)

| Step | Expected | Observed | Evidence link |
|---|---|---|---|
| 1 | Pages load at both widths | All 200. `/admin/orders` and `/admin/orders/<id>` redirect to the Sales Pipeline (table view, and `?order=<id>` for an order), the current home of S36 and S37 (test plan §3: check the retired Staff Orders address) | [scan.json](scan.json) |
| 2 | No page-level horizontal scroll at 360 px | **Mismatch:** contract detail and template edit: the versions table (773 px) is not inside a scrolling region, so the whole page scrolls (BUG-35); the order list redirect lands on the table view with the same issue | [scan.json](scan.json) |
| 3 | Text contrast at least 4.5:1 | **Mismatch:** the inactive "VN" language button and the inactive tab on the Contracts page (BUG-34) | [scan.json](scan.json) |
| 4 | Every control reachable by Tab with a visible focus change | 18 to 85 controls per page, full cycle. **Mismatch:** the payment purpose filter shows only a faint 15 % opacity ring (checked by hand), and the template PDF preview frame shows none (BUG-37) | [scan.json](scan.json) |
| 5 | Layout matches the contract | Contracts and templates tabs, contract detail with totals and versions, payments list with filters, payment detail, template create and edit with a PDF preview. Checked at reduced size only | Outside Git |

## Cleanup and final data checks

Nothing was saved: template create and edit were only opened.

## Limits, service usage and follow-up

- Privacy: these pages list customers' names, phones and emails, including the shared demo Customer data that may be real (see the QA tracker). The scan ran with `--private`: screenshots stay outside Git under `.local/ui-raw/`, and `scan.json` records element types and classes instead of their text.
- Contract generation, payment recording and refund actions were not pressed. Chromium only; no screen reader.
- No n8n, Vercel, email or paid calls.
