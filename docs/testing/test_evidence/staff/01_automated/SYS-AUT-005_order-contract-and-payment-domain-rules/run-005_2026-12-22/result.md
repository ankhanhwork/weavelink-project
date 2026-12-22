# SYS-AUT-005 · run-005 · Regression

2026-12-22 · 19:17–19:19 ICT (+07:00) · 65f1fe0e · Thanh / Codex · Windows · outside a release cycle

MFG-06, MFG-07, MFG-09 · S30–S45 · map in [tools/aut_cases.mjs](../../../../../../../tools/aut_cases.mjs) · [Previous run](../run-004_2026-12-18/result.md) · [Case register](../../../test_cases.md)

**PASS**. 29/29 tests across 8 files.

Coverage update after cb1185bc. Both production builds were available. The [case runner](../../../../../../../tools/aut_cases.mjs) now maps all 97 files once.

1. Run `node tools/aut_cases.mjs --check`. Expected one group per file. Observed 97 files in 17 groups.
2. Run `node tools/aut_cases.mjs`. Expected zero failures for Order, contract and payment domain rules. Observed exit 0 with 29 passing and 0 failing.

Files in tests/ · `order-domain.test.mjs`, `payment-reconciliation.test.mjs`, `contract-signing.test.mjs`, `contract-template.test.mjs`, `order-options.test.mjs`, `order-buyer-input.test.mjs`, `sample-terms.test.mjs`, `cancellation-refund.test.mjs`.

Local Node test runner only. No live provider test or business submission.
