# ST-INT-002 · run-001 · Sales pipeline data scope

- Cycle / application / test type / method: Cycle 1 / Staff / Initial / 02_integration
- Requirement and case revision: [MFG-08](../../../../../../../docs/spec/specs/spec-MFG-08.md) visibility; [S27](../../../../../../../docs/spec/screens/S27-admin-sales-pipeline.md) Sales Admin sees every lead; [S28](../../../../../../../docs/spec/screens/S28-sales-pipeline.md) a Sales sees only leads they own, from Assigned. Case revision 2026-12-15
- Started / finished / time zone / tester: 2026-12-15 23:07:55 (+07:00) to 2026-12-15 23:07:58 (+07:00). Tester QA (Quốc Anh), executed by an AI agent
- Branch / app SHA / test script SHA / working tree: app `fd0423b`, no local application changes. Script [tests/integration/ST-INT-002.mjs](../../../../../../../tests/integration/ST-INT-002.mjs) at `fd0423b` plus uncommitted changes when first run
- Environment: local `next dev` Storefront http://localhost:3000 and Staff http://localhost:3001, backed by the shared class Supabase through `.env` (values not printed)
- Dataset / role: Demo Sales Admin (`DEMO_STAFF_EMAIL`) and UAT Sales (`SUPABASE_UAT_SALES_EMAIL`), synthetic leads already in the class database
- Preconditions and fixture aliases: Both local apps running. At least one open lead owned by someone other than the UAT Sales
- Command or manual procedure: `node tests/integration/ST-INT-002.mjs <this run folder>` from the repository root
- Previous run / bug / fix reference: none
- Outcome and reason: **BLOCKED**. A fixture account could not sign in, so no scope check ran: Sign-in failed with 401 (AUTHENTICATION_FAILED). Check the UAT Sales password in `.env`.

| Step | Expected | Observed | Evidence link |
|---|---|---|---|


## Cleanup and final data checks

No writes succeed: the one write attempt (step 6) must be refused. Both sessions are signed out at the end.

## Limits, service usage and follow-up

- Request shapes and responses are summarized; cookies, passwords and tokens are never recorded.
- Supabase: reached only through the local apps' own APIs (no direct SQL, no MCP). No n8n, Vercel, email or paid calls.

