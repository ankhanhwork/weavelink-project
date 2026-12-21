# SYS-MON-002 · run-001 · Stopped app and stored metrics

- Cycle / application / test type / method: outside a QA cycle / Shared / Initial / monitoring
- Requirement and case revision: [test plan](../../../../../../../docs/testing/test_plan.md) §3 (10_monitoring) and §8 steps 3–6, revision 1
- Started / finished: 2026-12-21 09:59 to 10:03 (+07:00). Tester: Thanh, executed by an AI agent
- Branch / app SHA / working tree: `dev-thanh-monitoring-tests` / 8e1c2d7f / monitoring change of this branch, not yet committed when the run was made
- Environment: Windows 11, Docker 29.10.1 (4 CPUs, 8 GB), production builds on Node 24.24.0, PostgreSQL 17.12, Prometheus 3.5.0, Grafana 12.1.0, k6 1.1.0
- Dataset and role: 50 Published synthetic products; Storefront as Guest, Staff as a synthetic Sales Admin
- Isolation: disposable database on a Docker network without a route out. A request from the app container to supabase.com failed to resolve
- Command: `monitoring/rehearse.sh stopped mon-stopped-001` ([script](../../../../../../../monitoring/rehearse.sh), [rules](../../../../../../../monitoring/prometheus/alerts.yml)); 3 simulated users per app
- Previous run / bug / fix reference: None
- Outcome and reason: **PASS**

| Step | Query | Expected | Observed | Evidence |
|---|---|---|---|---|
| 1 | `up`, `weavelink_ready` | Storefront goes down when it is stopped at 09:59:31 | No answer at 09:59:45 | [Transcript](rehearsal.txt), [dashboard](dashboard.jpg) |
| 2 | `ALERTS{alertstate="firing"}` | `Unavailable` for Storefront only | Firing at 10:00:02, about 31 s after the stop. Staff stayed ready with no errors | [Transcript](rehearsal.txt) |
| 3 | `ALERTS{alertstate="firing"}` | Clears after the start at 10:00:02 | Ready again at 10:00:10 and cleared | [Transcript](rehearsal.txt) |
| 4 | `count_over_time(weavelink_ready{service="staff"}[1h])` at 09:59 | The same number before and after a Prometheus restart | 55 and 55 | Queried before and after the restart |
| 5 | Prometheus runtime information | Metrics kept for 30 days | `storageRetention` 30d. The setting was read; 30 days were not waited out | Prometheus API |

![Dashboard while Storefront was stopped](dashboard.jpg)

## Cleanup and final data checks

The script restored the target and removed its simulated users. All alerts had cleared at the end. Only the disposable database was touched.

## Limits, service usage and follow-up

- Local pilot on one laptop. Thresholds are proposals from test plan §7, and detection times do not describe the hosted sites.
- Times in the transcript are when the script looked, about every 5 to 6 s, so each can be that late.
- Service usage: local containers only. No Supabase, n8n or Vercel calls.
