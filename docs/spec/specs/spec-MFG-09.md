# Spec Document: Contract Management

| Field | Value |
| --- | --- |
| Module ID | `MFG-09` |
| Module name | Contract Management |
| Spec version | v2.3 (spec sync 2 with the code at `1ae5be3d`, 2026-12-22, Claude (spec sync 2, for Long): batch official delivery date in the PDF, View/Download contract buttons, two-step signing labels); owner answers 2026-12-22 (C-03) |
| Author (team member) | Group B |
| Date | 2026-09-26 |
| Status | Final Group B demo specification; client operating approval not claimed |
| Approved by (Client role) | Client approved, 2026-09-30 |
| DBIZ2 source | Function List MFG-09, `F-CONTR-001`–`F-CONTR-009`; UC-C10, UC-C09, UC-C11, UC-C14, UC-C15, UC-C13; screens S43, S44, S45, S39, S38 and S13 |

---

## 1. Purpose and scope (mandatory)

Sales Admins manage versioned templates and generate or regenerate an order contract once the order is `PendingContract`: after the Customer approved the received physical sample, or straight after ordering when the sample was skipped (the digital approval is recorded when the order is placed, MFG-06 BR-001/BR-002). A batch order gets its contract only after its batch closes (MFG-10). Customers review and sign only their own current contract, on their order page. The contract binds the approved digital-design version, physical-sample evidence (when a sample was made), commercial total including design and sample fees, deposit percentage and remaining-balance formula. The system generates PDFs and records an auditable application acknowledgement; it does not claim a certified digital signature. Successful signing atomically advances the order from `PendingContract` to `AwaitingDeposit`. MFG-06 owns order creation and payment; MFG-07 owns fulfillment/cancellation.

MVP priority (see [MVP scope](../../prd.md)): **Must** for generation (S39), Customer review and signing (S38) and their notifications (FR-003, FR-004, FR-005, FR-008, FR-009); **Could** for template selection/administration (S43–S45) and regeneration (FR-001, FR-002, FR-006, FR-007). The full system is built: template picker by language, template administration with a real PDF preview, regeneration, and signing with password re-entry and a one-time code. This acknowledgement is not a certified digital signature.

**Where it happens.** Sales Admin generates the contract on the order's case page in the Sales Pipeline (Order tab) and manages templates at `/admin/contracts` (S43–S45). Assigned Sales may read the contract list and Active templates at `/consultant/contracts` and `/consultant/contracts/templates/{id}` (owner decision 2026-12-12). The Customer reviews, downloads and signs the contract in the Contract section of `/orders/{id}`; there is no separate `/contracts/{id}` page. While the order is `PendingContract` the order page is headed "Review the contract".

## 2. Actors (mandatory)

| Actor | Role in this module | Where it comes from |
| --- | --- | --- |
| Sales Admin | Manages Dony templates/contracts and generates or regenerates unsigned contracts | MFG-09 contract |
| Sales | Reads the contract list and Active templates (read-only) | Owner decision 2026-12-12 |
| Customer | Reviews, downloads and signs own current Ready contract on the order page | MFG-09 contract; UC-C09/UC-C11 |
| System | Renders PDF, validates evidence, transitions order after signing and sends notifications | MFG-09 function contract |
| MFG-06 / MFG-07 | Supplies immutable order snapshots and cancellation events | Module boundaries |

## 3. User scenarios and acceptance criteria (mandatory)

### US-1: Manage templates and generate contract (Must: fixed-template generation; Could: template management)

Sales Admin opens a `PendingContract` order on its case page, chooses the contract language (Tiếng Việt or English) and an Active template in that language (the newest matching template is preselected), and generates a server-rendered PDF from immutable customer/order/address/design/sample/payment-policy snapshots. Generation is not automatic.

1. **Given** no Active template exists in the chosen language, **then** the page says "No active contract template in this language. Publish one in Contracts before generating." **Given** a sample was made but the current sample is not Approved, **then** generation returns 409 `SAMPLE_NOT_APPROVED`. A batch order whose batch has not closed cannot get a contract.
2. **Given** a template is published or edited, **when** a new version is created, **then** prior contract PDFs and hashes remain unchanged.
3. **Given** required snapshot data is unavailable, the template version is not current (409 `VERSION_CONFLICT`) or the PDF cannot be stored, **when** generation runs, **then** it fails without creating a Ready contract.
4. **Given** a template in the editor, **when** Sales Admin edits it, **then** the PDF preview shows the real layout with fixed sample data (SO-MAU-0001) or a chosen order; publish, save version, restore an earlier version (as a new version) and archive are available; an archived template cannot be published or get new versions (409 `TEMPLATE_ARCHIVED`); a duplicate name returns 409 `DUPLICATE_NAME`.
5. **Given** the contract language, **then** the whole PDF (order summary, parties, payment and signatures) follows it, with the national heading and goods table of a formal Vietnamese contract.

