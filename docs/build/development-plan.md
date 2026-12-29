# WeaveLink — Kế hoạch phát triển toàn hệ thống

Sections 0.1–0.6 were rebuilt on 2026-12-22 (spec-sync step 7, branch `dev-long-spec-sync`, commit base `23d0da84`) from the code, `docs/build/build-log.md` and the test registers in `docs/testing/`. They hold the current plan and tasks. The dated handoff notes below them and sections 1–10 are kept as history; where they differ from sections 0.1–0.6, sections 0.1–0.6 apply.

## 0.1 Document map (Spec Kit equivalents)

The team uses this development plan instead of the Spec Kit `spec.md` / `plan.md` / `tasks.md` files. Spec Kit generators are retired (AGENTS.md §5.1); do not create a root `specs/` folder.

| Spec Kit artefact | WeaveLink location | Content and current figures |
|---|---|---|
| Constitution | [`.specify/memory/constitution.md`](../../.specify/memory/constitution.md) | Five principles, v2.0.0. Checked against current practice in §0.2. |
| Spec | [`docs/spec/`](../spec/README.md) and [`docs/prd.md`](../prd.md) | 12 module specs `specs/spec-MFG-01..12.md` (FR, BR, user stories, acceptance criteria); 58 screens in the catalogue (S01, S03–S59; 54 on the website; S02 kept as history); [function list](../spec/docs/function-list.md) 125 function IDs (119 active, 6 retired); [screen list](../spec/docs/screen-list.md); [use cases](../spec/docs/architecture/use-case.md) 54 (53 active). PRD holds the MVP labels. |
| Data model | [`data/`](../../data/README.md) | ERD and data model from 209 migrations: 107 tables (79 business, 12 legacy, 16 technical). Seed `data/seed/` follows the same migrations (86 CSV files, C-19 closed 2026-12-22); the first package is in `data/archive/2026-11/`. |
| Plan | This file, §0.3 (current architecture); stack history in §2–§4, §8 | |
| Tasks | This file, §0.4 (task list) and §0.5 (traceability module → FR → task → test case) | |
| Research, quickstart | `README.md`, AGENTS.md §3 (safe commands) | No `quickstart.md` exists (see §0.2). |
| Checklists and test cases | [`docs/testing/`](../testing/test_plan.md): test plan, [Storefront](../testing/test_evidence/storefront/test_cases.md) and [Staff](../testing/test_evidence/staff/test_cases.md) case registers, defect registers; code in `tests/`, `supabase/tests/` | 110 registered case IDs (SF, ST, SYS), test plan revision 2. |
| Implementation evidence | [`build-log.md`](build-log.md) | One shared log, newest entries last. |

## 0.2 Constitution check (2026-12-22)

