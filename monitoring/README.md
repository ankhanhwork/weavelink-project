# Local monitoring (Grafana + Prometheus + k6)

Dashboard for test plan §8 (`docs/testing/test_plan.md`). Everything runs on this machine and binds to `127.0.0.1`.

Requires Docker Desktop.

## Open the dashboard

```powershell
docker compose -f monitoring/docker-compose.yml up -d
```

Grafana: http://localhost:3002 → Dashboards → WeaveLink → **WeaveLink - Golden Signals** (no login, loopback only). Prometheus: http://localhost:9090.

Panels: traffic (req/s), error share, p95 latency, virtual users, latency per route, req/s per status, users vs errors. The data comes from k6 runs, so the panels stay empty until a run is sent.

## Send a k6 run (when the team is ready to test)

Read test plan §7 first. In particular, do not load the shared class Supabase, Preview or Production. Start the app with a production build (`npm run build`, then start the workspace), then:

```powershell
$env:TESTID="run-001"; $env:VUS="5"; $env:DURATION="1m"; $env:ROUTES="/,/about"; docker compose -f monitoring/docker-compose.yml --profile load run --rm k6
```

`BASE_URL` defaults to Storefront at `http://host.docker.internal:3000`. Use port 3001 for Staff. Pick the run in the **Run ID** selector. Routes such as `/catalog` and `/api/*` read Supabase, so check the isolation gate before adding them.

## Stop

```powershell
docker compose -f monitoring/docker-compose.yml down
```

Data survives `down`. `down -v` erases the stored metrics and Grafana state.

Limits: these signals are client-side and measured by k6. The server's CPU, RAM and connection pool are not collected yet. p95 is cumulative from the start of a run, so it reacts slowly to late changes; use a new `TESTID` for each load stage you want to compare.
