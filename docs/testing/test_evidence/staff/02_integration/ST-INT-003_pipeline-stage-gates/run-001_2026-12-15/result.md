# ST-INT-003 · run-001 · Pipeline stage gates refuse invalid moves

- Cycle / application / test type / method: Cycle 1 / Staff / Initial / 02_integration
- Requirement and case revision: [S27](../../../../../../../docs/spec/screens/S27-admin-sales-pipeline.md) TR-03 forward only, TR-04 no backward moves, TR-05 Closed Won system-only, TR-06 Lost needs a reason, TR-09 stale version 409; §3.11 Mark ready gate. Case revision 2026-12-15
- Started / finished / time zone / tester: 2026-12-15 23:07:18 (+07:00) to 2026-12-15 23:07:22 (+07:00). Tester QA (Quốc Anh), executed by an AI agent
- Branch / app SHA / test script SHA / working tree: app `fd0423b`, no local application changes. Script [tests/integration/ST-INT-003.mjs](../../../../../../../tests/integration/ST-INT-003.mjs) at `fd0423b` plus uncommitted changes when first run
- Environment: local `next dev` Storefront http://localhost:3000 and Staff http://localhost:3001, backed by the shared class Supabase through `.env` (values not printed)
- Dataset / role: Demo Sales Admin (`DEMO_STAFF_EMAIL`); the first open, owned B2B lead on the board (fixture alias LEAD-A)
- Preconditions and fixture aliases: Both local apps running. LEAD-A is open and past Lead In
- Command or manual procedure: `node tests/integration/ST-INT-003.mjs <this run folder>` from the repository root
- Previous run / bug / fix reference: none
- Outcome and reason: **PASS**. Every step met its expectation

| Step | Expected | Observed | Evidence link |
|---|---|---|---|
| 1 | Fixture LEAD-A selected | Stage ASSIGNED, version 12 | This file |
| 2 | Manual move to Closed Won → 422 CLOSED_WON_AUTOMATIC | 422 CLOSED_WON_AUTOMATIC | This file |
| 3 | Backward move to Lead In → 422 INVALID_STAGE_MOVE | 422 INVALID_STAGE_MOVE | This file |
| 4 | Skip two stages ahead to QUALIFIED → 422 INVALID_STAGE_MOVE | 422 INVALID_STAGE_MOVE | This file |
| 5 | Closed Lost without a reason → 422 LOST_REASON_REQUIRED | 422 LOST_REASON_REQUIRED | This file |
| 6 | Closed Lost with reason Other and no note → 422 LOST_REASON_REQUIRED | 422 LOST_REASON_REQUIRED | This file |
| 7 | Any move with a stale expected_version → 409 VERSION_CONFLICT | 409 VERSION_CONFLICT | This file |
| 8 | Mark ready for quotation before Design & Spec Alignment → 422 READY_STAGE | 422 READY_STAGE | This file |
| 9 | Unknown field in the command (forged actor_id) → 422 before any database access | 422 INVALID_INPUT | This file |
| 10 | Final state: LEAD-A stage and version unchanged | Stage ASSIGNED → ASSIGNED, version 12 → 12 | This file |

## Cleanup and final data checks

No write is accepted. Final check (last step): LEAD-A has the same stage and version as before. Session signed out.

## Limits, service usage and follow-up

- Request shapes and responses are summarized; cookies, passwords and tokens are never recorded.
- Supabase: reached only through the local apps' own APIs (no direct SQL, no MCP). No n8n, Vercel, email or paid calls.

