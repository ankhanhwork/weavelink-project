# Build Log

Course: DBIZ3 AI-native Product Development, Sessions 8 to 11
Team: `Group B`    Product: `WeaveLink`

Save as `docs/build/build-log.md`. Add one entry for every agent run that created or changed a
file in the development plan, `apps/`, shared code or `tests/`. Write it right after the run, not at
the end of the day. The build log is how the instructors, and your teammates, see what the agent
did and what the humans decided.

## 1. Features in progress

| Plan/task reference | Module | User stories in this slice | Owner | Branch | Status |
|---|---|---|---|---|---|
| `docs/development-plan.md`, F01–F04 | Infrastructure | Two-app scaffold | Project owner | `codex/full-system-roadmap` | Local checks passed; awaiting review |

## 2. Run entries

Copy this block for each run. Keep the newest entry at the bottom.

### Entry `<n>`: `<dd/mm>` `<member>`

| Field | Value |
|---|---|
| Path and agent | A (Claude Code) / B (Antigravity agent, model `<name>`) |
| Command and argument | `/speckit-plan ...` (paste the argument you typed) |
| Feature and tasks | `docs/development-plan.md`, tasks `<IDs>` |
| What the agent produced | files created or changed, one line each |
| Human review | Accepted / Changed / Rejected. What you changed and why |
| Tests | `<passed> passed, <failed> failed` (paste the last line of the test run) |
| Spec issues found | none / open question `<n>` added to `docs/spec/spec-<MODULE>.md` |
| Commit | `<first 7 characters of the hash>` |

### Entry 1: 07/10/2026 Stack approval record

| Field | Value |
|---|---|
| Path and agent | Codex side conversation |
| Command and argument | User approved the proposed stack and requested that it be recorded in plan.md following Session 8. |
| Feature and tasks | `specs/001-mfg-04-core/plan.md`; no implementation tasks executed. |
| What the agent produced | Created a planning draft recording Python 3.12.x, Django 5.2 LTS, PostgreSQL 17, pytest/pytest-django, templates/JavaScript, and intended Render hosting. Added this log entry. |
| Human review | Technology selection approved by the user; complete implementation plan remains pending. |
| Tests | Not run; documentation-only change. |
| Spec issues found | No baseline edits. Existing active-feature setting points to an absent directory; branch and active-feature state were preserved to avoid disrupting the main conversation. |
| Commit | Not committed. |

### Entry 2: 27/10/2026 Full-system development roadmap

| Field | Value |
|---|---|
| Path and agent | Codex; Ponytail full and Supabase planning guidance |
| Command and argument | User requested a repository review, proposed structure, and workflow to build all defined features across two interfaces with Supabase, n8n and Vercel before team handoff. |
| Feature and tasks | `specs/002-full-system/roadmap.md`; roadmap only, no implementation tasks executed. |
| What the agent produced | Added the proposed architecture, repository cleanup plan, release milestones, integration gates, and six-member QA workflow. Added this required log entry. |
| Human review | Pending. Next.js/Vercel is a proposal that would supersede the recorded Django/Render decision; no stack or baseline changed. |
| Tests | Documentation review and diff/whitespace checks only; no application exists to test. |
| Spec issues found | AGENTS stack status differs from the prior approved plan. MVP-only overrides need explicit release applicability. Auth session compatibility and full MFG-12 recovery need early feasibility checks. No baseline edits. |
| Commit | Not committed. Branch: `codex/full-system-roadmap`. |

### Entry 3: 27/10/2026 Separate Storefront and Staff deployments

| Field | Value |
|---|---|
| Path and agent | Codex; Ponytail full |
| Command and argument | User requested separate domains and Vercel application roots for Storefront and Staff CRM. |
| Feature and tasks | `specs/002-full-system/roadmap.md`; continued roadmap planning on the existing branch. |
| What the agent produced | Revised architecture to two apps and Vercel projects in one workspace, with shared server-only packages; updated domain/session, webhook ownership, CI, migration and release planning. Added this log entry. |
| Human review | Separate domains and deployment roots requested by the user. Framework/auth choices and actual domain names remain planning inputs. |
| Tests | Documentation consistency, code-fence and whitespace checks; no runtime changes. |
| Spec issues found | Preserved screen pathnames and baseline documents. Any staff route simplification must update the relevant specification explicitly. |
| Commit | Not committed. Branch: `codex/full-system-roadmap`. |

### Entry 4: 27/10/2026 Consolidated plan and two-app scaffold

| Field | Value |
|---|---|
| Path and agent | Codex; Ponytail full; planning steps adapted to the user-approved consolidated document. |
| Command and argument | User approved document normalization and scaffold after selecting Next.js/TypeScript, Supabase, n8n, Vercel and separate website roots/domains. |
| Feature and tasks | `docs/development-plan.md`, F01–F04. |
| What the agent produced | Consolidated the roadmap under docs; moved the old stack decision to superseded course evidence; updated current workflow references; added two independent npm/Next.js apps, CI, production smoke tests and README. |
| Human review | Stack, roadmap, two roots and consolidated docs approved; implementation diff awaits review. |
| Tests | Both app typechecks and production builds passed. Production HTTP smoke tests: 2 passed, 0 failed (localhost access required running outside the agent sandbox). Documentation links, lockfile/workspace consistency, retired helper, unchanged baseline and git diff whitespace checks passed. npm install reported 0 vulnerabilities. GitHub CI and macOS/Linux execution not yet verified. |
| Spec issues found | No baseline edits or business rule implementation. Supabase tools unavailable; auth, provider setup and full backup feasibility remain separate pending tasks. |
| Historical paths | Entries 1–3 preserve paths used at the time. `specs/001-mfg-04-core/plan.md` is now `docs/build/stack-decision-2026-10-07.md`; the former roadmap is now `docs/development-plan.md`. |
| Commit | Not committed; continued on `codex/full-system-roadmap` to preserve the active uncommitted planning work. |

Changed files and reasons for this entry:

| File | Reason |
|---|---|
| `AGENTS.md` | Record approved stack, first-read rule, consolidated planning and scaffold commands. |
| `README.md` | Provide the local quickstart, verification commands and two Vercel project settings. |
| `docs/development-plan.md` | Move and update the roadmap, technical plan, scaffold tasks and evidence. |
| `docs/build/stack-decision-2026-10-07.md` | Preserve the old Django/Render decision, explicitly superseded. |
| `specs/001-mfg-04-core/plan.md` | Relocated to the historical decision file above; content retained. |
| `specs/002-full-system/roadmap.md` | Relocated to the consolidated development plan; removed empty source folders. |
| `docs/build/build-log.md` | Record the task, results, historical path mapping and this file inventory. |
| `docs/build/mvp-alpha-checklist.md` | Replace retired snapshot checks with current source/plan consistency review. |
| `.github/pull_request_template.md` | Point reviews to the consolidated plan, direct sources and README commands. |
| `tools/start_feature.py` | Fail safely with a retirement message instead of recreating obsolete snapshots. |
| `.gitignore` | Exclude Next.js/Vercel outputs and generated type files. |
| `package.json` | Define the npm workspace, exact shared tool versions and root commands. |
| `package-lock.json` | Lock the complete dependency graph for reproducible installation. |
| `apps/storefront/package.json` | Define Storefront dependencies and independent app scripts. |
| `apps/storefront/tsconfig.json` | Enable strict TypeScript for Storefront. |
| `apps/storefront/src/app/layout.tsx` | Define Storefront document metadata and stylesheet. |
| `apps/storefront/src/app/page.tsx` | Render an honest public scaffold placeholder without fake features. |
| `apps/storefront/src/app/globals.css` | Give the Storefront placeholder responsive styling. |
| `apps/staff/package.json` | Define Staff CRM dependencies and independent app scripts. |
| `apps/staff/tsconfig.json` | Enable strict TypeScript for Staff CRM. |
| `apps/staff/src/app/layout.tsx` | Define Staff CRM document metadata and stylesheet. |
| `apps/staff/src/app/page.tsx` | Render a separate staff placeholder without exposing staff data or fake login. |
| `apps/staff/src/app/globals.css` | Give the staff placeholder its own responsive visual shell. |
| `tests/scaffold.test.mjs` | Check production HTML, portal separation and unreleased-route 404 behavior. |
| `.github/workflows/ci.yml` | Configure locked installation, typecheck, build and smoke tests in CI. |

### Entry 5: 28/10/2026 Supabase connectivity and auth feasibility

| Field | Value |
|---|---|
| Path and agent | Codex; Ponytail full; Supabase and Postgres guidance; official OpenAI MCP/OAuth documentation. |
| Command and argument | User authorized the proposed sequence: verify Supabase, establish data/auth foundation, build the catalog slice, then deploy staging; request user help when needed. |
| Feature and tasks | `docs/development-plan.md`, F05–F09. |
| What the agent produced | Recorded actual MCP preflight results and the auth model/session/atomicity compatibility checks. Requested MCP reconnect and development-project confirmation. |
| Tests | Read-only configuration/CLI inspection; unauthenticated Supabase MCP endpoint returned HTTP 401. No Supabase tools available in this chat, so no DB query or runtime auth test ran. Docker engine unavailable. Existing app checks were not repeated for this documentation-only change. |
| Human action | Reconnect/authenticate Supabase MCP and identify the intended development project; no credentials requested in chat. |
| Limits | OAuth configuration/CLI status is not end-to-end proof. No remote schema, auth account, workflow or deployment was changed. |
| Commit | Not committed; retained current branch and scaffold work. |

| Changed file | Reason |
|---|---|
| `docs/development-plan.md` | Add the verified connectivity results, source-backed auth comparison and ordered next tasks. |
| `docs/build/build-log.md` | Record the checks, missing runtime evidence and required user action. |

### Entry 6: 28/10/2026 Confirmed Supabase project and OAuth reconnect

| Field | Value |
|---|---|
| Path and agent | Codex; Supabase MCP troubleshooting. |
| Command and argument | User identified `weavelink-database`, project reference `teuzimpjbapkmovepmlc`. |
| Feature and tasks | `docs/development-plan.md`, F05. |
| Checks | Configured MCP project_ref matches the user-confirmed development project. Supabase tools are still absent from the active chat. |
| Reconnect attempts | Default OAuth failed at token exchange with missing access_token. The second attempt using CLI-supported DCR registration succeeded: Successfully logged in to MCP server supabase. Tools remain unavailable in the running chat; a client/connection reload is needed before DB verification. |
| Limits | No database tables, migrations, advisor results or permissions have been inspected. No schema, user data or app code changed in this step. OAuth URLs and secrets are not stored in the repository. |
| Commit | Not committed; preserved existing work. |

| Changed file | Reason |
|---|---|
| `docs/development-plan.md` | Record the confirmed project and actual MCP/OAuth status. |
| `docs/build/build-log.md` | Record project verification and reconnect attempts without credentials. |

### Entry 7: 28/10/2026 Supabase MCP read checks passed

| Field | Value |
|---|---|
| Path and agent | Codex; Supabase read-only verification. |
| Command and argument | User requested continuing the Supabase check after client reload. |
| Feature and tasks | `docs/development-plan.md`, F05. |
| Checks | get_project_url matched teuzimpjbapkmovepmlc; list_tables public returned empty; list_migrations returned empty; Security Advisor returned no findings. SQL confirmed PostgreSQL 17.11 and postgres role; user-table metadata exists only in platform-managed auth/realtime/storage/vault schemas. CREATE database/public privileges reported true, transaction_read_only off. |
| Tests | All requested MCP reads succeeded. No user records fetched, DDL, DML, migration or application test executed. Documentation whitespace check passed. |
| Limits | Reported CREATE privileges are not a successful write test. An empty Security Advisor result does not validate future application RLS/auth. Runtime app credentials and identity mapping remain pending. |
| Commit | Not committed; retained existing branch and uncommitted scaffold work. |

| Changed file | Reason |
|---|---|
| `docs/development-plan.md` | Replace the connection blocker with verified database metadata and next foundation tasks. |
| `docs/build/build-log.md` | Record actual MCP results and the limits of the read-only verification. |
| `README.md` | Correct the stale Supabase MCP connection status in current limitations. |

### Entry 8: 28/10/2026 Identity/session database foundation

| Field | Value |
|---|---|
| Path and agent | Codex; Ponytail full, Supabase and Postgres guidance. |
| Command and argument | User requested the next step after successful Supabase verification: auth/session design, test-first database foundation and migrations. |
| Feature and tasks | `docs/development-plan.md`, F06/F07 database subset. |
| Decision | Use the existing first-party User/StaffAccount/Session model on Supabase PostgreSQL. No duplicate Supabase Auth identity. Keep sensitive data and functions in a private, backend-only schema. |
| Red evidence | Wrote SQL contract tests first and observed failure: Identity migration is missing (P0004). |
| Implementation | Applied identity_session_foundation and identity_backend_role_access migrations; created three private tables, RLS/least-privilege role, SECURITY INVOKER session functions and revocation triggers. Local filenames match the actual MCP-recorded versions 20261028045834 and 20261028045954. |
| Repairs | Fixed an expiry test fixture that moved created_at without adjusting absolute expiry. Restricted-role test exposed missing postgres membership; added the second migration rather than rewriting applied SQL. |
| Verification | SQL suite passed on PostgreSQL 17.11, including testing as weavelink_auth and denial as anon. All fixture data rolled back: users/staff_accounts/sessions each 0 rows. Security Advisor returned no findings. Both apps passed typecheck and production build; HTTP scaffold tests 2 passed, 0 failed. npm install reported 0 vulnerabilities. |
| Scope/limits | No runtime app connection, password verification, HTTP cookies/CSRF/login, token reset, staff-management UI, seed importer or catalog yet. No multi-connection concurrency test. No baseline docs/spec or data edits. |
| Human review | Pending review of the code/schema diff. No commit/push/merge performed; retained existing uncommitted scaffold work on codex/full-system-roadmap. |

| Changed file | Reason |
|---|---|
| `AGENTS.md` | Update current development step and next slice. |
| `.gitignore` | Ignore generated Supabase CLI temporary state. |
| `package.json` | Pin the Supabase CLI dev dependency for migration tooling. |
| `package-lock.json` | Lock the CLI dependency graph. |
| `supabase/migrations/20261028045834_identity_session_foundation.sql` | Create backend-only identity/session schema, constraints, privileges and operations. |
| `supabase/migrations/20261028045954_identity_backend_role_access.sql` | Let the administrator assume/delegate the restricted backend role; keep browser roles excluded. |
| `supabase/tests/identity_session.sql` | Test constraints, issuance, portal binding, expiry, revocation and privileges with rollback-only synthetic fixtures. |
| `docs/development-plan.md` | Record the identity decision, function contract, migration versions, test evidence and pending HTTP/runtime work. |
| `README.md` | Describe current database status and how to repeat SQL tests. |
| `docs/build/build-log.md` | Record red/green evidence, fixes, changed files and limitations. |

### Entry 9: 28/10/2026 Shared login/session/logout HTTP slice

| Field | Value |
|---|---|
| Path and agent | Codex; Ponytail full and Supabase/Postgres guidance. |
| Command and argument | User requested continuing with backend connection and the login/session HTTP slice. |
| Feature and tasks | `docs/development-plan.md`, F06/F07 HTTP and login-limit subset. |
| Implementation | Shared auth workspace with salted scrypt, token hashing, restricted pg transport, exact-Origin CSRF, safe redirects and transactional login/session/logout; both app roots expose fixed-portal handlers and separate sign-in pages/account menus. Applied login_request_limits migration 20261028060522 and created a NOLOGIN runtime principal. |
| Test order | Security/SQL tests were observed red before implementation (missing module/migration). Additional HTTP regression tests were added after endpoint implementation; they are not presented as prior test-first evidence for all HTTP scenarios. |
| Verification | Typecheck for all 3 workspaces passed. Both production builds passed outside Windows sandbox (Turbopack junction creation was denied inside sandbox). npm test: 10 passed, 0 failed. SQL login-limit tests passed on Supabase with rollback; Security Advisor returned no findings. npm install reported 0 vulnerabilities. |
| Runtime limit | DATABASE_URL absent; legacy DB host is not the confirmed project; direct DB DNS lookup returned ENOTFOUND. Asked owner for Session pooler Host/Port/Database only, not password. No real Node pg → Supabase or successful browser sign-in proof yet. |
| Partial screens | Recovery, registration, resend verification and invitation flows are not released; links/controls are not shown. Full S05/S08 acceptance is pending. Business landing routes remain unreleased 404s. |
| Data/secrets | No docs/spec or data changes, no committed credentials or synthetic test accounts. Added only nonsecret local origin settings to the ignored .env, preserving existing values. Runtime principal remains NOLOGIN until credential setup. |
| Commit | Not committed/pushed/merged; retained the current uncommitted scaffold work. |

| Changed file | Reason |
|---|---|
| `AGENTS.md` | Record current implementation status and remaining runtime verification. |
| `package.json` | Register shared workspace and run typecheck/build/tests across the relevant workspaces. |
| `package-lock.json` | Lock the shared package and PostgreSQL driver dependencies. |
| `.env.example` | List runtime connection/origin variables without credentials. |
| `README.md` | Explain sign-in routes, setup, checks and limitations. |
| `docs/development-plan.md` | Record HTTP/security contracts, migration evidence and pending pooler configuration. |
| `docs/build/build-log.md` | Record implementation, tests, test-order limits and changed files. |
| `packages/auth/package.json` | Expose explicit server, security and client entry points with pinned dependencies. |
| `packages/auth/tsconfig.json` | Typecheck the shared auth source. |
| `packages/auth/src/security.ts` | Implement password hashing, opaque tokens, cookies, CSRF and redirect helpers. |
| `packages/auth/src/database.ts` | Provide restricted-role, TLS-verified transactional database access. |
| `packages/auth/src/http.ts` | Implement shared login/session/logout handlers and safe errors. |
| `packages/auth/src/login-form.tsx` | Render an accessible shared credential form without retaining passwords. |
| `packages/auth/src/account-menu.tsx` | Provide server-validated account state and logout controls. |
| `supabase/migrations/20261028060522_login_request_limits.sql` | Add atomic account/IP rate counters and restricted runtime principal. |
| `supabase/tests/login_limits.sql` | Verify limit, reservation release and expiry with rollback-only fixtures. |
| `tests/auth.test.mjs` | Verify password/cookie/CSRF/redirect security helpers. |
| `tests/auth-http.test.mjs` | Verify HTTP success/failure contracts with mocked DB transport. |
| `tests/scaffold.test.mjs` | Extend production-server checks for auth routes and fail-closed behavior. |
| `apps/storefront/package.json` | Use the shared auth workspace. |
| `apps/storefront/tsconfig.json` | Allow typed workspace source imports. |
| `apps/storefront/next.config.mjs` | Load local root environment and transpile the shared auth package. |
| `apps/storefront/src/app/layout.tsx` | Add the correct portal account menu. |
| `apps/storefront/src/app/globals.css` | Style accessible sign-in controls within the portal shell. |
| `apps/storefront/src/app/api/auth/login/route.ts` | Bind the login handler to the fixed storefront portal. |
| `apps/storefront/src/app/api/auth/session/route.ts` | Bind the session handler to the fixed storefront portal. |
| `apps/storefront/src/app/api/auth/logout/route.ts` | Bind the logout handler to the fixed storefront portal. |
| `apps/storefront/src/app/login/page.tsx` | Add the portal-specific sign-in route. |
| `apps/staff/package.json` | Use the shared auth workspace. |
| `apps/staff/tsconfig.json` | Allow typed workspace source imports. |
| `apps/staff/next.config.mjs` | Load local root environment and transpile the shared auth package. |
| `apps/staff/src/app/layout.tsx` | Add the correct portal account menu. |
| `apps/staff/src/app/globals.css` | Style accessible sign-in controls within the portal shell. |
| `apps/staff/src/app/api/auth/login/route.ts` | Bind the login handler to the fixed staff portal. |
| `apps/staff/src/app/api/auth/session/route.ts` | Bind the session handler to the fixed staff portal. |
| `apps/staff/src/app/api/auth/logout/route.ts` | Bind the logout handler to the fixed staff portal. |
| `apps/staff/src/app/staff/login/page.tsx` | Add the portal-specific sign-in route. |
| `apps/staff/src/app/page.tsx` | Update the placeholder copy now that a sign-in route exists. |

