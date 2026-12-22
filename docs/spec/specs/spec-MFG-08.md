# Spec Document: Sales

| Field | Value |
| --- | --- |
| Module ID | `MFG-08` |
| Module name | Sales |
| Spec version | v1.4 (synced with website 2026-12-22) |
| Author (team member) | Group B |
| Date | 2026-09-27 |
| Status | Final Group B demo specification; client operating approval not claimed |
| Approved by (Client role) | Client approved, 2026-09-30 |
| DBIZ2 source | Function List MFG-08, `F-SALES-001`–`F-SALES-008`; UC-S01, UC-S02, UC-C19; active screens S27, S28 and S13, plus the case pages and CRM customer pages listed in section 7. S29 is an MFG-05 Design Workspace linked from the pipeline. |

---

## 1. Purpose and scope (mandatory)

MFG-08 owns Dony's **Sales Pipeline and CRM orchestration**. A lead is represented by one open Consultation record for a registered Customer and moves through one canonical pipeline shared by B2B Business Buyers and B2C Individual buyers (legacy Reseller Shop leads keep their label). Sales Admins see the Dony-wide pipeline, add leads, classify, assign/reassign Sales owners and decide Admin Reviews; Sales sees only leads currently assigned to them and advances those leads when the server-side gates are met.

Canonical pipeline:

`Lead In → Assigned → Contacted → Design & Spec Alignment → Proposal / Quotation → Sample & Contract → Closed Won / Closed Lost`

There is **no Negotiation stage** and **no Qualified stage**. The canonical value of Design & Spec Alignment is `DESIGN_CONSULTATION`. From Proposal / Quotation on, a lead with an order follows that order's status: Proposal / Quotation while the digital design waits for approval, Sample & Contract from sample preparation to deposit, Closed Won once the deposit is confirmed, Closed Lost when the order is cancelled. Sample & Contract and Closed Won are never set by hand. On the board the Assigned column is shown inside Lead In.

MFG-08 owns `pipeline_stage`, assignment, lead/customer-model fields, design source/readiness/checklist, lead–design commercial scope (`InScope` / `Dropped`), Activity, logged external interactions, Internal Notes, Admin Reviews, stage history and loss reasons. It does **not** own DesignRequest/Design/DesignVersion lifecycle data, orders, contracts or payments. MFG-05 remains source of truth for design data and projects important design events/state into S27/S28; MFG-06/MFG-07/MFG-09 remain source of truth for order/payment/contract milestones. S29 is the MFG-05 staff Design Workspace and is not an MFG-08 write surface for CRM data.

MVP priority: **Could** (see [MVP scope](../../prd.md)); the module is built on the website: `/admin/pipeline` (S27) and `/consultant/pipeline` (S28) with Board and List views, case pages `/admin/pipeline/case/{id}` and `/consultant/pipeline/case/{id}`, and read-only CRM customer pages `/admin/customers`, `/admin/customers/{id}`, `/consultant/customers`, `/consultant/customers/{id}`. The Sales Pipeline also holds the staff order views of MFG-07 (S36/S37). Always include the `MFG-08/` prefix when referring to a function ID.

## 2. Actors (mandatory)

| Actor | Role in this module | Where it comes from |
| --- | --- | --- |
| Sales Admin | Sees the Dony-wide pipeline; adds leads; classifies the customer model; assigns/reassigns Sales; may reopen closed leads, decide Admin Reviews and assess design requests (MFG-05) | MFG-08 permissions; UC-C19; S27 |
| Sales | Sees only currently assigned leads (never Lead In); advances them through allowed stages, records external interactions/notes, edits the lead profile and design route, manages design readiness/scope, assesses the lead's design requests (MFG-05) and requests Admin Reviews | MFG-08 permissions; UC-S01/UC-S02; S28 |
| Customer | Does not access MFG-08 CRM data; a design request (MFG-05) or a first order (MFG-06) creates their Lead In and declares the customer model | MFG-05/MFG-06 boundary |
| System | Persists stage/assignment events, consumes authorized lifecycle events from other modules, derives milestones and sends notifications | MFG-08 function contract |

## 3. User scenarios and acceptance criteria (mandatory)

### US-1: Assign or reassign Sales (Could)

As a Sales Admin, assign an eligible **Lead In** lead to an active Dony Sales employee, or reassign an open owned lead, while keeping CRM ownership and eligible active DesignRequest ownership consistent.

