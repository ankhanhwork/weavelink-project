# ST-MON-002 · run-002 · Staff slow answers

- Cycle / application / test type / method: outside a QA cycle / Staff / Retest / monitoring
- Requirement and case revision: [test plan](../../../../../../../docs/testing/test_plan.md) §3 (10_monitoring) and §8 steps 3–6, revision 1
- Started / finished: 2026-12-21 10:04 to 10:06 (+07:00). Tester: Thanh, executed by an AI agent
- Branch / app SHA / working tree: `dev-thanh-monitoring-tests` / 8e1c2d7f / monitoring change of this branch, not yet committed when the run was made
- Environment: Windows 11, Docker 29.10.1 (4 CPUs, 8 GB), production builds on Node 24.24.0, PostgreSQL 17.12, Prometheus 3.5.0, Grafana 12.1.0, k6 1.1.0
- Dataset and role: 50 Published synthetic products; Storefront as Guest, Staff as a synthetic Sales Admin
- Isolation: disposable database on a Docker network without a route out. A request from the app container to supabase.com failed to resolve
- Command: `monitoring/rehearse.sh slow mon-slow-002` ([script](../../../../../../../monitoring/rehearse.sh), [rules](../../../../../../../monitoring/prometheus/alerts.yml)); 3 simulated users per app
- Previous run / bug / fix reference: [run-001](../run-001_2026-12-21/result.md), corrected scenario in `monitoring/rehearse.sh`
- Outcome and reason: **PASS**. The alert fired and cleared. The same rehearsal covers SF-MON-002

| Step | Query | Expected | Observed | Evidence |
|---|---|---|---|---|
| 1 | `service:http_latency_seconds:p95_rate30s` | Baseline below 0.5 s, no alert | 0.04–0.05 s, no alert | [Transcript](../../../../storefront/10_monitoring/SF-MON-002_slow-answers/run-002_2026-12-21/rehearsal.txt) |
| 2 | `service:http_latency_seconds:p95_rate30s` | Above 0.5 s after the slowdown starts at 10:04:26 | 0.73 s at 10:04:44, peak 0.93 s | [Transcript](../../../../storefront/10_monitoring/SF-MON-002_slow-answers/run-002_2026-12-21/rehearsal.txt), [dashboard](dashboard.jpg) |
| 3 | `ALERTS{alertstate="firing"}` | `ElevatedP95` fires | Firing at 10:05:12, about 46 s after the slowdown | [Transcript](../../../../storefront/10_monitoring/SF-MON-002_slow-answers/run-002_2026-12-21/rehearsal.txt) |
| 4 | `weavelink_ready`, `service:http_errors:ratio_rate30s` | Still ready and no 5xx: slow is not reported as broken | Ready 1 and no 5xx throughout | [Transcript](../../../../storefront/10_monitoring/SF-MON-002_slow-answers/run-002_2026-12-21/rehearsal.txt) |
| 5 | `ALERTS{alertstate="firing"}` | Clears after the fix at 10:05:18 | Cleared by 10:05:53 | [Transcript](../../../../storefront/10_monitoring/SF-MON-002_slow-answers/run-002_2026-12-21/rehearsal.txt) |

![Dashboard during the slowdown](dashboard.jpg)

## Cleanup and final data checks

The script restored the target and removed its simulated users. All alerts had cleared at the end. Only the disposable database was touched.

## Limits, service usage and follow-up

- Local pilot on one laptop. Thresholds are proposals from test plan §7, and detection times do not describe the hosted sites.
- Times in the transcript are when the script looked, about every 5 to 6 s, so each can be that late.
- Service usage: local containers only. No Supabase, n8n or Vercel calls.