### US-2: Review and sign contract (Must)

The Customer signs only the current Ready version for their own `PendingContract` order using explicit consent ("I have read this contract and agree to its terms."), the typed full name of the profile, password re-entry ("Step 1 of 2: Confirm identity"), and a single-use signing code tied to the contract ID/version/hash that expires after 10 minutes ("Step 2 of 2: Sign contract").

1. **Given** all signature evidence is valid and still references the approved sample/design and current order total, **when** signing commits, **then** evidence is stored, the contract becomes Signed and the order advances to `AwaitingDeposit` with the deposit due shown.
2. **Given** consent is missing or the name does not match (422 `SIGNATURE_REQUIRED`, `NAME_MISMATCH`), the contract was replaced (409 `CONTRACT_CHANGED`), the stored PDF does not match its hash (409 `SIGNATURE_MISMATCH`), the password is wrong, or the signing code is missing, expired, used or for another version (422 `CHALLENGE_REQUIRED`; 409 `CHALLENGE_EXPIRED`, `CHALLENGE_USED`), **when** signing is attempted, **then** no signature or order transition commits.
3. **Given** a contract is signed, **when** it is later cancelled through an eligible order cancellation, **then** it is auditably Voided and its signed artifact/evidence is retained.
4. **Given** a Ready or Signed contract, **when** the Customer chooses "View contract" (opens the PDF in a new tab) or "Download contract PDF", **then** an authorized, expiring link to the private PDF opens; another customer's contract returns 404. The order page shows no inline preview; the SHA-256 fingerprint is in a collapsed "Contract fingerprint (SHA-256)" section.

### US-3: Update and notify contract (Could)

Before signing, Sales Admin may generate again (for example with another template or language). The prior Ready version becomes Superseded, and the customer must review/sign the new Ready version.

1. **Given** a Ready contract is regenerated, **when** the new PDF is successfully stored, **then** only then is the prior unsigned version superseded and the customer notified.
2. **Given** a notification fails, **then** contract state remains committed; notifications are in-app only (no email).

### Edge cases

- Same idempotency key and payload replays; changed payload with the same key returns 409.
- Private PDF access requires an authorized expiring link.
- Signed contracts cannot be edited; cancellation voiding is retained in the audit history.
- Staff contract and template reads and actions map database failures to plain errors: 409 `VERSION_CONFLICT` ("Reload the contract before continuing."), 409 `CONTRACT_CONFLICT`, 422 `INVALID_CONTRACT`, otherwise 503 `CONTRACTS_UNAVAILABLE` ("Contracts are temporarily unavailable."); the contract list offers Retry.

## 4. Flows (mandatory)

### 4.1 Usage flow

```mermaid
flowchart LR
  Order[MFG-06 PendingContract, sample approved or skipped] --> Template[Admin selects language and Active template]
  Template --> Render[Render PDF and content hash]
  Render --> Ready[Persist current contract as Ready]
  Ready --> Review[Customer reviews contract]
  Review --> Evidence[Consent, typed name, password re-entry and 10-minute signing code]
  Evidence --> Valid{Evidence and version valid?}
  Valid -->|No| Error[Reject without state change]
  Valid -->|Yes| Signed[Lock contract and save signed evidence]
  Signed --> Payment[Advance order to AwaitingDeposit]
  Payment --> Notice[Notify parties with authorized links]
```

### 4.2 Sequence for the main flow