1. **Given** a classified Lead In lead and an active Sales employee, **when** Admin opens Assign (search by name or email; each Sales shows email and number of open leads) and confirms, **then** owner and `pipeline_stage = ASSIGNED` commit in one transaction and the new Sales is notified once. An Unclassified lead must be classified first.
2. **Given** Approved design requests for that lead/customer that are waiting for an owner, **when** assignment commits, **then** they are assigned to the same Sales according to the MFG-05 eligibility rule; no DesignRequest fields are entered in the assign popup.
3. **Given** an open lead is reassigned, **when** commit succeeds, **then** `pipeline_stage` does not change and affected active Assigned/InProgress DesignRequests transfer atomically while keeping their existing `committed_due_at`.
4. **Given** inactive staff, prohibited access, stale versions or duplicate assignment, **when** submitted, **then** the operation is rejected with no partial assignment/stage change.
5. **Given** Sales Admin chooses "+ Add lead", **when** the list opens, **then** it shows registered customers without an open lead (name and email, including customers who only ordered); the Admin must pick the customer model, and the new lead starts in Lead In.
6. **Given** a customer-declared lead still in Lead In, **when** Sales Admin uses "Classify customer model", **then** the model changes and an Activity event is recorded; after Lead In it cannot be reclassified.

### US-2: Work the Sales Pipeline (Could)

As an assigned Sales employee, view only my own leads and advance them through the canonical pipeline when each exit gate is met. Sales Admin sees the same records company-wide.

1. **Given** an Assigned lead, **when** the owner has logged no customer interaction after assignment, **then** moving to Contacted is rejected.
2. **Given** a Contacted lead, **when** it is moved to Design & Spec Alignment, **then** the move commits without a profile gate (owner decision 2026-12-22).
3. **Given** a lead in Design & Spec Alignment, **when** product interest, estimated quantity, requested deadline or design route (Customer provided / Dony support required) is missing, or `design_readiness != ReadyForQuotation`, **then** moving to Proposal / Quotation is rejected and the dialog lists what is missing. The requirement summary is optional (10–200 characters when given).
4. **Given** a lead card is dropped on another column, **then** the board opens the matching dialog (Assign, Mark as lost, or the stage gates), refuses backward moves ("Cards only move forward"), and refuses Sample & Contract and Closed Won ("set by the system"). An order card cannot be dragged: "This card follows its order".
5. **Given** a linked order changes `AwaitingDeposit → Confirmed`, **when** MFG-08 consumes that committed event, **then** the lead moves to Closed Won automatically; manual Closed Won returns `CLOSED_WON_AUTOMATIC`.
6. **Given** a lead is marked as lost, **when** no reason from the list is chosen, "Other" has no note, or the customer has an active order, **then** the move is rejected (`LOST_REASON_REQUIRED`, `ACTIVE_ORDER`).
7. **Given** a closed lead, **when** Sales Admin reopens it to Contacted, Design & Spec Alignment or Proposal / Quotation, **then** it needs a classified model, an active Sales owner, no other open lead for the customer, and the gates of the target stage.
8. **Given** the board is open and visible, **then** it refreshes every 15 seconds and stops after 5 minutes without user activity; each column scrolls on its own, and a List view row opens the case page.

### US-3: Sales context, interactions, notes and Admin Reviews (Could)

As an assigned Sales employee or Sales Admin, inspect authorized lead context and maintain an auditable staff timeline without building real-time customer chat.

1. **Given** an external phone/email/Zalo/Messenger/meeting happened, **when** Sales uses Log interaction, **then** an append-only interaction with type/channel/time/summary is recorded and appears in Activity.
2. **Given** durable internal knowledge is needed, **when** a staff user adds an Internal Note, **then** full text stays in Internal Notes and Activity records only the event; up to three notes may be pinned.
3. **Given** Sales needs an Admin decision, **when** they create an Admin Review, **then** it is Pending until Sales Admin Approves/Rejects it; the decision record itself does not silently change quote/order/pricing data.
4. **Given** a design event occurs in MFG-05, **when** S27/S28 are read, **then** they show the authoritative projection/summary without copying DesignVersion state into MFG-08.

### US-4: Case page (Could)

As Sales Admin or the owning Sales, open one case page per lead or order and work it there.

