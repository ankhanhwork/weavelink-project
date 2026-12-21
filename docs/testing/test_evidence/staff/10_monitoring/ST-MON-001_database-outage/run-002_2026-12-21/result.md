# ST-MON-001 · run-002 · Staff database outage and recovery

- Cycle / application / test type / method: outside a QA cycle / Staff / Regression / monitoring
- Requirement and case revision: [test plan](../../../../../../../docs/testing/test_plan.md) §3 (10_monitoring) and §8 steps 3–6, revision 1
- Started / finished: 2026-12-21 10:30 to 10:32 (+07:00). Tester: Thanh, executed by an AI agent
- Branch / app SHA / working tree: `dev` / f74f522b (merge of pull request 154) / clean
- Environment: Windows 11, Docker 29.10.1 (4 CPUs, 8 GB), production builds on Node 24.24.0, PostgreSQL 17.12, Prometheus 3.5.0, Grafana 12.1.0, k6 1.1.0
- Dataset and role: 50 Published synthetic products; Storefront as Guest, Staff as a synthetic Sales Admin
- Isolation: disposable database on a Docker network without a route out. A request from the app container to supabase.com failed to resolve
- Command: `monitoring/rehearse.sh database dev-database-f74f522b` ([script](../../../../../../../monitoring/rehearse.sh), [rules](../../../../../../../monitoring/prometheus/alerts.yml)); 3 simulated users per app
- Previous run / bug / fix reference: [run-001](../run-001_2026-12-21/result.md)
- Outcome and reason: **PASS**. Both alerts fired and cleared. The same rehearsal covers SF-MON-001

| Step | Query | Expected | Observed | Evidence |
|---|---|---|---|---|
| 1 | `weavelink_ready`, `service:http_errors:ratio_rate30s` | Baseline: ready 1, no errors, no alert | As expected, 10:30:33–10:30:52 | [Transcript](../../../../storefront/10_monitoring/SF-MON-001_database-outage/run-002_2026-12-21/rehearsal.txt) |
| 2 | `weavelink_ready` | 0 after the database stops at 10:30:52 | 0 at 10:31:00 | [Transcript](../../../../storefront/10_monitoring/SF-MON-001_database-outage/run-002_2026-12-21/rehearsal.txt) |
| 3 | `ALERTS{alertstate="firing"}` | `Unavailable` fires | Firing at 10:31:11, about 19 s after the stop | [Transcript](../../../../storefront/10_monitoring/SF-MON-001_database-outage/run-002_2026-12-21/rehearsal.txt) |
| 4 | `service:http_errors:ratio_rate30s`, `ALERTS{alertstate="firing"}` | Above 5%, `SustainedErrors` fires | Peak 76%, firing at 10:31:33, about 41 s after the stop | [Transcript](../../../../storefront/10_monitoring/SF-MON-001_database-outage/run-002_2026-12-21/rehearsal.txt) |
| 5 | `weavelink_ready`, `ALERTS{alertstate="firing"}` | After the restart at 10:31:33: ready 1 and both alerts clear | Ready at 10:31:35, `Unavailable` cleared by 10:31:35, `SustainedErrors` by 10:32:03 | [Transcript](../../../../storefront/10_monitoring/SF-MON-001_database-outage/run-002_2026-12-21/rehearsal.txt) |
| 6 | 5xx count in log, metrics and k6 | The same number | 94 / 94 / 94 | Compared by script after the run |

## Cleanup and final data checks

The script restored the target and removed its simulated users. All alerts had cleared at the end. Only the disposable database was touched.

## Limits, service usage and follow-up

- Local pilot on one laptop. Thresholds are proposals from test plan §7, and detection times do not describe the hosted sites.
- Times in the transcript are when the script looked, about every 5 to 6 s, so each can be that late. The transcript uses UTC.
- No dashboard screenshot was taken for this run.
- Service usage: local containers only. No Supabase, n8n or Vercel calls.
