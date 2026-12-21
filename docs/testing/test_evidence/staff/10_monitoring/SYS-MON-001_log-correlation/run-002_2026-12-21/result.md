# SYS-MON-001 · run-002 · Log correlation, redaction and health checks

- Cycle / application / test type / method: outside a QA cycle / Shared / Regression / monitoring
- Requirement and case revision: [test plan](../../../../../../../docs/testing/test_plan.md) §3 (10_monitoring) and §8 step 2 and step 4, revision 1
- Started / finished: 2026-12-21 10:30 to 10:42 (+07:00). Tester: Thanh, executed by an AI agent
- Branch / app SHA / working tree: `dev` / f74f522b (merge of pull request 154) / clean
- Environment: Windows 11, Docker 29.10.1 (4 CPUs, 8 GB), production builds on Node 24.24.0, PostgreSQL 17.12, Prometheus 3.5.0, Grafana 12.1.0, k6 1.1.0
- Dataset and role: 50 Published synthetic products; Storefront as Guest, Staff as a synthetic Sales Admin
- Isolation: disposable database on a Docker network without a route out. A request from the app container to supabase.com failed to resolve
- Command: `monitoring/rehearse.sh database dev-database-f74f522b` ([script](../../../../../../../monitoring/rehearse.sh), [rules](../../../../../../../monitoring/prometheus/alerts.yml)); 3 simulated users per app
- Previous run / bug / fix reference: [run-001](../run-001_2026-12-21/result.md)
- Outcome and reason: **PASS** for the lines written by the apps. The observation of run-001 on raw Next.js error lines still applies

| Step | Query | Expected | Observed | Evidence |
|---|---|---|---|---|
| 1 | `GET /api/sales/pipeline` with a chosen `X-Request-Id` and an unknown session | The same ID in the response header, the error body and the log | Same ID in all three, answer 401 | [Log sample](log-sample.txt) |
| 2 | Requests with a "database connection failed" line | Each also has a request line with the same ID | 149 of 149 (Storefront), 94 of 94 (Staff). 8 more lines per app have no ID: they come every 5 s from the readiness probe of the metrics endpoint, not from a visitor | Script count over both app logs |
| 3 | JSON lines | Time, level, service and message on every line | 1,629 lines, none incomplete | Script count over both app logs |
| 4 | Search of all log lines for cookies, session names, search terms, email addresses, passwords and connection strings | None | None | Script count over both app logs |
| 5 | `/api/health/live`, `/api/health/ready` | 200 and 200 when healthy; 200 and 503 when the database cannot be used | As expected for both apps, before, during and after the database was stopped | Requests from inside the network |
| 6 | `/metrics` on the website port | Not served | 404 for both apps | Same requests |
| 7 | Automated checks | Pass | Typecheck, both production builds and 484/484 tests at the same commit | `npm run typecheck`, `npm run build`, `npm test` |

**Difference from run-001.** Step 1 used an unknown session, so the answer was 401 and not a database error. The link between a database error and its request is covered by step 2.

A first attempt at step 7 failed because typechecks, tests and containers ran at the same time and Windows ran out of memory. Run one after another, everything passed.

## Cleanup and final data checks

The database was started again after step 5 and the target was stopped after the checks. Only the disposable database was touched.

## Limits, service usage and follow-up

- Local pilot on one laptop. Thresholds are proposals from test plan §7, and detection times do not describe the hosted sites.
- No dashboard screenshot was taken for this run.
- Service usage: local containers only. No Supabase, n8n or Vercel calls.