1. **Given** a card or List view row, **when** it is opened, **then** `/admin/pipeline/case/{id}` (or `/consultant/pipeline/case/{id}`) shows the Customer and Lead profile, stage, owner and fields of the current stage, with tabs Design (design requests, linked designs, final design publication), Order (MFG-07 order detail and actions) and Internal (Activity, interactions, Internal Notes, Admin Reviews).
2. **Given** a Sales user opens a case that is not assigned to them, **then** the response is 404.
3. **Given** an old link to a single request or order, **then** it opens the case page of that lead or order.

### US-5: CRM customer profiles (Could)

1. **Given** Sales Admin opens Customer (`/admin/customers`), **then** a searchable read-only list shows each customer with assignment, active orders, last order and total paid; Sales sees only assigned customers at `/consultant/customers`.
2. **Given** a customer row, **when** opened, **then** the profile shows contact and billing (from the latest order), account manager and history, current orders, order history, designs, design requests and lifetime order value. Nothing on these pages changes data.

### Edge cases

- Inaccessible object IDs return 404; authenticated but prohibited actions return 403.
- Pipeline/assignment/review/note/interaction writes use expected-version checks and idempotency where specified by the screen contract; stale state returns 409.
- External conversations are recorded as summaries only. MFG-08 provides no customer-facing realtime chat or external inbox.
- A lead may link several MFG-05 designs. Each lead–design link has commercial scope `InScope` or `Dropped`; Dropped designs retain history but do not block the quotation-readiness gate.
- If all linked designs are Dropped, `ReadyForQuotation` is rejected.

## 4. Flows (mandatory)

### 4.1 Usage flow

```mermaid
flowchart LR
  Admin[Sales Admin S27] --> LeadIn[Lead In]
  LeadIn --> Assign[Assign & move]
  Assign --> Assigned[Assigned]
  Assigned --> Contacted[Contacted]
  Contacted --> Design[Design & Spec Alignment]
  Design -->|Profile, design route, ReadyForQuotation| Proposal[Proposal / Quotation]
  Proposal -->|Order sample or contract| SampleContract[Sample & Contract]
  SampleContract -->|MFG-06 order AwaitingDeposit to Confirmed| Won[Closed Won]
  LeadIn --> Lost[Closed Lost]
  Assigned --> Lost
  Contacted --> Lost
  Design --> Lost
  Proposal --> Lost
  Sales[Sales S28] --> Assigned
  Design -. read projection .-> MFG05[MFG-05 Design / S29]
  Proposal -. derived milestones .-> Orders[MFG-06/07/09]
```

### 4.2 Sequence for the main flow

```mermaid
sequenceDiagram
    actor Admin as Sales Admin
    actor Sales as Sales
    participant UI as S27 / S28
    participant SalesModule as MFG-08 Sales
    participant DesignModule as MFG-05 Design
    participant OrderModule as MFG-06/07 Order & Payment
    participant DB as Database
    participant Notify as In-app notifications

    Admin->>UI: Assign Lead In lead to Sales
    UI->>SalesModule: sales_user_id, expected_version, Idempotency-Key
    SalesModule->>DB: Validate staff, lock lead/assignment
    SalesModule->>DesignModule: Resolve eligible DesignRequests for same lead/customer
    SalesModule->>DB: Commit owner + ASSIGNED + stage/assignment history
    SalesModule->>DesignModule: Transfer/assign eligible active request ownership atomically per contract
    SalesModule->>DB: Write notification
    Notify-->>Sales: New lead assignment

    Sales->>UI: Log interaction and move lead forward
    UI->>SalesModule: target pipeline_stage + expected_version
    SalesModule->>DB: Validate exit gate and commit stage history
    SalesModule-->>UI: Updated lead

    DesignModule-->>SalesModule: Design/version/feedback event projection
    SalesModule-->>UI: Refresh Design & Spec Alignment summary/readiness inputs

    OrderModule-->>SalesModule: Committed AwaitingDeposit -> Confirmed event
    SalesModule->>DB: Set CLOSED_WON and append Activity/stage history
    SalesModule->>DB: Write notification
```

## 5. Functional requirements (mandatory)

