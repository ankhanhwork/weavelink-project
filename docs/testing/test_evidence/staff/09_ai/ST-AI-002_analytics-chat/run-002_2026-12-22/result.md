# ST-AI-002 · Regression · cafebb4d

**PASS** · 2026-12-22 23:48–23:50 UTC+7 · Thanh / Codex · Two isolated Sales Admin browser contexts kept histories separate.

[Initial live steps](../run-001_2026-12-22/result.md) covered proposal confirmation, saved amounts, reload, refusal of unsupported causation and New chat. This run completed the remaining ownership check with synthetic sessions, two independent Chromium contexts and real analyticsConversations and saveExchange handlers over disposable PostgreSQL 16.15. Browser requests were routed to the local handlers. The database connection and session lookup were fixtures. No second shared login or external AI was used.

A saved an exchange. B received HTTP 200 with zero conversations and zero exchanges both by list and by the same conversation ID. B then saved a different exchange under that ID. Both contexts returned exactly one chat and their own content. Rolled back and stopped the test database. Combined developer coverage only, not live multi-account acceptance.

[Case register](../../../test_cases.md) · [Staff report](../../../test_report.md)
