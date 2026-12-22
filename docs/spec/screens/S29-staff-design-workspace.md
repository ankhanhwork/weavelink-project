# Screen Spec: S29 Design Workspace

| Field | Value |
|---|---|
| Screen ID | `S29` |
| Screen name | Design Workspace |
| Actor | Lead owner (Sales) / Sales Admin |
| Priority | Could (MVP); released on the website |
| Belongs to module | [MFG-05](../specs/spec-MFG-05.md), [MFG-08](../specs/spec-MFG-08.md) |
| Route | Publish final design: `/consultant/design-workspace/new?lead={consultation_id}[&request_id={id}][&return={case url}]`; existing design: `/consultant/design-workspace/{design_id}[?return=…]`; also `/consultant/design-workspace?lead_id=&request_id=&design_id=` |
| Mockup image | img/S29-01-staff-design-workspace.png |
| Status | Resolved implementation specification; synced with the website 2026-12-22 (offline design service, owner decision 2026-12-20) |


## 1. Purpose

**Shown when:** The lead's Sales owner or a Sales Admin opens "Add final design" or "Open workspace" from the case page (S54, Design tab). Design is agreed with the Customer offline by phone or Zalo; this page only publishes the agreed result (MFG-05 FR-010) or records a technical adjustment or an unchanged customer-provided import (FR-019, FR-020).

**The user leaves this screen when:** They publish (the page says "Taking you back to the case…" and returns to S54) or choose "Back to pipeline". A design or lead outside the user's scope shows "This design or lead is no longer in your scope … Go back to the pipeline."

## 2. Mockup

![S29 screen mockup](img/S29-01-staff-design-workspace.png)

The image is historical; written requirements take precedence.

## 3. Element inventory

### 3.1 Publish final design (`/new`)

| # | Element | Type | Content / data source | Required | Validation |
|---|---|---|---|---|---|
| 1 | Header | Heading | "Sales / Final design", "Design workspace"; note "Agree the design with the customer by phone or Zalo first. Upload only the agreed final version." | Yes | — |
| 2 | Lead and request summary | Facts | Customer type (Business buyer / Individual (B2C) / legacy Reseller shop), company, phone / Zalo, email, best time to contact, quantity, needed by, design fee, committed due; "No linked DesignRequest." when none | Yes | Lead in the user's scope. |
| 3 | Published product | Select | "Choose product" | Yes | "Choose a published product." |
| 4 | Fabric, Fabric colour, Print method, Print side (Front / Back / Both) | Selects | From the product rules | Yes | "Choose the fabric, colour and print method." |
| 5 | Final design files | Uploads | Front image, Back image, Logo / print file ("The logo or artwork the factory prints."), Other final files (optional, up to 5, images or PDF) | Front, back and logo required | "Choose the front image, the back image and the logo file."; "Add at most five other files." |
| 6 | Note (optional) | Textarea | "Anything else the customer should see before ordering." | No | — |
| 7 | Publish final design / Update final design details | Action | Confirm "Publish this as the final design? The customer sees it in My designs." (replace: "… Orders already placed keep the old one.") | Yes | Only when the request is Assigned or InProgress and the lead is in Assigned, Contacted or Design & Spec Alignment (MFG-05 BR-014); the server rejects otherwise. |

### 3.2 Existing design (`/{design_id}`)

| # | Element | Type | Content / data source | Required | Validation |
|---|---|---|---|---|---|
| 8 | Designs | List | Versions with source (Customer-provided, Dony design, Dony technical adjustment) and status (Draft, Approved, Delivered, Cancelled) | Yes | — |
| 9 | Technical adjustment | Form | Adjustment artwork, side, X/Y/Width/Height (mm), change note (1–500); "Save technical adjustment draft", "Share technical adjustment with customer" | No | Customer approves it on `/designs/{id}` (S26). |
| 10 | Import customer-provided design | Form | Artwork image, original channel (Phone, Zalo, Messenger, Meeting, Email, Other), staff note; "Import as customer-provided version" | No | Unchanged artwork only. |
| 11 | Record customer confirmation | Form | Confirmation channel, confirmed at, logged interaction UUID (optional) | No | For an unchanged import (FR-020). |

