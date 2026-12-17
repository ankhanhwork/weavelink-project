# ST-INT-002 · run-003 · Sales pipeline data scope

- Cycle / application / test type / method: Cycle 1 / Staff / Regression / 02_integration
- Requirement and case revision: [MFG-08](../../../../../../../docs/spec/specs/spec-MFG-08.md) visibility; [S27](../../../../../../../docs/spec/screens/S27-admin-sales-pipeline.md) Sales Admin sees every lead; [S28](../../../../../../../docs/spec/screens/S28-sales-pipeline.md) a Sales sees only leads they own, from Assigned. Case revision 2026-12-15
- Started / finished / time zone / tester: 2026-12-16 22:13:27 (+07:00) to 2026-12-16 22:13:38 (+07:00). Tester QA (Quốc Anh), executed by an AI agent
- Branch / app SHA / test script SHA / working tree: app `5f066ce`, no local application changes. Script [tests/integration/ST-INT-002.mjs](../../../../../../../tests/integration/ST-INT-002.mjs) at `5f066ce` plus uncommitted changes when first run
- Environment: local `next dev` Storefront http://localhost:3000 and Staff http://localhost:3001, backed by the shared class Supabase through `.env` (values not printed)
- Dataset / role: Demo Sales Admin (`DEMO_STAFF_EMAIL`) and UAT Sales (`SUPABASE_UAT_SALES_EMAIL`), synthetic leads already in the class database
- Preconditions and fixture aliases: Both local apps running. At least one open lead owned by someone other than the UAT Sales
- Command or manual procedure: `node tests/integration/ST-INT-002.mjs <this run folder>` from the repository root
- Previous run / bug / fix reference: Regression of [run-002](../run-002_2026-12-16/result.md) with `--own-lead` to cover a Sales seeing its own lead (owner approval 2026-12-16)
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
| 9 | Fixture: Sales Admin reassigns that lead to the UAT Sales → 200, stage unchanged | 200, stage ASSIGNED → ASSIGNED | This file |
| 10 | Sales now sees exactly its own lead on the board and can open its detail | board 1 lead(s), includes it true; detail 200 | This file |
| 11 | Even on its own lead, a Sales cannot use the Admin-only reassign → 403 | 403 FORBIDDEN | This file |
| 12 | Cleanup: the lead goes back to its original owner and the Sales loses access at once (404) | restore 200, owner Đinh An Khánh, stage ASSIGNED; Sales detail 404 NOT_FOUND | This file |

## Cleanup and final data checks

With `--own-lead`: the lead is reassigned to the UAT Sales and then back to its original owner (two assignment records, Sales assignment notifications to both Sales and the Customer; stage unchanged; lead version +2). All other write attempts must be refused. Both sessions are signed out at the end.

## Limits, service usage and follow-up

- Request shapes and responses are summarized; cookies, passwords and tokens are never recorded.
- Supabase: reached only through the local apps' own APIs (no direct SQL, no MCP). No n8n, Vercel, email or paid calls.

