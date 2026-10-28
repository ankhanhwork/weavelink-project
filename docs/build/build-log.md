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
- **Result:** Added private options, sizes, colours, tiers, material, print-area and asset metadata tables with read isolation; implemented internal, currently unmounted list/detail queries using the restricted catalog role. Generated three fictional demo garment images and verified their PNG format, dimensions and size; no upload or malware scan has been performed. Seed compatibility check emits ROLLBACK SQL and leaves the database unchanged.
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

- **Result:** Imported synthetic catalog into the development database, mounted Published catalog screens/API with scanned labelled demo images, and implemented registration/verification routes and a Resend outbox worker with retry. The owner approved 10 registrations per IP per hour.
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
