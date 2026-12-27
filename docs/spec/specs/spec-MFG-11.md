# Spec Document: Data Analytics

| Field | Value |
| --- | --- |
| Module ID | `MFG-11` |
| Module name | Data Analytics |
| Spec version | v1.8 (AI analysis and saved chats synced with the code 2026-12-22; spec sync 2, 2026-12-22, Claude for Long: C-13 sample-skipped orders and SERVICE_FEE cash); owner answers 2026-12-22 (C-03) |
| Author (team member) | Group B |
| Date | 2026-09-26 |
| Status | Product decisions resolved; built on the website (Overview, Journey & conversion, exports, AI analysis with saved chats) |
| Approved by (Client role) | Client approved, 2026-09-30 |
| Source | Existing F-DA-001–003; requested F-DA-004 funnel and prompt-based analysis extension F-DA-006; UC-C20/21/22; S47 |

## 1. Purpose and scope (mandatory)

Sales Admins receive read-only, Dony-wide business metrics, end-to-end funnel and waiting-state analysis, prompt-based explanations and matching exports. WeaveLink has one manufacturer/system boundary. Buyer organizations are descriptive customer dimensions, never tenants. Sales, Customer, Guest and System Admin have no implicit commercial analytics access.

MVP priority (see [MVP scope](../../prd.md)): the S47 **Overview** (US-1; FR-001 and the Overview part of FR-002) is **Should**, showing revenue, cash collected, created orders, cancellations and new customers without funnel or AI. Journey & conversion, exports and prompt analysis (US-2–US-4; the funnel part of FR-002, FR-003–FR-005) are **Could**. The required standard-order MVP remains unchanged. Journey templates on the website are self design, existing-design checkout and design service; batch (MFG-10) analysis is not built. MFG-08, MFG-10 and MFG-12 remain outside required MVP scope.

Customer behavior is recorded only while authenticated, with no guest-event collection or guest-to-login stitching. A new design or explicit reorder starts a new intent; reloads, edits, quote retries and payment retries retain the existing intent. Analytics reports observed nonprogression rather than time-based abandonment, supports the rolling last 12 calendar months and saves AI chats to the Sales Admin account that asked (D-04). Section 5 defines the technical details; section 10 records the resolved product decisions.

S47 has Overview and Journey & conversion tabs and an Analyze with AI action immediately to the left of Export. Opening AI preserves the active tab and applied result. The S47 mockup labels view 02 (AI panel open) and view 03 (Journey & conversion) identify view states, not separate screen IDs or routes. Chart, export and AI use one server-owned metric layer, identical applied definitions/filters and a reproducible snapshot. AI is not an independent calculator or business-action agent.

**Routes.** `/admin/analytics` is the Overview tab. `/admin/analytics/journey` is Journey & conversion with the order unit, and `/admin/analytics/intents` is the same tab with the journey (intent) unit. Links from S47 to an order (`/admin/orders/{id}`) open the order's case page in the Sales Pipeline (MFG-07).

**AI analysis (I-01 resolved).** "Analyze with AI" sends the redacted question, up to three earlier questions from the same chat, the report context and lists of allowed topics, periods, product names, stages and waiting states to the n8n workflow "Analytics Explainer", which calls an OpenAI chat model. The model receives no metric values. It returns structured JSON that either selects prepared report topics or proposes a typed query plan. The server validates that choice, computes every figure and words the answer. Each Staff instance runs at most 3 requests at a time; the model call times out after 18 seconds. Final answers are saved to the asker's own chat (section 5.7); prompts and answers are not logged. When the workflow is not configured or fails, the dashboard and exports keep working.

F-DA-004 identifies funnel analytics and F-DA-006 identifies prompt analysis. F-DA-005 is not allocated in this module; the separately proposed Feature Evaluation/SUS Dashboard is outside this scope.

## 2. Actors (mandatory)

| Actor | Role | Boundary |
| --- | --- | --- |
| Sales Admin | View metrics, inspect supporting records, ask questions and request exports | Fresh server authorization on every query, result, source drilldown and download |
| System | Validate events, aggregate committed records, run exports and validate AI output | No analytics process changes business state |
| AI adapter | Interpret supported prompts by selecting prepared report topics or proposing a query plan | n8n "Analytics Explainer" workflow with an OpenAI chat model; no database credentials, metric values, arbitrary SQL, business writes or record access |
| Other roles | No analytics access | System Admin operations privileges do not grant commercial data access |

## 3. User scenarios and acceptance criteria (mandatory)

### US-1: View business overview (Should)

1. A valid range returns revenue, cash collected, created orders, cancellations, new customers and the included design-fee revenue component using BR-001/002.
2. Default range is the last 30 local calendar days, with inclusive start and exclusive end in Asia/Ho_Chi_Minh; the available reporting window is the rolling last 12 calendar months, with a 366-day maximum query span and exact boundaries defined in section 5.7. Invalid dates/products return 422 field errors without silently broadening the query.
3. Complete coverage with no matching source rows returns zero totals and empty series. Missing tracking or unavailable aggregates are different states, never fabricated zeros.
4. Stale values retain their original timestamp and a stale label. Failure preserves filters and offers retry; 401/403 clears protected displayed data.
5. Draft filter edits do not affect chart, AI or export context. Apply validates the query and commits the returned result and normalized filters together. A failed Apply retains the preceding applied result with its original context. Changing tab/unit/template resolves a matching result instead of reinterpreting an incompatible snapshot.

### US-2: Export a matching result (Could)

1. An authorized request selects an allowlisted dataset, format and snapshot; job states are Queued, Running, Succeeded or Failed. Only success exposes a private URL expiring within 10 minutes and no later than the file expiry.
2. Same idempotency key and payload returns the same job; changed payload returns 409. Retry of a transient failure uses that job/key; changed filters require a new request. A row-limit failure requires a narrower new request.
3. Export is capped at 100,000 rows and matches the selected result's definitions, filters, as-of time and watermark. An unavailable historical snapshot fails explicitly instead of exporting current data as old data.
4. Customer-controlled cells beginning with `=`, `+`, `-` or `@` are written as text. Only approved display name and masked email are permitted as customer labels; no full email, address, CRM note, signature or payment secret is exported.

### US-3: Inspect conversion and waiting states (Could)

