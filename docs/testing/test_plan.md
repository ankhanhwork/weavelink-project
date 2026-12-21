# WeaveLink system test plan

Group B · DBIZ3 · Draft for execution · 13 December 2026

## 1. Start here

The [system report](test_report.md) is the release summary. Use the [Storefront](test_evidence/storefront/test_report.md) and [Staff](test_evidence/staff/test_report.md) registers for execution. This handoff creates documentation only. No new run has occurred. English is the working language for new records. Preserve original evidence in its original language.

Read [repository rules](../../AGENTS.md), [current handoff](../build/development-plan.md), then the latest and relevant [build log](../build/build-log.md) entries. Read [PRD](../prd.md), the applicable [module rules](../spec/specs/) and [screen contracts](../spec/screens/) before deriving expectations. Cite the exact rule, acceptance criterion and screen revision in each case. Match data to the approved synthetic seed. Escalate conflicting business expectations and block only affected cases. Separate MVP, full-system, deferred and excluded scope. Do not edit specs or seed files.

**Next agent.** The case sheets, R6-1 results, Tester 1 findings and integration matrix have been imported into the registers and system report. Start with the remaining evidence audit in A. If the scaffold is still unmerged, inspect this branch and preserve its changes. Start dependent implementation only after integration through dev and follow the repository branch workflow. Check the current worktree before switching. Read the repository Ponytail skill before code changes. Record the actual application SHA independently of the documentation branch. Never infer that a plan grants permission to deploy, call providers or change shared data.

## 2. Work queue and ownership

The lead assigns one editor per shared file and records initials, target SHA, environment and dates in the system report. Other contributors submit run folders and proposed register changes by PR. Reserve IDs before parallel work. The following sequence is a checklist for successive sessions.

