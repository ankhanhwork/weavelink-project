# SYS-MON-002 · run-002 · Stopped app and stored metrics

- Cycle / application / test type / method: outside a QA cycle / Shared / Regression / monitoring
- Requirement and case revision: [test plan](../../../../../../../docs/testing/test_plan.md) §3 (10_monitoring) and §8 steps 3–6, revision 1
- Started / finished: 2026-12-21 10:33 to 10:36 (+07:00). Tester: Thanh, executed by an AI agent
- Branch / app SHA / working tree: `dev` / f74f522b (merge of pull request 154) / clean
- Environment: Windows 11, Docker 29.10.1 (4 CPUs, 8 GB), production builds on Node 24.24.0, PostgreSQL 17.12, Prometheus 3.5.0, Grafana 12.1.0, k6 1.1.0
- Dataset and role: 50 Published synthetic products; Storefront as Guest, Staff as a synthetic Sales Admin
- Isolation: disposable database on a Docker network without a route out. A request from the app container to supabase.com failed to resolve
- Command: `monitoring/rehearse.sh stopped dev-stopped-f74f522b` ([script](../../../../../../../monitoring/rehearse.sh), [rules](../../../../../../../monitoring/prometheus/alerts.yml)); 3 simulated users per app
- Previous run / bug / fix reference: [run-001](../run-001_2026-12-21/result.md)
- Outcome and reason: **PASS**

| Step | Query | Expected | Observed | Evidence |
|---|---|---|---|---|
| 1 | `up`, `weavelink_ready` | Storefront goes down when it is stopped at 10:34:13 | No answer at 10:34:20 | [Transcript](rehearsal.txt) |
| 2 | `ALERTS{alertstate="firing"}` | `Unavailable` for Storefront only | Firing at 10:34:37, about 24 s after the stop. Staff stayed ready with no errors | [Transcript](rehearsal.txt) |
| 3 | `ALERTS{alertstate="firing"}` | Clears after the start at 10:34:38 | Ready again at 10:34:45 and cleared | [Transcript](rehearsal.txt) |
| 4 | `count_over_time(weavelink_ready[5m])` at a fixed time | The same number before and after a Prometheus restart | Storefront 51 and 51, Staff 52 and 52 | Queried before and after the restart |
| 5 | Prometheus runtime information | Metrics kept for 30 days | `storageRetention` 30d. The setting was read; 30 days were not waited out | Prometheus API |

## Cleanup and final data checks

The script restored the target and removed its simulated users. All alerts had cleared at the end. Only the disposable database was touched.

## Limits, service usage and follow-up

- Local pilot on one laptop. Thresholds are proposals from test plan §7, and detection times do not describe the hosted sites.
- Times in the transcript are when the script looked, about every 5 to 6 s, so each can be that late. The transcript uses UTC.
- No dashboard screenshot was taken for this run.
- Service usage: local containers only. No Supabase, n8n or Vercel calls.
