# SF-PERF-003 · run-001 · Storefront local stress

- Application / test type / method: Storefront / Initial / performance, stress profile
- Requirement: test plan §7, "record first sustained degradation or highest observed stable step". This does not cover SC-006.
- Started / finished: 2026-12-15 14:42 to 14:51 (+07:00). Tester: Thanh, executed by an AI agent
- App SHA: 62da03874d0cea744e1d1df44a87df284c27ccb1. Working tree: one extra check in `monitoring/k6/load.js`
- Environment, dataset, isolation and workload: same as [SF-PERF-002](../../../load/SF-PERF-002_storefront-local-load/run-001_2026-12-15/result.md). Supabase was confirmed unreachable from the app container before the run
- Limits set before the run: degradation at p95 above 500 ms or errors from 1%; stop at p95 above 2 s or errors above 5%; at most 320 users
- Outcome: **PASS**. The degradation point was found and the application recovered

## Result

On this laptop Storefront stayed within the limits up to **30 users**. It first crossed the 500 ms limit at **35 users** and was clearly degraded at 40. No request failed at any step, so the effect was waiting time, not errors.

| Run ID | Users | Requests | Failed | Req/s | p50 ms | p95 ms | p99 ms | App CPU peak | DB CPU peak |
|---|---|---|---|---|---|---|---|---|---|
| stress-baseline-001 | 1 | 60 | 0 | 1.0 | 37 | 64 | 72 | 10% | 7% |
| stress-025-users | 25 | 1,392 | 0 | 21.7 | 54 | 341 | 507 | 106% | 99% |
| stress-030-users | 30 | 1,640 | 0 | 25.4 | 58 | 282 | 470 | 82% | 54% |
| stress-035-users | 35 | 1,852 | 0 | 28.5 | 86 | 547 | 1,040 | 110% | 82% |
| stress-040-users | 40 | 1,194 | 0 | 24.9 | 157 | 2,220 | 3,470 | 113% | 155% |
| stress-040-repeat | 40 | 1,736 | 0 | 26.9 | 177 | 1,260 | 2,270 | 160% | 123% |

CPU is a share of one thread. `stress-040-users` ran first, straight after the baseline, and stopped early at the 2 s limit. The lower steps were then used to locate the limit, and 40 users was repeated. The 80 to 320 user steps were not run because the stop point had been reached.

Throughput levelled off near 28 requests per second: 40 users received no more pages per second than 35.

**Recovery:** one user right after the stopped run had p95 82 ms against a 64 ms baseline, with no failures.

![Dashboard from 25 to 40 users](grafana-25-to-40-users.jpg)

Full figures: [k6-summaries.txt](k6-summaries.txt).

## Likely causes

Observed, not yet proven by a change and retest:

- All 6 database connections were in use at peak. The pool allows 3 (`packages/auth/src/database.ts`); 6 were seen, so the server appears to hold two pools.
- One home page view takes 3 connections: the product list once and the footer contacts twice (`apps/storefront/src/app/layout.tsx`, `FooterContacts` and `FooterPhone`). Every page pays for the two footer reads.
- The product list query takes about 20 ms of database time per call (9 ms planning, 11 ms execution) and runs on every home page and catalog API request.
- App, database and k6 shared 4 threads, so CPU contention is part of the result.

Suggested first step: read the footer contacts once per page, then repeat the 35 and 40 user steps.

## Limits

- Local laptop figures. The hosted site runs on different hardware and scales differently, so 30 users is not its capacity.
- One run per step, except 40 users. The two runs at 40 differ noticeably, and 25 users was slower than 30, so treat the limit as approximate.
- Users pause about 1 s between pages. Real visitors pause longer, so more of them could be served.
- Guest read pages only. Staff, sign-in, writes, spike and endurance were not covered. Server response only, no browser rendering.
- Service usage: none.

## Correction, 2026-12-15

The limit of 30 to 35 users above was not reproduced. In [run-002](../run-002_2026-12-15/result.md) the same application version stayed below 500 ms at 35 and 40 users in three runs each. Use the 40 to 50 user range from run-002. The footer reads were also tested and did not measurably affect latency. The original observations are kept unchanged.
