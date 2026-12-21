# SF-PERF-004 · run-001 · Storefront speed for one visitor

- Cycle / application / test type / method: outside a QA cycle / Storefront / Initial / 07_performance
- Requirement and case revision: [test plan](../../../../../../../../docs/testing/test_plan.md) §7, latency profile with one user. No approved target, so times are reported and not judged, revision 1
- Started / finished: 2026-12-21 11:14:44 to 2026-12-21 11:15:07 (+07:00). Tester: Thanh, executed by an AI agent
- Target / app SHA: hosted Production https://weavelink-storefront.vercel.app, `main` `67656555` (the latest deployment of `main` that Vercel reported as completed)
- Environment: Google Chrome 159.0.8154.108 on Windows 11, English interface, shared class database behind the site
- Dataset / role: Guest, no account
- Preconditions: Signed out, a new browser session for each screen. The owner asked for a run on the hosted site
- Command: `node tests/e2e/hosted-readonly.mjs run-001_2026-12-21 SF-PERF-004` ([script](../../../../../../../../tests/e2e/hosted-readonly.mjs))
- Previous run / bug / fix reference: None
- Outcome and reason: **PASS**. Every step met its expectation

| Step | Expected | Observed | Evidence |
|---|---|---|---|
| 1 | `/`: 10 requests, one after another, all answered 200 | 10 of 10 answered 200. First 395 ms, median 255 ms, slowest 1149 ms | This file |
| 2 | `/catalog`: 10 requests, one after another, all answered 200 | 10 of 10 answered 200. First 151 ms, median 123 ms, slowest 151 ms | This file |
| 3 | `/api/catalog`: 10 requests, one after another, all answered 200 | 10 of 10 answered 200. First 290 ms, median 172 ms, slowest 290 ms | This file |
| 4 | `/login`: 10 requests, one after another, all answered 200 | 10 of 10 answered 200. First 131 ms, median 118 ms, slowest 131 ms | This file |
| 5 | Browser, three visits of `/catalog` with an empty cache: the largest element is painted and layout shift is measured | Largest paint 1.3 s, 0.6 s, 0.5 s; layout shift 0.003, 0.002, 0.002 | This file |

## Cleanup and final data checks

Read-only. The browser stopped every request other than GET and HEAD, so no record, design, order or visit was written.

## Limits, service usage and follow-up

- One visitor and no load, as test plan §7 requires for hosted sites. Times come from one connection in Viet Nam and include the network. They cannot be compared with the local runs and do not close SC-006.
- Service usage: a small number of page views on Vercel and reads of the shared Supabase through the site. No n8n, email, payment or AI call.