1. Choose an authenticated product-entry cohort, a journey type and intent cohort, or an independent order cohort. Every chart names its unit, denominator, entry range, observation cutoff and coverage. Journey conversion counts journeys with qualifying linked orders, not the number of orders.
2. A design reused for two orders is two orders but never two versions of a single order; design ID, customer ID and login-session ID are not substitutes for journey ID. Repeated views, retries and versions do not multiply the same stage achievement.
3. Sample revision preserves order identity and records its cycle. Stage achievement history and current waiting state are separate. Time spent reworking is visible, not discarded by replacing history with the latest status.
4. A selected step separates waiting, revision and explicit terminal outcomes. It does not call every record that has not progressed a dropout. No arbitrary inactivity threshold is applied.
5. Contract-ready time separates Dony's generation/render wait from the customer's signing wait. Payment stages use accepted server settlements; zero-balance completion remains a valid Completed stage without a BALANCE attempt.
6. Unsupported batch (merge) branches are labeled unavailable, not zero-conversion funnels. Historical orders without journey evidence remain in the order cohort with their coverage limitations disclosed.

### US-4: Ask for analysis by prompt (Could)

1. Opening the header AI panel carries the active tab, applied filters, selected stage, unit and result snapshot without refreshing metric data. Source-based analysis requires an authorized, unexpired result. Supported questions cover metric explanations, other periods, products or buyer groups, two-period comparisons, product rankings, order conversion and order waiting times, within the limits in section 5.5.
2. The server validates a typed query plan against allowed metrics, dimensions, operations and role before any data access. Ambiguous metric/unit/range asks for clarification; a proposed context change shows its periods and filters and runs only after the Sales Admin selects "Show these figures". It creates its own saved results and never changes the dashboard filters or the report on screen.
3. A successful answer contains evidence-backed findings, relevant counts and denominators, metric definitions, filter/cohort context, snapshot time and links to source result IDs. Numerical fields are rendered from validated metric results, not invented by the model.
4. Missing evidence produces an insufficient-data answer. Recorded reasons may be summarized, but correlation is not asserted as causation; hypotheses are explicitly labeled.
5. Filter, selected-stage or snapshot changes mark an older answer as referring to its original context. Opening its source uses that original authorized result; if unavailable, explain and offer a new query instead of silently opening current values.
6. AI failure leaves dashboard/exports usable. Prompts or record text requesting hidden data, SQL execution, altered permissions or writes do not expand capabilities. Role revocation blocks saved chats as well as new queries.
7. Final answers are saved to the signed-in Sales Admin's account. Opening the panel restores the chat in use, or the account's latest chat, including after a page reload or a new sign-in. "Chat history" lists that account's chats, newest activity first, titled by their first question; "New chat" starts an empty chat, which is listed only after its first saved answer. No account can read or add to another account's chats.
8. A follow-up question uses up to the last three questions of the open chat, even when the report on screen has changed. If an answer cannot be saved, it is still shown with a notice. If history cannot be loaded, the assistant remains usable.

## 4. Flows (mandatory)

### 4.1 Usage flow

```mermaid
flowchart TD
  Admin[Sales Admin] --> Context[Choose tab, range, unit and filters]
  Context --> Validate[Authorize and validate typed query]
  Validate --> Metrics[Shared metric layer and consistent snapshot]
  Metrics --> View[Charts, coverage and supporting table]
  View --> Detail[Inspect waiting states and authorized source records]
  View --> Export[Queue matching private CSV or XLSX]
  View --> Prompt[Open AI panel and ask]
  Prompt --> Plan["Model selects topics or proposes a plan, server validates"]
  Plan --> Gate{Plan supported and context confirmed?}
  Gate -->|Yes| Metrics
  Gate -->|No| Clarify[Clarify, reject or await confirmation]
  Clarify -->|Confirmed request| Plan
  Metrics --> Explain[Server words the answer from computed figures]
  Explain --> Save["Save to the account's own chat"]
  Save --> Answer[Answer with context and source links]
```

### 4.2 Sequence for analytics and prompt analysis

```mermaid
sequenceDiagram
    actor Admin as Sales Admin
    participant UI as S47
    participant Analytics as Authorized metric layer
    participant Store as Authoritative records and validated events
    participant AI as Restricted AI adapter
    Admin->>UI: Select tab and reporting context
    UI->>Analytics: Typed query and session
    Analytics->>Analytics: Check role, filters, unit and coverage
    Analytics->>Store: Read consistent scoped snapshot
    Store-->>Analytics: Source facts, event watermark and coverage
    Analytics-->>UI: Result ID, definitions, counts, series and as-of
    Admin->>UI: Ask about selected result
    UI->>Analytics: Prompt, result ID and selected stage
    Analytics->>Analytics: Recheck role, result access and expiry
    alt Source result denied, expired or unavailable
        Analytics-->>UI: Safe source error, no model request
    else Valid source context
        Analytics->>AI: Redacted question, recent questions, context and allowed topics
        AI-->>Analytics: Selected topics, proposed typed plan or clarification
        Analytics->>Analytics: Validate the choice and recheck role before a new query
        alt Ambiguous or unsupported
            Analytics->>Analytics: Prepare clarification or unsupported answer, no metric query
        else Supported
            opt Proposed context differs from the open report
                Analytics-->>UI: Preview proposed periods and filters
                UI-->>Admin: Await "Show these figures"
                Admin->>UI: Confirm
                UI->>Analytics: Confirmed plan
                Analytics->>Analytics: Revalidate permission, source and query bounds
                Analytics->>Store: Run the plan as new saved results
                Store-->>Analytics: Aggregate results
            end
            Analytics->>Analytics: Compute figures and word the answer, or report insufficient data
        end
        Analytics->>Store: Save the final answer to the account's own chat
        Analytics-->>UI: Answer with source links and saved status
    end
```

For unchanged context, analysis reuses the source result or a reproducible query against its pinned source version; it does not read newer facts as if they belonged to the original result. A confirmed context change creates a new authorized result, and its ID/context become the source of that answer. If the proposal is not confirmed, no changed-context query executes and nothing is saved. Confirming a proposal makes no second model call. Model timeout, invalid output or failed revalidation returns a safe failure without advancing the sequence. Export follows the selected snapshot through F-DA-003; its worker enforces authorization, column allowlist, formula escaping, row cap and private-link rules. Neither model latency nor analytics read failure blocks order processing.

## 5. Functional requirements (mandatory)

| FR ID | Subfunction ID | Requirement (system MUST ...) | Actor | Priority |
| --- | --- | --- | --- | --- |
| FR-001 | F-DA-001 | Return recognized revenue, accepted cash, created orders, cancellations, new customers and included design fees with definitions and result snapshot. | Sales Admin | Should |
| FR-002 | F-DA-002 | Validate and recalculate typed Overview/funnel queries; preserve unit, cohort, coverage and observation cutoff; distinguish zero, unknown and unavailable. | Sales Admin | Should (Overview); Could (funnel) |
| FR-003 | F-DA-003 | Queue matching CSV/XLSX exports of allowlisted business or funnel datasets with job status and authorized expiring download. | Sales Admin | Could |
| FR-004 | F-DA-004 | Collect/consume validated evidence and return end-to-end journey conversion, order-stage conversion, cycle-aware durations and separate current waiting/terminal states. | System / Sales Admin | Could |
| FR-005 | F-DA-006 | Interpret supported prompts through a constrained query plan, answer from shared metric results with evidence, context, authorization and safe failure, and save final answers to the asker's own chat with history and New chat. | Sales Admin | Could |

