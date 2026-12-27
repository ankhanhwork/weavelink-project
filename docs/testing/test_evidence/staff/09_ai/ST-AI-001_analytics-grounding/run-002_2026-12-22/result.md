# ST-AI-001 · Retest · cafebb4d

**PASS** · 2026-12-22 23:44–23:47 UTC+7 · Thanh / Codex · BUG-75 returned both exact stage counts on the same saved report.

[First failure](../run-001_2026-12-22/result.md) · [Fix and tests](https://github.com/ankhanhwork/weavelink-project/commit/cafebb4d369427050622ad6a125d6dd4c8b1d1d8) · S47. Windows, Chrome 159 via Playwright on the built localhost:3001 Staff app. A local selector double replaced n8n to reproduce the missing stage deterministically. The saved report, Staff API, rendering and demo authorization were real. No new paid calls.

Opened Journey & conversion as Sales Admin, asked “Có bao nhiêu đơn đã ký hợp đồng và bao nhiêu đơn đã hoàn tất?” and compared evidence labels and values with the same result ID. One selected fact, one single-stage query plan and another one-fact selection all yielded Contract signed = 13 and Completed = 6. The first answer was also checked in the browser. A restricted decision yielded unsupported and zero findings. Signed out. One demo chat was saved.

The new regression test failed before the fix and passed after it. Both explanation suites passed 24/24 including zero counts, absent data, different periods and refusal. This is a focused developer retest. The original provider response was not retained. A fresh independent retest is required before verification.

[75-funnel.jpg](75-funnel.jpg)

[Case register](../../../test_cases.md) · [Staff report](../../../test_report.md)