### Entry 10: 28/10/2026 Runtime pooler and real two-portal sign-in

- **Scope/source:** MFG-01 US-2/US-5 and existing identity data in data/seed/09_users.csv and 20_staff_accounts.csv; completed the pending runtime feasibility check without editing baseline requirements or seed files.
- **Result:** Confirmed supplied IPv4 Session pooler; activated restricted weavelink_web with a generated local password/SCRAM verifier. Added public CA after the initial strict-TLS failure. Real socket verified TLSv1.3/authorized=true; SQL identity was weavelink_web → weavelink_auth. No application postgres login, password in migration, or disabled certificate checks.
- **Synthetic fixture:** Provisioned exactly two existing seed users and one SalesAdmin record; changed only their placeholder hashes in DB. Demo passwords are only in ignored .env. No full seed import or schema migration.
- **Checks:** CA assertions observed red before fix, then green. Typecheck/build and 10 default tests pass; explicit live HTTP login/session/portal isolation/logout/revoked-token checks pass for Customer and SalesAdmin. Both SQL suites pass with rollback; Security Advisor has no findings; two users, one staff account, zero active sessions after checks. CA signature/fingerprint/validity checked. Browser interactions and staging are pending.
- **Next:** Registration/verification and durable outbox, then recovery/reset, then catalog. F06/F07 remain partial.

| Changed file | Reason |
|---|---|
| .env (ignored) | Store generated restricted runtime URL and two synthetic demo passwords locally. |
| .env.example | Name the optional synthetic demo password variables without values. |
| AGENTS.md | Update current implementation step and next slice. |
| README.md | Explain verified TLS/runtime setup, synthetic accounts and explicit live check. |
| docs/development-plan.md | Record current F06 status, evidence, credential provisioning and remaining work. |
| docs/build/build-log.md | Record this slice and its changed-file list. |
| package.json | Expose the separate test:auth:live command. |
| packages/auth/src/database.ts | Trust the public Supabase CA while retaining strict TLS verification. |
| packages/auth/src/supabase-ca.ts | Bundle the public CA for local and deployment packaging. |
| tests/auth-http.test.mjs | Assert CA presence and certificate verification on the DB transport. |
| tools/check_auth_live.mjs | Repeat real two-portal authentication checks without printing credentials. |

### Entry 11: 28/10/2026 Customer verification and outbox foundation

- **Sources:** MFG-01 US-1/US-2, FR-002/003, BR-001/002/003/005/006; S04/S05; data/04-data-model.md. Owner chose Resend and 3 resend requests per account/IP/hour. Sending domain and credentials remain to be configured.
- **Result:** Added private token/outbox tables, atomic Customer registration, verification/replacement functions and resend counters. Server handlers and PRF-based token reconstruction are implemented, but are not exposed as application routes; no mail worker or UI exists yet. Generated token key is stored only in ignored .env. Existing n8n workflows were not touched.
- **Evidence:** SQL and server tests were red before implementation then green. A further failing null-portal test led to a separate migration. Typecheck/build, 16 npm tests, four rollback-only SQL suites, real restricted DB registration/verification rollback and existing real login checks pass. Security Advisor returned no findings.
- **Remaining:** concurrency, request-level resend idempotency, worker claim/retry/Resend delivery, browser verification, UI/routes and recovery. The slice is not complete and public registration stays unreleased.

| Changed file | Reason |
|---|---|
| .env (ignored) | Store random token derivation key locally. |
| .env.example | Document the token derivation key name without its value. |
| AGENTS.md | Update the current implementation step. |
| README.md | Explain migrations and unreleased verification limitations. |
| docs/development-plan.md | Record decisions, contracts, tests and remaining release work. |
| docs/build/build-log.md | Record evidence and changed-file list. |
| packages/auth/src/http.ts | Reuse existing Origin, body and error helpers for verification handlers. |
| packages/auth/src/verification.ts | Validate registration and derive opaque verification material. |
| packages/auth/src/verification-http.ts | Implement unmounted registration, resend and verification handlers. |
| supabase/migrations/20261028071308_verification_outbox_foundation.sql | Add private one-time-token and outbox storage. |
| supabase/migrations/20261028071514_customer_verification_operations.sql | Add atomic verification operations and account/IP limits. |
| supabase/migrations/20261028074856_verification_portal_constraint.sql | Reject NULL verification portal. |
| supabase/tests/verification_outbox.sql | Verify storage, privilege boundaries and token replacement. |
| supabase/tests/customer_verification.sql | Verify registration, verification, expiry and rate-limit contracts. |
| tests/verification.test.mjs | Test validation and token derivation. |
| tests/registration-http.test.mjs | Test HTTP contracts with mocked database transport. |

### Entry 12: 28/10/2026 Catalog identity foundation

- **Scope:** Owner deferred Resend/email setup and requested progress on other features. Started MFG-04 US-1/FR-001/002 product/version foundation; no baseline files changed.
- **Result:** Private product/version tables and least-privilege catalog read role enforce Published/current-version visibility. No product seed was imported and catalog routes remain unreleased; assets, variants, complete lifecycle constraints and UI are still needed.
- **Verification:** SQL and input validation tests were observed failing before implementation and pass afterward. DB fixtures roll back, Security Advisor has no findings; typecheck, build and all 18 npm tests pass. An initial parallel build/test run caused ECONNRESET because test servers read output being rebuilt; rerun passed after build completed.
- **Next:** Continue catalog supporting entities, safe assets/seed and list/detail; return to email/recovery later.

| Changed file | Reason |
|---|---|
| AGENTS.md | Record owner-directed sequencing and current step. |
| README.md | Update catalog and email release status. |
| docs/development-plan.md | Record catalog contract, evidence and unfinished work. |
| docs/build/build-log.md | Record this slice and its changed-file list. |
| apps/storefront/src/lib/catalog-input.ts | Validate category, sort and pagination at the server boundary. |
| tests/catalog-input.test.mjs | Test valid and rejected catalog inputs. |
| supabase/migrations/20261028075613_catalog_identity_foundation.sql | Add private product/version storage and restricted read policies. |
| supabase/tests/catalog_foundation.sql | Verify constraints and Published/current-version isolation with rollback. |

### Entry 13: 28/10/2026 Catalog options and read contracts

- **Sources:** MFG-04 FR-001/002 and BR-002/003/004/008/009, S14/S15 and catalog seed/data model. Owner chose labelled synthetic illustrations; email remains deferred.
- **Result:** Added private options, sizes, colours, tiers, material, print-area and asset metadata tables with read isolation; implemented internal, currently unmounted list/detail queries using the restricted catalog role. Generated three fictional demo garment images and verified their PNG format, dimensions and size; no upload has been performed. Seed compatibility check emits ROLLBACK SQL and leaves the database unchanged.
- **Evidence:** Schema/query tests observed red first. Typecheck, both builds and 22 npm tests pass; catalog/identity SQL tests pass and security advisor reports no findings. Full synthetic catalog dry-run exposed exactly 3 Published products and related metadata under RLS, then rolled back. Actual empty catalog query succeeds through the restricted runtime connection.
- **Limitations:** Seed images are metadata only, not validated uploaded files; no catalog import, public API/screen, publish enforcement, or working asset delivery yet. See section 18 of the development plan.

| Changed file | Reason |
|---|---|
| AGENTS.md | Update the current catalog step. |
| README.md | Update catalog progress and seed-check instructions. |
| docs/development-plan.md | Record contracts, tests and remaining release work. |
| docs/build/build-log.md | Record slice evidence and changed-file list. |
| packages/auth/package.json | Export the restricted catalog connection for the storefront server. |
| packages/auth/src/database.ts | Reuse verified TLS pool with repeatable-read catalog role. |
| apps/storefront/src/lib/catalog-query.ts | Implement server-only list/detail reads and integer VND validation. |
| tests/catalog-query.test.mjs | Verify role isolation, filters, pagination, detail and monetary values. |
| supabase/migrations/20261028080332_catalog_options.sql | Add private catalog option and asset metadata tables. |
| supabase/tests/catalog_options.sql | Verify option constraints and current Published/safe asset visibility. |
| tools/check_catalog_seed.py | Validate and emit a rollback-only synthetic seed compatibility check. |
| apps/storefront/demo-assets/a5cbec99-25ab-5937-80f0-3046727cd765.png | Synthetic illustration for the demo T-shirt. |
| apps/storefront/demo-assets/e76dfcaf-a753-5422-85e4-b542208bb11f.png | Synthetic illustration for the demo polo. |
| apps/storefront/demo-assets/43f4d619-a3f7-593c-b4a6-44ab4449e96a.png | Synthetic illustration for the demo office shirt. |

### Entry 14: 28/10/2026 Demo catalog and delivery foundation

- **Result:** Imported synthetic catalog into the development database, mounted Published catalog screens/API with validated labelled demo images, and implemented registration/verification routes and a Resend outbox worker with retry. The owner approved 10 registrations per IP per hour.
- **Evidence:** Typecheck, both production builds and 29 npm tests pass; SQL tests for worker and registration limits passed. Local catalog and Resend simulator checks succeeded.
- **Remaining:** n8n scheduling, verified sender domain, real-user email, account recovery, staff catalog management, full system modules, and authenticated remote runtime checks. The owner will deploy from `dev`. See section 19 of the development plan.

| Changed file | Reason |
|---|---|
| `.env.example` | Document environment variable names without credentials. |
| `.github/pull_request_template.md` | Configure project review and verification workflow. |
| `.github/workflows/ci.yml` | Configure project review and verification workflow. |
| `.gitignore` | Keep generated output and local credentials out of Git. |
| `.vercelignore` | Exclude local and unnecessary files from deployment uploads. |
| `AGENTS.md` | Record repository rules and current development state. |
| `README.md` | Explain setup, verification and current limitations. |
| `apps/staff/next.config.mjs` | Implement the two portal interfaces and server routes. |
| `apps/staff/package.json` | Implement the two portal interfaces and server routes. |
| `apps/staff/src/app/api/auth/login/route.ts` | Implement the two portal interfaces and server routes. |
| `apps/staff/src/app/api/auth/logout/route.ts` | Implement the two portal interfaces and server routes. |
| `apps/staff/src/app/api/auth/session/route.ts` | Implement the two portal interfaces and server routes. |
| `apps/staff/src/app/api/internal/verification-mail/route.ts` | Implement the two portal interfaces and server routes. |
| `apps/staff/src/app/globals.css` | Implement the two portal interfaces and server routes. |
| `apps/staff/src/app/layout.tsx` | Implement the two portal interfaces and server routes. |
| `apps/staff/src/app/page.tsx` | Implement the two portal interfaces and server routes. |
| `apps/staff/src/app/staff/login/page.tsx` | Implement the two portal interfaces and server routes. |
| `apps/staff/tsconfig.json` | Implement the two portal interfaces and server routes. |
| `apps/storefront/demo-assets/43f4d619-a3f7-593c-b4a6-44ab4449e96a.png` | Implement the two portal interfaces and server routes. |
| `apps/storefront/demo-assets/a5cbec99-25ab-5937-80f0-3046727cd765.png` | Implement the two portal interfaces and server routes. |
| `apps/storefront/demo-assets/e76dfcaf-a753-5422-85e4-b542208bb11f.png` | Implement the two portal interfaces and server routes. |
| `apps/storefront/next.config.mjs` | Implement the two portal interfaces and server routes. |
| `apps/storefront/package.json` | Implement the two portal interfaces and server routes. |
| `apps/storefront/src/app/api/auth/login/route.ts` | Implement the two portal interfaces and server routes. |
| `apps/storefront/src/app/api/auth/logout/route.ts` | Implement the two portal interfaces and server routes. |
| `apps/storefront/src/app/api/auth/register/route.ts` | Implement the two portal interfaces and server routes. |
| `apps/storefront/src/app/api/auth/resend-verification/route.ts` | Implement the two portal interfaces and server routes. |
| `apps/storefront/src/app/api/auth/session/route.ts` | Implement the two portal interfaces and server routes. |
| `apps/storefront/src/app/api/auth/verify-email/route.ts` | Implement the two portal interfaces and server routes. |
| `apps/storefront/src/app/api/catalog/[id]/route.ts` | Implement the two portal interfaces and server routes. |
| `apps/storefront/src/app/api/catalog/images/[id]/route.ts` | Implement the two portal interfaces and server routes. |
| `apps/storefront/src/app/api/catalog/route.ts` | Implement the two portal interfaces and server routes. |
| `apps/storefront/src/app/catalog/catalog-grid.tsx` | Implement the two portal interfaces and server routes. |
| `apps/storefront/src/app/catalog/page.tsx` | Implement the two portal interfaces and server routes. |
| `apps/storefront/src/app/globals.css` | Implement the two portal interfaces and server routes. |
| `apps/storefront/src/app/layout.tsx` | Implement the two portal interfaces and server routes. |
| `apps/storefront/src/app/login/page.tsx` | Implement the two portal interfaces and server routes. |
| `apps/storefront/src/app/page.tsx` | Implement the two portal interfaces and server routes. |
| `apps/storefront/src/app/products/[id]/page.tsx` | Implement the two portal interfaces and server routes. |
| `apps/storefront/src/app/sign-up/page.tsx` | Implement the two portal interfaces and server routes. |
| `apps/storefront/src/app/sign-up/signup-form.tsx` | Implement the two portal interfaces and server routes. |
| `apps/storefront/src/app/verify-email/page.tsx` | Implement the two portal interfaces and server routes. |
| `apps/storefront/src/app/verify-email/verify-email.tsx` | Implement the two portal interfaces and server routes. |
| `apps/storefront/src/lib/catalog-http.ts` | Implement the two portal interfaces and server routes. |
| `apps/storefront/src/lib/catalog-input.ts` | Implement the two portal interfaces and server routes. |
| `apps/storefront/src/lib/catalog-query.ts` | Implement the two portal interfaces and server routes. |
| `apps/storefront/tsconfig.json` | Implement the two portal interfaces and server routes. |
| `docs/build/build-log.md` | Document implementation decisions, progress and evidence. |
| `docs/build/mvp-alpha-checklist.md` | Document implementation decisions, progress and evidence. |
| `docs/build/stack-decision-2026-10-07.md` | Document implementation decisions, progress and evidence. |
| `docs/development-plan.md` | Document implementation decisions, progress and evidence. |
| `package-lock.json` | Configure and lock the npm workspace. |
| `package.json` | Configure and lock the npm workspace. |
| `packages/auth/package.json` | Implement shared authentication and database behavior. |
| `packages/auth/src/account-menu.tsx` | Implement shared authentication and database behavior. |
| `packages/auth/src/database.ts` | Implement shared authentication and database behavior. |
| `packages/auth/src/http.ts` | Implement shared authentication and database behavior. |
| `packages/auth/src/login-form.tsx` | Implement shared authentication and database behavior. |
| `packages/auth/src/resend-form.tsx` | Implement shared authentication and database behavior. |
| `packages/auth/src/security.ts` | Implement shared authentication and database behavior. |
| `packages/auth/src/supabase-ca.ts` | Implement shared authentication and database behavior. |
| `packages/auth/src/verification-http.ts` | Implement shared authentication and database behavior. |
| `packages/auth/src/verification-worker.ts` | Implement shared authentication and database behavior. |
| `packages/auth/src/verification.ts` | Implement shared authentication and database behavior. |
| `packages/auth/tsconfig.json` | Implement shared authentication and database behavior. |
| `specs/001-mfg-04-core/plan.md` | Retire the superseded duplicate plan. |
| `specs/001-mfg-04-core/plan.md` | Retire the superseded duplicate plan. |
| `supabase/migrations/20261028045834_identity_session_foundation.sql` | Define the restricted development database schema. |
| `supabase/migrations/20261028045954_identity_backend_role_access.sql` | Define the restricted development database schema. |
| `supabase/migrations/20261028060522_login_request_limits.sql` | Define the restricted development database schema. |
| `supabase/migrations/20261028071308_verification_outbox_foundation.sql` | Define the restricted development database schema. |
| `supabase/migrations/20261028071514_customer_verification_operations.sql` | Define the restricted development database schema. |
| `supabase/migrations/20261028074856_verification_portal_constraint.sql` | Define the restricted development database schema. |
| `supabase/migrations/20261028075613_catalog_identity_foundation.sql` | Define the restricted development database schema. |
| `supabase/migrations/20261028080332_catalog_options.sql` | Define the restricted development database schema. |
| `supabase/migrations/20261028083736_verification_delivery_worker.sql` | Define the restricted development database schema. |
| `supabase/migrations/20261028083811_fix_verification_worker_claim.sql` | Define the restricted development database schema. |
| `supabase/migrations/20261028084021_registration_limits.sql` | Define the restricted development database schema. |
| `supabase/tests/catalog_foundation.sql` | Verify database constraints and access boundaries. |
| `supabase/tests/catalog_options.sql` | Verify database constraints and access boundaries. |
| `supabase/tests/customer_verification.sql` | Verify database constraints and access boundaries. |
| `supabase/tests/identity_session.sql` | Verify database constraints and access boundaries. |
| `supabase/tests/login_limits.sql` | Verify database constraints and access boundaries. |
| `supabase/tests/registration_limits.sql` | Verify database constraints and access boundaries. |
| `supabase/tests/verification_delivery.sql` | Verify database constraints and access boundaries. |
| `supabase/tests/verification_outbox.sql` | Verify database constraints and access boundaries. |
| `tests/auth-http.test.mjs` | Verify application behavior and security boundaries. |
| `tests/auth.test.mjs` | Verify application behavior and security boundaries. |
| `tests/catalog-http.test.mjs` | Verify application behavior and security boundaries. |
| `tests/catalog-input.test.mjs` | Verify application behavior and security boundaries. |
| `tests/catalog-query.test.mjs` | Verify application behavior and security boundaries. |
| `tests/registration-http.test.mjs` | Verify application behavior and security boundaries. |
| `tests/scaffold.test.mjs` | Verify application behavior and security boundaries. |
| `tests/verification-worker.test.mjs` | Verify application behavior and security boundaries. |
| `tests/verification.test.mjs` | Verify application behavior and security boundaries. |
| `tools/check_auth_live.mjs` | Support the consolidated workflow or development checks. |
| `tools/check_catalog_seed.py` | Support the consolidated workflow or development checks. |
| `tools/start_feature.py` | Support the consolidated workflow or development checks. |

