# ST-SEC-003 · Regression · cafebb4d

**PASS** · 2026-12-22 23:48–23:50 UTC+7 · Thanh / Codex · Missing access checks passed on isolated synthetic fixtures.

Complements the [browser and role matrix](../run-002_2026-12-22/result.md) and [first read checks](../run-001_2026-12-22/result.md). Local PostgreSQL 16.15, Node 24.19, per-role fixture sessions. Used the application handlers with local connections, the staff_price_quote and cancellation_staff functions from the repo migrations, synthetic minimum tables and one paid design-service cancellation. No shared quote or cancellation was modified.

| Role | Sales catalog with Hidden filter | Price quote | Confirm paid cancellation |
|---|---|---|---|
| Guest | 401 | 401 | 401 |
| Customer without Staff session | 401 | 401 | 401 |
| Sales | 200, Published only | 403 | 403 |
| System Admin | 403 | 403 | 403 |
| Sales Admin | 200, Published only | 200 | 200 |

Each rejection left the quote unpriced, the cancellation Paid and notifications empty. Admin set 256,000 VND and Approved with one local notification. Hidden-only category excluded. The System Admin closed-account query returned one Closed row with null name and email. Searching by the hidden address returned zero. Others could not list accounts. The initial isolated catalog fixture lacked the asset reader role and grants, causing 503. Corrected that fixture and repeated the entire check. All assertions passed and the transaction rolled back. This covers handler decisions with synthetic sessions and prior live read checks, not live financial operations or an independent acceptance run.

[Case register](../../../test_cases.md) · [Staff report](../../../test_report.md)