| Done | Work and suggested owner | Deliverable and completion check |
|---|---|---|
| [x] | Foundation · AK | Two build documents, reports, registers, evidence paths and legacy sources are in place |
| [ ] | A · QA lead, historical audit | Cross-check the imported history against build-log entries and raw artifacts. Identify subsequent fixes and runs without changing earlier observations. Map sources to IDs, screens, dates, commits, methods, known limitations and links. Reconcile all 47 original evidence files against commit 2d4ebd7d. Review screenshots for relevance and privacy. Account for unresolved items individually |
| [ ] | B · QA lead and app owners | Freeze a cycle manifest with scope, member, target revision, environment, fixtures, expected checks, P0/P1 cases and exclusions. Reconcile current routes with specs. Resolve ID collisions before execution |
| [x] | C · Developer | Establish local baseline and map automated checks to cases. Save command, exit code, selected tests and sanitized output. Separate build failures from failed business assertions. Done 2026-12-15 at `07b9a1b`: [baseline and 16 mapped cases](test_report.md#current-results), map and runner in [tools/aut_cases.mjs](../../tools/aut_cases.mjs) |
| [ ] | D · Storefront and Staff owners | Expand the starter cases, run functional, UI, accessibility and permission checks, attach evidence and log discrepancies. Run independent UAT after fixes |
| [ ] | E · Integration owner | Exercise shared order, cancellation and reporting scenarios once per dataset. Reconcile state on both sites and link the same SYS run twice |
| [ ] | F · Developer and independent tester | Reproduce each defect, link the fix, repeat the original steps, then run adjacent regression cases. Preserve failures even when the fix succeeds |
| [ ] | G · Performance owner | Establish isolated resources, local telemetry, baseline and bounded load. Save comparable runs and recovery observations. Record unavailable signals |
| [ ] | H · Tooling owner | Automate append-only run capture and summary generation after agreeing on one manual example per app. Verify behavior against the checks in section 9 |
| [ ] | I · QA lead | Audit links and counts, reconcile pending fixes, publish dated cycle summaries, risks and recommendation. Append execution evidence to the build log and update the handoff when priorities change |

At the end of each session record completed items, changed files, exact checks, service usage, unresolved decisions, next owner and next action. Check off a row only after linking its deliverable. Keep one shared build log. The report tracks QA outcomes, the build log tracks project work.

## 3. Scope and test design

Use the following as a discovery map. Confirm app, role and actual route before execution. Each row needs a positive path, relevant boundaries and a negative or recovery path. Assign P0 to business-critical flows, data integrity and permissions, P1 to important alternatives, P2 to lower-impact refinements. Confirm priorities against the PRD.

| Screens | Owner and checks | Evidence to collect |
|---|---|---|
| S01–S07 | Storefront, public navigation, sign-up, verification, login and reset with synthetic accounts. Check invalid and expired states using local fixtures | Redirects, validation, session state |
| S08–S13 | Both owners, Staff login and recovery, shared profile, password and notifications by supported role | Before and after session state, recipient isolation |
| S14–S19 | Storefront discovery and Staff product management. Check filters, empty results, product visibility, images and design rules | Catalog count, SKU visibility, Finder timing, Staff edits on disposable data |
| S20–S26, S29 | Design owners, save and reload a draft, mockup, try-on, request, gallery, review, cancellation and failure recovery | Draft state and paired customer/reviewer views |
| S27–S28 | Staff, pipeline assignment, sales scope, merge status and competing claims | Two authorized synthetic sessions, final owner and conflict result |
| S30–S37 | Both owners, order creation, terms, quote, consent, status transitions, cancellation and stale changes | Order ID alias, timeline and monetary reconciliation |
| S38–S45 | Both owners, contracts, templates, simulated payment, late deposit, refund and repeat action | Contract version, transaction count, totals and state before/after |
| S46–S47 | Staff, planning within implemented scope, report filters, Apply, snapshot, export and AI analysis | Independent expected rows, report period, export comparison and fallback |
| S48–S50 | Authorized Staff scope only, account roles, configuration and log filtering | Permission matrix and redacted outcomes. Restore rehearsal requires an isolated target and separate scope |

Preserve open R3 gates and distinguish historical R4 evidence from current acceptance. Reconcile later R5–R8 work by module. The Lead In choice versus S31 consent remains undecided. Do not assume replacement consent. Keep deferred Production Planning changes, real email delivery and excluded administration out of execution until scope changes. Payment is simulated. Check the retired Staff Orders URL against current redirect behavior before reusing old tests.

### Method and evidence matrix

| Directory | Procedure | Minimum evidence |
|---|---|---|
| 01_automated | Typecheck, build, unit and boundary assertions. Record selected suites and failures separately | Command, versions, exit status, assertion summary |
| 02_integration | Exercise local API contracts, storage and database fixtures. Compare status, fields, persisted values and duplicate handling | Sanitized request shape, response, before/after state |
| 03_e2e | Automate browser journeys with isolated sessions and stable role or label selectors. Wait for visible outcomes | Script link at SHA, browser, key checkpoints and failure trace if safe |
| 04_uat | A member follows the business task without implementation hints and records expected versus observed results | Ordered screenshots of initial state, action and outcome, tester judgment |
| 05_ui_accessibility | Compare approved screens at 360px and desktop, then check narrow layouts, keyboard, focus, labels, contrast and browser differences | Viewport, browser, screenshot comparison and manual findings alongside Lighthouse or axe results |
| 06_security | Use approved synthetic role fixtures to check own, assigned and unassigned records. Compare UI and server decisions | Role × action × expected decision × observed result, with no private values |
| 07_performance | Follow section 7 for latency, load, stress, spike and endurance | Workload, samples, sanitized summary, graphs, limits |
| 08_reliability | Simulate timeouts, failed uploads, expired sessions and lost connectivity locally. Restore service and verify preserved state | Failure trigger, user feedback, recovery time and data checks |
| 09_ai | Compare synthetic inputs with allowed facts, pricing, grounding, role scope, repeatability and fallback. Use deterministic doubles first | Input alias, approved reference, rubric, actual result, provider mode and cost if applicable |
| 10_monitoring | Validate telemetry and alert behavior under a labeled local run | Dashboard window, query, expected signal, observed signal and run ID |

## 4. Environment and baseline

1. Record git status, target SHA, local modifications, OS, hardware, Node/npm versions, browser versions, test tool versions and synthetic dataset revision. Use the repository runtime and locked dependencies. Run npm ci only when a clean install is needed.
2. Review test scripts and environment destinations before running. Use disposable local accounts and isolated synthetic state. A localhost URL can still call a shared backend. Disable external side effects and use local doubles. Do not print environment values.
3. From the repository root run npm run typecheck, npm test and npm run build separately. Capture failures and blocked dependencies. Count test cases by mapped ID, never by file count.
4. For functional work start npm run dev:storefront and npm run dev:staff in separate terminals. Confirm actual ports, normally 3000 and 3001. Verify the relevant page and role in a browser. For timing stop dev servers and use the built apps with verified workspace start commands.
5. Record setup, initial state, cleanup strategy and fixture ownership before mutations. Use a unique synthetic order per independent run. Check final state and isolate leftovers. Never reset a shared project.
6. No Vercel or Preview visits without explicit request. Before authorized Supabase or n8n operations discover tools and verify the target read-only. Confirm remaining trial time, executions and applicable AI credit before workflow tests. If unavailable, pause external work and proceed locally. Record usage or unknown. Avoid real mail, payments and paid AI calls.

## 5. Registers, paths and execution procedure

Use the existing app test_cases.md, bug_report.md and test_report.md. Keep shared SYS cases under Staff with reciprocal links. Assign the canonical method by the primary assertion. Additional tags do not create duplicate cases. Preserve original IDs, including legacy BUG numbers. For new IDs combine SF, ST or SYS with AUT, INT, E2E, UAT, UI, SEC, PERF, REL, AI or MON and a three-digit sequence. Use BUG for defects. Never recycle IDs.

Example relative to docs/testing, shown for naming only:

```text
test_evidence/storefront/04_uat/SF-UAT-001_customer-login/
  run-001_YYYY-MM-DD/
    result.md
    01_before.png
    02_action.png
    03_outcome.png
  run-002_YYYY-MM-DD/
    result.md
    01_retest.png
```

For performance insert latency, load, stress, spike or endurance after 07_performance. Record recovery with the parent run or link a REL case. Use lowercase descriptive slugs, no personal names. Increment the run number even on the same day. Validate the next number against the branch being merged. Never overwrite an existing directory.

### Per-case checklist

1. Reserve the ID in the app register. Write requirement link, test purpose, priority, role, preconditions, fixture, numbered actions, expected result at each checkpoint and cleanup. Keep the same ID across equivalent retests. Version changed expectations with a dated reason.
2. Create a run directory. Record the exact app build and environment. Choose Initial, Retest or Regression. For a retest link the failed run and fix. For regression link the change or risk.
3. Execute each step. Capture the first divergence, then record downstream checks that could not run. A dependency outage before execution is BLOCKED. A tested feature violating an expected recovery rule is FAIL.
4. Save result.md and relevant evidence. Store executable scripts once in tests/ or tools/ and link their path and SHA. Review screenshots, JSON, logs, traces and workbook exports before committing. Remove tokens, cookies, real personal data and sensitive payloads. Keep large raw captures outside Git with an accessible sanitized summary.
5. Append a history row and refresh the case summary in the same Markdown file. Include run ID, timestamp with offset, SHA, type, outcome, tester initials, linked defect and relative evidence link. Update the app report and submit changes to the lead.
6. After review treat the run as immutable. Append a dated correction pointing to the original and explaining the error. Preserve failed runs, partial results and evidence from superseded revisions.

### Copy into each result.md

```markdown
# <case ID> · <run ID> · <short title>

- Cycle / application / test type / method:
- Requirement and case revision:
- Started / finished / time zone / tester initials:
- Branch / app SHA / test script SHA / working tree:
- Environment / browser / viewport / dataset / role:
- Preconditions and fixture aliases:
- Command or manual procedure:
- Previous run / bug / fix reference:
- Outcome and reason:

| Step | Expected | Observed | Evidence link |
|---|---|---|---|
| 1 | | | |

## Cleanup and final data checks

## Limits, service usage and follow-up
```

## 6. Defect handling and regression

Use Critical for integrity loss, unauthorized disclosure or broken critical transactions, High for blocked major journeys, Medium for a functional issue with a workaround and Low for minor presentation defects. Severity describes impact. Priority controls scheduling.

- On FAIL link a new or existing defect. If investigation identifies a test or fixture error, record the classification and correction before rerunning. Keep the failed observation.
- Open → In Progress → Resolved requires a linked change, root cause, affected scope, developer and fix SHA. Record each transition with time, actor and evidence in bug_report.md.
- An independent tester repeats the original failing steps with equivalent data on a build containing the fix. A blocked retest leaves verification pending. A repeat failure reopens the same issue and links the failed retest.
- Verified requires a passing retest linked to the original failure and fix. Cover adjacent cases, including repeated actions and both apps when money or status changes. The lead closes after reviewing evidence and required regression results. A later recurrence reopens the original record. Document distinct failures separately.
- A historical statement that a fix was made cannot establish independent closure. Keep missing dates, commits and reviewers explicitly unknown. Never invent runs to fill historical gaps.

### Cross-application walkthrough

Use separate Customer, assigned Sales and permitted reviewer sessions. Create a synthetic request, record the shared alias, process it in Staff and verify the customer-visible response. Follow the authorized quote and consent path. Compare order lines, discounts, fees, contract version and timeline. Simulate payment once and verify one reconciled transaction. Check the report in the same period and time zone. Repeat cancellation and refund on a separate eligible fixture. Record any unresolved S31 branch as blocked. Link both views from one SYS run.

## 7. Performance protocol

**Isolation gate.** Use local production builds, a disposable local database and service doubles. Verify destinations, CPU and memory headroom, connection limits and monitoring before generating load. Stop if a shared endpoint is involved. Do not load a hosted class project, Preview, Production, n8n Cloud or paid providers. Local tests provide engineering evidence only where a spec requires staging.

1. Choose one journey per run. Start with Storefront Finder and catalog, then Staff pipeline and S47 reads. Record workload mix, data size, cache state, machine, commit, fixture and concurrency model. Keep write scenarios isolated. Record a small functional check before generating traffic.
2. Measure browser input to visible update, request dispatch to response and response to rendered panel separately. Use browser performance marks and a visible painted result. Record debounce separately. Pair browser samples with server request IDs where available. Do not add separate percentile values together.
3. Proposed pilot below. Set the maximum users, duration and stop criteria before each run based on local capacity. Warm up separately, record sample counts and compare equivalent builds under identical conditions.

| Profile | Proposed workload | Decision |
|---|---|---|
| Latency | One user, repeated cold and warm observations | Establish baseline and identify slow stages |
| Load | 5, 10, then 20 users if healthy, hold each stage and record duration | Compare throughput, latency and errors by stage |
| Stress | Increase one bounded step at a time up to the agreed local cap | Record first sustained degradation or highest observed stable step |
| Spike | Short transition from 5 users to a preapproved local peak and back | Measure errors, backlog and recovery |
| Endurance | Example 10 users for 30–60 minutes if capacity permits | Compare first and last windows for drift |
| Recovery | Return to baseline after each profile | Time until latency and resource use stabilize, verify no duplicate writes |

4. Stop immediately on unexpected external calls, corrupted data or resource exhaustion. Suggested pilot stop points are errors above 5% for 30 seconds or p95 above three times baseline for two windows. Record aborted runs and partial metrics. These are operational limits, not acceptance criteria.
5. Save summary.json or equivalent, charts, run configuration, successful and failed counts, timeout counts, p50/p95/p99, RPS, virtual users, CPU, RAM, connection use and recovery. Include sample size per metric and unavailable signals. Separate expected negative responses from unexpected failures. If load generator and app share a laptop, disclose contention.
6. [MFG-04 SC-006](../spec/specs/spec-MFG-04.md) requires 50 Published products, at least 1,000 requests and 20 concurrent users in documented staging. Check p95 end to end below 500 ms and response-to-panel below 150 ms. Check controlled zero-result share below 5% excluding intentional no-match and security cases. Account for 250 ms debounce. Never collect runtime search terms. A local substitute cannot close the staging gate.
7. For other routes report observations until benchmarks are approved. Proposed comparison points include read p95 below 500 ms, write p95 below 1 s, routine reports below 3 s and normal-load errors below 1%. Keep AI and exports separate. Capture browser LCP, INP where measurable and CLS with the measurement method. Never represent a lab run as field data.

## 8. Local monitoring backlog

Implemented locally on 2026-12-21, see [monitoring/README.md](../../monitoring/README.md). Still open: an approved SLO, 14-day log retention, traces, an error tracker, and request IDs on calls to Supabase and n8n. The steps below are kept as the original plan.

1. Inventory existing telemetry and health routes. Propose a local monitoring/ Compose configuration with Grafana, Prometheus and k6 first. Bind services to loopback. Keep credentials out of Git. Provision dashboards and persistent volumes. Verify metrics survive a normal restart.
2. Apply the course Monitoring and Logging Standards checklist (slide 19). Emit structured JSON with UTC time, level, service, message and request ID. Propagate request ID or traceparent across permitted hops. Keep sanitized exception stacks in an error tracker. Exclude passwords, tokens, personal data and raw request bodies.
3. Measure rate, errors and duration by service, normalized route and status class. Use counters and histograms with consistent units and Prometheus naming. Keep IDs out of metric labels. Add saturation from process, host and connection pool signals. Distinguish the load generator from the observed application.
4. Provision system, Storefront, Staff and load views. Show RPS, unexpected errors, p50/p95/p99 and resource pressure. Validate a known local request, controlled failure and recovery against logs and charts. Check liveness for process health and readiness for required dependencies using accurate status codes.
5. Define eligible requests and good outcomes before choosing an SLO. Example only, 99.5% good over 30 days permits 0.5% bad. Track missing coverage when the laptop is off. Pilot two alerts for sustained errors and elevated p95 with severity, owner, diagnosis, mitigation and recovery checks. Do not send external notifications during rehearsal.
6. Save dashboard definitions with code and sanitized time-window screenshots under 10_monitoring. Proposed local retention is 30 days for metrics, 14 for logs and 7 for traces. Document actual settings, capacity and cleanup. Add OpenTelemetry, Loki or Tempo only when needed. Keep technical logs separate from S50 business audit records.

## 9. Reporting, automation and release review

Maintain one current row per case and append execution history. Freeze each cycle by target build, scope, environment, data and cutoff. Show latest known historical outcome separately from the latest eligible run on that target. An older PASS never becomes current automatically. A blocked attempt leaves its previous result in history. List carried-forward observations outside current counts.

- PASS means all assertions met. FAIL means at least one tested expectation failed. BLOCKED means missing prerequisites prevented completion without an observed failure. NOT RUN means no eligible attempt. N/A requires a documented scope reason and lead review.
- Applicable = PASS + FAIL + BLOCKED + NOT RUN. Pass rate = PASS / (PASS + FAIL). Execution coverage = (PASS + FAIL) / applicable. Requirement coverage = distinct in-scope requirements mapped to cases / all in-scope requirements. Show numerator, denominator and percentage. Use N/A for zero denominator.
- Count unique IDs once across both apps. Count attempts separately. Show newly opened, awaiting retest, reopened, verified and closed defects. Calculate verified resolution share from unique currently verified or closed defects divided by all confirmed defects. Preserve each cycle snapshot and note scope changes.
- Future tooling should read run records, validate links and regenerate only marked summary tables. First test duplicate IDs, repeated imports, missing evidence, invalid closure, new SHA with no run, blocked retest, reopening and cross-app deduplication. Running twice must leave manual notes and prior results intact. Until then update Markdown by hand.
- Proposed exit review requires all applicable P0 paths passed on the target, no open critical issues, explicit disposition of high risks, cross-app reconciliation, applicable performance checks, evidence audit and documented gaps. Separate classroom readiness from real-user release. Record reviewer, date, decision and residual risk. Do not infer approval from a high pass rate.
