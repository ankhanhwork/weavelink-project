# ST-AUT-006 · run-005 · Regression

2026-12-22 · 19:17–19:19 ICT (+07:00) · 65f1fe0e · Thanh / Codex · Windows · outside a release cycle

MFG-11 · S47 · map in [tools/aut_cases.mjs](../../../../../../../tools/aut_cases.mjs) · [Previous run](../run-004_2026-12-18/result.md) · [Case register](../../../test_cases.md)

**PASS**. 120/120 tests across 20 files.

Coverage update after cb1185bc. Both production builds were available. The [case runner](../../../../../../../tools/aut_cases.mjs) now maps all 97 files once.

1. Run `node tools/aut_cases.mjs --check`. Expected one group per file. Observed 97 files in 17 groups.
2. Run `node tools/aut_cases.mjs`. Expected zero failures for Analytics reports, exports and AI explanation. Observed exit 0 with 120 passing and 0 failing.

Files in tests/ · `analytics-explain.test.mjs`, `analytics-explain-query.test.mjs`, `analytics-export-http.test.mjs`, `analytics-export-request.test.mjs`, `analytics-export.test.mjs`, `analytics-funnel-export.test.mjs`, `analytics-funnel-http.test.mjs`, `analytics-funnel.test.mjs`, `analytics-http.test.mjs`, `analytics-intents-http.test.mjs`, `analytics-journey-funnel.test.mjs`, `analytics-maintenance.test.mjs`, `analytics-order-approval.test.mjs`, `analytics-overview.test.mjs`, `analytics-records.test.mjs`, `analytics-reporting-window.test.mjs`, `analytics-waiting-http.test.mjs`, `analytics-waiting.test.mjs`, `analytics-worker.test.mjs`, `analytics-xlsx.test.mjs`.

Local Node test runner only. No live provider test or business submission.
