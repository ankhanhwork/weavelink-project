# ST-INT-006 · run-001 · Cycle 5

**PASS · 22:28–22:34** · 2026-12-22 · UTC+7 · Thanh / Codex · Windows 11 Home 26300 · Node 24.19.0 · npm 11.17.0 · [dev c29e8ba1](https://github.com/ankhanhwork/weavelink-project/commit/c29e8ba178c0812dbbb9a83244e848176f3ca592). Chrome 159.0.8154.113 via Playwright 1.65.2, English, localhost:3001 (next start). Developer regression. Member acceptance pending.

S51, S55, S56 · MFG-08 FR-010. Verified the connected shared demo project matches the local app. Supabase read-only SQL grouped successful attempts and successful refunds separately by order, then summed payments less refunds per customer. Failed and pending amounts were excluded. Temporary aliases matched rows without exporting IDs. The directory and four corresponding Sales Admin profiles matched every reference total in VND.

| Profile | Non-cancelled | Active | Refunds | Failed/pending attempts | Expected | Directory | Profile paid |
|---|---|---|---|---|---|---|---|
| [D1](Sales-Admin-kpi-D1.jpg) | 73 | 63 | 9790000 | 5 | 96908000 | 96908000 | 96908000 |
| [D2](Sales-Admin-kpi-D2.jpg) | 3 | 0 | 3325000 | 7 | 19290000 | 19290000 | 19290000 |
| [D3](Sales-Admin-kpi-D3.jpg) | 18 | 17 | 0 | 0 | 19498500 | 19498500 | 19498500 |
| [D4](Sales-Admin-kpi-D4.jpg) | 6 | 5 | 0 | 0 | 6010000 | 6010000 | 6010000 |

Sales saw four directory entries. The previously assigned row had no profile link, zero counts and a dash for paid. System Admin filtered customer status. All visible rows matched, including [Verified](System-Admin-status-Verified.jpg) (20 on page one), [Pending](System-Admin-status-Pending.jpg) (5), [Inactive](System-Admin-status-Inactive.jpg) (0) and [Closed](System-Admin-status-Closed.jpg) (0). No closed identity available to assess masking. No customer data changed. Demo sessions signed out.

[Case register](../../../test_cases.md) · [Cycle 5](../../../../../test_report.md#cycle-5-staff-local-checks)
