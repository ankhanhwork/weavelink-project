# SF-INT-001 · run-002 · Customer session lifecycle

- Cycle / application / test type / method: Cycle 3 / Storefront / Regression / 02_integration
- Requirement and case revision: [MFG-01](../../../../../../../docs/spec/specs/spec-MFG-01.md) sign-in, session and sign-out; [S05](../../../../../../../docs/spec/screens/S05-customer-login.md). Case revision 2026-12-15
- Started / finished / time zone / tester: 2026-12-17 15:19:07 (+07:00) to 2026-12-17 15:19:10 (+07:00). Tester QA (Quốc Anh), executed by an AI agent
- Branch / app SHA / test script SHA / working tree: app `1e977f7`, no local application changes. Script [tests/integration/SF-INT-001.mjs](../../../../../../../tests/integration/SF-INT-001.mjs) at `1e977f7` plus uncommitted changes when first run
- Environment: local `next dev` Storefront http://localhost:3000 and Staff http://localhost:3001, backed by the shared class Supabase through `.env` (values not printed)
- Dataset / role: Synthetic demo Customer from `.env` (`DEMO_CUSTOMER_EMAIL`), plus one unregistered `example.invalid` address
- Preconditions and fixture aliases: Both local apps running. The demo Customer is verified and active
- Command or manual procedure: `node tests/integration/SF-INT-001.mjs <this run folder>` from the repository root
- Previous run / bug / fix reference: [run-001](../run-001_2026-12-15/result.md) PASS 8/8 at `fd0423b`
- Outcome and reason: **PASS**. Every step met its expectation

| Step | Expected | Observed | Evidence link |
|---|---|---|---|
| 1 | Unregistered address → 401 with a generic message and no cookie | 401 AUTHENTICATION_FAILED, message "Sign-in failed. Check your details and try again.", cookie not set | This file |
| 2 | Valid credentials from a foreign Origin → refused (403) and no cookie | 403 ORIGIN_DENIED, cookie not set | This file |
| 3 | Valid credentials → 200, a session cookie that is HttpOnly with SameSite, and a safe return path | 200, cookie flags HttpOnly, SameSite, Path=/, return_to `/catalog` | This file |
| 4 | GET /api/auth/session with the cookie → 200 and capability Customer | 200, capability Customer | This file |
| 5 | The Customer cookie on the Staff portal → 401 (portals are isolated) | 401 AUTHENTICATION_REQUIRED | This file |
| 6 | No cookie → 401 AUTHENTICATION_REQUIRED | 401 AUTHENTICATION_REQUIRED | This file |
| 7 | Sign out → 200 and the cookie is cleared | 200, Set-Cookie clears the session | This file |
| 8 | The old cookie after sign-out → 401 (revoked on the server, not only in the browser) | 401 AUTHENTICATION_REQUIRED | This file |

## Cleanup and final data checks

The session created in step 3 is signed out in step 7 and confirmed unusable in step 8. One failed sign-in attempt for an unregistered address is counted by the login limiter; no account data changes.

## Limits, service usage and follow-up

- Request shapes and responses are summarized; cookies, passwords and tokens are never recorded.
- Supabase: reached only through the local apps' own APIs (no direct SQL, no MCP). No n8n, Vercel, email or paid calls.

