# ST-UAT-001 · run-002 · Cycle 5

**PASS · 22:27** · 2026-12-22 · UTC+7 · Thanh / Codex · Windows 11 Home 26300 · Node 24.19.0 · npm 11.17.0 · [dev c29e8ba1](https://github.com/ankhanhwork/weavelink-project/commit/c29e8ba178c0812dbbb9a83244e848176f3ca592). Chrome 159.0.8154.113 via Playwright 1.65.2, English, localhost:3001 (next start). Developer regression. Member acceptance pending.

| Task | Expected and observed | Capture |
|---|---|---|
| Open / as guest | HTTP 307 then 200 at Staff login. Email, password and recovery link present. | [Sign in](Guest-01-login.jpg) |
| Follow Forgot password | Email form and sign-in link at /staff/forgot-password. No email submitted. | [Recovery](Guest-02-recovery.jpg) |
| Open /admin/orders and reload | HTTP 307 then 200 and 200 at sign-in. Zero table rows or Pipeline cards. | [Outcome](Guest-03-return.jpg) |

Repeated after waiting explicitly for the recovery URL. Fresh guest context closed. No change to business records. [Earlier run](../run-001_2026-12-22/result.md).

[Case register](../../../test_cases.md) · [Cycle 5](../../../../../test_report.md#cycle-5-staff-local-checks)
