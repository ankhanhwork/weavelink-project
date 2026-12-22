# SYS-MON-003 · run-002 · Production availability

**PASS** · All 120 checks across 30 rounds met their expected responses. Only the deliberate outage simulation triggered an alert. It cleared after the test address returned to normal.

[Staff register](../../../test_cases.md) · [Previous run](../run-001_2026-12-21/result.md) · [Test plan §8](../../../../../test_plan.md) · [Probe](../../../../../../../monitoring/k6/probe.js) · [Alert rules](../../../../../../../monitoring/prometheus/alerts.yml)

## Production checks

| Check | Expected | Passed | Median (ms) | P95 (ms) | Max (ms) |
|---|---|---:|---:|---:|---:|
| Storefront `/login` | 200 | 30/30 | 144.8 | 269.3 | 592.3 |
| Storefront `/api/catalog` | 200 and at least one product | 30/30 | 199.6 | 540.3 | 681 |
| Staff `/staff/login` | 200 | 30/30 | 139 | 772.8 | 838.8 |
| Staff `/api/auth/session` | 401 for an invalid session | 30/30 | 103.9 | 1445.3 | 1480.7 |

Each [sample](samples.csv) records one check. The Staff session check deliberately supplied an invalid session. A 401 means the lookup completed and Staff denied access as expected. A 503 would have failed the check.

**Why k6 reported 24% HTTP failures.** Its default HTTP metric flagged 36 of 150 responses. The 30 expected Staff denials (401) and six deliberate rehearsal misses (404) account for all 36. The [probe](../../../../../../../monitoring/k6/probe.js) evaluates the expected status and catalog contents separately.

![Grafana Hosted sites showing the four production checks and the separate outage rehearsal](dashboard.jpg)

Durations come from the original k6 samples in Prometheus. The table excludes the rehearsal. P95 uses nearest rank. Grafana graphs resample the series, so its plotted averages may differ from statistics computed from individual requests.

## Alert rehearsal

| Local time (UTC+7) | Observation |
|---|---|
| 21:17:31.573 | First of six deliberate 404s from `/monitoring-rehearsal`. The two sites remained available. |
| 21:17:35.819 | Prometheus marked `HostedDown` pending for the rehearsal. |
| 21:18:20.819 | The alert fired after the 45 s hold, about 49 s after the first failed request. |
| 21:20:35.819 | Last firing sample. |
| 21:20:36.659 | The rehearsal returned to the working login page. Subsequent evaluations showed no active alert. |

[Alert samples](alerts.csv) cover both hosted rules at five-second evaluations. No operational check triggered `HostedDown` or `HostedSlow`. This rehearsal exercised only the outage rule.

## Test environment and deployment

- Thanh / Codex · Regression outside the QA cycles · case revision 1 · 22 December 2026, 21:16:24–21:31:53 (UTC+7). One Windows machine ran k6 1.1.0, Prometheus 3.5.0 and Grafana 12.1.0 in Docker. Edge captured the local dashboard at 1640 × 980.
- The probe used the public Production domains [Storefront](https://weavelink-storefront.vercel.app/login) and [Staff](https://weavelink-staff.vercel.app/staff/login). Vercel reported successful deployments for both apps at [91f94c12](https://github.com/ankhanhwork/weavelink-project/commit/91f94c12f811a5deaf1971fca77e2f5f9725e217). Both deployments of [3fd1fe08](https://github.com/ankhanhwork/weavelink-project/commit/3fd1fe08fe29eade9df605adcfce7f26c047dcf4) were rate limited. The public responses did not confirm the active SHA.
- The probe started at `dev` commit `de6eeacd`. Monitoring files were identical on the report branch `dev-thanh-grafana-retest` at `4a17a2ec`. One signed-out visitor made four service checks and one rehearsal request per round, then waited 30 seconds.

## Cleanup and limits

- The 15-minute schedule ended after the final round finished its 30-second wait. The last check was recorded at 21:31:22. The probe exited with code 0 after 150 requests, including 30 rehearsal requests. Two additional read-only login page requests checked deployment metadata outside the sample. There were no sign-ins, business writes, AI or n8n calls. Alerts stayed local.
- This short sample cannot establish long-term uptime or verify the rate-limited release. The separate [SYS-MON-004 run-004](../../SYS-MON-004_vercel-logs-cpu-memory/run-004_2026-12-22/result.md) still needs a signed-in segmentation retest and Vercel evidence.

## Reproduction in PowerShell

Start Docker Desktop and run these commands from the repository root with the local Grafana service running.

```powershell
$env:PROBE_FOR = '15m'
$env:REHEARSAL = '1'
docker compose -f monitoring/docker-compose.yml --profile hosted up -d hosted
```
