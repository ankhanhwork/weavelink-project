# SF-AUT-004 · run-005 · Regression

2026-12-22 · 19:17–19:19 ICT (+07:00) · 65f1fe0e · Thanh / Codex · Windows · outside a release cycle

MFG-05 · S20–S23, S25 · map in [tools/aut_cases.mjs](../../../../../../../tools/aut_cases.mjs) · [Previous run](../run-004_2026-12-18/result.md) · [Case register](../../../test_cases.md)

**PASS**. 104/104 tests across 17 files.

Coverage update after cb1185bc. Both production builds were available. The [case runner](../../../../../../../tools/aut_cases.mjs) now maps all 97 files once.

1. Run `node tools/aut_cases.mjs --check`. Expected one group per file. Observed 97 files in 17 groups.
2. Run `node tools/aut_cases.mjs`. Expected zero failures for Design tool, mockups, try-on and background removal. Observed exit 0 with 104 passing and 0 failing.

Files in tests/ · `design-http.test.mjs`, `design-images.test.mjs`, `design-geometry.test.mjs`, `design-template-loading.test.mjs`, `design-journey-client.test.mjs`, `design-model.test.mjs`, `design-print-surface.test.mjs`, `design-calibration.test.mjs`, `design-segmentation.test.mjs`, `design-segmentation-http.test.mjs`, `design-tryon-http.test.mjs`, `design-spin-section.test.mjs`, `design-model-3d.test.mjs`, `design-sleeve-pilot.test.mjs`, `design-cutout.test.mjs`, `design-vector.test.mjs`, `print-quality.test.mjs`.

Local Node test runner only. No live provider test or business submission.