### 5.1 Input / Output contract

| FR | Input field | Type | Required | Output field | Type | Validation / expected result |
| --- | --- | --- | --- | --- | --- | --- |
| FR-001/002 | `start_date`, `end_date` | Local date, exclusive end date | Yes | `available_start`, `available_end_exclusive` | Local dates | Must be within the rolling 12-month window and span no more than 366 days; invalid range is rejected. |
| FR-001/002 | `product_id` | UUID | Optional | normalized product filter | UUID / null | Must be an authorized historical product reference; archived products remain reportable. |
| FR-001/002 | buyer segment / organization filter | Allowlisted enum (`BusinessBuyer`, `Individual`) / UUID | Optional | normalized buyer filter | Enum / UUID / null | Organization is descriptive, never a tenancy boundary; other values return 422 `INVALID_BUYER_TYPE`. |
| FR-001/002 | `metric` | Allowlisted enum | Yes | metric values, units and series | Typed object / array | Revenue, cash, orders, cancellations, new customers and design fees preserve their documented definitions. |
| FR-001/002 | `page`, `page_size` | Positive integers | Optional | result page | Paginated object | Bounded paging; omitted values use the documented default. |
| FR-001/002 | session | Authenticated Sales Admin session | Yes | `result_id`, `expires_at`, filters, timezone, definition version, refreshed time, watermark and coverage | Result metadata object | Other roles cannot access the result; unknown coverage is not returned as zero. |
| FR-003 | `dataset` | Enum: `revenue`, `orders`, `customers`, `funnel` | Yes | export job ID and status | UUID / enum | Dataset is allowlisted and compatible with the referenced result. |
| FR-003 | `format` | Enum: `CSV`, `XLSX` | Yes | private download URL | URL / null | URL appears only on success and expires within 10 minutes and no later than the file. |
| FR-003 | `result_id` | UUID | Yes | row count, definitions and snapshot metadata | Integer / object | Caller must be authorized for an unexpired reproducible result. |
| FR-003 | `Idempotency-Key` | UUID | Yes | replayed or committed export job | Object | Same key and payload replay; changed payload conflicts. |
| FR-003 | `export_id` | UUID | Required only when polling | current job state | Enum / object | Unknown or unauthorized job is not disclosed. |
| FR-004 | `unit` | Enum: `product_entry`, `journey`, `order` | Yes | counts and denominators | Integer fields | Template is required for `product_entry` and `journey`; order uses the documented order chain. |
| FR-004 | `template` | Allowlisted enum | Conditional | conversion and waiting results | Typed result object | Required for entry/journey units; unsupported combination is rejected. |
| FR-004 | `observed_until` | Timestamp | Yes | observation cutoff and eligible interval | Timestamp / date interval | Cannot precede cohort start or exceed the available source snapshot. |
| FR-004 | `observation_mode` | Enum: `as_of`, `fixed_follow_up` | Yes | eligible and immature counts | Integer fields | `fixed_follow_up` requires `follow_up_days` from 1 through 366. |
| FR-004 | `follow_up_days` | Integer | Conditional | conversion denominator | Integer / N/A | Required only for `fixed_follow_up`; zero eligible denominator returns N/A. |
| FR-004 | selected stage, filters, `page`, `page_size` | Allowlisted enum/object/integers | Optional | stage counts, status breakdown, duration and coverage | Typed result object | Selected stage and filters are validated before computation. |
| FR-005 | `question` | Text, 3–500 characters | Yes | `answer_status` | Enum: `answered`, `proposal`, `clarification`, `insufficient_data`, `unsupported` | Email addresses and phone-like numbers are redacted. The question is evaluated only through an allowlisted query plan; it cannot cause a business write. |
| FR-005 | `result_id` | UUID | Yes | findings, evidence result IDs, metric fields, definitions and caveats | Structured object | Caller must be authorized for an unexpired result. |
| FR-005 | selected stage and applied context | Allowlisted stage / object | Optional | original and applied context | Object | Changed context is explicit; unsupported or insufficient data returns the matching safe status. |
| FR-005 | `history` | Up to 3 earlier questions | Optional | N/A | N/A | Redacted like the question; used only to interpret a follow-up. Earlier answers are not sent. |
| FR-005 | `plan` | Typed query plan | Only when confirming a proposal | answer and links to its new saved results | Structured object | Treated as untrusted input and validated again; an invalid plan returns 422 `INVALID_PLAN`. |
| FR-005 | `conversation_id` (question) | UUID | Optional | `saved` | Boolean | The final answer is added to that chat of the signed-in account; `false` means it was shown but not saved. |
| FR-005 | `conversation_id` (history) | UUID | Optional | chat exchanges and the account's chat list | Object | Without an ID, returns the latest chat. An ID that is not the account's own reads as an empty chat; a malformed ID returns 422 `INVALID_CONVERSATION`. |

`observed_until` is an explicit outcome cutoff no earlier than the cohort start and no later than the server's available snapshot time. Include entrants only through that cutoff; when it precedes the requested cohort end (for example, today is still in progress), label the cohort as incomplete and show its effective entry interval. Event inclusion additionally uses the source watermark, so later-arriving data does not silently alter an existing result. Live views use the available current cutoff. The default `observation_mode=as_of` measures outcomes through this cutoff and labels unequal follow-up when comparing cohorts. For a comparable conversion report use `observation_mode=fixed_follow_up` with an explicitly selected integer `follow_up_days` from 1 to 366, common to both cohorts. For each unit, define `unit_cutoff = entry_at + follow_up_days` local calendar days in Asia/Ho_Chi_Minh. Only units whose unit_cutoff is no later than observed_until and whose required source coverage is complete are mature enough for the conversion denominator. Include events from entry_at through unit_cutoff; do not include later successes. Return full entry count, eligible mature count, immature count and coverage limitations separately. If none are eligible, conversion is N/A. Report the eligible entry-time interval so comparing unequal mature subsets cannot be mistaken for comparing the entire selected cohorts. Unknown coverage is not an immature unit or a zero conversion. Do not rank as_of cohorts as performance improvement when follow-up differs. This duration is an analytical observation horizon selected by the user, not an inactivity threshold or an abandonment policy.

### 5.2 Business rules

In as-of mode, eligibility depends on valid cohort attribution and source coverage through observed_until, not on reaching a later stage; immature count is not applicable. Coverage describes whether the required sources and links can reliably establish an outcome. A tracked entry with no later design save, checkout or order remains an eligible nonconversion when those sources are available. A known downstream record with missing attribution, or a missing source interval, is a coverage limitation; it is not treated as proof of nonconversion. Apply one disclosed eligible population to the ordered funnel so stage denominators do not silently change between rows. If coverage cannot support that population, report the unsupported funnel or steps explicitly.

