# Screen Spec: S24 Design Service Request

| Field | Value |
|---|---|
| Screen ID | `S24` |
| Screen name | Design Service Request |
| Actor | Customer owner |
| Priority | Could (MVP); released on the website |
| Belongs to module | [MFG-05](../specs/spec-MFG-05.md) |
| Route | `/design-requests/new?product_id={id}` |
| Mockup image | img/S24-01-design-service-request.png |
| Status | Resolved implementation specification; synced with the website 2026-12-22 (owner decision 2026-12-20 on the offline design service merged into the body) |


## 1. Purpose

**Shown when:** A signed-in Customer chooses "Request design service" on S15 (guests go to S05 first). The Customer asks Dony to design from scratch or rework existing artwork. The design itself is agreed offline by phone or Zalo with the lead's Sales owner; Dony then publishes the final design to the Customer (S29). No payment is taken here (MFG-05 FR-005, FR-006).

**The user leaves this screen when:** The request is submitted ("Request sent!" with "View my request" → S26), or they cancel back to the product.

## 2. Mockup

![S24 screen mockup](img/S24-01-design-service-request.png)

The image is historical; written requirements take precedence.

## 3. Element inventory

| # | Element | Type | Content / data source | Required | Validation |
|---|---|---|---|---|---|
| 1 | Heading | Heading | Breadcrumb "Catalog › Product › Request a design"; "Request a design"; "Share your ideas and let our design team turn them into a production-ready design." | Yes | — |
| 2 | Product | Summary with "Change" | Published product from `product_id` | Yes | Published product only. |
| 3 | Ordering for | Radio | "My company (uniforms for staff)" (`BusinessBuyer`) or "Myself (individual, B2C)" (`Individual`) | Yes | Sets the lead's customer type (MFG-08 BR-001). |
| 4 | Company name (optional) | Text | Company | No | Trimmed. |
| 5 | Requirements | Textarea | "Describe your design idea, style, colours, logo placement or inspiration…" | Yes | Trimmed, bounded length. |
| 6 | Reference images | Upload | 0–5 PNG/JPEG/WebP, ≤ 10 MiB each | No | MIME checked; "Reference images stay references; they never become an approved design automatically." |
| 7 | Phone or Zalo number | Text | "Our staff contact you on this number to discuss the design." | Yes | Valid phone. |
| 8 | Email | Email | "Our staff may write to you here about this request. Your order form is pre-filled with it." | Yes | Valid email (MFG-05 FR-006). |
| 9 | Expected quantity (optional) | Number | "An estimate is enough. You set sizes and exact quantities when you order." | No | Positive integer. |
| 10 | Best time to contact you | Select | Anytime or a time window | No | — |
| 11 | Requested deadline | Date | "Must be at least 3 calendar days ahead. Not guaranteed." | No | ≥ today + 3 days. |
| 12 | How it works / Important notes | Text | Submit your request → We contact you → Get your final design → Order when ready; "A design fee, if any, applies only after you confirm it."; "A Complex design has a separate fee you accept first. It is collected only with your first production order."; "Changes are discussed directly with our staff, not on this website." | Yes | Static. |
| 13 | Submit request / Cancel | Actions | "Submitting…"; Cancel asks "Discard this unsubmitted request?" | Yes | Idempotency key. |

## 4. States

| State | What the user sees | Trigger |
|---|---|---|
| Loading | "Loading product…" | Opening |
| Submitted | "Request sent!" "Dony will contact you at {phone}" and "View my request" | 201 |
| Upload failed | "Reference upload failed. Retry submission; your requirements are preserved." | Upload error |
| Error | "Request could not be submitted." with field errors | 422 / 409 |

## 5. Interactions and navigation

| # | Element | User action | System response | Goes to screen |
|---|---|---|---|---|
| 1 | Submit request | Activate | Create a Submitted request; the first request of a customer without an open lead creates a Lead In (MFG-08 BR-012); staff get an in-app notification. | S24 success → S26 |
| 2 | Cancel | Confirm | Discard. | S15 |

## 6. Screen-level rules

| Rule ID | Rule | Source |
|---|---|---|
| SR-001 | Check access and ownership on the server; never trust submitted customer, role, price, stage or status values. Apply the documented 401/403/404 behavior and field rules. | Project baseline |
| SR-002 | IDs are UUIDs; timestamps are UTC and displayed in Asia/Ho_Chi_Minh; money and quantities are integers. Mutations use expected versions and idempotency keys where specified. | Project baseline |
| SR-003 | No fee or payment on this page; a Complex fee is accepted on S26 and collected with the first production order. | MFG-05 BR-004 |

### Acceptance scenarios

1. Submitting without phone, email or requirements returns field errors and keeps the input.
2. A valid request is Submitted, shows "Request sent!" and appears in S25 Requested.
3. A sixth reference image or a file over 10 MiB is refused.

## 7. Linked requirements

| FR ID (from the module spec) | What this screen does for it |
|---|---|
| MFG-05/FR-005, FR-006 | Request form and Submitted request. |
| MFG-08/BR-012 | First request creates a Lead In. |

## 8. Responsive and accessibility notes

Support 360px through desktop; stack columns and use labelled horizontal-scroll tables on narrow screens. Controls are keyboard-operable with visible focus, logical headings, associated form labels, and aria-live status/error announcements. Text contrast is at least 4.5:1 (large text 3:1); pointer targets are at least 24px. Preserve user-entered data after recoverable failures. Confirm destructive actions, disable duplicate submit while pending, and enforce idempotency on the server.

## 9. Open questions

| # | Question | Blocking? | Status |
|---|---|---|---|
| 1 | No unresolved screen behavior questions remain; routes, fields, permissions, and defaults are resolved in this specification and its linked module requirements. | No | Resolved |

## Completion checklist

- [x] Route, actor, module, priority, and mockup status are identified.
- [x] Element fields, actions, validation, and data ownership are documented.
- [x] Loading, empty, forbidden, error, retry, success, and conflict states are documented.
- [x] Navigation and acceptance scenarios are explicit.
- [x] Responsive and accessibility requirements are documented in this screen.
- [x] No unresolved screen-level decisions remain.


## 9a. Buyer declaration (owner decision 2026-12-16)

The form requires **Ordering for**: my company (Business Buyer), my shop (Reseller Shop) or myself (Individual, B2C). An unclassified lead takes the declared model; Sales Admin may reclassify it on S27.

## 10. Customer-model service boundary

Business Buyers may request creative Dony design support. Reseller Shops submit their own artwork/specifications for production validation or larger rebuilding/rework; full creative design from scratch is not offered. Ordinary technical adjustments use S29 without a DesignRequest. Unknown-model submissions remain Submitted in Admin-only Unclassified lead triage; Sales Admin must classify before service assessment or assignment. Existing optional reference attachments and requirements/MIME/deadline validation remain unchanged; the submission never creates a fee or assignment.
