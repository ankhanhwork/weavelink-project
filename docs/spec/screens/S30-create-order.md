# Screen Spec: S30 Create Order

| Field | Value |
|---|---|
| Screen ID | `S30` |
| Screen name | Create Order |
| Actor | Customer owner |
| Priority | Must (MVP) |
| Belongs to module | [MFG-06](../specs/spec-MFG-06.md) |
| Route | `/orders/new?design_id={id}` |
| Mockup image | `img/S30-01-create-order.png` |
| Status | Resolved implementation specification |


## Owner decision 2026-12-20: design service agreed outside the website

Where this section differs from the text below, this section applies.

- "Your design" shows the front, back and logo files saved with this order (each replaceable) and prefilled fabric, fabric colour, print method and print side (Front, Back, Both) the Customer may change. "Choose another design" returns to My designs.
- Editing a design later does not change a placed order. "Your quote" stays visible while the form scrolls on wide screens.

## 1. Purpose

**Shown when:** The customer enters exact recipient name, phone and full delivery address (address line, ward and province), chooses positive integer quantities by supported size, confirms whether this order is for a Business Buyer, Reseller Shop or Individual (B2C) buyer, and requests a server-priced quote for an owned eligible design. These are Dony's only customer purchasing models; each requires legal name (full name for an Individual), billing address and, except for an Individual, tax ID as commercial snapshots, not tenant or authorization data. The server enforces product MOQ and max_units_per_order and revalidates the saved design against every selected size. All identifiers and permissions come from the server session; recoverable failures preserve entered values.

**The user leaves this screen when:** An authorized action in section 5 succeeds, the user follows a role-allowed global route, or they return to the validated originating route.

## 2. Mockup

![S30 updated create-order mockup](img/S30-01-create-order.png)

This updated illustrative mockup includes the required delivery fields and business details. The banner labels its sample data and all contact details as fictional. MVP does not show merge controls; merge becomes available only after MFG-10 activation. Written validation and server-calculated quote rules below remain authoritative.

### Mockup deviations

- Hide the header “Request design service” action in MVP; S24 is post-MVP.

## 3. Element inventory

| # | Element | Type | Content / data source | Required | Validation |
|---|---|---|---|---|---|
| 1 | Screen heading | Heading | Create Order | Yes | Static route title. |
| 2 | Route | Navigation target | /orders/new?design_id={id} | Yes | Access checked on server. |
| 3 | design_id | Field / control | UUID, required | As specified | Customer-owned current Saved self-design/confirmed unchanged import or approved Delivered consultant design under MFG-05 section 5.4; Draft, ProofDelivered and Superseded versions are not orderable. |
| 4 | design_version / product_version | Field / control | UUID/version, required | As specified | Must match current product rule; changed rules require explicit review. |
| 5 | quantity_by_size | Field / control | object map, required | As specified | Supported size keys; each value positive integer; aggregate quantity must be at least product MOQ and at most 10000; MVP seed MOQ is 10 across all sizes. |
| 6 | recipient_name | Field / control | string, required | As specified | Trimmed, 1..100 characters. |
| 7 | phone | Field / control | string, required | As specified | 8..15 digits, optional leading +. |
| 8 | address_line | Field / control | string, required | As specified | Trimmed, 1..250 characters. |
| 9 | ward | Field / control | string, required | As specified | Trimmed, 1..100 characters. |
| 10 | province | Field / control | string, required | As specified | Trimmed, 1..100 characters. |
| 11 | country | Field / control | enum, required | As specified | Exactly VN. |
| 12 | buyer_type | Required order-purpose selector | Business Buyer, Reseller Shop or Individual (B2C) | Yes; no default | Business Buyer means company uniforms/garments for its staff; Reseller Shop commissions its own designs/specifications for Dony to manufacture for resale; Individual is a B2C person ordering a small batch from 10 garments (Owner decision 2026-12-16). None means buying Dony ready-made stock; none is a system role or tenant boundary. Individual gives full name and address; tax ID is optional. |
| 13 | buyer_legal_name / buyer_tax_id / billing_address | Required business-detail fields | Required for both buyer types | Yes | Trimmed strings; legal name 1..200, tax ID 1..50, billing address 1..250. Values are snapshotted to quote/order/contract; no tax-registry verification is claimed. |
| 14 | client customer_id/buyer_organization_id/unit_price/total | Prohibited client authority | Server-derived | Yes | Resolve Customer session; never trust client organization ID, unit price or total. The organization is descriptive commercial data, not tenant authority. |
| 15 | expected_version / Idempotency-Key | Version / UUID | Required for mutation | Yes | Reject stale state; financially significant order create is idempotent. |
| 16 | capacity | Server-derived integer | Product max_units_per_order | Yes | Reject quote if aggregate quantity exceeds capacity with 422 CAPACITY_EXCEEDED. |
| 17 | Get quote | Action | Server applies volume tier to aggregate quantity and per-garment option surcharges, then adds shipping/tax/design-fee lines; no order is created yet. | Available when authorized | Destination: S33 |
| 18 | Select merge | Post-MVP action | Continue to explicit opt-in/terms after MFG-10 activation. | Post-MVP only | Destination: S31; omit from MVP UI and API input. |
| 19 | Select design | Action | Return to owned designs. | Available when authorized | Destination: S25 |

