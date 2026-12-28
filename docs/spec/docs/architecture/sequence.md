Sequence diagrams synced with the website as of 2026-12-22 (spec-sync step 5; spec sync 2 with the code at `1ae5be3d`, 2026-12-22, Claude (spec sync 2, for Long)). Payment is simulated; business notifications are in-app; Supabase Auth sends account emails, and the project mailbox sends the order-placed and delivery-verified emails (owner decision 2026-12-22). Updated with owner answers 2026-12-22 (C-05).

# UC-G01: View product catalog — SD-01: Browse Product Catalog (Guest)

```mermaid
sequenceDiagram
    actor Guest
    participant ProductUI
    participant ProductController
    participant ProductService
    participant ProductCatalogDatabase

    Guest->>ProductUI: access website
    ProductUI->>ProductController: request product catalog
    ProductController->>ProductService: get product list
    ProductService->>ProductCatalogDatabase: retrieve products
    ProductCatalogDatabase-->>ProductService: product list
    ProductService-->>ProductController: return products
    ProductController-->>ProductUI: send catalog data
    ProductUI-->>Guest: display product catalog
```

# UC-G03: Register account — SD-02: Sign Up

```mermaid
sequenceDiagram
    actor Guest
    participant AuthUI as S04 / verify-email
    participant AuthController
    participant AuthService
    participant SupabaseAuth as Supabase Auth
    participant UserAccountDatabase

    Guest->>AuthUI: enter registration information
    AuthUI->>AuthController: submit registration
    AuthController->>AuthService: register user (10 requests per IP per hour)
    AuthService->>UserAccountDatabase: check normalized email
    alt [email is new]
        AuthService->>UserAccountDatabase: create pending Customer
        AuthService->>SupabaseAuth: create user and send verification email
        SupabaseAuth-->>Guest: email with verification link and 6-digit code
        AuthController-->>AuthUI: HTTP 202 acknowledgement
        AuthUI-->>Guest: display verification next step
        alt [Guest opens the link]
            Guest->>AuthUI: /auth/callback receives the Supabase session
        else [Guest enters the code]
            Guest->>AuthUI: /verify-email with email and 6-digit code
        end
        AuthUI->>AuthController: confirm verification
        AuthController->>UserAccountDatabase: mark Customer verified
        AuthUI-->>Guest: verified, continue to sign in
    else [account Dony created from the Sales pipeline, not yet activated]
        AuthService->>SupabaseAuth: send the activation link to /activate again
        AuthController-->>AuthUI: HTTP 409 ACTIVATION_SENT, typed password not used
        AuthUI-->>Guest: open the emailed link to set a password (S59)
    else [email already registered]
        AuthService-->>AuthController: email in use, no change
        AuthController-->>AuthUI: HTTP 409 EMAIL_IN_USE
        AuthUI-->>Guest: keep entered values, mark Email field, offer sign-in link
    end
```

# UC-G06: Activate account created by Dony — SD-02A: Activate Account

```mermaid
sequenceDiagram
    actor SalesAdmin as Sales Admin
    actor Guest as Invited Customer
    participant PipelineUI as S27 + Add lead
    participant ActivateUI as S59 /activate
    participant AuthService
    participant SupabaseAuth as Supabase Auth
    participant UserAccountDatabase

    SalesAdmin->>PipelineUI: add a lead with customer name and a new email
    PipelineUI->>UserAccountDatabase: create Customer account without password (invited, not verified) and the Lead In
    PipelineUI->>SupabaseAuth: send the invitation email with a link to /activate and a 6-digit code
    SupabaseAuth-->>Guest: activation email
    opt [link lost or email corrected]
        SalesAdmin->>PipelineUI: Resend activation link
        PipelineUI->>SupabaseAuth: send the link again
    end
    alt [Guest opens the link]
        Guest->>ActivateUI: /activate with the link session
    else [Guest enters the code]
        Guest->>ActivateUI: email and 6-digit code
    end
    Guest->>ActivateUI: new password twice (12–128 characters)
    ActivateUI->>AuthService: activate
    AuthService->>UserAccountDatabase: lock the invited, unverified Customer account
    alt [link or code valid and account not yet activated]
        AuthService->>SupabaseAuth: set the password
        AuthService->>UserAccountDatabase: mark the account verified
        AuthService->>SupabaseAuth: sign the link session out
        ActivateUI-->>Guest: open S05 /login?verified=1
    else [invalid, used or expired, or account already active]
        AuthService-->>ActivateUI: HTTP 409 INVALID_TOKEN
        ActivateUI-->>Guest: ask Dony to send a new link
    end
```

