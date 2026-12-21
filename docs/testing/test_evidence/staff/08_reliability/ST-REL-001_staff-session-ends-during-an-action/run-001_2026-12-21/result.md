# ST-REL-001 · run-001 · Staff session ends during an action

- Cycle / application / test type / method: Cycle 4 / Staff / Initial / 08_reliability
- Requirement and case revision: [MFG-01](../../../../../../spec/specs/spec-MFG-01.md) BR-004; §8 of [S27](../../../../../../spec/screens/S27-admin-sales-pipeline.md). Case revision 2026-12-21
- Started / finished / time zone / tester: 2026-12-21 04:25 to 04:45 (+07:00). Tester QA (Quốc Anh), executed by an AI agent
- Branch / app SHA / test script SHA / working tree: branch `dev-qa-ui-reliability-ai`, app code `8e1c2d7` (later commits add tests and documents only), no local application changes. Script [tests/reliability/session-revoked.mjs](../../../../../../../tests/reliability/session-revoked.mjs), uncommitted when run
- Environment: local `next dev` Staff http://localhost:3001 on the shared class Supabase through `.env` (values not printed); Playwright 1.65.2, Chromium 159.0.8154.6, 1440 × 900; macOS
- Dataset / role: demo Sales Admin (`DEMO_STAFF_EMAIL`)
- Preconditions and fixture aliases: the demo lead (consultation `95467521-…`, Assigned, version 37), opened through its design request case `05326d39-…`. "Edit lead" opened in the folded Lead profile card and saved with the values unchanged, so even a wrongly accepted save would change nothing but the version
- Command or manual procedure: `node tests/reliability/session-revoked.mjs staff <consultation> <shot folder> <case>`
- Previous run / bug / fix reference: none (three trial starts before this run did not reach the Edit lead form and pressed nothing)
- Outcome and reason: **FAIL**, on the message only. The save is refused with 401, the lead stays at version 37, and the page goes to Staff sign-in with a return path to the case. But the sign-in page does not say that the session ended or that the change was not saved (BUG-40). The order part of the case was not run: no order is in a state where a test may press an order action

| Step | Expected | Observed | Evidence link |
|---|---|---|---|
| 1 | Open Edit lead, end the session, save → 401, nothing written | `POST /api/sales/pipeline` 401; lead version 37 before and after, stage Assigned | This file |
| 2 | The page says the session ended and offers sign-in | **Mismatch:** the page goes straight to `/staff/login` with no message; the sign-in form looks the same as a normal visit (BUG-40) | [screenshot](01_after-save.jpg) |
| 3 | After sign-in the user returns to the case | The sign-in address carries `return_to=/admin/pipeline/case/<id>`; the 15-second refresh also sends an ended session there | This file |
| 4 | An order action after the session ends | Not run: every order the demo accounts can reach is Cancelled, Completed or belongs to another member's test | — |

## Cleanup and final data checks

Nothing was written. The test sessions were signed out.

## Limits, service usage and follow-up

- Idle expiry was not waited for. The order part needs an order that the tester may act on; it can be added when C4-9 creates one.
- No n8n, Vercel, email or paid calls.
