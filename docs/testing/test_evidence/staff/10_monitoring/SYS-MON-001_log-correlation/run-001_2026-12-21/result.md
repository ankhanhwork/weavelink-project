# SYS-MON-001 · run-001 · Log correlation, redaction and health checks

- Cycle / application / test type / method: outside a QA cycle / Shared / Initial / monitoring
- Requirement and case revision: [test plan](../../../../../../../docs/testing/test_plan.md) §3 (10_monitoring) and §8 step 2 and step 4, revision 1
- Started / finished: 2026-12-21 09:53 to 10:07 (+07:00). Tester: Thanh, executed by an AI agent
- Branch / app SHA / working tree: `dev-thanh-monitoring-tests` / 8e1c2d7f / monitoring change of this branch, not yet committed when the run was made
- Environment: Windows 11, Docker 29.10.1 (4 CPUs, 8 GB), production builds on Node 24.24.0, PostgreSQL 17.12, Prometheus 3.5.0, Grafana 12.1.0, k6 1.1.0
- Dataset and role: 50 Published synthetic products; Storefront as Guest, Staff as a synthetic Sales Admin
- Isolation: disposable database on a Docker network without a route out. A request from the app container to supabase.com failed to resolve
- Command: `monitoring/rehearse.sh database mon-database-001` ([script](../../../../../../../monitoring/rehearse.sh), [rules](../../../../../../../monitoring/prometheus/alerts.yml)); 3 simulated users per app
- Previous run / bug / fix reference: None
- Outcome and reason: **PASS** for the lines written by the apps, with the observation below

| Step | Query | Expected | Observed | Evidence |
|---|---|---|---|---|
| 1 | `GET /api/sales/pipeline` with a chosen `X-Request-Id`, database unreachable | The same ID in the response header, the error body and the log | Same ID in all three; the log also gave the cause (`28P01`) | [Log sample](log-sample.txt) |
| 2 | Requests with a "database connection failed" line | Each also has a request line with the same ID | 145 of 145 (Storefront), 109 of 109 (Staff) | Script count over both app logs |
| 3 | JSON lines | Time, level, service and message on every line | 1,979 lines, none incomplete | Script count over both app logs |
| 4 | Search of all log lines for the session token, cookies, search terms, product IDs in URLs, email addresses and connection strings | None | None. The only matches for an address were the package name `@weavelink/…@0.0.0` | Script count over both app logs |
| 5 | `/api/health/live`, `/api/health/ready` | 200 and 200 when healthy; 200 and 503 when the database cannot be used | As expected for both apps, before, during and after the database was stopped | Smoke requests from inside the network |
| 6 | `/metrics` on the website port | Not served | 404 | Smoke request |
| 7 | Automated checks | Pass | [telemetry.test.mjs](../../../../../../../tests/telemetry.test.mjs) 3/3: concurrent requests keep their own ID, an invalid ID is replaced | `npm test` |

**Observation, not logged as a defect.** `/products/[id]` does not catch a database error. The visitor gets a plain 500 page, while other pages show a message. Next.js then also prints its own plain-text lines with the raw error message, next to our JSON line. Here that was only `getaddrinfo EAI_AGAIN db`, but a different error could carry data. Review these lines before sharing a log. QA can decide whether the page needs a fix.

## Cleanup and final data checks

The script restored the target and removed its simulated users. All alerts had cleared at the end. Only the disposable database was touched.

## Limits, service usage and follow-up

- Local pilot on one laptop. Thresholds are proposals from test plan §7, and detection times do not describe the hosted sites.
- Times in the transcript are when the script looked, about every 5 to 6 s, so each can be that late.
- Service usage: local containers only. No Supabase, n8n or Vercel calls.