| FR ID | DBIZ2 Subfunction ID | Requirement (system MUST ...) | Actor | Priority |
| --- | --- | --- | --- | --- |
| FR-001 | F-SALES-001 | Provide the Sales Admin pipeline (Board and List views) including Lead In, customer-model tabs (All customers, B2B – Business Buyer, B2C – Individual Buyer, Unclassified), one card per lead for work without an order and one card per order, pagination/board loading and allowlisted filters. An order card without a Sales owner for 24 hours is highlighted. | Sales Admin | Could |
| FR-002 | F-SALES-002 | Return authorized lead/customer context, current owner, pipeline stage, linked order/design summaries and the Design & Spec Alignment projection without copying authoritative MFG-05 design state. | Sales Admin | Could |
| FR-003 | F-SALES-003 | Assign/reassign an active Dony Sales employee with version checks/idempotency; assignment sets Lead In→Assigned, and reassignment preserves `pipeline_stage`; eligible/active MFG-05 DesignRequest ownership follows the lead owner according to the linked MFG-05 rule. Add a lead for a registered customer without an open lead, and classify the customer model while the lead is in Lead In. | Sales Admin | Could |
| FR-004 | F-SALES-004 | Notify newly assigned/reassigned staff in-app after commit; notify affected recipients for committed Admin Review/stage events as specified; deduplicate. | System | Could |
| FR-005 | F-SALES-005 | Provide My Sales Pipeline containing only the current Sales' actively assigned leads and their orders with allowlisted filters and the canonical stage model, excluding Lead In. | Sales | Could |
| FR-006 | F-SALES-006 | Return authorized lead context and chronological Activity, including system events and manual interactions, without exposing unassigned leads or staff-only data to customers. | Assigned Sales / Sales Admin | Could |
| FR-007 | F-SALES-007 | Show canonical `pipeline_stage`, Design & Spec Alignment summary/readiness, Internal Notes, Admin Reviews and linked-record summaries to authorized staff; MFG-05 design projection remains read-only. | Assigned Sales / Sales Admin | Could |
| FR-008 | F-SALES-008 | Apply valid pipeline moves/gates (section 5.3), Closed Lost, Admin-only reopen, lead profile and design-route edits, external interaction logging, Internal Notes, lead–design scope changes and Admin Review lifecycle with version checks/audit/idempotency as specified by S27/S28. | Assigned Sales / Sales Admin | Could |
| FR-009 | F-SALES-009 (DBIZ3 extension) | Provide one case page per lead or order (`/admin/pipeline/case/{id}`, `/consultant/pipeline/case/{id}`) with Customer and Lead profile and the Design, Order and Internal tabs; old request/order links open the matching case. | Assigned Sales / Sales Admin | Could |
| FR-010 | F-SALES-010 (DBIZ3 extension) | Provide read-only CRM customer list and profile pages (`/admin/customers`, `/consultant/customers` and their `{id}` pages) scoped like the pipeline. | Sales Admin / assigned Sales | Could |

### 5.1 Input / Output contract

| FR ID | Input field | Type | Required | Output field | Type | Notes / validation |
| --- | --- | --- | --- | --- | --- | --- |
| FR-001 | model, view (board/list), page, q, order_status, product, from, to, stage, period, owner, awaiting, due_missing | Allowlisted values / integers | Optional | Dony pipeline cards and per-stage counts | Board/paginated object | Admin only; invalid filters 422 `INVALID_FILTER`; Lead In included. |
| FR-002 | consultation_id | UUID | Yes | lead identity/contact, owner, customer_model, requirements, linked summaries, design projection, milestone | Object | Authorized Dony lead; MFG-05 detail remains authoritative. |
| FR-003 | consultation_id, sales_user_id, expected_version, Idempotency-Key; add lead: customer_id, customer_model; classify: customer_model, expected_version | UUIDs/version/key/enum | Yes | assignment, updated lead/stage history, affected request-owner results | Object | Active Sales only; no `committed_due_at` in the lead assign popup. Add lead: customer without an open lead, model BusinessBuyer or Individual. Stale 409. |
| FR-004 | committed assignment/reassignment/review/stage event | Internal event | Yes | notification IDs | UUID(s) | In-app inbox authoritative; deduplicated. |
| FR-005 | same filters as FR-001 | Allowlisted values / integers | Optional | current Sales' cards and per-stage counts | Board/paginated object | Own active assignments only; Lead In excluded. |
| FR-006 | consultation_id, activity filter/page | UUID / allowlisted values | Yes/Optional | authorized lead context and Activity | Object/chronological array | Current owner or Sales Admin; customer APIs never receive staff-only interactions/notes/reviews. |
| FR-007 | consultation_id | UUID | Yes | pipeline stage/path, Design & Spec Alignment summary, Notes/Reviews/link summaries | Object | Current owner or Sales Admin; DesignVersion state is projected, not copied. |
| FR-008 | action-specific payload: target_stage, lost_reason, lost_note; lead profile (requirement_summary 10–200 optional, product_interest, estimated_quantity, requested_deadline, design_source); interaction type/channel/occurred_at/summary; note/pin; design_id scope; Admin Review request/decision; expected_version and Idempotency-Key where applicable | Structured values | Per action | updated lead/timeline/review/note/scope | Object | Enforce S27/S28 role and transition gates; errors `VERSION_CONFLICT`, `INVALID_STAGE_MOVE`, `QUALIFICATION_REQUIRED`, `DESIGN_SOURCE_REQUIRED`, `DESIGN_NOT_READY`, `CLOSED_WON_AUTOMATIC`, `LOST_REASON_REQUIRED`, `ACTIVE_ORDER`, `REOPEN_OWNER_REQUIRED`, `OPEN_LEAD_EXISTS`, `PIN_LIMIT`. |
| FR-009 | case id (lead, request or order) | UUID | Yes | case page model | Object | Sales: own assigned leads only, otherwise 404. |
| FR-010 | q, filters, page; customer_id | Text / UUID | Optional | customer list or profile | Object | Read-only; never widens order or lead access. |

