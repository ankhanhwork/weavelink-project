# SYS-MON-003 · run-001 · Watching the two hosted sites

- Cycle / application / test type / method: outside a QA cycle / Storefront and Staff / Initial / monitoring
- Requirement and case revision: [test plan](../../../../../../../docs/testing/test_plan.md) §3 (10_monitoring) and §8, revision 1
- Started / finished: 2026-12-21 11:25 to 11:37 (+07:00). Tester: Thanh, executed by an AI agent
- Target / app SHA: hosted Production https://weavelink-storefront.vercel.app and https://weavelink-staff.vercel.app, `main` `67656555` (the latest deployment of `main` that Vercel reported as completed)
- Branch / working tree of the probe: `dev-thanh-hosted-readonly` on `09d44b5e`, with the monitoring files of this change
- Environment: Windows 11, Docker, Prometheus 3.5.0, Grafana 12.1.0, k6 1.1.0
- Dataset and role: signed out. The Staff database check sends a made-up session, which Staff must refuse
- Command: `REHEARSAL=1 PROBE_FOR=12m docker compose -f monitoring/docker-compose.yml --profile hosted up -d hosted` ([probe](../../../../../../../monitoring/k6/probe.js), [rules](../../../../../../../monitoring/prometheus/alerts.yml))
- Previous run / bug / fix reference: None
- Outcome and reason: **PASS**. Both sites and their database answered every time, and the alert fired and cleared for the rehearsal only

| Step | Check | Expected | Observed | Evidence |
|---|---|---|---|---|
| 1 | Storefront page, `/login` | 200 in every round | Every round passed (24 rounds). Median 159 ms, slowest 955 ms | [Dashboard](dashboard.jpg) |
| 2 | Storefront data, `/api/catalog` | Products listed in every round | Every round passed. Median 196 ms, slowest 667 ms | [Dashboard](dashboard.jpg) |
| 3 | Staff page, `/staff/login` | 200 in every round | Every round passed. Median 138 ms, slowest 227 ms | [Dashboard](dashboard.jpg) |
| 4 | Staff data, `/api/auth/session` | 401 in every round; 503 would mean no database | Every round passed. Median 102 ms, slowest 777 ms | [Dashboard](dashboard.jpg) |
| 5 | Rehearsal: an address that does not exist, from 11:26:07 | `HostedDown` fires for `rehearsal` | 404 from 11:26:07; firing at 11:27:00, 53 s later | [Dashboard](dashboard.jpg) |
| 6 | Rehearsal ends | The alert clears | First good answer about 11:29:11, cleared by 11:29:20 | [Dashboard](dashboard.jpg) |
| 7 | Alerts for the real sites | None | None | [Dashboard](dashboard.jpg) |

## Cleanup and final data checks

The probe stopped by itself. It only reads: no sign-in, no record written. The sites were not broken for the rehearsal.

## Limits, service usage and follow-up

- Twelve minutes say nothing about availability over days. The screenshot shows 11:24 to 11:30.
- The sites are seen from one laptop, so a failing connection there looks like an outage. The probe does not run when the laptop is off.
- CPU, memory, logs and errors inside Vercel are not visible. The deployed version has no health routes yet; they reach the hosted sites with the next release of `main`.
- `HostedSlow` was checked with rule tests only, not rehearsed.
- Alerts appear only on the dashboard. Nothing is sent to anyone.
- Service usage: about 24 rounds of five page requests on Vercel, and a few database reads per round. No n8n, email, payment or AI call.
