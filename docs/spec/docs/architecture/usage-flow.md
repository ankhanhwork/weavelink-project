Synced with the website as of 2026-12-22 (spec-sync step 5; spec sync 2 with the code at `1ae5be3d`, 2026-12-22, Claude (spec sync 2, for Long)). Screen IDs are from the [screen list](../screen-list.md); rules belong to the module specs named on each step.

```mermaid
flowchart TD
    Browse["S01 / S14 / S15: Home, catalog and product detail"] --> Auth{"Signed-in Customer?"}
    Browse -.->|Dony AI chat needs sign-in| Auth
    Auth -->|No| Login["S04 sign-up and email verification / S05 login"]
    Login --> Choice
    Auth -->|Yes| Choice{"Design route"}
    Choice -->|Existing design| Designs["S25: owned orderable designs"]
    Choice -->|Self-design| Editor["S20: place artwork and text; no-print zones checked; Save or Save and order"]
    Editor --> Designs
    Choice -->|Design service| Request["S24: Submitted request; Lead In created if no open lead"]
    Request --> Pipeline["S27 / S54: Sales Admin classifies the lead and assigns Sales"]
    Pipeline --> Contact["Sales agrees the design with the Customer by phone or Zalo; lead Contacted, then Design and Spec"]
    Contact --> Assess{"S54: Sales owner or Sales Admin assesses"}
    Assess -->|Simple: fee 0| ReqApproved["Request Approved and Assigned"]
    Assess -->|Complex| Fee["S26: Customer accepts the exact design fee"]
    Fee --> ReqApproved
    Assess -->|Reject with reason| Rejected["Request Rejected"]
    ReqApproved --> Publish["S29: staff publish the final design"]
    Publish --> Designs
    Request -.->|Cancel while unassigned and no fee accepted: free| ReqCancelled["Request Cancelled"]
    ReqApproved -.->|Cancel after assignment: reason; a fee due is paid, then Sales Admin confirms| ReqCancelled
    Designs --> OrderInput["S30: sizes, buyer and delivery details, prefilled from the latest order"]
    OrderInput --> Capacity{"Above the product's maximum per order?"}
    Capacity -->|"Yes: Request a quote"| QuoteRequest["S27 / S54: Sales Admin prices the request, valid 7 days; S58: Customer chooses Order at this price"]
    QuoteRequest --> Review
    Capacity -->|No| Quote{"Quote eligible for a batch?"}
    Quote -->|Yes| Option["S31: Order alone, or Join a batch after accepting the Batch policy"]
    Quote -->|No| Review["S33: review the 30-minute quote"]
    Option --> Review
    Review -->|Expired or changed| OrderInput
    Review -->|"Submit once; logos checked for print quality"| Persist["Order with its own design files; digital approval recorded at once: DigitalDesignApproved, or PendingContract when the sample is skipped; Lead In if no open lead"]
    Persist --> SampleRule{"Sample required or requested?"}
    SampleRule -->|"No: below 50 garments, not requested"| Contract
    SampleRule -->|"Yes: free from 50 garments, paid if requested below 50"| Sample["S54 Order tab: Sales Admin prepares, ships and records sample delivery"]
    Sample --> SampleDecision{"S35: sample approved?"}
    SampleDecision -->|Not satisfied| Talk["Customer and Dony agree the next step outside the website"]
    Talk --> SampleDecision
    SampleDecision -->|Approve| Contract["PendingContract: Sales Admin generates the contract on S54; batch orders only after the batch closes"]
    Contract --> Sign["S38 in S35: consent, matching name, password and 10-minute signing code"]
    Sign -->|Contract replaced| Contract
    Sign -->|Signed| Deposit["S40: simulated DEPOSIT payment; AwaitingDeposit"]
    Deposit -->|Failed attempt| Deposit
    Deposit -->|Succeeded| Confirmed["Confirmed order; lead Closed Won"]
    Confirmed -->|Batch order, or paid order added to a batch run| Batch["S46: Sales Admin confirms the batch"]
    Confirmed -->|Order alone| Production["S54: Sales Admin starts production; InProduction"]
    Batch --> Production
    Production --> Shipped["S54: carrier and tracking; Shipped; Sales Admin records delivery evidence"]
    Shipped --> Received["S35 Customer confirms receipt, or Sales Admin on the Customer's behalf, or the order timer after 3 days"]
    Received -->|Positive balance| Balance["S40: simulated BALANCE payment"]
    Received -->|Zero balance| Completed["Completed order"]
    Balance -->|Succeeded| Completed
    Persist -.->|Cancel or cancellation request before InProduction| Cancel["S35: Cancelled directly, or after Sales Admin approval with fees kept from the refund or paid as SERVICE_FEE; design-service and sample orders: the Customer pays the fee and Sales Admin confirms"]
```