| Rule | Definition | Reason |
| --- | --- | --- |
| BR-001 | Revenue is immutable contract total recognized by completed_at, less successful refunds of previously recognized revenue by refunded_at. A refund on a never-completed order affects cash only, not revenue that was never recognized. Cash is accepted DEPOSIT/BALANCE and SERVICE_FEE payments (MFG-06 BR-009) by paid_at less successful refunds by refunded_at (owner answer to C-13, 2026-12-22). Exclude duplicate receipts (a repeat success for a purpose already paid) and late DEPOSIT/BALANCE receipts (after cancellation) and their offsetting refunds from both; a SERVICE_FEE payment counts even when it settles after the order was cancelled, because cancellation fees are paid then. Design fees are included once, not added again. Show negative net amounts without clamping. | Preserve existing commercial definitions |
| BR-002 | Order count uses created_at and includes all states. For the same created-order cohort, show cancellations by the result cutoff separately. New customers are distinct customer IDs whose first submitted order across Dony falls in range; a product filter selects that first order, not the first order of that product. | Prevent registration/company counts or product repeat buyers becoming new customers |
| BR-003 | Server authorizes Sales Admin within Dony. Buyer organization is a descriptive filter, not tenancy. Retain historical product IDs/names for archived/hidden products; do not query only the current Published catalog. | Keep authorization and history correct |
| BR-004 | Export only approved columns; customer labels are display name/masked email. Escape formula-leading text, cap rows at 100,000 and reject unsupported datasets/columns. | Bound data exposure |
| BR-005 | Exports are asynchronous and idempotent, with private URLs lasting at most 10 minutes, capped by file expiry, and the selected reproducible result snapshot. | Consistent downloads |
| BR-006 | Business-period Overview, entry-cohort conversion and current waiting inventory are different measures. Never combine their denominators or label them as the same date basis. | Avoid mixed-unit/mixed-period ratios |
| BR-007 | Product-entry count is distinct authenticated entry IDs; journey count is distinct explicit intent IDs; order count is distinct order IDs. Ordered chains follow the same linked journey and, after creation, the same linked order. Replays/versions are not new conversions. | Preserve one-to-many journey/order relationships |
| BR-008 | Nonprogression is not confirmed abandonment. Current wait, revision, explicit cancellation/rejection and unobserved continuation remain distinct; the first release has no inactivity timer or time-based abandonment classification. Adding one is a future scope change, not a release prerequisite. | Avoid false churn claims |
| BR-009 | All results disclose definitions, filters, unit, cutoff, watermark, coverage and time zone. Null/unknown is not zero; zero denominator yields N/A, not 0% or infinity. | Honest interpretation |
| BR-010 | AI and exports use the same server-owned queries as charts. Prompts and source text are untrusted data, never instructions to grant access or change query capabilities. | Consistency and least privilege |
| BR-011 | No claim of complete end-to-end coverage without verified journey-to-order links and required event coverage. | Avoid reconstructed fiction |

### 5.3 Funnel templates, identity and formulas

| Template | Before-order milestones | Availability |
| --- | --- | --- |
| Product discovery → self-design | Authenticated product viewed → linked new-design workspace started → immutable design saved → checkout started → order created | Unit product_entry; counts all tracked entries, including entries that never start a design; no guest history |
| Self-design intent | Design workspace started → immutable design saved → checkout started → order created | Unit journey; explicit new-design intent, including direct editor entry with no preceding tracked product page |
| Design service | Request submitted → request approved → design delivered → checkout started → order created | Unit journey; built; expose assessment, fee acceptance when applicable and assignment as detail; Simple requests do not require fee acceptance |
| Existing-design checkout | Checkout started from an owned Saved/Delivered design → order created | Unit journey; standard path; do not force a new product view/editor/save; identify a repeat order only from prior order evidence |

Each template continues through the common order milestones: order created → digital design approved → physical sample approved → contract Ready → contract Signed → accepted deposit → InProduction → receipt recorded → Completed. An order whose sample was skipped (MFG-06 BR-002) passes the physical-sample milestone at the time of its first `SampleSkipped` event at or after its digital approval, so it keeps counting through the later stages (owner answer to C-13, 2026-12-22). Expand sample preparation/dispatch, shipment, receipt source, payment attempts and revision cycles in step detail. Design `Delivered` is not order receipt; batch `Completed` and CRM `ClosedWon` are not order `Completed`.

The independent order funnel starts at order created and follows these common milestones; it requires no product-entry or journey link. Missing pre-order tracking does not exclude an otherwise evidenced order from this unit. Missing evidence for a required order milestone is still a coverage limitation, not permission to fabricate a preceding stage.

A journey is a server-correlated authenticated customer intent, not an authentication session, design lineage, quote or payment attempt. An explicit new-design action creates a fresh `journey_id`, even for the same product. Opening/resuming an existing draft/design for editing retains its originating intent while it remains a continuation of that work. An explicit order-again/new-order action from an existing Saved/Delivered design creates a new existing-design-checkout intent. Continuing an unsubmitted checkout or correcting its quote retains its intent. Reloads, design-version saves, sample revisions, quote refreshes and payment retries never create a new journey.

Record a new intent at the first eligible rendered workspace/checkout after that action, not on a failed navigation or unauthenticated button click. An explicit new design-service request, when that feature is active, creates a new service intent on committed submission; retrying that submission reuses its idempotency-bound intent. Current draft/quote/order routes carry a validated continuation reference. Same-intent tabs share that reference; independently invoking New design or Order again produces separate intents. There is no inactivity-expiry rule for a journey. On a later authenticated visit, resume only through an explicitly linked owned draft/design/quote/order; an invalid or missing reference is unknown coverage, not a guessed join.

Persist validated attribution on quote/order creation. An order has at most one originating journey; one journey may link to multiple orders, so conversion uses existence of a qualifying linked order rather than order count. Attribution stays immutable. A fresh reorder is nevertheless a new intent, not an extension of the old order merely because it reuses the design. Design-service provenance remains separate from entry route. Business authorization never trusts client customer/organization IDs and never depends on analytics success.

Authenticated product discovery uses a separate `product_entry_id` because people who only view a product must remain in the top-of-funnel denominator. Create it when an authenticated S15 detail is actually displayed for a new navigation entry. Reload/back navigation that restores that entry reuses its ID; a distinct navigation to the product creates a new entry. Each eligible new-design action carries its explicit originating entry if present; do not select the latest view by customer/product heuristics. One entry may lead to several explicit design intents, but counts once in a product-entry funnel. Direct editor entry has no invented view. This unit measures product-page entries, not unique people; show it separately from intent and order units.

