# AI Usage Log — WeaveLink Final

**DBIZ 3 · Group B · Final only · Repository evidence through `dev@c29e8ba1` (22 December 2026)**

This retrospective follows the work that turned the approved project specification into the Storefront and Staff CRM. The prompts are reconstructions from the development plan, build log, test reports and Git history, except the [eight original prompts](#original-prompts-kept-by-long). Outputs describe the recorded checkpoints. For F-01A–F-01F and F-03–F-05, An Khánh's attribution comes from the project owner's retrospective confirmation. Where an independent reviewer or a test result is unavailable, the entry gives the level of confirmation in the sources.

### Inputs for reproducing the Final build

Use the [current plan sections 0.1–0.6](build/development-plan.md#01-document-map-spec-kit-equivalents) alongside the [PRD](prd.md), [module specifications](spec/specs/), [function list](spec/docs/function-list.md), [screen catalogue and mockups](spec/docs/screen-list.md), [data package](../data/README.md), and [build log](build/build-log.md). Use the older R0–R10 labels below as the historical sequence. When revisions differ, apply the current plan and recorded owner decisions.

Start with the [repository setup](../README.md). Use the lockfile, checked-in migrations and assets, and approved synthetic data. PR #228 refreshed the synthetic seed to match the repository migrations. Use the current data package and keep the archived November seed with its historical schema. Configure both application origins and approved test credentials via the environment, and restore product AI from the [n8n runbook](../integrations/n8n/README.md). Pin each deployment, workflow and test run to its own recorded revision. Hosted Production checks below refer to their recorded builds, which can differ from the latest dev code.

## 1. Initial build

| Milestone | Module scope | Key entries |
| --- | --- | --- |
| R0 | Architecture and scope across MFG-01–12 | F-01A, F-20 |
| R1 | App roots, deployments, database, sessions and outbox | F-01B–F-01F |
| R2 | Identity, profile, Staff accounts and catalog (MFG-01–04) | F-02, F-21 |
| R3 | Customer self-design (MFG-05) | F-03, F-23 |
| R4 | Order lifecycle, payment and contracts (MFG-06/07/09) | F-04, F-24 |
| R5 | Sales CRM and design service (MFG-05/08) | F-05, F-14, F-14A |
| R6 | Expanded commercial rules (MFG-06/07/09) | F-10, F-24 |
| R7 | Production and batching (MFG-10) | F-11, F-11A, F-11B, F-24 |
| R8 | Catalog AI, mockups and Analytics (MFG-04/05/11) | F-12, F-12A, F-15–F-17, F-22, F-23 |
| R9 | Operations (MFG-12) | F-13, F-18, F-26 |
| R10 | Integration, evidence and release review | F-19, F-20, F-25, F-26 |

### F-01A · R0 · Architecture and implementation roadmap

**Date:** 27/10/2026

**MFG:** Shared · MFG-01–12.

**Runner and review:** An Khánh ran Codex and approved the stack, roadmap and separate deployments.

**Reconstructed prompt**

> Read the PRD, specs and data model. Map requirements and acceptance criteria to MFGs, screens, roles, APIs and tests. Sequence the work by dependency and record the approved stack, release scope and review process.

**Output and verification:** The roadmap and repository review guidance were consolidated. The implementation diff was awaiting review.

[Build log checkpoint](https://github.com/ankhanhwork/weavelink-project/blob/093a1e72/docs/build/build-log.md#L52) · [Build log checkpoint](https://github.com/ankhanhwork/weavelink-project/blob/093a1e72/docs/build/build-log.md#L65) · [Build log checkpoint](https://github.com/ankhanhwork/weavelink-project/blob/093a1e72/docs/build/build-log.md#L78)

### F-01B · R1 · Two application roots and shared workspace

**Date:** 27/10/2026

**MFG:** Shared · MFG-01–12.

**Runner and review:** An Khánh ran Codex and approved the two-app layout.

**Reconstructed prompt**

> Create independent Next.js App Router and TypeScript roots for Storefront and Staff CRM, with a shared npm lockfile. Build separate responsive shells, with public navigation and role-based Staff menus. Share domain and auth code where the rules match.

**Output and verification:** Both application roots passed typecheck and production build.

[Build log checkpoint](https://github.com/ankhanhwork/weavelink-project/blob/093a1e72/docs/build/build-log.md#L78)

### F-01C · R1 · CI and HTTP smoke tests

**Date:** 27/10/2026

**MFG:** Shared · MFG-01–12.

**Runner and review:** An Khánh ran the local checks with Codex. Diff review was pending.

**Reconstructed prompt**

> From a clean checkout run npm ci, typecheck, build and tests. Add CI to reproduce these steps. Serve each production build, assert the correct portal HTML and check 404 behavior for unavailable routes.

**Output and verification:** Both local HTTP smoke tests passed. GitHub CI and macOS/Linux execution were still unverified at this checkpoint.

[Build log checkpoint](https://github.com/ankhanhwork/weavelink-project/blob/093a1e72/docs/build/build-log.md#L78)

### F-01D · R1 · Quickstart and separate deployments

**Date:** 27–31/10/2026

**MFG:** Shared deployment · MFG-01 sign-in.

**Runner and review:** An Khánh ran Codex and approved the root directories and domains.

**Reconstructed prompt**

> Document clean checkout setup, environment-variable names and exact origins. Set separate Vercel roots and environment scopes. Record deployed commits and test public images, navigation and demo sign-in on each portal.

**Output and verification:** Both Previews became Ready. The first-page images loaded and Customer sign-in recovered after the origin configuration was corrected.

[Build log checkpoint](https://github.com/ankhanhwork/weavelink-project/blob/093a1e72/docs/build/build-log.md#L78) · [Build log checkpoint](https://github.com/ankhanhwork/weavelink-project/blob/093a1e72/docs/build/build-log.md#L852) · [Build log checkpoint](https://github.com/ankhanhwork/weavelink-project/blob/093a1e72/docs/build/build-log.md#L918)

### F-01E · R1 · Database migrations and synthetic data

**Date:** 28/10/2026

**MFG:** MFG-01–04.

**Runner and review:** An Khánh ran Codex and confirmed the Supabase target.

**Reconstructed prompt**

> Confirm the target read-only. Apply the identity/session and catalog migrations in order in an isolated environment. Import synthetic data, preserving IDs and relations, and verify Published catalog reads, data types, restricted roles and private Storage.

**Output and verification:** The database foundation and demo catalog supported the first public pages and APIs. Entry 14 records 29 passing tests and both builds.

[Build log checkpoint](https://github.com/ankhanhwork/weavelink-project/blob/093a1e72/docs/build/build-log.md#L157) · [Build log checkpoint](https://github.com/ankhanhwork/weavelink-project/blob/093a1e72/docs/build/build-log.md#L175) · [Build log checkpoint](https://github.com/ankhanhwork/weavelink-project/blob/093a1e72/docs/build/build-log.md#L307) · [Build log checkpoint](https://github.com/ankhanhwork/weavelink-project/blob/093a1e72/docs/build/build-log.md#L325) · [Build log checkpoint](https://github.com/ankhanhwork/weavelink-project/blob/093a1e72/docs/build/build-log.md#L349)

### F-01F · R1 · Sessions, access and retryable outbox

**Date:** 28–29/10/2026

**MFG:** MFG-01/02/03/12.

**Runner and review:** An Khánh ran Codex and approved the registration limit recorded in the log.

**Reconstructed prompt**

> Wire login, session callbacks and logout for both portals. Test expiry, wrong-role and cross-portal denial. Create verification jobs in an outbox and exercise retry and deduplication with a simulator. Record any real Storage or n8n checks separately.

**Output and verification:** Portal sign-in and SQL checks for signup and the worker passed. Selected Storage and n8n operations were checked later. Real email and scheduling were open at this checkpoint.

[Build log checkpoint](https://github.com/ankhanhwork/weavelink-project/blob/093a1e72/docs/build/build-log.md#L203) · [Build log checkpoint](https://github.com/ankhanhwork/weavelink-project/blob/093a1e72/docs/build/build-log.md#L259) · [Build log checkpoint](https://github.com/ankhanhwork/weavelink-project/blob/093a1e72/docs/build/build-log.md#L281) · [Build log checkpoint](https://github.com/ankhanhwork/weavelink-project/blob/093a1e72/docs/build/build-log.md#L349) · [Build log checkpoint](https://github.com/ankhanhwork/weavelink-project/blob/093a1e72/docs/build/build-log.md#L727)

### F-02 · R2 · Identity, account management and catalog

**Date:** 29/10–15/11/2026

**MFG:** MFG-01/02/03/04.

**Runner and review:** Ngọc Anh checked the garment-style catalog with Claude Code. An Khánh led the Supabase Auth transition with Claude Code.

**Reconstructed prompt**

> Implement sign-in, signup, verification, recovery, profile, password, notifications and Staff accounts. Add catalog search, filters, fabric/colour/print choices and quantity pricing. Build Staff catalog editing, publishing and print rules, preserving historical snapshots. Use current spec decisions for retired routes.

**Output and verification:** Auth migration and catalog checks were recorded separately, including legacy account linking and the garment-style catalog flow.

[Build log checkpoint](https://github.com/ankhanhwork/weavelink-project/blob/093a1e72/docs/build/build-log.md#L3942) · [Build log checkpoint](https://github.com/ankhanhwork/weavelink-project/blob/093a1e72/docs/build/build-log.md#L3878) · [Commit cfc4d8b5](https://github.com/ankhanhwork/weavelink-project/commit/cfc4d8b5)

### F-03 · R3 · Self-design editor and gallery

**Date:** 31/10/2026

**MFG:** MFG-05.

**Runner and review:** An Khánh ran the work and checked the output with the agent. No independent reviewer is recorded.

**Reconstructed prompt**

> Build the S20 editor in millimetres from garment calibration, with private upload/read, artwork and size limits, print zones, versioned saving, S25 gallery and restore. Check narrow screens and exact version handoff to checkout. Use the later R8 entries for background removal, mockups and try-on.

**Output and verification:** The editor, gallery and API were built. All 77 tests passed. The browser run used synthetic fixtures and full Storage/RLS acceptance remained open.

[Build log checkpoint](https://github.com/ankhanhwork/weavelink-project/blob/093a1e72/docs/build/build-log.md#L930) · [Commit 29a7441e](https://github.com/ankhanhwork/weavelink-project/commit/29a7441e)

### F-04 · R4 · Order, sample, contract and payment lifecycle

**Date:** 06–07/11/2026

**MFG:** MFG-06/07/09.

**Runner and review:** An Khánh ran Customer and Staff verification. No independent reviewer is recorded.

**Reconstructed prompt**

> Implement S30 and S33–S40 across both portals, preserving price, fees, files and contract snapshots. Exercise sample-required and sample-skipped flows, signing, failed deposit and retry, production, delivery and balance. Verify assigned Sales access and confirm settlement against the database using the Final demo payment mode.

**Output and verification:** A synthetic Preview order reached Completed. The private PDF path was corrected and 130 tests plus both builds passed. Payments were simulated.

[Build log checkpoint](https://github.com/ankhanhwork/weavelink-project/blob/093a1e72/docs/build/build-log.md#L1311) · [Build log checkpoint](https://github.com/ankhanhwork/weavelink-project/blob/093a1e72/docs/build/build-log.md#L1410) · [Commit 3601bfc5](https://github.com/ankhanhwork/weavelink-project/commit/3601bfc5)

### F-05 · R5 · CRM and design-service foundation

**Date:** 08/11/2026

**MFG:** MFG-05/08.

**Runner and review:** An Khánh ran Codex and verified Customer and Staff sessions. No independent reviewer is recorded.

**Reconstructed prompt**

> Implement S24–S29, role-scoped pipeline and design workspace. Preserve assignment, design versions, approval and one-time fee allocation to the originating order. Apply the later decisions in F-14 and F-14A when reproducing Final.

**Output and verification:** The initial Preview walkthrough covered collaboration and Customer approval of version 3. Later Final decisions changed how the parties exchange design feedback.

[Build log checkpoint](https://github.com/ankhanhwork/weavelink-project/blob/093a1e72/docs/build/build-log.md#L2735) · [Build log checkpoint](https://github.com/ankhanhwork/weavelink-project/blob/093a1e72/docs/build/build-log.md#L2833) · [Build log checkpoint](https://github.com/ankhanhwork/weavelink-project/blob/093a1e72/docs/build/build-log.md#L2843) · [Commit 5a5a5d4a](https://github.com/ankhanhwork/weavelink-project/commit/5a5a5d4a)

### F-10 · R6 · Commercial completion and contract versions

**Date:** 08–11/11/2026

**MFG:** MFG-06/07/09.

**Runner and review:** Quốc Anh implemented and tested locally. Codex recorded the integrated dev check.

**Reconstructed prompt**

> Add cancellation and refunds, receipt timers, overdue balance, S41/S42 transactions and reconciliation, and S43–S45 versioned contract templates. Verify signing challenges, timer idempotency, preservation of signed records and current fee/partial-refund rules.

**Output and verification:** Implementation and local checks were recorded separately for each slice. Settlement and refunds used the demo simulation.

[Build log checkpoint](https://github.com/ankhanhwork/weavelink-project/blob/093a1e72/docs/build/build-log.md#L3036) · [Build log checkpoint](https://github.com/ankhanhwork/weavelink-project/blob/093a1e72/docs/build/build-log.md#L3135) · [Build log checkpoint](https://github.com/ankhanhwork/weavelink-project/blob/093a1e72/docs/build/build-log.md#L3675) · [Build log checkpoint](https://github.com/ankhanhwork/weavelink-project/blob/093a1e72/docs/build/build-log.md#L3690) · [Build log checkpoint](https://github.com/ankhanhwork/weavelink-project/blob/093a1e72/docs/build/build-log.md#L3722) · [Build log checkpoint](https://github.com/ankhanhwork/weavelink-project/blob/093a1e72/docs/build/build-log.md#L3742) · [Commit 0c156b00](https://github.com/ankhanhwork/weavelink-project/commit/0c156b00)

### F-11 · R7 · Production planning and batching

**Date:** 10/11/2026

**MFG:** MFG-10, with MFG-04/06/09 integration.

**Runner and review:** Quốc Anh ran the production branch checks. Codex recorded the post-pull dev verification.

**Reconstructed prompt**

> Implement S31 and S46 with existing runs, flexible groups and individual plans. Check calendar, capacity, discount, lead time and policy snapshots. Add scoped warnings and leave approval/start to Staff. Apply later batch rules in F-11A and F-11B and use the current replacement behavior for S32.

**Output and verification:** The planning console, capacity settings and waiting warnings were recorded. Warning coverage for approved plans at risk remained open at that checkpoint.

[Build log checkpoint](https://github.com/ankhanhwork/weavelink-project/blob/093a1e72/docs/build/build-log.md#L3081) · [Build log checkpoint](https://github.com/ankhanhwork/weavelink-project/blob/093a1e72/docs/build/build-log.md#L3092) · [Build log checkpoint](https://github.com/ankhanhwork/weavelink-project/blob/093a1e72/docs/build/build-log.md#L3103) · [Build log checkpoint](https://github.com/ankhanhwork/weavelink-project/blob/093a1e72/docs/build/build-log.md#L3123) · [Commit 08a4ff99](https://github.com/ankhanhwork/weavelink-project/commit/08a4ff99)

### F-12 · R8 · Analytics, reports and initial AI explanation

**Date:** 15–27/11/2026

**MFG:** MFG-11, with linked R8 scope in MFG-04/05.

**Runner and review:** Thành ran the S47 work with Claude Code and reconciled reports. An Khánh approved the Apply behavior.

**Reconstructed prompt**

> Build S47 Overview and Journey. Scope filters, charts, tables, export and AI to the report data and compare totals against independent SQL. Apply the later chat history, ranking and cross-period requirements in F-22. Use F-12A, F-15, F-16 and F-23 for other R8 features.

**Output and verification:** The team verified tab filters, S47 explanations via n8n and an order/transaction reconciliation on localhost.

[Build log checkpoint](https://github.com/ankhanhwork/weavelink-project/blob/093a1e72/docs/build/build-log.md#L3913) · [Build log checkpoint](https://github.com/ankhanhwork/weavelink-project/blob/093a1e72/docs/build/build-log.md#L4173) · [Build log checkpoint](https://github.com/ankhanhwork/weavelink-project/blob/093a1e72/docs/build/build-log.md#L4196) · [Build log checkpoint](https://github.com/ankhanhwork/weavelink-project/blob/093a1e72/docs/build/build-log.md#L4267) · [Build log checkpoint](https://github.com/ankhanhwork/weavelink-project/blob/093a1e72/docs/build/build-log.md#L4601) · [Commit eb561a5f](https://github.com/ankhanhwork/weavelink-project/commit/eb561a5f)

### F-13 · R9 · Settings, audit and monitoring

**Date:** 11/11–21/12/2026

**MFG:** MFG-12.

**Runner and review:** Thành ran the S49/S50 work and monitoring checks, with Claude on the monitoring work.

**Reconstructed prompt**

> Implement approved S49 settings and S50 audit filters, with role checks and shipping-fee snapshots. Add health checks, request IDs, metrics and alerts, then rehearse a failure in isolation. Record the backup/restore limits.

**Output and verification:** S49/S50 were partly implemented and six monitoring cases passed on the isolated setup and after merge. Full MFG-12 acceptance remained open.

[Build log checkpoint](https://github.com/ankhanhwork/weavelink-project/blob/093a1e72/docs/build/build-log.md#L3665) · [Build log checkpoint](https://github.com/ankhanhwork/weavelink-project/blob/093a1e72/docs/build/build-log.md#L4196) · [Build log checkpoint](https://github.com/ankhanhwork/weavelink-project/blob/093a1e72/docs/build/build-log.md#L7274) · [Build log checkpoint](https://github.com/ankhanhwork/weavelink-project/blob/093a1e72/docs/build/build-log.md#L7286) · [Commit 55b3f7ad](https://github.com/ankhanhwork/weavelink-project/commit/55b3f7ad)

## 2. Testing and fixes

Tests are grouped by their primary roadmap milestone. R1 setup checks are recorded with the build entries.

### F-06B · R2 · Catalog layout and Lighthouse retest

**Date:** December 2026

**MFG:** MFG-04.

**Runner and review:** Long ran the checks and corrected the Lighthouse record. No independent reviewer is recorded.

**Reconstructed prompt**

> Retest catalog design in English and Vietnamese, check filters and Contact navigation, and run the production build and Lighthouse on localhost. Record measurements from the saved run.

**Output and verification:** The build log contains UI captures and Lighthouse evidence. The correction is traceable in Git.

[Build log checkpoint](https://github.com/ankhanhwork/weavelink-project/blob/093a1e72/docs/build/build-log.md#L6779) · [Build log checkpoint](https://github.com/ankhanhwork/weavelink-project/blob/093a1e72/docs/build/build-log.md#L6791) · [Commit dc4a31de](https://github.com/ankhanhwork/weavelink-project/commit/dc4a31de)

### F-06 · R2–R5 · Phase A role-based UAT

**Date:** 10–11/11/2026

**MFG:** MFG-01–09.

**Runner and review:** Ngọc Anh and Hải Minh ran their assigned cases with Claude Code. An Khánh reviewed documented UI changes.

**Reconstructed prompt**

> Walk through Customer and Staff scenarios by role. Compare expected and observed results, reproduce failures and rerun the affected scenarios after fixes.

**Output and verification:** Ngọc Anh addressed UI and empty states. Hải Minh exercised order and contract scenarios and addressed saved findings.

[Build log checkpoint](https://github.com/ankhanhwork/weavelink-project/blob/093a1e72/docs/build/build-log.md#L3620) · [Build log checkpoint](https://github.com/ankhanhwork/weavelink-project/blob/093a1e72/docs/build/build-log.md#L3642) · [Build log checkpoint](https://github.com/ankhanhwork/weavelink-project/blob/093a1e72/docs/build/build-log.md#L3781) · [Build log checkpoint](https://github.com/ankhanhwork/weavelink-project/blob/093a1e72/docs/build/build-log.md#L3811) · [Commit 27927d57](https://github.com/ankhanhwork/weavelink-project/commit/27927d57)

### F-06A · R2–R5 · Bilingual Storefront and Staff UI checks

**Date:** 18–19/11/2026

**MFG:** MFG-04/05/06/08.

**Runner and review:** Hải Minh ran the two-portal checks. An Khánh supplied desktop references.

**Reconstructed prompt**

> Check S14/S15, the S20 editor, checkout and CRM lists against mockups. Verify EN/VI, focus, contrast, responsive layout, status labels and shared controls.

**Output and verification:** The UI foundation, bilingual controls and Staff tables were checked. The translation checkpoint recorded 340 passing tests and limitations for dynamic strings.

[Build log checkpoint](https://github.com/ankhanhwork/weavelink-project/blob/093a1e72/docs/build/build-log.md#L3954) · [Build log checkpoint](https://github.com/ankhanhwork/weavelink-project/blob/093a1e72/docs/build/build-log.md#L3986) · [Build log checkpoint](https://github.com/ankhanhwork/weavelink-project/blob/093a1e72/docs/build/build-log.md#L3993) · [Build log checkpoint](https://github.com/ankhanhwork/weavelink-project/blob/093a1e72/docs/build/build-log.md#L4029) · [Commit bb5d2f1d](https://github.com/ankhanhwork/weavelink-project/commit/bb5d2f1d)

### F-07 · R4/R6/R8 · Integration and independent KPI reconciliation

**Date:** 15–17/12/2026

**MFG:** MFG-06/07/09/11.

**Runner and review:** Quốc Anh ran QA. Thành separately cross-checked orders, transactions and the S47 reporting period.

**Reconstructed prompt**

> Run the integration cases on localhost. Reconcile S47 Overview against an independent SQL query, and record environment blockers and retest outcomes.

**Output and verification:** ST-INT-001 passed against independent SQL. The team also recorded a separate cross-check of Long’s order and payment evidence.

[Build log checkpoint](https://github.com/ankhanhwork/weavelink-project/blob/093a1e72/docs/build/build-log.md#L5730) · [Build log checkpoint](https://github.com/ankhanhwork/weavelink-project/blob/093a1e72/docs/build/build-log.md#L4601) · [Commit 81708df4](https://github.com/ankhanhwork/weavelink-project/commit/81708df4)

### F-08 · R4–R7/R10 · Cycle 3 fixes and regression

**Date:** 17–19/12/2026

**MFG:** MFG-04/05/06/07/08/09/10.

**Runner and review:** Quốc Anh ran and summarized the cycle. Release decisions belonged to An Khánh.

**Reconstructed prompt**

> Test order completion, cancellation, sample fees, stale quotes and assigned Sales access. Reproduce each defect, verify the fix, then rerun regression against a pinned commit.

**Output and verification:** C3-13 passed 32/32 on b68bc51. A later baseline ran 464 automated checks. The release review required another regression on the release commit.

[Build log checkpoint](https://github.com/ankhanhwork/weavelink-project/blob/093a1e72/docs/build/build-log.md#L6008) · [Build log checkpoint](https://github.com/ankhanhwork/weavelink-project/blob/093a1e72/docs/build/build-log.md#L6416) · [Commit 8ee420fb](https://github.com/ankhanhwork/weavelink-project/commit/8ee420fb)

### F-09 · R8/R10 · Cycle 4 UI, reliability and AI checks

**Date:** 21/12/2026

**MFG:** MFG-04/05/11 and shared portal UI.

**Runner and review:** Quốc Anh ran and reviewed the cycle. An Khánh owned the outstanding business and release decisions.

**Reconstructed prompt**

> Check keyboard use, accessibility, form failure, expired sessions and behavior when AI is unavailable. Spend the shared allowance on priority Copilot cases and log deferred cases.

**Output and verification:** There were 22 cases: 3 passed, 14 failed, 1 was N/A and 4 were unrun. The checkpoint recorded 24 defects and three AI cases deferred for budget.

[Build log checkpoint](https://github.com/ankhanhwork/weavelink-project/blob/093a1e72/docs/build/build-log.md#L7156) · [Build log checkpoint](https://github.com/ankhanhwork/weavelink-project/blob/093a1e72/docs/build/build-log.md#L7250) · [Build log checkpoint](https://github.com/ankhanhwork/weavelink-project/blob/093a1e72/docs/build/build-log.md#L7266) · [Commit 1fd6a87e](https://github.com/ankhanhwork/weavelink-project/commit/1fd6a87e)

### F-18 · R9 · Monitoring after merge

**Date:** 21/12/2026

**MFG:** MFG-12.

**Runner and review:** Thành ran the checks with Claude and repeated them after PR #154. No separate reviewer is recorded.

**Reconstructed prompt**

> Rerun the six isolated monitoring cases after merge. Check health, request IDs, log and alert evidence. Use read-only probes for hosted endpoints.

**Output and verification:** The six isolated cases passed before and after merge. Separate hosted checks followed, as recorded in F-26.

[Build log](https://github.com/ankhanhwork/weavelink-project/blob/093a1e72/docs/build/build-log.md#L7286) · [Monitoring rerun commit](https://github.com/ankhanhwork/weavelink-project/commit/721e71bd)

### F-19 · R10 · Release gate review

**Date:** 19–21/12/2026

**MFG:** Cross-module · MFG-01–12.

**Runner and review:** Quốc Anh prepared the QA recommendation. The release decision belonged to An Khánh.

**Reconstructed prompt**

> Reconcile build, integration and E2E results with the tested commit. List open, deferred and unrun cases. Specify which checks need repeating on the next candidate.

**Output and verification:** The recorded recommendation was a conditional classroom demo and no real-user release. Cycle 4 added unresolved issues; see F-25 and F-26 for later evidence.

[Build log](https://github.com/ankhanhwork/weavelink-project/blob/093a1e72/docs/build/build-log.md#L6534) · [Cycle 4 report commit](https://github.com/ankhanhwork/weavelink-project/commit/1fd6a87e) · [Release review](testing/test_report.md#release-review)

### F-25 · R2–R10 · Storefront and Staff UAT follow-up

**Date:** 22 December 2026

**MFG:** Cross-module UAT and regression.

**Runner and review:** Quốc Anh ran and fixed Storefront UAT with Claude Code. Ngọc Anh supplied an independent Staff localhost run. Thành reviewed its evidence and implemented separate Staff accessibility and session fixes.

**Reconstructed prompt**

> Rerun browser journeys by role and record each finding. Check quote Back behavior, selected variants through sign-in, field validation, notifications, responsive layout, keyboard focus and expired sessions. Preserve defect IDs, confirm business decisions and distinguish author checks from independent retests.

**Output and verification:** Storefront BUG-62–71 were addressed and BUG-61 was closed by team decision. The fix branch recorded 562/562 tests after merging dev, with independent review still required. In the later Staff evidence review, seven items passed and BUG-56–60 moved to Verified. Release checks remained open.

[Build log checkpoint](https://github.com/ankhanhwork/weavelink-project/blob/c29e8ba1/docs/build/build-log.md#L8826) · [Build log checkpoint](https://github.com/ankhanhwork/weavelink-project/blob/c29e8ba1/docs/build/build-log.md#L8865) · [Commit 3a508ebf](https://github.com/ankhanhwork/weavelink-project/commit/3a508ebf) · [Commit e5212451](https://github.com/ankhanhwork/weavelink-project/commit/e5212451) · [Commit 6655c0e0](https://github.com/ankhanhwork/weavelink-project/commit/6655c0e0) · [Commit 65f1fe0e](https://github.com/ankhanhwork/weavelink-project/commit/65f1fe0e) · [Commit 90bb4962](https://github.com/ankhanhwork/weavelink-project/commit/90bb4962) · [Commit 89ea13a3](https://github.com/ankhanhwork/weavelink-project/commit/89ea13a3) · [Staff independent retest](testing/test_evidence/staff/03_e2e/ST-E2E-003_local-staff-regression/run-005_2026-12-22/result.md)

#### F-25 follow-up · Exploratory user feedback

The team reports that friends of members tried the Storefront and commented on the interface, Design Tool, Dony AI and UX. Members reviewed the feedback and made UX changes during Phase 2. F-25 records examples of completed UX work and its QA evidence. The team summary does not tie individual comments to specific changes.

**Reconstructed task brief.** This depicts the work for a reader using the record. The original prompt was not retained.

> Review the UX feedback from friends who tried the Storefront. Check whether buyers keep their product choices after sign-in, can return from a quote without losing details, and can find the fields they need to fix. Rerun the affected paths and link the outcomes to the defect register.

[User feedback summary](testing/test_report.md#exploratory-feedback-from-users) · [Storefront QA report](testing/test_evidence/storefront/test_report.md#storefront-uat-on-2026-12-22)

### F-26 · R9/R10 · Main-only deployment and hosted retests

**Date:** 22 December 2026

**MFG:** MFG-12, with MFG-05 segmentation evidence.

**Runner and review:** An Khánh authored the deployment rule. Thành ran and reviewed the hosted monitoring retests with Codex.

**Reconstructed prompt**

> Restrict automatic Vercel deployment to main. Repeat public uptime and recovery probes, then verify signed-in segmentation and protected Staff reads on the pinned production deployment. Compare request exports, runtime logs and function memory with the raw evidence.

**Output and verification:** SYS-MON-003 passed 120 site checks, with serving SHA unconfirmed. SYS-MON-004 passed on 91f94c12, including the segmentation response and no 404/5xx in the sampled requests. All eight monitoring cases passed within scope. Continuous coverage and release-specific retests remain separate.

[Commit 77e2f8bc](https://github.com/ankhanhwork/weavelink-project/commit/77e2f8bc) · [Commit 426c4308](https://github.com/ankhanhwork/weavelink-project/commit/426c4308) · [Commit 868ae277](https://github.com/ankhanhwork/weavelink-project/commit/868ae277) · [SYS-MON-003 run-002](testing/test_evidence/staff/10_monitoring/SYS-MON-003_hosted-sites/run-002_2026-12-22/result.md) · [SYS-MON-004 run-005](testing/test_evidence/staff/10_monitoring/SYS-MON-004_vercel-logs-cpu-memory/run-005_2026-12-22/result.md)

## 3. Feature expansion and Final handoff

### F-12A · R2/R8 · Catalog data and grounded Copilot

**Date:** 23/11/2026

**MFG:** MFG-04.

**Runner and review:** Hải Minh ran the catalog migration and reviewed Copilot on localhost.

**Reconstructed prompt**

> Restructure the catalog around garment groups, fabric colours, Dony price breaks and compatible printing rules. Ground Compare and Advisory on these facts. Test search, a two-polo comparison and a restaurant recommendation.

**Output and verification:** Versioned catalog data and a published Copilot prompt were checked. The checkpoint records 346 passing tests. Dony confirmation of some data and surcharges remained open.

[Build log checkpoint](https://github.com/ankhanhwork/weavelink-project/blob/093a1e72/docs/build/build-log.md#L4279) · [Build log checkpoint](https://github.com/ankhanhwork/weavelink-project/blob/093a1e72/docs/build/build-log.md#L4289) · [Build log checkpoint](https://github.com/ankhanhwork/weavelink-project/blob/093a1e72/docs/build/build-log.md#L4298) · [Commit 609b5bb6](https://github.com/ankhanhwork/weavelink-project/commit/609b5bb6)

### F-14 · R5 · Final design-service workflow

**Date:** 19–22/12/2026

**MFG:** MFG-05/06/07/08.

**Runner and review:** Ngọc Anh ran local checks. An Khánh reviewed business decisions on contact, fees and print side.

**Reconstructed prompt**

> Move design discussions to phone or Zalo. Publish the agreed design files and print specifications for Customer review, then snapshot them on the order. Use the current cancellation and file rules, including the later changes in F-24.

**Output and verification:** The app gained final-design publishing and order-owned files. The log records successive policy decisions, including retention of Print side.

[Build log checkpoint](https://github.com/ankhanhwork/weavelink-project/blob/093a1e72/docs/build/build-log.md#L6938) · [Build log checkpoint](https://github.com/ankhanhwork/weavelink-project/blob/093a1e72/docs/build/build-log.md#L6981) · [Build log checkpoint](https://github.com/ankhanhwork/weavelink-project/blob/093a1e72/docs/build/build-log.md#L7053) · [Commit 3e61c923](https://github.com/ankhanhwork/weavelink-project/commit/3e61c923)

### F-14A · R5 · Sales case, quotes and invites

**Date:** 22/12/2026

**MFG:** MFG-05/06/08.

**Runner and review:** Hải Minh authored the changes. An independent reviewer is not identified in the cited commit.

**Reconstructed prompt**

> Add a role-scoped Sales case, quote requests and lead activation. Show the customer quote view and validate print assets before ordering. Check assigned lead, quote and file access in both portals.

**Output and verification:** Git records the routes, workflow changes, migrations and tests. The commit establishes implementation and test coverage.

[Commit ff97fccc](https://github.com/ankhanhwork/weavelink-project/commit/ff97fccc) · [Commit c153acbc](https://github.com/ankhanhwork/weavelink-project/commit/c153acbc) · [Build log](https://github.com/ankhanhwork/weavelink-project/blob/093a1e72/docs/build/build-log.md#L8002)

### F-11A · R7 · Individual plan capacity and S31/S46 parity

**Date:** 30/11/2026

**MFG:** MFG-10.

**Runner and review:** Long ran merge review with Claude Code. An Khánh integrated the Staff changes documented in the log.

**Reconstructed prompt**

> Align open-run eligibility between customer quoting and staff planning. Book capacity when individual plans are approved. Check rules against the current rows and role grants.

**Output and verification:** The capacity fix and SQL coverage were added. The migration checkpoint listed several SQL cases still to run.

[Build log checkpoint](https://github.com/ankhanhwork/weavelink-project/blob/093a1e72/docs/build/build-log.md#L5264) · [Build log checkpoint](https://github.com/ankhanhwork/weavelink-project/blob/093a1e72/docs/build/build-log.md#L5273) · [Build log checkpoint](https://github.com/ankhanhwork/weavelink-project/blob/093a1e72/docs/build/build-log.md#L5312) · [Commit 2196fe18](https://github.com/ankhanhwork/weavelink-project/commit/2196fe18) · [Commit 41fdd283](https://github.com/ankhanhwork/weavelink-project/commit/41fdd283)

### F-11B · R6–R7 · Batch planning UI and quotation safeguards

**Date:** December 2026

**MFG:** MFG-06/10.

**Runner and review:** Hải Minh authored the changes. An independent reviewer is not identified in the cited commits.

**Reconstructed prompt**

> Build planning overview and batch detail, show Dony savings separately from the customer discount, require agreement where applicable, and reject stale batch quotes.

**Output and verification:** Git records the UI, adjustable economics and stale-quote fix. Later staff-initiated batching is covered in F-24.

[Commit 9862bebd](https://github.com/ankhanhwork/weavelink-project/commit/9862bebd) · [Commit fbd8f56b](https://github.com/ankhanhwork/weavelink-project/commit/fbd8f56b) · [Commit fe8a4a24](https://github.com/ankhanhwork/weavelink-project/commit/fe8a4a24)

### F-15 · R8 · n8n migration for product AI

**Date:** 20/12/2026

**MFG:** MFG-04/05/11.

**Runner and review:** An Khánh led the migration. The runbook records environment checks; no independent reviewer is listed.

**Reconstructed prompt**

> Confirm the target account. Restore portable workflows, rebind credentials and run the minimum acceptance checks. Record the active workflow and application environment for each capability.

**Output and verification:** The migration recorded Preview Dony AI v2 and Analytics, Production Copilot v1, personal-photo Try-on and Analytics, and localhost segmentation. Synthetic Try-on remained inactive at that checkpoint.

[n8n migration runbook](../integrations/n8n/README.md#destination-drafts--20-december-2026) · [Migration commit](https://github.com/ankhanhwork/weavelink-project/commit/eaa0ad8d)

### F-16 · R3/R8 · Garment mockups and approval PDF

**Date:** 21/12/2026

**MFG:** MFG-05.

**Runner and review:** An Khánh ran Claude/Codex, supplied the Miora polo model and checked selected cases locally.

**Reconstructed prompt**

> Align Flat and 3D garment landmarks so placement stays consistent. Add real garment mockups, the polo sleeve pilot and editable collar/cuff colours. Export approval views and artwork measurements. Preserve the material and print-area rules.

**Output and verification:** The 3D editor and approval PDF landed. Wider sleeve-print approval and Miora/Hy3D commercial terms still needed confirmation.

[Build log checkpoint](https://github.com/ankhanhwork/weavelink-project/blob/093a1e72/docs/build/build-log.md#L7790) · [3D and PDF commit](https://github.com/ankhanhwork/weavelink-project/commit/a4212f09)

### F-16A · R2/R3/R8 · Storefront homepage, studio and account views

**Date:** December 2026

**MFG:** MFG-04/05/07 and shared Storefront UI.

**Runner and review:** Long authored the work and logged browser, reduced-motion and performance checks.

**Reconstructed prompt**

> Build the Dony homepage and a shared hero/studio rotation engine. Keep an image during garment swaps and support reduced motion. Carry the catalog styling into My designs and My orders, including status and next step.

**Output and verification:** The homepage, studio rotation and redesigned account views landed. Lighthouse mobile results varied between runs.

[Build log checkpoint](https://github.com/ankhanhwork/weavelink-project/blob/093a1e72/docs/build/build-log.md#L6654) · [Build log checkpoint](https://github.com/ankhanhwork/weavelink-project/blob/093a1e72/docs/build/build-log.md#L6670) · [Commit 64ccf558](https://github.com/ankhanhwork/weavelink-project/commit/64ccf558) · [Commit fb8456ad](https://github.com/ankhanhwork/weavelink-project/commit/fb8456ad) · [Commit e2273f4d](https://github.com/ankhanhwork/weavelink-project/commit/e2273f4d) · [Commit 6b33155f](https://github.com/ankhanhwork/weavelink-project/commit/6b33155f)

### F-17 · R8/R10 · Homepage spin follow-up

**Date:** 21–22/12/2026

**MFG:** MFG-04/05 and R10 integration.

**Runner and review:** Thành ran and reviewed with Claude. An Khánh approved the motion.

**Reconstructed prompt**

> Compare hero and studio frame changes under CPU throttling. Correct stutter, retain keyboard controls, reduced motion and photo fallback, then rerun checks after merging the shared controller.

**Output and verification:** The follow-up recorded 499 passing tests, typecheck and Storefront build. Safari and phones had not been checked in that run.

[Commit hero](https://github.com/ankhanhwork/weavelink-project/commit/79d31027) · [Release review](testing/test_report.md#release-review) · [Build log](https://github.com/ankhanhwork/weavelink-project/blob/093a1e72/docs/build/build-log.md#L7967)

### F-20 · R0/R10 · Synchronize the specs, data model and test plan

**Date:** 22 December 2026

**MFG:** MFG-01–12 · S01–S59.

**Runner and review:** Long coordinated the spec sync with Claude Code. An Khánh updated test plan revision 2.

**Reconstructed prompt**

> Compare the website and migrations with the module specs, screen catalogue, mockups, PRD, architecture and ERD. Record mismatches and owner decisions. Update requirements-to-test traceability, recapture changed screens and expand the case registers.

**Output and verification:** The plan now uses sections 0.1–0.6 for current status and retains R0–R10 as historical milestones. The inventory records 59 screen IDs and 55 rendered experiences. Revision 2 added 21 cases. At 4a17a2ec both builds, typecheck and 562 tests passed; rewritten functional cases and Cycle 5 were still unrun.

[Build log checkpoint](https://github.com/ankhanhwork/weavelink-project/blob/c29e8ba1/docs/build/build-log.md#L8421) · [Build log checkpoint](https://github.com/ankhanhwork/weavelink-project/blob/c29e8ba1/docs/build/build-log.md#L8799) · [Commit 71444cb4](https://github.com/ankhanhwork/weavelink-project/commit/71444cb4) · [Commit 358f3f5b](https://github.com/ankhanhwork/weavelink-project/commit/358f3f5b) · [Commit fdf56317](https://github.com/ankhanhwork/weavelink-project/commit/fdf56317) · [Test plan revision 2](testing/test_plan.md)

### F-21 · R2 · Bilingual catalog and read-only Sales access

**Date:** 22 December 2026

**MFG:** MFG-04 · S14–S19/S52–S53.

**Runner and review:** An Khánh implemented and logged the bilingual catalog verification. Independent review is not identified in the cited commits.

**Reconstructed prompt**

> Localize product content for English and Vietnamese. Give Sales read-only access to Published product list and detail. Keep category and product editing scoped to authorized Staff. Check both locales and the Sales role without edit actions.

**Output and verification:** Git records bilingual catalog content, the read-only Sales product routes and a bilingual catalog verification checkpoint.

[Commit b2ebc777](https://github.com/ankhanhwork/weavelink-project/commit/b2ebc777) · [Commit 2d483468](https://github.com/ankhanhwork/weavelink-project/commit/2d483468) · [Commit 441dd8fa](https://github.com/ankhanhwork/weavelink-project/commit/441dd8fa)

### F-22 · R8 · Analytics assistant and saved chats

**Date:** 22 December 2026

**MFG:** MFG-11 · S47.

**Runner and review:** An Khánh ran Claude Code and logged history and assistant checks.

**Reconstructed prompt**

> Extend S47 to answer rankings, journey and follow-up questions, and allow explicit requests for another period or filter. Store chat history per account with New chat and preserve report scope. Check history persistence and account isolation.

**Output and verification:** The assistant gained follow-up queries and per-account chat history. The team's checks and later spec/data sync are recorded separately.

[Build log checkpoint](https://github.com/ankhanhwork/weavelink-project/blob/c29e8ba1/docs/build/build-log.md#L8516) · [Build log checkpoint](https://github.com/ankhanhwork/weavelink-project/blob/c29e8ba1/docs/build/build-log.md#L8567) · [Commit 13d6faad](https://github.com/ankhanhwork/weavelink-project/commit/13d6faad) · [Commit 8416a5c7](https://github.com/ankhanhwork/weavelink-project/commit/8416a5c7) · [Commit 97ef5c19](https://github.com/ankhanhwork/weavelink-project/commit/97ef5c19)

### F-23 · R3/R8 · Expand 3D and artwork preparation

**Date:** 22 December 2026

**MFG:** MFG-05/06 · S20–S23/S30.

**Runner and review:** An Khánh ran and checked the design work with Claude Code. Independent review is not identified in the cited checkpoints.

**Reconstructed prompt**

> Use the supplied 3D models in the Design and Home studios. Align print areas and garment parts. Add vector logos, crop/erase and subject cut-out by words or brush. Keep positions and colours through preview and save, including small coloured text in JPEG logos. Snapshot vector files as private order assets.

**Output and verification:** The 3D and artwork tools, vector files on orders and JPEG colour fix landed. The log records the applied order vector migration. AI and asset release gates remain tracked separately.

[Build log checkpoint](https://github.com/ankhanhwork/weavelink-project/blob/c29e8ba1/docs/build/build-log.md#L8674) · [Build log checkpoint](https://github.com/ankhanhwork/weavelink-project/blob/c29e8ba1/docs/build/build-log.md#L8738) · [Commit 7d390769](https://github.com/ankhanhwork/weavelink-project/commit/7d390769) · [Commit ba371111](https://github.com/ankhanhwork/weavelink-project/commit/ba371111) · [Commit 4ec74852](https://github.com/ankhanhwork/weavelink-project/commit/4ec74852) · [Commit 97ab2e36](https://github.com/ankhanhwork/weavelink-project/commit/97ab2e36) · [Commit 125f6910](https://github.com/ankhanhwork/weavelink-project/commit/125f6910)

### F-24 · R4–R7 · Ordering, batch operations and customer communications

**Date:** 22 December 2026

**MFG:** MFG-01/05/06/07/08/09/10 · S27–S46/S54/S58/S59.

**Runner and review:** Hải Minh authored the batching, cancellation and sample work. Ngọc Anh authored contract and email changes. An Khánh recorded the email decision and checks.

**Reconstructed prompt**

> Implement Staff-side batching, ship-together suggestions and silent merge per the latest approved rules. Apply pay-then-confirm cancellation, sleeve images, logo deselection and current sample policy. Provide contract view/download, lead activation, and approved order-placed and delivery emails. Keep existing order/contract snapshots and test synthetic recipient flows.

**Output and verification:** The cited changes landed. The PRD now allows the two order emails; the build log records local and release evidence for those messages. The current plan tracks remaining cancellation and end-to-end checks.

[Build log checkpoint](https://github.com/ankhanhwork/weavelink-project/blob/c29e8ba1/docs/build/build-log.md#L8348) · [Build log checkpoint](https://github.com/ankhanhwork/weavelink-project/blob/c29e8ba1/docs/build/build-log.md#L8837) · [Build log checkpoint](https://github.com/ankhanhwork/weavelink-project/blob/c29e8ba1/docs/build/build-log.md#L8853) · [Commit b46b8a74](https://github.com/ankhanhwork/weavelink-project/commit/b46b8a74) · [Commit 39113a05](https://github.com/ankhanhwork/weavelink-project/commit/39113a05) · [Commit 6833a62d](https://github.com/ankhanhwork/weavelink-project/commit/6833a62d) · [Commit 41ca86fb](https://github.com/ankhanhwork/weavelink-project/commit/41ca86fb) · [Commit ec011ab4](https://github.com/ankhanhwork/weavelink-project/commit/ec011ab4) · [Commit ca0c38c8](https://github.com/ankhanhwork/weavelink-project/commit/ca0c38c8)

### Original prompts kept by Long

Unlike the reconstructed prompts in this log, these are the exact words typed into Claude Code (Vietnamese, spelling unchanged), copied on 22 December 2026 from Long's local session history. Times are UTC+7. "[…]" marks a cut. They cover Long's work only; the other members' original prompts are not in this record. Each one shows a decision the member took against or on top of the agent's output.

| When | Original prompt | What the member decided | Result |
| --- | --- | --- | --- |
| 25 Nov 16:51 | Hầu hết các thanh filter đang không được đồng bộ - có phần filter thì dạng trượt, có thanh thì dạng box ( không đều nhau) […] Lưu ý: Toàn bộ chỉ sửa cho phần phone và tablet, giữ nguyên cho laptop/pc | **Limited.** One filter grid on phones and tablets only; the laptop layout was off limits. | [9e12d84b](https://github.com/ankhanhwork/weavelink-project/commit/9e12d84b) |
| 30 Nov 16:47 | bảng này không có nút đóng - sửa lại khi bấm ra ngoài hoặc bấm vào nút đóng (cần thêm vào bảng) thì sẽ hiện ra 1 bảng thông báo ở giữa màn hình gồm 2 nút - lưu và thoát - không lưu và thoát | **Corrected.** The agent's lead panel could not be closed without losing edits; it got a close button and a save prompt. | [77e872e8](https://github.com/ankhanhwork/weavelink-project/commit/77e872e8) |
| 18 Dec 23:30 | TUYỆT ĐỐI không bịa review, số sao, bằng khen hay logo brand. Nếu thiếu thì để placeholder ghi rõ "[CHỜ XÁC MINH]" và báo tôi. […] DỪNG, chờ tôi duyệt bảng dữ kiện. | **Gated.** The homepage brief stopped the agent twice: Long approved the fact table (23:41) and then chose Concept A (23:55) before any code. | [64ccf558](https://github.com/ankhanhwork/weavelink-project/commit/64ccf558) |
| 19 Dec 03:40 | sao effect nhìn giả và đểu vậy | **Rejected.** The first homepage motion was reworked to be calmer within the hour. | [51c447e7](https://github.com/ankhanhwork/weavelink-project/commit/51c447e7) |
| 20 Dec 16:19 | Tôi không duyệt 1 phần trong mục 1 là bỏ hai mục khỏi thanh menu -> giữ nguyên thanh menu, còn lại duyệt | **Partly rejected.** Long refused one item of the agent's plan and approved the rest: sections now play without holding the scroll, the About page is gone. | [4de963a3](https://github.com/ankhanhwork/weavelink-project/commit/4de963a3) |
| 20 Dec 16:54 | tôi thấy sợi chỉ quá nhiều khiến cảm giác website bị chia cắt quá nhiều phần và ngắt quãng trải nghiệm khách hàng, hãy tiến hành /anthropic-skills:deep-research để nghiên cứu và design lại sao cho hợp lý hơn | **Rejected.** Long's own earlier request (a thread between all sections) did not work in use; after research the page became three acts with one thread. | [e01dc43e](https://github.com/ankhanhwork/weavelink-project/commit/e01dc43e) |
| 21 Dec 16:19 | tôi thấy khả năng cao do frame chưa khớp với nhau, chưa động bộ và kết nối với nhau nên xảy ra tình trạng khựng lại nhiều frame như tụt fps khiến animaiton bị khựng cho phần sản phẩm quay 360 độ ở đầu home page | **Diagnosed.** Long named the likely cause of the stutter; the spin was put in step with its photos, then rebuilt as one shared engine the same night. | [7c2dec35](https://github.com/ankhanhwork/weavelink-project/commit/7c2dec35) · [6b33155f](https://github.com/ankhanhwork/weavelink-project/commit/6b33155f) |
| 21 Dec 23:28 | 2. Back lại phần bản đồ trong trang contact về map đúng gg map của dony và được ghim đúng địa chỉ | **Reversed.** Replaced the illustration the agent had drawn on 20 December with Dony's pinned map. | [14c7beff](https://github.com/ankhanhwork/weavelink-project/commit/14c7beff) → [6b33155f](https://github.com/ankhanhwork/weavelink-project/commit/6b33155f) |

### Screen coverage for a replay

Use the current [screen catalogue](spec/docs/screen-list.md) and record the route, role, synthetic fixture, expected outcome, result and commit for each scenario. S02 and S32 are retired. S36 and S37 now redirect into S27/S28/S54. S38 is a section within S35, and S21–S23 are dialog or editor modes. The latest catalogue lists 58 screens and 54 rendered experiences. It keeps S02 as historical evidence. The coverage table below includes that retired ID for traceability.

| Screen IDs | Scope | Key entries |
| --- | --- | --- |
| S01–S03 | Home, Contact and the retired About route | F-02, F-16A, F-17 |
| S04–S13, S48, S51, S59 | Auth, profile, notifications, Staff and Customer accounts, activation | F-01F, F-02, F-14A, F-20, F-24 |
| S14–S19, S52–S53 | Public catalog, Staff products, categories and read-only Sales views | F-02, F-12A, F-21 |
| S20–S23, S25 | Editor, cut-out, mockups, try-on and gallery | F-03, F-15, F-16, F-23 |
| S24, S26–S29, S54–S57 | Design-service requests, triage, CRM cases and customer directory/profile | F-05, F-14, F-14A, F-20, F-24 |
| S30, S33–S40, S58 | Order, checkout, contracts, payment and large-order quotes | F-04, F-14A, F-24, F-25 |
| S31–S32, S46 | Production choices and Staff planning, including the retired standalone terms route | F-11, F-11A, F-11B, F-24 |
| S41–S45 | Transaction reconciliation and contract templates | F-10 |
| S47 | Reports, assistant and saved chats | F-07, F-12, F-22 |
| S49–S50 | Settings and audit log within the delivered scope | F-13, F-18, F-26 |

Use the [test plan](testing/test_plan.md) and [system report](testing/test_report.md) for final acceptance. Exercise Customer, Sales, Sales Admin and System Admin access. Run a synthetic order through completion, a Staff-assisted design, a batch or individual plan, and S47 on the resulting cohort. Record partial, blocked or unrun checks against the tested revision. Keep simulated payment, the two approved order emails, AI allowances, 3D asset rights and backup/restore scope separate in the release record.
