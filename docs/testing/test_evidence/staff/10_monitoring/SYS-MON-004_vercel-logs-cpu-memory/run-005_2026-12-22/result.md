# SYS-MON-004 · run-005 · Production retest on 22 December 2026

**PASS on Production `91f94c12`.** Both apps met the [case criteria](../../../test_cases.md). There were no 5xx or 404 responses in 305 requests, no Error or Fatal entries in the runtime views, and peak memory stayed below 12% of the limit. Subject segmentation returned a transparent PNG and all 20 Staff image reads succeeded. [Run-004](../run-004_2026-12-22/result.md) remains a historical failure.

- Thanh / Codex · outside QA cycles · P1 · revision 1 · [Staff register](../../../test_cases.md) · [Test plan §8](../../../../../test_plan.md) · [BUG-49](../../../../storefront/bug_report.md#bug-49).
- Storefront Production, Windows, Edge 159.0.4402.72, 1440 × 1000. Synthetic Customer, published WL-POLO-002 and the logo-holes fixture. A preflight opened the editor and logged out without calling AI at 21:40:48–21:40:55. The test ran at 21:41:36–21:42:02 (UTC+7).
- An Khánh added the missing Production settings and redeployed `24f9fac3` earlier that day ([configuration record](https://github.com/ankhanhwork/weavelink-project/commit/99390f27)). This retest covered [PR #205](https://github.com/ankhanhwork/weavelink-project/pull/205). Vercel rate limited the later `3fd1fe08` deployments.

## Storefront background removal

| Step | Expected | Observed |
|---|---|---|
| Sign in and open the product editor | Customer session and workspace load | Both requests returned 200. |
| Add the sample PNG and select Subject segmentation (AI) | One successful PNG response | `POST /api/designs/segment` at browser time 21:41:41.307–21:41:58.320 returned 200 and `image/png`, 1536 × 1024 with alpha. Browser elapsed time was 17.013 s. |
| Review the preview | Transparent background with intact artwork | The 1200 × 800 preview retained the blue ring and gold letters. Alpha was 0 at the corner and in the hole, 254 on the ring. Apply was enabled. |
| Cancel and sign out | No design saved or submitted | The dialog closed. Logout returned 200 and a subsequent session check returned 401. |

The browser request ID matched the only segmentation POST in the Storefront export. Vercel logged it at 21:41:51.339 (UTC+7), with 16,554 ms duration and 215 MB peak memory. Browser and server timestamps differ by about ten seconds. Durations come from each source independently.

![Original logo and AI preview on the checkerboard](segmentation.png)

## Staff product covers

Thanh supplied three screenshots of the product editor after [PR #193](https://github.com/ankhanhwork/weavelink-project/pull/193). The first two products accounted for the five image 404s in run-004. The third checks that a valid cover still appears.

| SKU | Expected | Observed in Catalog Preview | Evidence |
|---|---|---|---|
| WL-WORK-005 | Placeholder for a missing cover | PASS · “No cover image” | [Reflective protective shirt](staff-wl-work-005.png) |
| DEMO-PANTS-006 | Placeholder for a missing cover | PASS · “No cover image” | [Workwear trousers](staff-demo-pants-006.png) |
| WL-POLO-002 | A visible product photo | PASS · White polo shirt | [Fold-over collar polo shirt](staff-wl-polo-002.png) |

The Staff export includes six list API reads, three editor page requests and three product detail API reads, all HTTP 200. The three editor requests matched the products above at 21:49:00, 21:49:36 and 21:50:01 respectively. All 20 GETs to `/api/admin/products/images/[id]` returned 200. Neither of the two pending assets behind the five previous 404s was requested. The screenshots show the editor. The list check used HTTP responses only.

## Vercel request logs

[Sanitized requests](requests.csv) contain one row per distinct request ID. The two full exports cover Production on `main` in `sin1`. All times use UTC+7 on 22 December. The exports overlap the earlier [Grafana probe](../../SYS-MON-003_hosted-sites/run-002_2026-12-22/result.md). The retest subset starts at 21:40 and includes the last Staff product view.

| App | First to last exported request | Total | 200 | 307 | 401 | 404 | 5xx |
|---|---|---:|---:|---:|---:|---:|---:|
| Storefront | 21:21:16.708–21:42:11.430 | 101 | 99 | 0 | 2 | 0 | 0 |
| Staff | 21:21:17.065–21:50:02.179 | 204 | 181 | 1 | 22 | 0 | 0 |

All 24 denials were on `/api/auth/session`. The two Storefront denials followed logout. Staff recorded 21 during the earlier probe window and one before login. The redirect was on the Staff root path. No request failed on the product image or segmentation routes.

| App and sample | Requests | Median (ms) | P95 (ms) | P99 (ms) | Max (ms) | Peak memory (MB) |
|---|---:|---:|---:|---:|---:|---:|
| Storefront · full export | 101 | 35 | 542 | 1,815 | 16,554 | 237 |
| Staff · full export | 204 | 16 | 977 | 1,123 | 1,297 | 231 |
| Storefront · from 21:40 | 37 | 20 | 1,815 | 16,554 | 16,554 | 230 |
| Staff · from 21:40 | 161 | 24 | 1,007 | 1,193 | 1,297 | 231 |

All rows had durations and memory readings. Medians average the two middle values for even samples. P95 and P99 use nearest rank across all statuses. The memory limit was 2,048 MB per request. The two retest rows are subsets of the full exports.

## Runtime logs and deployment

Both supplied Runtime Logs screenshots show the last 30 minutes (approximately 21:23–21:53), covering the retest. All four level counters were zero for each app. The environment filter was collapsed. The CSVs confirm Production for requests, but their blank level and message fields alone cannot establish runtime severity.

| Project | Info | Warning | Error | Fatal | Production deployment ID |
|---|---:|---:|---:|---:|---|
| weavelink-storefront | 0 | 0 | 0 | 0 | `dpl_A9jkkTMnKkK6TG4WjGahxGBvKiio` |
| weavelink-staff | 0 | 0 | 0 | 0 | `dpl_HdX8BPkHb8Aj3R4JE9sQ33cG3yMV` |

Each CSV had one deployment ID. Both match the Vercel status links for [91f94c12](https://github.com/ankhanhwork/weavelink-project/commit/91f94c12f811a5deaf1971fca77e2f5f9725e217). Both deployment screenshots show Ready on Production at `91f94c1`. The four account-bearing screenshots are transcribed here. They and the raw exports stay outside Git.

## Functions · Production · last 12 hours

| App | Invocations | Error rate | Timeout | Active CPU P75 | Average memory / limit | CPU throttle P75 | Cold starts |
|---|---:|---:|---:|---:|---:|---:|---:|
| [Storefront](storefront-functions.png) | 1.7K | <0.1% | 0% | 74 ms | 219 MB / 2.05 GB | 12.8% | 7.9% |
| [Staff](staff-functions.png) | 5.2K | <0.1% | 0% | 37 ms | 223 MB / 2.05 GB | 14.2% | 2.6% |

The 12-hour charts show earlier error spikes and can span releases. The zero 5xx finding applies only to the request exports. Response times above come from the CSVs because the dashboard's per-route P75 was locked. No CPU or latency threshold was approved.

## Limits and cleanup

- Before the test the owner reported 13 trial days left, 142 of 1,000 executions used and USD 0.72 in Gateway credits. The shared endpoint reservation count increased from 13 to 14. The browser sent one segmentation request. No matching execution record was available, so exact provider spend and billed executions remain unconfirmed.
- This test covered the preview only. It did not apply the result, save a design or force a failure to exercise the fallback.
- This is a bounded retest. Continuous monitoring, longer retention and a service-level objective remain separate follow-ups.