Guest browsing and unauthenticated authentication attempts are not collected by analytics. A later login does not replay or attach earlier guest views. A product detail displayed after successful login may start a new authenticated entry at that time. Authenticate each interaction server-side; reject events submitted without a current valid Customer context. A staff session is not customer behavior. On logout, account switch or session invalidation, clear browser continuation pointers and pending interaction buffers; never submit one account's events under another account. Server-linked owned draft/order continuation may resume after login, including on another device, but there is no anonymous or heuristic cross-device stitching. Failed/blocked collection shows a coverage limitation without blocking shopping. No analytics anonymous cookie, fingerprint, or name/email/IP matching is introduced.

Product-entry cohorts use their first authenticated display time; journey cohorts use their first qualifying intent event; order cohorts use order creation time. For selected cohort C and ordered milestone i, `N_i` is the number of distinct eligible cohort units achieving the qualifying prefix through i by the applicable cutoff (observed_until in as_of mode, each unit_cutoff in fixed_follow_up mode). `N_0` is the eligible entry count; show excluded immature and incomplete-coverage populations separately. `step_conversion_i = N_i / N_(i-1)`; `overall_conversion_i = N_i / N_0`. Display both denominators. `N_(i-1) - N_i` is not-yet-progressed in this observation, not proven abandonment. In journey mode, after-order milestones require at least one linked order achieving the entire relevant chain on that same order; never splice stages from different orders. Show linked-order count separately. For product-entry mode, a qualifying downstream chain must occur within one explicitly linked journey and then one linked order; never combine milestones from sibling intents. Entry count, linked-intent count and linked-order count remain separate. Templates are not merged into one funnel with incompatible entry stages.

Order-stage achievement is historical; later cancellation/revision does not erase a reached stage. Current operational state at observed_until is a separate breakdown. A fixed-follow-up conversion chart uses historical per-unit cutoffs, so current waiting inventory at observed_until must have its own label/denominator and cannot be subtracted from those conversion counts. In order mode, each order occupies one current state. In product-entry or journey mode, do not sum order states as if they were exclusive entry/journey states: one journey may have both cancelled and active linked orders; show those counts as order detail. Request rejection/cancellation is a service-request outcome, not cancellation of an order that does not yet exist.

Transition median uses only eligible cohort units completing that transition by their applicable observation cutoff and reports sample size. Pair version/cycle-bound events correctly. For orders, total create-to-sample-approved time includes all sample rework; per-cycle timings are additional detail. For journey duration to a milestone, use the earliest linked order that completes the qualifying prefix, not timestamps borrowed from different orders. For product-entry duration, use the earliest qualifying child-journey chain with its own order. Open waiting age is cutoff minus entry into the current waiting state/cycle; return its own count/distribution. Do not present completed-transition median as the wait time of still-open records.

Current waiting/terminal inventory contains distinct orders belonging to the selected order-entry cohort or explicitly linked to entries in the selected product-entry/journey cohort through observed_until. It covers the full observed entry cohort, including entries immature for fixed-follow-up conversion, and uses its own disclosed order population and attribution coverage. It is not a dashboard-wide count of all open orders and is not the residual of a selected conversion step. A selected current-state group filters the supporting-order table. Open-wait age always uses observed_until, not the historical fixed-follow-up cutoff. Missing linkage is disclosed, and an entry with no order does not create a waiting-order row.

Contract wait splits sample approval→Ready (Dony generation/render) and Ready→Signed (customer action on the current bound version). Superseded contract versions remain historical; never pair a signature with a different version's Ready timestamp. Sample transit is not customer approval delay. Receipt may be customer-confirmed or system-confirmed under MFG-06; verified delivery proof alone does not advance receipt. Completion includes the zero-balance path. Preserve MFG-10's legitimate wait and production deadline semantics without inventing a shipping SLA.

### 5.4 Event evidence and instrumentation

| Owner / surface | Evidence | Counting boundary |
| --- | --- | --- |
| MFG-04 / S15 | `product_viewed` | Valid product detail actually displayed to an authenticated Customer; product_entry_id identifies the navigation entry; no guest history, catalog impression, prefetch or staff preview |
| MFG-05 / S20 | `design_started`, `design_saved` | Workspace ready for a new or resumed explicit intent; preserve its journey_id and optional originating product_entry_id; save counts only committed immutable version; preview/autosave requests are not successful saves unless they commit a qualifying version |
| MFG-05 / S24, S27, S28, S29, S26 | `design_request_submitted`, `design_request_approved`, `design_delivered`, request terminal outcomes | Committed service records, request/design provenance and assignment/fee substeps; no standalone service payment |
| MFG-06 / S30, S33 | `checkout_started`, `order_created` | Eligible checkout rendered; order only on committed creation; quote generation and validation errors are not orders |
| MFG-06/07 / S35, S37 | Digital/sample approvals, sample-cycle revisions, dispatch, production, shipment, receipt, cancellation and completion | Authoritative append-only timeline with actor/source and bound version/cycle; not current status alone |
| MFG-09 / S39, S38 | `contract_ready`, `contract_signed` | Persisted Ready PDF and accepted signature for exact contract version/hash; notification delivery is not the milestone |
| MFG-06 / S40, S41, S42 | Accepted deposit/balance and service-fee payments and successful refunds | Validated server settlement/reconciliation; browser return, failed/pending or duplicate/late payment is not conversion |
| MFG-10 / S46 | Standard/flexible choice and policy; open-run addition/new sewing group/individual route; waiting-expiry notices, Admin approval, lock and human start | Optional diagnostic context. Distinguish choice, approval and actual production. Count flexible incentives on all production outcomes, including individually approved fallback, with modeled sewing setup benefit and coordination separately from actual cost/revenue. Scheduler notifies and recommends only. |

Event envelope: `event_id`, `schema_version`, `event_name`, `source_kind` (validated interaction or committed business event), `entity_type`, `entity_id`, `occurred_at`, `received_at`, actor kind, server-derived actor/customer reference when applicable, optional validated product-entry/journey IDs, product ID, bound design/quote/order/request/contract IDs and versions, sample cycle, allowlisted outcome/reason code, source event ID, and explicit dataset flags. These are conceptual contracts, not a selected database schema or technology.

Business events are recorded with their successful transaction through the existing timeline/outbox patterns; analytics consumers retry/deduplicate by source event identity. UI interactions cannot assert payments, approvals or completion. Validate the interaction context and use server-accepted occurrence times rather than arbitrary client times for ordering. Duplicate delivery/reload does not multiply a stage. Invalid, out-of-order or uncorrelated evidence is reported as a coverage/data-quality issue; never repaired by fabricating earlier actions. The business operation does not wait for the analytics consumer or model.