### Entry 15: S14 catalog visual alignment — 28/10/2026

- **Result:** Aligned the catalog visual hierarchy with S14, preserving working data, filters and navigation.
- **Evidence:** Typecheck, builds and 29 npm tests pass; the local desktop browser displayed three demo products. Mobile visual review and live Vercel runtime verification remain pending.

| Changed file | Reason |
|---|---|
| `apps/storefront/src/app/layout.tsx` | Add functional storefront navigation and brand styling hooks. |
| `apps/storefront/src/app/catalog/page.tsx` | Add the S14 heading and breadcrumb. |
| `apps/storefront/src/app/catalog/catalog-grid.tsx` | Present the existing catalog results and working filters in the S14 layout. |
| `apps/storefront/src/app/globals.css` | Style the catalog and header with a responsive navy and yellow design. |
| `docs/development-plan.md` | Record source, scope, evidence and unfinished features. |
| `docs/build/build-log.md` | Record the change and its file list. |

### Entry 16: S15 product detail visual alignment — 28/10/2026

- **Sources:** S15 screen requirements and reference image; approved MVP priorities.
- **Result:** Reorganized existing product facts, demonstration image and pricing into a responsive detail layout. Unreleased customization and AI actions remain pending.
- **Evidence:** Typecheck, both production builds and 29 npm tests passed; local browser verified Published product data and preserved catalog category in the back link. Mobile visual review remains pending.

| Changed file | Reason |
|---|---|
| `apps/storefront/src/app/products/[id]/page.tsx` | Present current product data in the S15 detail layout and preserve catalog navigation. |
| `apps/storefront/src/app/globals.css` | Style the detail page and its responsive layout. |
| `docs/development-plan.md` | Record the source and scope of the S15 visual slice. |
| `docs/build/build-log.md` | Record the change and its file list. |

### Entry 17: Catalog basic search and filters — 28/10/2026

- **Sources:** MFG-04 F-PROD-003, BR-009/010; S14/S15; PRD priority.
- **Result:** Added bounded basic text search and allowlisted size/color filters, preserving state through product detail. Product Finder advanced matching, AI and staff management are still pending.
- **Evidence:** Typecheck, builds, 31 npm tests and live development Supabase search/filter checks passed.

| Changed file | Reason |
|---|---|
| `apps/storefront/src/lib/catalog-input.ts` | Validate bounded search and allowlisted filters. |
| `apps/storefront/src/lib/catalog-query.ts` | Apply filters to Published products and counts. |
| `apps/storefront/src/app/catalog/catalog-grid.tsx` | Expose working search, size and color controls. |
| `apps/storefront/src/app/products/[id]/page.tsx` | Preserve search and filter context when returning to catalog. |
| `apps/storefront/src/app/globals.css` | Style the search field with the filter controls. |
| `tests/catalog-input.test.mjs` | Test invalid and bounded search/filter input. |
| `tests/catalog-query.test.mjs` | Test parameterized filtering, counts and Published boundary. |
| `docs/development-plan.md` | Record contract, evidence and remaining search work. |
| `docs/build/build-log.md` | Record this slice and changed files. |

### Entry 18: Staff catalog read foundation — pending approval

- **Sources:** MFG-04 F-PROD-004 and S16; PRD priorities.
- **Result:** Prepared a server-authorized read-only Staff product list and mocked role/validation tests. No database access migration has been applied; release and live tests remain blocked by automatic approval review. See `docs/build/catalog-admin-access-proposal.md`.

| Changed file | Reason |
|---|---|
| `apps/staff/src/lib/staff-catalog.ts` | Check Staff session/role and read current product rows with bounded filters. |
| `apps/staff/src/app/api/admin/products/route.ts` | Expose the authorized product-list endpoint. |
| `apps/staff/src/app/admin/products/page.tsx` | Gate the product page on an active SalesAdmin session. |
| `apps/staff/src/app/admin/products/product-list.tsx` | Render searchable and paginated read-only product list. |
| `apps/staff/src/app/globals.css` | Style the S16 table and filters. |
| `tests/staff-catalog.test.mjs` | Verify authorization, validation and restricted query order. |
| `supabase/tests/catalog_admin_read.sql` | Prepare rollback-only checks for role and product visibility. |
| `docs/build/catalog-admin-access-proposal.md` | Explain the blocked SQL, recipients and risk for review. |
| `docs/development-plan.md` | Record pending access decision and unfinished actions. |
| `docs/build/build-log.md` | Record the slice and changed-file list. |

### Entry 19: Approved Staff catalog access and demo login — 28/10/2026

- **Result:** Applied owner-approved read-only database role; verified role isolation and the synthetic SalesAdmin account with local real HTTP access. Added a safe return from Staff sign-in to S16.
- **Evidence:** Rollback-only SQL checks and actual Staff login/list/unauthenticated checks pass; Supabase security advisor has no findings. Create/edit/publish/archive and Vercel runtime verification remain pending.

| Changed file | Reason |
|---|---|
| `supabase/migrations/20261028094904_catalog_admin_read.sql` | Record the approved read-only role and RLS policies. |
| `packages/auth/src/security.ts` | Allow the safe Staff product-list login return. |
| `tests/auth.test.mjs` | Test the new allowlisted return path. |
| `apps/staff/src/app/admin/products/page.tsx` | Preserve the product-list destination through sign-in. |
| `docs/build/catalog-admin-access-proposal.md` | Record approval, applied migration and remaining risk. |
| `docs/development-plan.md` | Record approved access, verification and remaining work. |
| `docs/build/build-log.md` | Record this slice and changed-file list. |

### Entry 20: Staff catalog navigation — 28/10/2026

The Staff homepage now shows the product-list link only after server-side verification of a SalesAdmin session. Both builds and 34 npm tests passed; a real local Staff session verified the link is hidden from guests and shown to SalesAdmin.

| Changed file | Reason |
|---|---|
| `apps/staff/src/app/page.tsx` | Show the product-list link to authorized Sales Admins. |
| `docs/development-plan.md` | Record the navigation scope and role landing constraint. |
| `docs/build/build-log.md` | Record the change and file list. |

### Entry 21: Staff visual alignment and three-condition acceptance gate — 28/10/2026

- **Sources:** owner acceptance criteria, S08 and S16 screen specs/mockups, PRD priority.
- **Result:** Reworked Staff branding/login and read-only product list styling; added functional status tabs and existing capacity/MOQ data. Updated the plan to require spec fidelity, consistent interface and working functionality for every completed output. S08 recovery and S16 mutations remain incomplete.
- **Evidence:** typecheck, both builds and 34 automated tests pass. Local S08 visual inspection and real SalesAdmin HTTP checks for list, Draft filter and search pass. Mobile and authenticated Vercel visual checks remain open.

| Changed file | Reason |
|---|---|
| `docs/development-plan.md` | Add mandatory acceptance criteria and record current scope. |
| `docs/build/build-log.md` | Record evidence and changed-file list. |
| `apps/staff/src/app/layout.tsx` | Align Staff shell branding with S08/S16. |
| `apps/staff/src/app/staff/login/page.tsx` | Reorganize the Staff login page around the S08 reference. |
| `apps/staff/src/app/admin/products/page.tsx` | Add the S16 catalog navigation and page shell. |
| `apps/staff/src/app/admin/products/product-list.tsx` | Present functional status filters and product capacity/MOQ. |
| `apps/staff/src/app/globals.css` | Style responsive Staff screens with shared navy/yellow colors. |

### Entry 22: S16 layout refinement — 28/10/2026

- **Source:** user screenshot and S16 written specification/mockup.
- **Result:** Reduced duplicate branding and status filtering; improved sidebar, account bar, table and mobile layout while retaining existing read-only capabilities.
- **Evidence:** Both builds and 34 tests passed; local SalesAdmin HTTP test verified search and status against Supabase. S16 mutations remain incomplete.

| Changed file | Reason |
|---|---|
| `apps/staff/src/app/admin/products/product-list.tsx` | Remove duplicate status selection and improve the result list. |
| `apps/staff/src/app/globals.css` | Align navigation, header and table layout with S16. |
| `docs/development-plan.md` | Record the refinement and remaining scope. |
| `docs/build/build-log.md` | Record evidence and changed-file list. |

### Entry 23: MFG-04 completion handoff — 28/10/2026

- **Result:** Prepared an implementation and verification handoff for all MFG-04 requirements, with dependency-ordered slices, three-condition acceptance gate, known integrations and current evidence. No product code or protected source files changed.

| Changed file | Reason |
|---|---|
| `docs/development-plan.md` | Record current status, full MFG-04 completion plan and next-chat instructions. |
| `docs/build/build-log.md` | Record the handoff and changed-file list. |

### Entry 24: MFG-04 implementation, real integration checks and open acceptance gates — 29/10/2026