## 4. States

| State | What the user sees | Trigger |
|---|---|---|
| Loading | "Loading…" | Read pending |
| Out of scope | Message and "Back to pipeline" | 403/404 |
| Published | "Final design published" then return to the case | Publish succeeds |
| Upload failed | "Image upload failed" / "Image validation failed" / "Upload could not start" | Upload error |

## 5. Interactions and navigation

| # | Element | User action | System response | Goes to screen |
|---|---|---|---|---|
| 1 | Publish final design | Confirm | Create the Delivered final design for the Customer (S25 Saved, S26); notify the Customer in the app. | S54 |
| 2 | Share technical adjustment | Activate | The Customer can approve it on `/designs/{id}`. | S29 |
| 3 | Back to pipeline | Activate | Navigate. | S27 / S28 / S54 |

## 6. Screen-level rules

| Rule ID | Rule | Source |
|---|---|---|
| SR-001 | Check access and ownership on the server; never trust submitted customer, role, price, stage or status values. Apply the documented 401/403/404 behavior and field rules. | Project baseline |
| SR-002 | IDs are UUIDs; timestamps are UTC and displayed in Asia/Ho_Chi_Minh; money and quantities are integers. Mutations use expected versions and idempotency keys where specified. | Project baseline |
| SR-003 | Only the lead's current Sales owner or a Sales Admin may act. | MFG-05 FR-010, MFG-08 |
| SR-004 | Orders already placed keep the final design they used. | MFG-06 BR-022 |

### Acceptance scenarios

1. Publishing without front, back or logo file is rejected with the listed message.
2. Publishing when the lead is already at Proposal / Quotation is rejected by the server.
3. After publishing, the Customer sees the design in S25 Saved and "Final design ready" on S26.

## 7. Linked requirements

| FR ID (from the module spec) | What this screen does for it |
|---|---|
| MFG-05/FR-010 | Publish the agreed final design. |
| MFG-05/FR-019, FR-020 | Customer-provided import and confirmation. |
| MFG-05/BR-014 | Stage gate for publication. |

## 8. Responsive and accessibility notes

Support 360px through desktop; below 1024px the summary stacks above the version list. File inputs have visible labels and keyboard access; upload progress and results are announced through aria-live; design previews have text alternatives. Text contrast is at least 4.5:1 (large text 3:1); pointer targets are at least 24px. Confirm Share with customer and disable duplicate submit while pending.

## 9. Open questions

| # | Question | Blocking? | Status |
|---|---|---|---|
| 1 | MFG-05 section 5.4 and S26 define the version lifecycle, feedback and approval. | No | Resolved |

## Completion checklist

- [x] Route, actor, module, priority, and mockup status are identified.
- [x] Narrowed responsibility (design execution only) and removed CRM functions are documented.
- [x] Loading, empty, forbidden, uploading, error, retry, success, and conflict states are documented.
- [x] Navigation and acceptance scenarios are explicit.
- [x] MFG-05 version contracts and S26 feedback/approval are integrated.


## 10. Integrated version and reply contract

MFG-05 section 5.4 is authoritative. Imported originals retain source evidence without being relabelled as a customer's authored version; reference attachments are not automatically promoted to versions. An unchanged import is Saved/orderable only after exact customer-source confirmation. Dony changes remain ProofDelivered/non-orderable until the customer approves in S26. A newer Draft does not replace the current accepted/shared version until explicitly shared or confirmed. Staff cannot approve a changed version.

The current owner or Sales Admin may append a customer-visible reply to a selected shared design_version_id (1–5000 trimmed characters; up to three scanned PNG/JPEG/WebP attachments, 10 MiB each), using expected_version and Idempotency-Key. S26 shows the same immutable reply; a reply alone does not change design, request, fee or approval state. Customer APIs never receive private Draft versions, internal CRM interactions or notes. Existing DesignRequest cancellation restrictions still apply while the request remains InProgress through review.

Creation mode requires a linked registered Customer and a classified lead; a prospective/unclassified lead cannot create an owned design. MFG-05/F-DES-019 imports unchanged files; F-DES-020 records source evidence; F-DES-021 records staff replies. F-DES-010 covers upload/share and technical versions.
