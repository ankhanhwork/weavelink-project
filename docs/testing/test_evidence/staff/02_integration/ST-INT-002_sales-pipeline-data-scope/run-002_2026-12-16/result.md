# ST-INT-002 · run-002 · Sales pipeline data scope

- Cycle / application / test type / method: Cycle 1 / Staff / Retest / 02_integration
- Requirement and case revision: [MFG-08](../../../../../../../docs/spec/specs/spec-MFG-08.md) visibility; [S27](../../../../../../../docs/spec/screens/S27-admin-sales-pipeline.md) Sales Admin sees every lead; [S28](../../../../../../../docs/spec/screens/S28-sales-pipeline.md) a Sales sees only leads they own, from Assigned. Case revision 2026-12-15
- Started / finished / time zone / tester: 2026-12-16 21:44:25 (+07:00) to 2026-12-16 21:44:32 (+07:00). Tester QA (Quốc Anh), executed by an AI agent
- Branch / app SHA / test script SHA / working tree: app `fd0423b`, no local application changes. Script [tests/integration/ST-INT-002.mjs](../../../../../../../tests/integration/ST-INT-002.mjs) at `fd0423b` plus uncommitted changes when first run
- Environment: local `next dev` Storefront http://localhost:3000 and Staff http://localhost:3001, backed by the shared class Supabase through `.env` (values not printed)
- Dataset / role: Demo Sales Admin (`DEMO_STAFF_EMAIL`) and UAT Sales (`SUPABASE_UAT_SALES_EMAIL`), synthetic leads already in the class database
- Preconditions and fixture aliases: Both local apps running. At least one open lead owned by someone other than the UAT Sales
- Command or manual procedure: `node tests/integration/ST-INT-002.mjs <this run folder>` from the repository root
- Previous run / bug / fix reference: Retest of [run-001](../run-001_2026-12-15/result.md), which was BLOCKED because the UAT Sales password in `.env` was out of date; `.env` updated from the team guideline on 2026-12-16 (no code change)
- Outcome and reason: **PASS**. Every step met its expectation

| Step | Expected | Observed | Evidence link |
|---|---|---|---|
| 1 | Sales Admin board → 200, can assign, sees leads of several owners | 200, can_assign true, 1 B2B leads, owners: 1 | This file |
| 2 | Sales board → 200, cannot assign, every lead is owned by this Sales and none is Lead In | 200, can_assign false, 0 leads, foreign or Lead In: 0 | This file |
| 3 | Sales asks for the Admin-only Unclassified tab or the Lead In stage → 403 each | Unclassified 403 FORBIDDEN; Lead In 403 FORBIDDEN | This file |
| 4 | Sales opens another owner's lead detail → 404 (existence not disclosed) | 404 NOT_FOUND | This file |
| 5 | Sales Admin opens the same lead → 200 with its owner | 200, owner Đinh An Khánh | This file |
| 6 | Sales tries to move that lead → refused (404) and the lead's stage and version are unchanged | 404 NOT_FOUND; stage ASSIGNED → ASSIGNED, version 12 → 12 | This file |
| 7 | No session → 401 | 401 AUTHENTICATION_REQUIRED | This file |
| 8 | Unsupported filter value → 422 before any data is returned | 422 INVALID_FILTER | This file |

## Cleanup and final data checks

No writes succeed: the one write attempt (step 6) must be refused. Both sessions are signed out at the end.

## Limits, service usage and follow-up

- Request shapes and responses are summarized; cookies, passwords and tokens are never recorded.
- Supabase: reached only through the local apps' own APIs (no direct SQL, no MCP). No n8n, Vercel, email or paid calls.

- Coverage limit of this run (data, not application): the UAT Sales owned no open lead, so step 2 proves only that no foreign or Lead In lead is shown. That a Sales sees its own leads is not exercised. The B2B board had a single lead with one owner, so step 1's "several owners" was not observable. A run with a lead assigned to the UAT Sales would close both gaps; assigning one changes shared data and needs the owner's agreement.