### 5.2 Business rules

| Rule ID | Rule | Why it exists |
| --- | --- | --- |
| BR-001 | One open lead and one active Sales assignment exist per Customer; assignment history is retained. Lead In is Sales-Admin-only and has no owner. The customer model is declared by the Customer on a design request or order (Business Buyer or Individual) or chosen by Sales Admin when adding a lead; Sales Admin may reclassify while the lead is in Lead In. Unclassified leads stay in the Admin-only Unclassified tab until classified and cannot be assigned. | Preserve accountable ownership. |
| BR-002 | Approved DesignRequest ownership follows the current lead owner automatically when eligible, even while committed_due_at is null; only Sales Admin sets/changes that commitment; reassignment transfers active Assigned/InProgress requests atomically without changing their state or `committed_due_at`. | Keep CRM ownership and design-service accountability consistent without creating a second owner selector. |
| BR-003 | Activity, external interactions, Internal Notes and Admin Reviews are staff-only. A Sales sees only their current leads; Sales Admin sees Dony-wide. Customers never receive internal CRM data. | Protect internal CRM records. |
| BR-004 | Manual interaction logs, Internal Notes and Admin Review records are append-only/audited. External conversations are summaries only and never send a message. | Preserve audit history without building chat. |
| BR-005 | `pipeline_stage` is the only Sales stage field; every pipeline column, gate and stage-history entry uses it. | One canonical stage field keeps columns, gates and history unambiguous. |
| BR-006 | Forward moves from Assigned through Proposal / Quotation require the exit gate of every passed stage (section 5.3). Backward moves are refused, including for Sales Admin; guarded reopening of a closed lead remains a separate action. Sample & Contract and Closed Won follow the order only. | Keep stage history/gates deterministic. |
| BR-007 | Design & Spec Alignment has one canonical stage. Customer models differ only in allowed design source (legacy Reseller Shop: CustomerProvided only) and checklist. `ReadyForQuotation` requires at least one `InScope` design and every `InScope` design to satisfy the authoritative MFG-05/S30 orderable-design rule plus the CRM checklist/technical-adjustment gate; Dropped designs are ignored. | Keep the CRM gate useful without duplicating MFG-05 design state. |
| BR-008 | `design_scope` (`InScope`/`Dropped`) belongs to the MFG-08 lead–design link. Dropping a design never deletes/unlinks its MFG-05 history. | Commercial scope is lead-specific, not a design lifecycle state. |
| BR-009 | Closed Won is system-only when a linked order commits `AwaitingDeposit → Confirmed`. An order card's stage follows its status: `AwaitingDigitalApproval`/`DigitalDesignApproved` → Proposal / Quotation; `SampleInPreparation` to `AwaitingDeposit` → Sample & Contract; `Confirmed` onward → Closed Won; `Cancelled` → Closed Lost. A later cancellation/refund does not rewrite the historical Sales outcome; order outcome remains in MFG-06/MFG-07. | Avoid false wins before financial commitment and keep sales/order outcomes separate. |
| BR-010 | Closed Lost requires a reason: PriceNotAccepted, BelowMOQ, DeadlineNotFeasible, ChoseAnotherSupplier, NoResponse, RequirementsChanged, Duplicate or Other (Other needs a note; notes up to 500 characters). It is blocked while the customer has an order placed since the lead began that is neither Cancelled nor Completed. Sales Admin alone may reopen a closed lead to Contacted, Design & Spec Alignment or Proposal / Quotation. | Preserve controlled closure/reopen history. |
| BR-012 | A first order or design request without an open lead creates a Lead In (MFG-05, MFG-06 BR-023); every order is shown as its own card in the lead's pipeline. | Every customer case is visible in one place. |
| BR-011 | Admin Reviews use Pending→Approved/Rejected decision records. An approval records the decision only and does not by itself override price, MOQ, quote or order state and no commercial override is supported in this version. | Avoid hidden cross-module side effects. |

