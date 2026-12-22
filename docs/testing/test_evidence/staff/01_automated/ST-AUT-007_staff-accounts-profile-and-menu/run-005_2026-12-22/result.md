# ST-AUT-007 · run-005 · Regression

2026-12-22 · 19:17–19:19 ICT (+07:00) · 65f1fe0e · Thanh / Codex · Windows · outside a release cycle

MFG-02, MFG-03 · S11, S12, S48 · map in [tools/aut_cases.mjs](../../../../../../../tools/aut_cases.mjs) · [Previous run](../run-004_2026-12-18/result.md) · [Case register](../../../test_cases.md)

**PASS**. 18/18 tests across 3 files.

Coverage update after cb1185bc. Both production builds were available. The [case runner](../../../../../../../tools/aut_cases.mjs) now maps all 97 files once.

1. Run `node tools/aut_cases.mjs --check`. Expected one group per file. Observed 97 files in 17 groups.
2. Run `node tools/aut_cases.mjs`. Expected zero failures for Staff accounts, profile and menu. Observed exit 0 with 18 passing and 0 failing.

Files in tests/ · `staff-accounts.test.mjs`, `staff-profile.test.mjs`, `staff-menu.test.mjs`.

Local Node test runner only. No live provider test or business submission.