Exclude staff browsing, bots where identified and explicitly tagged test data from customer-behavior datasets. Do not discard staff/system business events that legitimately advance a customer's order. Synthetic classroom datasets are selectable and clearly labeled, not silently mixed with operational data. Metadata excludes free-form design requirements, addresses, contact details, CRM notes, uploaded content, contract/signature evidence, tokens and raw provider payloads.

Coverage reports tracking availability by template/stage, collection start, event lag/gaps, unknown attribution and requested range support. Old orders may provide valid order facts without product-view/checkout evidence. Coverage always says Authenticated customers only. Guest activity is outside this release, not measured as zero. Account identity never implies that separate intents or devices share a journey; only an explicitly owned continuation reference permits resumption. Buyer type/organization often becomes known only at checkout; show Unknown for earlier unknown dimensions and do not silently filter the denominator to buyers who eventually converted. A buyer-filtered early funnel is unavailable unless its attribution basis is explicitly supportable.

### 5.5 AI query and evidence boundary

The assistant answers in one of two ways:

- **From the open report:** the model selects up to five prepared topics of the saved result, such as a metric, stage, waiting state or definition.
- **From a query plan:** the model proposes one of the reports below, using named periods and listed products only. Plans are available from an Overview or order-conversion result. Journey-intent and product-entry results answer from the open report only.

| Plan report | Answers | Limits |
| --- | --- | --- |
| Overview | Orders, cancellations, new customers, revenue, cash and design fees | One period, or two periods compared; one product or all; one buyer group or all; keeps the open report's organization filter |
| Product ranking | Products ordered by orders, cancellations, revenue, cash or design fees | One period; lists at most 10 products; new customers cannot be ranked because first orders are counted across Dony |
| Order conversion | Order stages, or one stage | One period, or two periods compared; one product or all; no buyer-group or organization filter |
| Order waiting | Open orders by waiting state, with waiting times | One period; one product or all; no buyer-group or organization filter |

Periods must fall inside the reporting window in section 5.7. Comparisons between products or between buyer groups are not supported in one answer. Validate dimensions, identifiers, range, unit, denominator and requested follow-up before execution. Queries have bounded result size, execution time and concurrency; unsupported arbitrary SQL, arbitrary joins, file uploads, unrestricted customer lookup, predictions and business mutations are rejected.

The model receives the redacted question, up to three earlier redacted questions, the report context and the allowed topic, metric, period, product, stage and state names. It does not receive metric values, customer records, emails, addresses, staff notes, PDFs, signatures or payment secrets. Reject or redact sensitive prompt content before an external model request. Currently only email addresses and phone-like numbers are redacted; other personal data typed into a question, such as a name, is not detected. An unconfigured AI adapter is unavailable. Application retention is fixed in section 5.7.

Validate structured output against the offered topics and plan allowlist; anything else is rejected. The server computes and words every figure, and generates source links from authorized IDs; model text or URLs are never shown. A reason-code distribution supports a statement about recorded reasons only, not causal proof. Logs visible to System Admin contain safe request/status/latency identifiers, not commercial prompt/result bodies. Result and history reads recheck current permissions; a reused result never bypasses role revocation.

### 5.6 Export allowlist and snapshot contract

Business export schemas are explicit so different date bases cannot be mistaken for matching totals:

The selected dataset must be supported by the source result's query context. Overview results support the revenue/orders/customers period datasets below; funnel results support the aggregate funnel dataset. A supporting table labeled Recent completed orders is selected by completed_at, whereas the orders export is selected by created_at. The export UI states that date basis and must not imply that it downloads that table verbatim. Unsupported result/dataset combinations fail explicitly instead of changing the unit, period or source snapshot.

| Dataset | Row selection and allowlisted columns |
| --- | --- |
| revenue | Daily aggregate rows within the selected business period: date, value (recognized net revenue_vnd), cash_collected_vnd (net accepted cash by settlement/refund time), design_fee_revenue_vnd (included component), currency. Revenue, cash and design-fee sums must match their corresponding chart series under identical filters/snapshot; the fee is never added again |
| orders | Orders created in the selected period: UUID, created_at, status at the result cutoff, product UUID/name, quantity, subtotal, discount, shipping, design_fee_vnd, total, accepted-settled amount and accepted refund amount. These last two fields are lifetime-to-cutoff totals for those selected orders, not cash movements restricted to the reporting period; label that basis and do not sum them as the Overview cash KPI |
| customers | Customers whose first submitted Dony order falls in the selected period: UUID, display_name, masked_email, first order date, order count. Product/buyer filters apply to that first order; order count is that customer's submitted Dony orders through the result cutoff and is labeled lifetime-to-cutoff |

All exports carry the normalized date/metric basis, filters, observation mode where applicable, definitions and source watermark. Product/buyer filters for financial movements use the originating immutable order snapshots, including refunds of older orders, not current customer/product settings. Cash from an older order may correctly appear in a period's revenue-dataset cash column while that order is absent from the created-order export. Missing prerequisite historical data yields incomplete coverage, not a fabricated first-order date or lifetime total. Design fees are the component on Completed snapshots less their component of recognized refunds by refunded_at. Simple/repeat orders contribute zero under MFG-05 fee rules. A File control means CSV/XLSX format, never an uploaded file.

The new `funnel` export contains aggregate rows only: authenticated-customer scope, template, unit, stage, cohort start/end, observation mode, follow_up_days when selected, observation cutoff, eligible/immature counts, product ID/label, supported buyer segment/Unknown, stage count, entry/previous denominators, conversion rates, not-yet-progressed count, explicitly unit-labeled current-state counts, transition median/sample size, open-wait summaries, coverage status, timezone, definition version and snapshot metadata. Unknown values remain empty with status, not numeric zero. It does not export raw event streams, prompts, model chat history or customer-level journey identifiers. Order drilldown remains under existing order authorization/allowlist.

Each result records query/context, source watermark, business outcome cutoff, generated time and definition version. Export and answer sources must reproduce that result or explicitly report snapshot unavailable. Section 5.7 fixes the rolling 12-month reporting window and seven-day result lifetime independently of MFG-12's 365-day audit retention; unsupported history is disclosed. A later refresh creates a new result, including late-arriving evidence only in that new snapshot.

### 5.7 Reporting window, retention and conversation lifetime

The product decision is a rolling last **12 calendar months**, not any arbitrary 12-month interval in the distant past. Use Asia/Ho_Chi_Minh local dates: let `available_end_exclusive` be the day after the current local date and `available_start` be that date minus 12 calendar months (clamp to the last valid day when required). Require `available_start <= start_date < end_date <= available_end_exclusive` and query span at most 366 calendar days. Default to the last 30 dates ending at available_end_exclusive. Today's points/cohort are partial through the explicit available cutoff. Return these boundaries in the query metadata; reject dates outside them instead of silently truncating. Twelve months is capability from collected/authoritative evidence, not permission to invent history before collection began.

