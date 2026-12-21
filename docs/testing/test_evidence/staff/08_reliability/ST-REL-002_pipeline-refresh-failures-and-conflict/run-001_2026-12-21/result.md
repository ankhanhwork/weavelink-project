# ST-REL-002 · run-001 · Pipeline refresh failures and an edit conflict

- Cycle / application / test type / method: Cycle 4 / Staff / Initial / 08_reliability
- Requirement and case revision: [S27](../../../../../../spec/screens/S27-admin-sales-pipeline.md) TR-09 and §8 ("Preserve user-entered data after recoverable failures"); build log 2026-12-18 23:32 (PR 133: refresh every 15 s, a server failure keeps the case and unsaved input, a colleague's change gives a conflict). Case revision 2026-12-21
- Started / finished / time zone / tester: 2026-12-21 06:30 to 06:45 (+07:00). Tester QA (Quốc Anh), executed by an AI agent
- Branch / app SHA / test script SHA / working tree: branch `dev-qa-ui-reliability-ai`, app code `8e1c2d7` (later commits add tests and documents only), no local application changes. Script [tests/reliability/pipeline-refresh.mjs](../../../../../../../tests/reliability/pipeline-refresh.mjs), uncommitted when run
- Environment: local `next dev` Staff http://localhost:3001 on the shared class Supabase through `.env` (values not printed); Playwright 1.65.2, Chromium 159.0.8154.6, 1440 × 900; macOS. Refresh failures made in the browser with Playwright routing of `GET /api/sales/pipeline…`
- Dataset / role: demo Sales Admin in the browser, and a second demo Sales Admin session through the API as the "other session"
- Preconditions and fixture aliases: the demo lead (consultation `95467521-…`, Assigned, version 37, its four editable fields empty), opened through case `05326d39-…`; Edit lead open with the unsaved summary "ST-REL-002 unsaved edit, synthetic test text". The mouse moves every 5 s so the 5-minute idle pause never applies
- Command or manual procedure: `node tests/reliability/pipeline-refresh.mjs <consultation> <case> <shot folder>` (one earlier start stopped on a script error before opening the form; the lead was not changed)
- Previous run / bug / fix reference: none
- Outcome and reason: **PASS**. Unsaved input survives 35 s of 500 answers and 35 s of a cut connection, refreshing resumes when the server is back, and saving after another session's change is refused with a version conflict and a clear message, without overwriting

| Step | Expected | Observed | Evidence link |
|---|---|---|---|
| 1 | Refresh answers 500 for 35 s: case and unsaved input stay | 4 refresh attempts, all 500; the message "Simulated server error" shows; the form stays open with the unsaved text | Screenshot outside Git |
| 2 | Refresh connection cut for 35 s: the same | 4 attempts, all cut; the form and text stay. The earlier message stays on screen; nothing new tells the user that the connection is down (observation) | Outside Git |
| 3 | Server back: refreshing resumes | 4 successful refreshes in 20 s; the error message clears; the text stays | This file |
| 4 | Another session changes the same lead | The other session saves product interest → 200, lead version 38 | This file |
| 5 | Saving the open form after that change: conflict, not overwrite | `POST /api/sales/pipeline` 409 `VERSION_CONFLICT`; message "This lead changed since you opened it. The board has been reloaded."; the form keeps the unsaved text; the lead keeps the other session's value and not the unsaved summary | Outside Git |

## Cleanup and final data checks

The script restored the lead's four editable fields to their values from before the run (all empty): restore 200, values equal, stage Assigned. The lead's version moved from 37 to 39 (the other session's edit and the restore).

## Limits, service usage and follow-up

- Screenshots show customer data and are kept outside Git under `.local/ui-raw/`.
- The Sales view uses the same component and was not run separately. No n8n, Vercel, email or paid calls.
