# SYS-MON-004 · run-001 · Logs, CPU and memory inside Vercel

- Cycle / application / test type / method: outside a QA cycle / Storefront and Staff / Initial / monitoring
- Requirement and case revision: [test plan](../../../../../../../docs/testing/test_plan.md) §3 (10_monitoring) and §8, revision 1. The expected results were written after the first look at the data
- Observed window (+07:00): Storefront request log 2026-12-21 12:27:00 to 12:46:22; Staff logs up to 12:53; Functions screens cover the 12 hours before about 12:55
- Tester: Thanh, who used the sites by hand, took the screenshots and exported the log. An AI agent analysed them
- Target / app SHA: hosted Production, `main` `67656555`, Vercel Hobby plan
- Dataset and role: the shared class database; signed in on both sites
- Previous run / bug / fix reference: none before. Fix for step 4: branch `dev-thanh-sequential-queries`
- Outcome and reason: **FAIL**. One chat request answered 503, and both sites write a database warning at error level

| Step | Check | Expected | Observed | Evidence |
|---|---|---|---|---|
| 1 | Storefront requests, 531 in 19 minutes | No 5xx | **Fail.** One 503: `POST /api/catalog/copilot` (Dony AI chat) at 12:44:43, after 2.7 s. The next AI answer, 21 s later, was 200 but took 8.6 s. Others: 516 × 200, 4 × 201, 3 × 307, 7 × 401 | Log export, summary below |
| 2 | Staff requests, 831 in 12 hours | No 5xx | **Fail.** `/api/admin/contracts` shows 14.3% errors in 7 requests, so one request. It fits the 503 already reported by [ST-E2E-001](../../../../../../../docs/testing/test_evidence/staff/test_cases.md) that morning | [Staff functions](staff-functions.jpg) |
| 3 | Memory | Well below the 2 GB limit | Pass. Average 223 MB Storefront, 230 MB Staff. Highest Storefront request 254 MB | [Storefront](storefront-functions.jpg), [Staff](staff-functions.jpg) |
| 4 | Log lines at error level | None | **Fail.** `DeprecationWarning: Calling client.query() when the client is already executing a query…` on Storefront `POST /api/orders/quote` (12:42:07, answered 201) and Staff `GET /api/admin/batches` (12:52:59 and 12:53:05; the second answered 200) | [Staff log](staff-runtime-log.jpg) |
| 5 | CPU | Recorded; no limit agreed | 75% of requests used at most 46 ms (Storefront) and 17 ms (Staff). CPU throttle P75 12.6% and 16.9%. Cold starts 3.3% and 2.4%. No timeouts | [Storefront](storefront-functions.jpg), [Staff](staff-functions.jpg) |

## Storefront speed in the exported log

| Requests | Count | Answered without 5xx within 0.5 s | Within 1 s | Within 2 s |
|---|---|---|---|---|
| All | 531 | 84.9% | 94.4% | 97.9% |
| Images | 157 | 60.5% | 86.6% | 96.2% |
| Everything else | 374 | 95.2% | 97.6% | 98.7% |

Median 31 ms, p95 1,188 ms, p99 2,924 ms, slowest 8,591 ms (AI chat). The slowest request that did not use AI was `/api/designs`, 4.2 s at 12:40:57, while many images loaded at the same time.

## The database warning (step 4)

- Cause: the code sent several queries at once on one database connection. The library `pg` runs them one at a time anyway, warns, and will stop accepting this in version 9. The project is pinned to 8.23.1, so nothing fails today.
- Effect on users: none observed; the requests with a known status succeeded. It would break these screens after an upgrade to `pg` 9.
- Fix: 13 places in both sites and the shared code now wait for each query before sending the next. A new automated test, `tests/sequential-queries.test.mjs`, fails if the pattern returns.
- Checked locally: old and new batch listing return the same result on made-up data, with 4 queries at once before and 1 after. 485/485 tests, typecheck and both production builds pass. Not yet checked on the hosted sites.

## Limits, service usage and follow-up

- One visitor for 19 minutes is a small sample. It shows what happened, not what is normal.
- The cause of the AI chat 503 is unknown. The route writes no log line, the n8n workflows do not keep their runs, and the database reported no error in that window.
- Vercel shows Staff running in Hong Kong (`hkg1`) for the opened request, while `apps/staff/vercel.json` asks for Singapore (`sin1`), where the database is. All Storefront requests ran in `sin1`. Not explained yet.
- The Hobby plan keeps logs for about an hour and hides response times per route. No Staff log was exported, so Staff speed is not measured here.
- The exported log holds record IDs and search words, so it is not kept in the repository.
- Follow-up: release `main` with the fix, open the same screens again and repeat this case.
- Service usage: page views by the tester, one AI chat session, and reads of the Supabase and n8n logs.

## Follow-up on the open points, 2026-12-21 13:20 (+07:00)

The results above stay as observed. Fixes are on branch `dev-thanh-hosted-503`.

| Point | Cause | Action |
|---|---|---|
| Staff contracts 503 (step 2) | Confirmed. A Sales Admin without the Sales role opened the Sales view. The database refused correctly (`28000`; the only two errors in its log that day, at 11:18), but the code reported the refusal as an outage | Fixed: the answer is now 403 "This view needs the Sales role." An expired session still gets 401. Automated test added |
| AI chat 503 (step 1) | Still unknown: the failed call left no record anywhere | Not fixed. From the next release a failed call writes one log line with the kind of request, HTTP status, error type and duration, never the question or the answer. No automatic retry was added, because MFG-04 §5.5 forbids it; the customer can edit and send again |
| Staff in Hong Kong | Not a fault. Nine reads of both sites answered `x-vercel-id: hkg1::sin1::…`: the request enters through Hong Kong and runs in Singapore | None |