The canonical contract-generation/signing message flow is [SD-08 in the architecture sequence catalogue](../docs/architecture/sequence.md#uc-c09-viewsign-contract--sd-08-view-and-sign-digital-contract). The website follows that full-system path, with generation on the case page and signing on the Customer's order page.


## 5. Functional requirements (mandatory)

| FR ID | DBIZ2 Subfunction ID | Requirement (system MUST ...) | Actor | Priority |
| --- | --- | --- | --- | --- |
| FR-001 | F-CONTR-001 | List Active templates in the chosen contract language only for Dony `PendingContract` orders whose current physical sample is Approved or whose sample was skipped. | Sales Admin | Could |
| FR-002 | F-CONTR-002 | Preview the rendered PDF of a template version with fixed sample data or a chosen order. | Sales Admin | Could |
| FR-003 | F-CONTR-003 | Fill immutable draft contract from authoritative stored order/customer/address/item/amount/policy snapshots, including approved design/sample references, separate design_fee_vnd and sample_fee_vnd, source_design_request_id, buyer contact, signer position or citizen ID, deposit_percent, deposit_due_vnd and the balance formula. | Sales Admin | Must |
| FR-004 | F-CONTR-004 | Render the separate snapshotted design-fee line and persist PDF/hash as Ready transactionally with idempotency and private asset access. | System | Must |
| FR-005 | F-CONTR-005 | Notify the customer in-app of a Ready contract after commit with a link to the order page. | System | Must |
| FR-006 | F-CONTR-006 | List contracts (status filter, search) and create, save version, restore version, publish and archive versioned single-language templates (Vietnamese or English) with allowlisted placeholders including design_fee_vnd and source_design_request_id; Sales reads Active templates only. | Sales Admin / Sales (read) | Could |
| FR-007 | F-CONTR-007 | Regenerate unsigned `PendingContract` documents from the same approved sample (or skipped sample) and commercial snapshots, preserving fee/deposit terms without manual override, supersede the prior Ready version after storage, and notify; a revised design/sample requires a new approval cycle rather than silent regeneration. | Sales Admin / System | Could |
| FR-008 | F-CONTR-008 | Record consent and matching name against the authenticated Customer session, contract version and hash, after password re-entry and with a single-use signing code that expires after 10 minutes. | Customer | Must |
| FR-009 | F-CONTR-009 | Advance order `PendingContract→AwaitingDeposit` in the same transaction as a successful signature and notify the customer and Dony Sales Admins in-app. | System | Must |

### 5.1 Input / Output contract

| FR ID | Input field | Type | Required | Output field | Type | Notes / validation |
| --- | --- | --- | --- | --- | --- | --- |
| FR-001 | order_id, language (vi or en) | UUID / enum | Yes | Active template IDs, versions, names, language | Array | Sales Admin; PendingContract with Approved or skipped sample |
| FR-002 | template body, language, order_id or `sample` | Text / enum / UUID | Yes | PDF preview | PDF | Allowlist and escape text; no template code execution; unsuitable order 422 `PREVIEW_UNAVAILABLE` |
| FR-003 | order_id, template_id/version, expected order version | UUIDs / integers | Yes | immutable draft and content_hash | Object/hash | Missing snapshot/fee value 422; stale data 409 |
| FR-004 | draft, template version, Idempotency-Key | Object/version/key | Yes | contract_id/version, PDF asset ID, expiring URL | Object | Retry same payload replays |
| FR-005 | Ready contract event | Internal event | Yes | notification ID | UUID | Same transaction; deduplicated |
| FR-006 | filters; action create, save_version, restore_version, publish, archive; template name, body (up to 16000 characters), language, expected version, Idempotency-Key | Values / structured body / integer | Optional by action | contract list or versioned template | Paginated object | Sales Admin; archive blocks new use and preserves past contracts; errors 409 `VERSION_CONFLICT`, `DUPLICATE_NAME`, `TEMPLATE_ARCHIVED`, `ALREADY_PUBLISHED`; 422 `INVALID_TEMPLATE` |
| FR-007 | order/contract/template versions, expected order version, Idempotency-Key | UUIDs/versions/key | Yes | superseded/new Ready references and notice ID | Object | Signed version and fee snapshot immutable |
| FR-008 | contract_id, content_sha256, consent, typed_full_name, signing_challenge, Idempotency-Key; before that the current password to obtain the challenge | Values | Yes | Signed metadata and evidence receipt | Object | Typed name matches account full name after trim/case normalization; challenge bound to contract ID/version/hash, expires in 10 minutes and is single-use |
| FR-009 | committed signing event | Internal event | Yes | notification IDs | UUIDs | Notify both parties in-app |

### 5.2 Business rules

| Rule ID | Rule | Why it exists |
| --- | --- | --- |
| BR-001 | Contract states are Ready→Signed; Ready can become Superseded; Ready/Signed become Voided on order cancellation. Template versions are Draft, Active or Archived. | Keep contract and order lifecycle aligned. |
| BR-002 | Published template versions and signed contracts are immutable. | Preserve the reviewed and signed artifact. |
| BR-003 | Placeholder values come only from authoritative order/customer/address/design/sample/payment-policy snapshots and allowlisted fields, including design_fee_vnd, source_design_request_id, approved_sample_id, deposit_percent and deposit_due_vnd; never current configuration or manual overrides. | Prevent untrusted template execution or commercial drift. |
| BR-004 | Successful signature evidence is application acknowledgement, not a certified digital signature. | State the signature capability accurately. |
| BR-005 | Only a current Ready contract for an owned `PendingContract` order with the same current Approved sample/design (or a skipped sample) can be signed; successful signature alone advances the order to `AwaitingDeposit`. | Prevent signing stale terms or taking a deposit before sample approval. |
| BR-006 | **Party A details (owner decision 2026-12-18).** Party A shows the buyer's own contact phone and email; the recipient's name and phone are on the recipient line. A Business Buyer contract shows the signer's position; an Individual contract shows the full citizen ID in the PDF only, and the stored contract snapshot keeps the last four digits. Contracts for older orders without these details keep the earlier layout. | Name the right contract party without spreading the citizen ID. |
| BR-007 | **Templates by language and buyer type.** A template is written in one language, Vietnamese or English (bilingual templates are archived). Four Active templates exist: Business Buyer and Individual, each in Vietnamese and English. The deposit percentage is 50. | Keep each contract readable and correct for its buyer. |

Contract amounts must match the quote/payment screens using the same VND snapshot. A batch order's contract carries its batch price. When a contract is generated for an order whose batch has closed (batch Signing, Confirmed or Completed; registration Ready or Signed), the PDF adds a block "Batch production terms" ("Điều khoản sản xuất theo đợt") with "Official delivery date: {dd/mm/yyyy}" in the contract language (owner answer C-11; MFG-10). An order added to a batch run by Sales Admin gets no such block. Preserve existing signed policy snapshots, including v4 flexible terms already signed. Show design_fee_vnd and sample_fee_vnd as separate lines outside merchandise subtotal, including 0; use the MFG-06 snapshot and never add another fee. The contract must also show `deposit_due_vnd = floor(contract_total_vnd × deposit_percent / 100)`, `balance_due_vnd = contract_total_vnd − accepted_deposit_vnd − accepted_order_credit_vnd`, and the snapshotted payment rule that the balance is due 7 calendar days from recorded Customer receipt or automatic receipt confirmation (MFG-06 BR-014). `balance_due_at` is set only after Customer receipt or automatic receipt confirmation is recorded and must not be fabricated during pre-delivery contract generation. Snapshot the percentage and payment-policy version. Missing required fee, sample or deposit data blocks generation with 422. The order page displays the same terms before signing. PDF render/storage must succeed before a contract becomes Ready. If cancellation is eligible, the contract becomes Voided with artifact and signature evidence retained.

### Analytics evidence integration (MFG-11)

For MFG-11/F-DA-004, expose committed `contract_ready` and `contract_signed` evidence with exact order, contract version, approved sample/design binding and occurrence time. Ready means the PDF was successfully persisted; notification delivery does not define readiness. Preserve superseded versions and pair each signature with the Ready event of that same version. Analytics separates sample approval→Ready (Dony preparation) from Ready→Signed (customer action). Sales Admin still explicitly generates after sample approval; this integration does not auto-generate contracts. AI receives aggregate timings only, not PDF, typed name, signature, IP or challenge evidence.

## 6. Key entities (mandatory)

| Entity | Attributes (from Input/Output fields) | Relationships |
| --- | --- | --- |
| ContractTemplate | UUID, name, language (vi/en), version, status Draft/Active/Archived, structured body including design-fee and buyer-organization placeholders, restored_from_version?, timestamps | Dony-owned template; published versions are immutable. |
| Contract | UUID, order_id, buyer_type, buyer_organization_snapshot, buyer contact, signer_position?, citizen ID last four digits?, language, approved_design_version, approved_sample_id?, design_fee_vnd, sample_fee_vnd, contract_total_vnd, deposit_percent, deposit_due_vnd, balance_due_vnd, balance_due_rule, payment_policy_version, version, template_version, content_hash, PDF asset UUID, status, ready/signed/voided timestamps, evidence | Belongs to an order and copies its required immutable S30 Business Buyer or Individual snapshot; snapshots the seven-day-after-receipt rule, not an undetermined receipt timestamp; versioned; unsigned prior version may be superseded. |
| SignatureEvidence | signer_id from session, typed_name, consent_text_version, contract_hash, server_timestamp, method `password-reauth+one-time-challenge`, challenge_id, reauthenticated_at, challenge_expires_at | Bound to one contract version/hash; never trusts client-reported identity. |
| SigningChallenge | challenge_id, user_id, contract_id, contract_version, content_sha256, challenge hash, reauthenticated_at, expires_at (10 minutes), used_at? | Single-use; issued after password re-entry. |

## 7. Screens involved

| Screen ID | Screen name | Priority | Screen Spec file |
| --- | --- | --- | --- |
| S43 | Contract list and templates, `/admin/contracts` (Sales read-only: `/consultant/contracts`) | Could | Module screen |
| S44 | Create contract template, `/admin/contracts/templates/new` | Could | Module screen |
| S45 | Edit contract template with PDF preview and version history, `/admin/contracts/templates/{id}/edit` (Sales read-only: `/consultant/contracts/templates/{id}`) | Could | Module screen |
| S39 | Contract generation on the case page Order tab; contract detail `/admin/contracts/{contractId}` | Must | Module screen |
| S38 | Customer contract review/signature: Contract section of `/orders/{id}` | Must | Module screen |
| S13 | Notifications | Must | Shared notification screen |

## 8. Success criteria (mandatory)

| SC ID | Criterion | How it is measured |
| --- | --- | --- |
| SC-001 | Rendered contract total and terms match immutable order snapshots. | Compare PDF hash/content and VND totals with quote/payment screens. |
| SC-002 | Only the customer can sign the current Ready version with the required evidence. | Test ownership, consent, matching name, stale version, wrong password, and signing-code expiry after 10 minutes and reuse. |
| SC-003 | Signed documents remain immutable and notifications are kept in the inbox. | Verify artifact retention, audit evidence and inbox. |
| SC-004 | A generated PDF follows the chosen language and shows the BR-006 party details. | Generate a Business Buyer and an Individual contract in each language and read the PDF. |

## 9. Assumptions

- Sales Admin and customer authorization are resolved server-side.
- PDF assets are private; URLs expire after authorization.
- Generation and Customer signing are Must; template administration and regeneration are Could; all are built. No certified digital-signature claim is made.

## 10. Open questions

| # | Question | Blocking? | Owner | Status |
| --- | --- | --- | --- | --- |
| 1 | Resolved decisions: Group B; course DBIZ 3; approved by Group B; no client approver; course/demo use only; MVP priority Must (generation and signing) / Could (template administration). | No | Group B | Resolved |
| 2 | Legal review of collecting the citizen ID before real use. | No | Group B | Open |

## 11. Traceability to DBIZ2

The repository DBIZ2 baseline is [`docs/spec/docs/function-list.md`](../docs/function-list.md), section IX MFG-09. Each historical function ID below identifies a concrete source-table row and its linked use case/screen reference.

| Spec section | DBIZ2 source | Location |
| --- | --- | --- |
| 1–2 Scope and actors | MFG-09 Function List MFG-09 | `F-CONTR-001`–`F-CONTR-009` |
| 3 Scenarios | UC-C10, UC-C09, UC-C11, UC-C14, UC-C15, UC-C13 | Use-case labels; resolved workflows in this specification |
| 4 Signing flow | Physical sample Approved; PendingContract to AwaitingDeposit | MFG-06/MFG-09 module contract |
| 5–6 FRs and entities | `F-CONTR-001`–`F-CONTR-009` | Function List MFG-09 |
| 7 Screens | S43, S44, S45, S39, S38, S13 | Screen List and module contract |

## Completion checklist

- [x] All nine MFG-09 functions have FR rows and contracts.
- [x] Template versioning, PDF integrity, signature evidence, order transition and notifications are specified.
- [x] Customer/company authorization and immutability rules are recorded.
- [x] Resolved inputs are recorded and no unresolved placeholders remain.
- [x] Traceability identifies function IDs, use cases and screens.

Template source: DBIZ3 Product Design Package specification template.

DBIZ3, FTU.