A password-recovery request on S06 for an unactivated account sends the activation link instead of a reset email; the response stays generic (MFG-01 US-7, FR-014).

# UC-M01: Log in — SD-03: Log In

```mermaid
sequenceDiagram
    actor Customer
    participant AuthUI as S05
    participant AuthController
    participant AuthService
    participant SupabaseAuth as Supabase Auth
    participant UserAccountDatabase

    Customer->>AuthUI: enter login credentials
    AuthUI->>AuthController: submit login request
    AuthController->>AuthService: authenticate user
    alt [sixth attempt for the account or IP within 15 minutes]
        AuthService-->>AuthController: rate limited
        AuthController-->>AuthUI: HTTP 429
        AuthUI-->>Customer: display rate-limit response, no session
    else [unknown account or wrong password]
        AuthService->>SupabaseAuth: password check fails
        AuthController-->>AuthUI: HTTP 401 generic response
        AuthUI-->>Customer: display generic login failure
    else [correct password, email not verified]
        AuthService->>UserAccountDatabase: read verification state
        AuthController-->>AuthUI: HTTP 403 EMAIL_NOT_VERIFIED
        AuthUI-->>Customer: display alert and Resend verification form
        opt [resend verification requested]
            Customer->>AuthUI: activate Resend verification
            AuthUI->>AuthController: submit resend request
            AuthController->>SupabaseAuth: resend if within 3 per email or IP per hour
            AuthController-->>AuthUI: HTTP 202 generic acknowledgement
        end
    else [verified active account and valid credentials]
        AuthService->>SupabaseAuth: create session
        SupabaseAuth-->>AuthService: session tokens
        AuthController-->>AuthUI: HTTP 200 with HttpOnly secure session cookies
        AuthUI-->>Customer: redirect to allowlisted return_to or home
    end
```

Staff sign in the same way on `/staff/login`; the staff portal then routes each employee to their role workspace (MFG-01 FR-005).

# UC-G02: Search products — SD-04: Search and View Product Detail

```mermaid
sequenceDiagram
    actor Customer
    participant ProductUI
    participant ProductController
    participant ProductService
    participant ProductCatalogDatabase

    Customer->>ProductUI: enter search keyword
    ProductUI->>ProductController: submit query
    ProductController->>ProductService: search product
    ProductService->>ProductCatalogDatabase: retrieve product information
    ProductCatalogDatabase-->>ProductService: search result
    alt [Product not found]
        ProductService-->>ProductController: empty result
        ProductController-->>ProductUI: empty result
        ProductUI-->>Customer: display "No product found"
    else [Product found]
        ProductService-->>ProductController: product list
        ProductController-->>ProductUI: product list
        ProductUI-->>Customer: display product list
        Customer->>ProductUI: select product
        ProductUI->>ProductController: request product detail
        ProductController->>ProductService: get product detail
        ProductService->>ProductCatalogDatabase: retrieve product detail
        ProductCatalogDatabase-->>ProductService: product detail
        ProductService-->>ProductController: return detail
        ProductController-->>ProductUI: send product detail
        ProductUI-->>Customer: display product detail
    end
```

## UC-G02 extension: Product Finder (MFG-04/F-PROD-012, Should)

