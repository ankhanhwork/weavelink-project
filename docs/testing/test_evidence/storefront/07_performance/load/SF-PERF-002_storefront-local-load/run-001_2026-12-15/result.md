# SF-PERF-002 · run-001 · Storefront local load

- Application / test type / method: Storefront / Initial / performance, load profile
- Requirement: test plan §7, comparison points only. This does not cover or close SC-006.
- Started / finished: 2026-12-15 14:22 to 14:36 (+07:00). Tester: Thanh, executed by an AI agent
- App SHA: c5dc734cb268e2d40ad33d81935bba6d5c4bb57d. Working tree: monitoring files only, no application changes
- Environment: Windows 11, Intel Core i3-1115G4 (4 threads), 16 GB RAM, Docker 29.10.1 with 7.8 GB. Production build on Node 24.24.0, PostgreSQL 17, k6 1.1.0
- Dataset and role: 50 Published synthetic products, Guest
- Isolation: Docker network without a route out. From the app container, the class Supabase host and a public address were both unreachable
- Procedure: [monitoring/README.md](../../../../../../../../monitoring/README.md), script [load.js](../../../../../../../../monitoring/k6/load.js)
- Workload: each user opens `/`, `/catalog`, `/api/catalog` (one search) and one product page, with about 1 s between requests. A 20 s warm-up ran first and is excluded
- Stop points: failures above 5%, or p95 above 200 ms (three times the one-user baseline), evaluated after 30 s
- Outcome: **PASS** for valid responses and completion up to 20 users with staggered users. The lockstep runs below stopped early and are kept

## Staggered users (random 0.5–1.5 s between requests)

| Run ID | Users | Requests | Failed | Req/s | p50 ms | p95 ms | p99 ms | App CPU / RAM peak | DB CPU peak |
|---|---|---|---|---|---|---|---|---|---|
| latency-002-user | 1 | 88 | 0 | 0.9 | 37 | 61 | 127 | 4% / 233 MB | 8% |
| load2-005-users | 5 | 436 | 0 | 4.6 | 35 | 73 | 89 | 24% / 250 MB | 19% |
| load2-010-users | 10 | 860 | 0 | 9.2 | 36 | 93 | 182 | 27% / 316 MB | 20% |
| load2-020-users | 20 | 1,716 | 0 | 18.2 | 38 | 126 | 205 | 48% / 339 MB | 37% |

CPU is a share of one thread, sampled about every 6 s, so short peaks can be missed.

p95 per route at 20 users: `/` 169 ms, `/api/catalog` 119 ms, `/products/[id]` 94 ms, `/catalog` 54 ms.

![Dashboard at 20 users](grafana-20-users.jpg)

## Lockstep users (first script version)

All users started together and paused for exactly 1 s, so they kept clicking at the same moment.

| Run ID | Users | Requests | Failed | Result |
|---|---|---|---|---|
| latency-001-user | 1 | 116 | 0 | Completed, p95 67 ms |
| load-005-users | 5 | 440 | 0 | Completed |
| load-010-users | 10 | 302 | 0 | Stopped after 30 s, p95 above 200 ms |
| load-020-users | 20 | 605 | 0 | Stopped after 30 s, p95 above 200 ms |
| recovery-001-user | 1 | 60 | 0 | Completed, latency close to the baseline |

Simultaneous clicks are therefore slower than the same number of spread-out users. `/` was the slowest route in both sets (p95 637 ms in the stopped 20-user run).

Full figures: [k6-summaries.txt](k6-summaries.txt).

## Limits and follow-up

- App, database and k6 shared one laptop. Compare stages with each other; do not read these as hosted performance.
- Server response only. Images, scripts, browser rendering and response-to-panel time were not measured.
- No stress, spike or endurance run. The capacity limit was not reached, so 20 users is not a maximum.
- One short run per stage. Sign-in, design, order and Staff flows were not covered.
- No writes were made. Service usage: none.
