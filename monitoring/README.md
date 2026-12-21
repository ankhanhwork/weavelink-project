# Local monitoring and load runs

Grafana, Prometheus and k6 for test plan §7–8 (`docs/testing/test_plan.md`). Everything runs on this machine. Requires Docker Desktop, about 5 GB of free memory, and Git Bash with Python for the isolated target.

## Dashboards

```powershell
docker compose -f monitoring/docker-compose.yml up -d
```

No login; the ports are open to this machine only.

| Dashboard | Shows | Source |
|---|---|---|
| [System](http://localhost:3002/d/weavelink-system) | Readiness, alerts, CPU, memory and database connections of both apps | The apps |
| [Service](http://localhost:3002/d/weavelink-service) | Traffic, errors and latency of Storefront or Staff | The apps |
| [Golden Signals](http://localhost:3002/d/weavelink-golden-signals) | What the simulated users experienced in a load run | k6 |
| [Hosted sites](http://localhost:3002/d/weavelink-hosted) | Whether the two public sites and their database answer, and how fast | k6, see below |

The first two need the isolated target below. The hosted sites and `npm run dev` do not send anything here.

## Watch the hosted sites

```powershell
docker compose -f monitoring/docker-compose.yml --profile hosted up -d
```

Works on its own, without the isolated target. Every 30 seconds [probe.js](k6/probe.js) asks each site two questions, as one visitor, without signing in or changing anything:

| Check | Request | Passes when |
|---|---|---|
| page | `/login`, `/staff/login` | The page answers 200 |
| data | `/api/catalog` | The catalog lists products |
| data | `/api/auth/session` on Staff, with a made-up session | 401. Staff has to ask the database first, and answers 503 when it cannot |

| Alert | Fires when | Then |
|---|---|---|
| `HostedDown` (critical) | A check fails for 45 s, so one failed round is ignored | Only "data" fails: look at Supabase. "page" fails too: look at Vercel. Everything fails: check your own connection first |
| `HostedSlow` (warning) | The 3-minute median stays above 2 s for one minute | Compare both sites; if both are slow, it is probably the connection or the database |

It is about 11,500 requests a day against the class accounts, so stop it when nobody is looking. It also stops by itself after 24 hours (`PROBE_FOR`).

```powershell
docker compose -f monitoring/docker-compose.yml --profile hosted stop hosted
```

To rehearse the alert, set `$env:REHEARSAL="1"; $env:PROBE_FOR="6m"` before starting. After one minute the probe asks for a page that does not exist, for three minutes, under the name `rehearsal`. The sites themselves are never broken, and nothing here may be used to put load on them.

Limits: it sees the sites from this machine only while the machine and Docker are on, and "Successful checks" does not count the time in between. It cannot see CPU, memory, logs or errors inside Vercel. For those, open the project in Vercel: Logs → Request Logs (kept for about an hour, with a download button) and Observability → Functions. When the AI chat fails, search the logs for `ai workflow failed`: `TimeoutError` means no answer within 15 seconds, 503 usually means the workflow could not classify the question, 502 means it rejected its own answer, and any other status points to n8n itself or to the wrong workflow in `MFG04_AI_URL` (v1 answers an error to `mode: route`). If only `ai chat failed` appears, Storefront rejected the answer or, with a `code`, the database failed.

## Start the isolated target

**Every Storefront page reads the database**, including `/` and `/about`, because the shared footer loads the company contacts. A normal localhost run uses the shared class Supabase through `.env`, so never point a load tool or a rehearsal at `localhost:3000`, Preview or Production.

`docker-compose.load.yml` provides a separate target instead: production builds of Storefront and Staff and a disposable PostgreSQL with 50 synthetic products, on a Docker network with no route out.

1. Prepare throwaway passwords, certificates and seed data in `.local/load` (git-ignored). Run it again only together with step 2.

```powershell
& "C:\Program Files\Git\bin\bash.exe" monitoring/load-target/prepare.sh
```

2. Build and start the target.

```powershell
docker compose -f monitoring/docker-compose.yml -f monitoring/docker-compose.load.yml up -d --build --wait --renew-anon-volumes
```

`--renew-anon-volumes` starts from an empty database; without it Docker reuses an older one with the previous password. If Docker stops during the build, run the command again: finished parts are kept.

## Rehearse a failure

Breaks the isolated target on purpose, then checks that the right alerts fire and clear. Each run takes 1.5 to 3 minutes. Use a new run ID every time. The last line is `END PASS` or `END FAIL`.

```powershell
& "C:\Program Files\Git\bin\bash.exe" monitoring/rehearse.sh database mon-database-001
```

| Scenario | What it does | Alerts expected |
|---|---|---|
| `database` | Stops the database | `SustainedErrors` and `Unavailable` for both apps |
| `slow` | Locks two database tables for 0.9 s of every second, so answers are slow but correct | `ElevatedP95` for both apps |
| `stopped` | Stops Storefront only | `Unavailable` for Storefront |

## Alerts

Pilot rules in [alerts.yml](prometheus/alerts.yml), visible on the dashboards and at http://localhost:9090/alerts. Nothing is sent outside this machine. The person running the test owns the alert. Thresholds come from the values proposed in test plan §7 and are not approved targets.

| Alert | Fires when | Look at | Then |
|---|---|---|---|
| `SustainedErrors` (critical) | More than 5% of answers are 5xx for 30 s | "Requests per second by result", then the log lines below with `"level":"error"` | Restore the failing dependency, or go back to the last working build |
| `ElevatedP95` (warning) | p95 stays above 500 ms for 30 s | "p95 by route", database connections, app CPU | Lower the load; if one route is slow, look at its queries |
| `Unavailable` (critical) | The app or its database does not answer for 15 s | "Readiness", then `docker compose ... ps` | Start the stopped container. Pages can still answer 200 during a database outage, so do not rely on the error share |

An alert is over when it has cleared and "Ready" is green again. Check the rules after editing them:

```powershell
docker run --rm -v "${PWD}/monitoring/prometheus:/p:ro" --entrypoint promtool prom/prometheus:v3.5.0 test rules /p/alerts.test.yml
```

## Logs and request IDs

```powershell
docker compose -f monitoring/docker-compose.yml -f monitoring/docker-compose.load.yml logs storefront staff --since 10m
```

Each app writes one JSON line per request: time, level, service, message, request ID, route pattern, status and duration. The same ID is in the `X-Request-Id` response header and in the `request_id` of an API error, so a reported error can be found directly. These lines never contain raw URLs, error messages, request bodies, cookies or user data. For an uncaught page error Next.js also prints its own plain-text lines, which do include the error message; review them before sharing a log. These are technical logs; the business audit log (S50) is separate.

Request lines, request IDs and metrics exist only when `METRICS_PORT` is set, which only the isolated target does. The website itself never serves the metrics. Both apps always offer two health checks:

- `/api/health/live`: 200 when the app runs.
- `/api/health/ready`: 200 when it also reaches the database, otherwise 503.

## Measure under load

Run one stage at a time. Use a new `TESTID` for every stage and choose it under **Run ID** in Grafana. `P95_LIMIT_MS` is optional and stops the run when p95 stays above it.

```powershell
$env:TARGET="storefront"; $env:TESTID="load-005-users"; $env:VUS="5"; $env:DURATION="60s"; docker compose -f monitoring/docker-compose.yml -f monitoring/docker-compose.load.yml --profile load run --rm k6
```

For Staff set `$env:TARGET="staff"` and first renew the synthetic Sales Admin session, which lasts 30 minutes:

```powershell
docker compose -f monitoring/docker-compose.yml -f monitoring/docker-compose.load.yml exec db sh /seed/staff-session.sh
```

k6 also stops when more than 5% of requests fail.

## Stop

```powershell
docker compose -f monitoring/docker-compose.yml -f monitoring/docker-compose.load.yml down
```

Stored metrics survive `down`. `down -v` erases them. Docker can hold memory after a build; quitting Docker Desktop releases it.

## Retention

| Data | Kept | Set in |
|---|---|---|
| Metrics | 30 days | `docker-compose.yml` |
| Logs | At most 30 MB per app, and only until the container is removed. The 14 days proposed in the test plan would need Loki | `docker-compose.load.yml` |
| Traces | Not collected | |

## Service level: example only

No target is approved. The dashboards are ready for this definition from test plan §8:

- Eligible: every request except static files, health checks and requests the visitor cancelled.
- Good: not a 5xx answer, and finished within 500 ms.
- Example: 99.5% good over 30 days allows 0.5% bad.

"Coverage" on the Service dashboard shows how much of the period was measured. A result with low coverage says nothing about the missing time.

## Reading the numbers

- Take final load figures from the k6 summary. The Errors panel estimates a 30-second rate and can be skewed at the end of a run.
- On Golden Signals, p95 is cumulative from the start of a run. On Service, it covers the last 30 seconds and is estimated from buckets.
- Latency covers the server response only, not images, scripts or browser rendering.
- The apps, database and load generator share one laptop. Use the results to compare stages, not to predict hosted performance. They do not close the SC-006 staging gate.

## Differences from the hosted environment

- PostgreSQL 17 without Supabase Auth, Storage or pg_cron; minimal stand-ins let the migrations run. Sign-in, uploads and scheduled jobs do not work here. Staff runs use a session created directly in the disposable database.
- Four migrations are skipped (see `load-target/init.sh`), and migrations that depend on later files are applied after them.
- The images trust a throwaway certificate authority instead of the Supabase one. Application code in the repository is unchanged.
