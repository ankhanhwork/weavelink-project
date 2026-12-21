# ST-MON-002 · run-001 · Staff slow answers

- Cycle / application / test type / method: outside a QA cycle / Staff / Initial / monitoring
- Requirement and case revision: [test plan](../../../../../../../docs/testing/test_plan.md) §3 (10_monitoring) and §8 steps 3–6, revision 1
- Started / finished: 2026-12-21 10:00 to 10:02 (+07:00). Tester: Thanh, executed by an AI agent
- Branch / app SHA / working tree: `dev-thanh-monitoring-tests` / 8e1c2d7f / monitoring change of this branch, not yet committed when the run was made
- Environment: Windows 11, Docker 29.10.1 (4 CPUs, 8 GB), production builds on Node 24.24.0, PostgreSQL 17.12, Prometheus 3.5.0, Grafana 12.1.0, k6 1.1.0
- Dataset and role: 50 Published synthetic products; Storefront as Guest, Staff as a synthetic Sales Admin
- Isolation: disposable database on a Docker network without a route out. A request from the app container to supabase.com failed to resolve
- Command: `monitoring/rehearse.sh slow mon-slow-001` ([script](../../../../../../../monitoring/rehearse.sh), [rules](../../../../../../../monitoring/prometheus/alerts.yml)); 3 simulated users per app
- Previous run / bug / fix reference: None
- Outcome and reason: **FAIL, test fixture error**. The rules behaved as written; the fault was too weak. Limiting the CPU slowed Storefront unevenly and Staff hardly at all, so a silent alert was correct

| Step | Query | Expected | Observed | Evidence |
|---|---|---|---|---|
| 1 | `service:http_latency_seconds:p95_rate30s` | Baseline below 0.5 s, no alert | 0.05–0.12 s, no alert | [Transcript](../../../../storefront/10_monitoring/SF-MON-002_slow-answers/run-001_2026-12-21/rehearsal.txt) |
| 2 | `service:http_latency_seconds:p95_rate30s` | Above 0.5 s while the app is limited to 0.1 CPU | Peak 0.22 s, never above the threshold | [Transcript](../../../../storefront/10_monitoring/SF-MON-002_slow-answers/run-001_2026-12-21/rehearsal.txt) |
| 3 | `ALERTS{alertstate="firing"}` | `ElevatedP95` fires for both apps and stays until the fix | Did not fire | [Transcript](../../../../storefront/10_monitoring/SF-MON-002_slow-answers/run-001_2026-12-21/rehearsal.txt) |

**Classification.** Fixture error, no application or rule defect. The scenario now locks two database tables for 0.9 s of every second, which does not depend on how much CPU an app needs. Retest in run-002.

## Cleanup and final data checks

The script restored the target and removed its simulated users. All alerts had cleared at the end. Only the disposable database was touched.

## Limits, service usage and follow-up

- Local pilot on one laptop. Thresholds are proposals from test plan §7, and detection times do not describe the hosted sites.
- Times in the transcript are when the script looked, about every 5 to 6 s, so each can be that late.
- Service usage: local containers only. No Supabase, n8n or Vercel calls.
