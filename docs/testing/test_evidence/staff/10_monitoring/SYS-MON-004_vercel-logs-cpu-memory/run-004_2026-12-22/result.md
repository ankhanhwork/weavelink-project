# SYS-MON-004 · run-004 · Production retest on 22 December 2026

**FAIL.** Storefront returned HTTP 503 for its only subject segmentation request. The café polo question, the Sales permission message and the customer cancellation notice all passed their UI checks. Staff recorded no 5xx responses.

- Thanh tested Storefront as a Customer and Staff as a Sales Admin without Sales access. Codex analysed the supplied evidence. This manual retest sits outside the QA cycles.
- [Staff register](../../../test_cases.md) · [Test plan](../../../../../test_plan.md) §§3, 5, 8 and 9 · revision 1, P1 · [Previous failure](../run-003_2026-12-21/result.md) · [Original measurements](../run-001_2026-12-21/result.md)
- Both exports identify Production on `main`, one deployment per app, region `sin1`. PR #166 included the Staff fixes from #161 and #164. The latest known `origin/main` was `30549f94` (#184). The exports do not establish the deployed commit. Browser and viewport were not recorded.
- All times below are on 22 December 2026 in Vietnam (UTC+7). The first exported request was at 12:29:58. The last UI evidence was captured at about 12:47. The Functions screenshots arrived at about 12:49 and show the preceding 12 hours. The precise start and end of that dashboard interval are unknown.

## Manual checks

| Step | Check and expectation | Observation | Evidence |
|---|---|---|---|
| 1 | Ask “Áo polo nào hợp làm đồng phục quán cà phê?” after signing in. Expect an answer. | **PASS.** The answer recommended two polo styles. All 10 Copilot POSTs returned 2xx (nine 200, one 201). Of four GETs, three returned 200 and one returned 401. The export does not identify the text of any one request. | [Chat answer](chat-answer.png) |
| 2 | Open `/consultant/contracts` without Sales access. Expect a refusal and no lingering loading message. | **PASS.** Staff displayed “This view needs the Sales role.” without “Loading contracts…”. The log includes a 403 on `GET /api/admin/contracts` at 12:37:37 in 30 ms. The other two API reads returned 200. | [Contracts](staff-contracts-403.png) |
| 3 | Use both apps and inspect the full exported windows for 5xx responses. | **FAIL.** `POST /api/designs/segment` returned 503 at 12:41:53.134 after 822 ms. No other 5xx appeared. [BUG-49](../../../../storefront/bug_report.md#bug-49) tracks the failed request. | [Sanitized requests](requests.csv) |
| 4 | Check for error-level log entries, including the earlier database warning. | **Incomplete.** All 445 exported rows have empty level and message fields. There is no visible warning, but request metadata cannot establish that runtime logs were clean. Staff batches returned 200 twice. The Storefront quote route was absent. | Request exports |
| 5 | Cancel an assigned synthetic design request as its Customer. Open it as Sales Admin and check the actor and reason. | **PASS.** Staff showed “Cancelled by the customer” and “Customer cancellation for monitoring retest”. The read-only Supabase check confirmed the same reason, Cancelled state, Approved cancellation and zero fee at 12:47:11. Both exports had already ended. | [Staff notice](staff-cancelled.png) |
| 6 | Record CPU and response times. Check memory against the limit. | **PASS for the sampled requests.** Peaks were 250 MB and 255 MB against 2,048 MB. No CPU or latency threshold has been agreed. | Tables below |

## Request exports

[Sanitized CSV](requests.csv) contains one row per distinct request ID from the two original exports. Only the time, app, HTTP method, route template, status, duration and peak memory are retained. Both exports had complete status and duration fields. Median uses the mean of the middle pair for an even count. P95 and P99 use the nearest rank across all statuses.

| App | Exported window | Requests | HTTP statuses | 5xx rate | Median | P95 | P99 | Maximum |
|---|---|---:|---|---:|---:|---:|---:|---:|
| Storefront | 12:29:58–12:43:30 | 188 | 183 × 200, 1 × 201, 3 × 401, 1 × 503 | 1/188 (0.53%) | 120.5 ms | 850 ms | 12,093 ms | 20,360 ms |
| Staff | 12:32:02–12:38:15 | 257 | 251 × 200, 1 × 403, 5 × 404 | 0/257 (0%) | 76 ms | 437 ms | 683 ms | 1,069 ms |

The longest Storefront request was a successful try-on. Two successful Copilot POSTs took 12,093 ms and 9,420 ms. Staff's longest request was a successful pipeline detail read. Five Staff 404s came from two distinct product image paths. Check whether those images should exist. Three 200 reads of the Staff cancellations API at 12:37 preceded the actual cancellation.

Compared with run-001, Storefront P95 went from 1,188 to 850 ms and P99 from 2,924 to 12,093 ms. Chat produced the earlier Storefront 503. Segmentation produced this one. Different traffic and short windows limit comparisons. Run-001 had no Staff export.

## Vercel Functions · Production · Last 12 hours

| App | Invocations | Errors | Timeouts | Active CPU P75 | Mean memory / displayed limit | CPU throttle P75 | Cold starts |
|---|---:|---:|---:|---:|---:|---:|---:|
| Storefront | 814 | 0.2% | 0% | 78 ms | 216 MB / 2.05 GB | 13.1% | 9.7% |
| Staff | 998 | 0% | 0% | 35 ms | 225 MB / 2.05 GB | 10.2% | 2.2% |

The Storefront dashboard showed 25 Copilot invocations and 0% errors on that route. The 12-hour totals can include other deployments. They cannot identify every failing route or be combined with the shorter CSV samples. Per-route P75 response time was locked. The original dashboards contain account identifiers, so only the readings are transcribed here. The original CSVs also stay outside Git.

## Final state and next checks

The synthetic Windbreaker request YC-65648F85 remains cancelled. No order was linked and no fee was charged. The earlier November example showed only a status badge and was not used to verify the notice. The tester reported the Production switch to Dony AI v2. Chat behaviour is consistent with that change. The exports do not identify the webhook, n8n execution count or provider spend.

Review the Production segmentation configuration and runtime error for BUG-49. Then repeat the customer action and capture both request exports and error-level runtime logs through the last Staff check. Record the deployed SHAs. This run does not complete the separate Staff end-to-end cases or the deferred SF-AI-004 tests.