### 5.3 Canonical pipeline gates

| Stage | Exit gate |
| --- | --- |
| Lead In | The lead is classified and Sales Admin assigns an eligible active Sales through Assign. |
| Assigned | At least one customer interaction logged by the owner after assignment. |
| Contacted | No gate (owner decision 2026-12-22). |
| Design & Spec Alignment | Product interest, positive estimated quantity, requested deadline and design route (`CustomerProvided` or `DonySupportRequired`) are set, and `design_readiness = ReadyForQuotation` (at least one approved in-scope design and a complete checklist). The requirement summary is optional. |
| Proposal / Quotation | No manual exit; the lead follows its order (BR-009). |
| Sample & Contract | No manual exit; system waits for the linked order `AwaitingDeposit → Confirmed` event. |
| Closed Won / Closed Lost | Closed states; Admin-only reopen. |

### 5.4 Interaction, note and review model

- **Log interaction** fields: type `General` or `DesignDiscussion`; channel `Phone`, `Email`, `Zalo`, `Messenger`, `Meeting`, `Other`; `occurred_at` not in the future; summary 1–5000 characters; optional `design_version_id` reference for a design discussion. Entries are append-only and staff-only.
- **Internal Note**: 1–5000 characters, append-only, up to three pinned per lead. It is internal knowledge, not a customer-interaction log and not the Admin decision channel.
- **Admin Review**: Pending→Approved/Rejected; request type is Committed due date change or Other (internal decision); decision note is required when rejecting. Approval cannot override MOQ, price or production deadlines; a design commitment change uses the separate authorized MFG-05 action.

### Analytics evidence integration (MFG-11)

Sales outcome and order outcome remain separate. Consultation `ClosedWon`/`ClosedLost`, DesignRequest outcomes and order lifecycle statuses must not be substituted for one another. MFG-11 must not infer causal loss reasons from free-form CRM notes. Existing Sales assignment permissions do not grant access to S47. If a future approved metric attributes historical work to Sales, it uses assignment evidence at the event time rather than today's assignment.

## 6. Key entities (mandatory)

| Entity | Attributes | Relationships |
| --- | --- | --- |
| CustomerAssignment | customer_id, sales_user_id, assigned_by, assigned_at, version, history | One active assignment per customer/open lead; current Sales owner for S28 authorization. |
| Consultation (Lead) | consultation_id, customer_id, `pipeline_stage` (LEAD_IN, ASSIGNED, CONTACTED, DESIGN_CONSULTATION, PROPOSAL_QUOTATION, SAMPLE_CONTRACT, CLOSED_WON, CLOSED_LOST), `customer_model` (BusinessBuyer, Individual, legacy ResellerShop, or null = Unclassified), owner, requirement_summary?, product_interest, estimated_quantity, requested_deadline, contact/requirement fields, design_source, technical_adjustment_required, design_readiness, design_checklist, proposal_milestone, lost_reason/note, stage_entered_at, version, timestamps | One open lead per customer; links MFG-05 designs/requests and MFG-06/07 orders by references only. |
| LeadDesignLink | consultation_id, design_id, `design_scope` (`InScope`/`Dropped`), version/timestamps | MFG-08 commercial-scope relationship to an authoritative MFG-05 Design. |
| StageHistory | consultation_id, from_stage, to_stage, actor/system source, occurred_at, reason/reference | Append-only pipeline history. |
| InteractionLog | interaction_id, consultation_id, type, channel, occurred_at, summary, author, design_version_id? | Staff-only external customer-contact summary; optional reference to MFG-05 version. |
| InternalNote | note_id, consultation_id, text, author, pinned, created_at | Staff-only durable lead knowledge; append-only; max three pinned. |
| AdminReview | review_id, consultation_id, type, requested_value, reason, status, requester, requested_at, decider?, decided_at?, decision_note? | Structured Sales→Sales Admin decision record. |