The diagram shows the complete business path built on the website; [MVP scope](../../../prd.md) owns the release priority of each step. Dashed arrows are optional exits.

- The design service is offline: the design is agreed by phone or Zalo and staff publish one final design; there is no in-website version review or reply (MFG-05 FR-017, FR-018, FR-021 retired). Assessment and "Add final design" are allowed only from the lead stages named in MFG-05 BR-014.
- Every order, design request and large-order quote request belongs to a lead in the Sales Pipeline (MFG-08 BR-012). From Proposal / Quotation onward the lead stage follows the order status, and Closed Won is set only when the deposit is confirmed, unless the lead still has a running design request (MFG-08 BR-009). The board shows seven work columns worked out from each case: Lead, Design, Quotation, Contract & deposit (called Closing until 2026-12-22), Production and delivery, Completed and Lost (MFG-08 §5.5). A Sales Admin can add a lead by customer name and email; a new email gets an account that the person activates on S59.
- An order records the digital approval when it is placed; the Customer approves a digital design only on orders placed before 2026-12-22 (MFG-06 BR-001, BR-002). Logos must reach 150 dpi at their print size (MFG-06 BR-025).
- Above the product's maximum per order there is no automatic price: the Customer sends a quote request, a Sales Admin prices it for 7 days and the Customer orders at exactly that total from S58; such an order never joins a batch (MFG-06 BR-024, MFG-08 FR-011).
- The website has no form to request a changed sample: the Customer talks to Dony, then Sales Admin chooses "Make a new sample" on the case page and the order returns to sample preparation with the same design and price (MFG-06 US-2.6). An order already in the earlier Customer revision cycle returned to `AwaitingDigitalApproval` with a new design, quote and sample cycle on the same order; accepting the replacement quote records the digital approval; the first revision is free (MFG-06 BR-015).
- Batch orders keep a free registration until the batch closes, then sign and pay the deposit within 1 working day of the contract; after close the order page and the contract show the official delivery date; a batch order starts production only after Sales Admin confirms its batch (MFG-10). Members of a Shortfall or Cancelled batch get one in-app notice and can switch to Order alone from S35 before a contract exists.
- On the batch page ("Extra orders") Sales Admin can add an already-deposited order of the same garment, fabric and colour to the batch's run; its price, contract and due date do not change and it starts production only after the batch is Confirmed (MFG-10 FR-009).
- A Customer cancellation of an order from a design-service request or with a sample record is pay-then-confirm: the Customer pays the fee, the order is held, and it is cancelled once a Sales Admin confirms the payment (MFG-06 BR-013).
- Staff order work happens in the Sales Pipeline: List view (S27/S28) and the case page tabs Order, Contract and payment, and Production and delivery (S54). S36/S37 are merged there; `/admin/orders` and `/admin/orders/{id}` only redirect.
- Payment is simulated on S40; nothing contacts a bank or VNPay (MFG-06).

## Analytics usage (Should extension)

```mermaid
flowchart TD
    Admin[Sales Admin] --> Dashboard[S47: Overview or Journey and conversion]
    Facts[Committed lifecycle facts and validated interactions] --> Metric[Shared metric layer]
    Dashboard --> Context[Validate filters, unit, cohort and cutoff]
    Context --> Metric
    Metric --> Result[Result snapshot, definitions and coverage]
    Result --> Charts[Charts and waiting detail]
    Charts --> Record[Reauthorize and open the order on the Sales Pipeline case page S54]
    Result --> Export[Matching private CSV or XLSX export]
    Result --> Prompt[AI panel with current result and stage]
    Prompt --> Plan[Validate typed plan; Apply changed context]
    Plan --> Metric
    Metric --> Answer[Validate explanation against aggregate evidence]
    Answer --> Source[Original result source or explicit unavailable state]
```

Authenticated product-entry, explicit-intent and order identity/formulas belong to MFG-11. Guest browsing produces no analytics events and is never replayed after login. Explicit new design/reorder creates a new intent; reload/edit/requote/payment retry resumes the existing one. A missing link is not a dropout; sample rework, contract preparation, customer signing and payment waits are separate. AI does not change any node of the business flow. Missing tracking displays coverage states instead of artificial zero conversion. An order that skips the sample passes the "Physical sample approved" milestone at its `SampleSkipped` event and keeps counting; accepted cash includes SERVICE_FEE (spec-sync C-13).

Reporting covers the rolling last 12 calendar months. Observed nonprogression is shown without an inactivity-based abandonment rule. AI conversation remains only on the active dashboard page and is cleared on page reload/close/navigation away, logout or access revocation; closing only the panel may preserve it until that page ends.

Unclassified leads are classified by Sales Admin while they are in Lead In; an Unclassified lead cannot be assigned (MFG-08 BR-001). S25 is the gallery; S26 owns request status, fee acceptance and cancellation.