Version 2.0.0 brings the constitution into line with current practice (owner answers C-22, C-23 in [spec-sync](spec-sync.md#8-cần-hỏi)). The team confirmed that An Khánh and Bảo Long reviewed v2.0.0. This is a team-attested review record for [PR #228](https://github.com/ankhanhwork/weavelink-project/pull/228). The PR review list did not show formal submissions for these approvals.

| Principle | How the team works now | Match |
|---|---|---|
| I. The spec is the source of truth | New work starts from `docs/spec/`; an authorised spec sync updates the spec to the released website and sends doubts to the owner ([spec-sync](spec-sync.md)). Constitution 2.0.0 describes this. | Yes |
| II. Business rules are test-first | 498 automated tests (`npm test`, build log 2026-12-21) and rollback-only SQL checks in `supabase/tests/`. Tests rarely cite FR/BR IDs, and no build-log entry records a test seen failing before the code for most slices. | Partly |
| III. Thin vertical slices, clean clone | Work goes slice by slice; commands live in AGENTS.md §3; priorities are Must/Should/Could/Won't. Constitution 2.0.0 says the same. | Yes |
| IV. Synthetic data and no secrets | No secrets in code. The shared class database holds owner-approved synthetic demo data (C-16, confirmed 2026-12-22). `docs/weavelink-guideline.md` keeps demo-account passwords for grading, by owner decision. | Partly |
| V. Humans approve every change | Agents work on branches, show changed files, and push or open a PR only when asked. | Yes |
| Governance | Technology choices are in this file (§0.3). Ratified 2026-10-27 (C-22). Constitution changes need two reviewers. | Yes |

## 0.3 Current architecture (2026-12-22)

Checked against `package.json` files, `apps/`, `packages/`, `supabase/` and [architecture](../spec/docs/architecture/system-configuration.md) (spec-sync step 5).

```text
Browser ──► Storefront (Next.js, apps/storefront, Vercel)      Staff CRM (Next.js, apps/staff, Vercel) ◄── Browser
               │  route handlers: session, ownership, input        │  route handlers: session, role checks
               └──────────────► packages/auth, packages/domain ◄───┘
                                   │
         Supabase PostgreSQL (schema app_private, 107 tables, RLS, pg_cron every 5 min)
         Supabase Auth (passwords, sessions, the only sender of email)
         Supabase Storage (private artwork, design files, contract PDFs, exports)
                                   │
         n8n Cloud `group-b-final` (AI only, no database access): Dony AI, background removal,
         personal try-on (off by default), Analytics Explainer ──► OpenAI models, Pinecone policy index
```

| Part | Current choice | Source |
|---|---|---|
| Runtime | Node.js 24.x (`engines`), npm 11.12.1 workspaces | root `package.json` |
| Web and server | Next.js App Router 16.4.6, React 19.3.1, TypeScript 5.9.3; three.js 0.187.0 for 3D mockups; pdf-lib, exceljs, pg | `apps/*/package.json` |
| Shared code | `packages/auth` (sign-in, sessions, recovery, notifications, telemetry); `packages/domain` (`address`, `analytics`, `catalog`, `design`, `orders`, `production`). Sales, contract, staff-account and system logic sits in `apps/staff/src/lib/`; storefront order, design and catalog logic in `apps/storefront/src/lib/`. | folders |
| Database | Supabase PostgreSQL, 210 migration files in `supabase/migrations/`; 42 rollback-only SQL checks in `supabase/tests/` (run by hand, results in the build log). The live migration history matches the repo files since 2026-12-22 (C-21, C-41). | `supabase/` |
| Pages | 72 `page.tsx` and 105 API `route.ts` across both apps; staff `/` redirects by role; `/mockup-3d` is a prototype | `apps/*/src/app` |
| Payment | Simulated inside the app (`Simulate success / failure`); no VNPay or bank call | MFG-06 |
| Email | Supabase Auth: verification, recovery, email change, staff invitation, customer activation. Project mailbox over SMTP: order placed and delivery verified (owner decision 2026-12-22; off until `SMTP_USER`/`SMTP_PASSWORD` are set). Other business events are in-app notifications | MFG-01, MFG-06, MFG-07, MFG-12 |
| Scheduled work | pg_cron order timer (receipt auto-confirmation, sample-response and overdue notices, expiry of unpaid approved cancellations). Batches open, count, close and roll over when read; no scheduler | MFG-06, MFG-10 |
| Backup and restore | Not offered (no point-in-time recovery on the current plan); MFG-12 FR-003..005 retired | MFG-12 |
| Hosting | Two Vercel projects (root `apps/storefront`, `apps/staff`); only `main` deploys automatically (Production). Automatic Preview deployments are off for every other branch, including `dev`, since 2026-12-22 | `apps/*/vercel.json`; §8 |
| Tests | Node test runner (`npm test`), Playwright 1.65.2 (`tests/e2e`, `tests/ui`), integration scripts (`tests/integration`), reliability and AI scripts, monitoring rehearsals (`monitoring/`) | `docs/testing/test_plan.md` |

Differences from the target in §3–§4 (kept as history): no VNPay IPN or payment journal; no durable email outbox sending SMTP (outbox events exist, but only in-app notifications are delivered); `packages/domain/identity`, `sales`, `contracts`, `operations` and `packages/infrastructure` were not created; no `docs/runbooks/` folder.

## 0.4 Task list

Status is written only from evidence: code on this branch plus a passing test or a build-log entry.

- **Done**: built; automated or integration test passes, or the build log records a working check.
- **Done, open items**: built and checked, but a registered test case fails, is not run, or an owner decision or defect is open (listed).
- **Partial**: part of the spec behaviour is built; the rest is listed as not built.
- **Not started**: no code yet.
- **Retired**: the FR was withdrawn in the spec; nothing to build.

The [22 December developer run](../testing/test_evidence/staff/01_automated/SYS-AUT-001_repository-test-suite/run-006_2026-12-22/result.md) passed 554/554 tests, workspace typecheck and both builds. The 17 test groups cover all 97 files. See the current defect registers for status. The original 12 Staff fixes are on Production at `91f94c12`. The [independent Staff retest](../testing/test_evidence/staff/03_e2e/ST-E2E-004_production-release/run-003_2026-12-22/result.md) verified BUG-34 and BUG-50–55. The [supplement](../testing/test_evidence/staff/03_e2e/ST-E2E-004_production-release/run-004_2026-12-22/result.md) verified BUG-35–38 and BUG-40. All 12 original issues now await lead closure. The [independent localhost retest](../testing/test_evidence/staff/03_e2e/ST-E2E-003_local-staff-regression/run-005_2026-12-22/result.md) verified BUG-56–60 and passed both follow-ups at `4a17a2ec`. Review the calendar icon and Escape focus behavior. Investigate the isolated Sales read 503 if it recurs.

| Task | Module · FR | Work | Status | Evidence (code · build log) | Open items |
|---|---|---|---|---|---|
| T01-1 | MFG-01 · FR-001–003 | Customer sign-up and email verification (link or 6-digit code) | Done | `apps/storefront/src/app/sign-up`, `verify-email`, `auth/callback`, `packages/auth/src/verification*.ts` · 2026-11-13 Supabase Auth; 2026-11-29 `dev-na-signup-verified-flow` | SF-UI-003 FAIL (BUG-25) |
| T01-2 | MFG-01 · FR-004–006 | Sign-in and sign-out on both portals, staff invitation acceptance, role landing | Done, open items | `apps/storefront/src/app/login`, `apps/staff/src/app/staff/login`, `staff/invitation`, `packages/auth/src/security.ts` · 2026-11-25 `dev-ak-staff-acceptance` | ST-UAT-001 PASS on hosted Staff, SF-UAT-001 and SF-UAT-002 PASS on local Storefront and accepted by QA (see Storefront report); SF-REL-001 FAIL (BUG-39), ST-REL-001 developer PASS (intercepted writes) |
| T01-3 | MFG-01 · FR-007–011 | Password recovery for both portals | Done | `forgot-password`, `reset-password` (both apps), `packages/auth/src/recovery-http.ts` · 2026-11-13 | — |
| T01-4 | MFG-01 · FR-012–013 | In-app notifications S13 on both portals | Done, open items | `apps/*/src/app/notifications`, `packages/auth/src/notifications.ts` · 2026-12-20 "Quieter notifications" | SF-UI-006 FAIL |
| T02-1 | MFG-02 · FR-001–003 | Profile view and edit (staff email change; customer email read-only) | Done, open items | `apps/*/src/app/profile`, `packages/auth/src/profile.ts` · 2026-11-25 `dev-ak-staff-acceptance` | C-09 closed: not offered |
| T02-2 | MFG-02 · FR-004–005 | Change password with re-authentication | Done | `profile/change-password` (both apps) · 2026-11-25 | — |
| T03-1 | MFG-03 · FR-001, FR-005 | Staff account list and detail S48 | Done | `apps/staff/src/app/system/staff`, `apps/staff/src/lib/staff-accounts.ts` · 2026-11-11, 2026-11-25 | System Admin UI audit excluded from Cycle 5 |
| T03-2 | MFG-03 · FR-002–004 | Add employee page, invitation through Supabase Auth, multi-role grants | Done, open items | `system/staff/new`, `staff/invitation` · 2026-11-25 "System Admin account management" | A person accepting a real multi-role invitation (build log 2026-11-25) |
| T03-3 | MFG-03 · FR-006–008 | Edit, suspend, reactivate, soft delete with guards | Done | `apps/staff/src/lib/staff-accounts.ts` · 2026-11-25 "Staff directory follow-up" | — |
| T03-4 | MFG-03 · FR-009 | Customer accounts `/system/customers` (read-only) | Done, open items | `apps/staff/src/app/system/customers`, `apps/staff/src/lib/customer-accounts.ts` · 2026-11-25 | Test `customer-accounts` added 2026-12-22 |
| T04-1 | MFG-04 · FR-001–003, FR-012–017 | Home, Contact, catalog showroom, search, Product Finder, product detail | Done, open items | `apps/storefront/src/app/page.tsx`, `contact`, `catalog`, `products/[id]`, `apps/storefront/src/lib/catalog-*.ts`, `product-search.ts` · 2026-12-19 showroom; 2026-12-21 catalog filters | SF-UI-007 FAIL (BUG-25–BUG-29); SF-PERF-001 not run; C-01, C-07 |
| T04-2 | MFG-04 · FR-004–011 | Product admin S16–S18: create, edit, images, price tiers and unit cost, publish, archive | Done, open items | `apps/staff/src/app/admin/products`, `apps/staff/src/lib/product-*.ts` · 2026-12-16 MOQ 10 / tiers; 2026-12-16 23:59 margin guard | ST-UI-004 developer PASS (BUG-38) |
| T04-3 | MFG-04 · FR-008 (S19), BR-007 | S19 calibrated print surfaces and no-print zones | Done, open items | `admin/products/[id]/design-rules`, `print-shapes.tsx`, migration `20261219234000_catalog_print_zones.sql` · 2026-12-19 "Catalog print zones" | Migration `20261222231000_print_area_to_hem.sql` (print areas to the hem, enforced "Print boundary", 12 products) applied to the shared database on 2026-12-22; the matching code is on `dev-ak-design-ai-tools`, not released yet; Dony must confirm printing near the hem for every size |
| T04-4 | MFG-04 · FR-018–025 | Dony AI: compare, ask about products, policy lane, advisory (sign-in required) | Done, open items | `apps/storefront/src/app/catalog/copilot.tsx`, `api/catalog/copilot`, `integrations/n8n/weavelink-mfg04-copilot.json` · 2026-12-16 `dev-ak-storefront-ai` | SF-AI-001, SF-AI-002 FAIL (BUG-45–BUG-48); Production still on Copilot v1 (owner approval) |
| T04-5 | MFG-04 · FR-026 | Dony AI conversations per account, suggested questions | Done | migrations `20261216090127`, `20261216091907` · 2026-12-16 16:03–16:24 | — |
| T04-6 | MFG-04 · FR-027 | Category management `/admin/products/categories` | Done | `apps/staff/src/lib/category-admin.ts` · 2026-12-09 "Staff Categories page" | — |
| T04-7 | MFG-04 · FR-028 | Sales read-only product list `/consultant/products` | Done, open items | `apps/staff/src/app/consultant/products/page.tsx` · 2026-12-12 Staff CRM | List, detail and images tested in `staff-catalog` (2026-12-22) |
| T05-1 | MFG-05 · FR-001–003 | Design tool S20: placement, rulers, locks, text tool, save as immutable version | Done, open items | `apps/storefront/src/app/designs/new`, `apps/storefront/src/lib/design-server.ts` · 2026-12-19 `dev-ak-design-tool-ux` rounds 1–3 | SF-UI-004 FAIL (BUG-31); SF-REL-003 FAIL (BUG-41); saving a design with text not run (build log 2026-12-19) |
| T05-2 | MFG-05 · FR-004 | My designs S25: filters, list and grid, product-updated notes | Done | `apps/storefront/src/app/designs/gallery.tsx` · 2026-12-21 `dev-thanh-design-filter`, `dev-thanh-dony-card-note` | — |
| T05-3 | MFG-05 · FR-005, FR-006, FR-008, FR-012, FR-013 | Design service request, contact email, fee acceptance, cancellation | Done, open items | `apps/storefront/src/app/design-requests`, migrations `20261219090000`, `20261221150000` · 2026-12-19/20 `dev-na-design-service-offline` | BUG-43; C-10 |
| T05-4 | MFG-05 · FR-007, FR-009 | Assessment by the lead's Sales or Sales Admin on the case page; the old triage page redirects there | Done, open items | `apps/staff/src/app/admin/pipeline/lead-requests.tsx`, `admin/design-requests`, migrations `20261221190000`, `20261222090000` · 2026-12-21 (13)–(14) | C-05 triage page; C-03 wording |
| T05-5 | MFG-05 · FR-010, FR-011, FR-019, FR-020 | Final design publication, imports, order design files | Done, open items | `apps/staff/src/app/consultant/design-workspace`, `apps/staff/src/lib/design-workspace.ts` · 2026-12-19/20 `dev-na-design-service-offline` | SYS-E2E-002 rewritten for final-design publication 2026-12-22; run pending (C-24) |
| T05-6 | MFG-05 · FR-014, FR-023, FR-024 | Remove background S21 through n8n; choose the part by words or brush, touch up; crop and erase by hand; vector logo (SVG) for blurry logos | Done, open items | `apps/storefront/src/lib/design-segmentation.ts`, `designs/new/background-dialog.tsx`, `vector-dialog.tsx`, `edit-dialog.tsx` · 2026-12-22 `dev-ak-design-vector-cutout` | SF-AI-004 not run; 10 AI edits per customer and day (owner decision 2026-12-22); spec-MFG-05 v1.7, S20 and S21 describe the tools with new screenshots (2026-12-22); migration `20261222251000_order_vector_files.sql` applied 2026-12-22; Staff SVG link and both sleeve slots rendered with a browser fixture; actual download checked on localhost with stored test order SO-2026-0130; photo styles (batch 3) dropped by the owner; not released to `main` |
| T05-7 | MFG-05 · FR-015 | Mockups S22: photo views, real 3D models, approval PDF; polo sleeve printing | Done, open items | `designs/new/model-view.tsx`, `spin-view.tsx`, `apps/storefront/src/lib/approval-pdf.ts` · 2026-12-21 `dev-ak-polo-sleeve-design`, 2026-12-24 `dev-thanh-mockup-alignment` (work shirt front, 12 Flat photos aligned with 3D using torso edges, collar top, hem and pocket tops) | Work shirt back still uses the turntable projection. C-08 (sleeves, trim colours, Miora/Hy3D terms); no garment-edge outline for shirt and sport top; collar and cuff masks redrawn per photo, model photos included (2026-12-22 `dev-ak-design-ai-tools`); the garment edge is enforced but not drawn; the limits match the photos since the migration in T04-3 |
| T05-8 | MFG-05 · FR-016 | Personal try-on S23, Booth Moments and desktop QR | Done, open items | `apps/storefront/src/lib/design-tryon.ts`, `designs/new/personal-tryon.tsx`, `designs/new/booth-moments.tsx`, `src/lib/preview-transfer.ts` · 2026-11-11, camera 2026-12-19, QR and frames 2026-12-24 | Booth Moments offers eleven Group B / WeaveLink frames (Polo by default, Stitch, VJCBI, LMS, New Year 2027, Hanami, Black, Dots, White, Bow and Meow) or no frame, each exported as a 1080x1920 story with a fixed photo window that the customer can zoom and drag. The browser composes the selected PNG. The picker offers QR on desktop and both direct download and QR on mobile and touch-only layouts. Multiple phones can scan the same code. Encrypted Supabase Realtime Broadcast stops when the QR dialog closes or the original 2 minutes expire. Only QR requires the Supabase URL and publishable key at build time. Check direct download and QR on a physical phone on a reachable HTTPS site. Off unless `MFG05_TRYON_ENABLED=true`. Legal conditions for real customers (§10 DEV2), SF-AI-003 and a photo run with the 2026-12-22 collar/cuff wording remain open. |
| T05-9 | MFG-05 · FR-022 | No-print zone check at Design, Save and order | Done | `packages/domain/design/no-print.ts` · 2026-12-21 20:32. The 12 WL-WORK-104 front photos use individual chest pocket outlines in `packages/domain/design/work-shirt-pockets.json` for the stock S19 rectangles. Staff edits take precedence and checkout uses the saved exclusions. | — |
| — | MFG-05 · FR-017, FR-018, FR-021 | Revision, approval, staff reply in the web app | Retired | Owner decision 2026-12-19 (design agreed by phone or Zalo) | — |
| T06-1 | MFG-06 · FR-001–003 | Order form, quote, summary, order creation, sample rules, buyer data, prefill, reorder | Done, open items | `apps/storefront/src/app/orders/new`, `orders/summary`, `apps/storefront/src/lib/orders.ts` · 2026-12-17 prefill and entry points; 2026-12-18 22:30 order form | SF-UI-005 FAIL (BUG-32); SF-REL-002 FAIL (BUG-41, BUG-42) |
| T06-2 | MFG-06 · FR-004, FR-006 | Simulated payment (deposit, balance, service fee) and receipt | Done | `orders/[id]/payment/payment.tsx` · R4/R6 (§10), SYS-INT-003 2026-12-18 | — |
| T06-3 | MFG-06 · FR-005 | Reconciliation and refunds S41/S42 | Done, open items | `apps/staff/src/app/admin/payments`, `apps/staff/src/lib/payments.ts` · R6-5 (§10) | C-15 purpose filter |
| T06-4 | MFG-06 · FR-007 | Cancellation, cancellation requests, retained fees, Pay and cancel | Done; migration `20261222253000` applied (TX-5) | `apps/storefront/src/app/cancel-request.tsx`, `api/cancellations`, migrations `20261218140000`, `20261219090100`, `20261220090000` · 2026-12-18 `dev-nhm-batch-merge` | C-10 / BUG-44; C-06; C-30–C-32 answered |
| T06-5 | MFG-06 · FR-008 | Order timer (pg_cron, 5 minutes) | Done | migration `20261111152730` and later · R6-2 (§10) | — |
| T07-1 | MFG-07 · FR-001–002 | My orders cards and order detail S34/S35 | Done | `apps/storefront/src/app/orders/orders.tsx`, `orders/[id]` · 2026-12-21 `feat/designs-orders-3d` | SF-UI-005 FAIL (BUG-33) |
| T07-2 | MFG-07 · FR-003–004 | Cancel an eligible order and notify | Done, open items | `apps/storefront/src/lib/orders.ts` · R6-1 (§10), SYS-E2E-001 | C-10 |
| T07-3 | MFG-07 · FR-005–007 | Staff order work in Sales Pipeline (S36/S37 redirect) | Done, open items | `apps/staff/src/lib/order-operations.ts`, `admin/orders` redirects · 2026-12-12 `dev-ak-staff-pipeline` | ST-UI-003 developer PASS (BUG-34, BUG-35, BUG-37); C-04 |
| T08-1 | MFG-08 · FR-001, FR-005 | Pipeline board and list, tabs, filters, one card per lead and order, auto-refresh | Done, open items | `apps/staff/src/app/admin/pipeline`, `consultant/pipeline`, `apps/staff/src/lib/pipeline-card.ts` · 2026-12-21 `dev-na-pipeline-cards`; 2026-12-18 23:32 auto-refresh | ST-UI-002 developer PASS (BUG-34–BUG-36) |
| T08-2 | MFG-08 · FR-002–004 | Lead detail, Assign popup, Add lead, notices | Done | `apps/staff/src/lib/sales-pipeline.ts`, migrations `20261221180000`, `20261221151000` · 2026-12-21 (5), (7) | — |
| T08-3 | MFG-08 · FR-006–008 | Stage moves with gate dialogs, consultation, lost and reopen | Done | `apps/staff/src/lib/pipeline-move.ts` · 2026-12-21 (10), (14) | — |
| T08-4 | MFG-08 · FR-009 | Case page `/admin/pipeline/case/{id}`, `/consultant/pipeline/case/{id}` | Done | `apps/staff/src/app/admin/pipeline/case` · 2026-12-21 (12) | — |
| T08-5 | MFG-08 · FR-010 | Customer CRM directory and profile | Done, open items | `apps/staff/src/app/customer-directory.tsx`, `customer-profile.tsx` · 2026-12-16 `dev-ak-customer-crm` | Check with a separate Sales session (build log 2026-12-16) |
| T09-1 | MFG-09 · FR-001, FR-003, FR-004 | Choose template by language, fill contract, render PDF | Done, open items | `apps/staff/src/lib/contract-pdf.ts`, `contract-terms.ts` · 2026-12-17 `dev-staff-ui`; 2026-12-18 formal layout | Dony tax ID, representative; legal review (MFG-09 open question #2) |
| T09-2 | MFG-09 · FR-002, FR-006 | Template list, edit, versions, restore, publish, archive; Sales read-only | Done | `apps/staff/src/app/admin/contracts/templates`, `consultant/contracts` · 2026-12-17 `dev-staff-ui` | — |
| T09-3 | MFG-09 · FR-007 | Replace an unsigned contract (Superseded) | Done, open items | `apps/staff/src/lib/contract-templates.ts` · R6-3 (§10) | Test `contract-regeneration` added 2026-12-22; SQL check `supabase/tests/contract_templates.sql` |
| T09-4 | MFG-09 · FR-008 | Sign with password and 10-minute single-use code | Done | `apps/storefront/src/app/orders/[id]/detail.tsx` · R6-4 (§10), SYS-INT-002 | — |
| T09-5 | MFG-09 · FR-005, FR-009 | Contract ready and signed notices | Done | in-app notifications · R6 (§10) | — |
| T10-1 | MFG-10 · FR-001 | S31 Order alone / Join a batch with Batch policy consent | Done, open items | `apps/storefront/src/app/orders/merge/choice.tsx`, `packages/domain/production/batch-policy.ts` · 2026-12-20 `dev-nhm-batch-policy` | S31 image not captured; C-02 (S32 leftover page) |
| T10-2 | MFG-10 · FR-002–005, FR-007 | Batch lifecycle and Production Planning S46 (confirm, extend, cancel, settings) | Done, open items | `packages/domain/production/batch-store.ts`, `apps/staff/src/app/admin/production-planning` · 2026-12-18 to 2026-12-20 `dev-nhm-batch-merge`; v5.6 fixes 2026-12-29 `dev-nhm-batch-merge-fixes` | Migration `20261228173934_batch_merge_fixes.sql` applied to the shared database 2026-12-29; signed-in localhost check done; merge pending; C-20 missing foreign keys; ST-AUT-005 covers batch policy and legacy planning, `batch-lifecycle` walks one v5 batch through every state on a stand-in database; a run on the real database is pending (C-24) |
| T10-3 | MFG-10 · FR-006 | Batch panel and "Order alone instead" on the order page | Done, open items | `apps/storefront/src/app/orders/[id]/batch-panel.tsx` · 2026-12-18 "Batch panel on customer order detail" | C-17 no batch notifications; test `batch-panel` added 2026-12-22 |
| T10-4 | MFG-10 · FR-008 | Batch economics estimate | Done | `planning.tsx`, `api/admin/batch-settings` · 2026-12-19 "Business value shown as two figures"; 2026-12-20 editable costs | — |
| T10-5 | MFG-10 · US-3.3, §5.3 | Official delivery date on the order page and in the contract after the batch closes | Done | `officialDelivery` in `packages/domain/production/batch-store.ts`, `apps/staff/src/lib/contract-pdf.ts` · test `order-owner-answers`, 2026-12-22 (C-11, C-29) | The 30-day sample validity is not a rule any more: the Batch policy (now `batch-2026-12-29.1`) no longer mentions it (C-12, C-27, C-42) |
| T11-1 | MFG-11 · FR-001–002 | Overview KPIs, charts, filters, saved results | Done, open items | `apps/staff/src/app/admin/analytics`, `apps/staff/src/lib/analytics.ts` · 2026-11-10, 2026-11-25 (§10 DEV2) | ST-UI-004 developer PASS; C-13 cash without SERVICE_FEE |
| T11-2 | MFG-11 · FR-003 | CSV/XLSX exports with worker | Done, open items | `analytics-export*.ts` · §10 DEV2 | Production scheduling of the worker not installed |
| T11-3 | MFG-11 · FR-004 | Journey and conversion, intents, waiting | Done, open items | `analytics/journey`, `analytics/intents`, `packages/domain/analytics` · §10 DEV2 | C-13 skipped samples; event collection off unless enabled |
| T11-4 | MFG-11 · FR-005 | AI explanation through n8n Analytics Explainer; questions on other periods, products, buyer groups, product rankings, order conversion and waiting, with follow-ups, through a checked and confirmed query plan; chat history per account with New chat (owner decision 2026-12-22, recorded in spec-MFG-11 v1.7 §5.7 and D-04) | Done, open items | `apps/staff/src/lib/analytics-explain.ts`, `packages/domain/analytics/explain-query.ts` · 2026-11-11, 2026-12-22 | ST-AI-001 not run; planner and chat history not deployed to Production; journey-intent plans and comparisons between products or buyer groups not built |
| T12-1 | MFG-12 · FR-001–002 | Logs S50 | Done | `apps/staff/src/app/system/logs`, `apps/staff/src/lib/system-ops.ts` · 2026-11-11 | System Admin UI audit excluded from Cycle 5 |
| T12-2 | MFG-12 · FR-006–008 | Configuration S49 with re-authentication and notices | Done, open items | `apps/staff/src/app/system/configuration` · 2026-11-11 | C-14 closed 2026-12-22; run migration `20261222252000` before deploying the public email field |
| — | MFG-12 · FR-003–005 | Backup and restore | Retired | Spec MFG-12 v1.4 | — |
| TX-1 | Cross-cutting | Health routes, request IDs, logs, local monitoring, hosted read-only watch | Done, open items | `apps/*/src/app/api/health`, `monitoring/` · 2026-12-21 `dev-thanh-monitoring-tests` | [SYS-MON-003 run-002](../testing/test_evidence/staff/10_monitoring/SYS-MON-003_hosted-sites/run-002_2026-12-22/result.md) PASS on live sites (active SHA unconfirmed), [SYS-MON-004 run-005](../testing/test_evidence/staff/10_monitoring/SYS-MON-004_vercel-logs-cpu-memory/run-005_2026-12-22/result.md) PASS on `91f94c12`. All 8 monitoring cases pass. ST-E2E-001 PASS (demo login), ST-E2E-002 PASS (demo login) |
| TX-2 | Cross-cutting | Fix accessibility defects BUG-25 to BUG-38 | Partial | [Staff BUG-34–38](../testing/test_evidence/staff/bug_report.md) merged in #201. BUG-54–55 deployed in `91f94c12`. | BUG-35–38 verified. The inner date fields passed independent local keyboard checks at 360 and 1440 px. Retest after release. Storefront BUG-25, 26, 27, 31 and 32 fixed on `dev-long-quality-fixes`, retest pending. BUG-28, 29, 30 and 33: see the Storefront register. |
| TX-3 | Cross-cutting | Fix reliability defects BUG-39 to BUG-44 | Partial | [Staff BUG-40](../testing/test_evidence/staff/bug_report.md) merged in #201. BUG-51–53 deployed in `91f94c12`. | BUG-40 verified. The pre-save logout warning passed independent local checks for changed and reverted edits. Retest after release. BUG-39, 41 and 42 fixed on `dev-long-quality-fixes`, retest pending. BUG-43 and BUG-44 remain separate. BUG-44 needs C-06 / C-10 decision. |
| TX-4 | Cross-cutting | Fix AI defects BUG-45 to BUG-48 | Fixed, retest pending | `apps/storefront/src/lib/copilot.ts`, `copilot-contract.ts`, `copilot-budget.ts`, `app/catalog/copilot.tsx` · `dev-long-quality-fixes` 2026-12-22 | SF-AI-001 and SF-AI-002 must be rerun with real AI calls |
| TX-5 | Cross-cutting | Bring repo migrations and the live database into line | Done | 2026-12-22: 89 live rows renumbered to the repo numbers, 2 added, 5 superseded rows removed; `20261107013300` brought into the repo; two repo files renumbered to `20261216041910` and `20261218131000`; `20261222252000` and `20261222253000` applied. | Tables and columns unchanged. If `dev-ak-tech-drawing` is merged, its migration needs a new number and must accept functions that already exist. |
| TX-6 | Cross-cutting | Regenerate seed, schema and data checker for 107 tables | Done | `check_data_package.py` PASS; loaded into a temporary Postgres, 2026-12-22 | C-19 closed |
| TX-7 | Cross-cutting | Update `tools/aut_cases.mjs` and the case registers to current tests | Done | `node tools/aut_cases.mjs --check` passed at `65f1fe0e`. Updated both registers. | Remaining functional gaps in C-24 are separate. Test plan revision 2 (2026-12-22) adds manual cases for the new features, maps `order-emails`, and lists four outdated scripts (test plan §10). Cycle 5 Staff checks started at `c29e8ba1`. Baseline passed (562/562, 98 files). |
| TX-8 | Cross-cutting | UAT and final regression on the release commit (R10) | Partial | [Staff UAT](../testing/test_evidence/staff/test_report.md#staff-uat-on-2026-12-22). [Storefront UAT](../testing/test_evidence/storefront/test_report.md#storefront-uat-on-2026-12-22) at `477efc14`: first run 4 PASS, 1 FAIL, 1 BLOCKED, 1 NOT RUN; after the fixes and reruns 7/7 PASS on the latest runs. [PR #205](https://github.com/ankhanhwork/weavelink-project/pull/205) deployed both apps. [Staff developer retest](../testing/test_evidence/staff/03_e2e/ST-E2E-004_production-release/run-001_2026-12-22/result.md) passed on `91f94c12` including BUG-50 recovery. | [Cycle 5 Staff](../testing/test_report.md#cycle-5-staff-local-checks) passed 5/5 developer UAT cases. [Staff retests](../testing/test_evidence/staff/test_report.md#staff-uat-on-2026-12-22) verified BUG-72. Independently retest BUG-75. ST-SEC-003 and ST-AI-002 used isolated fixtures. Lead to review the original 12 and BUG-56–60 for closure. Repeat the seven local checks on the release build. BUG-73 is fixed (template versions published 2026-12-24) and BUG-74 is fixed for contracts and order emails on `dev-ngocanh-contract-text`, not yet merged; the corrected activation email must still be pasted into Supabase, and the Dony AI fallback still shows the old phone. The merge and review of the BUG-62–71 fixes and the full C3-13 release rerun remain open. |


### R10 · Dony AI policy and product guidance (planned 2026-12-24)

Implementation on `dev-ak-dony-ai`: product choices and sanitized policy fallback diagnostics are implemented. The [Policy Agent Test workflow](https://group-b-final.app.n8n.cloud/workflow/BWzCe6mdWbXJcXP3) is active on an isolated webhook. Local catalog and response fixtures pass. Live shipping execution 205 passed retrieval, tool use and citation checks with GPT-5.4 mini, but its Vietnamese answer contained foreign-script fragments. Language quality, fee coverage and the wider bilingual regression remain open. Production uses the original Local test workflow.

1. **Diagnose policy retrieval.** Local configuration points at the published Catalogue Copilot Local test workflow with policy retrieval enabled. Use the existing workflow and inspect the shipping query's routing, Pinecone index and approved document coverage, embedding compatibility, node errors and citation validation. The retrieval node currently continues on error and strips document metadata. Record distinct internal status codes for disabled retrieval, no approved evidence, provider failure and invalid citations. Do not log prompts or raw provider errors.
2. **Build the policy branch.** Use an n8n AI Agent node with a read-only approved-policy lookup tool. Cap iterations and returned excerpts, retain verified source metadata and validate that citations refer to the excerpts returned for that run. Preserve the Vietnamese/English fallback for absent or contradictory evidence and answer with the verified source in the user's language. Keep the normal catalog routing and existing Storefront timeout in the acceptance checks. Use the published Local test workflow as the baseline for an isolated revision and synchronize the inactive portable JSON and applicable SDK source after workflow changes.
3. **Add clickable catalog choices.** When Ask about products starts without a specific item, use existing Published catalog data to offer category chips, then up to four matching products initially. Selecting a product sets the context for the next question and offers prompts for materials, sizing or printing. Prefill the composer on a suggested question and keep free typing available. Keep labels localized and Storefront session/history checks in place.
4. **Change Dony AI text models in Local test.** Start with gpt-5.4-mini for intent routing, catalogue responses, follow-up suggestions and the policy Agent. Evaluate gpt-5.4 only if the mini model misses grounded answers on representative cases. Keep the embedding model aligned with the index. Verify the OpenAI credential routes through the eligible project and use synthetic prompts in any project sharing inputs and outputs. Estimate usage across all calls in a turn, then measure input/output tokens and latency by workflow path.
5. **Verify before rollout.** Use local fixtures first. Before live testing, verify remaining n8n trial time, executions and AI credit. Run a minimal signed-in localhost batch for the reported Vietnamese shipping question, English equivalent, missing/contradictory policy sources, provider failure, category-to-product selection and the polo-material follow-up. Check existing comparison, access and history paths alongside SF-AI-001 and SF-AI-002. Review usage, then obtain release approval before changing the main workflow used on Production.

**T05-8 camera follow-up (2026-12-28).** On `dev-ak-tryon-camera`, the camera preview and capture use the try-on result's 2:3 portrait ratio. Camera framing supports 1×–3× digital zoom and front/rear switching on touch devices. Physical-phone verification remains open.

**T05-8 layout follow-up (2026-12-28).** Model photos, the live camera, personal photos and results share the main preview. Desktop places model thumbnails on the left and personal thumbnails and actions on the right. Phones place the actions below the preview and the two galleries side by side underneath.

## 0.5 Traceability: module → FR → task → test case

Automated cases group `tests/*.test.mjs` files as mapped in [`tools/aut_cases.mjs`](../../tools/aut_cases.mjs); file names are given without `.test.mjs`. Other cases come from the [Storefront](../testing/test_evidence/storefront/test_cases.md) and [Staff](../testing/test_evidence/staff/test_cases.md) registers, with their current result. Test files rarely name an FR, so the FR column follows the subject of each test file and case. Rollback-only SQL checks in `supabase/tests/` are listed where they cover the FR.

| Module | FR | Task | Automated case → test files | Other test cases (current result) |
|---|---|---|---|---|
| MFG-01 | FR-001–003 | T01-1 | SYS-AUT-002 → registration-http, verification, auth-http | SF-UI-003 FAIL; SQL `registration_limits`, `customer_verification`, `verification_delivery` |
| MFG-01 | FR-004–006 | T01-2 | SYS-AUT-002 → auth, auth-http, auth-session-change, database; SYS-AUT-003 → scaffold, telemetry | SF-INT-001 PASS; SF-SEC-001 PASS; ST-SEC-002 PASS; ST-UI-006 PASS; ST-UI-001 PASS; SF-UAT-001 PASS (local, acceptance pending), ST-UAT-001–004 PASS (hosted, SHA unconfirmed); SF-REL-001 FAIL, ST-REL-001 developer PASS; SQL `identity_session`, `login_limits` |
| MFG-01 | FR-007–011 | T01-3 | SYS-AUT-002 → auth-recovery-http | SF-UI-003 FAIL; ST-UI-006 PASS |
| MFG-01 | FR-012–013 | T01-4 | SYS-AUT-002 → notifications | SF-UI-006 FAIL; SQL `design_notification_inbox` |
| MFG-01 | FR-014 | — (no own task; `apps/storefront/src/app/activate`) | SYS-AUT-002 → account-activation | SYS-E2E-004 NOT RUN; SQL `add_lead_form` (creates the unactivated account) |
| MFG-02 | FR-001–003 | T02-1 | ST-AUT-007 → staff-profile | SF-UI-006 FAIL; SF-E2E-002 PASS |
| MFG-02 | FR-004–005 | T02-2 | ST-AUT-007 → staff-profile | SF-UI-006 FAIL |
| MFG-03 | FR-001, FR-005 | T03-1 | ST-AUT-007 → staff-accounts, staff-menu | System Admin UI audit excluded from Cycle 5; SQL `staff_accounts`, `staff_role_sets` |
| MFG-03 | FR-002–004 | T03-2 | ST-AUT-007 → staff-accounts; SYS-AUT-002 → verification | System Admin UI audit excluded from Cycle 5 |
| MFG-03 | FR-006–008 | T03-3 | ST-AUT-007 → staff-accounts | System Admin UI audit excluded from Cycle 5 |
| MFG-03 | FR-009 | T03-4 | ST-AUT-007 → customer-accounts | — |
| MFG-04 | FR-001–003 | T04-1 | SF-AUT-002 → catalog-http, catalog-input, catalog-query, catalog-pricing, catalog-structure, showroom-assets | SF-INT-002 PASS; SF-E2E-001 PASS; SF-UI-007 FAIL; SF-UI-002 PASS; SF-PERF-002, SF-PERF-003 PASS; SF-PERF-001 NOT RUN |
| MFG-04 | FR-004–011 | T04-2, T04-3 | ST-AUT-002 → product-admin, product-input, product-images, staff-catalog, design-shapes | ST-UI-004 developer PASS; ST-E2E-001 PASS (demo login); SQL `catalog_management`, `catalog_admin_read`, `catalog_geometry` |
| MFG-04 | FR-012–017 | T04-1 | SF-AUT-002 → product-search, catalog-query, product-entry-client, finder-staging | SF-INT-002 PASS |
| MFG-04 | FR-018–025 | T04-4 | SF-AUT-003 → copilot-budget, copilot-contract, copilot-http, copilot-response, copilot-workflow | SF-AI-001 FAIL; SF-AI-002 FAIL; SYS-REL-001 PASS; SQL `catalog_ai_budget`, `catalog_copilot_storage` |
| MFG-04 | FR-026 | T04-5 | SF-AUT-003 → copilot-http | SF-AI-002 FAIL |
| MFG-04 | FR-027 | T04-6 | ST-AUT-002 → category-input; SF-AUT-002 → catalog-structure | — |
| MFG-04 | FR-028 | T04-7 | ST-AUT-007 → staff-menu; ST-AUT-002 → staff-catalog | — |
| MFG-05 | FR-001–003 | T05-1 | SF-AUT-004 → design-http, design-model, design-geometry, design-images, design-template-loading, design-journey-client | SF-UI-004 FAIL; SF-REL-003 FAIL; SQL `design_self_save` |
| MFG-05 | FR-004 | T05-2 | SF-AUT-004 → design-http | SF-UI-004 FAIL; SF-E2E-002 PASS |
| MFG-05 | FR-005, FR-006, FR-008, FR-012, FR-013 | T05-3 | SYS-AUT-004 → design-requests; ST-AUT-003 → design-workspace | SYS-INT-001 PASS; SF-REL-002 FAIL; SQL `design_request_submission`, `design_fee_allocation` |
| MFG-05 | FR-007, FR-009 | T05-4 | SYS-AUT-004 → design-assessment, design-requests | SYS-INT-001 PASS; SQL `design_request_committed_due`, `design_request_lead_link` |
| MFG-05 | FR-010, FR-011, FR-019, FR-020 | T05-5 | ST-AUT-003 → design-workspace | SYS-E2E-002 rewritten 2026-12-22, run pending (earlier PASS was on the retired review loop); SQL `lead_design_readiness` |
| MFG-05 | FR-014, FR-023, FR-024 | T05-6 | SF-AUT-004 → design-segmentation, design-segmentation-http, design-model, design-vector, design-cutout, design-images, print-quality | SF-AI-004 NOT RUN; SYS-REL-001 PASS |
| MFG-05 | FR-015 | T05-7 | SF-AUT-004 → design-calibration, design-print-surface, design-spin-section, design-model-3d, design-sleeve-pilot | SF-UI-004 FAIL |
| MFG-05 | FR-016 | T05-8 | SF-AUT-004 → design-tryon-http | SF-AI-003 NOT RUN |
| MFG-05 | FR-017, FR-018, FR-021 | Retired | design-requests ("S26 no longer accepts revision requests") | — |
| MFG-05 | FR-022 | T05-9 | SF-AUT-004 → design-print-surface; ST-AUT-002 → design-shapes | — |
| MFG-06 | FR-001–003 | T06-1 | SYS-AUT-005 → order-options, order-buyer-input, order-domain, sample-terms; SF-AUT-005 → analytics-checkout | SYS-INT-002 historical PASS; current-rule run open; SF-UI-005 FAIL; SF-REL-002 FAIL |
| MFG-06 | FR-004, FR-006 | T06-2 | SYS-AUT-005 → order-domain | SYS-INT-003 and SYS-E2E-001 historical PASS; current-rule runs open (test plan §10) |
| MFG-06 | FR-005 | T06-3 | SYS-AUT-005 → payment-reconciliation, cancellation-refund | ST-UI-003 developer PASS; SQL `payment_reconciliation`, `order_refunds` |
| MFG-06 | FR-007 | T06-4 | SYS-AUT-005 → order-domain, cancellation-refund; ST-AUT-003 → design-workspace | SYS-E2E-001 historical PASS; current-rule script update open (test plan §10); SF-REL-002 FAIL (BUG-44) |
| MFG-06 | FR-008 | T06-5 | SYS-AUT-005 → order-domain | SQL `order_timers` |
| MFG-07 | FR-001–002 | T07-1 | SF-AUT-006 → order-format; SYS-AUT-005 → order-options | SF-E2E-002 PASS; SF-UI-005 FAIL |
| MFG-07 | FR-003–004 | T07-2 | SYS-AUT-005 → order-domain | SYS-E2E-001 historical PASS; current-rule rerun open |
| MFG-07 | FR-005–007 | T07-3 | ST-AUT-004 → staff-order-scope | ST-INT-004 PASS; ST-SEC-001 PASS; ST-UI-003 developer PASS; ST-REL-001 developer PASS |
| MFG-08 | FR-001, FR-005 | T08-1 | ST-AUT-003 → sales-pipeline; ST-AUT-007 → staff-menu | ST-INT-002 PASS; ST-SEC-001 PASS; ST-REL-002 PASS; ST-UI-002 developer PASS; ST-E2E-002 PASS (demo login); SQL `sales_pipeline` |
| MFG-08 | FR-002–004 | T08-2 | ST-AUT-003 → sales-pipeline | ST-INT-002 PASS |
| MFG-08 | FR-006–008 | T08-3 | ST-AUT-003 → sales-pipeline | ST-INT-003 PASS; SQL `sales_pipeline_stage_rules` |
| MFG-08 | FR-009 | T08-4 | ST-AUT-003 → sales-pipeline | ST-UI-002 developer PASS |
| MFG-08 | FR-010 | T08-5 | ST-AUT-009 → customer-summary | ST-SEC-001 PASS |
| MFG-08 | FR-011 | — (no own task; `apps/staff/src/lib/quote-requests.ts`) | ST-AUT-003 → quote-requests | SYS-E2E-003 NOT RUN; SQL `dony_quote_requests` |
| MFG-09 | FR-001, FR-003, FR-004 | T09-1 | ST-AUT-004 → contract-pdf; SYS-AUT-002 → storage | SYS-INT-002 historical PASS; current-rule run open; SQL `contract_design_fee` |
| MFG-09 | FR-002, FR-006 | T09-2 | SYS-AUT-005 → contract-template | ST-UI-003 developer PASS; SQL `contract_templates` |
| MFG-09 | FR-007 | T09-3 | ST-AUT-004 → contract-regeneration | SQL `contract_templates` |
| MFG-09 | FR-008 | T09-4 | SYS-AUT-005 → contract-signing | SYS-INT-002 historical PASS; current-rule run open; SQL `contract_signing_challenges` |
| MFG-09 | FR-005, FR-009 | T09-5 | SYS-AUT-002 → notifications | SYS-INT-003 PASS |
| MFG-10 | FR-001 | T10-1 | ST-AUT-005 → batch-policy | SF-UI-005 FAIL |
| MFG-10 | FR-002–005, FR-007 | T10-2 | ST-AUT-005 → batch-policy, batch-lifecycle; ST-AUT-005 → production-planning (v4.2 merge rules, kept for old orders) | ST-UI-004 developer PASS; SQL `individual_plan_capacity`, `production_risk_notices`, `production_wait_notices` (v4.2) |
| MFG-10 | FR-006 | T10-3 | ST-AUT-005 → batch-panel | — |
| MFG-10 | FR-008 | T10-4 | ST-AUT-005 → batch-policy | — |
| MFG-10 | FR-009 | — (no own task; `packages/domain/production/batch-store.ts`) | ST-AUT-005 → batch-run-orders | — |
| MFG-10 | Official delivery date (US-3.3, §5.3; no FR) | T10-5 | SYS-AUT-005 → order-owner-answers | — |
| MFG-11 | FR-001–002 | T11-1 | ST-AUT-006 → analytics-http, analytics-overview, analytics-reporting-window, analytics-records | ST-INT-001 PASS; SYS-INT-003 PASS; ST-UI-004 developer PASS; SQL `analytics_results` |
| MFG-11 | FR-003 | T11-2 | ST-AUT-006 → analytics-export, analytics-export-http, analytics-export-request, analytics-funnel-export, analytics-worker, analytics-maintenance, analytics-xlsx | — |
| MFG-11 | FR-004 | T11-3 | ST-AUT-006 → analytics-funnel, analytics-funnel-http, analytics-journey-funnel, analytics-intents-http, analytics-order-approval, analytics-waiting, analytics-waiting-http; SF-AUT-005 → analytics-entry, analytics-journey, analytics-attribution, analytics-checkout-attribution, storefront-web-analytics | SQL `analytics_journeys`, `analytics_product_entries`, `analytics_checkout`, `analytics_service_journeys`, `analytics_journey_retention` |
| MFG-11 | FR-005 | T11-4 | ST-AUT-006 → analytics-explain, analytics-explain-query | ST-AI-001 developer retest PASS, BUG-75 Resolved. ST-AI-002 isolated PASS. SYS-REL-001 PASS |
| MFG-12 | FR-001–002 | T12-1 | ST-AUT-008 → system-ops | System Admin UI audit excluded from Cycle 5 |
| MFG-12 | FR-006–008 | T12-2 | ST-AUT-008 → system-ops | System Admin UI audit excluded from Cycle 5; SQL `system_configuration` |
| MFG-12 | FR-003–005 | Retired | system-ops ("backup as unavailable") | — |
| Cross-cutting | NFR, test plan §8 | TX-1 | SYS-AUT-003 → sequential-queries, telemetry | SF-MON-001, SF-MON-002, ST-MON-001, ST-MON-002, SYS-MON-001–004 PASS (8/8) |

Remaining functional coverage gaps (C-24) include a Batch v5 run on the real database (`batch-lifecycle` uses a stand-in). SYS-E2E-002 was rewritten for final-design publication on 2026-12-22 and still has to be run. MFG-03 FR-009, MFG-04 FR-028, MFG-09 FR-007 and MFG-10 FR-006 have automated tests since 2026-12-22.

### 0.5.1 Must stories: acceptance criterion → automated test (2026-12-22)

The number before a file is the acceptance criterion in that story's list in the module spec. Files are `tests/*.test.mjs` unless marked SQL. The last column names criteria that no automated test checks; the case in brackets is the manual or integration case that covers them, whatever its latest result. MFG-05 US-2 has no numbered criteria.

| Must story | Criterion → test files | No automated test |
|---|---|---|
| MFG-01 US-1 Register | 1 registration-http; 2 registration-http; 3 registration-http; 4 registration-http, auth-http; 5 auth-http; 6 registration-http | — |
| MFG-01 US-2 Log in | 1 auth-http; 2 auth-http; 3 auth-http; 4 auth, design-model; 5 auth-http, scaffold; 6 auth-http, staff-proxy; 7 staff-accounts, verification | — |
| MFG-01 US-3 Forgot password | 1 auth-recovery-http; 2 auth-recovery-http | — |
| MFG-01 US-4 Reset password | 1 auth-recovery-http | 2 (two uses at the same moment) |
| MFG-01 US-5 Log out | 1 auth-http, scaffold; 2 auth-http | — |
| MFG-01 US-6 Notifications | 1–5 notifications; 6 order-emails (the two emails) | 6 (one notice per event) |
| MFG-04 US-1 Catalog | 1 catalog-query; 2 catalog-query, catalog-structure | 3 and 4 (page behaviour; SF-UI-007) |
| MFG-05 US-1 Design | 2 design-shapes (server rule); 4 print-quality; 5 design-http (the save itself) | 1, 3, 6 (editor behaviour; SF-UI-004) |
| MFG-05 US-3 Saved designs | 1 design-http (list and ownership) | 2 and 3 (labels and reordering; SF-UI-004) |
| MFG-06 US-1 Create order | 1 order-options; 2 order-options; 3 order-buyer-input, sample-terms, catalog-structure; 5 print-quality, order-already-placed | 4, 6, 7, 8 (5, 6: SYS-INT-002) |
| MFG-06 US-2 Sample | 1 sample-terms; 4 batch-policy (the deadline), SQL `order_timers`; 5 order-domain; 6 order-owner-answers | 2, 3, 7 (2, 3: SYS-INT-002) |
| MFG-06 US-3 Contract and deposit | 1 contract-regeneration, contract-pdf; 2 contract-signing; 3 order-domain; 6 order-owner-answers | 4 and 5 (SYS-INT-003) |
| MFG-06 US-4 Deliver and complete | 1 order-domain; 2 order-domain; 3 order-domain, SQL `order_timers`; 4 order-domain; 5 order-domain; 6 order-domain, SQL `order_timers` | — |
| MFG-06 US-5 Cancel | 4 cancellation-refund (the refund amount); 7 order-domain | 1, 2, 3, 5, 6, 8, 9, 10 (SYS-E2E-001, script outdated) |
| MFG-06 US-6 Refund | 2 order-domain, cancellation-refund; 3 order-domain, SQL `order_refunds`; 5 SQL `payment_reconciliation` | 1 and 4 (SYS-INT-003) |
| MFG-07 US-1 Track orders | 2 order-format (plain labels) | 1, 3, 4, 5 (SF-E2E-002) |
| MFG-07 US-2 Cancel order | 7 order-domain | 1–6, 8, 9 (same rules as MFG-06 US-5) |
| MFG-07 US-3 Update status | 1 order-domain; 3 order-domain; 4 order-domain; 6 order-domain (skipped transitions) | 2, 5, 7, 8 (ST-INT-004 covers access and stale versions) |
| MFG-09 US-1 Generate contract | 1 contract-regeneration; 2 contract-regeneration; 3 contract-regeneration; 4 contract-template; 5 contract-pdf, contract-template | — |
| MFG-09 US-2 Sign contract | 1 contract-signing; 2 contract-signing (name and code); 4 storage (expiring link) | 3 (voided and kept) |

## 0.6 Open questions from this plan

Recorded in [spec-sync §8 "Cần hỏi"](spec-sync.md#8-cần-hỏi) and answered on 2026-12-22 (C-24 test gaps remain): C-22 (constitution ratification date), C-23 (constitution versus current practice), C-24 (test mapping and coverage gaps), C-25 (AGENTS.md current step and read-only rules out of date). Earlier questions C-01 to C-21 still apply.

**Bilingual catalog · 2026-12-22.** On branch `dev-ak-catalog-bilingual`, Sales Admin can edit Vietnamese and English copy for the same product. Storefront Catalog, Finder and product details use the selected language. The shared class database has English copy for 12 Published products and four shared fabric profiles in migration `20261222055118`. The backfill retains existing product version numbers and commercial snapshots. Local Staff save and reopen and Storefront EN/VN checks passed. Products without English copy use their Vietnamese content. Sol fixed the follow-up locale audit findings in Finder, S24 design requests, S15 product details and Staff Product. The Luna reviewers rechecked EN/VN on localhost, including all 12 product details. S15 labels and controls now use the selected language on the first render. Luna verified all 12 details in EN and VN with JavaScript disabled and rechecked hydrated controls in both languages. Owner approved merging into dev. Application deployment remains pending.

**Sales Product view · 2026-12-22.** On branch `dev-ak-sales-product-view`, the owner approved a read-only Product area for Sales that follows the Sales Admin layout: list with photos, search, category filter and sorting, plus a detail page at `/consultant/products/{id}`. Sales sees Published products only. Unit cost, production settings, version data and every edit action stay with Sales Admin, enforced on the server. No migration. Localhost passed on both areas with a multi-role account, in English and Vietnamese, on desktop and phone width. Open: a browser check with a Sales-only account.

**Storefront checkout · 2026-12-22.** S30, the batch quotation, large-order quote requests, S33 and the PendingContract view use the My orders header and cards. The form shows the base price for the selected quantity. Quotation and summary share the fee breakdown from the server. Summary includes sleeve print sides and skips sample instructions when the order skips a sample. Approved for integration into `dev`. Pricing, signing and payment rules are unchanged.

**S31 batch choice · 2026-12-27.** Owner request on `dev-nhm-order-mode-options`: all three choices show without a date, open batches are listed by closing date with a from/to filter, and a new batch can be started even when one with the same target is open. A needed-by date is required, at least 8 days ahead (12 with a sample); it is asked on the order form and saved in `orders.needed_by` (migration `20261227145935`, applied). Batch consent is given in a policy dialog after scrolling to the end, and Order Summary counts down the 30-minute price hold. S31 and MFG-10 were updated to match.

**Three catalog colours restored · 2026-12-22.** The owner withdrew the palette expansion. Migration `20261221175944` restored White, Black and Navy on the shared class project across 12 Published products and 27 product/material listings, with prior snapshots retained. The temporary colour preview and swatch changes were reverted. The reflective vest retains both silver bands in 3D.

**Reflective vest and eight catalog colours · 2026-12-22.** The owner approved Grey, Burgundy, Royal blue, Green and Orange for every fabric in the synthetic catalog. The shared class database has eight colours on each of 27 material listings across 12 Published products. Migration `20261221175232` creates new product versions and preserves previous snapshots. The new shades render in 3D and use a labelled white reference when an exact Flat photo is unavailable. The vest has two silver bands on the 3D garment. Localhost verified selection, design save and an Orange vest quote. Production fabric approval and colour-specific Flat images remain open.

**Chuyển n8n · 20/12/2026.** Localhost và các tích hợp đang dùng trên Vercel đã chuyển sang `group-b-final`. Preview nhánh `dev` đạt kiểm thử Dony AI v2 và Analytics trên commit `44b6615e`. Hai domain Production tiếp tục dùng commit `main` `e362d228` và đạt kiểm thử Copilot v1, Personal-photo Try-on và Analytics. Subject Segmentation dùng trên localhost. Synthetic Try-on giữ inactive. [Danh sách workflow đích](../../integrations/n8n/README.md#destination-drafts--20-december-2026)

**Homepage hero T-shirt · 2026-12-21.** The hero T-shirt (white, navy, black) now uses the real 3D tee model instead of the turntable photos, and the other hero garments no longer show a double edge while turning (branch `dev-thanh-home-tee-3d`). It runs on the shared `spin-controller.ts` from PR #175. The owner approved the turn on 2026-12-22. Open: the Miora/Hy3D commercial terms now also cover the homepage.

**Homepage studio 3D · 2026-12-22.** On branch dev-ak-home-design-3d, the nine product choices load the GLB assets used by Design, with White, Black and Navy fabric. The demo uses DONY artwork and retains a centre-chest choice for T-shirt and Polo. The own-logo link opens Catalog for product selection and design. Product changes keep the current model turning until the replacement is ready, then swap at the same turn angle like the homepage hero. Work shirt and Safety vest show the demo mark above the left chest pocket. The Design photos serve as the fallback. Open before release: confirm Miora/Hy3D commercial terms and coordinate the overlapping assets with dev-ak-remaining-3d.

**My designs filters · 2026-12-21.** The Saved tab filters by Product and Status (Ready to order, Product updated, Not available to order), the same rule as the card and its Order button (branch `dev-thanh-design-filter`).

**Polo sleeves, part colours and approval PDF · 2026-12-21.** Owner request on branch `dev-ak-polo-sleeve-design`, pilot on the `polo` style only. S20 adds Left sleeve and Right sleeve tabs (90 × 90 mm area per order size, artwork or text, rotation −180° to 180°), collar and sleeve-cuff colours chosen from the fabric's own colours, a warning under 150 dpi, and in Mockups a two-page "Download approval PDF" (front, back, left side, right side, then each artwork with side, X/Y, print size, rotation and dpi). A fitted sleeve and collar model (`polo-spin-v1/rig.json`) hides chest prints behind a sleeve turned toward the camera. Before, they showed on top of the sleeve and looked like they floated. Sleeve prints and part colours are stored in the design configuration, not in `design_placements`, so order pricing and order checks ignore them. Open: Dony must confirm the sleeve print area, part colours and sleeve print method before other styles or orders use them; logo vectorisation is not built; text reopens as an image; no production build was run. **Update 3D (same day):** the polo's 360° view, its Shaped thumbnails and the approval PDF now come from a real 3D model (Tencent Hy3D, made by the owner on Miora) with collar and cuffs as separate parts and prints as decals on the cloth (`polo-spin-v1/model.json` + `model.glb`, `model-view.tsx`, three.js 0.187.0). Other styles keep the photos until they get a `model.json`; the uncommitted AI how-to is `prototypes/mockup-3d/hy3d/HUONG-DAN-AI-3D.md`. Open: confirm Miora/Hy3D commercial terms before release.

**Short-sleeve shirt and sports top 3D · 2026-12-21.** `shirt_short` and `sport_top` now use real 3D models for 360°, shaped views and the approval PDF, with front and back prints aligned to the Flat photos. Localhost passed with unsaved Black drafts. Open: no garment-edge outline for these two styles yet, and Miora/Hy3D commercial terms.

**Remaining spin templates in 3D · 2026-12-22.** On `dev-ak-remaining-3d`, the owner supplied eight geometry-only GLBs for the apron, baseball cap, two jackets, band-collar polo, workwear top, reflective vest and office shirt. Each is paired with a print projection calibrated from its turntable. The apron and cap have front print projections. The office shirt template also serves the long-sleeve shirt key. Flat-photo landmark alignment remains open for these eight templates. The vest's 3D model shows the garment shape without reflective colours. Miora/Hy3D commercial terms remain open before release.

**Crew-neck tee 3D · 2026-12-21.** The owner supplied a Miora GLB for `tee_crew_short` and asked to add it on the current `dev-ak-polo-sleeve-design` branch. S20 Mockups now uses the model in `tee-spin-v1` for 360° rotation and shaped views, with front and back prints calibrated to the existing tee template. Localhost passed a full rotation with distinct artwork on both sides. The sleeve and trim pilot remains scoped to polo. Confirm Miora/Hy3D commercial terms before release.

**Flat/3D colour and no-print zones · 2026-12-21.** Owner-approved update on the same branch. S20/S22 use calibrated White, Navy and Black mid-tones, show polo collar and cuff colours in Design and Mockups, and give each polo sleeve its own background aligned to the 3D print coordinates. The sleeve surface replaces the 90 × 90 mm pilot box, and old drafts retain their physical positions on reopen. S19 authors no-print zones only. Design, Save and checkout for new saved designs check the garment surface, selected size and red exclusions. Existing approved snapshots retain their original checkout geometry. Dony still needs to confirm sleeve printing and trim colours before production.

**Flat/3D placement alignment · 2026-12-21.** Front and back prints on the polo and crew-neck tee now map from the selected Flat photo's calibrated print frame through corresponding garment landmarks on the 3D model. The polo front uses the button placket as an additional vertical landmark. The 360° view, Shaped views, 3D editing and approval PDF share this projection. The placement stored in millimetres remains the source for design and order checks.

**Showroom look · 2026-12-19.** Owner request on branch `dev-thanh-showroom-ui`: S14 and S15 get a new look. Catalog opens with a clothes rack (garments edge-on, turning to the front when pointed at) whose category signs choose what hangs on it and in the grid, with the kangaroo mascot beside it describing the garment in view, one colour switch (White/Navy/Black) for the whole page, and filters in a panel instead of the sidebar. Product detail has a 360° stage (24 photos, downloaded only on request), a quantity that can be typed or dragged, with price steps, and print methods that do not fit are folded away. Prices, filters and rules are unchanged. SKU and sizes now show on the product page only, not on cards. Owner approved on 2026-12-19.

**Design tool review · 2026-12-19.** Owner request on branch `dev-ak-design-tool-ux`: S20 gains rulers with a crosshair, Quick placement that keeps the size, per-artwork locks (Mockups starts locked) and a text tool. Text is saved as an image artwork and counts toward the five-artwork limit; after reopening it cannot be retyped. Mockups dragging is no longer blocked by redraws. Try on shows the personal photo panel on the right with a camera option. Round 2: personal try-on results now stay while the workspace is open, also after design edits (labelled "Earlier design" until "Try on again with new design"). This replaces S20 acceptance scenario 6 for try-on results. The 360° button turns the shirt until it is stopped, helper text sits behind (i) tips, and the editor fits 375 px phones. Round 3: Save keeps the customer in the editor (replaces S20 action 5, routing to the gallery; Save & order still opens the order page), and a customer can download their own try-on preview (S23 element 7). Side panels close and resize, Quick placement adds Centre chest, and a Place button hides the selection. Open: camera capture and a real try-on in a full browser, saving a design with text, `npm run build`, and owner review of the four rules.

**Pipeline auto-refresh · 2026-12-18.** The Staff Sales Pipeline and case page refresh every 15 seconds while visible and at once on return to the tab; refreshing pauses after 5 minutes without input (branch `dev-thanh-pipeline-auto-refresh`).

**Order entry points · 2026-12-17.** Orders can also start from My orders, a finished order ("Order this design again") and a product page ("Order your saved design"). All use the existing order form and its eligibility rules. My orders also offers reorder per finished order, or the reason it is unavailable (branch `dev-thanh-reorder-list`). Open: orders without a sample still show sample-approved text.

**Order form prefill · 2026-12-17.** The order form fills in buyer and delivery details from the Customer's latest order. The same branch, `dev-thanh-order-prefill`, fixes a 503 that blocked the order form for every Customer since `76821fc`; release it with priority.

**Design and order versions · 2026-12-17.** Owner decision: a price-only product change keeps saved designs orderable at the new price, and placed orders keep their price and continue. A design must be saved again only when its fabric, colour, print options, sizes or print areas changed. The check lives in `app_private.orderable_product_version`. Branch `dev-thanh-design-version-fix`; a signed-in walkthrough is still open.

**Dony AI primary workflow · 2026-12-16.** The owner accepted the published shopping workflow `InWn1NtPCeutDvSh` on localhost. It is the primary workflow for the unified chat and is configured for the next Storefront Preview deployment from `dev`. Policy retrieval uses `weavelink-policy-classic` with OpenAI `text-embedding-3-small`. The previous deployment retains its configuration until a new deployment, and Production remains on the earlier workflow pending release. See the [workflow runbook](../../integrations/n8n/README.md#primary-dony-ai-workflow) for setup and rollback.

**Testing handoff · 2026-12-13.** Follow the [test plan](../testing/test_plan.md) and [system report](../testing/test_report.md). The original case sheets and acceptance notes are now incorporated into the reports. Next, cross-check remaining build-log entries and raw evidence, then pin the local baseline. Existing acceptance gates, the S31 decision and deferred features remain open. Keep independent retests and the R6–R8 cross-check before R10 rehearsal. Historical file paths in the log refer to the revision at execution.

**Automated testing · 2026-12-15.** Quốc Anh is the team's only tester and edits the test registers and reports; Thanh keeps the `SF-PERF` IDs. Branch `dev-qa-test-automation` opens Cycle 1 at `07b9a1b`: [SF-AUT-001](../testing/test_evidence/storefront/01_automated/SF-AUT-001_storefront-typecheck-build/run-001_2026-12-15/result.md), [ST-AUT-001](../testing/test_evidence/staff/01_automated/ST-AUT-001_staff-typecheck-build/run-001_2026-12-15/result.md) and [SYS-AUT-001](../testing/test_evidence/staff/01_automated/SYS-AUT-001_repository-test-suite/run-002_2026-12-15/result.md) pass (409/409 tests, both builds). Build both apps before `npm test`: the scaffold test starts the existing builds. Row C is done: all 80 test files (409 tests) are mapped to 16 requirement cases by [tools/aut_cases.mjs](../../tools/aut_cases.mjs) and pass; every module MFG-01 to MFG-12 has automated coverage. Integration started on `dev-qa-integration-tests` (stacked on the unmerged PR #96): scripts in `tests/integration/` call the local apps, which use the shared class Supabase, and write `result.md` themselves. SF-INT-001, ST-INT-003 and SYS-INT-001 pass. ST-INT-002 was BLOCKED by an out-of-date UAT Sales password in `.env` and passed on retest on 2026-12-16 after the password was taken from `weavelink-guideline.md`. That guideline commits plaintext passwords for four test accounts, against AGENTS rule 4; the lead should move them out of the repository and rotate them. UAT is deferred at the lead's request until the current fixes are merged. ST-INT-001 (S47 KPIs) passes against an independent SQL oracle, so all five integration cases pass. Next: integration for orders, contracts and payments (MFG-06/07/09), then E2E (`SYS-E2E-002+`).

**QA Cycle 3 · 2026-12-17.** Branch `dev-qa-cycle3` tests `dev` at `1e977f7`. All 20 automated cases pass (446/446) and six of seven integration cases pass; SF-INT-002 fails on BUG-17. The order flow up to the deposit (SYS-INT-002) found BUG-18 to BUG-21. At that commit, sample revisions and orders with a paid sample returned 503 (BUG-18, BUG-19). The browser design request journey (SYS-E2E-002) passes. On 2026-12-18, at `97b68bb`, cancellation and refund (SYS-E2E-001) pass, and two Sales users are kept apart (ST-SEC-001) except for BUG-24: a Sales can log an interaction on a lead without an owner. The full order to Completed (SYS-INT-003) passes. BUG-18 and BUG-19 are fixed on branch `dev-qa-sample-fee-fix`: migration `20261217191055` is applied to the shared database, and order pages show the sample fee. BUG-22 is verified. Branch `dev-qa-order-lead-guards` fixes BUG-20 (a rejected design cannot be approved again), BUG-21 (a replaced quote cannot be ordered) and BUG-24 (migration `20261217192959`, applied to the shared database). The same branch fixes BUG-17 (catalog API price sort) and BUG-23 (design request form text). No Cycle 3 defect is open. The final regression (C3-13) passed 32/32 on `dev` `b68bc51` on 2026-12-18. The release review (C3-14, 2026-12-19) in the [system report](../testing/test_report.md#release-review) recommends a classroom demo on conditions and no real-user release; the decision is the lead's. PRs #126 to #133 reached `dev` after C3-13, so the final regression must be rerun on the release commit; at `d09cd3c` only the automated checks were repeated (464/464). The [QA tracker](../testing/qa-tracker.md) holds the plan and the steps that need owner approval. BUG-17 to BUG-24 are tracked in the [Storefront](../testing/test_evidence/storefront/bug_report.md) and [Staff](../testing/test_evidence/staff/bug_report.md) defect registers.

**QA Cycle 4 · 2026-12-21.** The lead assigned interface and accessibility (05), reliability (08) and AI (09) testing to Quốc Anh; monitoring (10) is outside that scope. Branch `dev-qa-ui-reliability-ai` tested `dev` `8e1c2d7`: 22 cases, 3 PASS, 14 FAIL, 1 N/A (S02 removed), 4 not run (ST-UI-005 waits for the lead; SF-AI-003, SF-AI-004 and ST-AI-001 deferred to save AI credit). 24 defects opened, BUG-25 to BUG-48, all open (10 Medium, 14 Low). The server side held in every reliability case. Owner decisions needed on BUG-30 (contact details, 30- versus 10-piece minimum) and BUG-44 (cancelling a free order from a design request). The app caps each AI webhook address at 100 calls in the shared database (`MFG04_AI_REQUEST_BUDGET`); the Copilot address has about 42 left for the whole team. Results and risks R11 to R14 are in the [system report](../testing/test_report.md#cycle-4-update-c4-18); plan in the [QA tracker](../testing/qa-tracker.md).

**Storefront UAT · 2026-12-22.** Branch `dev-qa-storefront-uat`, local apps at `dev` `477efc14`. [Seven cases](../testing/test_evidence/storefront/test_report.md#storefront-uat-on-2026-12-22): 4 PASS, 1 FAIL, 1 BLOCKED, 1 NOT RUN, run by an AI agent, member acceptance pending. BUG-61 to BUG-71 opened. **BUG-61 decided the same day:** a Customer who is unhappy with the sample talks to Dony outside the website, so the page stays as it is; the PRD, MFG-06 and some texts still describe a revision request. BUG-62 to BUG-71 are fixed on `dev-qa-uat-fixes` ([fix check](../testing/test_evidence/storefront/04_uat/UAT-fix-check_2026-12-22/result.md)). Reruns the same day: all seven cases PASS on their latest run; SF-UAT-002 and 006 finished at `c8a56c52`. BUG-73 (refund promise in the contract) and BUG-74 (old address and phone in the contract and emails) are open and need an owner answer. Quốc Anh (QA) accepted all seven results on 2026-12-22. Next: reviewer confirmation of BUG-62 to BUG-71.

**E2E tooling · 2026-12-16.** Branch `dev-qa-tracker` (with the QA tracker) adds `@playwright/test` 1.65.2 (exact, released 2026-12-01; the newer 1.66.0 was under two weeks old) as a dev dependency with Chromium only. Config in `tests/e2e/playwright.config.mjs` refuses non-local origins and writes output to the git-ignored `.local/e2e/`. Run `npm run test:e2e` with both dev servers running. A two-test smoke check passes; journey cases (`SYS-E2E-002+`) come next.

**Monitoring cases · 2026-12-21.** Branch `dev-thanh-monitoring-tests` adds health routes, request IDs in API errors and JSON logs, local metrics, three alerts and failure rehearsals for Storefront and Staff on the isolated target. All six 10_monitoring cases pass ([Storefront](../testing/test_evidence/storefront/test_cases.md), [Staff and shared](../testing/test_evidence/staff/test_cases.md)); procedure in [monitoring/](../../monitoring/README.md). Request logs and metrics stay off on hosted sites. Merged in pull request 154 and rerun on merged `dev` `f74f522b` with the same result. Branch `dev-thanh-hosted-readonly` adds a read-only watch of both hosted sites with two alerts ([SYS-MON-003](../testing/test_evidence/staff/10_monitoring/SYS-MON-003_hosted-sites/run-001_2026-12-21/result.md)) and the first read-only checks of hosted Production. Branch `dev-thanh-sequential-queries` records the logs, CPU and memory seen inside Vercel ([SYS-MON-004](../testing/test_evidence/staff/10_monitoring/SYS-MON-004_vercel-logs-cpu-memory/run-001_2026-12-21/result.md), FAIL) and removes the parallel database queries behind the warning found there. Branch `dev-thanh-hosted-503` turns the Staff contracts 503 into a proper refusal and logs why an AI chat call fails. Pull request 160 released both fixes: the warning and the contracts 503 are gone and SF-UI-002 passes.

**Production monitoring · 2026-12-22.** [SYS-MON-004 run-004](../testing/test_evidence/staff/10_monitoring/SYS-MON-004_vercel-logs-cpu-memory/run-004_2026-12-22/result.md) remains **FAIL**. The owner reported the switch to Dony AI v2. The typed café polo question passed, as did the Staff cancellation notice and the contracts refusal after PRs #161 and #164 reached `main`. For [BUG-49](../testing/test_evidence/storefront/bug_report.md#bug-49), An Khánh needs to [verify the Storefront Production variables](../../integrations/n8n/bug-49-segmentation.vi.md) and redeploy the same commit if settings change. The workflow is published. Production configuration and the live retest remain unverified.

The five Staff image 404s came from two pending seed covers. Branch `dev-thanh-staff-image-404` filters image references through the same asset policy as the image endpoint. After release, check the list and editor for `WL-WORK-005` and `DEMO-PANTS-006` as Sales Admin. Verify no requests for pending images and a working published cover. Repeat monitoring with deployment SHAs, runtime error logs and exports covering the last action. An approved SLO, longer log retention, continuous hosted monitoring and signed-in Staff checks ST-E2E-001 and ST-E2E-002 remain open.

**Monitoring · 2026-12-15.** Branch `dev-thanh-grafana-monitoring` adds the local Grafana/Prometheus/k6 dashboard in [monitoring/](../../monitoring/README.md). The stack runs locally and all panels were checked with a small k6 run against Prometheus itself. Branch `dev-thanh-isolated-load` adds an isolated Storefront target and the [first local load run](../testing/test_evidence/storefront/07_performance/load/SF-PERF-002_storefront-local-load/run-001_2026-12-15/result.md) up to 20 users. The [local stress run](../testing/test_evidence/storefront/07_performance/stress/SF-PERF-003_storefront-local-stress/run-001_2026-12-15/result.md) first suggested 35 users; [repeated runs](../testing/test_evidence/storefront/07_performance/stress/SF-PERF-003_storefront-local-stress/run-002_2026-12-15/result.md) place degradation between 40 and 50. Duplicate footer reads were removed without a measurable latency gain, so the bottleneck is still unidentified. Staff, spike, endurance and SC-006 remain open. Load runs still follow test plan §7.

**Storefront shopping AI · 2026-12-16.** The AK branch merges comparison, product questions and policy entry into one chat. The n8n routing draft needs budget verification and live acceptance before cutover. The policy lane currently returns a missing-source response pending approved Dony content and Pinecone retrieval. Confirm the public support email before enabling that part of the escalation message.

**AI Chat follow-up · 2026-12-16.** The owner now requires sign-in for all AI chat actions, including comparison. The catalog opens the shared transcript through Shop with Dony AI. History persists by customer account; only the five most recent context exchanges are sent to the workflow. The previous guest-comparison and session-history wording in the baseline spec needs reconciliation with this decision.

**AI suggested questions · 2026-12-16.** The shared workflow draft now generates follow-ups in a separate model call using the five latest saved account exchanges. The Storefront omits suggestions when the generator is unavailable. For an English comparison follow-up, the Storefront can still answer supported technical questions directly from current catalogue facts if the router fails. The active n8n webhook still needs the draft cutover and live verification.

**Product lookup · 2026-12-16.** Ask about products uses the catalogue lane directly. Exact Published product names in either language and exact SKUs can return a product card and factual summary from Storefront, even while the routing workflow awaits cutover.

**AI chat history · 2026-12-16.** Signed-in customers can create a blank conversation, reopen saved conversations and expand or shrink the panel. The class database migration retains existing transcripts and assigns each its own conversation ID. Workflow context is scoped to the selected conversation.

**Comparison and policy chat · 2026-12-16.** New comparisons retain the table data beside the saved verdict. Older transcripts can recover an explicitly labelled current-catalog table when the named products are uniquely matched and Published. Explicit policy questions and recognised print-ordering questions return the missing-source reply until approved policy retrieval is connected.

**Order form redesign · 2026-12-18.** Owner decisions: the order form asks for the buyer's own phone and email, the company signer's position, and a province and ward from the official list; an Individual gives a citizen ID when placing the order. Rules are in S30, S33, MFG-06 and MFG-09. Merged in PR 127; migration `20261218220000` is applied to the class database. PR 128 then split the contract address into province, ward and street. The `data/` model, schema and seed list the new columns, table, Individual buyers and sample fee (PR 129); branch `dev-thanh-data-prices-buyer-type` adds the declared buyer type on requests and leads and makes sample orders follow the current price tiers. Open: legal review of the citizen ID; refresh the address list when the next wards are established (Lâm Đồng, TP. Hồ Chí Minh, Đà Nẵng, Thái Nguyên, Khánh Hòa and Gia Lai have proposals).

**Formal contract form · 2026-12-18.** Contract PDFs follow the usual Vietnamese contract form, and the four Active templates have longer bodies (text in docs/build/contract-templates). Migration 20261218090000 is applied (active: vi v3, en v2). Open: Dony tax ID, representative and position; legal review.

**n8n shopping workflow draft · 2026-12-16.** Catalogue Copilot in group-b-3 now has distinct input protection, tool-free intent classification, product, comparison, missing-policy, outside-scope and follow-up paths. The validated draft preserves the v1 Storefront contract. Local graph tests use synthetic model responses. Live Cloud acceptance remains pending verification of trial balances. The published version and webhook configuration have not changed.

**Local Copilot test · 2026-12-16.** The branched workflow has a separately published Header Auth test copy in group-b-3. Local Storefront points to that copy. The shared deployment webhook remains on the original workflow. Cloud model execution and retrieval are pending. The Vietnamese demo-policy PDF is ready for review and indexing.

**Pinecone policy retrieval · 2026-12-16.** Local test Copilot now has a published policy branch for weavelink-policy-classic with the owner-confirmed OpenAI text-embedding-3-small model. The default namespace is assumed. Storefront opts in locally and still requires checked sources. Synthetic tests passed; Cloud retrieval remains unverified pending quota confirmation.
**Dữ liệu demo · 16/12/2026.** Chủ dự án duyệt bảng tên thật cho tài khoản, đơn, địa chỉ và mẫu hợp đồng trên cơ sở dữ liệu lớp, và chọn mã SKU tiền tố `WL-` thay `DEMO-`. Sản phẩm được đổi qua phiên bản mới, không sửa bản lưu cũ. Sản phẩm đã lưu trữ, yêu cầu thiết kế và snapshot trên đơn giữ nguyên. Công cụ trong `tools/` và seed `data/` vẫn dùng `DEMO-`. Chi tiết ở build log.

Cập nhật: 2026-11-09. Trạng thái: stack, hai deployment và roadmap đã được chủ dự án duyệt; scaffold được cho phép. Supabase Auth cho đăng nhập, đăng ký/xác minh và khôi phục mật khẩu đã được chủ dự án chọn. Chủ dự án cho phép dùng project Production-marked hiện tại làm môi trường test của bài môn học; không coi đây là phê duyệt phát hành cho người dùng thật.

Storefront và Staff CRM là hai website có domain, application root và Vercel project riêng trong cùng repository. Chốt Next.js, React, TypeScript, HTML/CSS, npm workspaces, Supabase, n8n và Vercel. Supabase Auth được chọn cho mật khẩu/email token theo quyết định 2026-11-09; kiểm chứng tích hợp trên development vẫn còn mở.

**Đối chiếu Thành · 27/11/2026.** Đã kiểm đơn, hợp đồng, giao dịch và kỳ S47 trên nền `dev@a090093`. Nhánh đối chiếu sửa cột chiết khấu đơn ghép cho báo cáo mới. Bước tiếp theo là review qua dev và ghép bằng chứng của nhóm. [Bộ số liệu và các mục còn mở](../testing/test_report.md#integration-review).

**Bàn giao Thành · 21/11/2026.** S47 đã có bảng hoàn tất theo thời điểm hoàn tất, ghi nhớ bộ lọc riêng cho từng tab, gồm cả ngày và sản phẩm, khôi phục bước khi quay lại và kiểm tra lại phiên khi tải file. Đã đối chiếu trên localhost với Sales Admin. Xem [ma trận S01–S50, vận hành và điều kiện đóng từng mục](../testing/test_report.md). AI S47 đã đối chiếu trên localhost qua n8n. Các việc còn mở gồm worker trên môi trường triển khai, đối chiếu của các thành viên và diễn tập restore cô lập. Chủ dự án yêu cầu bỏ qua System Admin trong đợt này. Thành tổng hợp bằng chứng thiết kế từ Quốc Anh, đơn/giao dịch từ Long và tài khoản/quyền từ Khánh. S49 đã có phí vận chuyển và tham chiếu SMTP/VNPay, S50 đã có bộ lọc mã đối tượng/tổ chức. Migration đã áp dụng trên project lớp học. Long còn xác nhận luồng đổi phí, đơn mới và đơn cũ. Email sản xuất tiếp tục hoãn. Chủ dự án đã chọn nút Apply theo đặc tả S47 cho cả hai tab. Chỉnh từng bộ lọc chờ Apply. Nút Clear filters đặt lại bộ lọc của tab hiện tại và chạy báo cáo ngay.

**S47 · Analyze with AI.** Staff dùng một lượt phân loại ngữ nghĩa qua n8n. Backend chỉ hiển thị tác vụ và số liệu được phép trong bản báo cáo đã lưu. Workflow tiếp tục nhận hợp đồng v1 khi các bản Staff cũ còn hoạt động. Kiểm tra lại trên bản tích hợp S47 theo quy trình kiểm thử của nhóm.

**S47 · Tích hợp giao diện và số liệu, 25/11/2026.** Overview có biểu đồ theo chiều rộng và bảng đối chiếu theo ngày. Journey hiển thị thời gian theo vòng mẫu và số lần thử thanh toán theo kết quả trên nhóm đơn của báo cáo. Báo cáo cũ giữ nguyên dữ liệu đã lưu. Để xem các chỉ số mới trên dữ liệu lịch sử, chọn lại kỳ và bấm Apply tạo báo cáo mới.

**n8n · 06/12/2026.** Chủ dự án báo `group-b-2` đã hết hạn. MCP xác nhận `group-b-3` và đã khôi phục năm workflow từ repo. Bốn webhook đã publish với Header Auth và cặp biến local đã chuyển sang đích. Synthetic Try-on tiếp tục inactive. Trên Vercel, đã chuyển cặp Copilot ở Storefront Preview/Production và cặp Analytics ở Staff Production. Xem build log để biết trạng thái redeploy. Nghiệm thu AI còn mở. Xem [bảng workflow đích](../../integrations/n8n/README.md#source-account-restored-on-6-december-2026).

**Staff CRM · 12/12/2026.** Chủ dự án duyệt một Sales Pipeline cho cả hồ sơ khách và tiến độ đơn. Kanban bỏ Qualified, thêm Sample & Contract sau Proposal / Quotation và tự chuyển Closed Won khi xác nhận cọc. Chi tiết đơn mở trong khung Pipeline. Đơn chưa liên kết tìm được bằng mã đơn và bộ lọc của dạng bảng. Sales Admin vào Production Planning trực tiếp. Sales xem đơn hiện được phân công, danh sách khách từng phụ trách, mẫu hợp đồng Active và sản phẩm Published theo quyền tương ứng. Migration đã áp dụng trên cơ sở dữ liệu lớp. Hai chế độ Sales Admin và Sales đã được kiểm tra Anh–Việt trên localhost qua cùng tài khoản đa vai trò. Tài khoản này không có đơn được phân công trong chế độ Sales, nên kiểm tra mở đơn được phép bằng Sales vẫn còn mở.

**Hồ sơ bán hàng · 12/12/2026.** Pipeline hiển thị một thẻ cho mỗi yêu cầu thiết kế chưa ra đơn và một thẻ cho mỗi đơn. Đơn đầu tiên đặt từ bản thiết kế của yêu cầu tiếp tục dùng hồ sơ của yêu cầu, với mã SO là nhãn chính. Đơn phát sinh có thẻ riêng. Cả mã DR cũ và mã SO đều tra được hồ sơ đầu tiên. Khách vẫn đặt đơn từ bản thiết kế đã duyệt theo luồng hiện tại. Sales Admin và Sales đã được kiểm tra trên localhost bằng tiếng Anh. Tài khoản đa vai trò dùng kiểm tra chưa có hồ sơ trong phạm vi Sales.

**Customer CRM · 16/12/2026.** Theo yêu cầu chủ dự án, tab Customer của Staff có trang chi tiết từng khách hàng: đơn đang xử lý, tổng đã thanh toán, giá trị đơn, còn phải thu, lịch sử đơn, thanh toán, yêu cầu thiết kế, Sales phụ trách và bộ sưu tập thiết kế xem được. Đây là phần bổ sung ngoài screen spec. Không có migration. Sales chỉ mở được khách hàng đang được phân công theo chính sách đơn hàng hiện có. Nhánh `dev-ak-customer-crm`. Còn mở: kiểm tra bằng phiên Sales riêng.

**Bộ lọc Sales Pipeline · 12/12/2026.** Mặc định All customers và Today theo giờ Việt Nam. Order date dùng nút chọn khoảng ngày, với nút tắt Today riêng bên phải. Today giữ hồ sơ đang mở tại stage hiện tại và chỉ hiện Won/Lost có mốc đóng trong ngày. Order status cho chọn nhiều trạng thái theo nhóm stage. Nhãn B2C – Individual Buyer thay cho Unclassified ở thanh lọc và tiếp tục dùng nhóm dữ liệu chưa phân loại hiện có.

**Khách B2C và MOQ · 16/12/2026.** Chủ dự án duyệt loại khách Individual (B2C), MOQ 10 cho mọi sản phẩm, tối đa 499 mỗi đơn online (từ 500 hiện "Contact Dony for a quote") và bậc giá 10–49 / 50–99 / 100–299 / 300–499; bậc 10–49 bằng giá bậc đầu cũ +15%. Staff vẫn chỉnh MOQ, tối đa và bậc giá từng sản phẩm; bậc đầu phải bắt đầu bằng MOQ. Đã áp dụng lên `weavelink-database` cho 81 sản phẩm. Còn mở: kiểm thử đặt đơn Individual khi đăng nhập, và năm migration ngày 16/12 chưa có file trong repo.

**Loại khách, áo mẫu và hợp đồng cá nhân · 16/12/2026.** Khách tự khai loại khách ở yêu cầu thiết kế; lead chưa phân loại nhận theo khai báo, Sales Admin vẫn sửa được khi lead ở Lead In. Form đặt đơn tự điền loại khách. Đơn cá nhân trên 99 sản phẩm được gắn cờ cho Sales, không bị chặn. Đơn cá nhân dùng mẫu điều khoản riêng. Áo mẫu bắt buộc và miễn phí từ 50 sản phẩm; dưới 50 là tùy chọn, phí bằng giá một áo ở bậc nhỏ nhất. Sửa áo mẫu lần đầu miễn phí, từ lần hai tính thêm một phí. Còn mở: kiểm thử luồng khi đăng nhập trên localhost.

**Chốt loại khách · 17/12/2026.** Bỏ Reseller Shop; hệ thống chỉ còn khách doanh nghiệp (B2B) và khách cá nhân (B2C). Dữ liệu cũ giữ nguyên nhãn Reseller Shop. Bảng giá đổi sang 100/95/90/85% giá bậc 10–49, có giá vốn và chặn bậc lời dưới 30%. Thiết kế ghép đơn mới (Batch) đã chốt policy nhưng chưa viết spec và chưa làm code.

**Policy Batch (may chung đơn nhỏ) · 17/12/2026 — đã chốt; spec MFG-10 v5.0 đã viết; code lõi xong 18/12/2026 trên `dev-nhm-batch-merge` (còn: panel batch ở trang đơn của khách, tự đóng đơn khi quá hạn phản hồi sample, thông báo thiếu batch, cấu hình S49, capacity profile cho sản phẩm khác ngoài WL-POLO-101).** Thay toàn bộ cơ chế ghép đơn MFG-10 cũ (ưu đãi 5%, chờ 7 + 8–14 ngày làm việc, S31/S32, gợi ý duyệt tay); đơn cũ giữ nguyên.
- Khóa ghép: mẫu áo + loại vải + màu vải; may chung, in/thêu riêng từng đơn. Đơn 10–299 áo, cả B2B và B2C, sản phẩm đã bật batch và có năng lực may.
- Mốc: Batch 50 (giá bậc 50–99, nhận đơn 10–49), Batch 100 (bậc 100–299, đơn 10–99), Batch 300 (bậc 300–499, đơn 10–299). Mức sàn 70% mốc. Batch tối đa = số áo may được trong 5 ngày làm việc. Không tách đơn. Giá đã ký không giảm ngược khi batch vượt mốc.
- Năng lực may đặt sẵn (Staff sửa được): áo thun 200/ngày, polo 120, sơ mi 80, áo khoác 50 (chỉ Batch 50/100), mũ 150; hoàn thiện 1–2 ngày, thêu +1 ngày.
- Flow: chốt thiết kế → tạo đơn, chọn batch → **đăng ký tham gia (miễn phí, không ký, không thu tiền)** → sample nếu cần, làm trong lúc batch mở → batch chốt → **ký hợp đồng + cọc 50% trong 1 ngày làm việc** (hợp đồng có ngày giao chính thức) → đếm đơn đã ký rồi Dony mới mua vải → sản xuất → giao → thu phần còn lại sau khi nhận hàng. Không ký hợp đồng trước khi batch chốt.
- Tiến độ hiện "Sẵn sàng / Đang chờ sample / Mục tiêu". Chỉ chốt sớm khi số sẵn sàng (không cần sample hoặc đã duyệt) đạt mục tiêu. Hạn chốt T tối đa 7 ngày; trước khi chốt chỉ có ngày giao dự kiến.
- Đến hạn dưới mức sàn: báo khách và Sales trên hệ thống; khách chọn chờ thêm (gia hạn 1 lần) hoặc chuyển đặt riêng. Sau hạn ký, nếu số đơn đã ký dưới mức sàn: khách đã ký chọn chờ batch sau, đặt riêng (trả chênh) hoặc hủy hoàn đủ cọc. Đăng ký mà không ký 2 lần trong 30 ngày thì bị khóa tham gia batch 30 ngày.
- Sample = áo thật đúng vải, màu, in. Giá = 2 × giá bậc 10–49 + phụ phí vải/in + phí gửi; thêu thêm phí số hóa (trừ vào đơn). Bắt buộc, miễn phí (trả trước, trừ vào đơn): B2C từ 100 áo, B2B từ 50 áo; dưới mốc là tùy chọn có phí. Làm 1–2 ngày (thêu 2–3), gửi nội thành trong ngày/hôm sau, tỉnh 2–3 ngày. Khách phản hồi trong 1 ngày làm việc sau khi nhận áo, quá hạn đơn tự đóng (mất phí sample, sample còn hiệu lực 30 ngày). Sửa lần đầu miễn phí. Đăng ký có sample chậm nhất T − 5 ngày làm việc (tỉnh T − 6); chưa duyệt khi đến T thì chuyển batch sau; batch không gia hạn vì sample.
- Staff: màn Batch (tiến độ, hạn chốt, batch trống), xác nhận chạy batch một lần, gia hạn tối đa 1 lần hoặc hủy batch; cấu hình bật batch và giá vốn theo sản phẩm, năng lực may, chi phí setup/cắt, % giảm vải theo lô; báo cáo tiết kiệm và lời ròng ghi rõ "ước tính theo thông số đã nhập" (chưa có số thật của Dony).
- Spec đã viết (17/12/2026): MFG-10 v5.0, MFG-06 "Owner decisions 2026-12-17", S30; S31/S32 đánh dấu ngừng dùng, S46 chuyển thành màn Batch. Áo khoác tối đa 250 (50/ngày × 5 ngày). Việc tiếp: làm code. Quy tắc sample đang chạy trên `dev` (bắt buộc từ 50 áo cho mọi khách, phí 1 áo bậc 10–49) sẽ được thay.

**Hợp đồng theo ngôn ngữ · 17/12/2026.** Theo yêu cầu trong buổi làm việc, mỗi mẫu hợp đồng chỉ có một ngôn ngữ (Tiếng Việt hoặc English), không còn mẫu song ngữ. Sales Admin chọn ngôn ngữ trước, rồi chọn mẫu khi tạo hợp đồng. Toàn bộ PDF theo ngôn ngữ đó. Trang 1 là tóm tắt đơn hàng, gồm các bên, sản phẩm, giá trị và thanh toán. Điều khoản của mẫu bắt đầu từ trang 2, cuối hợp đồng có khung xác nhận hai bên. Xem trước dùng dữ liệu mẫu cố định SO-MAU-0001 hoặc một đơn thật, có dấu "Bản xem trước". Lưu hay khôi phục đều tạo phiên bản mới, không ghi đè; hợp đồng đã tạo giữ nguyên phiên bản đã dùng. Sales xem mẫu Active ở chế độ chỉ đọc. Nhánh `dev-staff-ui`. Migration `20261217160000` đã áp lên cơ sở dữ liệu lớp. Còn mở: kiểm tra trên localhost và tạo thử hợp đồng thật bằng tiếng Anh.

## 1. Mục tiêu và căn cứ

Phát triển toàn bộ hành vi đã định nghĩa của MFG-01 đến MFG-11, qua hai giao diện Storefront và Staff CRM. Must/Should/Could/Won't tiếp tục là nhãn ưu tiên của bài nộp MVP. **MFG-12 S49/S50 được mở lại một phần** theo yêu cầu merge PR #29 ngày 2026-11-12; xem trạng thái và các phần chưa xây dựng ở bảng S49/S50 bên dưới. Quyết định trước đó ở §50 được giữ làm lịch sử; spec MFG-12 không đổi.

Căn cứ đã rà soát: AGENTS.md; quy tắc workspace; constitution; PRD; chỉ mục chức năng/màn hình; phạm vi và bảng yêu cầu các MFG; cấu trúc 50 screen specs; kiến trúc; README/review/edge cases/traceability của data; plan cũ; helper Spec Kit và cấu hình repo. Chưa thực hiện kiểm chứng từng trường dữ liệu hoặc xem toàn bộ ảnh mockup. Việc đó thuộc bước chuẩn bị từng lát cắt, trước khi viết code.

Cập nhật 2026-12-22 (spec-sync bước 7): repo hiện chứa 12 MFG, 53 use case (52 đang dùng), 122 mã chức năng theo chỉ mục (116 đang dùng, 6 retired), 57 màn hình (54 có trên web) và data model 102 bảng theo migration; seed `data/seed/` vẫn theo mô hình 75 bảng 2026-11 (C-19). Đây là phạm vi để lập bảng bao phủ, không phải bằng chứng ứng dụng đã chạy. SQLite trong data/schema chỉ là công cụ kiểm chứng bộ dữ liệu.

Nguồn chuẩn:

- docs/spec/: hành vi, quyền, luồng, màn hình và business rules.
- docs/prd.md: ưu tiên và ngoại lệ riêng cho bản MVP.
- data/: mô hình và dữ liệu mẫu dẫn xuất từ yêu cầu.
- docs/build/development-plan.md và docs/build/build-log.md: quyết định, tasks và bằng chứng triển khai; tham chiếu nguồn chuẩn, không thay thế nguồn chuẩn. Không tạo root specs/.

Khi docs và data mâu thuẫn: ghi rõ hai vị trí, nêu tác động, đề xuất thay đổi và chờ quyết định về yêu cầu; không tự chọn một cách hiểu rồi viết code. Tài liệu được phép tiến hóa, nhưng quyền sửa một file cụ thể vẫn phải tuân theo AGENTS.md. Lời cho phép chung rằng tài liệu có thể thay đổi chưa phải chỉ thị sửa toàn bộ docs/spec và data.

## 2. Quyết định kiến trúc và điều kiện tích hợp

| Vấn đề đã có bằng chứng | Hướng đề xuất | Điều kiện hoàn tất |
|---|---|---|
| PRD và MFG-06 BR-019 có ngoại lệ MVP về hủy/hoàn tiền/timer/Overdue | Bản đầy đủ dùng quy tắc đầy đủ, các đơn/quote/contract cũ giữ snapshot; bài MVP được chứng minh bằng mốc phát hành và checklist riêng | Có ma trận chỉ rõ quy tắc nào áp dụng cho release nào; không tạo hai bộ codebase |
| Spec identity quy định cookie HttpOnly, idle 30 phút, absolute 24 giờ, token một lần và thu hồi session; ngày 2026-11-09 chủ dự án chọn Supabase Auth quản lý email/token xác minh và khôi phục | Supabase Auth xác minh mật khẩu và quản lý token/email; WeaveLink giữ role, quyền, session cookie HttpOnly và kiểm soát session ứng dụng | Cloud UAT trên Supabase development phải chứng minh đăng nhập, đăng ký, callback, khôi phục, role gates và thu hồi session; mốc token/email chuyển sang Supabase Auth theo quyết định chủ dự án |
| MFG-12 yêu cầu continuous log archive, backup assets và payment journal ngoài snapshot | Khảo sát năng lực dịch vụ và diễn tập phục hồi sớm | Chọn giải pháp hỗ trợ đúng yêu cầu cùng chi phí; nếu không đáp ứng phải xin đổi yêu cầu trước, không đánh dấu hoàn thành |
| Provider/model AI và giới hạn runtime chưa được chọn | Chọn riêng cho catalog, image processing/try-on và analytical explanation | Có ngân sách, timeout, concurrency, giới hạn kết quả, chính sách dữ liệu và bộ ca đánh giá từ spec |

Không sửa constitution để bỏ test-first hoặc human review. Một agent triển khai được toàn hệ thống theo nhiều lát cắt; việc dùng một agent không thay thế kiểm thử tích hợp và kiểm tra của con người.

## 3. Kiến trúc đề xuất

Kiến trúc đang chạy (2026-12-22) ở §0.3; phần dưới là đề xuất ban đầu, giữ làm lịch sử (VNPay IPN, email outbox qua n8n/SMTP không được làm).

Kiến trúc đã duyệt: monorepo chứa hai ứng dụng Next.js + TypeScript triển khai riêng trên Vercel, dùng chung Supabase PostgreSQL và Storage theo từng môi trường; n8n chạy riêng để điều phối tác vụ. Phiên bản scaffold: Node.js 24 LTS (đã kiểm tra 24.15.0), npm 11.12.1, Next.js 16.4.3, React/React DOM 19.3.1 và TypeScript 5.9.3. Khóa dependency trực tiếp và commit package-lock.json. Không thêm Supabase SDK trước lát cắt sử dụng nó. Next.js được Vercel hỗ trợ trực tiếp: https://vercel.com/docs/frameworks/full-stack/nextjs.

| Website | Vercel project đề xuất | Root Directory | Domain |
|---|---|---|---|
| Storefront | weavelink-storefront | apps/storefront | Domain khách hàng, chọn tên khi cấu hình |
| Staff CRM | weavelink-staff | apps/staff | Domain nhân viên riêng, chọn tên khi cấu hình |

Hai project kết nối cùng Git repository; mỗi project có env, preview, domain và deployment riêng. Vercel hỗ trợ nhập từng directory của monorepo thành project với Root Directory riêng: https://vercel.com/docs/monorepos. Hai subdomain hoặc hai domain gốc khác nhau đều đáp ứng việc tách website; tên cụ thể chưa được chọn.

### Stack hiện hành — nguồn cấu hình trong repo

| Thành phần | Lựa chọn hiện hành | Nguồn kiểm tra |
|---|---|---|
| Runtime/package manager | Node.js 24.x, npm 11.12.1, npm workspaces | `package.json`, `package-lock.json` |
| Web/backend | Next.js App Router 16.4.3, React/React DOM 19.3.1, TypeScript 5.9.3, HTML/CSS | Root và app `package.json`; hai ứng dụng Storefront/Staff |
| Database/assets | Supabase PostgreSQL và Storage; migrations/roles/RLS được kiểm chứng theo lát cắt | `supabase/migrations/`, `supabase/tests/`, checkpoint trong build log |
| Identity/session | Supabase Auth quản lý mật khẩu và email/token xác minh/khôi phục; WeaveLink giữ ánh xạ identity, role/capability và app session | `packages/auth/`, `supabase/migrations/` và bằng chứng auth trong build log |
| Automation | n8n Cloud qua MCP; workflow online và portable JSON/SDK local | `integrations/n8n/`; ngân sách và migration ở §8 |
| Hosting | Hai Vercel projects, root riêng cho mỗi app, Preview trên `dev`, Production trên `main` | Cấu hình deployment và checkpoint đã ghi trong build log |
| Kiểm thử | Node.js test runner, TypeScript typecheck, build hai app và kiểm chứng DB/provider/UI theo phạm vi | Scripts trong `package.json`, `tests/`, `supabase/tests/` |
| Công cụ dữ liệu | Python/uv và SQLite phục vụ kiểm tra data/seed; SQLite không phải runtime DB | `tools/` và data baseline hiện có |

Phiên bản trên được đối chiếu với manifest trong repo, không phải xác nhận phiên bản mới nhất hoặc trạng thái dịch vụ đang chạy. Secrets chỉ nằm trong `.env` git-ignored và secret store của dịch vụ; không mua/provision dịch vụ có phí chỉ vì đã chọn stack.

Các nguyên tắc còn hiệu lực được giữ trong plan: requirements từ PRD/spec, data từ baseline, bảo toàn synthetic IDs/relations khi import, kiểm tra auth thay vì tin framework defaults, business-rule tests theo constitution, private storage và durable jobs theo contract của module. Việc chọn stack không tự phê duyệt provider/model AI, credentials, chi phí hay kích hoạt chức năng còn hoãn.

```text
Storefront domain                    Staff CRM domain
Vercel: apps/storefront               Vercel: apps/staff
Guest / Customer                     Sales / Sales Admin / System Admin
Own UI + server endpoints            Own UI + server endpoints
            \                         /
             Shared server-only domain packages
             Shared transactional database operations
                              |
                   Supabase PostgreSQL + Storage
                         |
                Durable outbox / job state
                         |
             n8n orchestration on a separate host
             SMTP / AI / exports / scheduled requests

VNPay IPN -> verified server handler -> durable payment journal
                                      -> transactional settlement
```

- Giữ pathname trong screen specs, phân bổ sang đúng origin: /catalog và /orders trên Storefront; /staff/login, /admin, /consultant và /system trên Staff CRM. Các trang chung dùng shell theo portal/context đã quy định. Nếu muốn rút /staff/login thành /login ở domain staff, phải cập nhật spec và link liên quan thành một thay đổi riêng.
- Mỗi app gọi server endpoints cùng origin của mình. Backend của hai app import cùng server-only domain code; không sao chép business rules và chưa cần thêm một API service deploy thứ ba. Packages dùng chung là mã nguồn được đóng gói vào hai deployment, không phải một dịch vụ backend đang chạy chung.
- Domain riêng giúp triển khai/UI độc lập nhưng không tự tạo ranh giới phân quyền. Đề xuất session cookie host-only và auth callback/recovery URL allowlist riêng mỗi portal; không truyền token qua URL hoặc mặc định chia sẻ cookie. Kiểm chứng idle/absolute expiry và thu hồi session trên cả hai origin. Không bổ sung SSO nếu chưa được yêu cầu.
- Dony là một nhà sản xuất; Business Buyer và Reseller Shop là khách hàng, không tạo kiến trúc multi-tenant.
- Backend kiểm tra Customer ownership, Sales assignment, Sales Admin operations và System Admin operations. System Admin không mặc nhiên có quyền tài chính hoặc sửa đơn.
- Quy tắc trạng thái/giá/duyệt nằm một nơi trong module nghiệp vụ. Giao diện chỉ yêu cầu hành động và hiển thị kết quả.
- Các giao dịch nhiều bảng phải atomic trong Postgres, gồm version checks, idempotency và outbox. Không ghép nhiều lệnh REST độc lập rồi coi là một transaction.
- Quyết định chủ dự án 2026-11-09: dùng Supabase Auth cho đăng nhập, đăng ký, xác minh email và khôi phục mật khẩu; Supabase quản lý email/token. WeaveLink vẫn sở hữu role/capability, kiểm tra eligibility và session cookie HttpOnly của ứng dụng; chuyển password cũ sang Auth khi đăng nhập lần đầu, sau đó xóa password hash cũ. Mốc thời hạn/one-time token theo MFG-01 được thay bằng token của Supabase Auth theo quyết định này; spec không bị sửa. Dùng REST Auth API server-side, không đưa secret key lên client.
- Chốt đường truy cập dữ liệu và quyền DB trước implementation. Bật RLS cho bảng được expose; test truy cập trực tiếp để tránh vượt backend. Với kết nối backend có quyền vượt RLS, phải kiểm tra quyền ngay tại thao tác nghiệp vụ và giới hạn credential. Không dùng service-role key trong browser.

## 4. Cấu trúc repo đích

Chỉ tạo thư mục khi có nội dung cần dùng; cây dưới đây là đích đề xuất sau khi duyệt stack.

```text
AGENTS.md                       # First read; short current rules
README.md                       # Project map and verified quickstart
docs/
  prd.md                        # Course MVP priorities
  spec/                         # Existing requirement baseline and mockups
  env/                          # Existing environment evidence
  build/
    development-plan.md         # Stack, roadmap, decisions and active tasks
    build-log.md                # Shared execution history and evidence
  runbooks/                     # Deploy, restore, integrations, team testing
data/                           # Existing model, SQLite checks, seed package
apps/
  storefront/
    src/app/                    # Customer routes, layout and server endpoints
  staff/
    src/app/                    # Staff routes, layout and server endpoints
packages/
  domain/                       # Server-only business code shared by both apps
    identity/                   # MFG-01/02/03
    catalog/                    # MFG-04
    design/                     # MFG-05
    orders/                     # MFG-06/07; shared state transitions
    sales/                      # MFG-08
    contracts/                  # MFG-09
    production/                 # MFG-10
    analytics/                  # MFG-11
    operations/                 # MFG-12
  ui/                           # Shared visual primitives, when actually reused
  infrastructure/               # Server-only DB/auth/storage/provider connections
supabase/
  migrations/                   # One authoritative runtime migration history
  tests/                        # Database constraints, RLS, transactions
integrations/n8n/               # Sanitized workflow exports and setup notes
tests/                          # Cross-module integration and browser journeys
tools/                          # Reuse existing helpers; seed import if needed
.github/                        # PR template and CI
.agents/                        # Shared workspace rules and skills
.specify/                       # Retained reference tooling; generators retired
.env.example                    # Variable names/placeholders only
package.json                    # Workspace scripts and shared package declarations
package-lock.json               # One npm workspace lockfile
```

Không sao chép data/schema SQLite thành runtime schema. SQL triển khai là sự hiện thực hóa có migration của mô hình data, không phải nguồn yêu cầu thứ ba. Không dùng đồng thời nhiều migration engine để sửa cùng bảng.

Tạo workspace tối thiểu cho hai app và packages thực sự cần dùng; chưa cần Turborepo/Nx hoặc microservices. Giữ module nghiệp vụ dưới packages/domain theo cây trên. Package domain/infrastructure phải chặn import từ client bundle; dữ liệu trả cho UI dùng contract không chứa secret. Các module nhỏ không cần đủ bộ service/repository/controller nếu chưa có nhu cầu thực tế.

## 5. Dọn repo theo thay đổi có kiểm soát

1. Giữ nguyên docs/spec và data trong đợt dọn đầu; đường dẫn hiện tại được tham chiếu chéo và dùng bởi checker.
2. Giữ stack và roadmap tại docs/build/development-plan.md (§3 là stack hiện hành); lịch sử thực thi ở build log. Không tạo file stack riêng hoặc root specs/; giữ docs/spec/specs/ là nguồn baseline.
3. tools/start_feature.py được ngừng sử dụng, không tạo snapshot hay root specs/ nữa. Cập nhật PR template và alpha checklist theo workflow đọc trực tiếp nguồn chuẩn.
4. Tasks và quyết định của lát cắt nằm trong tài liệu này, dùng source references và git diff để kiểm tra thay đổi docs/data; không duy trì thêm bản spec sao chép. .specify và skills cũ được giữ tham khảo, không chạy generator tạo file theo cấu trúc đã bỏ.
5. .claude là integration đã đăng ký; chỉ gỡ khi nhóm xác nhận bỏ Claude. Nếu gỡ, kiểm tra cả .specify integration manifests và quy trình gọi skill trước.
6. Không di chuyển mockup, đổi tên seed CSV hoặc sửa import paths chỉ để cây thư mục đẹp hơn.
7. Đợt này chỉ chuyển hai file dưới root specs/ tới docs và bỏ các thư mục rỗng tương ứng theo yêu cầu đã duyệt. Mọi đợt xóa khác tiếp tục tuân theo AGENTS.md; không xóa công cụ hoặc baseline tiện tay.
8. Sau tái cấu trúc, kiểm tra link, helper, source hashes và CI trên Windows/macOS. Giữ bằng chứng môn học trong docs/build thay vì lập nhiều log mới trùng nhau.

## Tiêu chuẩn bắt buộc cho mỗi đầu ra — cập nhật theo yêu cầu chủ dự án

Mỗi màn hình hoặc chức năng chỉ được đánh dấu **hoàn thành** khi đồng thời đạt ba điều kiện:

1. **Đúng spec và screen:** đối chiếu yêu cầu bằng chữ, quyền, trạng thái, hành vi và mockup tương ứng trong `docs/spec/`; yêu cầu bằng chữ ưu tiên nếu hình minh họa khác. Kiểm tra responsive từ 360px và desktop. Ghi rõ phần còn thiếu; không gắn Done khi còn acceptance scenario chưa đạt.
2. **Đồng bộ giao diện:** áp dụng nhận diện chung, màu, typography, thành phần và trạng thái nhất quán giữa các trang liên quan; Staff và Storefront giữ bố cục phù hợp từng portal. So sánh trực quan với mockup và các trang đã hoàn thiện; không đưa dữ liệu ví dụ trong mockup thành dữ liệu thật.
3. **Tính năng hoạt động thực tế:** mọi điều khiển và luồng được phát hành phải có hành vi đúng, nối dữ liệu thật và kiểm tra quyền/lỗi; không đưa nút hoặc đường dẫn giả. Kiểm thử tự động phù hợp, kiểm tra trực quan, kiểm thử tích hợp dịch vụ liên quan và ghi rõ giới hạn nếu provider chưa sẵn sàng.

### Cách triển khai và bàn giao

- Làm từng luồng xuyên suốt từ dữ liệu, quyền, API đến hai giao diện cần thiết; sau mỗi lát cắt ghi nguồn, checklist ba điều kiện, kiểm thử và trạng thái vào build log.
- Màn hình chưa đủ ba điều kiện được ghi là **đang phát triển**, kể cả khi một phần đã được đưa lên Preview. Nêu rõ hành vi chưa triển khai và giữ các đường dẫn chưa phát hành không hoạt động theo PRD.
- Mỗi MFG có thể giao một thành viên kiểm thử ngay khi có bản đủ luồng; ghi lỗi và sửa trước khi đánh dấu MFG hoàn thành. MVP chỉ là thứ tự ưu tiên; toàn bộ phạm vi đã xác định vẫn phải được xây dựng.
- Ưu tiên hiện tại: hoàn thiện S16–S19 (tạo/sửa, quản lý quy tắc và vòng đời sản phẩm với kiểm tra quyền, trạng thái, an toàn ảnh, idempotency và dữ liệu lịch sử), sau đó MFG-01/02/03 và các luồng tiếp theo trong roadmap. S08 còn thiếu khôi phục mật khẩu; S14 còn thiếu Product Finder và AI.

## 6. Roadmap theo phụ thuộc và bằng chứng hoàn tất

Bảng mốc dưới đây là khung lịch sử (R4 còn ghi VNPay sandbox, R7 còn ghi ghép đơn v4.2). Trạng thái task hiện hành nằm ở §0.4 và bảng truy vết ở §0.5.

| Mốc | Phạm vi | Bằng chứng để chuyển mốc |
|---|---|---|
| R0 — Chuẩn hóa quyết định | Cập nhật quy tắc và quyết định stack/scope; lập coverage ledger; đánh giá auth và backup | Không còn xung đột về stack/release; có phương án MFG-12 khả thi, đầu vào dịch vụ và danh sách câu hỏi có owner |
| R1 — Nền tảng chạy thật | Scaffold theo technical plan bên dưới; workspace hai app; hai Vercel projects/root directories/domains; migrations; importer; quyền; audit/outbox; kết nối Supabase và n8n | Clean clone chạy được cả hai app; hai staging origins deploy được; shared packages build được từ từng root khi được thêm; đọc DB, xử lý một job thử có retry; test callback/session và quyền âm trên hai portal |
| R2 — Identity và catalog | MFG-01/02/03; MFG-04 public + admin và rules; S01–S19, S48 | Customer đăng ký/khôi phục; staff được mời/thu hồi; catalog admin thay đổi dữ liệu có hiệu lực đúng, dữ liệu lịch sử giữ nguyên |
| R3 — Self-design | MFG-05 self-design, gallery và versions; kiểm chứng canvas/calibration/assets | S20 -> S25 -> checkout dùng đúng immutable design version; kiểm tra kích thước, giới hạn upload, quyền và responsive |
| R4 — Luồng đơn tiêu chuẩn | MFG-06/07/09 core: quote, approval, sample/revision, contract, deposit, production, delivery, balance | Luồng hai portal từ chọn sản phẩm đến Completed chạy VNPay sandbox; test lặp IPN, sai tiền, sai quyền, stale version và gates |
| R5 — CRM và thiết kế dịch vụ | MFG-08 và phần collaboration MFG-05; S24–S29 | Assignment, assessment/fee acceptance, versions/feedback và scope CRM thông nhau; phí chỉ phân bổ một lần đúng lineage |
| R6 — Hoàn thiện thương mại | MFG-06/07/09 phần đầy đủ: refund, late settlement, timers, Overdue, template admin và signing challenge | Hủy/hoàn tiền trước sản xuất; retry có kiểm soát; timer không chạy hai lần; hợp đồng cũ không đổi theo template/config mới |
| R7 — Sản xuất và ghép đơn | MFG-10, S31/S32/S46; tích hợp S19 và quote/contract | Chạy existing-run, flexible group và individual fallback; test lịch làm việc/capacity/discount; scheduler không tự approve/start |
| R8 — AI, preview nâng cao và analytics | Catalog AI; S21–S23; MFG-11 toàn bộ | Mockups đủ góc theo spec; provider thật qua ca đánh giá; charts/export/AI cùng metric snapshot; không rò dữ liệu ảnh hay prompt |
| R9 — Operations | S49/S50 được đưa vào một phần qua PR #29; các phần chưa xây dựng được ghi ở bảng S49/S50 bên dưới | Chưa nghiệm thu toàn bộ MFG-12; không coi chức năng backup/restore là đã hoàn tất |
| R10 — Bản tích hợp để bàn giao | Chạy lại coverage, regression, deployment/runbooks | Tất cả yêu cầu trong phạm vi có test/evidence; không có mục blocked bị gắn Done; staging cố định để 6 người UAT |

Thứ tự là khung phụ thuộc; mỗi mốc chia thành nhiều user stories nhỏ. Trong R4 xây một đường xuyên suốt trước, rồi bổ sung nhánh lỗi/revision. Không viết toàn frontend trước rồi mới nối backend.

Thu thập analytics evidence đúng quy định ngay từ R1–R4; R8 là thời điểm hoàn thiện dashboard, không phải lúc mới bắt đầu ghi journey/order correlation. Outbox/audit cần dùng từ đầu; giao diện quản trị chúng có thể đến R9.

Ưu tiên VNPay sandbox sớm: xác minh IPN công khai, chữ ký, amount/reference, query/refund capability và credential trước khi đầu tư toàn bộ checkout. Test mock không thay thế bằng chứng provider thật. Không đặt deadline bằng số ngày khi chưa biết tốc độ thực tế; đo R1 và một lát cắt R4 rồi ước lượng lại.

## 7. Workflow của agent và nhóm

Mỗi lượt làm việc:

1. Mỗi phiên đọc AGENTS.md đầu tiên, tiếp theo plan hiện hành và các entry mới nhất/checkpoint liên quan trong build log để xác định bước hiện tại, bằng chứng, gate còn mở và lát cắt tiếp theo được phép làm; kiểm tra git status và nhiệm vụ hiện tại; yêu cầu viết/sửa code phải đọc `.agents/skills/ponytail/SKILL.md`. Khi bắt đầu task mới: cập nhật `dev` và tạo nhánh theo quy ước; không chuyển nhánh làm mất công việc đang dở.
2. Đọc module spec, linked screens, data model và quyết định liên quan. Ghi rõ FR/BR, scenario, caller, bảng và file cần chạm. Không đọc lại toàn repo mỗi lượt.
3. Nếu nguồn thay đổi, kiểm tra diff/hash của cả docs lẫn data. Giải quyết drift trước khi tiếp tục.
4. Ghi source references, plan và tasks nhỏ cho lát cắt trong tài liệu này; áp dụng bước research/contract/test-first hữu ích của Spec Kit, không chạy generator sinh root specs/ hoặc các file kế hoạch trùng nhau.
5. Viết test cho từng BR/acceptance scenario của lát cắt và quan sát fail trước khi implement theo constitution. Chỉ phần giao diện thuần hiển thị mới kiểm tra hình ảnh thay vì test lặp implementation.
6. Implement từ DB/transaction và quyền đến shared server-only domain operation, endpoints và hai portal có liên quan, outbox/integrations. Đổi shared package thì build/test cả hai app; sửa riêng UI một app thì kiểm tra app đó cùng các luồng giao nhau bị tác động.
7. Cập nhật coverage, tasks và docs/build/build-log.md; báo changed files và lý do. Có screenshot/log/test evidence đủ để reviewer tái hiện; lỗi provider chưa chạy phải ghi chưa xác minh.
8. Một thành viên khác review trước merge. Không push/merge tự động. Sau mỗi mốc cập nhật cả hai staging deployments cần thiết, ghi commit/version của từng app và chạy lại smoke test xuyên module/origin.

Coverage từng lát cắt ghi ngay trong tài liệu này, tham chiếu data/07-end-to-end-traceability.md thay vì tạo bộ yêu cầu mới. Mỗi dòng gồm module-qualified FR/BR/scenario, source path/revision, screens, entities, runtime operation, test/evidence, release, trạng thái và QA owner. Phân biệt Planned, Built, Automated-tested, Provider-verified, UAT-passed; seed coverage không có nghĩa là feature hoàn thành.

Chỉ một lát cắt implementation đang hoạt động cho agent chính. Có thể đổi chat để giữ context gọn: chat mới đọc AGENTS, roadmap, active slice và build log trước. Tính nhất quán đến từ contract/test/decisions, không phụ thuộc agent nhớ toàn bộ hội thoại.

## 8. Supabase, n8n, Vercel trước bàn giao

### MCP và ngân sách trial — cập nhật 2026-11-07

- Bàn giao 18/11/2026: `group-b-1` đã hết hạn theo chủ dự án. MCP đã xác minh tài khoản mới `group-b-2`. Bốn webhook đã publish với Header Auth và đã đổi cặp URL/secret ở local; synthetic Try-on giữ inactive. Copilot đã chuyển cặp URL/secret trên Vercel Storefront Preview và Production; cả hai redeploy đạt `Ready` trên commit đã duyệt. Kiểm thử localhost với n8n mới đã đạt cho Copilot, tách nền, thử áo và Analytics. Còn mở kiểm thử giao diện và AI qua hosting cho lần chuyển tài khoản này. Trước mỗi lần chạy workflow, xác minh lại tài khoản MCP và ngân sách trial; nếu tài khoản hết hạn hoặc kết nối nhầm, đổi kết nối và kiểm tra lại đích trước khi chạy. Xem [trạng thái workflow](../../integrations/n8n/README.md) và build log.

- Dự án phát triển bằng AI Coding Agent truy cập Supabase, Vercel và n8n qua MCP để đọc cấu hình và thực hiện các thao tác nằm trong phạm vi được giao. Trước thao tác dịch vụ, discover tools hiện tại, gọi kiểm tra read-only và xác nhận đúng tài khoản/project/môi trường. Có tên tool chưa đủ chứng minh đã kết nối. Nếu thiếu kết nối hoặc không đủ quyền, yêu cầu người dùng kết nối/kết nối lại dịch vụ tương ứng; dừng phần phụ thuộc, tiếp tục phần local độc lập. Thành viên mới pull repo phải tự kiểm tra kết nối của mình; kết nối MCP không đi kèm Git clone.
- Theo thông tin chủ dự án cung cấp: **n8n Cloud trial 14 ngày, tối đa 1.000 executions và USD 2 credit AI miễn phí**. Đây là ngân sách đầu vào, chưa phải số dư tài khoản đã kiểm chứng; chưa xác định ngày bắt đầu/hết trial. Trước mỗi đợt test, kiểm tra thời hạn/số dư thực tế trên tài khoản, ghi số đã dùng/còn lại nếu lấy được; không suy ra còn nguyên 1.000 lượt hoặc USD 2. Credit AI và execution là hai hạn mức riêng; không mặc định credit này chi trả mọi model/provider.
- Ưu tiên kiểm tra JSON/SDK/contract và mock ở local; chỉ chạy trên n8n các ca tích hợp cần thiết với số lượt dự kiến cụ thể. Tính cả retry, lịch chạy và các lượt lỗi theo cách tính của tài khoản; tránh gọi lại AI khi đã có bằng chứng hợp lệ. Ghi usage thực tế hoặc `unknown` trong build log, không tăng quota/mua thêm credit khi chưa được phép. Kiểm tra trạng thái execution qua thao tác đọc thay vì kích hoạt lại workflow để chờ kết quả.
- Mỗi workflow được tạo/sửa phải tồn tại trên n8n và có bản portable JSON tương ứng trong `integrations/n8n/` trước khi bàn giao; đồng bộ SDK hiện có. Bản local inactive, giữ graph/parameters/settings, loại credential bindings, secrets, pin/execution data và dữ liệu cá nhân. Đối chiếu bản đọc lại từ n8n với bản local; ghi workflow ID, thời điểm và trạng thái draft/published. Nếu mất kết nối, ghi rõ chưa đồng bộ, không báo hoàn tất. Credential được cấu hình lại an toàn trên tài khoản đích, không đóng gói vào Git.
- Trước khi hết trial, kiểm tra backup parse được và đủ thông tin khôi phục; dùng `integrations/n8n/account-migration.vi.md` khi chuyển tài khoản. Xác minh đích bằng MCP hiện tại, tạo bản inactive, nối lại credential và cập nhật webhook/env đúng scope theo runbook; không dùng URL lịch sử như cấu hình hiện hành. Việc lưu bản local phục vụ khôi phục, không tự gia hạn trial hoặc chuyển credit.

### Tổ chức tài liệu và làm việc nhiều thành viên — 2026-11-07

Giữ hai đầu mối sẵn có: `docs/build/development-plan.md` cho quyết định hiện hành, roadmap, active tasks, dependencies và câu hỏi mở; `docs/build/build-log.md` cho lịch sử từng lượt, kết quả kiểm thử và liên kết evidence. Không tạo thêm file roadmap hoặc build log theo từng thành viên. Đã chuyển nguyên nội dung lịch sử từ §11 trở đi sang phụ lục build log ngày 2026-11-07; chỉ mục cuối file giữ anchor và liên kết chuyển tiếp cho các tham chiếu cũ. Không chép thêm kết quả từng lượt vào plan; cập nhật tóm tắt hiện hành tại §10 và append bằng chứng vào log. Các mục lịch sử cũ có thể đã được thay thế, phải đối chiếu checkpoint mới nhất trước khi dùng.

Log dùng chung theo entry độc lập có ngày/giờ, thành viên, branch, task, file thay đổi, checks/evidence, usage dịch vụ và phần còn lại. Không cấp số entry tuần tự giữa các nhánh đang làm song song; dùng ngày/giờ + thành viên + branch để nhận diện. Mỗi người append phần của mình, không sửa lịch sử người khác; khi conflict giữ cả hai entry. Phân công một người review thay đổi plan trên mỗi PR, mỗi nhánh cập nhật từ `dev` trước công việc phụ thuộc. Chỉ cân nhắc tách log theo lát cắt/PR nếu conflict lặp lại thực tế.

Thiết lập local development + staging ngay R1: mỗi môi trường có hai app origins, dùng chung backend data của môi trường đó. Production cấu hình riêng và chỉ mở sau acceptance. Preview của nhánh không được trỏ vào DB production hoặc dùng webhook thanh toán thật; ghép đúng hai preview deployments khi kiểm tra luồng liên portal.

### Supabase

- Migrations tạo cấu trúc theo data; importer giữ UUID/relations, xử lý FK cycles và kiểu JSON/time/VND rõ ràng. Khóa chạy seed nhầm môi trường; không dùng seed reset cho dữ liệu UAT đã phát sinh.
- Synthetic password/token/asset references trong CSV không phải tài khoản hay file hoạt động. Chuẩn bị tài khoản test qua đường tạo identity được chọn, fixture asset thật tổng hợp và manifest mapping; giữ data baseline không đổi nếu chưa được yêu cầu sửa.
- Kiểm tra constraints/RLS/ownership/assignment trực tiếp ở DB/API, bao gồm ID đoán được và session bị thu hồi. Chính sách Storage theo owner và loại tài liệu; download riêng tư được tái kiểm tra quyền.
- Kiểm tra auth policy bằng thử nghiệm, nhất là HttpOnly so với SDK browser; tài liệu Supabase nói HttpOnly không phù hợp với mô hình browser client thông thường. Không đổi yêu cầu cookie ngầm để dùng ví dụ SDK: https://supabase.com/docs/guides/auth/server-side/advanced-guide.

### n8n

- Nơi điều phối: gửi outbox/email, yêu cầu xử lý reconciliation, scheduled delivery/Overdue checks, notification merge, export và một số provider jobs theo contract đã duyệt.
- Backend/DB quyết định giá, quyền và state transition. n8n gọi endpoint nội bộ có quyền hẹp; không được gửi status tùy ý hoặc tự chấp thuận sản xuất.
- Lập bảng owner cho webhook/job endpoints ở R1. Đề xuất VNPay IPN/browser return thuộc server Storefront; các endpoint điều phối nội bộ của n8n thuộc server Staff CRM, có xác thực riêng. Chỉ đăng ký một đầu nhận chính cho từng loại sự kiện; shared domain và idempotency DB bảo vệ retry. Không đăng ký cùng một lịch xử lý ở cả hai app.
- Job claim có lease, retry/backoff và correlation/idempotency key; sau crash được tiếp tục. Lưu trạng thái job nghiệp vụ trong DB để xem được cả khi workflow thất bại. Nếu n8n chết, settlement đã commit và outbox không mất.
- Không đưa credential vào workflow JSON. Không lưu ảnh try-on, prompt, token hoặc thông tin riêng trong execution logs; cấu hình lưu/pruning theo từng loại workflow, kể cả lỗi. Hướng dẫn: https://docs.n8n.io/hosting/scaling/execution-data/.
- Export dài chạy qua job/polling. Try-on là luồng xử lý transient riêng; chỉ dùng n8n nếu chứng minh được không lưu binary/history trái spec. Nếu không, gọi provider qua adapter phù hợp.
- Backup worker cần năng lực độc lập đã xác minh; n8n chỉ lên lịch/theo dõi, không biến một file dump thành bằng chứng continuous log recovery.

### Vercel và release

- Deploy sớm hai Vercel projects từ apps/storefront và apps/staff; cấu hình workspace để từng project build được packages ngoài application root. Chọn vùng gần DB, kết nối/pool phù hợp serverless, env riêng và callback URLs đúng.
- CI build từng app và các dependencies khai báo của nó. Shared domain/infrastructure thay đổi thì test/build cả hai app; chưa thêm build orchestration tool khi workspace scripts đã đủ.
- Upload asset lớn đi qua cơ chế upload được cấp quyền tới Storage, rồi kiểm tra MIME/size/finalization trước khi dùng. Không gửi tất cả ảnh qua Function; Vercel hiện giới hạn payload Function 4.5 MB: https://vercel.com/docs/functions/limitations.
- Không chạy vòng lặp worker sống mãi trong request; jobs có checkpoint/retry và endpoint trả job ID.
- Khi release: CI -> migration review/backup -> migration tương thích -> deploy từng app -> smoke test hai portal/provider -> ghi commit/version của cả hai. Hai deployments không atomic: schema/contracts phải tương thích với phiên bản đang chạy của app còn lại; migration chạy một lần qua luồng riêng, không từ build của từng app. Rollback ứng dụng không mặc nhiên rollback DB; chuẩn bị cách phục hồi migration trước khi chạy.
- Không có secret trong repo hay tin nhắn: local .env, env của hosting và credential store n8n. .env.example chỉ ghi tên và giá trị giả.

### Điều kiện MFG-12 (lý do và điều kiện lịch sử; S49/S50 đã được mở lại một phần, xem trạng thái hiện hành)

Supabase database backups không chứa các object Storage, nên phải có phương án bảo vệ assets riêng. PITR và các gói dịch vụ cần kiểm tra thực tế trước khi cam kết ngân sách: https://supabase.com/docs/guides/platform/backups.

R0/R1 phải thử khả năng phục hồi tới watermark, kiểm tra thiếu/corrupt log, bảo vệ journal khỏi snapshot restore và đối soát lại payment events. Nếu dịch vụ hiện chọn không cho đáp ứng contract, trình phương án hạ tầng bổ sung hoặc thay đổi spec cụ thể để người dùng duyệt. Không thay yêu cầu bằng một nút backup giả, không tuyên bố toàn hệ thống hoàn thành khi phần này còn chặn.

## 9. Phân công 6 người kiểm thử và sửa

Đây là phân nhóm đề xuất, chưa gán tên; MFG-05/06/10 nặng hơn các MFG khác nên cân bằng bằng test cases, không chỉ đếm hai MFG/người.

| Người | QA chính | Điểm giao với module khác |
|---|---|---|
| 1 — chủ dự án/integration owner | MFG-01, MFG-02 | Hai portal, recovery/session, quyền toàn hệ thống |
| 2 | MFG-03 | Staff lifecycle, thu hồi quyền với người 1 |
| 3 | MFG-04, MFG-11 | Catalog/pricing rules, analytics evidence và đối chiếu số liệu |
| 4 | MFG-05 | Canvas, assets, design service, version/feedback, UI trên hai portal |
| 5 | MFG-06, MFG-09 | Quote/contract/deposit/balance/refund và concurrent callback |
| 6 | MFG-07, MFG-08, MFG-10 | Assignment, order lifecycle, production/capacity; người 1 hỗ trợ regression |

Mỗi người nhận: tài khoản theo role, cả hai staging URLs và version tương ứng, dữ liệu/tình huống xác định, FR/BR + screen list, lệnh chạy/test, video/ảnh luồng chuẩn, known issues và mẫu báo lỗi. Chia sẻ secret bằng cơ chế cấp quyền riêng ngoài repo.

Có một người nhận chính và một người kiểm tra chéo cho mỗi luồng xuyên module. Người 4 + 6 kiểm tra thiết kế dịch vụ/CRM; người 5 + 6 kiểm tra approval/contract/payment/production; người 3 + 5 đối chiếu analytics với tiền; người 1 + 2 kiểm tra thu hồi quyền và restore.

Nhóm có thể làm quen tài liệu/test case từ R0; quyền sửa code chính thức sau R10 theo dự định của chủ dự án. Không chờ tới cuối mới phát hiện khó dùng: chủ dự án nghiệm thu UI ngắn ở từng mốc.

Lỗi ghi source FR/BR hoặc màn hình, role, fixture ID, bước tái hiện, expected/actual, ảnh/log đã bỏ dữ liệu nhạy cảm và severity. Mỗi lỗi một issue/nhánh; đổi giao diện không được thay nghiệp vụ ngầm. Shared code, migration và layout chung do integration owner điều phối; không sửa DB trực tiếp ngoài migration. Các fix ảnh hưởng module khác phải chạy lại luồng giao nhau và được reviewer kiểm tra.

## 10. Hoàn tất và bước kế tiếp

**Quyết định chủ dự án 2026-12-22 — kiểm tra file logo khi đặt đơn.** Bấm "Save & order" ở màn thiết kế mở popup gồm hình áo trước, sau (chưa lấy ảnh tay áo, chủ dự án sẽ sửa sau) và file logo; logo dưới 150 dpi ở cỡ in thì không tạo được đơn cho đến khi thay file đạt. Không có bước Sales duyệt; Sales có thể thay file logo trên đơn sau khi trao đổi ngoài hệ thống. Bỏ ô Print side trên form đặt đơn. Mỗi tay áo có in tính phụ phí như một mặt in (dùng mức phụ phí mặt trước); in tay áo vẫn là thử nghiệm áo polo, Dony chưa xác nhận vùng in.

**Quyết định chủ dự án 2026-12-22 — bỏ bước duyệt thiết kế số.** Đơn mới (tự thiết kế hoặc từ design service) bắt đầu ngay ở bước mẫu thử, hoặc ở hợp đồng nếu không có mẫu; bản sửa mẫu được chấp nhận cũng đi thẳng sang mẫu mới. Quyết định này thay cho bước duyệt số trong `docs/spec/specs/spec-MFG-06.md`, S35 và `docs/prd.md` (các tệp đó chưa sửa). Đơn cũ đang `AwaitingDigitalApproval` vẫn duyệt như trước.

Hoàn tất toàn hệ thống khi coverage không thiếu chức năng đã định nghĩa, tất cả BR/scenario trong scope có bằng chứng, hai portal hoạt động theo quyền, provider integration đã kiểm chứng, R10 pass và nhóm đã UAT. Không lấy số màn hình render được làm tiêu chí hoàn thành.

Trạng thái bàn giao hiện hành (tổng hợp checkpoint §57 và §61–63, chưa kiểm tra lại dịch vụ trong lần dọn tài liệu này):

| Phần việc | Trạng thái và bước tiếp theo |
|---|---|
| R4 order flow | Customer/Staff lifecycle và PDF đã có Preview UAT với đơn synthetic; assigned Sales đã kiểm tra quyền đọc và chặn ghi (§62–63). Không coi đây là nghiệm thu toàn bộ R4 hoặc R5–R8. |
| Payment | Mô phỏng nội bộ theo quyết định chủ dự án (§59); không gọi ngân hàng/VNPay. Tích hợp thanh toán thật không thuộc phần đã kiểm chứng. |
| R3 / MFG-05 | Chưa đóng: S21 segmentation cần provider thay thế; S23 ảnh cá nhân cần consent/quota/concurrency/retention; Storage lifecycle và MFG-08 collaboration còn gate (§57). Giữ Try-on inactive cho đến khi có phạm vi thực thi phù hợp. |
| R5 | CRM/S26/S29 collaboration and fee allocation are implemented. Rollback-only live e2e covers import, source confirmation, technical adjustment, share, S26 revision/approval and fee-to-order; automated suite is 143/143 and both app builds/typechecks pass. Authenticated Preview UAT passed the S29 → S26 revision/reply/next-adjustment flow and customer approval of V3. Fixed the Customer RLS scope for safe Dony artwork attached to shared versions; after migration and reload, S26 V3 image loads and reads `Approved`. A local visual slice reviewed all 64 images in `docs/spec/screens/img`, refreshed Storefront to the navy/gold mockup palette, and updated the Staff shell, S27/S28 Board/List and S29 summary/version layout. Local UI was reviewed on Storefront desktop (1440px) and mobile (390px), and authenticated Staff desktop (Board/List and S29). This does not close the separate authenticated Preview visual acceptance gate; the S29 summary omits lead/owner identity because the current authorized read APIs do not return display names. One synthetic lead and design remain in Preview. See latest build-log entry. |
| Supabase Auth implementation/UAT | Owner decisions 2026-11-12: Supabase Auth owns passwords, verification, recovery, staff invitations and re-authentication; WeaveLink keeps its portal session cookie and roles (`staff_accounts`). Every auth email carries a link and an equivalent 6-digit code (A2); staff invitations last 24 hours; specs S04/S06–S10/S48, MFG-01, MFG-03 and the function list were updated at the owner's request. Branch `dev-ak-supabase-auth` (merged with latest `dev`) removes the legacy scrypt sign-in/migration path, legacy Resend verification worker and its route; R6-4 signing, S49 save and S48 acceptance re-authenticate through Supabase. Reset tokens are still limited to 30 minutes in the app via `recovery_sent_at`. Local checks: typecheck, both builds, 337/337 tests. Done 2026-11-13: 7 legacy synthetic accounts linked (unknown synthetic passwords → local `.env` `SUPABASE_MIGRATED_SYNTHETIC_PASSWORD`; two pending real-email Customers re-link on sign-up); migration `20261112150000_supabase_auth_staff_invitations` applied by the owner and verified; localhost sign-in passes. **Open:** owner configures project Gmail SMTP, templates, 24h OTP expiry and the invitation redirect URL; localhost UAT with a non-member mailbox; commit/PR. |
| R6–R8 | Continue by dependency: full-system order rules, production/capacity, AI/analytics. |
| Auth email | Custom Gmail SMTP and link/code templates were exercised on 13/11 for Customer verification/reset and an invitation to an existing Auth identity. Staff reset delivery, S11 email change and S48 first-time invitation are still open. Verify Staff callback allowlists, retention of the recovery `state` query parameter, and S11 confirmation and security notices against the project configuration before hosted acceptance. |
| Sign-up email in use / after verification (2026-11-29) | Owner decision: a duplicate sign-up email returns 409 `EMAIL_IN_USE` (MFG-01/S04 updated; generic 202 dropped for registration only, login/resend/recovery stay generic). After link or code verification the Customer goes to S05 with the email filled and a short notice; no auto sign-in. Branch `dev-na-signup-verified-flow`; owner tested on localhost 2026-11-30; PR to `dev` open. |
| Khánh · Staff 3.1–3.5 (2026-11-25) | `dev-ak-staff-acceptance`: role landing and recovery, S11/S12, re-login from S13 and standalone S48 invitation form implemented. Migrations `20261125054954` and `20261125054955` applied to `weavelink-database` with owner approval. Open: inbox and two-session acceptance, S19 → S46 confirmation by Người 2, and final Pipeline retargeting after 1.2–1.3 merges. |
| Quốc Anh · Staff 1.1 request–lead (2026-11-27) | `dev-qa-crm-design-request`: mỗi DesignRequest gắn một lần vào lead của chính khách đó (lead đang mở; nếu chưa có thì tạo lead Lead In, chưa phân loại). Request không bao giờ chuyển sang lead khác nên request của lead đã đóng không lọt vào lead mới. Migration `20261127134106` đã áp dụng lên `weavelink-database`; dữ liệu cũ: 6/6 request gắn đúng lead, không còn ca thiếu thông tin. 1.2 (cùng nhánh): chi tiết lead liệt kê mọi request gắn với lead từ Submitted đến kết thúc (sản phẩm, nội dung, hạn khách, đánh giá, phí, hạn cam kết Thiếu/Quá hạn, người phụ trách, thiết kế liên quan); Board/List có nhãn số request chờ duyệt; migration `20261127134931`. 1.3 (cùng nhánh): S27 có khung duyệt cho Sales Admin (Start review; Simple/Complex + lý do + phí; từ chối có lý do); máy chủ chỉ cho từ chối từ UnderReview và chặn mọi bước duyệt khi lead còn Unclassified; chủ sở hữu khi duyệt Simple lấy từ lead của request. 1.4 (cùng nhánh): Sales Admin đặt/đổi hạn cam kết (tuyệt đối, sau hiện tại, chỉ khi request đã giao); Sales đề nghị đổi hạn qua Admin Review; gán lại lead chỉ chuyển request của chính lead đó, giữ hạn; Board tách "thiếu hạn" và "quá hạn"; migration `20261127171100`, `20261127171629`, `20261127171755`. 1.5 (cùng nhánh): Board/List có tab B2B/B2B2C/Unclassified, Admin 8 cột, Sales 7 cột; kéo thả và menu Stage bằng bàn phím dùng chung một đường; giao nhiều lead; lọc chờ duyệt/thiếu hạn/người phụ trách; bảng chi tiết lead với Activity, Notes, Admin Reviews, sửa lead; Lost bắt buộc lý do; Closed Won tự động khi cọc được xác nhận; Admin mở lại lead; migration `20261127173110`. Chưa có: Mark ready for quotation (nên lead chưa lên được Proposal), trường liên hệ/nhãn/nguồn và lead tiềm năng thủ công. 1.6 (cùng nhánh): lead gắn thiết kế từ request và file nhập (thiết kế S20 gắn bằng "Link design"), In scope/Dropped, checklist theo loại khách, cờ chỉnh kỹ thuật và Mark ready for quotation; chi tiết lead hiện thiết kế → phiên bản → phản hồi khách/trả lời; mở S29 đúng design_id, quay lại đúng lead, xử lý hết phiên/mất quyền; migration `20261127175025`. Còn lại: chạy vòng nghiệm thu S29 chia sẻ → S26 phản hồi trên dữ liệu thật. Mục 1.1–1.6 xong, chờ commit/PR. | Built + API/browser-tested (1.1–1.6) |
| System Admin account management (2026-11-25) | Customer accounts is read-only, with identity search, status filters, registration and verification dates. Staff invite/edit supports simultaneous role grants. Migration `20261125071132` was applied to `weavelink-database` with owner approval. Existing staff IDs and assignments were preserved. All seven role sets passed rollback SQL and single-role Staff login, menus and API boundaries were checked on localhost. Open: a human accepts a real multi-role invitation, checks both workspaces in the same browser session and verifies that changing those grants revokes old sessions. |
| Staff directory follow-up (2026-11-25) | The default Current accounts view excludes soft-deleted employees before pagination. Explicit Deleted remains available. A duplicate invite links to the matching Staff record, and resend for an already-linked Auth identity requests a sign-in code directly. Real SMTP delivery and invitation acceptance remain open. |
| MFG-04 §5.6 catalogue restructure (2026-11-23, nhánh `dev-nhm-catalog-pricing-ai`) | Quyết định chủ dự án: 6 danh mục (bỏ Quần, Váy/Đầm/Vest; giữ CAT08), ngành nghề là bộ lọc, giá tham khảo Dony theo MFG-04 (bảng ở `2d4ebd7d:docs/build/catalog-pricing-proposal.md`), màu theo chất liệu, lead time và trạng thái theo spec, 8 nhóm so sánh, quy tắc in theo thành phần vải. Spec, data, migration `20261123090000`, code và test đã xong trên nhánh. **Chưa áp dụng migration lên Supabase và chưa sửa prompt n8n Copilot** vì phiên làm việc không có Supabase/n8n MCP; không merge nhánh trước khi migration được áp dụng (code đọc cột/bảng mới). Dony cần xác nhận vải, thành phần/GSM, hạng giá, màu, DTF, ngoại lệ in và phụ phí in. |
| **P1 — việc còn lại của MFG-04 §5.6 (cập nhật 2026-11-23)** | 1) Ảnh: catalog thu gọn còn 12 kiểu dáng × mọi chất liệu × 3 màu (Trắng, Đen, Navy), migration `20261123105804`; 15 kiểu khác chuyển Hidden (không xóa). `2d4ebd7d:docs/build/p1-images.csv` cần tạo 166 ảnh: 48 ảnh gốc trắng (trước/sau), 96 ảnh đổi màu từ ảnh gốc (dùng chung cho trang sản phẩm và mockup), 22 ảnh Try-on nam/nữ; 48 ảnh trắng dùng lại ảnh gốc. Canva tạo và xuất được ảnh 1200 px (đã thử 1 ảnh); cách chạy toàn bộ chờ chủ dự án chọn. 2) Đã xong: sản phẩm cho danh mục trống (migration `20261123170000`). 3) Đã xong: quyết định review 2 trong S14, S15, S20, S25, MFG-04 §5.6.7. |
| S19/S20 drawn print shapes (2026-12-07, nhánh `dev-nhm-polo-spin`) | Quyết định chủ dự án: ngoài khung vùng in chữ nhật (mm), Sales Admin vẽ theo từng sản phẩm các hình "được in" và "cấm in" (chữ nhật, elip, đa giác, kẻ tay, đường kẻ); máy đề xuất trước (thân áo + nẹp/khoá/túi của kiểu dáng). Lưu ở `app_private.print_shapes` theo phiên bản sản phẩm (migration `20261207070331`, đã áp vào `weavelink-database`); mặt chưa vẽ giữ vùng cấm in mặc định của kiểu dáng. S20 kiểm tra logo theo hình vẽ (`OUTSIDE_PRINT_SHAPE`, `NO_PRINT_ZONE`). `docs/spec/` S19/S20 vẫn ghi "bounded 2D print area" — chờ chủ dự án cập nhật. Còn mở: thử trên trình duyệt Staff bằng tài khoản Sales Admin; hàm SQL kiểm tra hình học của Staff workspace và bước đặt hàng theo size vẫn chỉ kiểm tra khung chữ nhật; Mockups/Try on không cắt theo hình. |
| MFG-12 | S49/S50 một phần được yêu cầu merge ngày 2026-11-12; backup/restore và các phần còn thiếu chưa hoàn tất. Xem bảng S49/S50 bên dưới. |

### R6 — Dev 1, nhánh `dev-qa-r6-commerce` (2026-11-08)

Nguồn: MFG-06 US-3/US-4/US-5, BR-006/007/008/013/014; MFG-07 US-2/US-3, FR-003/004/006; MFG-09 US-1/US-2/US-3, FR-001/002/006/007/008; screens S35, S37, S38, S39, S41–S45. Thanh toán và hoàn tiền vẫn mô phỏng nội bộ; không gọi VNPay. Chủ nhánh được phép áp dụng migration lên Supabase dev dùng chung (xác nhận 2026-11-08). QA độc lập: Tester 3.

| Lát cắt | Phạm vi | Trạng thái |
|---|---|---|
| R6-1 Hủy và hoàn tiền | Hủy từ `AwaitingDigitalApproval` đến `Confirmed` (Customer hoặc Sales Admin, lý do 1–500 ký tự, expected version, idempotency); 409 từ `InProduction`; hoàn 100% khoản đã thu (mô phỏng), lỗi hiển thị và thử lại được; đặt cọc thành công muộn trên đơn đã hủy tự tạo hoàn tiền, không mở lại đơn; hợp đồng Ready/Signed chuyển `Voided`; trả lại phân bổ phí thiết kế khi tiền đã hoàn xong. Chưa có MFG-10 nên chưa có lịch/đợt cần giải phóng. | Built + automated/local-tested; migration `20261108155554` đã áp dụng; chờ Tester 3 kiểm tra độc lập (xem build log 2026-11-08 16:02 UTC) |
| R6-2 Hẹn giờ | Tự xác nhận nhận hàng sau 3 ngày từ bằng chứng giao hàng; `Overdue` khi quá `balance_due_at`, báo Customer và Sales Admin, không phạt/hủy. pg_cron 5 phút (`run_order_timers`); Overdue là trạng thái phụ suy ra từ `balance_due_at`, mỗi đơn một thông báo; sự kiện hệ thống không có người thực hiện. Giữ nút Sales Admin xác nhận thay khách (MVP BR-019). | Built + local-tested trên nhánh `dev-qa-r6-timers`; migration `20261111152730` đã áp dụng |
| R6-3 Mẫu hợp đồng | S43–S45 tạo/sửa/phát hành/lưu trữ mẫu có phiên bản; chọn mẫu ở S39; tạo lại hợp đồng chưa ký (Superseded). Mỗi lần lưu là một phiên bản bất biến; mẫu cố định cũ thành mẫu Active đầu tiên; chọn mẫu cả ở S37 và S39; PDF có thêm mục "Điều khoản theo mẫu". | Built + local-tested trên nhánh `dev-qa-r6-timers`; migrations `20261111155919`, `20261111160017` đã áp dụng |
| R6-4 Ký có xác thực | Nhập lại mật khẩu (≤5 phút) và challenge một lần, hết hạn 10 phút, gắn với contract ID/version/hash. Bản đầy đủ thay cách ký MVP: ký luôn cần mã; chỉ lưu SHA-256 của mã; kiểm tra mật khẩu dùng chung giới hạn số lần đăng nhập; lỗi sai tên tách khỏi lỗi sai mã băm. | Built + local-tested trên nhánh `dev-qa-r6-timers`; migration `20261111161454` đã áp dụng |
| R6-5 Giao dịch | S41/S42 danh sách/chi tiết giao dịch và hoàn tiền, đối soát thủ công. Đối soát = Sales Admin ghi kết quả đã xác minh (mô phỏng) cho giao dịch Pending qua cùng hàm chốt thanh toán với checkout (dùng chung `packages/domain/orders/payments.ts`); hoàn tiền dùng lại hành động của S37. | Built + local-tested trên nhánh `dev-qa-r6-timers`; migration `20261111162935` đã áp dụng |

### R7 — Dev 1, nhánh `dev-qa-r7-production` (tách từ `dev-qa-r6-commerce`, 2026-11-10)

Nguồn: MFG-10 v4.2 (US-1…US-3, BR-001…BR-010, §5.3–§5.4); MFG-07 BR-001/002; screens S19, S31, S32, S35, S37, S46. Nhánh tách từ R6 theo quyết định của chủ nhánh vì R7 cần sửa luồng hủy đơn của R6; khi R6 merge vào `dev`, PR của R7 chỉ còn phần R7. Quyết định 2026-11-10: đơn tiêu chuẩn giữ cam kết hiện hành 7 ngày lịch (MFG-06 BR-011); chỉ đơn linh hoạt dùng 7 ngày chờ + 8–14 ngày sản xuất. Được phép sửa S19 (Tester 1 được báo). QA độc lập: Tester 1.

| Lát cắt | Phạm vi | Trạng thái |
|---|---|---|
| R7-1 Thiết lập + lịch | S19: bật ghép đơn, ngưỡng đơn nhỏ, loại may, công suất/ngày dùng chung theo loại may + chất liệu; hàm thuần lịch làm việc, công suất, chiết khấu, kinh tế mô hình theo ví dụ spec. | Built + tested; migration `20261110132735` đã áp dụng |
| R7-2 Khách chọn linh hoạt | S31/S32, báo giá thay thế có chiết khấu, snapshot chính sách/điều khoản trên đơn và hợp đồng, readiness khi cọc được xác nhận. Kiểm tra "đợt mở phù hợp" đã nối với sổ đợt thật ở R7-3. | Built + local-tested; migration `20261110135703` đã áp dụng |
| R7-3 S46 lập kế hoạch | Đợt có sẵn trước, nhóm linh hoạt, sổ công suất, duyệt/thêm/khóa/bắt đầu, sản xuất riêng, hủy đơn giải phóng membership, S37 nhất quán. Kế hoạch riêng chưa chiếm sổ công suất. Báo giá linh hoạt bị ẩn khi đơn vừa một đợt ScheduledOpen còn đủ công suất và hạn. | Built + local-tested; migrations `20261110145411`, `20261110150919` đã áp dụng |
| R7-4 Nhắc hạn | warning_lead_workdays (1–6, lưu thành phiên bản trên S46); pg_cron 5 phút gửi Sales Admin một cảnh báo trước hạn và một thông báo hết hạn chờ cho đơn linh hoạt chưa có kế hoạch, chống trùng theo đơn + ngày chờ cuối; không tự duyệt/bắt đầu. Chưa có cảnh báo khi kế hoạch đã duyệt đe dọa hạn (US-3.4). R6-2 dùng lại pg_cron. | Built + local-tested; migration `20261110151950` đã áp dụng |

### DEV2 — R8 analytics (2026-11-10)

Active branch: `dev-dev2-analytics-snapshot`, based on updated `dev`. Phase A assignments are archived at `2d4ebd7d:docs/build/working-plan.md`. Coordinate remaining checks through the test plan. S47 currently supports order counts, created-cohort cancellations, global first-order customers, daily series and immutable buyer-group filtering under fresh Sales Admin authorization. Financial metrics remain explicitly unavailable pending verified R6 source mapping. The dataset is development/synthetic; available history is not claimed to be complete.

With the owner's explicit approval, migrations `20261109084422_mfg11_analytics_results.sql` and `20261109093516_mfg11_analytics_exports.sql` are applied to development project `teuzimpjbapkmovepmlc`. Every successful Overview query stores its actual projection, context, definition version and source cutoff for seven days. The page URL carries the result ID; reopening/focus reauthorizes and replays the same stored values. Refresh/Apply creates a new result. Expired or unavailable IDs return 410 without rerunning a current query. Runtime cannot update results or choose their expiry. New results include private orders/customer projections for exports and paginated supporting orders; legacy aggregate-only results remain unsupported for these operations. Financial reporting and AI remain unavailable.

Local checks: 17 Analytics tests and full regression 160/160 passed; workspace typecheck and both app builds passed. Live localhost checks verified persisted replay, unchanged metrics/series/cutoff/expiry, new IDs on refresh, buyer-group reconciliation and logout revocation. Rollback-only database checks verified expiry, immutable runtime access and denied Sales/System Admin/missing-actor access. Signed-out browser layout was checked; authenticated interactive/mobile visual acceptance remains open. No deployment or shared sidebar change.

| Remaining DEV2 work | Dependency / next action |
| --- | --- |
| Financial source integration | Built 10 November: revenue, net cash, design fees, daily series and revenue export. Member-approved rule: success after `OrderCancelled` = late, repeat success for the same purpose = duplicate; both excluded with their refunds. Live totals reconciled with SQL. Open: DEV1 confirmation, R6 merge into `dev`, Tester 3 reconciliation. |
| Historical product/organization filters and supporting tables | Implemented against immutable order snapshots, including historical products and buyer tax identity. Paginated supporting orders replay the saved projection. Owner confirmed accounts identify individual contacts; legal name and tax ID identify organizations descriptively, without cross-account access. Current checkout already stores these fields. No new company-account system or identifier normalization was introduced. |
| CSV/XLSX export jobs | Private pinned projections, durable jobs, leased worker, formats, owned downloads and UI are implemented. New partial order-conversion results also support aggregate-only funnel CSV/XLSX, preserving observation/denominators/coverage with unavailable waits left null. Both formats pass authenticated localhost download/replay and chart reconciliation. Legacy results without pinned projections remain unsupported. Production scheduling and independent acceptance remain open. |
| Journey/conversion and waiting analysis | Partial order conversion API/dashboard and aggregate exports support creation → digital approval → sample approval, same-version evidence, as-of/fixed follow-up and unknown coverage. Authenticated product-entry API and gated client are implemented; owner-approved migration `20261110011320_mfg11_product_entries.sql` is applied and live API/RLS checks passed. Tracking is enabled only in the local test process, not deployed. Explicit design/checkout intent and immutable quote/order links now pass local integration. Captured entry/intent reports include linked-order waiting, supporting tables and saved exports. Still needed: browser lifecycle acceptance, richer supported filters, retention and later stages. R6/R7 final milestone mapping needs DEV1 integration. |
| Result cleanup | Applied `20261109144004_mfg11_export_maintenance.sql` enables restricted cleanup. Owner-approved local maintenance runs every minute: recover queued/stale exports, remove expired files before metadata, retain results pinned by jobs. Local process lifespan only; production scheduling is not installed. No order/payment/design data is eligible for deletion. |
| Analytics AI | Built 11 November: app sends aggregate facts of one saved result to n8n workflow `0WgO2tEmzW6Iy6CI` (GPT via Gateway credits, no execution data saved); placeholder-only numbers validated by the app; panel on Overview and journey reports; one live call passed. Refined 11 November: hypotheses always labelled, other-period questions refused without a model call, golden sets 5/5 on Overview and 3/3 on order lifecycle. Open: Tester 3 review, rendered panel check. Member decisions: app-to-n8n data flow, n8n Gateway credits, then S21/S23. |
| S21 segmentation | Built 11 November: subject segmentation through n8n workflow `OCsKOng8vQghS28J` (GPT image edit, Gateway credits); the app uses only the provider alpha over original pixels; durable call allowance; synthetic evaluation passed on two artworks. Migration `20261110153142_mfg05_subject_segmentation` applied 11 November. Save/reopen through the S20 API passed 11 November (synthetic design `94316347…`). Open: rendered check, Tester 2 review, ring-centre interpretation. |
| S22 mockups | Existing renderer already implements the six calibrated views with no AI angle call. Preserve it; template-by-template independent visual acceptance remains required. Owner later re-enabled/requested UI checks, superseding the earlier deferral; the latest browser tool still reports local use disabled. Rendered acceptance remains open. |
| S23 personal try-on | Built 11 November (route B, n8n `wWupE7V8iqW08NRY`): consent per photo, metadata stripped in the browser, session-only, per-customer limits; off unless `MFG05_TRYON_ENABLED=true`. **Decision (DEV2 recommendation at the member's request, 11 November): keep personal try-on OFF for real customers.** Enable only for demos with synthetic images or team members photographing themselves with written consent. Real-customer use needs, first: a cross-border transfer impact dossier and processing impact assessment under Law 91/2025/QH15 and Decree 356/2025/ND-CP (in force 1 January 2026, replacing Decree 13/2023), processor terms with the provider path (route A, own OpenAI account, is preferred over the n8n Gateway), and owner/legal sign-off. Synthetic presets remain available to everyone. |
| S48 staff accounts (MFG-03) | Built 11 November on branch `dev-dev2-staff-accounts` at the member's request: `/system/staff` for System Admin (list/filter, invite with 48-hour single-use hashed invitation, edit, suspend/reactivate, confirmed soft delete), last-admin and open-work guards, Staff-session revocation, redacted `audit_events`, invitation acceptance at `/staff/invitation`. Migration `20261111100100_mfg03_staff_accounts` applied. System Admin now lands on S48 instead of S01 (S08 MVP rule assumed S48 was not built). **Open decision:** invitation email needs a verified Resend sender; until then delivery shows Failed. S49/S50 are addressed separately in the partial MFG-12 entry below. |
| S49/S50 system operations (MFG-12, partial) | **Reopened 11 November:** the member stated the owner agreed to reopen MFG-12 (supersedes §50 for these parts). Built on branch `dev-dev2-system-ops` (stacked on S48): S50 `/system/logs` (365-day redacted audit search, filters, details, open target); S49 `/system/configuration` with versioned settings that are actually used (suggested Complex design fee → Sales Admin prompt; public phone/address → Storefront contact page and footer), current-password reauthentication, audit and in-app notices to System/Sales Admins; fixed MFG-10 policies, shipping (fixed by MFG-06 DB checks), provider status and backup shown read-only. Migration `20261111103440_mfg12_configuration_and_logs` applied. **Not built:** backup/restore and backup schedule/retention (FR-003–005, BR-002–004: no PITR on the current Supabase plan; no placeholder controls), editable shipping (needs MFG-06 order change by DEV1), production notification email (no consumer yet), secret references (secrets stay in env). |
| Review and integration | Tester 1/2/3 independent checks, reviewed merge through dev and later requested deployment remain open. No commit/push/deploy performed. |

Provider inventory was checked read-only on the currently connected `group-b-1` n8n project: Catalog Copilot `H87g3ZAgJleI7mCd` is active with `gpt-5.4-mini`, Header Auth and disabled execution-payload retention. This corrects the broad statement that no Catalog provider was selected. Try-on `fDPZ0Vw7dzRLqciy` remains inactive; local handoff records `gpt-image-2.5-sunburst` for synthetic evaluation only. Gateway reports availability but exposes no current dollar balance/trial expiry/execution allowance in the inspected tools. Historical USD 1.91 on 5 November is not a verified current balance. No model execution or workflow modification was performed.

DEV2 current continuation (10 November, 20:30 +07): captured product-entry and intent reports now include distinct explicitly linked orders in current waiting inventory, using the full observed cohort even when conversion entries are immature. Supporting rows and aggregate state exports replay the same frozen snapshot. Entry-period cutoff and earliest captured evidence are displayed without claiming uninterrupted collection. Both app builds, workspace typecheck, 253 tests and authenticated localhost report/waiting/replay checks pass. Browser lifecycle, S22 and complete visual acceptance remain open; the latest browser tool reports local use disabled. Next independent slices: supported entry/product filters, raw/normalized retention with prerequisite protection and rendered acceptance when access is available. Financial and final downstream mapping need DEV1. Production activation/scheduling, current maintenance uptime and provider allowance remain unverified. See latest build-log entry for checks and service usage.

DEV2 continuation (10 November, 21:45 +07): order and journey conversion now run through the full same-order lifecycle to Completed (contract Ready/Signed, accepted deposit, InProduction, receipt); a deposit after cancellation is a late receipt; status beyond the timeline is unknown coverage. Product filter for captured entry/intent reports is verified. Live dev reconciliation matched read-only SQL; 263 tests, typecheck and builds pass. Financial metrics still need DEV1 to confirm the late/duplicate receipt rule and merge R6 into `dev`. See latest build-log entry.

DEV2 continuation (10 November, 23:20 +07): design-service journey template built locally from existing request/approval/quote/order evidence. Needs approval to apply migration `20261110145616_mfg11_service_journeys.sql` (read-only Sales Admin function) on the shared dev DB before live checks. See latest build-log entry.

DEV2 continuation (11 November, 02:45 +07): journey retention function and maintenance call prepared per MFG-11 §5.7; migration `20261110154549_mfg11_journey_retention` applied 11 November; rollback-only test and one maintenance pass passed (nothing is eligible today). See latest build-log entry.

DEV2 continuation (11 November, 03:40 +07): Catalog AI golden evaluation (16 SC-007 cases) passed after fixing advisory ranking (garment type no longer drowned by generic words; one slot per named type) and Copilot prompt (product names, colour price rule). Open: Tester 1 review. See latest build-log entry.

DEV2 continuation (11 November, 04:45 +07): latest `dev` (R6-1, R7) merged into the DEV2 branch; journey→order attribution follows R7 replacement quotes (policy migration `20261110162019_mfg11_flexible_quote_attribution` applied, standard and flexible links verified). See latest build-log entries.

### Tài khoản demo cho kiểm thử giao diện

DEV2 update — 2026-11-10 20:20 +07: owner-approved checkout migration `20261110130841_mfg11_checkout_attribution.sql` is applied and rollback-only permissions passed. Local full entry → intent → design → checkout → quote → order integration and immutable replay passed. `/admin/analytics/intents` now supports captured product-entry/self-design/existing-design-checkout cohorts through committed order creation, saved replay and aggregate exports with explicit incomplete-collection labels. Full regression reached 251/251 before the final continuation guard; targeted lifecycle checks passed afterward. Production activation, retention, complete visual acceptance and linked-order downstream details remain open. The previous statement that checkout attribution and entry/journey reports are wholly unbuilt is superseded by this partial implemented scope. No AI calls or deployment. See latest build-log entry for exact service usage and file inventory.

DEV2 update — 2026-11-10 15:49 +07: owner-approved `20261110084215_mfg11_journey_attribution.sql` is applied with rollback-only RLS evidence. Explicit self-design intent, first-version attribution and owned design resumption now pass authenticated localhost integration. Product-entry collection preserves navigation identity through temporary session errors and ignores stale responses. New collection remains off by default; only the local test process enables it. Full regression 236/236 passed. Checkout intent/quote/order links, entry/journey reports and retention remain unbuilt. Waiting failures have safe correlation diagnostics but no proven root-cause fix. Browser currently reports local use disabled again; S22/full rendered acceptance remains open. Latest build-log entry owns detailed checks and file inventory.

Owner đã cho phép dùng hai tài khoản demo cho kiểm thử local/dev Preview mà không cần hỏi lại: Customer `demo.user07@example.invalid` và Staff `demo.user01@example.invalid`. Giá trị mật khẩu chỉ lưu trong `.env` bị git-ignore, theo các khóa `DEMO_CUSTOMER_PASSWORD` và `DEMO_STAFF_PASSWORD`; không sao chép password vào development plan, build log, source code hoặc kết quả công cụ. Các kiểm thử đăng nhập cần đăng xuất/xác nhận thu hồi session sau khi xong.

Trước lát cắt mới: cập nhật từ `dev`, đọc task/spec và checkpoint liên quan trong log; xác minh lại code, migrations và MCP cần dùng. Những câu hỏi về ngân sách/provider phải giải quyết trước phần phụ thuộc. Lưu FR/BR, tasks, QA owner và câu hỏi mở của lát cắt đang làm tại đây; chỉ ghi kết quả thực thi chi tiết trong build log.

R5 has code and rollback-only end-to-end evidence on `dev`; both Storefront and Staff Preview deployments are READY on `97d4cd1ca7452bd3ee5844f35bb94453c825df72`. Authenticated UAT passed S29 import → source confirmation → technical adjustment/share → S26 revision → S29 reply/next adjustment/share; the customer approved V3 on design `a7591fb1-81bc-45dc-aeb6-2cc07f095114`. The Customer RLS fix is applied; after reauthentication and reload S26 V3 remains `Approved` and its artwork loads at 640×360. The earlier automated suite passed 143/143 and both app builds passed. The latest local UI slice reviewed all 64 screen mockup images. Storefront Home, About Dony and Contact were rebuilt against S01/S02/S03, with four-link navigation, an authenticated Customer avatar/notification menu and a current-page nav indicator. The Contact public-site/source notes were removed, the CTA now reads “Request Design Service,” and the Catalog API returns at most 20 products with available images. The displayed 20 Catalog SKUs now have distinct Vietnamese garment-description names without company/brand names and individual AI-generated images under `apps/storefront/public/images/catalog/`; Home, category previews, Contact, search suggestions and product detail now use the same SKU-specific assets instead of generic illustrations. The shared account control reserves its space until the session check completes, and Storefront/Staff primary navigation uses client-side links with a short, reduced-motion-aware content fade. The latest local check confirmed 4/4 Home images and 20/20 Catalog images loaded; moving between Storefront pages kept the signed-in account controls stable. Staff source changes typechecked, but its open local tab is currently signed out, so authenticated navigation was not visually rechecked in this slice. Database names, prices and seed records remain unchanged. Desktop pages were visually reviewed; the Catalog API returned 20 records with image IDs, and the four database image assets returned HTTP 200 before the local images were added. A 390px headless screenshot previously exposed signed-out header clipping; mobile visual acceptance remains open. Staff was reviewed at desktop in Board/List and S29 in the earlier UI slice. The shared notification control opens an in-page popover on both websites; individual notifications no longer navigate away. Latest workspace typecheck and `git diff --check` pass; the full build ran before the last small S29 markup/label refinement. The Storefront review tab remains open on localhost; dev servers are running. Demo account authorization and environment keys remain recorded above; password values remain only in ignored `.env`. The 50 screen briefs and 34 page entry routes are an inventory, not a visual acceptance count; later roadmap screens remain outside this local UI slice. Authenticated Preview visual acceptance remains open; one synthetic lead/design and an unused rejected-import asset remain in Preview. No Production change. See newest build-log entry.



## Chỉ mục lịch sử đã chuyển sang build log

Các số §11–63 là số cũ, không phải thứ tự task mới. Hai mục §50 được phân biệt bằng tiêu đề. Anchor cũ được giữ tại đây để liên kết ngoài repo vẫn có điểm đến; nội dung đầy đủ nằm trong log.

<a id="11-technical-plan--scaffold-hai-app"></a>

- [11. Technical plan — scaffold hai app](build-log.md#plan-history-0)

<a id="research-và-lựa-chọn"></a>
<a id="dữ-liệu-và-contract"></a>
<a id="constitution-check-trước-và-sau-thiết-kế"></a>
<a id="tasks-và-kiểm-chứng"></a>
<a id="12-supabaseauth-preflight--2026-10-28"></a>

- [12. Supabase/auth preflight — 2026-10-28](build-log.md#plan-history-5)

<a id="kết-quả-đã-kiểm-tra"></a>
<a id="đối-chiếu-auth-với-nguồn-chuẩn"></a>
<a id="tasks-tiếp-theo-theo-thứ-tự-đã-được-duyệt"></a>
<a id="13-identitysession-database-foundation--2026-10-28"></a>

- [13. Identity/session database foundation — 2026-10-28](build-log.md#plan-history-9)

<a id="quyết-định-và-phạm-vi"></a>
<a id="mapping-và-contract-backend"></a>
<a id="migration-và-kiểm-chứng"></a>
<a id="14-shared-loginsession-http-slice--2026-10-28"></a>

- [14. Shared login/session HTTP slice — 2026-10-28](build-log.md#plan-history-13)

<a id="code-và-ranh-giới-bảo-mật"></a>
<a id="db-transport-và-rate-limit"></a>
<a id="cấu-hình-và-phần-cần-người-dùng"></a>
<a id="bằng-chứng-và-phần-chưa-hoàn-tất"></a>
<a id="15-verified-runtime-pooler-and-real-http-authentication--2026-10-28"></a>

- [15. Verified runtime pooler and real HTTP authentication — 2026-10-28](build-log.md#plan-history-18)

<a id="16-customer-verification-and-outbox-foundation--2026-10-28"></a>

- [16. Customer verification and outbox foundation — 2026-10-28](build-log.md#plan-history-19)

<a id="source-and-owner-decisions"></a>
<a id="implemented-and-verified"></a>
<a id="release-work-remaining"></a>
<a id="17-catalog-foundation-email-temporarily-deferred--2026-10-28"></a>

- [17. Catalog foundation; email temporarily deferred — 2026-10-28](build-log.md#plan-history-23)

<a id="18-catalog-options-and-seed-compatibility--2026-10-28"></a>

- [18. Catalog options and seed compatibility — 2026-10-28](build-log.md#plan-history-24)

<a id="sources-and-user-direction"></a>
<a id="implemented"></a>
<a id="evidence-and-remaining-work"></a>
<a id="19-demo-catalog-registration-delivery-foundation-and-deployment-handoff--2026-10-28"></a>

- [19. Demo catalog, registration delivery foundation and deployment handoff — 2026-10-28](build-log.md#plan-history-28)

<a id="20-s14-catalog-visual-alignment--2026-10-28"></a>

- [20. S14 catalog visual alignment — 2026-10-28](build-log.md#plan-history-29)

<a id="21-s15-product-detail-visual-alignment--2026-10-28"></a>

- [21. S15 product detail visual alignment — 2026-10-28](build-log.md#plan-history-30)

<a id="22-catalog-basic-search-and-filters--2026-10-28"></a>

- [22. Catalog basic search and filters — 2026-10-28](build-log.md#plan-history-31)

<a id="23-staff-catalog-read-slice--pending-access-approval"></a>

- [23. Staff catalog read slice — pending access approval](build-log.md#plan-history-32)

<a id="24-staff-catalog-read-approved-and-verified--2026-10-28"></a>

- [24. Staff catalog read approved and verified — 2026-10-28](build-log.md#plan-history-33)

<a id="25-staff-product-list-navigation--2026-10-28"></a>

- [25. Staff product list navigation — 2026-10-28](build-log.md#plan-history-34)

<a id="26-staff-s08s16-visual-alignment-and-acceptance-gate--2026-10-28"></a>

- [26. Staff S08/S16 visual alignment and acceptance gate — 2026-10-28](build-log.md#plan-history-35)

<a id="27-s16-layout-refinement--2026-10-28"></a>

- [27. S16 layout refinement — 2026-10-28](build-log.md#plan-history-36)

<a id="28-mfg-04-completion-plan-and-handoff--2026-10-28"></a>

- [28. MFG-04 completion plan and handoff — 2026-10-28](build-log.md#plan-history-37)

<a id="objective-and-source-authority"></a>
<a id="active-implementation-evidence-continuation"></a>
<a id="current-state-verify-again-before-implementation"></a>
<a id="dependency-ordered-implementation-slices"></a>
<a id="operating-instructions-for-the-next-chat"></a>
<a id="29-mfg-04-implementation-and-acceptance-audit--2026-10-29"></a>

- [29. MFG-04 implementation and acceptance audit — 2026-10-29](build-log.md#plan-history-43)

<a id="implemented-slices-and-design-decisions"></a>
<a id="requirement-by-requirement-evidence"></a>
<a id="three-gate-screen-status"></a>
<a id="remaining-work-in-dependency-order"></a>
<a id="30-owner-authorized-ai-trial-and-service-setup--2026-10-29"></a>

- [30. Owner-authorized AI trial and service setup — 2026-10-29](build-log.md#plan-history-48)

<a id="31-connected-services-expanded-demo-catalogue-and-current-acceptance--2026-10-29"></a>

- [31. Connected services, expanded demo catalogue and current acceptance — 2026-10-29](build-log.md#plan-history-49)

<a id="completed-integration-evidence"></a>
<a id="remaining-gates"></a>
<a id="32-authenticated-staff-responsive-review--2026-10-30"></a>

- [32. Authenticated Staff responsive review — 2026-10-30](build-log.md#plan-history-52)

<a id="33-s19-template-imagery-and-calibrated-preview--2026-10-30"></a>

- [33. S19 template imagery and calibrated preview — 2026-10-30](build-log.md#plan-history-53)

<a id="34-supplied-vercel-preview-origins-and-access-preflight--2026-10-30"></a>

- [34. Supplied Vercel Preview origins and access preflight — 2026-10-30](build-log.md#plan-history-54)

<a id="35-authenticated-preview-inspection-and-approved-source-handoff--2026-10-30"></a>

- [35. Authenticated Preview inspection and approved source handoff — 2026-10-30](build-log.md#plan-history-55)

<a id="36-pushed-source-ready-previews-and-runtime-configuration-gaps--2026-10-30"></a>

- [36. Pushed source, Ready Previews and runtime configuration gaps — 2026-10-30](build-log.md#plan-history-56)

<a id="37-provider-settings-saved-to-production-only--2026-10-31"></a>

- [37. Provider settings saved to Production only — 2026-10-31](build-log.md#plan-history-57)

<a id="38-approved-preview-scopes-saved-vercel-step-up-blocks-redeploy--2026-10-31"></a>

- [38. Approved Preview scopes saved; Vercel step-up blocks redeploy — 2026-10-31](build-log.md#plan-history-58)

<a id="39-preview-configuration-applied-and-storage-delivery-verified--2026-10-31"></a>

- [39. Preview configuration applied and Storage delivery verified — 2026-10-31](build-log.md#plan-history-59)

<a id="40-beginner-automation-access-handoff-and-current-staff-session--2026-10-31"></a>

- [40. Beginner automation-access handoff and current Staff session — 2026-10-31](build-log.md#plan-history-60)

<a id="41-first-real-load-failure-and-serverless-connection-fix--2026-10-31"></a>

- [41. First real load failure and serverless connection fix — 2026-10-31](build-log.md#plan-history-61)

<a id="42-corrected-staging-api-load-and-controlled-discovery-passed--2026-10-31"></a>

- [42. Corrected staging API load and controlled discovery passed — 2026-10-31](build-log.md#plan-history-62)

<a id="43-customer-preview-origin-correction--2026-10-31"></a>

- [43. Customer Preview origin correction — 2026-10-31](build-log.md#plan-history-63)

<a id="44-r3--mfg-05-first-implementation-slice--2026-10-31"></a>

- [44. R3 / MFG-05 first implementation slice — 2026-10-31](build-log.md#plan-history-64)

<a id="source-audit-and-dependency-order"></a>
<a id="code-now-prepared"></a>
<a id="three-condition-gate-and-actual-evidence"></a>
<a id="requirement-by-requirement-audit"></a>
<a id="concrete-blockers-and-next-executable-checks"></a>
<a id="45-r3-cloud-verification-and-standalone-requests--2026-10-31"></a>

- [45. R3 cloud verification and standalone requests — 2026-10-31](build-log.md#plan-history-70)

<a id="applied-changes-and-genuine-service-evidence"></a>
<a id="request-boundaries-and-unfinished-integration"></a>
<a id="connected-n8n-preparation-no-ai-execution"></a>
<a id="updated-requirement-audit"></a>
<a id="final-cloud-walkthrough-for-this-slice"></a>
<a id="46-r3-independent-s13-notification-inbox--2026-10-31"></a>

- [46. R3 independent S13 notification inbox — 2026-10-31](build-log.md#plan-history-76)

<a id="47-n8n-account-migration--2026-11-03-handover-verified-2026-11-05"></a>

- [47. n8n account migration — 2026-11-03; handover verified 2026-11-05](build-log.md#plan-history-77)

<a id="471-owner-requested-integration-retest-and-reusable-runbook--2026-11-05"></a>
<a id="472-codex-execution-runbook-and-mandatory-portable-backups--2026-11-05"></a>
<a id="48-r3-calibrated-polo-handoff-and-remaining-acceptance--2026-11-05"></a>

- [48. R3 calibrated polo handoff and remaining acceptance — 2026-11-05](build-log.md#plan-history-80)

<a id="implemented-independent-slices"></a>
<a id="actual-evidence-and-three-simultaneous-gates"></a>
<a id="final-requirement-audit-for-the-current-implementation"></a>
<a id="concrete-remaining-dependencies-no-fake-connected-flow"></a>
<a id="cloudbrowser-readback-and-final-memory-bound-for-48"></a>
<a id="49-r3-continuation-assessment-boundary-and-conditional-ai-authorization--2026-11-05"></a>

- [49. R3 continuation: assessment boundary and conditional AI authorization — 2026-11-05](build-log.md#plan-history-86)

<a id="50-quyết-định-phạm-vi-loại-mfg-12-khỏi-triển-khai--2026-11-05"></a>

- [50. Quyết định phạm vi: loại MFG-12 khỏi triển khai — 2026-11-05](build-log.md#plan-history-87)

<a id="50-r3-synthetic-try-on-test--05112026"></a>

- [50. R3 synthetic Try-on test — 05/11/2026](build-log.md#plan-history-88)

<a id="51-r3-cloud-storage-write-once-check--05112026"></a>

- [51. R3 cloud Storage write-once check — 05/11/2026](build-log.md#plan-history-89)

<a id="52-r3-synthetic-try-on-visual-readback--05112026"></a>

- [52. R3 synthetic Try-on visual readback — 05/11/2026](build-log.md#plan-history-90)

<a id="53-r3-n8n-input-rejection-checks--05112026"></a>

- [53. R3 n8n input rejection checks — 05/11/2026](build-log.md#plan-history-91)

<a id="54-r3-s21-original-artwork-restore-fix--05112026"></a>

- [54. R3 S21 original artwork restore fix — 05/11/2026](build-log.md#plan-history-92)

<a id="55-r3-s21-saved-artwork-links--05112026"></a>

- [55. R3 S21 saved artwork links — 05/11/2026](build-log.md#plan-history-93)

<a id="56-r3-s21-sign-in-return-and-desktop-deep-link-verification--05112026"></a>

- [56. R3 S21 sign-in return and desktop deep-link verification — 05/11/2026](build-log.md#plan-history-94)

<a id="57-r3-handoff-before-other-roadmap-releases--06112026"></a>

- [57. R3 handoff before other roadmap releases — 06/11/2026](build-log.md#plan-history-95)

<a id="58-r4r8-implementation-preflight--2026-11-06"></a>

- [58. R4–R8 implementation preflight — 2026-11-06](build-log.md#plan-history-96)

<a id="59-r4r8-implementation-continuation--2026-11-06-checkpoint-superseded-by-60"></a>

- [59. R4–R8 implementation continuation — 2026-11-06 (checkpoint superseded by §60)](build-log.md#plan-history-97)

<a id="60-r4-order-flow-implementation-status--2026-11-07"></a>

- [60. R4 order-flow implementation status — 2026-11-07](build-log.md#plan-history-98)

<a id="61-r4-order-flow-completion-pass--2026-11-07"></a>

- [61. R4 order flow completion pass — 2026-11-07](build-log.md#plan-history-99)

<a id="active-deployment-entry-points--2026-11-07"></a>

- [Active deployment entry points — 2026-11-07](build-log.md#plan-history-100)

<a id="r4-checkout-placement-follow-up--2026-11-07"></a>

- [R4 checkout placement follow-up — 2026-11-07](build-log.md#plan-history-101)

<a id="62-r4-authenticated-preview-uat--2026-11-07"></a>

- [62. R4 authenticated Preview UAT — 2026-11-07](build-log.md#plan-history-102)

<a id="63-assigned-sales-order-access--2026-11-07"></a>

- [63. Assigned Sales order access — 2026-11-07](build-log.md#plan-history-103)

**Tích hợp dev · 23/11/2026.** #46, #48 và #47 đã vào dev theo thứ tự. Lát cắt tiếp theo lấy các thay đổi Staff của #45 trong PR riêng, gồm S36/S37, S46, bảng responsive, thông báo, sidebar và phần hiển thị Analytics. Migration thông báo S46 mang mã riêng và chưa chạy trên cơ sở dữ liệu dùng chung. Các điểm chưa kiểm chứng được ghi trong build log.

**Vercel telemetry · 27/11/2026.** PR tích hợp vào dev gộp Staff Web Analytics (#63), Storefront Speed Insights (#64) và Staff Speed Insights (#65). Cần xác nhận dữ liệu đến đúng project sau khi triển khai.

**Merge status · 13/12/2026.** Sales Pipeline displays registration and actual shared production status. Lead In customer selection awaits a decision on how it relates to the S31 quote consent and eligibility requirements.

## Quyết định chủ dự án 2026-12-19 — Design service và file của đơn hàng

- Khách và Dony trao đổi thiết kế ngoài hệ thống (điện thoại/Zalo). Web không còn duyệt proof, yêu cầu sửa hay trả lời; Sales chỉ tải lên bản chốt (mặt trước, mặt sau, logo). Số điện thoại bắt buộc, mô tả yêu cầu không còn độ dài tối thiểu. Quyết định này thay luồng review trong S24/S26/S29; phí thiết kế Complex giữ nguyên.
- Mỗi đơn lưu riêng ảnh mặt trước, mặt sau, file logo và bản vẽ kỹ thuật (Sales Admin tải sau) trong `app_private.order_design_files`; sửa trong My designs không đổi đơn.
- Trạng thái: code trên nhánh `dev-na-design-service-offline`, chưa commit. Migration `20261219090000` chưa áp dụng lên database chung; chờ chủ dự án duyệt.

### Bổ sung 2026-12-19 — thông số in, thay bản chốt, yêu cầu huỷ

- Staff ghi vải, màu, kiểu in, mặt in cùng lúc up bản chốt; bỏ ô vị trí/kích thước (ghi trong bản vẽ kỹ thuật); khách chỉ xem.
- Staff được thay bản chốt ghi nhầm; đơn đã đặt giữ bản cũ.
- Sau khi đã làm thiết kế/sample, khách muốn huỷ phải gửi yêu cầu → Sales Admin báo số tiền → khách thanh toán mô phỏng → Sales Admin duyệt. Bỏ nút yêu cầu sửa sample.
- Khác với `docs/spec/` hiện tại (chưa sửa spec). Migration `20261219090000` chưa chạy trên database nào.

## Quyết định 2026-12-22 — định dạng mã số thuế (S30)

- Theo yêu cầu của thành viên nhóm (Ngọc Anh): mã số thuế của khách công ty phải là 10 chữ số, hoặc 10 chữ số + "-" + 3 chữ số với chi nhánh (`0101234567-001`). Dấu cách và dấu chấm được bỏ; 13 chữ số liền được tự thêm dấu gạch.
- Kiểm tra cả trên form S30 và server (`packages/domain/orders/buyer-input.ts`). Không kiểm tra chữ số kiểm tra (checksum) và không tra cứu cơ quan thuế.
- Khác với `docs/spec/screens/S30-create-order.md` (1–50 ký tự); spec chưa sửa. Đơn cũ không bị đổi; MST cũ sai định dạng được điền sẵn sẽ báo lỗi để khách sửa.

## Owner decision 2026-12-22 — staff silent merge

Sales Admin may sew a paid order in a batch run without the Customer joining the batch (beyond spec MFG-10; spec not edited). Staff only; the order keeps its price and due date.

## Owner decisions 2026-12-22 — answers to the spec-sync questions

C-02 retired terms page redirects; C-06 minimum is 10, an accepted design fee ends free cancellation; C-10 the Customer pays the fee, Sales Admin confirms, then the order is cancelled; C-11 official delivery date after a batch closes; C-12 no-answer samples are warned and closed by staff, never automatically; C-14 retired policies hidden; C-17 notify Customers of a short or cancelled batch; C-20 add the foreign keys; C-13, C-15, C-26 fix. C-04, C-18 confirmed.