The date picker displays an inclusive last date for readability. Convert that selected last date to the next local date for the API's exclusive end_date; for example, 01–31 August sends start_date 01 August and end_date 01 September. Derive available_start explicitly as available_end_exclusive minus 12 calendar months. Display labels, exports and AI context describe the same covered dates; date conversion must not omit the last selected day.

Technical retention defaults for this release:

| Data | Lifetime and behavior |
| --- | --- |
| Validated raw analytics events and their deduplication references | 13 calendar months from server-accepted occurrence time, providing a buffer around the 12-month reporting window; retain only the allowlisted fields from 5.4 |
| Normalized entry/intent attribution and milestone facts needed by a supported cohort or open business process | Preserve while required to reproduce any cohort in the supported reporting window or continue an open linked order/request; do not erase an old prerequisite needed by an in-window milestone. Retire analytics-only links after neither condition applies and the raw-event lifetime has elapsed |
| AnalyticsResult | Seven days from generated_at, with `expires_at` in the response; preserve the actual result and its required supporting projection or consistent source version for that lifetime, not just a mutable query |
| Export job snapshot and private generated file | A queued/running job pins its required source until it reaches a terminal state; successful file and its source context expire seven days after success. Within that lifetime, each fresh authorized download URL expires at the earlier of issued_at + 10 minutes and the file's expires_at; do not issue a link once the file has expired. Expired files require a new query/export, not a renewed link to deleted content |
| AI chat: redacted question and final answer (including clarification, unsupported and insufficient-data replies) | Saved in the application database under the Sales Admin account that asked, with no automatic expiry (Open question 5). Proposals, errors and unsent text are not saved. Each read requires a current Sales Admin session and returns only that account's chats. Logout or access revocation clears the chat from the screen; the saved chat is readable again only by the same account with the Sales Admin role. Deleting the account deletes its chats. Do not place chats in localStorage, analytics events, export files or diagnostic logs |
| Safe operational request metadata | Follow existing operational logging policy where activated; store only request IDs, status/error codes and timing, not prompt/answer bodies or commercial result content |

The n8n workflow processes the redacted questions transiently and does not save execution data. Chat history is kept only in the application database. Any retention by the model provider follows that provider's terms and must be documented before release.

Chat lifetime and metric-result lifetime are distinct: a saved chat keeps the figures and observation time shown in its answers, while the cited result still expires after seven days. An expired source link shows that the result is unavailable; never silently regenerate the old answer against new data. Snapshot expiry is not renewed by viewing it. Authorized replay of a still-valid saved result may show its original range after that range moves outside today's rolling window; this is labeled historical snapshot replay, not permission to run a new query outside the reporting window. The same exception applies to an export already pinned to that result.

Retaining normalized historical facts does not extend the UI's reporting window. Commercial orders, contract evidence, accepted payments/refunds and first-order customer facts remain governed by their owning modules; analytics retention never deletes them. This specification defines future cleanup behavior and performs no deletion of existing files or data.

## 6. Key entities (mandatory)

| Entity | Conceptual attributes | Relationships |
| --- | --- | --- |
| AnalyticsResult | ID, typed query/filters, unit/template, cohort, observation mode/follow-up, eligible/immature counts, cutoff, timezone, generated time, expires_at, available reporting boundaries, source watermark, definition version, coverage, metrics | Shared immutable result reference for charts, export and AI; expires seven days after generation; protected on every read |
| ProductEntry / Journey attribution | Opaque entry and intent IDs, authenticated owner, navigation/intent evidence, product, explicit parent/continuation links | Product entries link to zero/many explicit intents; an intent links to zero/many orders; no guest identity; creation/resumption rules in 5.3 |
| AnalyticsEvent | Envelope and allowed evidence fields in 5.4 | Validated interaction or projection of authoritative committed event; deduplicated and provenance-preserving |
| ExportRequest | ID, actor, result ID/context, format, watermark, created_at, state, private asset, row count, safe error | Queued/Running/Succeeded/Failed; no current-data substitution |
| AIAnalysisResult | Result reference, answer status, findings/evidence, applied context, links to queried results | Restricted aggregate answer; a final answer is stored as one exchange of an AnalyticsConversation |
| AnalyticsConversation | Account ID, conversation ID, ordered exchanges (redacted question and final answer), last activity time | Belongs to one Sales Admin account; may cite many AnalyticsResults, which expire independently |

## 7. Screens involved

| Screen | Role | Specification |
| --- | --- | --- |
| S47 | Analytics destination: `/admin/analytics` Overview (Should); `/admin/analytics/journey` and `/admin/analytics/intents` Journey & conversion, AI panel and exports (Could) | [S47](../screens/S47-analytics.md) |
| S15/S20/S24/S25/S26, S27, S28, S29, S30/S33 | Evidence-producing existing customer/design surfaces; availability follows owning module | Section 5.4; no new analytics controls for customers |
| S35/S37/S39, S38, S40, S41, S42/S46 | Authorized business evidence and supporting-record navigation; S37 links open the Sales Pipeline case page | Existing ownership/assignment and module activation rules still apply |

## 8. Success criteria (mandatory)

| SC | Criterion | Required verification before implementation release |
| --- | --- | --- |
| SC-001 | Baseline metrics remain exact | Known synthetic records including negative net refunds, refunds before completion (cash only), duplicate/late receipts, first-order customers and design-fee allocation; chart/export/AI metric values match |
| SC-002 | Role and data boundaries hold | Deny Customer/Sales/System Admin, forged organization scope, prompt-based role override, another account's saved chats and revoked-session results or chats; inspect model payload/log/export fields |
| SC-003 | Export matches its snapshot | Job retry/key conflict, result/dataset compatibility, completed-order table versus created-order export, revenue/cash date bases, refund of a prior-period order, column allowlist, formula-leading text, >100,000 rows, URL clipped to file expiry and unavailable original snapshot |
| SC-004 | Funnel units and identity are correct | Repeat orders from one design; multiple linked orders per journey; retries/versions; no spliced cross-order chain; unknown attribution; service Simple/Complex paths |
| SC-005 | Waiting time is measured per step and is never counted as drop-off | Expected: a second sample cycle or a replaced contract starts its own wait and never uses the start of an earlier cycle or version; a status without a recorded start shows no wait instead of 0; an automatic receipt starts the balance wait; cancelled and refunded orders are labelled, not counted as waiting. Cases: two sample cycles, delayed contract, superseded Ready versions, sample transit, customer/system receipt, zero-balance completion, cancellation/refund, optional merge fallback (`tests/analytics-waiting.test.mjs`) |
| SC-006 | Observation and coverage are explicit | Expected: units younger than the follow-up period and units with missing evidence are excluded and shown as two separate counts; tracked nonconverters stay in the denominator; an outcome after the follow-up period does not count; a zero denominator shows "unavailable", never 0%; the last selected day is included in full (Asia/Ho_Chi_Minh). Cases: fixed follow-up cutoffs, independently scoped current-order inventory, unequal follow-up, late arrivals, tracking gaps (`tests/analytics-funnel.test.mjs`, `analytics-journey-funnel`, `analytics-reporting-window`) |
| SC-007 | AI answers are grounded | Golden questions with exact counts/denominators; revenue versus cash; unsupported causes; malicious prompt/source text; source expiry before model access; clarification and proposal-confirmation gates; follow-up questions; plan limits in 5.5; draft versus applied filters; original snapshot replay; provider timeout leaves charts usable |
| SC-008 | Confirmed identity rules hold | Guest browsing emits no analytics events; login does not backfill guest views; reload/edit/requote/retry keeps intent; new design/reorder changes intent; restored same-entry tabs do not multiply entries; account switch cannot reassign events |
| SC-009 | Reporting and retention match the chosen scope | Rolling 12-month boundaries including leap/month ends; 366-day cap; collection-start gaps; 13-month raw-event cleanup preserves needed milestone facts; seven-day source/export expiry; saved chats restore after reload and new sign-in for the same account only; New chat starts empty; proposals and errors are not saved; a saved answer remains readable after its source result expires |

