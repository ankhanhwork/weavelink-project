# SYS-MON-004 · run-002 · Logs inside Vercel after the release

- Cycle / application / test type / method: outside a QA cycle / Storefront and Staff / Retest / monitoring
- Requirement and case revision: [test plan](../../../../../../../docs/testing/test_plan.md) §3 (10_monitoring) and §8, revision 1
- Observed window (+07:00): Vercel Request Logs 2026-12-21 14:01 to 14:02 (Storefront) and 14:08 (Staff); database log 13:52 to 14:55
- Tester: Thanh, who used the sites by hand and took the screenshots. An AI agent analysed them and read the database log
- Target / app SHA: hosted Production, `main` `5b1b6053` (pull request 160, merged 13:52). Both sites answer the health routes that only the new version has
- Dataset and role: the shared class database; signed in on both sites
- Previous run / bug / fix reference: [run-001](../run-001_2026-12-21/result.md); fixes in pull requests 158 and 159
- Outcome and reason: **BLOCKED**. The database warning is gone, but the request logs were not exported and the Sales view of contracts was not opened, so steps 3 to 6 are not complete

| Step | Check | Expected | Observed | Evidence |
|---|---|---|---|---|
| 1 | Storefront `POST /api/orders/quote` | No log line at error level | As expected: 201 at 14:01:43 in 173 ms, no message | [Storefront log](storefront-log.jpg) |
| 2 | Staff `GET /api/admin/batches` | No log line at error level | As expected: 200 at 14:08:37 in 548 ms, no message | [Staff log](staff-log.jpg) |
| 3 | No 5xx in the whole window | None | Not complete. None in the rows shown; ten Staff rows had no status yet | Both logs |
| 4 | Memory | Well below the 2 GB limit | 240 MB for each of the two requests above. No wider sample | Both logs |
| 5 | Staff contracts in the Sales view, as a Sales Admin without the Sales role | 403 "This view needs the Sales role." | Not run signed in. Signed out it answers 401 | — |
| 6 | AI chat | No 5xx | Not observed | — |

Both requests entered through Hong Kong (`hkg1`) and ran in Singapore (`sin1`), as noted after run-001.

## Finding from the database log

- Between 13:57 and 14:36 the database refused the Sales view 12 times (`28000`). Ten of them came from the session check of the order screens, in pairs.
- One cause is confirmed in the code: `GET /api/admin/cancellations` always asked for the Sales view. A Sales Admin without the Sales role who opened a cancelled design request was refused, and the line "Cancelled by the customer" was missing without any message. The log does not name the screen or the site, and local copies of the app use the same database, so not every refusal can be traced to it.
- Fixed on branch `dev-thanh-release-retest`: the request now uses the role of the session. The database already limits Sales to their own requests and lets a Sales Admin see all. Automated test added. Not yet on the hosted sites. Proposed defect, Low, for QA to number.

## Limits, service usage and follow-up

- `pg` writes the warning once per running instance, so two clean requests alone are weak evidence. The code no longer contains the pattern, and a test guards it.
- Follow-up: export the request logs of both sites, open `/consultant/contracts` as a Sales Admin, and repeat the case after the next release.
- Service usage: page views by the tester, four health checks and one signed-out read, and reads of the Supabase log.