## 7. Screens involved

| Screen ID | Screen name | Relationship to MFG-08 | Screen Spec file |
| --- | --- | --- | --- |
| S27 | Sales Pipeline (Sales Admin), `/admin/pipeline` | Canonical Admin pipeline (Board/List), Add lead, classification, assignment, CRM and Admin Review surface | `screens/S27-admin-sales-pipeline.md` |
| S28 | My Sales Pipeline (Sales), `/consultant/pipeline` | Same pipeline records scoped to current Sales ownership | `screens/S28-sales-pipeline.md` |
| S54 | Sales Pipeline Case Page, `/admin/pipeline/case/{id}` and `/consultant/pipeline/case/{id}` | One lead or order with CRM Profile, Design, Order and Internal tabs (FR-009) | `screens/S54-sales-case-page.md` |
| S55 | Customer Directory, `/admin/customers` and `/consultant/customers` | Read-only customer list (FR-010) | `screens/S55-customer-directory.md` |
| S56 | Customer Profile, `/admin/customers/{id}` and `/consultant/customers/{id}` | Read-only customer profile (FR-010) | `screens/S56-customer-profile.md` |
| S29 | Design Workspace | MFG-05 integration surface opened from a lead/design; MFG-08 interactions are read-only there | `screens/S29-staff-design-workspace.md` |
| S13 | Notification Panel | Shared persisted notification inbox/deep links | `screens/S13-notifications.md` |

## 8. Success criteria (mandatory)

| SC ID | Criterion | How it is measured |
| --- | --- | --- |
| SC-001 | Assignment/reassignment updates ownership without partial CRM/design-request ownership state. | Verify commit/rollback, stale versions and S27↔S28 visibility. |
| SC-002 | Sales sees only currently assigned leads; Sales Admin sees Dony-wide pipeline; customers receive no staff CRM data. | Verify own/other/unassigned/Customer access and safe 404/403 behavior. |
| SC-003 | Pipeline columns, gates and stage history use canonical `pipeline_stage`. | Verify each gate in section 5.3, backward/skip refusal, Closed Lost reasons and system-only Sample & Contract / Closed Won. |
| SC-004 | Design & Spec Alignment uses authoritative MFG-05 design projection without copying DesignVersion state into MFG-08. | Publish a final design in MFG-05 and verify S27/S28 projection/readiness checks update. |
| SC-005 | Interaction, note and Admin Review histories are auditable and duplicate/stale writes do not lose data. | Verify append-only behavior, idempotency and 409 conflict handling. |
| SC-006 | An order card always sits in the column of its order status (BR-009) and cannot be dragged. | Move an order through each status and check the board and List view. |

## 9. Assumptions

- Staff role and authorization are resolved server-side; optional buyer-organization context is not an authorization tenant.
- Manual interaction summaries do not send messages or imply live chat integration.
- MFG-05 remains authoritative for DesignRequest/Design/DesignVersion and customer feedback/approval; this specification does not redefine those lifecycles.
- MFG-06/MFG-07/MFG-09 remain authoritative for order/payment/contract states; MFG-08 consumes committed events/milestones without changing their business logic.
- MVP priority is Could; the full module is built on the website.

## 10. Open questions

The user resolved the consolidated Sales-domain questions as follows.

| # | Question | Blocking? | Status |
| --- | --- | --- | --- |
| 1 | No first-contact SLA/timer; assignment and interaction history only. | No | Resolved |
| 2 | Unknown-model leads use Unclassified; Admin classifies before assignment or assessment. Customers declare the model on a design request or order. | No | Resolved |
| 3 | Customer-only request creation at S24 and fee acceptance at S26; staff guide or import artwork. | No | Resolved |
| 4 | No commercial overrides. Committed due date change / Other are internal review types; a due-date change requires a separate authorized action. | No | Resolved |
| 5 | Reassign only; no Unassign, backward moves, Archive or deletion. Closed records remain readable/filterable; guarded Admin reopening remains. | No | Resolved |
| 6 | Verified Customer email plus explicit audited Sales Admin confirmation; never automatic name/phone matching. | No | Resolved |
| 7 | The case page suggestion still says "Classify this lead as Business Buyer or Reseller Shop" and Individual leads use the Business Buyer checklist (`docs/build/spec-sync.md` C-03). | No | Open |