Use at least ten synthetic authenticated customer journeys, plus deterministic order fixtures covering these cases. Assert expected values, not merely successful rendering. No real personal data or illustrative UI numbers become fixtures by assumption.

## 9. Assumptions and implementation boundary

- Owning modules preserve immutable commercial snapshots and authoritative transition timestamps; missing evidence is surfaced rather than inferred from present status.
- The AI provider is an n8n workflow calling an OpenAI chat model (configured by `MFG11_AI_URL` and its secret in the Staff app; values are not stored in this repository). No warehouse or vector database is used.
- Implement common definitions and source validation first, then aggregation/dashboard/export, then AI. Batch (merge) analysis is not built; analytics is not a dependency of checkout/payment success.
- Analytics events, saved results, export jobs and AI chats are stored in the application database; the seed package (`data/`) contains no analytics fixtures.

## 10. Open questions and confirmed decisions

The following product decisions define this release. Guest tracking and guest-to-login journey linking are outside its scope.

| ID | Decision | Status / implementation consequence |
| --- | --- | --- |
| D-01 (former OQ-01) | New design/new explicit reorder creates a new intent; reload, editing, requote and payment retry resume the existing intent | Resolved; explicit correlation and product-entry rules in 5.3 prevent conflating customers, views, designs and orders |
| D-02 (former OQ-02) | Track only authenticated Customer activity; do not collect/stitch guest browsing | Resolved; guest-inclusive or heuristic cross-device analysis is outside this release; disclose scope on S47, AI and export |
| D-03 (former OQ-03) | Show observed nonconversion, waiting, revision and explicit cancellation/rejection; no time-based abandonment | Resolved; no inactivity policy is required to release this scope. Comparisons specify equal follow-up or disclose unequal observation |
| D-04 (former OQ-04, revised 2026-12-22) | Rolling 12-month reporting; AI chats are saved per Sales Admin account with Chat history and New chat, like Storefront Dony AI | Resolved; the owner's decision of 2026-12-22 replaces the earlier rule of no persistent AI conversation. 5.7 defines 13-month raw-event retention, required historical-fact preservation, seven-day result/export lifetime and saved chats |
| I-01 (former OQ-05) | Provider/model, budget, time/concurrency/result-size limits and runtime evaluation thresholds | Resolved in implementation: n8n "Analytics Explainer" with an OpenAI chat model, 18-second model timeout, at most 3 concurrent requests per Staff instance, no conversation stored in the workflow (section 1) |

Business decisions D-01–D-04 are closed. Provider compatibility and acceptance tests remain technical release checks. The Should release priority and all other modules' release boundaries remain unchanged.

| # | Question | Blocking? | Owner | Status |
| --- | --- | --- | --- | --- |
| 1 | Which provider/model, budget, timeout, concurrency limit, result-size limit and runtime evaluation threshold will be used for F-DA-006? | No | Group B | Resolved — I-01 above. |
| 2 | Are any business definitions, identity boundaries, observation rules or retention rules unresolved for the specified release? | No | Group B | Resolved — decisions D-01 through D-04 and sections 5.2–5.7 define them, except questions 3–5 below. |
| 3 | Should cash include SERVICE_FEE payments collected on cancellation (MFG-06 BR-009)? | No | Group B | Resolved 2026-12-22 (C-13): yes; see BR-001. The S47 "Notes on calculations" text in the code still describes cash as deposit/balance only. |
| 4 | Orders with a skipped sample never reach "Physical sample approved" in the order funnel, so their later stages appear as a coverage gap (`docs/build/spec-sync.md` C-13). | No | Group B | Resolved 2026-12-22 (C-13): a skipped sample passes that stage when it is skipped; see section 5.3 order milestones. |
| 5 | Should saved AI chats expire, or should a Sales Admin be able to delete them? They currently have neither an expiry nor a delete action. | No | Group B | Open |

## 11. Traceability

| Section | Repository DBIZ2 source / function | Related documents |
| --- | --- | --- |
| Overview and business metrics | [`function-list.md` §XI MFG-11](../docs/function-list.md), rows `F-DA-001`/`F-DA-002`, `UC-C21` | MFG-06/07 payment/order facts |
| Matching export | `function-list.md` §XI row `F-DA-003`, `UC-C22` | S47 and export allowlist |
| Funnel, evidence and waiting | `function-list.md` §XI row `F-DA-004`, `UC-C21` within `UC-C20`; DBIZ3 extension detail is marked in the row/this spec | MFG-04/05/06/07/09; optional MFG-10; S47 |
| Prompt analysis | `function-list.md` §XI row `F-DA-006`, `UC-C20`; DBIZ3 extension detail is marked in the row/this spec | Shared metric layer, S47 AI panel, operational privacy boundary |

## Completion checklist

- [x] Five functions have requirements, I/O contracts and traceability.
- [x] Existing money/customer definitions and access boundaries are preserved.
- [x] Should release target and optional branches are explicit.
- [x] Identity, observation, coverage, waiting, version/cycle and AI evidence rules are documented.
- [x] Product decisions D-01–D-04 are resolved and propagated; no anonymous tracking or inactivity-based abandonment is included, and AI chats are saved per account.
- [ ] Plan selects and verifies runtime configuration I-01 before AI activation.
- [ ] Implementation, synthetic fixtures and release acceptance checks have passed.

DBIZ3, FTU.