The Must full-search flow above remains available. Suggestions and paginated results share the matching rules in [MFG-04 sections 5.3–5.4](../../specs/spec-MFG-04.md#53-keyword-matching-model-f-prod-012) and [S14](../../screens/S14-product-catalog.md). No search analytics are introduced.

```mermaid
sequenceDiagram
    actor Buyer as Guest/Member
    participant S14
    participant SearchService
    participant Catalogue
    Buyer->>S14: focus empty field or type query
    S14->>SearchService: settled q and active scope/filters
    SearchService->>SearchService: validate q <=100 and allowlisted constraints
    alt invalid input
        SearchService-->>S14: 400/422, preserve input, no broader search
    else valid input
        SearchService->>Catalogue: current Published/version-eligible candidate data
        Catalogue-->>SearchService: public products under active constraints
        alt trimmed query empty
            SearchService-->>S14: at most 4 featured products
        else keyword entered
            SearchService->>SearchService: normalise and match all query tokens, rank
            SearchService-->>S14: at most 10 matches, total count, stored attribute reasons
            S14-->>Buyer: four visible rows or labelled no-match alternatives
        end
        S14->>S14: discard responses for previous query/filter state
        Buyer->>S14: choose product or full results
        Note over S14,Catalogue: S15 rechecks Published status, full S14 search keeps query/filters
    end
```

# UC-G04 / UC-G05: Dony AI chat — SD-04A: Compare and Ask with Dony AI

```mermaid
sequenceDiagram
    actor Member as Customer
    participant ChatUI as S14 / S15 Dony AI
    participant CatalogAPI as Storefront catalog API
    participant Database
    participant DonyAI as n8n Dony AI workflow

    Member->>ChatUI: open Dony AI
    alt [not signed in]
        ChatUI-->>Member: sign-in prompt, no chat action (401)
    else [signed in]
        Member->>ChatUI: ask, or compare 2-3 products of one garment type
        ChatUI->>CatalogAPI: question, compare set, conversation ID
        CatalogAPI->>Database: load Published product facts and the latest five exchanges
        CatalogAPI->>CatalogAPI: check call budget and concurrency
        CatalogAPI->>DonyAI: question, product facts, recent exchanges, header secret
        DonyAI-->>CatalogAPI: grounded answer, intent and suggested questions
        CatalogAPI->>Database: save the exchange to the account conversation
        CatalogAPI-->>ChatUI: answer with product links and suggestions
        ChatUI-->>Member: display answer
    end
```

Policy questions use approved policy excerpts or a fixed fallback answer; the workflow never changes business records (MFG-04 FR-018..FR-026).

# UC-C01: Design product — SD-05A: Self Design Product

```mermaid
sequenceDiagram
    actor Customer
    participant DesignUI as S20
    participant DesignController
    participant DesignService
    participant CustomerDesignDatabase

    Customer->>DesignUI: place artwork or text, choose options
    DesignUI->>DesignUI: show no-print zones and print-quality warnings
    Customer->>DesignUI: Save or Save and order
    DesignUI->>DesignController: submit design
    DesignController->>DesignService: validate product version, options and placements
    alt [placement inside a no-print zone or invalid input]
        DesignService-->>DesignController: rejected with field errors
        DesignController-->>DesignUI: keep the editor state
        DesignUI-->>Customer: display what to fix
    else [valid]
        DesignService->>CustomerDesignDatabase: save immutable Saved design version
        CustomerDesignDatabase-->>DesignService: saved
        DesignService-->>DesignController: save success
        DesignController-->>DesignUI: saved design ID
        DesignUI-->>Customer: stay in the editor (Save) or open S30 (Save and order)
    end
```

# UC-C04: Request design service — SD-05B: Request Design Service

```mermaid
sequenceDiagram
    actor Customer
    actor SalesAdmin as Sales Admin
    actor Sales as Lead's Sales owner
    participant RequestUI as S24 / S26
    participant StaffUI as S27 / S54
    participant DesignModule as MFG-05
    participant SalesModule as MFG-08
    participant Database

    Customer->>RequestUI: submit S24 with buyer type, phone or Zalo, contact email, requirements
    RequestUI->>DesignModule: create request with Idempotency-Key
    DesignModule->>Database: save Submitted request
    DesignModule->>SalesModule: join the open lead or create a Lead In
    DesignModule->>Database: in-app notification to Sales Admin
    DesignModule-->>RequestUI: request ID, open S26
    SalesAdmin->>StaffUI: classify the lead and assign a Sales owner
    StaffUI->>SalesModule: assign with expected version
    Sales->>StaffUI: agree the design by phone or Zalo, move lead to Contacted, then Design and Spec
    Sales->>StaffUI: assess Simple or Complex, or reject with reason
    StaffUI->>DesignModule: assess with expected version and key
    alt Simple
        DesignModule->>Database: fee 0, request Approved and Assigned to the lead owner
    else Complex
        DesignModule->>Database: FeeProposed with amount and proposal version
        DesignModule->>Database: in-app notification to the Customer
        Customer->>RequestUI: accept the exact fee and proposal version
        RequestUI->>DesignModule: accept with expected version and key
        DesignModule->>Database: request Approved and Assigned
    else Rejected
        DesignModule->>Database: Rejected with reason, notify the Customer in-app
    end
    opt Customer cancels before an order exists
        Customer->>RequestUI: confirm cancellation
        RequestUI->>DesignModule: cancel with expected version and key
        alt Unassigned and no design fee accepted
            DesignModule->>Database: Cancelled, no fee
        else Assigned or fee accepted, no fee due
            DesignModule->>Database: reason recorded, Cancelled at once
        else Fee due
            DesignModule->>Database: reason and fee recorded as paid (simulated), cancellation Paid, in-app notice to Sales Admins
            SalesAdmin->>StaffUI: Confirm payment and cancel (S54 case page)
            StaffUI->>DesignModule: confirm the paid cancellation
            DesignModule->>Database: cancellation Approved, request Cancelled
        end
    end
```

Sales Admin may also assess. Assessment is allowed only from Design and Spec Alignment, and an Unclassified lead cannot be assessed (MFG-05 FR-007, BR-014).

# MFG-05: Publish final design — SD-05C (Could)

```mermaid
sequenceDiagram
    actor Staff as Lead's Sales owner / Sales Admin
    actor Customer as Customer owner
    participant StaffUI as S29
    participant CustomerUI as S25 / S26
    participant Design as MFG-05
    participant Database

    Staff->>StaffUI: Add final design from the case page
    StaffUI->>Design: fabric, colour, print method and side, front image, optional back image, logo and up to 5 files, note
    Design->>Design: check request Assigned or InProgress and lead at Assigned, Contacted or Design and Spec
    alt Gate failed or stale version
        Design-->>StaffUI: reject (409), nothing published
    else Allowed
        Design->>Database: save the final design version, set design and request Delivered
        Design->>Database: in-app notification to the Customer
        Customer->>CustomerUI: open the delivered design and order it
    end
    opt Customer supplied finished artwork
        Staff->>StaffUI: import unchanged customer artwork with its original channel
        Design->>Database: save import with source evidence
        Customer->>CustomerUI: confirm the unchanged import
    end
```

The design is agreed outside the website; there is no shared-version review, approval or reply (MFG-05 FR-017, FR-018, FR-021 retired). S25 is the gallery; S26 owns request status, fee acceptance and cancellation.

# UC-C03: View designs and design requests — SD-06: View Saved Design

```mermaid
sequenceDiagram
    actor Customer
    participant SavedDesignUI
    participant SavedDesignController
    participant SavedDesignService
    participant SavedDesignDatabase

    Customer->>SavedDesignUI: view saved design
    SavedDesignUI->>SavedDesignController: request design
    SavedDesignController->>SavedDesignService: get design
    SavedDesignService->>SavedDesignDatabase: retrieve design
    SavedDesignDatabase-->>SavedDesignService: design data
    SavedDesignService-->>SavedDesignController: return design
    SavedDesignController-->>SavedDesignUI: send design
    SavedDesignUI-->>Customer: display design
```

# UC-C05: Finalize order — SD-07: Create Order

```mermaid
sequenceDiagram
    actor Customer
    participant OrderUI as S30, S31, S33
    participant CheckoutService
    participant BatchModule as MFG-10
    participant Database

    Customer->>OrderUI: enter sizes, buyer and delivery details (prefilled from the latest order)
    opt [total above the product's maximum per order]
        Customer->>OrderUI: Request a quote
        OrderUI->>CheckoutService: quote request with Idempotency-Key
        CheckoutService->>Database: save or reuse the open request for this design, create Lead In if no open lead
        CheckoutService-->>OrderUI: open S58 My quote requests
        Note over CheckoutService,Database: Sales Admin enters one total on S27 / S54, valid 7 days (MFG-08 FR-011)
        Customer->>OrderUI: Order at this price on S58
        OrderUI->>CheckoutService: quote request ID
        CheckoutService->>Database: create a quote with exactly the Dony total, no batch offer
    end
    OrderUI->>CheckoutService: request server-priced quote (within capacity)
    CheckoutService->>Database: validate design, product version and tiers, save 30-minute quote
    Database-->>CheckoutService: immutable quote and price breakdown
    opt [quote eligible for a batch]
        CheckoutService-->>OrderUI: continue to S31
        OrderUI->>BatchModule: needed-by date
        BatchModule-->>OrderUI: Order alone and fitting batch options
        Customer->>OrderUI: choose Order alone, or Join a batch and accept the Batch policy
        OrderUI->>CheckoutService: save the choice on the quote
    end
    CheckoutService-->>OrderUI: S33 quote for explicit review
    Customer->>OrderUI: submit the current quote
    OrderUI->>CheckoutService: create order with Idempotency-Key
    CheckoutService->>CheckoutService: check every uploaded logo reaches 150 dpi (else 422 LOW_RESOLUTION_LOGO)
    CheckoutService->>Database: lock quote, create the order with its own design files and record the digital approval: DigitalDesignApproved, or PendingContract when the sample is skipped
    CheckoutService->>Database: register batch membership if chosen
    CheckoutService->>Database: create Lead In if the Customer has no open lead
    CheckoutService->>Database: timeline event and in-app notifications
    CheckoutService-->>OrderUI: created order, open S35
```

# UC-C09: View/Sign contract — SD-08: View and Sign Digital Contract

```mermaid
sequenceDiagram
    actor Customer
    participant ContractUI as S38 (contract section of S35)
    participant ContractService
    participant Database

    Customer->>ContractUI: open the current Ready contract
    ContractUI->>ContractService: request owned contract version
    ContractService->>Database: verify PendingContract order and approved or skipped sample
    Database-->>ContractService: PDF and hash, totals and deposit terms
    ContractService-->>ContractUI: authorized review model and PDF download
    Customer->>ContractUI: consent, typed full name and password
    ContractUI->>ContractService: request signing code
    ContractService->>Database: issue single-use code bound to contract ID, version and hash (10 minutes)
    Customer->>ContractUI: enter signing code
    ContractUI->>ContractService: sign current version with Idempotency-Key
    ContractService->>Database: lock contract and order, recheck version, hash, name and code
    alt Evidence valid
        ContractService->>Database: save signature evidence, contract Signed, order AwaitingDeposit
        ContractService->>Database: timeline event and in-app notifications
        ContractService-->>ContractUI: signed copy and deposit next action
    else Evidence stale or invalid
        ContractService-->>ContractUI: 409 or 422 error, no signature or order transition
    end
```

This acknowledgement is not a certified digital signature (MFG-09).

# UC-C12: Make payment — SD-09: Pay Deposit, Balance or Service Fee (simulated)

```mermaid
sequenceDiagram
    actor Customer
    actor SalesAdmin as Sales Admin
    participant PaymentUI as S40
    participant PaymentService
    participant Database
    participant StaffUI as S41 / S42

    Customer->>PaymentUI: Start demo payment for DEPOSIT, BALANCE or SERVICE_FEE
    PaymentUI->>PaymentService: order ID, purpose and Idempotency-Key
    PaymentService->>Database: verify payable state and exact amount
    PaymentService->>Database: create or reuse one Pending attempt per order and purpose
    Customer->>PaymentUI: Simulate success or Simulate failure
    PaymentUI->>PaymentService: attempt ID and outcome
    PaymentService->>Database: lock attempt, ignore a repeated outcome
    alt Succeeded DEPOSIT
        PaymentService->>Database: AwaitingDeposit to Confirmed, lead Closed Won
    else Succeeded BALANCE
        PaymentService->>Database: DeliveredAwaitingBalance to Completed
    else Succeeded SERVICE_FEE
        PaymentService->>Database: complete the approved cancellation
    else Failed
        PaymentService->>Database: attempt Failed, order unchanged, retry allowed
    end
    PaymentService->>Database: timeline event and in-app notifications
    PaymentService-->>PaymentUI: purpose, amount, state and next action
    SalesAdmin->>StaffUI: reconcile attempts, record refund outcome when a refund is requested
    StaffUI->>Database: Sales Admin outcome with reason, audited
```

Nothing contacts a bank or VNPay. Staff cannot mark an order paid (MFG-06 BR-003).

# MFG-07: Track, cancel and fulfill order — SD-10

```mermaid
sequenceDiagram
    actor Customer
    actor SalesAdmin as Sales Admin
    participant CustomerUI as S34, S35
    participant StaffUI as S27 List view, S54 Order tab
    participant OrderModule as MFG-06/07 Order
    participant Timer as Order timer (pg_cron, every 5 minutes)
    participant Database

    Customer->>CustomerUI: open own order list or order
    CustomerUI->>OrderModule: order ID and session
    OrderModule->>Database: enforce ownership, load snapshot and timeline
    OrderModule-->>CustomerUI: progress, next step, contract, batch and payment summary
    alt Order from a design-service request or with a sample record (pay-then-confirm)
        Customer->>OrderModule: cancel with reason and the shown fee
        alt Fee due
            OrderModule->>Database: cancellation Paid and SERVICE_FEE payment (simulated), order held, notify Sales Admins in-app
            SalesAdmin->>StaffUI: Confirm payment and cancel
            StaffUI->>OrderModule: confirm the paid cancellation
            OrderModule->>Database: Cancelled, request full refunds of captured payments
        else No fee
            OrderModule->>Database: Cancelled at once
        end
    else Nothing chargeable yet
        Customer->>OrderModule: cancel with reason and expected version
        OrderModule->>Database: lock order, Cancelled
    else Fees owed or payment captured, before InProduction
        Customer->>OrderModule: send cancellation request with reason
        OrderModule->>Database: Pending request, notify Sales Admin in-app
        SalesAdmin->>StaffUI: approve or reject with note
        StaffUI->>OrderModule: decision
        alt Approved with captured deposit
            OrderModule->>Database: Cancelled, request refund minus fees owed
        else Approved without payment and fees owed
            OrderModule->>Database: SERVICE_FEE attempt, Cancelled when paid on S40
        else Approved with nothing owed
            OrderModule->>Database: Cancelled at once
        end
    end
    SalesAdmin->>StaffUI: sample steps, start production, ship, record delivery evidence
    StaffUI->>OrderModule: lifecycle event and expected version
    OrderModule->>Database: validate role, transition and evidence, commit with timeline event
    Customer->>CustomerUI: confirm receipt
    Timer->>Database: auto-confirm receipt 3 days after evidence, overdue and expiry notices
    OrderModule->>Database: in-app notifications for each committed change
```

Sales see their assigned customers' orders read-only. `/admin/orders` and `/admin/orders/{id}` (S36/S37) redirect into the Sales Pipeline.

# MFG-08: Sales Pipeline and CRM — SD-11

```mermaid
sequenceDiagram
    actor Admin as Sales Admin
    actor Sales as Sales
    participant PipelineUI as S27 / S28 / S54
    participant SalesModule as MFG-08 Sales
    participant DesignModule as MFG-05 Design
    participant OrderModule as MFG-06/07 Order & Payment
    participant Database as Database

    opt Add lead
        Admin->>PipelineUI: + Add lead with customer name, email and model
        PipelineUI->>SalesModule: add lead
        SalesModule->>Database: use the Customer account of that email, or create one not yet activated
        SalesModule->>Database: Lead In with contact facts, activation link emailed for a new account (SD-02A)
    end
    Admin->>PipelineUI: classify Lead In and open Assign popup
    PipelineUI->>SalesModule: sales_user_id + expected_version + Idempotency-Key
    SalesModule->>Database: validate active Sales, classified lead and current assignment
    SalesModule->>Database: owner and stage Assigned, history entry
    SalesModule->>DesignModule: move the lead's open design requests to the new owner
    SalesModule->>Database: in-app notification to the Sales owner

    Sales->>PipelineUI: drag card or edit lead on the case page
    PipelineUI->>SalesModule: target stage, lead profile and expected_version
    SalesModule->>Database: validate role and stage gate
    alt Gate failed
        SalesModule-->>PipelineUI: error code, dialog explains what is missing
    else Allowed
        SalesModule->>Database: commit stage and history
        SalesModule-->>PipelineUI: updated board, list and case page
    end

    opt Large-order quote request
        Admin->>PipelineUI: price the quote card (one total in VND)
        PipelineUI->>SalesModule: quote_request_id and total
        SalesModule->>Database: price valid 7 days, earlier prices kept in the quote history
    end

    OrderModule-->>SalesModule: order status change
    SalesModule->>SalesModule: order card stage follows status
    OrderModule-->>SalesModule: AwaitingDeposit to Confirmed
    SalesModule->>Database: lead Closed Won and history entry, unless a design request is still running
```

Stored stages: Lead In, Assigned, Contacted, Design & Spec Alignment, Proposal / Quotation, Sample & Contract, Closed Won, Closed Lost (MFG-08). The board shows seven work columns worked out from each case: Lead, Design, Quotation, Contract & deposit (called Closing until 2026-12-22), Production and delivery, Completed, Lost (MFG-08 §5.5). Design-request assessment and "Add final design" are on the case page S54 for the lead's Sales owner and Sales Admin. The board refreshes every 15 seconds while visible and stops after 5 minutes without activity.

# MFG-10: Batch production — SD-12

```mermaid
sequenceDiagram
    actor Customer
    actor Admin as Sales Admin
    participant Checkout as MFG-06 (S30, S31, S35)
    participant Batch as MFG-10
    participant Contract as MFG-09
    participant Order as MFG-06/07

    Customer->>Checkout: needed-by date on S31
    Checkout->>Batch: list fitting open batches for the batch key
    Batch-->>Checkout: Order alone and batch options with price, progress, T and estimated delivery
    Customer->>Checkout: Join a batch and accept the Batch policy
    Checkout->>Batch: free registration when the order is created (Reserved, Ready when no sample or sample approved)
    Note over Batch: Counted and closed when a batch page or option list is read
    opt Paid order of the same garment, fabric and colour
        Admin->>Batch: Extra orders: add the order to the run if it fits (BR-018)
        Note over Batch,Order: price, contract and due date unchanged, Customer not told
    end
    alt Ready reaches target with minimum orders, or T arrives
        Batch->>Batch: close, move registrations still waiting for a sample to the next batch that fits
        Batch-->>Checkout: S35 and the contract show the official delivery date
        Admin->>Contract: generate contracts for Ready registrations
        Customer->>Contract: sign and pay the deposit within 1 working day of the contract
        Admin->>Batch: Confirm when signed garments and orders reach floor and minimum
        Batch->>Order: unsigned registrations Expired, their orders cancelled
        Admin->>Order: start production for confirmed batch orders and added orders
    else Shortfall at T
        Batch-->>Customer: one in-app notice per member Customer (Shortfall, or Cancelled if Sales Admin cancels)
        Batch-->>Checkout: S35 shows Shortfall text and Order alone instead
        Admin->>Batch: extend once if every needed-by date still fits, or cancel
        Customer->>Checkout: optionally switch to Order alone before a contract exists
    end
```

A Shortfall or Cancelled batch sends each member Customer one in-app notice (spec-sync C-17); Sales are not notified, and added orders are never shown to their Customers. Production never starts automatically.

# MFG-11: Dony analytics, funnel and matching export — SD-13

```mermaid
sequenceDiagram
    actor Admin as Sales Admin
    participant UI as S47
    participant Metrics as Shared authorized metric layer
    participant DB as Authoritative facts and validated events
    participant Results as Protected result snapshots
    participant Worker as Export worker
    participant Assets as Private asset store
    Admin->>UI: Select tab, filters, unit, cohort, observation mode and cutoff
    UI->>Metrics: Typed query with current session
    Metrics->>Metrics: Authorize Sales Admin and validate context
    Metrics->>DB: Read consistent snapshot with evidence coverage
    DB-->>Metrics: Scoped facts, original events and watermark
    Metrics->>Results: Record result, definitions, cutoff and coverage
    Metrics-->>UI: Result ID, business or funnel metrics, waiting detail
    Admin->>UI: Export selected result as CSV or XLSX
    UI->>Metrics: Result ID, dataset, format and idempotency key
    Metrics->>Results: Reauthorize result and queue matching export
    Metrics-->>UI: Export job ID and state
    Worker->>Results: Read original result snapshot, not current filters
    Worker->>Worker: Enforce column allowlist, row cap and formula escaping
    Worker->>Assets: Store private export
    Worker->>Results: Persist success or actionable failure
    Admin->>UI: Poll and download
    UI->>Metrics: Authorized job request
    Metrics-->>UI: Job state#59; successful private URL expires within 10 minutes and before file expiry
```

When the original snapshot cannot be reproduced, export fails explicitly instead of substituting current data. Interaction evidence cannot settle orders; committed timeline events are projected idempotently. MFG-11 5.3 owns resolved authenticated product-entry/intent/order formulas and coverage, 5.7 owns 12-month reporting and result/export lifetimes. Guest views are neither collected nor replayed at login.

# MFG-11: Grounded prompt analysis — SD-13A

```mermaid
sequenceDiagram
    actor Admin as Sales Admin
    participant UI as S47 AI panel
    participant Metrics as Shared authorized metric layer
    participant AI as n8n Analytics Explainer
    participant Results as Protected facts, result snapshots and saved chats
    Admin->>UI: Ask about active result and selected stage
    UI->>Metrics: Prompt and original context result ID
    Metrics->>Results: Recheck role and read the unexpired saved result
    Results-->>Metrics: Original result or unavailable
    Metrics->>AI: Redacted question, recent questions, context and allowed topics
    AI-->>Metrics: Selected topics, typed query plan or clarification
    Metrics->>Metrics: Validate the choice and recheck role before a new query
    alt Ambiguous or unsupported
        Metrics->>Metrics: Prepare clarification or unsupported answer#59; no arbitrary query
    else Supported
        opt Context differs from the open report
            Metrics-->>UI: Proposed periods and filters
            Admin->>UI: Show these figures
            UI->>Metrics: Confirmed plan
            Metrics->>Metrics: Revalidate role, source and plan
            Metrics->>Results: Run the plan as new saved results
            Results-->>Metrics: Aggregate results, definitions, cutoff and coverage
        end
        Metrics->>Metrics: Compute figures and word the answer
    end
    Metrics->>Results: Save the final answer to the account's own chat
    Metrics-->>UI: Answer with source links and saved status
    Admin->>UI: Open Chat history or New chat
    UI->>Metrics: Read own chats
    Metrics->>Results: Fresh authorization#59; load only this account's chats
    Metrics-->>UI: Chosen or latest chat and chat list
    Admin->>UI: Open answer source after filters change
    UI->>Metrics: Original source result ID and stage
    Metrics->>Results: Fresh authorization#59; load original result
    Metrics-->>UI: Original context or explicit snapshot unavailable
```

For unchanged valid context, the open report answers without a confirmation step. Model failure does not disable deterministic charts or exports. The workflow calls an OpenAI chat model with an 18-second timeout, and each Staff instance runs at most 3 requests at a time (MFG-11 I-01, resolved). The model has no database access and receives no metric values. Final answers are saved to the asking Sales Admin's account, with no expiry yet (MFG-11 D-04 and open question 5); proposals and errors are not saved. Losing the session clears the chat from the screen, not from the account. Source results that expire are not silently refreshed.

# MFG-12: System configuration and audit logs — SD-14

```mermaid
sequenceDiagram
    actor SystemAdmin as System Admin
    participant OperationsUI as S49, S50
    participant OperationsModule as System operations module
    participant OperationalDB as Database
    SystemAdmin->>OperationsUI: open configuration or audit logs
    OperationsUI->>OperationsModule: authorized request with filters
    OperationsModule->>OperationalDB: check System Admin role, read redacted audit events or active configuration
    OperationalDB-->>OperationsModule: scoped operational data
    OperationsModule-->>OperationsUI: view model with secret references masked, backup marked not available
    opt Configuration changed
        SystemAdmin->>OperationsModule: allowlisted values, current password and expected version
        alt Wrong password, invalid value or stale version
            OperationsModule-->>OperationsUI: 401, 422 or 409, previous configuration kept
        else Valid
            OperationsModule->>OperationalDB: activate new version atomically and append audit event
            OperationsModule->>OperationalDB: in-app notifications to Sales Admins and System Admins with changed key names only
        end
    end
```

Backup and restore are not offered on the current Supabase plan (MFG-12 FR-003..FR-005 retired).