- **Scope and result:** Continued the existing `dev` working tree through Staff writes/lifecycle, private image pipeline, public pages/catalogue, Finder, Copilot and full requirement audit. The original plan/log changes and generated untracked Storefront AGENTS file were preserved. `docs/spec/` and `data/` have no changes. No push, commit or deployment was performed. Full MFG-04 is **not accepted complete**: see section 29 of the development plan for every FR-001–025, BR-001–017 and SC-001–007 and the three screen gates.
- **Skills/source:** Ponytail, Supabase and Postgres rules applied; computer-use skill used for real browser review. Read the PRD, complete MFG-04 text, S01–S03/S14–S19 screens/mockups and canonical data/schema. Written requirements took priority over mockup sample text. No credentials or personal records were added to source.
- **Approvals:** Automatic review initially rejected the exact writer-role migration and context/Storage privileges. The owner explicitly approved both `20261028154530_catalog_management.sql` and `20261028160127_catalog_copilot_storage.sql`; they were then applied to the confirmed Supabase development project. The owner chose to configure secrets outside chat and accepted the recommended calibrated-template approach for S19. No approval remains unresolved for these two migrations.
- **Applied migrations:** The two above plus `20261028163927_catalog_calibrated_templates.sql`, `20261028164355_catalog_geometry_guard.sql`, `20261028165329_catalog_seed_bootstrap_and_print_facts.sql`, `20261028170336_catalog_ai_budget.sql` and `20261028171908_catalog_context_expiry.sql`. Filenames were created with the Supabase CLI. Expiry uses native PostgreSQL Cron; its observed run succeeded (`DELETE 0`). It deletes expired context/leases only, leaves the attempted-call counter intact and consumes no n8n executions.
- **Verification:** Both production builds passed; final Storefront rebuild passed after the mobile toolbar fix. Final `npm test`: **55 passed, 0 failed, 0 skipped**. Eight rollback SQL suites passed: foundation, admin read, options, management, context/Storage, geometry, bootstrap and AI budget. Development security advisor returned `lints: []`.
- **Actual application/DB evidence:** `check_catalog_management_live.mjs` passed real authorization, Draft creation, unique SKU/retry conflicts, stale versions, immutable snapshots/templates, publication completeness, publish/hide/republish/archive, terminal/repeated archive, confirmed Draft deletion and immediate Storefront/Finder visibility. Real material/print follow-ups and session context/logout passed with n8n endpoint deliberately removed from the test process. All fixtures rolled back. `check_catalog_concurrency_live.mjs` previously passed identical-key concurrent create (one product) and simultaneous edits (one success/one stale conflict); only its new disposable Draft was cleaned up.
- **Actual HTTP/auth evidence:** `check_catalog_http_live.mjs` passed against production-build ports 3100/3101 and real development DB: guest denial, Staff config/templates, real S17 create/retry, S18 model/edit and S19 route, nonpublic 404, `somi trang` + White result, invalid scope and guest advisory denial. Its newly created Draft was cleaned up via confirmed API deletion; session revoked. `check_auth_live.mjs` passed Customer and SalesAdmin login/session, portal isolation, revocation and repeated logout. Original user servers on ports 3000/3001 were left running untouched.
- **Test corrections/limits:** The first final suite caught an obsolete exact `<main>` scaffold assertion after the page acquired a class; it now accepts valid attributed main markup. The HTTP route check similarly checked old `Catalog` text rather than the real Staff main shell; corrected before passing. A simultaneous HTTP run while the long rollback suite held development locks returned safe 503; the sequential run passed. This is not evidence of staging capacity: SC-006 remains open. SQL and rollback mutation checks must run sequentially to avoid fixture locking artifacts.
- **Browser evidence:** Desktop Finder `somi trang` showed the real Sơ mi product with White/category reasons; keyboard selection navigated to canonical detail and preserved query. S15 pinned comparison anchor and disabled compare until two selections were observed. Actual native Chrome Responsive width **360** verified the public header/filter/card/compare selection layout; a cramped selection-count row was fixed to wrap. The IAB viewport override did not change actual width and was reset; it is not used as mobile evidence. Authenticated S16–S19 inspection remains pending: the owner offered to sign in, but observed test browsers still showed Staff login. No password was entered or requested through chat/tools.
- **Browser follow-up after owner sign-in:** Reviewed the current authenticated S16 list/actions, desktop S17 empty form/checklist/upload constraints, desktop S18 actual Sơ mi version-1 content/cover preview, and the S19 Front/Back calibrated selectors with eight saved size/side rectangles. No product changes were submitted. Corrected S19 heading to `Product Design Rules` and action to `Save rules` to match the written screen. About colours/navigation and Contact contents were also checked on the final build. Full Staff 360px and S19 preview pixel review remain open; native Chrome test window was no longer available and an IAB scrolled screenshot returned blank despite intact DOM. Do not report that as a passing mobile/preview check. Per owner request, no previously passing suite or AI test was repeated for these text-only corrections.
- **AI evidence and quota:** Created inactive n8n draft [WeaveLink · MFG-04 Catalogue Copilot](https://group-2-new.app.n8n.cloud/workflow/2T2wMpJK4Oshx7ks) through MCP; node/workflow configuration validated without execution. Portable local JSON and SDK backup are retained. Agent-triggered n8n/provider executions: **0**. Budget defaults to zero, attempted calls capped at 1000 and concurrency at two. Configuring secrets does not itself authorize a trial run. Five exchange context, missing-data fallback and strict evidence contracts were tested independently; real generated comparisons/advisory/semantic grounding remain unverified.
- **Preservation check:** Development still has **6 products, 6 product versions, 3 Published, 12 templates, 0 conversations** after checks. Existing accepted versions were not replaced. The complete fresh bootstrap import was not run on populated development; only canonical SQL emission and rollback bootstrap guards were checked. `git diff --check` passed (line-ending notices only); protected-directory diff is empty.
- **Still needed:** Backend/n8n secrets (all four provider values still absent at the presence-only check), real image transfer, expanded safe 20–25 product/two-branch catalogue, authenticated desktop/360px review, actual MFG-05/MFG-06/MFG-10 cross-module services, updated reviewed Preview deployment, 50-Published staging data/1000 requests/20 users plus panel latency/zero-result share, and an explicit owner request before any AI trial. These are open acceptance gates, not completed mock features.

Changed files for this continuation (each row states its purpose; the pre-existing `apps/storefront/AGENTS.md` is preserved and excluded):

| Changed file | Reason |
|---|---|
| `.env.example` | Document backend-only Storage/AI settings and disabled trial budget. |
| `apps/staff/next.config.mjs` | Include accepted packaged demo images in Staff deployment tracing. |
| `apps/staff/package.json` | Pin existing Sharp decoder for actual image validation. |
| `apps/staff/src/app/admin/products/page.tsx` | Reuse the authorized product-management shell. |
| `apps/staff/src/app/admin/products/layout.tsx` | Gate Staff catalogue screens and share navigation/layout. |
| `apps/staff/src/app/admin/products/product-list.tsx` | Add real create/edit/rules/lifecycle actions and sorting. |
| `apps/staff/src/app/admin/products/product-editor.tsx` | Implement S17–S19 forms, validation, templates, preview and retry/conflict states. |
| `apps/staff/src/app/admin/products/new/page.tsx` | Route authorized S17 creation. |
| `apps/staff/src/app/admin/products/[id]/edit/page.tsx` | Route canonical S18 editing. |
| `apps/staff/src/app/admin/products/[id]/design-rules/page.tsx` | Route S19 customization rules. |
| `apps/staff/src/app/api/admin/products/route.ts` | Expose real authorized Draft creation beside list reads. |
| `apps/staff/src/app/api/admin/products/[id]/route.ts` | Expose authorized current model and atomic mutations. |
| `apps/staff/src/app/api/admin/products/config/route.ts` | Supply approved options, Safe images and calibrated templates. |
| `apps/staff/src/app/api/admin/products/images/route.ts` | Start/finalize signed validated image uploads. |
| `apps/staff/src/app/api/admin/products/images/[id]/route.ts` | Deliver authorized Safe image previews. |
| `apps/staff/src/app/globals.css` | Style responsive product forms, sidebar, rule preview and actions. |
| `apps/staff/src/lib/staff-catalog.ts` | Add bounded allowlisted management sorts. |
| `apps/staff/src/lib/product-admin.ts` | Centralize SalesAdmin authorization, versioned lifecycle, idempotency and persistence. |
| `apps/staff/src/lib/product-input.ts` | Validate product money/tiers/options and full calibrated print geometry. |
| `apps/staff/src/lib/product-images.ts` | Decode, verify, scan and finalize private image bytes safely. |
| `apps/storefront/src/app/layout.tsx` | Share real public navigation/footer. |
| `apps/storefront/src/app/page.tsx` | Show actual Published Home products and made-to-order process. |
| `apps/storefront/src/app/about/page.tsx` | Implement source-backed read-only company background. |
| `apps/storefront/src/app/contact/page.tsx` | Implement source-backed contact page without a form. |
| `apps/storefront/src/app/catalog/catalog-grid.tsx` | Connect Finder, hard filters, sorting and comparison selection. |
| `apps/storefront/src/app/catalog/product-finder.tsx` | Implement debounced suggestions, reasons, recents and keyboard interaction. |
| `apps/storefront/src/app/catalog/copilot.tsx` | Implement real comparison/advisory UI, pinned anchor and login context. |
| `apps/storefront/src/app/products/[id]/page.tsx` | Connect current detail facts, honest images and pinned comparison. |
| `apps/storefront/src/app/api/catalog/copilot/route.ts` | Route the guarded Copilot backend. |
| `apps/storefront/src/app/globals.css` | Style responsive public pages, Finder, cards and Copilot dialogs/toolbar. |
| `apps/storefront/src/lib/catalog-http.ts` | Deliver private uploaded Safe images with current eligibility checks. |
| `apps/storefront/src/lib/catalog-input.ts` | Validate discovery scope/material/price/filter/sort contracts. |
| `apps/storefront/src/lib/catalog-query.ts` | Build one current Published snapshot for consistent search/counts/detail. |
| `apps/storefront/src/lib/product-search.ts` | Implement specified weighted matching and stored match reasons. |
| `apps/storefront/src/lib/search-config.ts` | Version server-owned synonyms, allowed choices and static popularity. |
| `apps/storefront/src/lib/copilot.ts` | Enforce scope/auth, bounded facts/context, provider timeout and version recheck. |
| `apps/storefront/src/lib/copilot-contract.ts` | Validate evidence and answer technical questions from saved facts. |
| `apps/storefront/src/lib/copilot-budget.ts` | Enforce disabled-by-default attempted-call budget and concurrency leases. |
| `packages/auth/package.json` | Export the server-only Storage helper. |
| `packages/auth/src/storage.ts` | Centralize bounded HTTPS requests to private Supabase Storage. |
| `packages/auth/src/database.ts` | Keep current-snapshot discovery to three network round trips. |
| `packages/auth/src/http.ts` | Allow an explicit bounded body size for product payloads. |
| `packages/auth/src/security.ts` | Preserve only safe bounded catalogue/detail return context. |
| `package-lock.json` | Lock the explicit image decoder dependency. |
| `integrations/n8n/README.md` | Explain credentials, portable import, image setup and trial safeguards. |
| `integrations/n8n/weavelink-mfg04-copilot.json` | Retain portable inactive workflow backup without credential IDs. |
| `integrations/n8n/weavelink-mfg04-copilot.sdk.ts` | Retain validated workflow SDK source. |
| `supabase/migrations/20261028154530_catalog_management.sql` | Add approved writer role, lifecycle/version guards and retry ledger. |
| `supabase/migrations/20261028160127_catalog_copilot_storage.sql` | Add approved private context/bucket and validated image metadata policy. |
| `supabase/migrations/20261028163927_catalog_calibrated_templates.sql` | Import canonical calibrated templates with immutable version links. |
| `supabase/migrations/20261028164355_catalog_geometry_guard.sql` | Enforce complete print rectangles within supported template surfaces. |
| `supabase/migrations/20261028165329_catalog_seed_bootstrap_and_print_facts.sql` | Preserve canonical bootstrap snapshots and explicit print compatibility facts. |
| `supabase/migrations/20261028170336_catalog_ai_budget.sql` | Store bounded operational attempt counters and expiring concurrency leases. |
| `supabase/migrations/20261028171908_catalog_context_expiry.sql` | Physically clear expired conversation text/leases every minute. |
| `supabase/tests/catalog-fixture.sql` | Share complete rollback fixtures under immutable lifecycle rules. |
| `supabase/tests/catalog_foundation.sql` | Preserve foundation checks with valid lifecycle fixtures. |
| `supabase/tests/catalog_admin_read.sql` | Preserve role/read checks with valid snapshots. |
| `supabase/tests/catalog_options.sql` | Preserve option/image/eligibility checks under publication guards. |
| `supabase/tests/catalog_management.sql` | Verify lifecycle, immutability, publication and writer isolation. |
| `supabase/tests/catalog_copilot_storage.sql` | Verify context/logout/cron, bucket privacy and unvalidated-image rejection. |
| `supabase/tests/catalog_geometry.sql` | Verify full-surface bounds and immutable templates. |
| `supabase/tests/catalog_bootstrap.sql` | Verify canonical admin-only bootstrap without runtime bypass. |
| `supabase/tests/catalog_ai_budget.sql` | Verify trial upper bound, lease expiry and role isolation. |
| `tests/auth.test.mjs` | Cover safe catalogue/detail return context. |
| `tests/catalog-input.test.mjs` | Cover invalid discovery constraints and hard filter boundaries. |
| `tests/catalog-query.test.mjs` | Cover consistent current search/counts/caps and detail eligibility. |
| `tests/scaffold.test.mjs` | Accept valid attributed main markup in production smoke tests. |
| `tests/staff-catalog.test.mjs` | Cover authorized management sorts/filters and safe errors. |
| `tests/product-input.test.mjs` | Cover tiers, money, options and calibrated rectangle boundaries. |
| `tests/product-admin.test.mjs` | Cover admin mutation trust boundaries and authorization failures. |
| `tests/product-images.test.mjs` | Cover actual decoder/MIME validation boundaries. |
| `tests/product-search.test.mjs` | Cover agreed matching examples, AND semantics and derived reasons. |
| `tests/copilot-contract.test.mjs` | Cover scope/evidence/fallback and saved technical/print facts. |
| `tests/copilot-http.test.mjs` | Cover Copilot auth/input/provider failure paths without n8n calls. |
| `tests/copilot-budget.test.mjs` | Cover disabled/exhausted/concurrent attempted-call limits. |
| `tools/check_catalog_seed.py` | Emit canonical bootstrap/templates with explicit columns and exact accepted demo-byte checks. |
| `tools/catalog_sql_check.py` | Expand repository-owned rollback SQL fixtures safely. |
| `tools/check_catalog_management_live.mjs` | Exercise actual application SQL in development with outer rollback and n8n disabled. |
| `tools/check_catalog_concurrency_live.mjs` | Exercise real concurrent retry/version conflicts with disposable Draft cleanup. |
| `tools/check_catalog_http_live.mjs` | Verify real Staff–Storefront HTTP flows and clean up its own synthetic Draft. |
| `tools/check_finder_staging.mjs` | Prepare guarded read-only 1000-request/20-user staging measurement. |
| `docs/development-plan.md` | Record full requirement/screen matrix, decisions, evidence and open gates. |
| `docs/build/build-log.md` | Record this continuation, actual checks and complete changed-file ledger. |

### Entry 25: Authorized real AI trial, corrected grounding prompt and setup guide — 29/10/2026

- **Authorization:** Owner requested completion and explicitly allowed trial execution, then asked for detailed setup instructions. Kept trial use bounded: **three MCP manual requests total**, IDs 67–69. No application webhook execution has occurred.
- **Observed:** Run 67 returned started but no retained execution data. Run 68 reached the real Gateway model and failed at strict evidence validation because it returned `facts.*` paths. Its prose also inferred formality from garment category and omitted finite final tier bounds. Tightened the prompt rather than weakening validation. Run 69 succeeded in approximately 8.3 seconds, returned exact fact keys/current versions, finite quantity bounds, correct MOQ/capacity and price-based verdict. Stored synthetic-only input/output and scoped result in `integrations/n8n/mfg04-trial-20261029.json`; no identity, credential or execution resume token is stored there.
- **Workflow preservation:** Synced the local portable JSON and SDK with the changed live draft; SDK validation passed for six nodes. Temporarily retained manual payload only for inspecting the synthetic run; restored manual/success/error payload retention to disabled afterward. Workflow remains inactive until its Header Auth credential is configured. Other n8n workflows were untouched.
- **Service readiness:** Presence-only check still found the four provider values absent and budget zero. Added owner-facing Vietnamese instructions. Actual Storage upload and delivery checks remain pending setup.
- **Checks:** Workspace typecheck passed. Five focused Storage/Copilot tests passed, without provider calls. No full-suite/load repetition. Storage helper now handles new Supabase secret keys correctly while preserving legacy JWT headers. Fresh production builds with this helper change are pending the configuration/restart step; previous build evidence remains historical.
- **Status:** The AI model/workflow sample is now real evidence, but MFG-04 is still not fully accepted. Authenticated application webhook, real image upload and delivery, expanded two-branch dataset, remaining responsive review, staging latency and cross-module flows are still open as listed in plan sections 29–30.

| Changed file | Reason |
|---|---|
| `integrations/n8n/weavelink-mfg04-copilot.json` | Correct evidence-key and factual-grounding prompt in the portable backup. |
| `integrations/n8n/weavelink-mfg04-copilot.sdk.ts` | Keep the validated SDK source aligned with the live draft. |
| `integrations/n8n/mfg04-trial-20261029.json` | Record scoped synthetic real trial evidence without secrets or identity. |
| `integrations/n8n/README.md` | Record trial authorization/results and link current setup guidance. |
| `integrations/mfg04-setup.vi.md` | Give detailed owner steps for Storage, Header Auth and private image upload setup. |
| `packages/auth/src/storage.ts` | Use proper API-key headers for current Supabase secret keys and legacy JWTs. |
| `tests/storage.test.mjs` | Verify new/legacy key headers and caller header preservation. |
| `tests/copilot-contract.test.mjs` | Retain rejection of the incorrect `facts.*` evidence path observed in the real trial. |
| `docs/development-plan.md` | Record current authorization, trial evidence and remaining service gates. |
| `docs/build/build-log.md` | Record this slice and each changed-file reason. |

### Entry 26: Product image upload validation — 29/10/2026

- **Behavior:** Sales Admin uploads use signed private Supabase Storage URLs. Finalization verifies file size, actual PNG/JPEG/WebP format, full decoding, pixel bounds and single-frame content before inserting usable image metadata. Maximum 10 MiB/image and five images/request; current product eligibility still controls public delivery.
- **Verification:** Four focused image/Storage tests passed, including signed upload completion, corrupt-byte rejection before metadata insertion, authorization and current/legacy Storage key headers. Workspace typecheck and both production builds passed. Storage provider end-to-end verification remains pending credentials. No n8n execution or database mutation was performed in this slice.

| Changed file | Reason |
|---|---|
| `apps/staff/src/lib/product-images.ts` | Finalize uploads after local image decoding and size/type validation. |
| `apps/staff/src/lib/product-admin.ts` | Use consistent validated-image labels and validation messages. |
| `apps/staff/src/app/admin/products/product-editor.tsx` | Align upload guidance and publication checklist with image validation. |
| `apps/storefront/src/lib/catalog-http.ts` | Describe accepted image delivery consistently. |
| `tests/product-images.test.mjs` | Verify signed upload completion and no metadata write for corrupt bytes. |
| `.env.example` | List the required Storage and AI configuration. |
| `integrations/mfg04-setup.vi.md` | Provide the current five-setting development setup. |
| `integrations/n8n/README.md` | Document Storage image validation alongside AI setup. |
| `tools/check_catalog_seed.py` | Clarify validation of accepted demo bytes. |
| `docs/development-plan.md` | Keep image implementation and outstanding acceptance checks current. |
| `docs/build/build-log.md` | Record current upload behavior and focused verification. |

### Entry 27: Real Storage/n8n delivery and expanded two-branch catalogue — 29/10/2026

- **Configuration:** Owner reported Storage/n8n setup complete. Presence-only checks confirmed all four provider values, the exact development Storage origin and budget 5. n8n read-only metadata confirmed the workflow is published, uses Header Auth and has its credential assigned. Secret values were never printed or written to tracked files. Both local review apps were restarted.
- **Actual image flow:** `check_catalog_services_live.mjs` passed signed private Storage upload and decoding/finalization, then Draft → Published → Hidden with exact-byte Storefront image delivery and immediate product/image 404 after hide. The public bucket path did not expose the object. Only its own new synthetic proof product was archived (`d2c93fec-4942-47f2-a5cf-6c513c4e9945`); its uploaded asset (`cf3c092d-287f-4830-928a-726cc80126f2`) remains referenced by audit versions. Oversized image preflight was rejected.
- **Actual AI flow:** One application comparison request and one Member advisory request completed through the authenticated production n8n webhook. Advisory returned four candidates. Guest advisory returned 401; a real Member technical answer used the saved High/Medium breathability values per material without a model call. Logout completed. A further explicit Generate action in the real 360px browser displayed the comparison facts, correct tier prices/MOQ and verdict, with a pinned current product and disabled cross-branch candidates. This slice used **three application provider requests**; the agent has sent **six MFG-04 requests total** including the three earlier direct MCP manual trials. No automatic retry or AI load test was used.
- **Demo data:** Dry-run assertions checked 47 unique synthetic fixture SKUs, six generated 2D illustrations and the two required branches. Applied through the existing Staff/Storage APIs; all 47 new products are Published. Current public catalogue has **50 Published products**, including the original three. Types/material identities use canonical source choices; prices and quantities are expressly fictional classroom data. Fixtures without configured print templates have no print options rather than fabricated compatibility or calibration. Source generator is rerunnable and skips existing reserved fixture SKUs. No `data/` or baseline spec file was edited.
- **Preservation:** Read-only development query verified all six original products still have their original status, `current_version=1` and one snapshot each. No original row/version/accepted image was replaced. The new upload proof and demo fixtures are additional records.
- **Finder:** Real HTTP nine-case first-five suite passed on the 50-product catalogue, controlled zero-result share **0/9**, no full-SKU leakage from Draft/Hidden/Archived, invalid scope 422 and correct hard filters. Its first run exposed that the original `Sơ mi công sở` name lacks the generic prefix in `ao so mi`; versioned synonym set `2026-10-29.1` fixes this without dropping an AND token or changing the accepted product. Added a regression using the actual stored name. Eight targeted catalogue/search checks passed; three search checks passed after the fix; final Storefront production rebuild passed.
- **Mobile:** Measured actual CSS viewport width 360; public Home/About/Contact/Catalog/detail had no horizontal document overflow. Real S15 selection/pinning, disabled workwear choices when comparing uniforms, login gating and generated table/verdict were observed. Table scrolling is contained in its labelled 720px facts region. Saved Catalog evidence in `docs/build/evidence/mfg04-catalog-360.jpg`. Authenticated Staff mobile review awaits fresh browser login; no acceptance is inferred from a stale cached page.
- **Still open:** Staff S16–S19 complete 360px/pixel review; deployment/configuration on the two Vercel Preview projects and SC-006 1000×20 staging/panel latency; actual MFG-05/06 and conditional MFG-10 integration. No CLI/project link or current Preview origin is configured locally, and no push/deploy was performed. Section 31 of the development plan supersedes earlier absent-provider and small-dataset status.

| Changed file | Reason |
|---|---|
| `tools/check_catalog_services_live.mjs` | Verify real private image upload/publication/visibility and an opt-in application comparison. |
| `tools/check_copilot_member_live.mjs` | Verify guest gating, saved technical facts and one opt-in real Member advisory. |
| `tools/prepare_catalog_demo.mjs` | Prepare/apply 47 bounded synthetic fixtures and six 2D images without editing accepted products. |
| `tools/check_catalog_discovery_live.mjs` | Check real first-five keywords, controlled zero-result share, scope and hidden full SKUs. |
| `tools/check_catalog_http_live.mjs` | Keep canonical-product assertions valid after catalogue expansion. |
| `apps/storefront/src/lib/catalog-query.ts` | Label reserved synthetic fixture images as demo illustrations in list/detail. |
| `apps/storefront/src/lib/search-config.ts` | Release the explicit generic-shirt synonym as version `2026-10-29.1`. |
| `tests/product-search.test.mjs` | Cover `ao so mi` against the actual canonical shirt name. |
| `tools/check_catalog_seed.py` | Keep accepted-byte validation wording consistent. |
| `docs/build/evidence/mfg04-catalog-360.jpg` | Retain actual mobile catalogue/selection evidence. |
| `integrations/n8n/README.md` | Record published authentication and real application provider evidence. |
| `docs/development-plan.md` | Record completed service/data gates and the exact remaining acceptance work. |
| `docs/build/build-log.md` | Record actual results and changed-file reasons. |

### Entry 28: Authenticated Staff 360px review and overflow fixes — 30/10/2026

- Confirmed actual Sales Admin browser access and inspected S16–S19 against their screen inventories using development data; no model execution or database mutation.
- Fixed CSS intrinsic minimum widths that caused document overflow on S16 (991px at a 360px viewport) and template selectors (421px). Final measured document width 337px; S16 table is a labelled keyboard-focusable scroll region with 304px client / 956px content.
- S17 create/Cancel, S18 current content/checklist, S19 configured surfaces/options/surcharges and eight area previews were inspected. Unsaved 300→250mm width change updated SVG geometry/label; Cancel returned to the filtered list. Original tee remained version 1, and no Save was submitted.
- Staff production build passed after allowing Next.js to create dependency junctions. No repeated full suite or AI request for this CSS change.
- S19 mockup comparison revealed remaining visual alignment: garment outline/composed preview is absent from the current calibrated rectangle preview. Responsive/geometry checks pass; full visual acceptance remains open. Staging and cross-module gates remain open.

| Changed file | Reason |
|---|---|
| `apps/staff/src/app/globals.css` | Let the existing main grid item and editor labels shrink, containing table/template overflow. |
| `docs/build/evidence/mfg04-staff-list-360.jpg` | Capture authenticated filtered S16 mobile table. |
| `docs/build/evidence/mfg04-staff-create-360.jpg` | Capture actual S17 mobile layout. |
| `docs/build/evidence/mfg04-staff-edit-360.jpg` | Capture actual original-product S18 mobile layout. |
| `docs/build/evidence/mfg04-staff-rules-360.jpg` | Capture actual bounded S19 preview and controls. |
| `docs/development-plan.md` | Record responsive evidence and the still-open S19 visual gap. |
| `docs/build/build-log.md` | Record results and changed-file reasons. |

### Entry 29: S19 actual garment template reference and calibrated area cards — 30/10/2026

- Resolved the specific missing garment imagery from Entry 28 with the selected template's existing base asset, paired with the physical surface and dashed editable rectangle. Labels show size, side, dimensions and origin. Desktop pairs the views; phones stack them. The canonical template contains dimensions without a pixel projection, so the image is labelled as a reference rather than inventing image calibration.
- Reused SalesAdmin image delivery and authorization; the choices query adds only the stored asset UUID. Removed the UI's implicit 300×400 fallback for a missing selection. No schema/data/snapshot change.
- Passed six focused tests and Staff production build. Real read-only HTTP check passed guest denial, both selected PNGs and original version 1. Initial image check failed because the review server launched outside `apps/staff`; corrected its working directory and the same check passed.
- Authenticated browser verified all eight template images loaded, desktop pairing and actual CSS width 360 with no document overflow (337 excluding scrollbar). Unsaved 250mm edit updated geometry while preserving the 300×400 surface; Cancel returned to the filtered list and original Published/version 1. No saved mutation or n8n execution.
- Saved desktop/360 screenshots. Staging deployment/performance and future cross-module acceptance remain unverified. Current Vercel Preview URLs requested; connected GitHub status lookup returned 404. No push/deploy performed.

| Changed file | Reason |
|---|---|
| `apps/staff/src/lib/product-admin.ts` | Return the selected template's stored base asset UUID under existing SalesAdmin authorization. |
| `apps/staff/src/app/admin/products/product-editor.tsx` | Render real garment reference and dimensioned surface cards; prompt for missing templates. |
| `apps/staff/src/app/globals.css` | Pair preview views on desktop and stack on narrow screens. |
| `tests/product-admin.test.mjs` | Verify base asset/dimensions survive the authorized choices response. |
| `docs/build/evidence/mfg04-template-desktop.jpg` | Save actual composed desktop preview. |
| `docs/build/evidence/mfg04-template-360.jpg` | Save actual stacked phone preview. |
| `docs/development-plan.md` | Record verified preview closure and outstanding staging/dependency gates. |
| `docs/build/build-log.md` | Record checks, evidence and changed-file reasons. |

### Entry 30: Preview URL preflight and Vercel authentication gate — 30/10/2026

- Recorded owner-supplied Storefront/Staff Preview origins in development plan section 34.
- Two read-only, credential-free probes returned HTTP 302 to Vercel: Storefront catalogue API and Staff login. Did not run the load suite against redirects or claim application/configuration/version checks passed.
- Automatic approval rejected the private-origin redirect; owner explicitly authorized read-only Vercel access afterward. Browser then reached Vercel Login with no signed-in session. Requested owner login in the visible handoff tab. No bypass token, cookie export, access-setting change, push/deploy, AI call or data write.

| Changed file | Reason |
|---|---|
| `docs/build/evidence/mfg04-vercel-login.jpg` | Capture the Vercel Login gate shown in the handoff browser. |
| `docs/development-plan.md` | Record supplied Preview origins, actual 302 results and remaining authentication/version/performance gates. |
| `docs/build/build-log.md` | Record access preflight and owner-authorized Vercel handoff without claiming acceptance. |

### Entry 31: Authenticated Preview is stale; approved dev source handoff — 30/10/2026

- After owner Vercel login, opened both supplied Preview origins. Storefront catalogue reads 50 Published rows but has the older response shape/basic search UI, no Finder suggestions/Copilot; `ao so mi` returns zero. Staff's current `/api/admin/products/config` endpoint is absent (404). These are old source deployments, so no 1000-request benchmark was run.
- Saved visible zero-result evidence. Owner explicitly approved commit/push of the prepared MFG-04 set on `dev`, excluding unrelated `apps/storefront/AGENTS.md`, secrets and baseline spec/data.
- Final combined `npm test`: **58 passed, 0 failed**, including both application production smoke checks. Existing production builds and recorded real integration evidence remain applicable. No AI call.

| Changed file | Reason |
|---|---|
| `docs/build/evidence/mfg04-preview-old-search.jpg` | Record old deployed search returning no canonical shirt match. |
| `docs/development-plan.md` | Record authenticated deployment freshness evidence and approved handoff. |
| `docs/build/build-log.md` | Record 58-test verification and deployment handoff status. |

### Entry 32: Current dev deployed; staging Finder verified and missing provider settings identified — 30/10/2026

- Committed/pushed approved source as `fb967d17` to `origin/dev`; 99 scoped files, no ignored environment or baseline data/spec changes. Preserved untracked unrelated Storefront AGENTS. Known-value check required only a documented public-header coincidence exception; owner informed that the AI credential must become a random value in n8n and server config.
- Both Vercel builds Ready on the exact commit. New immutable URLs/deployment IDs and stable branch aliases are documented in plan section 36/setup guide. Staging Finder returns nine matches for `ao so mi`, canonical shirt first; result→detail→back preserves discovery context. Detail shows real price tiers/capacity; Guest advisory is login-gated without model execution. Staff config API exists and denies Guest authentication.
- Name/scope-only inspection of Vercel settings found provider keys absent: Storage in both projects, n8n in Storefront. Actual Storage-backed images fail. No secrets revealed or settings changed; non-secret origin reveal required step-up verification and was cancelled. Requested owner configuration and new Staff sign-in; setup guide supplies Preview-only variables/origins/redeploy steps.
- Added protected-staging runner support for an explicitly supplied automation token via header, fail-fast on auth redirects/old source, and two focused tests. Both pass using fake transport; no real load or AI calls. Actual SC-006/per-panel p95 remains unmeasured.

| Changed file | Reason |
|---|---|
| `.env.example` | List empty local staging benchmark origin/automation credential settings without values. |
| `tools/check_finder_staging.mjs` | Accept approved automation access and fail before load on protected/stale responses. |
| `tests/finder-staging.test.mjs` | Verify preflight and 1000-read bound without external requests or secret logging. |
| `integrations/mfg04-setup.vi.md` | Give exact missing Preview provider/origin configuration and protected benchmark prerequisites. |
| `docs/build/evidence/mfg04-preview-current-finder.jpg` | Save actual current-deployment Finder evidence. |
| `docs/development-plan.md` | Record pushed commit, Ready deployments and remaining runtime/acceptance gates. |
| `docs/build/build-log.md` | Record deployment verification and focused test evidence. |

### Entry 33: Provider variables exist but Preview scope is missing — 31/10/2026

- Confirmed five Storefront provider variables and two Staff Storage variables were added as write-only secrets, all with Production scope only. Preview dev aliases still run the prior builds; Storefront's first page has 19 failed Storage-backed images / 20 total. Did not infer credential validity or call AI.
- Prepared Preview selection in the existing AI URL edit form without Save or value disclosure. Asked owner approval to extend scope for the seven entries and redeploy both Preview apps. Account settings review screenshot stays outside the repository; no personal account identifiers copied into source/evidence.

| Changed file | Reason |
|---|---|
| `docs/development-plan.md` | Record actual environment-scope diagnosis and precise pending action. |
| `docs/build/build-log.md` | Record verified scope metadata without secrets or account details. |

### Entry 34: Seven Preview scopes saved; step-up verification required for redeploy — 31/10/2026

- Owner approved the exact seven-entry scope extension and both Preview redeploys. Saved five provider entries on Storefront and two Storage entries on Staff, preserving Production and without editing/revealing values. Authoritative metadata/name filtering shows Production and Preview. No Development scope persisted.
- Both redeploy dialogs target Preview on the existing `dev` source/aliases. Vercel requires account reauthentication by email code before proceeding; no new build confirmed. Handed that account-verification step to owner directly in the browser, with no OTP in chat. No production promotion, provider trial or data mutation.

| Changed file | Reason |
|---|---|
| `docs/development-plan.md` | Record approved scope completion and the precise account-verification gate. |
| `docs/build/build-log.md` | Record settings verification and pending redeploy without secrets/account identifiers. |

### Entry 35: Both configured Previews Ready; all first-page images delivered — 31/10/2026

- Owner completed account step-up. Redeployed both approved Preview apps on unchanged `fb967d17`; new deployment IDs/immutable URLs are in plan section 39, and dev aliases point to them. No Production promotion.
- Real Storefront Catalog rendered **20 images, 20 loaded, 0 failed, 0 pending** after the Preview scope changes. This replaces the earlier configuration-failure evidence. Saved a public synthetic screenshot.
- Staff dev alias correctly sends an unauthenticated browser to login; requested an app SalesAdmin session for actual staging admin review. No AI requests, upload/product writes or staging load performed. Independent runner still lacks an owner-provided automation credential; protected performance and cloud AI delivery are not marked verified.

| Changed file | Reason |
|---|---|
| `docs/build/evidence/mfg04-preview-storage-ready.jpg` | Capture actual deployed Catalog after private Storage image delivery succeeds. |
| `docs/development-plan.md` | Record final redeploy identities, image evidence and remaining gates. |
| `docs/build/build-log.md` | Record provider-scope verification outcome without secret/account details. |

### Entry 36: Exact automation-token instructions and Staff session check — 31/10/2026

- Opened the actual Storefront Deployment Protection section and located Add Secret. Credential creation remains an owner handoff; no secret generated/read or protection changed.
- Added beginner instructions with the exact Storefront alias, settings link, root `.env` lines and save/completion steps. No terminal work is required from owner.
- Staff initially displayed 54 products, but fresh navigation and the session endpoint required authentication. Restored login; authenticated staging form/upload acceptance remains open. No catalogue write or AI call.

| Changed file | Reason |
|---|---|
| `integrations/mfg04-setup.vi.md` | Explain the exact buttons, URL, local file and paste/save steps without technical assumptions. |
| `docs/development-plan.md` | Record credential handoff and the actual fresh-session result. |
| `docs/build/build-log.md` | Record instructions and verification limits. |

### Entry 37: Real load uncovered session-pool exhaustion; corrected serverless routing — 31/10/2026

- Authorized staging credential/preflight worked. First real 1000×20 run aborted on 503 before completing the acceptance sample; no accepted p95 or exact partial count from that original runner.
- Read-only DB diagnostic returned EMAXCONNSESSION / session pool limit 15. Same restricted login on the project's transaction pooler passed a real SELECT. Vercel-only shared-pooler routing now uses 6543 without altering credentials, TLS or transaction-local role behavior. No migration/data change.
- Observed staging compute `iad1` with DB in `ap-southeast-1`; app-root Vercel configs target `sin1`. Runner now awaits in-flight work/stops new scheduling after failure and reports safe counts. No load retry until deployed, no provider/model call.
- Full suite **62 passed, 0 failed**; both production builds passed. Vercel region JSON parsed/asserted. No repeated load or loosened acceptance threshold.

| Changed file | Reason |
|---|---|
| `packages/auth/src/database.ts` | Use Supabase transaction pooling for Vercel shared-pooler session URLs. |
| `tests/database.test.mjs` | Verify credentials/TLS/local endpoints remain intact across connection routing cases. |
| `apps/staff/vercel.json` | Place Staff server functions beside the Singapore development DB. |
| `apps/storefront/vercel.json` | Place Storefront server functions beside the Singapore development DB. |
| `tools/check_finder_staging.mjs` | Stop scheduling on failure and retain a safe partial report. |
| `tests/finder-staging.test.mjs` | Verify bounded failure scheduling and honest report semantics. |
| `docs/development-plan.md` | Record actual failed load, diagnosed limit and verified fix scope. |
| `docs/build/build-log.md` | Record evidence, checks and changed-file reasons. |

### Entry 38: Staging 1000×20 API benchmark passed after pool/region fix — 31/10/2026

- Both deployments of `199e8c4d` succeeded. Actual Storefront header confirms `sin1`; preflight confirms 50 Published/current Finder. One full post-fix run: **1000/1000 HTTP 200, concurrency 20, p95 245.2015ms**, no failure; target <500ms passed.
- Read-only transaction-pooler role checks passed for catalogue Published-only visibility and subsequent auth role. Controlled nine-keyword staging suite passed, zero-result share 0, no nonpublic full-SKU leaks, correct scope/hard filters. No model request or data write.
- Saved aggregate JSON reports without credentials. Response-to-panel p95 and the other explicit staging/cross-module gates remain open; API performance pass is not full MFG-04 acceptance.

| Changed file | Reason |
|---|---|
| `tools/check_catalog_discovery_live.mjs` | Reuse the same controlled correctness suite on an explicitly configured protected HTTPS staging origin. |
| `docs/build/evidence/mfg04-finder-staging-20261031.json` | Save actual 1000×20 API latency/status evidence and its measurement limits. |
| `docs/build/evidence/mfg04-discovery-staging-20261031.json` | Save actual staged keyword/visibility/filter evidence. |
| `docs/development-plan.md` | Update acceptance with measured passes and the precise remaining gates. |
| `docs/build/build-log.md` | Record post-fix results and changed-file reasons. |

### Entry 39: Synthetic Customer provisioned; Preview origin fix awaiting Vercel verification — 31/10/2026

- Created one requested synthetic, active and verified Customer through existing runtime-role functions. Verified its password hash and flags in the same transaction. Credentials are delivered only to the owner, not repository files.
- Customer Preview login failed before password validation with `ORIGIN_DENIED` (403). Preview origin Config edit is blocked by Vercel email step-up; owner must enter that code directly. No config save/deployment yet. Preserve strict origin checks. No model call.

| Changed file | Reason |
|---|---|
| `docs/development-plan.md` | Track the concrete Customer login blocker and scoped configuration fix. |
| `docs/build/build-log.md` | Record provisioning checks, verification handoff and pending login evidence without credentials. |

### Entry 40: Customer Preview login restored by exact origin configuration — 31/10/2026

- After owner verification, replaced only Preview `STOREFRONT_ORIGIN` stale staging URL with the existing Storefront dev alias. Redeployed existing dev commit `199e8c4`: `ECQ5ZmMpXyZ9UAHaherk3ucRqwCv`, Ready. No code, Production variable, credential or permission change.
- Real protected Preview: login 200, Customer session 200, foreign Origin 403 `ORIGIN_DENIED`, logout 200 and revoked session 401. Zero AI executions.

| Changed file | Reason |
|---|---|
| `docs/development-plan.md` | Record resolved origin mismatch and scoped Preview acceptance. |
| `docs/build/build-log.md` | Record deployment identity and real login/session/security checks. |

- Browser login submit proceeded to the requested Catalog URL, but the in-app browser then reported `ERR_NAME_NOT_RESOLVED`; browser Catalog/session rendering was not verified. Independent HTTPS login/session/logout checks above passed. No browser security warning bypass attempted.

### Entry 41: R3 MFG-05 self-design foundation, UI and verification blockers — 31/10/2026

- Followed the owner's current instruction to stay on `dev`; preserved the existing MFG-04 discovery runner, evidence, plan/log edits and untracked generated Storefront AGENTS. Read baseline sources and compared S20/S25 mockups before changing code. No baseline spec/data edits, product snapshot writes, commit/push/deploy or repeated Finder benchmark.
- Added the self-design model and actual API implementations for Published product rules, ownership, safe private image uploads/reads, immutable save/retry, history/restore and Saved gallery. ProductOption/PrintMethod compatibility uses stored links, including canonical PrintSide rows. The self-save branch rejects assisted lineage/imports rather than relabelling them. Prepared an additive private schema/RLS/bucket migration and rollback SQL checks; it is **not applied**.
- S20 uses a dimensioned physical canvas with pointer and numeric editing, view-only zoom, preserved side drafts and recoverable errors; S25 provides owned Saved records and filters/pages. S21 solid removal is local/session-only with checkerboard review/apply/cancel/restore. No fake checkout, service request or try-on button. Six garment views explicitly state missing calibration. Full S20/S25/S21 acceptance remains open.
- Actual restricted-login TLS preflight succeeded and reported `schema_ready=false`, `role_ready=false`. CLI administrative access returned AccessTokenRequiredError and Supabase/n8n MCP are absent from this turn's inventory. Owner replied that they will reconnect Supabase MCP. No runtime privilege escalation or external schema change was attempted. The first sandbox network probe could not resolve the pooler; host-network preflight then established the actual schema state.
- Focused tests cover strict/finite input, mm bounds, every selected order size, method/material/side compatibility, image headers/full decode, retry replay/conflict, stale versions, foreign session/Origin/assets, private gallery reads and connected-background preservation. These use fake DB/Storage transport plus real image decoding; they are not SQL/RLS or Storage acceptance evidence.
- Both production builds passed with required normal Turbopack junction access; sandbox build failure was filesystem-related. Final regression results are recorded below. Existing exact Sharp 0.35.5 was declared for Storefront and referenced from the existing lock entry; no new library/version added. No account credential or personal data entered source/evidence.
- Final review moved ticket scanning and Safe metadata insertion into the design-save transaction; the old independently committing finish action now rejects. A new regression confirms stale rules cause no scan and commit failure rolls back both metadata/design operations. Final **77/77 npm tests passed**, including both production smoke checks; final Storefront build/type compilation and the unchanged Staff production build passed. SQL/RLS/advisors and real Storage remain unexecuted until administrative access returns.
- Final standalone `npm run typecheck` completed successfully for all three workspaces. Compared the S21-01 reference as well: side-by-side review, tolerance and explicit Apply/Cancel match the prepared solid subset; subject mode/full S21 and the three-condition acceptance remain open.
- Isolated production-build UI fixture, on loopback with fake pg transport and synthetic data only: fresh accessible-target wearer-left action produced X=190/Y=80/W=70/H=70 mm; zoom 100→200% preserved all four. Solid removal rendered the actual before/after, Apply retained coordinates and Restore original removed the processed state. Actual 360px viewport measured document width 345px, no horizontal page overflow. This verifies selected UI interactions only. A locator attempt unexpectedly removed the disposable artwork; repeated the check with fresh native accessibility targets, which succeeded. No actual Storage upload/save or AI provider execution was used for this evidence.
- Section 44 of the development plan maps **each FR-001–021, BR-001–012 and SC-001–006** to current evidence and missing work. S22/S23 need calibrated image surfaces/provider workflows; S24/S26/S29 require real request/notification/assignment boundaries; S30/MFG-06/09 must lock/revalidate and snapshot exact versions. No MFG-04/R2/R3 completion is inferred.

| Changed file | One-line reason |
|---|---|
| `.env.example` | Document an empty synthetic-email setting for the rollback-only live check. |
| `apps/storefront/package.json` | Declare the already-installed exact Sharp version used by artwork validation. |
| `package-lock.json` | Add that existing dependency to the Storefront workspace manifest entry. |
| `packages/domain/design/model.ts` | Centralize strict physical draft/options/size/shortcut validation and error contracts. |
| `packages/domain/design/background.ts` | Implement border-connected solid removal without changing original pixels. |
| `packages/domain/design/image-type.ts` | Check actual PNG/JPEG/WebP signatures before local preview decoding. |
| `packages/auth/src/security.ts` | Preserve only allowlisted workspace/gallery context through login/back navigation. |
| `packages/auth/src/storage.ts` | Allow bounded reads from the new private design-image bucket as well as product images. |
| `apps/storefront/src/lib/design-server.ts` | Implement session/owner-bound rule, save/retry/history and Saved gallery APIs. |
| `apps/storefront/src/lib/design-images.ts` | Implement owner-bound signed uploads, full scans and private no-store image delivery. |
| `apps/storefront/src/lib/design-upload.ts` | Share ticket/scanning logic so Safe asset metadata commits only with the design transaction. |
| `apps/storefront/src/app/api/designs/route.ts` | Expose authenticated gallery GET and immutable save POST. |
| `apps/storefront/src/app/api/designs/workspace/route.ts` | Expose the current Published workspace rules. |
| `apps/storefront/src/app/api/designs/[id]/route.ts` | Expose owner-only current/historical self-design reads. |
| `apps/storefront/src/app/api/designs/images/route.ts` | Sign authenticated pending uploads; registration/scanning commits through design Save. |
| `apps/storefront/src/app/api/designs/images/[id]/route.ts` | Expose only the requesting owner's safe artwork bytes. |
| `apps/storefront/src/app/designs/new/page.tsx` | Validate product/design identifiers and preserve the Customer login destination. |
| `apps/storefront/src/app/designs/new/workspace.tsx` | Connect S20 physical editing, explicit save, conflict recovery and history restoration. |
| `apps/storefront/src/app/designs/new/background-dialog.tsx` | Provide reversible, session-only solid-background review and application. |
| `apps/storefront/src/app/designs/page.tsx` | Gate the gallery route behind Customer sign-in. |
| `apps/storefront/src/app/designs/gallery.tsx` | Display real API-owned Saved cards, product filtering, pagination and edit/back context. |
| `apps/storefront/src/app/products/[id]/page.tsx` | Link a Published product to its real S20 route and originating discovery context. |
| `apps/storefront/src/app/layout.tsx` | Add the implemented My designs entry to the Storefront shell. |
| `apps/storefront/src/app/globals.css` | Style S20/S21/S25 in the shared navy/gold system and stack controls at 360px. |
| `supabase/migrations/20261031080509_design_self_save.sql` | Prepare additive owner RLS, immutable design persistence/retry and private Storage foundation. |
| `supabase/tests/design_self_save.sql` | Prepare rollback-only owner/foreign/draft/immutable/privilege checks for the real database. |
| `tests/design-model.test.mjs` | Exercise geometry/compatibility/shortcuts/removal/header and safe-return edge cases. |
| `tests/design-http.test.mjs` | Exercise authorization, immutable transaction contracts, retries, conflicts and gallery boundaries. |
| `tests/design-images.test.mjs` | Exercise full image decode and signed-ticket ownership before Safe metadata insertion. |
| `tests/fixtures/design-preview.mjs` | Isolate synthetic browser layout testing from every real database/provider. |
| `tests/scaffold.test.mjs` | Verify production guest redirects/API denial while keeping service routes unreleased. |
| `tools/check_design_live.mjs` | Add an actual schema preflight and bounded rollback-only self-save/history runner. |
| `docs/build/evidence/mfg05-solid-review-fixture-desktop.jpg` | Capture the local synthetic original/result checkerboard review. |
| `docs/build/evidence/mfg05-workspace-fixture-desktop.jpg` | Capture the final physical editor at actual 1280px with explicit calibration limits. |
| `docs/build/evidence/mfg05-workspace-fixture-360.jpg` | Capture the stacked editor at measured 360px/document 345px. |
| `docs/build/evidence/mfg05-gallery-fixture-360.jpg` | Capture the settled fixture-only Saved gallery at measured 360px/document 345px. |
| `docs/development-plan.md` | Record R3 source audit, all requirements, three-condition gaps and exact cross-module contracts. |
| `docs/build/build-log.md` | Record implementation, genuine versus fixture evidence and changed-file reasons. |

### Entry 42: R3 actual cloud persistence, request foundation and connected AI draft — 31/10/2026

- Owner authorized scoped R3/CI commit/push to existing `dev` and approved Vercel team access. Preserved unrelated MFG-04 changes, generated Storefront AGENTS, existing evidence and mixed development-plan/build-log edits. No baseline spec/data modifications, Production promotion, local app/test/build/ML execution or repeated Finder load run after the owner's online-only instruction.
- Applied three additive Supabase migrations on confirmed development project: `design_self_save`, `design_owner_policy_initplans`, `design_request_submission`. Actual rollback SQL suites passed. Security advisor: zero lints. Product snapshots still 54 products / 104 versions; design bucket private. Owner-policy EXPLAIN has a scalar InitPlan and customer index despite remaining performance-advisor initplan notices.
- Commits `29a7441e` / `55862c24` passed cloud CI; first run [41187623366](https://github.com/ankhanhwork/weavelink-project/actions/runs/41187623366) had 79 passing tests. Genuine Preview Customer journey saved and reopened Original v1 and processed v2 with distinct original FK, Safe User assets and identical 190/80/70/70 mm coordinates. Original v1 unchanged. Actual restored workspace measured 360px viewport / 345px document, with new Preview screenshots distinct from the historical local fixtures.
- `ab63db2e` adds S24, S26 request mode, Requested gallery, owner cancellation and SalesAdmin-only read triage. Cloud [41189414744](https://github.com/ankhanhwork/weavelink-project/actions/runs/41189414744): typecheck, both production builds and **85 tests passed, 0 failed**. Both Vercel projects Ready for that exact commit.
- Actual first synthetic request `77dc2761-ffc7-4ef2-9a84-4a648d7de296` created Submitted then Cancelled v2. SQL: fee null, no assignee, two events / two Admin notices, original requirements unchanged. Do not delete or present it as a manufacturing order. Preview found a date picker value/state mismatch; `4f20bae3` captured native FormData, `e3d6517a` fixed the form event type caught by cloud CI, and `ecb9490d` removed duplicate React date state so file-selection renders cannot revert the visible native value. The invalid two-day date is now rejected while requirements/date remain visible. Final valid-date/reference and phone proof are recorded after the corrected deployment settles.
- n8n MCP is connected. Gateway image edit coverage confirmed; created validated inactive [synthetic evaluation draft](https://group-2-new.app.n8n.cloud/workflow/Khw3r9WwLchgG7wQ) and local credential-free JSON/SDK. No AI execution, publication or app webhook. One edit, medium quality/high input fidelity, zero retry; payload retention/progress saving disabled, timeout 120s, callers disabled. Credit balance/free expiry and personal-photo binary retention are unverified; this is not complete S23 or subject segmentation.
- Automatic approval review rejected the Vercel fetch operation that would automatically create a 23-hour share link. No share link was created; ordinary authenticated Preview browsing succeeded without changing deployment protection.
- Final corrected S24 walkthrough passed: invalid two-day deadline rejected with entered requirements/date preserved; valid **2026-11-03** survived reference selection and persisted with one checked owned reference, no fee/assignment and one Admin notice. Actual 360px form/detail/Requested gallery had document width 345px. After owner sign-in, SalesAdmin triage showed the two real synthetic requests and committed notices 1/2; desktop 1280/1265 and phone 360/345. `974aad4c` cloud [41190419265](https://github.com/ankhanhwork/weavelink-project/actions/runs/41190419265) passed both builds/typecheck and **85/85 tests**; both exact-commit Vercel projects Ready. `e357cc87` adds visible API field errors and preserves Requested status filters; its final remote result is recorded below.
- Full R3 remains open: calibrated garment canvas/six views, subject segmentation, complete S23, assessed fees, service delivery/replies/approval and complete notification inbox/email. Missing MFG-08 verified Customer classification/current assignee and MFG-06/09 quote/order fee allocation remain explicit dependencies. No fake actions or complete-integration claim. Section 45 of the plan updates every FR and preserves the individual BR/SC audit from section 44.
- Final code commit **`e357cc87e8d74b6a1e44f9cb86371667e81b7a3d`**: cloud [41190638246](https://github.com/ankhanhwork/weavelink-project/actions/runs/41190638246) passed typecheck, both builds and **85 tests / 85 pass / 0 fail**. Exact-commit Storefront `dpl_58CwcA1q9hPY3VWs41BczbxWxpY1` and Staff `dpl_9FthtEUEpStUYayRudVmMt4TjDaM` Ready. Actual filtered Requested → S26 → Back retained status Submitted, product and page. Sanitized scope/results/remaining gaps are in `evidence/mfg05-cloud-20261031.json`; plan/log and image evidence remain local because those documentation files contain preserved unrelated edits. No complete R3 claim.

Changed files in this continuation (one reason per file; earlier unchanged self-design files remain listed in entry 41):

| File | Reason |
|---|---|
| `.github/workflows/ci.yml` | Run existing cloud checks on authorized dev pushes and manual dispatch. |
| `packages/domain/design/model.ts` | Validate distinct original lineage for processed artwork. |
| `apps/storefront/src/lib/design-server.ts` | Atomically save/reopen/check original and processed assets. |
| `apps/storefront/src/lib/design-upload.ts` | Scan/register up to five original/result pairs in the caller transaction. |
| `apps/storefront/src/app/designs/new/workspace.tsx` | Retain original upload/ticket lineage across save, reopen, restore and retry. |
| `supabase/migrations/20261031080509_design_self_save.sql` | Add the original-asset FK and owner constraints before first cloud application. |
| `supabase/migrations/20261031091415_design_owner_policy_initplans.sql` | Evaluate owner settings once and index asset ownership. |
| `supabase/tests/design_self_save.sql` | Check foreign original rejection and owned original/result acceptance. |
| `tests/design-http.test.mjs` | Cover original-lineage ownership and atomic registration failure. |
| `tests/design-model.test.mjs` | Check processed-original invariants and allowlisted Requested returns. |
| `packages/domain/design/request.ts` | Validate request fields/calendar dates and cancellation eligibility. |
| `supabase/migrations/20261031092540_design_request_submission.sql` | Add immutable requests/references, owner cancellation, durable notices and Admin reads. |
| `supabase/tests/design_request_submission.sql` | Verify real SQL/RLS, deadlines, immutable snapshots, replay locks and notice boundaries with rollback. |
| `apps/storefront/src/lib/design-requests.ts` | Implement transactional submission/read/list/cancel, idempotency and committed Admin notices. |
| `apps/storefront/src/app/api/design-requests/route.ts` | Expose the authenticated submission endpoint. |
| `apps/storefront/src/app/api/design-requests/[id]/route.ts` | Expose owned request detail. |
| `apps/storefront/src/app/api/design-requests/[id]/cancel/route.ts` | Expose confirmed, versioned owner cancellation. |
| `apps/storefront/src/app/api/designs/route.ts` | Route the Requested gallery to owned requests. |
| `apps/storefront/src/app/design-requests/new/page.tsx` | Preserve valid product context across Customer login for S24. |
| `apps/storefront/src/app/design-requests/new/request-form.tsx` | Render S24, bounded reference staging and retry-preserving native date submission. |
| `apps/storefront/src/app/design-requests/[id]/page.tsx` | Protect S26 request navigation and validated gallery return. |
| `apps/storefront/src/app/design-requests/[id]/request-detail.tsx` | Render immutable source/reference, no-fee status and confirmed eligible cancellation. |
| `apps/storefront/src/app/designs/gallery.tsx` | Add the actual Requested list and request-detail links. |
| `apps/storefront/src/app/products/[id]/page.tsx` | Link Published products to implemented S24. |
| `apps/storefront/src/app/globals.css` | Style service form/detail/reference layouts consistently through 360px. |
| `packages/auth/src/security.ts` | Allow only validated request and Requested-gallery return routes. |
| `apps/staff/src/lib/design-request-triage.ts` | Authorize current SalesAdmin and expose bounded read-only request/notice triage. |
| `apps/staff/src/app/api/admin/design-requests/route.ts` | Expose Admin-only triage reads. |
| `apps/staff/src/app/admin/design-requests/page.tsx` | Present the real triage page and explicit CRM dependency. |
| `apps/staff/src/app/admin/design-requests/request-triage.tsx` | Render authorized persisted requests and notices with pagination/retry. |
| `apps/staff/src/app/page.tsx` | Add the SalesAdmin entry to request triage. |
| `apps/staff/src/app/globals.css` | Keep triage readable on desktop and phone. |
| `tests/design-requests.test.mjs` | Cover dates, Unicode, ownership, notices/rollback, retry, cancel states and staff authorization. |
| `integrations/n8n/weavelink-mfg05-tryon.sdk.ts` | Store the connected-instance validated synthetic image-edit workflow source. |
| `integrations/n8n/weavelink-mfg05-tryon.json` | Export an inactive portable backup without credential references. |
| `integrations/n8n/MFG05.md` | Document execution prohibition, trial uncertainty and S23 retention/integration gates. |
| `docs/build/evidence/mfg05-preview-restored-v2-desktop.jpg` | Show actual cloud v2/original recovery in the desktop workspace. |
| `docs/build/evidence/mfg05-preview-restored-v2-360.jpg` | Show actual cloud workspace at measured 360px with no page overflow. |
| `docs/build/evidence/mfg05-preview-request-cancelled.jpg` | Show actual persisted request cancellation and unchanged original requirements. |
| `docs/build/evidence/mfg05-preview-request-form-desktop.jpg` | Compare real S24's product/fields/instructions split with its screen reference. |
| `docs/build/evidence/mfg05-preview-request-form-360.jpg` | Verify S24 field stacking and native date on a 360px viewport. |
| `docs/build/evidence/mfg05-preview-request-detail-360.jpg` | Show actual stored deadline/reference and no assessed fee in S26 request mode. |
| `docs/build/evidence/mfg05-preview-requested-gallery-360.jpg` | Show real owned Submitted/Cancelled requests under the Requested provenance tab. |
| `docs/build/evidence/mfg05-preview-admin-triage-desktop.jpg` | Show authorized real Admin request/notice reads at 1280px. |
| `docs/build/evidence/mfg05-preview-admin-triage-360.jpg` | Verify authorized triage stacks without phone page overflow. |
| `docs/build/evidence/mfg05-cloud-20261031.json` | Preserve sanitized exact-commit CI/deployment/DB/UI evidence and explicit remaining gaps. |
| `docs/development-plan.md` | Supersede connection blockers, record cloud evidence and audit all remaining MFG-05 requirements. |
| `docs/build/build-log.md` | Record checks, discovered date failure, correction, limitations and changed-file reasons. |

### Entry 43: Recipient-only S13 inbox and fresh target authorization — 31/10/2026

- Continued the independently buildable work found in the R3 audit. Read S13 text/mockup and canonical identity notification fields; reused shared auth/session/transaction helpers and both app shells. No new package, scheduler, worker, external message or baseline edit.
- Applied `20261031100211_design_notification_inbox.sql` on the confirmed development project. Rollback `supabase/tests/design_notification_inbox.sql` passed: current recipient only, prior mark-read timestamp preserved, content update denied, foreign Customer/changed Sales role cannot read targets, SalesAdmin cannot bypass recipient ownership, Data API has no access. Security advisor: zero lints.
- Committed/pushed scoped R3 code **`6a807cf3f1309061a23b139c97ba5f077bca310c`** under existing owner authorization. Remote [41191540488](https://github.com/ankhanhwork/weavelink-project/actions/runs/41191540488) passed typecheck, both builds and **97 tests, 97 pass, 0 fail**. Both exact-commit Vercel projects Ready. No local test/build/server or ML execution.
- Inbox shows real All/Unread counts, bounded pages, read state, secondary-email status and an empty state. Mark-read is recipient-bound/idempotent and has no business-state side effects. Opening uses a freshly reauthorized backend redirect; it never follows an arbitrary saved URL. Shared mobile shell styles keep the new Notifications entry from forcing header overflow. Close preserves validated originating route/filter context.
- Real browser acceptance/evidence follows below. Future service/CRM/order event producers and targets plus secondary email remain open; this is not full MFG-05 or R3 completion.

| File | Reason |
|---|---|
| `packages/auth/package.json` | Export the shared notification backend and UI without adding dependencies. |
| `packages/auth/src/notifications.ts` | Implement current-recipient reads, stable mark-read and fresh target authorization in both portals. |
| `packages/auth/src/notification-panel.tsx` | Render real All/Unread/paging/read/open/empty states with accessible controls. |
| `packages/auth/src/notification-panel.css` | Match the S13 right-panel layout and keep both authenticated mobile headers usable. |
| `packages/auth/src/account-menu.tsx` | Add an authenticated Notifications entry retaining its originating route and filters. |
| `packages/auth/src/security.ts` | Allow the exact notification route across login. |
| `apps/storefront/src/app/notifications/page.tsx` | Protect Customer inbox entry and validated close navigation. |
| `apps/storefront/src/app/api/notifications/route.ts` | Expose Customer list/mark endpoints through the shared implementation. |
| `apps/storefront/src/app/api/notifications/[id]/open/route.ts` | Reauthorize Customer targets before redirecting. |
| `apps/staff/src/app/notifications/page.tsx` | Protect Staff inbox entry and validated close navigation. |
| `apps/staff/src/app/api/notifications/route.ts` | Expose Staff list/mark endpoints through the shared implementation. |
| `apps/staff/src/app/api/notifications/[id]/open/route.ts` | Reauthorize current SalesAdmin request targets before redirecting. |
| `supabase/migrations/20261031100211_design_notification_inbox.sql` | Grant only recipient notice reads/read_at updates and role/owner request-target reads. |
| `supabase/tests/design_notification_inbox.sql` | Verify actual database isolation, read idempotence and target-role boundaries with rollback. |
| `tests/notifications.test.mjs` | Cover revoked/foreign sessions, filters, ownership, role changes, safe redirects and read-state mutation. |
| `docs/development-plan.md` | Record S13 scope, actual cloud checks and unchanged full-R3 gaps. |
| `docs/build/build-log.md` | Record the added independent slice and per-file reasons. |

### Entry 44: n8n Group B account migration — 03/11/2026; handover 05/11/2026

- **Authorization:** Owner reviewed the inventory/migration plan and approved transferring both existing workflow backups, publishing only Copilot, updating local/Vercel URLs and at most two live AI checks. Owner personally configured the new Header Auth credential and confirmed completion.
- **Delivery:** Published [Catalogue Copilot](https://group-b-1.app.n8n.cloud/workflow/H87g3ZAgJleI7mCd) and preserved [synthetic Try-on](https://group-b-1.app.n8n.cloud/workflow/fDPZ0Vw7dzRLqciy) as an inactive, unexecuted draft. Node and complete SDK validation passed for both; Gateway credentials were auto-assigned. Business logic/models and no-retry behavior remain unchanged; payload/progress saving is disabled.
- **Configuration:** Replaced the old account webhook in ignored local `.env` and Storefront's existing Vercel Preview/Production variables; generated a fresh secret without committing it. Temporarily capped attempts at 2 for verification, then restored the previous operating cap 5. Two attempted calls used that endpoint's budget, leaving three at the time of verification unless later traffic consumes them.
- **Evidence:** Missing/wrong webhook secrets each returned 403. Two actual Preview provider requests passed: comparison 200, two products/16 evidence references; Member advisory 200, four candidates/16 evidence references. Guest advisory 401; synthetic Member login/logout 200. Nine focused Copilot tests, portable-backup safety assertions, script syntax and whitespace checks passed. No image generation, automatic retry, schema migration or seed change.
- **Hosting:** Redeployed the existing `dev` commit `fae4a851c046cedd810adbd770791ab4ead27063`. Final deployment `dpl_EGDabz6qjGz3AcGd85vxTJ2VQDPn` is Ready, rechecked on 05/11. Production variables are migrated, but no Production release was made: its inspected prior deployment was already Error on older scaffold code. Staff/email remain unchanged. Kept the existing mixed checkout intact; no branch reset, commit or push.
- **Limits:** Credit balance/expiry and exhaustive AI semantic quality are unverified. The two-call evidence belongs to 03/11, not a new run on 05/11. Execution history is intentionally not retained. Full MFG-04/MFG-05 and a functioning Production release remain separate work.

| Changed file | Reason |
|---|---|
| `.env` (ignored) | Point local Copilot to the new webhook with the matching rotated secret and restored budget 5. |
| `tools/check_catalog_services_live.mjs` | Replace the test's old-account origin guard with the new n8n origin. |
| `integrations/n8n/weavelink-mfg04-copilot.json` | Preserve disabled execution-progress saving in the credential-free inactive backup. |
| `integrations/n8n/README.md` | Record current workflow/link, authentication, two-call evidence and hosting limits. |
| `integrations/n8n/MFG05.md` | Point to the migrated inactive synthetic draft and record validation/no execution. |
| `integrations/mfg04-setup.vi.md` | Update setup links, current migration state and budget instructions. |
| `docs/development-plan.md` | Record migrated configuration, validation, deployments and remaining scope. |
| `docs/build/build-log.md` | Preserve migration authorization/evidence and this per-file change ledger. |

### Entry 45: Fresh n8n integration checks and account-switch runbook — 05/11/2026

- **Scope:** Owner requested a retest and one reusable step-by-step Markdown file. Existing mixed changes were preserved; no runtime/configuration change, commit or push.
- **Actual checks:** Preview catalog 200, absent/wrong webhook secrets 403/403, Guest question/advisory 401, duplicate product IDs 422. Two new provider attempts: comparison 200 (two products, 18 evidence references), Member advisory 200 (four candidates, 10 evidence references). Synthetic login/logout both 200. Technical follow-up returned stored High/Medium material facts without model use. No retry or Try-on execution.
- **Other validation:** Nine focused Copilot tests passed; n8n metadata confirms Copilot active/Header Auth configured and Try-on inactive/caller none. The current limit remains 5; four attempts in total were used by this chat at the new endpoint, leaving at most one if no other traffic consumed it. No quota reset or increase.
- **Delivery:** Added the Vietnamese runbook with export/import, credentials, models, local/Vercel configuration, publication/redeploy, optional MCP connection, bounded tests and troubleshooting/rollback. Checked relevant official documentation and installed CLI help. Retest is API-level application-to-provider evidence; browser UI, Production and generated Try-on output remain untested.

| Changed file | Reason |
|---|---|
| `integrations/n8n/account-migration.vi.md` | Provide the requested reusable account-switch procedure and fresh test results. |
| `integrations/n8n/README.md` | Link the runbook from the integration entry point. |
| `docs/development-plan.md` | Record current retest evidence, consumed budget and limits. |
| `docs/build/build-log.md` | Record verification and this per-file change ledger. |

### Entry 46: Codex-oriented migration runbook and required local workflow JSON — 05/11/2026

- **Request:** Owner clarified that future Codex sessions will read the runbook after a destination MCP is connected, and explicitly requested a repository rule requiring local workflow JSON.
- **Changes:** Replaced manual UI-first instructions with an agent execution sequence: discover tools and destination, resume existing work, validate/migrate without changing business behavior, synchronize credentials/configuration within authorization, verify bounded attempts, read back and sanitize portable JSON, then record a checkpoint. Historical account/quota data is marked stale until reverified.
- **Backup rule:** `AGENTS.md` requires synchronized JSON under `integrations/n8n/` for every created/modified workflow before reporting completion, preserving graph/parameters/settings while excluding credential bindings, secrets, pin/execution/personal data and keeping the portable copy inactive. Existing SDK stays aligned when applicable.
- **Validation:** Checked Markdown local links/code fences, the AGENTS runbook path, rule wording and diff whitespace. No runtime tests or provider calls were needed for documentation-only changes.

| Changed file | Reason |
|---|---|
| `AGENTS.md` | Require portable local JSON and direct future migration sessions to the runbook. |
| `integrations/n8n/account-migration.vi.md` | Make migration executable and resumable by Codex after destination MCP connection. |
| `integrations/n8n/README.md` | Identify the document as the Codex execution entry point and link historical evidence. |
| `docs/development-plan.md` | Record the owner-approved workflow-backup convention and documentation scope. |
| `docs/build/build-log.md` | Record the requested changes and documentation validation. |

### Entry 47: Approved polo prototype integration and remaining R3 gates — 05/11/2026

- **Owner handoff:** approved prototype located on `ankhanh/polo-design-demo`; inspected commit `754e79637a5b972967268fd0e0919226a80d3e07` through Git without switching `dev`, reading prototype secrets or executing its local server/ML/AI.
- **Changes:** version-bound S20 photograph/physical coordinates; six deterministic S22 views; three deterministic S23 presets; current Published-rule revalidation and ephemeral preview UUID; genuine private-artwork gallery thumbnails and allowlisted status controls/context; bounded template/image reads, 512px preview bitmaps, deferred offscreen gallery reads, disposal and explicit retry. Reused approved numeric grids, alpha-safe raster and fabric light. Unsupported blend/other product appearance is explicit, not borrowed.
- **Real data:** saved synthetic cotton v3 through the actual Preview. SQL confirms v1/v2, original/processed asset IDs, side and 190/80/70/70 mm remain unchanged. Product/version counts remain 54/104. No order, assessment, assignment, fee acceptance or AI image was created.
- **Validation:** remote CI 41944580738 passed 115 tests and both app builds/typechecks; 41945688432 passed 117 tests. Final commit `205c6c853f4606e6bc787fb17f67b2eb59a45c98` passed CI 41949624100 with 118/118 tests, both builds/typechecks, and both exact-commit Previews Ready; browser readback is recorded in section 48 and the sanitized JSON. Desktop/360px Preview comparisons use the real saved design and private image endpoint; viewport/document 360/345. A real transient image-read timeout retained the draft and offered explicit Retry; subsequent fixes avoid public/private read waterfalls and unnecessary decode disposal between modes.
- **Dependencies:** full S21 subject segmentation, S23 personal AI/retention/quotas/authorized evaluation; MFG-08 audited linkage/classification/assignment and assessed S26/S29 collaboration; MFG-06/09 immutable order/fee consumer; owner-deferred secondary email. No fake provider/checkout/collaboration control or full R3/MFG-04/R2 completion claim.
- **Preservation:** no baseline spec/data edit, local app/test/build/AI execution, Finder load rerun or Production promotion. Existing mixed docs/rules, n8n migration and unrelated MFG-04 edits remain outside the scoped R3 code commits. No n8n workflow was changed or executed in this continuation.

| Changed file | Reason |
|---|---|
| `apps/storefront/public/design-templates/polo-demo-v1/people.png` | Reuse the exact approved synthetic male/female/child sheet. |
| `apps/storefront/public/design-templates/polo-demo-v1/polo-views.png` | Reuse the exact approved six-view synthetic polo sheet. |
| `apps/storefront/src/app/designs/gallery.tsx` | Render real owned photographic cards and preserve product/status/page context. |
| `apps/storefront/src/app/designs/new/background-dialog.tsx` | Abort disposed review reads and reject late cancelled PNG results. |
| `apps/storefront/src/app/designs/new/page.tsx` | Resolve allowlisted S22/S23 modes through authenticated navigation. |
| `apps/storefront/src/app/designs/new/photo-preview.tsx` | Render current-draft six-angle/person canvases with bounded transient image reads. |
| `apps/storefront/src/app/designs/new/workspace.tsx` | Bind the physical editor to calibrated photos and revalidate preview rules/UUIDs. |
| `apps/storefront/src/app/globals.css` | Match desktop thumbnail/large-image layout and scroll choices at phone widths. |
| `apps/storefront/src/lib/design-preview/render.js` | Adapt approved perspective, masks, colour and fabric-light rendering without demo server paths. |
| `apps/storefront/src/lib/design-requests.ts` | Reuse the status allowlist for owned Requested filtering. |
| `apps/storefront/src/lib/design-server.ts` | Include owned exact-version placements in bounded gallery reads. |
| `packages/auth/src/security.ts` | Allow only documented preview modes in safe return URLs. |
| `packages/domain/design/calibration.ts` | Bind photographic support to exact product/version/surface and prepared options. |
| `packages/domain/design/geometry.js` | Reuse approved homography, inverse mapping and authored mesh interpolation. |
| `packages/domain/design/print-surface.js` | Reuse alpha-safe rasterization and bounded garment-light transfer. |
| `packages/domain/design/request.ts` | Share request-status choices between UI and backend validation. |
| `tests/design-calibration.test.mjs` | Check cross-version/option/origin rejection, safe modes and original image blob hashes. |
| `tests/design-geometry.test.mjs` | Check six-view round trips, angle landmarks and non-folding meshes. |
| `tests/design-print-surface.test.mjs` | Check alpha edges, shared-triangle seams, clipping and fabric light. |
| `tests/design-requests.test.mjs` | Reject invalid/duplicate status filters while retaining readable terminal history. |
| `tests/design-template-loading.test.mjs` | Check lazy/deduplicated template reads, explicit retry, timeout disposal and full-resolution bitmap cleanup. |
| `docs/development-plan.md` | Record source mapping, acceptance evidence and individual FR/BR/SC gaps in section 48. |
| `docs/build/build-log.md` | Record implementation, cloud verification and this changed-file ledger. |
| `docs/build/evidence/mfg05-calibration-cloud-20261105.json` | Keep sanitized exact-commit cloud evidence and remaining dependencies. |
| `docs/build/evidence/mfg05-notifications-customer-empty-desktop.jpg` | Record the real empty Customer inbox and preserved Requested close target. |
| `docs/build/evidence/mfg05-calibrated-editor-desktop.jpg` | Record the named actual Preview canvas/gallery/preset state; no fixture or personal photo. |
| `docs/build/evidence/mfg05-calibrated-gallery-desktop.jpg` | Record the named actual Preview canvas/gallery/preset state; no fixture or personal photo. |
| `docs/build/evidence/mfg05-calibrated-left-desktop.jpg` | Record the named actual Preview canvas/gallery/preset state; no fixture or personal photo. |
| `docs/build/evidence/mfg05-calibrated-mockups-360.jpg` | Record the named actual Preview canvas/gallery/preset state; no fixture or personal photo. |
| `docs/build/evidence/mfg05-calibrated-preset-female-desktop.jpg` | Record the named actual Preview canvas/gallery/preset state; no fixture or personal photo. |
| `docs/build/evidence/mfg05-calibrated-presets-360.jpg` | Record the named actual Preview canvas/gallery/preset state; no fixture or personal photo. |
| `docs/build/evidence/mfg05-calibrated-right-desktop.jpg` | Record the named actual Preview canvas/gallery/preset state; no fixture or personal photo. |
| `packages/auth/src/account-menu.tsx` | Refresh notification origin at activation after in-page mode/filter URL changes. |
| `docs/build/evidence/mfg05-calibrated-back-360.jpg` | Record the named actual Preview interaction or responsive state with synthetic data. |
| `docs/build/evidence/mfg05-calibrated-centre-navy-360.jpg` | Record the named actual Preview interaction or responsive state with synthetic data. |
| `docs/build/evidence/mfg05-calibrated-editor-360.jpg` | Record the named actual Preview interaction or responsive state with synthetic data. |
| `docs/build/evidence/mfg05-calibrated-request-filter-360.jpg` | Record the named actual Preview interaction or responsive state with synthetic data. |
| `docs/build/evidence/mfg05-calibrated-review-cancel-360.jpg` | Record the named actual Preview interaction or responsive state with synthetic data. |
| `docs/build/evidence/mfg05-calibrated-notification-origin-360.jpg` | Record the named actual Preview state with synthetic data. |
| `docs/build/evidence/mfg05-calibrated-gallery-360.jpg` | Record the named actual Preview state with synthetic data. |

### Entry 48: Assessment input contract and conditional synthetic AI authorization — 05/11/2026

- Owner authorized at most one synthetic Try-on run only after verifying sufficient free credit. No inference executed; MCP coverage alone does not meet the condition. Current n8n web sign-in is pending owner action. Workflow remains unchanged/inactive.
- Supabase read-only table inventory confirms missing MFG-08 consultations/assignment/classification foundation. Read canonical MFG-08 schema and S27/S29 before extending the service path; no fabricated ownership/classification.
- Commit 6f45351d: cloud CI 41950866027 passed both builds/typechecks and 120/120 tests. Assessment contract only; no service transaction, API or UI completion claimed.

| Changed file | Reason |
|---|---|
| `packages/domain/design/assessment.ts` | Validate distinct assessment/review/reject inputs, exact fee rules and expected version without accepting client authority. |
| `tests/design-assessment.test.mjs` | Exercise Unicode/fee/version boundaries and rejection of forged authority/mixed actions. |
| `docs/development-plan.md` | Record conditional execution authorization, real CRM dependency inventory and current cloud evidence. |
| `docs/build/build-log.md` | Record this slice and its per-file ledger. |

### Entry 49. Bounded synthetic Try-on test — 05/11/2026

One authorized n8n test returned success as execution 6 with the image edit node unpinned. The trial UI displayed $1.96 Gateway credit before and after. Execution output could not be read back with payload saving disabled. Visual fidelity and per-request provider usage remain unverified. No repeat attempt was made.

| Changed file | Reason |
|---|---|
| `integrations/n8n/weavelink-mfg05-tryon.json` | Synchronize the inactive Gateway-listed Sunburst graph and settings without credential or test payload data. |
| `integrations/n8n/weavelink-mfg05-tryon.sdk.ts` | Match the current model and remove the legacy fidelity parameter. |
| `integrations/n8n/MFG05.md` | Record the real test result and evidence limits. |
| `docs/build/evidence/mfg05-tryon-person-preview.jpg` | Capture the synthetic White polo person input from Preview. |
| `docs/build/evidence/mfg05-tryon-garment-preview.jpg` | Capture the synthetic Navy polo front reference from Preview. |
| `docs/development-plan.md` | Update the R3 acceptance boundary after execution 6. |
| `docs/build/build-log.md` | Keep the test evidence and changed-file ledger. |

## 3. Spec issues found while building

Every gap the build uncovers goes back to `docs/spec/` as an open question or a spec change. It
is never fixed silently in code.

| # | Found at (step, entry) | Issue | Where it went in the spec | Status |
|---|---|---|---|---|
| | | | | |

## 4. Agent mistakes worth remembering

Short notes for the team and for Session 10 (debugging and code review): what the agent got
wrong, how you noticed, and what you changed in the prompt, `AGENTS.md` or the constitution so it
does not happen again.

| Entry | What went wrong | How it was caught | Prevention |
|---|---|---|---|
| | | | |

### Entry 50. R3 cloud Storage write-once verification — 05/11/2026

- Tested a single fresh synthetic JPEG on Supabase cloud Storage using the sign request used by MFG-05. Sign 200, initial PUT 200, modified same-length replay with `x-upsert: true` 400, private read 200 with original SHA-256, public read 400. SQL confirmed a private bucket, one unregistered staging object for the probe and three existing design versions.
- Preview demo login returned 401. Storage behavior was verified directly. Authenticated application upload/read and staging cleanup remain open. CRM tables for consultations and current customer assignments were still absent. n8n Gateway discovery found image editing but no dedicated segmentation operation. No further AI execution or local application execution was performed.
- Changed files: `docs/development-plan.md` updates FR-003 and related gates. `docs/build/build-log.md` records probe results and scope.

### Entry 51. R3 synthetic Try-on output verified — 05/11/2026

- n8n MCP execution 7 succeeded with one PNG, 1024 × 1536 and 1,940,523 bytes, from the two existing synthetic Preview fixtures. The navy polo and approximate chest artwork placement are visible. Exact crop, scale and print detail vary.
- Verified USD 1.93 trial credit before and USD 1.91 after refresh. Temporarily enabled successful/manual execution retention to read this synthetic output, then restored the exact pre-test graph and settings. The workflow remains inactive. The synthetic execution may still appear in history.
- Changed files: `docs/development-plan.md` records the visual evidence and limits. `docs/build/build-log.md` records execution and configuration verification. `integrations/n8n/MFG05.md` records the rerun and retention handling.

### Entry 52. R3 n8n negative cases — 05/11/2026

- n8n MCP returned the expected validation errors for missing authorization (8), out-of-scope input (9) and invalid PNG bytes (10). All three stopped at the input guard. No provider call or local application run was needed. The inactive workflow graph and configuration were not edited.
- Changed files: `docs/development-plan.md` adds the verification and remaining acceptance gates. `docs/build/build-log.md` records the cloud execution IDs and expected failures.

### Entry 53. R3 restore original upload-state fix — 05/11/2026

- Pushed only S21 workspace code in `557c9136`. GitHub Actions 41976178612 passed. Authenticated Vercel Preview on that commit passed solid removal, Apply and Restore original against the synthetic v3 without saving. Geometry stayed 190/80/70/70 mm and the restored artwork used a private reference.
- Changed files: `apps/storefront/src/app/designs/new/workspace.tsx` restores original artwork state without retaining processed fields and releases superseded object URLs. `docs/development-plan.md` records acceptance and dependencies. `docs/build/build-log.md` records CI and Preview evidence.

### Entry 54. R3 S21 saved artwork route — 05/11/2026

- Pushed `49e7757b` to dev. GitHub Actions 41978431808 passed and Vercel resolved dev to that commit. Browser navigation timed out on the deep link. The deployment protection fetch was rejected because it may grant temporary access. Desktop deep-link behavior remains unverified.
- Changed files: `apps/storefront/src/app/designs/new/page.tsx` validates and preserves the modal query. `apps/storefront/src/app/designs/new/workspace.tsx` selects only a matching placement from the authorized design and clears the modal query when closed. `docs/development-plan.md` tracks acceptance. `docs/build/build-log.md` records CI, Preview and the verification limit.

### Entry 55. R3 S21 sign-in return and desktop verification — 05/11/2026

- `cc0ec4e7` passed GitHub Actions 41979376370. On the matching Vercel Preview, an owned v3 asset link opened S21, Cancel cleared the query, and an unrelated UUID returned a safe message. No design was saved.
- Changed files: `packages/auth/src/security.ts` allows only valid S21 return links. `tests/design-model.test.mjs` adds regression coverage. `docs/development-plan.md` records acceptance and the external segmentation dependency. `docs/build/build-log.md` records CI and desktop results.

### Entry 56. R3 handoff for merge and roadmap continuation — 06/11/2026

- R3 is explicitly left **open**. The code commits through `cc0ec4e7` are already pushed to `dev`; owner will merge the branch to `main` before creating later R branches. Later R work must branch from updated `main`. Starting R3 does not complete MFG-04 or R2.
- Handoff records the remaining S21 provider, S23 personal-data controls, MFG-08 collaboration, MFG-06/09 order handoff, Storage staging cleanup and owner-deferred email gates. The owner reported remove.bg's notice that its standalone service ends on 01/12/2026 at 09:00 CET. No new remove.bg integration should be started.
- Changed files: `docs/development-plan.md` is the authoritative R3 handoff and dependency checklist. `docs/build/build-log.md` records the handoff point. Existing unrelated workspace changes remain uncommitted.

### Entry 58: R4–R8 preflight and MFG-06/07 domain foundation — 06/11/2026

- Audited the approved MFG-06–11 specifications, linked screen specs/mockups, PRD priorities, data models, current migrations and the §57 dependency handoff. R3 is open and runtime order/payment, CRM, contract, production and analytics services are absent. R4–R8 therefore cannot be accepted as a single completed slice.
- Added isolated pure domain rules for the canonical order progression, explicit evidence gates, MVP pre-deposit cancellation and integer-VND deposit/balance calculations. No caller currently exists: database persistence, authorization, idempotency, HTTP endpoints, S30–S40 UI and provider integration remain unimplemented. No false checkout buttons or demo order data were added.
- Verification: `npm test` **124/124 passed**; `npm run typecheck` passed; `npm run build` passed for both applications. No browser/staging/UAT or cloud migration was run. **0 n8n executions** in this task.
- No n8n workflow, spec, canonical data or credential changed. No branch switch, commit, push, deploy or live payment was performed. Current dirty `dev` checkout and its pre-existing changes were preserved.

| Changed file | Reason |
|---|---|
| `packages/domain/orders/model.ts` | Add the smallest testable MFG-06/07 state gates and authoritative amount calculations. |
| `tests/order-domain.test.mjs` | Cover skipped gates, MVP cancellation and exact/invalid VND boundaries. |
| `docs/development-plan.md` | Record R4–R8 entry status, evidence, remaining dependencies and next order. |
| `docs/build/build-log.md` | Preserve the scope and verification ledger for this local slice. |

### Entry 59: R4 implementation continuation — 06/11/2026

- Added local MFG-06 order schema/API and storefront S30/S34 starter UI. Create order reads current owned design and current published catalog; server enforces MOQ/capacity/tiers/surcharges and snapshots integer totals. Customer actions include digital approval, pre-deposit cancellation, sample approval and receipt only after stored delivery evidence. Payment attempts are internal simulation only and require a signed contract; no VNPay integration is present.
- Database-backed verification could not run: `DATABASE_URL` is absent and `npx supabase migration list` returns `ProjectRefNotLinkedError`. Migration has not been applied. No claim of end-to-end checkout completion; MFG-09 PDF/signing, staff screens/actions and notification integration are still required before deposits can be used. R5–R8 remain unimplemented.
- Checks: `npm run typecheck` passed; `npm test` passed 124/124. `npm run build` passed for Staff and Storefront after correcting the order page import path. No n8n executions (0/30), no credential changes and no deploy.

| Changed file | Reason |
|---|---|
| `supabase/migrations/20261106161618_mfg06_order_payment_core.sql` | Add local MFG-06 owner-scoped schema and restricted role; pending DB verification/application. |
| `packages/auth/src/database.ts`, `packages/auth/package.json` | Reuse shared pool with a dedicated restricted orders role. |
| `apps/storefront/src/lib/orders.ts`, `apps/storefront/src/app/api/orders/` | Add authenticated owner-scoped order reads/creation/actions and server-calculated pricing. |
| `apps/storefront/src/app/orders/`, `apps/storefront/src/app/designs/gallery.tsx`, `apps/storefront/src/app/layout.tsx`, `apps/storefront/src/app/globals.css` | Add S30/S34 entry UI, saved-design checkout link, order navigation and matching responsive styling. |
| `docs/development-plan.md` | Record demo-payment choice, evidence and remaining gates without editing approved requirements. |
| `docs/build/build-log.md` | Record local implementation and validation limits. |

### Entry 60: R4 continuation, Supabase verification and S37 staff detail — 07/11/2026

- Corrected the previous checkpoint: the owner’s Supabase connection is active. MCP confirms the four MFG-06 migrations are applied as `20261107005429`, `20261107005935`, `20261107010437`, `20261107010958`; local migration filenames now use those same versions. Read-only table inspection confirms order, quote, contract, payment and event tables exist, and the order tables have RLS. Prior rollback-only role tests confirmed isolated insert/read behavior; no order rows were created. Security advisor returned no lint rows but table inspection raised its critical `order_number_counters` RLS advisory (see plan §60); remediation was not auto-applied.
- Implemented the missing Staff order-detail route/view and API required by S37; fixed S36 order rows to carry delivery evidence, so receipt-on-behalf actions can appear after proof is recorded. Staff actions use expected order version and Sales Admin authorization. Contract generation now writes its lifecycle event in the same request transaction.
- Server quote creation and final quote consumption now both revalidate saved print geometry against every positively selected size. A design that does not fit all selected sizes is rejected before order creation.
- Digital and sample approval recheck the current owned design and Published product versions; stale snapshots fail closed. Pure domain tests cover valid and stale cases.
- Demo payment remains a local classroom simulation. No VNPay, provider credentials or n8n executions were used. No deploy, commit, push or sample/order data creation was performed.
- Verification: final `npm run typecheck` passed for every workspace; `npm test` **125/125 passed**; both Staff and Storefront production builds passed and list the added order-detail routes; `git diff --check` passed. No browser/UAT acceptance was performed.

| Changed file | Reason |
|---|---|
| `apps/staff/src/app/api/admin/orders/[id]/route.ts` | Add authenticated S37 detail API. |
| `apps/staff/src/app/admin/orders/[id]/page.tsx`, `detail.tsx` | Add S37 staff order snapshot, activity, contract/payment panels and gated actions. |
| `apps/staff/src/lib/order-operations.ts`, `apps/staff/src/app/admin/orders/orders.tsx` | Return delivery evidence, read staff detail and record contract-generation event. |
| `apps/storefront/src/lib/orders.ts` | Recheck physical artwork fit for all sizes in quote and submission transactions. |
| `packages/domain/orders/model.ts`, `tests/order-domain.test.mjs` | Test current design/product snapshot gates before customer approvals. |
| `supabase/migrations/20261107005429_mfg06_order_payment_core.sql`, `20261107005935_mfg06_staff_contract_demo.sql`, `20261107010437_mfg06_server_quotes.sql`, `20261107010958_mfg06_quote_pricing_defaults.sql` | Match applied Supabase migration history. |
| `docs/development-plan.md`, `docs/build/build-log.md` | Correct stale connection claims and retain R4 evidence, open Musts and security advisory. |

### Entry 61: R4 order flow implementation and Supabase migration — 07/11/2026

- Applied `20261107020938_mfg06_r4_completion` to the connected Supabase project after correcting a SELECT-policy syntax issue; the failed first apply rolled back. Cloud verification found the expected new tables/columns and RLS, private `contracts` PDF bucket, Security advisor with no lint rows, and zero order rows. No cloud test order or personal data was created.
- Completed customer sample-revision cycle with retained order snapshots and a new quote that requires an updated saved design; staff sample cycle/dispatch, date estimates, delivery evidence, seven-day balance deadline and zero-balance completion; contract PDF render/hash/private upload/short-lived authorized downloads; order outbox notifications and owner/role-checked S13 links.
- The owner-selected payment remains an in-app classroom simulation, without VNPay provider calls or credentials. No n8n runs were used.
- `npm run typecheck` passed; `npm test` passed 130/130; both production builds passed; `git diff --check` passed. User-facing authenticated screenshot/UAT remains outstanding. Assigned-Sales read-only visibility is also pending a verified MFG-08 assignment relation; enabling it without that ownership source would expose unassigned orders.
- Supabase Security advisor reports no lint rows. Performance advisor still includes informational unindexed-FK and RLS-initplan findings; this migration did not attempt unrelated existing database tuning. No deploy, commit or push was made. Existing dirty workspace changes were preserved.

| Changed file | Reason |
|---|---|
| `supabase/migrations/20261107020938_mfg06_r4_completion.sql` | Apply R4 sample, quote, contract, delivery and scoped notification schema/policies. |
| `apps/storefront/src/lib/orders.ts`, `apps/storefront/src/app/orders/` | Add customer sample revision and PDF review/download flow. |
| `apps/staff/src/lib/order-operations.ts`, `apps/staff/src/lib/contract-pdf.ts`, `apps/staff/src/app/admin/orders/` | Add staff sample lifecycle, fulfillment estimates/evidence and generated private PDF contract. |
| `packages/auth/src/storage.ts`, `packages/auth/src/notifications.ts`, `packages/domain/orders/events.ts` | Add private contract object access and durable owner-scoped event notices. |
| `tests/contract-pdf.test.mjs`, `tests/storage.test.mjs`, `tests/notifications.test.mjs` | Cover PDF validity, Storage key/signed URL controls, and notification route ownership. |
| `apps/staff/package.json`, `apps/staff/next.config.mjs`, `package-lock.json` | Bundle fixed PDF fonts and exact PDF dependencies into the server build. |
| `docs/development-plan.md`, `docs/build/build-log.md` | Record live schema application, results and outstanding R4 acceptance constraints. |
- S40 now has its own `/orders/{id}/payment` screen with the order summary, due amount, attempt history and explicitly simulated classroom payment controls; S35 links pending attempts to this screen. The first follow-up typecheck caught an incorrect relative import, corrected before final verification.
- Final after S40: `npm run typecheck` passed; `npm test` 130/130; `npm run build` built both apps and listed `/orders/[id]/payment`; `git diff --check` passed. The standalone command `npm run build:storefront` is not defined; the workspace `npm run build` is the verified command.

### Entry 62: Owner-supplied deployment URLs — 07/11/2026

- Recorded the Storefront and Staff production domains and owner-supplied deployment URLs in the development plan for future browser/UAT entry. Opened Storefront production; page loaded, but catalog reports temporarily unavailable. No login or data mutation performed.

| Changed file | Reason |
|---|---|
| `docs/development-plan.md` | Store current Storefront and Staff entry URLs in the operational plan. |
| `docs/build/build-log.md` | Record URL provenance and observed initial page state. |

## R4 checkout placement fix — 2026-11-07

- Fixed quote creation and quote consumption to read artwork placements from `app_private.design_placements` for the exact current `design_version_id`. `configuration_json` intentionally holds option selections only. Geometry checks and per-side print surcharges now use the normalized placement rows, preserving version-scoped saved artwork.
- Verification: `npm run typecheck` passed, `npm test` passed 130/130, both workspace production builds passed, and `git diff --check` passed. Browser UAT on the owner’s saved design remains to be repeated against the new Preview deployment.

| Changed file | Reason |
|---|---|
| `apps/storefront/src/lib/orders.ts` | Fix normalized placement reads for quote geometry, print-side pricing and final quote revalidation. |
| `docs/development-plan.md`, `docs/build/build-log.md` | Record diagnosis, fix and verification evidence. |

### Entry 63: R4 quote option lookup correction — 07/11/2026

- Preview UAT of the saved v4 design surfaced a second schema/code mismatch after normalized placements were fixed: `configuration_json.print_method` stores the method UUID, while supported methods are related through `product_options.print_method_id`; print methods have no separate option surcharge. Quote and final order validation now verify that method relationship and apply only the configured material and actual print-side surcharges.
- Verification: `npm run typecheck` passed, `npm test` passed 130/130, Storefront and Staff builds passed, and `git diff --check` passed. Authenticated browser UAT is being retried against the deployment for this commit.

| Changed file | Reason |
|---|---|
| `apps/storefront/src/lib/orders.ts` | Resolve the saved print-method UUID through its linked product options and calculate the quote with valid side surcharges. |
| `docs/development-plan.md`, `docs/build/build-log.md` | Record the additional UAT finding and verification. |

### Entry 64: R4 quote submission SQL correction — 07/11/2026

- Authenticated UAT on the `dev` Preview reached quote review for the saved v4 design: 10 size-M units, merchandise 1,750,000 VND, shipping 30,000 VND, total 1,780,000 VND. Submitting the quote returned the safe `ORDER_UNAVAILABLE` response. Supabase Postgres logs pinpointed the final quote-consumption SQL syntax error: two JSON aggregation subqueries lacked their closing aggregate parenthesis. Corrected both in `apps/storefront/src/lib/orders.ts`.
- Verification after correction: `npm run typecheck` passed, `npm test` passed 130/130, both production builds passed, and `git diff --check` passed. The app fix is ready for deploy and browser UAT retry.

| Changed file | Reason |
|---|---|
| `apps/storefront/src/lib/orders.ts` | Correct quote-consumption SQL so an accepted quote can pass through final order snapshot validation. |
| `docs/development-plan.md`, `docs/build/build-log.md` | Record the live failure, Supabase log evidence and verification. |

### Entry 65: R4 order submission product-name field — 07/11/2026

- After correcting the aggregation syntax, Supabase logs identified the next submission-query mismatch: product display name belongs to `product_versions`, not `products`. The query now selects `pv.name` consistently with the quote path. No order row was created by the failed request.
- Verification: typecheck passed, tests 130/130 passed, both app builds passed and `git diff --check` passed. Awaiting the `dev` Preview build for final submission retry.

| Changed file | Reason |
|---|---|
| `apps/storefront/src/lib/orders.ts` | Read the product name from its authoritative version row during quote consumption. |
| `docs/development-plan.md`, `docs/build/build-log.md` | Record Supabase log evidence and local validation. |

### Entry 66: R4 immutable-design permissions — 07/11/2026

- The final-order retry reached the source snapshot query and Supabase logs showed the expected least-privilege boundary: `weavelink_orders` has SELECT-only access to immutable design/product rows, so `FOR SHARE` (which requires row-update privilege) failed. Confirmed live SELECT grants are present; removed the unnecessary row lock without widening database permissions. Current design/product version revalidation remains in place, and stale orders are rejected at digital-approval time.
- Verification: typecheck passed, tests 130/130 passed, both app production builds passed and diff check passed. Preview submission retry pending deployment.

| Changed file | Reason |
|---|---|
| `apps/storefront/src/lib/orders.ts` | Keep the final checkout read-only for design/catalog roles and respect immutable source-row permissions. |
| `docs/development-plan.md`, `docs/build/build-log.md` | Record the authorization diagnosis and least-privilege fix. |

### Entry 67: R4 bigint quote total binding — 07/11/2026

- Supabase logs from the immutable-read deployment pinpointed the final order insert failure: PostgreSQL inferred the subtotal placeholder `$20` as both integer and bigint in `$20 + 30000`. The total expression now casts operands to bigint explicitly. Previous failed submission left its quote unconsumed and created no order.
- Verification: typecheck passed, tests 130/130 passed, both production builds passed and `git diff --check` passed. Final browser order submission retry is pending deployment.

| Changed file | Reason |
|---|---|
| `apps/storefront/src/lib/orders.ts` | Make the integer-VND total expression use explicit bigint operands at the SQL boundary. |
| `docs/development-plan.md`, `docs/build/build-log.md` | Record exact Postgres failure and correction evidence. |

### Entry 68: R4 order event notification UUID — 07/11/2026

- The next Preview submission reached order event recording but the notification fan-out query treated an outbox UUID parameter as text across a `UNION`, causing PostgreSQL to roll back the order transaction. Explicitly cast the parameter to UUID in both branches. This preserves the transaction and least-privilege database grants.
- Verification: typecheck passed, all 130 tests passed, and Staff and Storefront production builds passed. After deployment `dpl_Dby7wZ4WCzTD7vzVCHB3NE9fXwJ2` became READY, authenticated Preview UAT submitted the quote successfully as `SO-2026-0001`; Supabase confirms total 1,780,000 VND and the quote was consumed. The order page shows `AwaitingDigitalApproval` and its `OrderCreated` lifecycle event.

| Changed file | Reason |
|---|---|
| `packages/domain/orders/events.ts` | Keep notification source event IDs typed as UUID in both fan-out branches. |
| `docs/development-plan.md`, `docs/build/build-log.md` | Record live Postgres evidence and the verification result. |

### Entry 69: R4 end-to-end authenticated UAT and PDF download fix — 07/11/2026

- Authenticated Customer and Staff Preview UAT drove `SO-2026-0001` through `Completed`: digital approval, sample review/approval, staff sample handling, demo contract, customer acknowledgement, failed deposit and retry, production/shipment, synthetic delivery evidence, receipt confirmation, and successful simulated balance. Supabase independently confirms the completed order, total 1,780,000 VND, deposit/balance 890,000 VND each, one sample and one contract.
- UAT exposed a missing owner-scoped `UPDATE` policy on payment attempts. Applied and captured the least-privilege `payment_owner_settlement` migration. The failed-attempt path leaves the order awaiting deposit, a retry succeeds, and balance settlement reaches `Completed`.
- The private contract PDF link failed because its navigation GET required an `Origin` header. Removed only that Origin requirement; session validation and contract/order/customer ownership lookup remain mandatory. Deployment `dpl_79zfNSWtGyR35mPJ9Hp5p7NenrbV` for Storefront `dev` commit `3601bfc5` became READY; the authenticated contract link now redirects to a short-lived private Storage URL successfully.
- Local verification after the route fix: typecheck passed, tests 130/130 passed, both app production builds passed, and `git diff --check` passed. Payment and carrier evidence are synthetic classroom data; no VNPay or bank was contacted.

| Changed file | Reason |
|---|---|
| `apps/storefront/src/lib/orders.ts` | Allow authenticated owner navigation to the private contract PDF endpoint when browsers omit `Origin`; retain session and ownership checks. |
| `supabase/migrations/20261107124318_payment_attempt_owner_settlement.sql` | Apply owner-scoped RLS UPDATE policy needed to settle a customer’s own simulated payment attempt. |
| `docs/development-plan.md`, `docs/build/build-log.md` | Record end-to-end UAT evidence, runtime fixes and remaining CRM/provider scope. |

### Entry 70: Assigned Sales order access — 07/11/2026

- Added the active customer-assignment relation required for MFG-07 and seeded one existing synthetic Sales-to-customer assignment in the connected demo project. Sales reads are RLS-scoped to assigned customers; Sales Admin operations remain available. Sales cannot write order events, change orders, or download contract PDFs.
- Live verification: one assigned order visible, zero unrelated-customer orders visible, order/event writes denied and Supabase Security Advisor clean. Preview UAT on commit `853bef0d`: Sales sign-in succeeded, `SO-2026-0001` appeared in S36 and its S37 detail opened without operation or PDF-download controls. Test suite 132/132, typecheck and both builds passed. Simulated payment only; no VNPay/IPN credential was used.

| Changed file | Reason |
|---|---|
| `supabase/migrations/20261107125950_mfg07_assigned_sales_order_scope.sql`, `supabase/migrations/20261107131113_mfg07_sales_order_event_write_guard.sql` | Enforce active assignment-scoped Sales reads and deny Sales order-event writes. |
| `apps/staff/src/lib/order-operations.ts`, `apps/staff/src/app/admin/orders/` | Apply role-scoped reads and Sales read-only order interface. |
| `tests/staff-order-scope.test.mjs` | Cover Sales order visibility and denied mutation. |
| `docs/development-plan.md`, `docs/build/build-log.md` | Record implementation and verification evidence. |