## 11. Traceability to DBIZ2

The repository DBIZ2 baseline is [`docs/spec/docs/function-list.md`](../docs/function-list.md), section VIII MFG-08. Each historical function ID below identifies a concrete source-table row and its linked use case/screen reference.

| Spec section | DBIZ2 source | Location |
| --- | --- | --- |
| 1–2 Scope and actors | MFG-08 Function List MFG-08 | `F-SALES-001`–`F-SALES-008`; module-qualified namespace |
| 3 Scenarios | UC-S01, UC-S02, UC-C19 | Updated Sales Pipeline presentation while retaining the eight DBIZ2 function slots |
| 4 Flow | Assignment and consultation lifecycle | S27/S28 canonical pipeline; linked MFG-05/MFG-06 events |
| 5–6 FRs and entities | `F-SALES-001`–`F-SALES-008`; `F-SALES-009`, `F-SALES-010` (DBIZ3 extension) | Function List MFG-08; always use the module-qualified ID; FR-009 and FR-010 are F-SALES-009 and F-SALES-010 |
| 7 Screens | S27, S28, S29, S54, S55, S56, S13 | S27/S28 active CRM including design-service assessment; S54 case page; S55/S56 read-only CRM customer pages; S29 MFG-05 integration |

## Completion checklist

- [x] All eight MFG-08 functions have FR rows and contracts.
- [x] Canonical pipeline, gates, assignment, privacy, interaction history, Internal Notes, Admin Reviews and design-scope boundary are included.
- [x] MFG-qualified function identity is used for cross-module references.
- [x] Closed Won consumes existing deposit-confirmed order state without changing MFG-06 logic.
- [x] DesignVersion state remains authoritative in MFG-05 and is projected, not copied.
- [x] Blocking classification/version integration is resolved; optional actions in section 10 remain disabled.

Template source: DBIZ3 Product Design Package specification template.

DBIZ3, FTU.


## 12. Confirmed integration contract

customer_model is BusinessBuyer, Individual or Unclassified (legacy ResellerShop leads keep their value). A design request or order declares the model; leads without one use Unclassified in Sales-Admin-only triage, with pipeline_stage=LEAD_IN and no owner; they are excluded from the B2B/B2C tabs and S28. Only Admin can classify or reclassify (in Lead In) with expected_version and an Activity event. Classify before assignment or assessment. Add lead picks a registered Customer without an open lead; no automatic name/phone matching; staff design creation requires a linked registered Customer.

MFG-05 section 5.4 owns DesignVersion, final design publication and import records. S25 is the gallery; S26 is request status/fee. Design events are projected, not copied, into S27/S28. Eligible Approved requests automatically follow the current owner without waiting for committed_due_at. Missing commitments are visible to Admin and never treated as overdue. Final designs are published only while the lead is Assigned, Contacted or Design & Spec Alignment (MFG-05 BR-014).

The canonical stage enum is LEAD_IN, ASSIGNED, CONTACTED, DESIGN_CONSULTATION, PROPOSAL_QUOTATION, SAMPLE_CONTRACT, CLOSED_WON, CLOSED_LOST. QUALIFIED is retired; historical stage entries keep it. Unclassified is not a stage. Assignment and affected request ownership changes commit or roll back together. Closed Won consumes the committed deposit-confirmed event idempotently; a later refund remains an order outcome and does not erase the historical sales outcome. The out-of-scope actions listed in section 10 remain disabled; verified-email/manual-confirmation linkage is now resolved.

### Final CRM/design authorization decisions

Verified email and explicit audited Sales Admin confirmation are required to link a prospective lead to a Customer; conflicting links or duplicate open leads are rejected. Name/phone never trigger automatic matching. Unlinked leads remain internal CRM only and cannot create/share Customer-owned designs. Customer alone creates requests at S24 and accepts the current assessed fee/version at S26; staff can guide or import supplied artwork, without acting as requester/fee acceptor. Admin Review cannot override commercial terms or production deadlines. Committed due date change and Other are internal review types; an approved date change still requires the separate Sales Admin operation. No first-contact SLA, Unassign, backward moves, Archive or lead deletion is included; existing reassign and guarded reopen remain.