## 4. States

**Loading, access, errors and retry:** Show a labelled Loading state while reads resolve. A missing or inaccessible route returns a safe 401/403/404 without disclosing protected records. Error states show the API code, message, field_errors and request_id while preserving safe input. Retry transient reads; retry a mutation only with the original idempotency key and identical payload. Preserve safe user input after recoverable failures.

| State | What the user sees | Trigger |
|---|---|---|
| Empty | Require a saved design and valid quantity by size; retain buyer organization fields and show missing prerequisites. | Screen has no eligible or matching record |
| Success | Save quote with buyer-type/organization snapshots and size quantities; route to quote summary. | Valid action commits |
| Conflict | Price, product rule, or design version changed: retain the size mix, re-quote, and require customer confirmation. | Stale version, duplicate or invalid lifecycle transition |
## 5. Interactions and navigation

| # | Element | User action | System response | Goes to screen |
|---|---|---|---|---|
| 1 | Get quote | Activate | Server computes amounts for design/options/quantities/address; no order created yet. | S33 |
| 2 | Select merge | Post-MVP only | Available after MFG-10 activation; not rendered in MVP. | S31 |
| 3 | Select design | Activate | Return to owned designs. | S25 |

Portal: Customer owner. Route: /orders/new?design_id={id}. Back preserves the originating route and filters. 

## 6. Screen-level rules

| Rule ID | Rule | Source |
|---|---|---|
| SR-001 | Check access and ownership on the server; never trust submitted customer, company, role, price, stage or provider status. Apply the documented 401/403/404 behavior and field rules. | Project baseline |
| SR-002 | IDs are UUIDs; timestamps are UTC and displayed in Asia/Ho_Chi_Minh; money and quantities are integers. Mutations use expected versions and idempotency keys where specified. | Project baseline |
| SR-003 | Apply the owning module's lifecycle and validation rules; preserve immutable submitted snapshots and design versions. | Project baseline |
| SR-004 | Use documented project assumptions; do not invent factual company, author, client-approval or course identifiers. | Project baseline |

### Acceptance scenarios

1. Exact VN address, required Business Buyer/Reseller Shop snapshot, supported size map with aggregate quantity from MOQ through 10000, and owned eligible design pass quote creation.
2. Client-supplied customer/company/price/total is ignored or rejected; invalid phone/address/quantity returns field errors.

## 7. Linked requirements

| FR ID (from the module spec) | What this screen does for it |
|---|---|
| MFG-06/F-PAY-001 | **Finalize Order** — Render checkout for the customer's eligible design and Published Dony configurable product base. |
| MFG-06/F-PAY-002 | **Finalize Order** — Request the server quote from the entered quantities, address and buyer details; the order itself is created on S33 (F-PAY-003). |


## 8. Responsive and accessibility notes

Support 360px through desktop; stack columns and use labelled horizontal-scroll tables on narrow screens. Controls are keyboard-operable with visible focus, logical headings, associated form labels, and aria-live status/error announcements. Text contrast is at least 4.5:1 (large text 3:1); pointer targets are at least 24px. Preserve user-entered data after recoverable failures. Confirm destructive actions, disable duplicate submit while pending, and enforce idempotency on the server.

