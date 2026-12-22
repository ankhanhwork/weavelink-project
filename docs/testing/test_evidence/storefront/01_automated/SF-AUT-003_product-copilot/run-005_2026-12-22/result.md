# SF-AUT-003 · run-005 · Regression

2026-12-22 · 19:17–19:19 ICT (+07:00) · 65f1fe0e · Thanh / Codex · Windows · outside a release cycle

MFG-04 · S14–S15 · map in [tools/aut_cases.mjs](../../../../../../../tools/aut_cases.mjs) · [Previous run](../run-004_2026-12-18/result.md) · [Case register](../../../test_cases.md)

**PASS**. 38/38 tests across 5 files.

Coverage update after cb1185bc. Both production builds were available. The [case runner](../../../../../../../tools/aut_cases.mjs) now maps all 97 files once.

1. Run `node tools/aut_cases.mjs --check`. Expected one group per file. Observed 97 files in 17 groups.
2. Run `node tools/aut_cases.mjs`. Expected zero failures for Product Copilot. Observed exit 0 with 38 passing and 0 failing.

Files in tests/ · `copilot-budget.test.mjs`, `copilot-contract.test.mjs`, `copilot-http.test.mjs`, `copilot-response.test.mjs`, `copilot-workflow.test.mjs`.

Local Node test runner only. No live provider test or business submission.
