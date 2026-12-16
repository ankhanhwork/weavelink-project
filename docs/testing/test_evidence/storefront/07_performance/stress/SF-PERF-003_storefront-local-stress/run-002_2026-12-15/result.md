# SF-PERF-003 · run-002 · Footer read fix and repeated limit

- Application / test type / method: Storefront / Retest / performance, stress profile
- Started / finished: 2026-12-15 15:03 to 15:33 (+07:00). Tester: Thanh, executed by an AI agent
- Versions: `before` is the application at 62da038; `after` adds the change to `apps/storefront/src/lib/company-contacts.ts` committed together with this record
- Environment, workload and limits: same as [run-001](../run-001_2026-12-15/result.md), except that the 35 and 40 user comparison could run up to p95 5 s so that no run was cut short
- Outcome: **PASS** for recording the limit and recovery. The fix reduced database reads but **did not measurably improve latency**. The limit from run-001 was not reproduced

## 1. Database reads per page

Counted in the PostgreSQL log for one request.

| Page | Contact reads before | After | All transactions before | After |
|---|---|---|---|---|
| `/` | 2 | 1 | 3 | 2 |
| `/catalog` | 2 | 1 | 2 | 1 |
| `/about` | 2 | 1 | 2 | 1 |
| `/contact` | 3 | 1 | 4 | 2 |
| `/products/[id]` | 2 | 1 | 4 | 3 |

All pages returned 200 with the same number of phone links. Typecheck, both production builds and 409 of 409 tests passed.

## 2. Latency before and after

Three 60 s runs per version and step, in the order before, after, after, before, before, after. No request failed.

| Users | Version | p95 of each run, ms | Median p95 ms | Median req/s |
|---|---|---|---|---|
| 35 | before | 278, 182, 284 | 278 | 29.8 |
| 35 | after | 241, 201, 241 | 241 | 30.6 |
| 40 | before | 386, 261, 239 | 261 | 33.8 |
| 40 | after | 312, 214, 431 | 312 | 33.4 |

The ranges overlap, and the median moves down at 35 users but up at 40. The difference is within the variation between runs, so no speed improvement is claimed. The change is kept because it removes unnecessary database work.

## 3. Repeated limit, `after` version

| Users | p95 pass 1 | p95 pass 2 | Req/s | Failed |
|---|---|---|---|---|
| 50 | 553 ms | 625 ms | 39.5 / 39.3 | 0 |
| 60 | 739 ms | 1,810 ms | 44.3 / 34.5 | 0 |
| 80 | 1,480 ms | 1,840 ms | 46.8 / 42.8 | 0 |
| 100 | 2,000 ms, stopped | 2,150 ms, stopped | 49.6 / 48.4 | 0 |

- 40 users stayed below the 500 ms limit in all six runs, with either version. 50 users exceeded it in both passes.
- **On this laptop the degradation point is therefore between 40 and 50 users.** The 2 s stop limit is reached at about 100.
- Throughput levels off at about 45 to 50 requests per second.
- Recovery: one user after the last run had p95 56 ms and no failures.

![Dashboard from 50 to 100 users](grafana-50-to-100-users.jpg)

Full figures: [k6-summaries.txt](k6-summaries.txt).

## Why run-001 differed

Run-001 measured p95 547 ms at 35 users and 1.3 to 2.2 s at 40, mostly from single runs. The same version now stayed at 182 to 386 ms. Other work on the laptop during run-001 is the most likely reason, but host load was not recorded, so this is not proven.

## Limits

- Local laptop figures, not the capacity of the hosted site. Steps of 50 users and above were measured only with the `after` version.
- The bottleneck is not identified. Reducing the footer reads did not move it, so the run-001 suggestion that they limit capacity is not supported.
- Guest read pages only. Service usage: none.
