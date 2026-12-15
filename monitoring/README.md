# Local monitoring and load runs

Grafana, Prometheus and k6 for test plan §7–8 (`docs/testing/test_plan.md`). Everything runs on this machine. Requires Docker Desktop, about 5 GB of free memory, and Git Bash with Python for the load target.

## Open the dashboard

```powershell
docker compose -f monitoring/docker-compose.yml up -d
```

Open http://localhost:3002/d/weavelink-golden-signals (no login, loopback only). The panels show data sent by k6. Browsing the website yourself does not add anything to them.

## Measure Storefront

**Every Storefront page reads the database**, including `/` and `/about`, because the shared footer loads the company contacts. A normal localhost run uses the shared class Supabase through `.env`, so never point a load tool at `localhost:3000`, Preview or Production.

`docker-compose.load.yml` provides a separate target instead: a production build of Storefront and a disposable PostgreSQL with 50 synthetic products, on a Docker network with no route out. k6 can only call that container.

1. Prepare throwaway passwords, certificates and seed data in `.local/load` (git-ignored). Run it again only together with step 2.

```powershell
& "C:\Program Files\Git\bin\bash.exe" monitoring/load-target/prepare.sh
```

2. Build and start the target.

```powershell
docker compose -f monitoring/docker-compose.yml -f monitoring/docker-compose.load.yml up -d --build --wait
```

3. Run one stage at a time. Use a new `TESTID` for every stage and choose it under **Run ID** in Grafana. `P95_LIMIT_MS` is optional and stops the run when p95 stays above it.

```powershell
$env:TESTID="load-005-users"; $env:VUS="5"; $env:DURATION="60s"; docker compose -f monitoring/docker-compose.yml -f monitoring/docker-compose.load.yml --profile load run --rm k6
```

k6 also stops when more than 5% of requests fail.

## Stop

```powershell
docker compose -f monitoring/docker-compose.yml -f monitoring/docker-compose.load.yml down
```

Stored metrics survive `down`. `down -v` erases them. Docker can hold memory after a build; quitting Docker Desktop releases it.

## Reading the numbers

- Take final figures from the k6 summary. The Errors panel estimates a 30-second rate and can be skewed at the end of a run.
- p95 is cumulative from the start of a run.
- Latency covers the server response only, not images, scripts or browser rendering.
- The app, database and load generator share one laptop. Use the results to compare stages, not to predict hosted performance. They do not close the SC-006 staging gate.

## Differences from the hosted environment

- PostgreSQL 17 without Supabase Auth, Storage or pg_cron; minimal stand-ins let the migrations run. Sign-in, uploads and scheduled jobs do not work here.
- Two migrations are skipped (see `load-target/init.sh`), and migrations that depend on later files are applied after them.
- The image trusts a throwaway certificate authority instead of the Supabase one. Application code in the repository is unchanged.
