# SF-MON-002 · run-003 · Storefront slow answers

- Cycle / application / test type / method: outside a QA cycle / Storefront / Regression / monitoring
- Requirement and case revision: [test plan](../../../../../../../docs/testing/test_plan.md) §3 (10_monitoring) and §8 steps 3–6, revision 1
- Started / finished: 2026-12-21 10:32 to 10:33 (+07:00). Tester: Thanh, executed by an AI agent
- Branch / app SHA / working tree: `dev` / f74f522b (merge of pull request 154) / clean
- Environment: Windows 11, Docker 29.10.1 (4 CPUs, 8 GB), production builds on Node 24.24.0, PostgreSQL 17.12, Prometheus 3.5.0, Grafana 12.1.0, k6 1.1.0
- Dataset and role: 50 Published synthetic products; Storefront as Guest, Staff as a synthetic Sales Admin
- Isolation: disposable database on a Docker network without a route out. A request from the app container to supabase.com failed to resolve
- Command: `monitoring/rehearse.sh slow dev-slow-f74f522b` ([script](../../../../../../../monitoring/rehearse.sh), [rules](../../../../../../../monitoring/prometheus/alerts.yml)); 3 simulated users per app
- Previous run / bug / fix reference: [run-002](../run-002_2026-12-21/result.md)
- Outcome and reason: **PASS**. The alert fired and cleared. The same rehearsal covers ST-MON-002

| Step | Query | Expected | Observed | Evidence |
|---|---|---|---|---|
| 1 | `service:http_latency_seconds:p95_rate30s` | Baseline below 0.5 s, no alert | 0.05–0.06 s, no alert | [Transcript](rehearsal.txt) |
| 2 | `service:http_latency_seconds:p95_rate30s` | Above 0.5 s after the slowdown starts at 10:32:33 | 0.77 s at 10:32:46, peak 0.94 s | [Transcript](rehearsal.txt) |
| 3 | `ALERTS{alertstate="firing"}` | `ElevatedP95` fires | Firing at 10:33:13, about 40 s after the slowdown | [Transcript](rehearsal.txt) |
| 4 | `weavelink_ready`, `service:http_errors:ratio_rate30s` | Still ready and no 5xx: slow is not reported as broken | Ready 1 and no 5xx throughout | [Transcript](rehearsal.txt) |
| 5 | `ALERTS{alertstate="firing"}` | Clears after the fix at 10:33:14 | Cleared by 10:33:43 | [Transcript](rehearsal.txt) |

## Cleanup and final data checks

The script restored the target and removed its simulated users. All alerts had cleared at the end. Only the disposable database was touched.

## Limits, service usage and follow-up

- Local pilot on one laptop. Thresholds are proposals from test plan §7, and detection times do not describe the hosted sites.
- Times in the transcript are when the script looked, about every 5 to 6 s, so each can be that late. The transcript uses UTC.
- No dashboard screenshot was taken for this run.
- Service usage: local containers only. No Supabase, n8n or Vercel calls.