## 9. Open questions

| # | Question | Blocking? | Status |
|---|---|---|---|
| 1 | No unresolved screen behavior questions remain; routes, fields, permissions, and defaults are resolved in this specification and its linked module requirements. | No | Resolved |


## Owner decision 2026-11-23 — catalogue restructure

Applies MFG-04 section 5.6; where this differs from text above, this section applies.

- Quantity limits follow MFG-04 5.6.2 (MOQ 10, maximum 499 per order unless Staff set other per-product values); above the maximum the form offers "Contact Dony for a quote" instead of submitting.
- The server re-checks material–colour mapping and the four print conditions before creating a quote; a quantity outside a method's recommended range is a warning only.

## Completion checklist

- [x] Route, actor, module, priority, and mockup status are identified.
- [x] Element fields, actions, validation, and data ownership are documented.
- [x] Loading, empty, forbidden, error, retry, success, and conflict states are documented.
- [x] Navigation and acceptance scenarios are explicit.
- [x] Responsive and accessibility requirements are documented in this screen.
- [x] No unresolved screen-level decisions remain.

## Owner decisions 2026-12-16

- Order type is prefilled from the Customer's latest order, else latest design request; the Customer may change it.
- Below 50 garments, an optional **Make a physical sample first** checkbox adds a sample fee of one garment at the 10–49 price to the quote. From 50 garments the sample is required and free. See MFG-06 "Owner decisions 2026-12-16".

## Owner decisions 2026-12-17 (MFG-10 v5.0 Batch)

- For 10–299 garments on a batch-enabled product, S30 shows **Order alone** and **Join a batch**. Each batch option shows the batch price, the order-alone price, "Ready / Waiting for sample / Target", the closing date and an estimated delivery date; with no fitting batch it offers **Start a new batch**.
- The Customer enters a needed-by date; batches whose estimated delivery is later are not offered.
- Joining is a free registration; the contract and deposit follow after the batch closes (MFG-10 US-3).
- The sample checkbox follows the MFG-06 rules of 2026-12-20 (required and free from 50 garments for every buyer type; below that optional, fee 2 × the 10–49 price added to the contract total).

## Owner decisions 2026-12-18 — order form

Where these differ from the text above, they apply. The sample-revision form (an order already exists) asks for nothing: it shows the stored order details read-only.

- **Order of sections:** design, who the order is for, sizes and quantities, contract details, contact, delivery.
- **Delivery is in Vietnam only.** There is no country field; the server still receives and checks `VN`.

| Field | Type and limits | Company or organization | Individual |
|---|---|---|---|
| buyer_type | Business Buyer or Individual | Required | Required |
| quantity_by_size | Whole numbers; total from the product minimum to its maximum | Required | Required |
| buyer_legal_name | 1–200 characters | Required: exact legal name, printed in the contract | Required: full name as on the citizen ID |
| buyer_tax_id | 1–50 characters | Required | Not asked |
| billing_address | Province, ward and street, entered like the delivery address, or "same as delivery"; stored as one text of 1–250 characters | Required (not ticked by default) | Required ("same" ticked by default) |
| signer name | The account's full name, read-only | Shown | — |
| signer_position | 1–100 characters | Required | Not asked |
| contact_phone | 8–15 digits, optional leading +; spaces, dots, dashes and brackets are removed | Required | Required |
| contact_email | Email, up to 254 characters | Required, prefilled from the account | Same |
| province, ward | Chosen from the list of 34 provinces and 3,321 communes; search works without accents | Required | Required |
| address_line | 1–250 characters | Required | Required |
| recipient_name, phone | 1–100 characters; phone as above | Asked only when "I will receive the goods" is unticked | Same |

- Changing the buyer type clears the contract details of the other type and keeps quantities, contact and delivery.
- "Get quote" stays available; pressing it with a problem marks each field and moves to the first one.
- Details from the latest order are prefilled. An older province or ward that is not in the list is left blank for the Customer to choose.
- The citizen ID is not asked here; see S33.
