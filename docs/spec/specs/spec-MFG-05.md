# Spec Document: Product Design

| Field | Value |
| --- | --- |
| Module ID | `MFG-05` |
| Module name | Product Design |
| Spec version | v1.8 (v1.7: design tool synced with the website 2026-12-22; v1.8: spec sync 2, 2026-12-22, Claude for Long: pay-then-confirm request cancellation, accepted fee ends free cancellation, Sales owner sets the due date, print boundary, file check before ordering, 3D models for every style); owner answers 2026-12-22 (C-03, C-05, C-08, C-36, C-37, C-38, C-39) |
| Author (team member) | Group B |
| Date | 2026-09-27 |
| Status | Final Group B demo specification; client operating approval not claimed |
| Approved by (Client role) | Client approved, 2026-09-30 |
| DBIZ2 source | Repository baseline [`function-list.md` §V MFG-05](../docs/function-list.md): `F-DES-001` .. `F-DES-011`; `UC-C02` .. `UC-C04`, `UC-S03`; S15, S20, S24, S25, S27, S28, S29, S30, S13; DBIZ3 collaboration extension S26. |

---

## 1. Purpose and scope (mandatory)

Customers configure, preview and save versioned made-to-order garment designs and may request Dony design assistance with assessment-based pricing. For a Business Buyer, the design commonly represents uniforms or garments for internal use; for an Individual buyer, garments for personal use. Both may supply their own artwork or ask Dony to design. Dony does not supply ready-made resale inventory. MVP priority (see [MVP scope](../../prd.md)): self-design/upload/preview/save is Must; background removal, vector logo, crop and erase, multi-angle mockups and AI virtual try-on are Should; assessed design service and staff design collaboration are Could.

**In scope:** background removal with reversible review, by automatic AI, a description, painting or a solid colour; turning a logo into a vector (SVG); cropping and erasing artwork by hand; multi-angle mockups (3D model for selected styles, calibrated photos otherwise) and an approval PDF; session-only AI virtual try-on; validate product options/assets, the garment outline and no-print zones; save immutable design versions; list owned designs; create/cancel requests; assess complexity and accept deferred fees; assign via MFG-08; publish the agreed final design (design service), import unchanged customer sources, and notify authorized participants.

**Design service is agreed outside the website (owner decision 2026-12-19/20).** Submit request → the lead's Sales owner or a Sales Admin assesses (Simple, fee 0; or Complex, proposed fee the Customer accepts) → the request follows the lead's Sales owner → Sales and the Customer agree the design by phone or Zalo → Sales or Sales Admin publishes one final design → the request and design become Delivered and the design is orderable. In-website draft sharing, customer revision feedback, staff replies and owner approval are retired; existing records are kept.

**Polo sleeve printing and collar/cuff colours** (official features; Dony confirmed them, with the 3D models and printing close to the hem, as reported by the owner on 2026-12-22, C-08): Left sleeve / Right sleeve tabs and collar/cuff colours chosen from the fabric colours. They are stored in the design configuration only, not in `design_placements`, so sleeve prints are not priced separately. The 150 dpi logo check covers sleeve logos (MFG-06 BR-025), and the order keeps a left and a right sleeve image drawn from the 3D model (MFG-06 BR-022).

**Out of scope:** payment callback processing is MFG-06; product-rule authoring is MFG-04; order creation is MFG-06.

## 2. Actors (mandatory)

| Actor | Role in this module | Where it comes from |
| --- | --- | --- |
| Customer | Creates own designs/requests and views own results | MFG-05 resolved contract; UC-C01/UC-C03/UC-C04 |
| Sales | As the lead's owner: assesses the request (from Design & Spec Alignment), agrees the design with the Customer outside the website and publishes the final design | MFG-05 role boundary |
| Sales Admin | Assesses complexity, proposes fees/rejects, assigns leads, sets committed due date, may publish the final design | MFG-05 role boundary |
| System | Creates in-app notifications for request and delivery events | MFG-05 function contract |

## 3. User scenarios and acceptance criteria (mandatory)

### US-1 (Must): Design product

Customer configures product-supported colour, material and print method, then edits artwork on the existing 2D front/back garment canvas. Size is deliberately not part of a design; the Customer selects one or more sizes and quantities later on S30. Each supported side has its own printable area; the customer may upload up to five safe PNG/JPEG/WebP assets (10 MiB each), place and resize each asset using X/Y/width/height in millimetres relative to that area's top-left, and preview/save the configuration. Every placement must fit wholly inside its selected printable area and, when the product version stores a "Print boundary" outline for that side (MFG-04 BR-007), inside that outline ("The artwork must stay on the garment."; BR-016). At S30, all selected order sizes must support the design and printable-area geometry; if size-specific product rules make any placed asset invalid, reject the quote with 422 and require an adjusted/new design before order submission. Saving creates an immutable Saved version; edits create a new version and never overwrite an ordered snapshot. Incompatible or stale rules return actionable 422/409 and persist nothing. Only Saved/Delivered versions are orderable. Artwork that touches a no-print zone (buttons, zips, pockets drawn in S19, else the style's built-in zones) is rejected at Design, Save and ordering for new designs; already approved versions keep their geometry. When a design saved on an earlier product version is reopened, each placement keeps its distance from the garment's centre line if the print-area width changed.

**Acceptance criteria (S20 editor)**

1. **Given** the editor, **when** the Text tool is used, **then** the text is drawn to a transparent PNG in the browser and placed like an uploaded artwork; it counts toward the five-artwork limit and cannot be retyped after the design is saved and reopened.
2. **Given** a placed artwork, **when** the Customer drags or resizes it into a no-print zone, **then** it stays at its last allowed place; arrow keys move it 1 mm (Shift: 10 mm) and never past the print area.
3. **Given** Quick placement, **when** a preset (for example Centre chest) is chosen, **then** the artwork moves there and may keep its size; if that spot lands on a no-print zone (pocket, placket), the artwork moves up or down in the same column in 10 mm steps to the nearest height that is free and inside the print area; when no height is free it stays where it was and the no-print message is shown. Each artwork can be locked, and Mockups opens with every artwork locked.
4. **Given** an image whose pixels give under 150 dpi at its print size, **when** it is placed, **then** the editor shows the resolution in dpi and a low-resolution warning with a "Turn into a vector logo" button (US-9), but allows saving; ordering stops at the file check until an uploaded logo reaches 150 dpi (AC 5).
5. **Given** Save, **when** it succeeds, **then** the Customer stays in the editor on the saved design. "Save & order" (and "Order" on a self-design in S25) saves and opens the file check "Check your files before ordering": front and back garment views and each logo file with its pixel size and dpi at its largest print size. A logo the Customer uploaded that gives under 150 dpi is marked "This image is too small for its print size" with the pixels needed across, and "Continue to order" stays disabled until it passes (owner decision 2026-12-22); "Upload another file" replaces it at the same place and size (same shape within 5%) and saves a new version. Dony-made artwork is not checked. "Continue to order" opens S30; order creation re-checks the logo resolution and returns 422 `LOW_RESOLUTION_LOGO` below 150 dpi.
6. **Given** the ruler, **when** the pointer moves over the canvas, **then** a crosshair shows the position in millimetres; the tools and properties panels can be closed and resized.

Text layers remain images; 3D editing is not offered; only sleeve artwork can be rotated.

### US-2 (Must): Product customization

Every non-size option and print asset is validated against the current Published product version, ownership, actual MIME, scan result and print-area bounds. Front/back selection, upload list, zoom, drag/resize and numeric placement fields edit the same draft configuration; zoom changes only the view and not physical placement values. Size selection and quantity remain order-level data on S30, enabling one design to cover multiple sizes when current product rules permit it.

### US-3 (Must): View saved design

S25 is one owned-design gallery with exactly Saved (own designs and finished designs Dony made) / Requested (design-service requests); S26 is the separate owned request detail with the published final design. Private staff Drafts are never returned to Customer APIs. Empty pagination is successful; editing an ordered design forks a version.

1. **Given** the Saved tab, **when** it loads, **then** each design shows status, "Your design" or "Designed by Dony", material, colour, print method and an Order button (a self-design opens the S20 file check first, a Dony-made design opens S30); Product and Status filters (Ready to order, Product updated, Not available to order) and a card/table layout switch are available, and "Clear filters" resets both filters.
2. **Given** a self-design whose product version changed, **when** listed, **then** it shows "Product updated · open to re-save" instead of Order; a Dony-made design whose product changed shows "Product updated · contact Dony"; a design whose product is not on sale shows "Not available to order" and opens read-only.
3. **Given** a Dony-made design, **when** ordered, **then** it stays orderable on the current Published product version because ordering re-checks placement, options and pricing.

### US-4 (Could): Request design service

Valid submission creates Submitted, persists a staff notification and navigates from S24 to S26 at `/design-requests/{request_id}`; the Customer is told that Dony will contact them on the given number. The request requires buyer type (company or individual), requirements (1–5000 characters), a phone or Zalo number (8–15 digits, optional leading +) and a contact email; company name, expected quantity (1–100000), preferred contact time (default Anytime; Morning, Afternoon, Evening), requested deadline (at least three days ahead) and up to five reference images are optional. No fee is displayed or snapshotted at submission and no payment transaction is created. From the Design & Spec Alignment stage of the lead, the lead's Sales owner or a Sales Admin starts UnderReview, then approves Simple with fee 0, proposes a positive Complex fee, or rejects with a customer-visible reason; a fee not yet accepted may be assessed again. Customer explicitly accepts the current Complex fee/version in S26 before Approved becomes eligible for automatic assignment to the current classified lead owner. committed_due_at may be set afterward by a Sales Admin or by the lead's Sales owner (owner decision 2026-12-22).

While no Sales owner is assigned and no design fee has been accepted (Submitted, UnderReview, FeeProposed or unassigned Approved without an accepted fee), the owner cancels directly with no fee. Once the Customer has accepted a design fee, free cancellation is no longer possible (owner answer to C-06, BUG-44). After assignment or fee acceptance and before an order exists, the Customer gives a reason (1–500 characters) and sees the accepted design fee (0 when none). With no fee due, confirming cancels the request at once and active Sales Admins are notified ("Customer cancelled"). With a fee due, "Pay and send request" records the fee as paid (classroom simulation) and a cancellation request in status Paid; the request is not yet cancelled, the Customer sees "Fee paid. Waiting for Dony to confirm your cancellation." and active Sales Admins are notified ("Cancellation fee paid. Check the payment, then confirm the cancellation.", linking to the request's case page, S54; old `/admin/design-requests?request_id=…` links redirect there). A Sales Admin then confirms with "Confirm payment and cancel", and only then is the request Cancelled (owner decision 2026-12-22, replacing the one-step cancellation of 2026-12-20). Once an order exists, cancellation follows MFG-06/MFG-07. Rejected cannot become Cancelled; repeated cancellation returns the Cancelled result. Cancellation and assignment lock the same request: one wins and a stale/state conflict returns 409. Submission, assessment, acceptance and direct cancellation require expected_version (except submission) and an Idempotency-Key header.

The request stands alone until its delivered design is ordered. The accepted fee is collected only as a separate line in the first order created from that design lineage under MFG-06 BR-008 and rendered by MFG-09; no order means no invoice, charge or collection.

### US-5 (Could): Publish the final design

1. **Given** an Assigned or InProgress request whose lead is at Assigned, Contacted or Design & Spec Alignment, **when** the lead's Sales owner or a Sales Admin opens "Add final design", **then** the staff workspace (S29) accepts fabric, fabric colour, print method, print side (Front, Back or Both), a front garment image (required), a back image, a logo file, up to five other files (PNG, JPEG, WebP or PDF) and an optional note. In any other request state or lead stage the link is hidden and the server rejects the action.
2. **Given** publishing, **when** it commits, **then** the version is recorded as agreed, the design and request become Delivered and orderable, and the Customer is notified in the app.
3. **Given** a wrong upload, **when** staff publish again, **then** a new version becomes current; earlier versions remain, so placed orders keep theirs.
4. Print choices on S30 are prefilled from the final design and the Customer may change them; the order records what was changed and keeps its own front, back and logo files (MFG-06).

Business Buyer and Individual leads may choose CustomerProvided or DonySupportRequired. Missing customer_model is triaged in S27 before assessment/assignment; it is not inferred from an attachment.

### US-6 (Should): Remove artwork background

On S20, Customer selects one artwork and opens S21. There are four ways to choose the part to keep:

- **Automatic (AI):** keep the main subject and remove the background.
- **Describe it (AI):** the Customer writes, in Vietnamese or English, which part to keep (at most 200 characters).
- **Paint over it (AI):** the Customer roughly paints the part to keep; the AI finds its real edges.
- **Solid background:** remove only border-connected pixels within the chosen tolerance, preserving disconnected matching colours inside the artwork. Runs in the browser.

The AI only decides which part to keep. Its reply may be moved or resized, so the system finds that part again in the original and takes every pixel and colour from the original. If the reply does not match the artwork, the Customer sees a message instead of a wrong result. Show original and transparent result on a checkerboard before applying; the result can be touched up with "Bring back" and "Erase" brushes without another AI edit. Apply preserves the selected side and physical X/Y/width/height; it changes only the artwork pixels and increments the draft revision. Cancel leaves the draft unchanged. Restore original is available in the draft and after a saved design is reopened. Transparent PNG output retains detail and alpha; an already transparent upload is accepted. No operation automatically saves a design. AI edits count toward the daily limit (BR-017).

**Acceptance criteria**

1. **Given** a logo with a word mark and smaller text lines on white, **when** the Customer describes or paints only the word mark, **then** only the word mark remains, in its original place, shape and colours.
2. **Given** an AI reply that does not match the artwork, **when** it is received, **then** the draft is unchanged and the Customer is told to describe the part differently, paint it, or use Crop & erase.
3. **Given** ten AI edits already used today, **when** another is requested, **then** it is refused with the daily-limit message and the browser tools stay available.

### US-7 (Should): Preview every supported angle

S22 (Mockups) shares the current S20 draft. Every style with a turntable set has a 3D model since 2026-12-22 (crew-neck T-shirt, sports top, fold-over and band-collar polo, short- and long-sleeve office shirt, workwear shirt, uniform jacket, windbreaker, reflective vest with two silver bands, apron and baseball cap; the apron and cap have a front print area only; only the fold-over polo has separate collar and cuff parts). These styles are drawn from the model: a 360° turn (play/stop or drag) and four Shaped views (front, back, right side, left side), with prints pressed onto the cloth as decals and collar/cuff parts coloured separately; "Download approval PDF" exports the four views with every artwork and text, its printed position and size, part colours and the print method. Other styles use the calibrated photos (flat front/back and the 360° photo turntable where available). Thumbnail selection displays a large matching preview; the artwork panel stays beside Mockups so placement can be adjusted while viewing. For polo, the chosen collar and cuff colours are shown on the flat photos and on the model photos, each with a mask fitted to that photo. Render the same physical print coordinates across views; the centre follows the collar/placket-to-torso curve, chest logos follow the selected wearer side, and back views contain only back artwork. Use calibrated per-template surfaces, perspective, clipping, occlusion and fabric shading to attach ink to the garment. Never call image-generation AI on angle changes. Unsupported template/colour/material combinations must be clearly unavailable rather than illustrated with another product. Mockups show appearance, not measured colour, fit or manufacturing proof.

### US-8 (Should): Try the designed polo on a person

S23 offers labelled synthetic male, female and child presets immediately, and a customer-uploaded PNG/JPEG/WebP photo. Presets are deterministic mockups; uploading does not generate or send images to the AI provider automatically. Customer reviews a disclosure, explicitly consents to sending their photo and designed polo image to the external AI image provider, then activates Try on me. Backend validates current design and calls the AI image-editing provider; a real AI result replaces the top while aiming to preserve identity, pose, background and logo. Offer original/result comparison and replacement/removal of the photo. The result is illustrative and may alter lettering/details; it is never a design asset, saved version, size recommendation, order attachment or manufacturing source.

The Customer may also take the photo with the device camera. Several photos and results can be kept and browsed while the workspace is open (also across Mockups, design edits and Save); a result made from an older design revision is labelled "Earlier design", the current one "Current design". The Customer can download a result or their photo. Personal uploads, try-on inputs/results and removal review buffers are not stored by WeaveLink: no localStorage, sessionStorage, database, object store or server file persistence. They are cleared when the page is left or reloaded. Provider processing/retention is separate and disclosed before consent; do not promise remote deletion at browser close. Consent is unchecked initially and revoked when the photo is replaced or removed. A changed design/photo/session invalidates pending results. Failed or cancelled generation preserves the design and must not trigger automatic paid retries.

### US-9 (Should): Turn a logo into a vector

A logo, text or flat drawing can be turned into a vector (SVG) so that it stays sharp at any print size. The Customer opens it from the artwork's buttons or from the low-resolution warning.

1. **Given** a selected artwork, **when** the dialog opens, **then** the browser traces it without AI, suggests the number of colours, and shows original and vector side by side. The Customer can choose 1 to 8 colours.
2. **Given** a blurry logo, **when** the Customer chooses "Redraw with AI", **then** the AI draws a clean copy without its background, the result is traced, and colours close to the original return to the original colour. This uses one AI edit (BR-017).
3. **Given** a photo, **when** the dialog opens, **then** the Customer is told that a vector turns it into flat patches, that AI cannot bring back real detail, and that a larger image or a smaller print is better.
4. **Given** a vector result, **when** the Customer has not ticked "I compared the letters, shapes and colours with my original.", **then** Apply stays disabled.
5. **Given** Apply, **when** the design is saved, **then** the garment, previews and orders use a PNG made from the vector (3,000 px on the long side), the SVG is stored with it, and Dony staff can download the SVG from the design and from the order. The original stays available through Restore original.

### US-10 (Should): Crop and erase artwork

The Customer edits a selected artwork by hand in the browser, without AI and without using an AI edit.

1. **Given** the Crop tool, **when** the Customer drags a box and confirms, **then** only that part remains, at the same place and scale on the garment.
2. **Given** "Erase an area" or the Erase brush, **when** it is used, **then** those pixels become transparent; the Restore brush brings them back, also after Apply and reopening, and does not bring back a background that was removed.
3. **Given** a cropped artwork, **when** the Customer wants the cut-off part again, **then** Restore original brings back the whole first upload; the Restore brush cannot.
4. **Given** several steps, **when** Undo is used, **then** the last step is reversed. Apply is disabled until something changed and refused when nothing is left to print.

### Edge cases

- AI cut-outs and logo redraws are limited together to ten per Customer and day; failed attempts count (BR-017).
- When the part to keep touches the part to remove, or the same part appears twice, the AI result may need the brushes.
- Background removal, vector and Crop & erase are not offered for text added with the text tool.
- Background removal starts from the first upload, unless the artwork was cropped; then it starts from the cropped artwork.
- Another customer or unassigned consultant receives 404/403 without data leakage.
- Requests do not expire automatically; obsolete request AwaitingPayment/Paid/Expired states are removed. Payment-attempt expiry remains in MFG-06.
- Submitted/UnderReview fee is null; stale fee acceptance or assessment after cancellation returns 409 without side effects.
- Business notifications are in-app only; no design-service email is sent.
- Unsafe/oversized attachments are rejected before persistence.

## 4. Flows (mandatory)

### 4.1 Usage flow

```mermaid
flowchart LR
  Product[S15 Product] --> Workspace[S20 Design]
  Workspace --> Remove[S21 Remove background]
  Remove --> Workspace
  Workspace --> Edit[S20 Vector logo / Crop and erase]
  Edit --> Workspace
  Workspace --> Preview[S22 Multi-angle mockups]
  Workspace --> TryOn[S23 Optional AI try-on]
  TryOn --> Workspace
  Preview --> Save[Save version]
  Save --> Gallery[S25 Designs]
  Product --> Request[S24 Request service]
  Request --> Status[S26 Submitted request]
  Status --> Review[S27 UnderReview]
  Review -->|Simple fee 0| Approved[Approved]
  Review -->|Complex| Proposal[S26 FeeProposed]
  Proposal -->|Accept fee| Approved
  Review -->|Reject with reason| Rejected[Rejected]
  Approved --> Assign[S27 Assignment]
  Assign --> Talk[Agree the design by phone or Zalo]
  Talk --> Publish[S29 Publish final design]
  Publish --> Gallery
  Status -->|Cancel before assignment and fee acceptance, no fee| Cancelled[Cancelled]
  Talk -->|Cancel and pay the accepted fee| FeePaid[Fee paid, awaiting Sales Admin]
  Publish -->|Cancel before ordering and pay the accepted fee| FeePaid
  FeePaid -->|Sales Admin confirms payment| Cancelled
```

### 4.2 Sequence for the main flow

# UC-C01: Design product — SD-05A: Self Design Product

```mermaid
sequenceDiagram
    actor Customer
    participant DesignUI
    participant DesignController
    participant DesignService
    participant CustomerDesignDatabase

    Customer->>DesignUI: customize product design
    DesignUI->>DesignController: submit design
    DesignController->>DesignService: process design
    alt [save success]
        DesignService->>CustomerDesignDatabase: save design
        CustomerDesignDatabase-->>DesignService: saved
        DesignService-->>DesignController: save success
    else [save failed]
        DesignService-->>DesignController: save failed
    end
    DesignController-->>DesignUI: display save result
    DesignUI-->>Customer: display save confirmation
```

# UC-C04: Request design service — SD-05B: Request Design Service

```mermaid
sequenceDiagram
    actor Customer
    actor CompanyAdmin as Sales owner or Sales Admin
    participant RequestUI as S24 / S26
    participant AdminUI as S27
    participant DesignModule
    participant Database
    participant Inbox as In-app notifications

    Customer->>RequestUI: Submit validated request on S24
    RequestUI->>DesignModule: Create request with idempotency key
    DesignModule->>Database: Atomically save Submitted and staff notification event
    DesignModule-->>RequestUI: Request ID, navigate to S26 request view
    Inbox-->>CompanyAdmin: Notify submitted request
    CompanyAdmin->>AdminUI: Start review with expected version (lead at Design & Spec or later)
    AdminUI->>DesignModule: Transition Submitted to UnderReview
    CompanyAdmin->>AdminUI: Record complexity, rationale and fee or rejection reason
    AdminUI->>DesignModule: Assess with expected version and key
    alt Simple
        DesignModule->>Database: Approve with fee 0 and customer notification
    else Complex
        DesignModule->>Database: Save FeeProposed, amount/version and customer notification
        Inbox-->>Customer: Review proposal in S26, no payment now
        Customer->>RequestUI: Accept exact fee and proposal version
        RequestUI->>DesignModule: Accept with expected version and key
        DesignModule->>Database: Atomically record acceptance and Approved, staff notification
    else Rejected
        DesignModule->>Database: Save Rejected with reason and customer notification
    end
    opt Customer cancels before assignment
        Customer->>RequestUI: Confirm cancellation in eligible state
        RequestUI->>DesignModule: Cancel with expected version and key
        DesignModule->>Database: Lock, cancel only unassigned eligible request, no refund
    end
    CompanyAdmin->>AdminUI: Classify/assign lead in S27, set commitment separately
    AdminUI->>DesignModule: Assign eligible request through MFG-08 with expected versions
    DesignModule->>Database: Atomically assign Approved request to current owner, commitment may be null, cancellation race 409
    CompanyAdmin->>Customer: Agree the design by phone or Zalo (outside the website)
    CompanyAdmin->>AdminUI: Publish final design in S29
    AdminUI->>DesignModule: Publish version with files and print choices
    DesignModule->>Database: Record agreed version, set design and request Delivered, customer notification
```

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


## 5. Functional requirements (mandatory)

### 5.1 Functional requirements

| FR ID | DBIZ2 Subfunction ID | Requirement (system MUST ...) | Actor | Priority |
| --- | --- | --- | --- | --- |
| FR-001 | F-DES-001 | Render the design workspace using current Published product rules and options. | Customer | Must |
| FR-002 | F-DES-002 | Validate compatibility/assets and produce a nonpersistent 2D preview. | Customer | Must |
| FR-003 | F-DES-003 | Save an immutable design version transactionally with idempotency; preserve source_design_request_id on derived copies/versions. | Customer | Must |
| FR-004 | F-DES-004 | List the owner’s Saved / Requested gallery in S25 and request/shared-version detail in the separate S26; expose no private Drafts or CRM data. | Customer | Must (gallery); Could (review/requests) |
| FR-005 | F-DES-005 | Render the design-service request form (buyer type, requirements, phone/Zalo, contact email, optional company, quantity, contact time, deadline, reference images) without a submission fee or payment step. | Customer | Could |
| FR-006 | F-DES-006 | Create a validated Submitted request and return S26 request navigation; no submission fee/payment; tell the Customer Dony will contact them on the given number. | Customer | Could |
| FR-007 | F-DES-007 | From the Design & Spec Alignment stage, let the lead's Sales owner or a Sales Admin start UnderReview and assess complexity: approve Simple with fee 0, propose (or re-propose before acceptance) a Complex fee or reject with a reason, using version checks. | Sales / Sales Admin | Could |
| FR-008 | F-DES-008 | Notify Dony staff after submission/acceptance/cancellation and the owner after assessment outcomes/publication, using in-app notifications. | System | Could |
| FR-009 | F-DES-009 | List Dony assessment/approved requests for Admin and assigned work for consultants; enforce state-specific authorization. | Sales / Sales Admin | Could |
| FR-010 | F-DES-010 | Publish the agreed final design in S29 (fabric, colour, print method, print side, front image, back image, logo, up to five other files, note) for an Assigned/InProgress request whose lead is at Assigned, Contacted or Design & Spec Alignment; set design and request Delivered; keep earlier versions. | Sales / Sales Admin | Could |
| FR-011 | F-DES-011 | Notify the Customer after publication and staff after confirmation events; link Customer to S26 and staff to the case page. | System | Could |
| FR-012 | F-DES-012 | Accept the exact current proposed fee/version for an owned FeeProposed request and atomically record acceptance and Approved. | Customer | Could |
| FR-013 | F-DES-013 | Cancel an owned unassigned Submitted/UnderReview/FeeProposed/Approved request with no accepted fee without fee; after assignment or fee acceptance and before an order, take a reason: with no fee due cancel at once, with a fee due record it as paid (simulated) and wait for a Sales Admin to confirm the payment before cancelling; notify Sales Admins; replay repeated cancellation. | Customer / Sales Admin | Could |
| FR-014 | F-DES-014 | Remove a selected artwork background automatically, by description, by painting (AI) or by solid colour, with before/after review, touch-up brushes, apply, cancel and restore; take all pixels from the original and preserve physical placement. | Customer | Should |
| FR-015 | F-DES-015 | Render mockups from the current validated draft: a 3D model with 360° turn and four Shaped views for modelled styles, calibrated photos otherwise; export a four-view approval PDF for modelled styles. | Customer | Should |
| FR-016 | F-DES-016 | Provide synthetic presets and consent-gated AI try-on for an uploaded or camera photo; label results of older design revisions, allow download, and keep personal images in the open page only. | Customer | Should |
| FR-017 | F-DES-017 | Retired 2026-12-20 (design agreed outside the website). Existing feedback records are kept read-only. | Customer | — |
| FR-018 | F-DES-018 | Retired 2026-12-20; publication (FR-010) makes the design Delivered. Existing approvals are kept. | Customer | — |
| FR-019 | F-DES-019 | Import unchanged customer-provided artwork into an owned immutable version with source/uploader/channel evidence. | Assigned Sales / Sales Admin | Could |
| FR-020 | F-DES-020 | Record customer-source confirmation for an unchanged import in S29 or S26, separate from approval of Dony changes. | Assigned Sales / Sales Admin / Customer owner | Could |
| FR-021 | F-DES-021 | Retired 2026-12-20 (no in-website staff replies). Existing replies are kept read-only. | Assigned Sales / Sales Admin | — |
| FR-022 | F-DES-022 (DBIZ3 extension) | Reject artwork placed on a no-print zone, or outside the garment outline where the product version stores one, at Design, Save and ordering for new designs. | Customer / System | Must |
| FR-023 | F-DES-023 (DBIZ3 extension) | Turn a selected artwork into a vector logo of 1–8 colours, traced in the browser with an optional AI redraw, after the Customer confirms the comparison; store the SVG with its print PNG and let Dony staff download it. | Customer / Sales / Sales Admin | Should |
| FR-024 | F-DES-024 (DBIZ3 extension) | Crop a selected artwork and erase or restore parts of it by hand in the browser, with undo; keep the remaining part at its place and scale on the garment. | Customer | Should |

### 5.1.1 Field-level input / output contract

Each comma-separated item below is a named field. `Optional` means the field may be omitted; any condition that changes requiredness is stated in the validation column. This table is the authoritative contract used by the acceptance scenarios and screen specifications.

| FR ID | Input field | Type | Required | Output field | Type | Notes / validation |
| --- | --- | --- | --- | --- | --- | --- |
| FR-001 | product UUID, session | UUID / session | Yes | S20 workspace model | View model | Published Dony configurable product base |
| FR-002 | product/design/options/assets | IDs / configuration | Yes | compatibility and preview UUID | Object | Current rules, ownership, MIME and bounds; 422 incompatible |
| FR-003 | configuration, versions, idempotency key | Object / integers / key | Yes | saved design ID/version and source_design_request_id | Object | Immutable provenance; stale/key conflict 409 |
| FR-004 | page, filters, sort, tab, request_id, session | Integers / values / UUID / session | Optional | own designs or request status/detail | Paginated object / object | Owned requests only; no CRM notes; Saved/Delivered/ProofDelivered designs; no private staff Drafts; empty success |
| FR-005 | product UUID, session | UUID / session | Yes | S24 request form | View model | Published product; no fee amount or payment action |
| FR-006 | product UUID, buyer_type, requirements, contact_phone, contact_email, company_name?, estimated_quantity?, preferred_contact_time?, requested_deadline?, attachment_ids, upload_tickets | UUID / enum / strings / integer / enum / date / assets | By field | Submitted request ID/version and S26 route | Object | buyer_type BusinessBuyer or Individual; requirements 1–5000; phone `^\+?\d{8,15}$` after removing spaces, dots and dashes; valid email ≤254; quantity 1–100000; contact time Anytime/Morning/Afternoon/Evening; 0–5 attachments; deadline ≥3 days ahead; fee null; Idempotency-Key header |
| FR-007 | request_id, action (review, assess, reject, set_due), complexity, rationale, fee_vnd or rejection_reason, committed_due_at?, expected_version | UUID / enum / text / integer VND / date-time / version | By action | UnderReview, Approved/automatically Assigned, FeeProposed or Rejected request | Object | Lead's Sales owner or Sales Admin; lead at Design & Spec or later; lead must be classified (`LEAD_UNCLASSIFIED`); rationale/rejection reason 1-500 chars; Simple 0; Complex 1..9999999999; FeeProposed may be re-assessed; set_due only for Assigned/InProgress, by a Sales Admin or the lead's Sales owner (other Sales 403 "Only the Sales who owns this lead can set the delivery date."); Idempotency-Key header |
| FR-008 | committed submission/assessment/acceptance/cancellation/publication event | Internal event | Yes | in-app notification | Object | Event/recipient deduplicated; private S26/case-page link |
| FR-009 | buyer_organization/assignment/state filters, session | Values / session | Optional | authorized requests | Paginated object | Dony Admin assessment queue; consultant assigned work only |
| FR-010 | lead, request, fabric, fabric colour, print method, print side, front image, back image?, logo?, other files (0–5), note? | IDs / values / assets / text | By field | published Delivered design version | Object | Lead's Sales owner or Sales Admin; request Assigned/InProgress; lead at Assigned, Contacted or Design & Spec; images PNG/JPEG/WebP, other files may be PDF; stale 409. |
| FR-011 | committed publication/confirmation event | Internal event | Yes | notification ID | UUID | Deduplicate per recipient; reauthorize deep links; omit private CRM data. |
| FR-012 | request_id, proposal_version, accepted_fee_vnd, expected_version, key | UUID / integers / key | Yes | Approved/automatically Assigned request and acceptance evidence | Object | Owner; FeeProposed only; exact amount/version; repeat key replays; stale/state 409 |
| FR-013 | request_id, expected_version (unassigned, no accepted fee); request_id, reason, due_vnd (assigned or fee accepted); cancellation_id (Sales Admin confirmation) | UUID / version / text / integer VND / UUID | Yes | Cancelled request, or cancellation record with status Paid (fee due) then Approved with the request Cancelled after confirmation | Object | Owner; free cancellation only while unassigned and no fee accepted (else 409 `REQUEST_CONFLICT`); with a fee: reason 1–500, due_vnd equals the accepted fee shown (else 409 `CANCELLATION_CONFLICT`), recorded as paid (simulated); confirmation by Sales Admin only (other roles 403); repeated cancellation no-op; state conflict 409; direct cancellation needs an Idempotency-Key header |
| FR-014 | selected asset, mode (automatic, describe, paint, solid), description?, painted area?, tolerance?, draft revision | Asset / enum / text / image / integer / version | By mode | transparent PNG review; applied draft revision | Image / version | Description 1–200 characters, treated as data and never as instructions; solid tolerance 5–100, default 35; prepared image ≤4 MiB; AI failure offers solid mode; 429 `DAILY_LIMIT` after ten AI edits; original kept unchanged. |
| FR-015 | product/template version, options, side placements, view ID or angle, revision | IDs / object / integer | Yes | current angle preview; approval PDF | Image/view model / PDF | Validated product templates; unsupported views disabled; no paid AI call; PDF only for modelled styles. |
| FR-016 | person image, derived polo image, explicit external consent, design revision, session/job token | Images / boolean / versions | Yes for generation | generated result, matching design revision, safe error | Session image/object | <=10 MiB/image and <=16 million pixels; server-only API key; no image/secret logging; no automatic paid retry. |
| FR-017 | — | — | — | — | — | Retired; no write endpoint is offered. |
| FR-018 | — | — | — | — | — | Retired; no write endpoint is offered. |
| FR-019 | classified lead/customer, product/options, scanned assets, original channel, optional request, expected_version, key | IDs / values / key | Yes by mode | owned Design and imported immutable version | Object | Registered linked Customer; assigned staff/Admin; validate current product rules/MIME/scan/ownership; not yet orderable without source evidence. |
| FR-020 | exact unchanged imported version, original channel/source evidence, expected_version, key | IDs / text / key | Yes | CustomerProvidedConfirmation, Saved design | Object | Staff evidence 1–500 chars or explicit owner confirmation; source cannot be Dony-created/changed; stale 409. |
| FR-021 | — | — | — | — | — | Retired; no write endpoint is offered. |
| FR-022 | placements, product no-print zones (S19 shapes or built-in style zones) | Object / geometry | Yes | accepted or 422 | Object | Checked in the editor, on Save and at order creation; approved snapshots keep their geometry. |
| FR-023 | selected asset, source (own image or AI redraw), colour count, comparison confirmed | Asset / enum / integer / boolean | Yes | print PNG and SVG; staff SVG download | Images / file | 1–8 colours; SVG ≤2 MiB and only in the shape the tool writes (no scripts, links or other content); an SVG is accepted only together with its PNG and the same owner; staff access follows the design or order. |
| FR-024 | selected asset, crop box, erased and restored areas | Asset / box / image | By action | transparent PNG; new placement size after a crop | Image / object | Browser only; crop at least 8 × 8 pixels; result PNG ≤10 MiB and not empty. |

### 5.3 Business rules

| Rule ID | Rule | Why it exists |
| --- | --- | --- |
| BR-001 | Design status is Draft, Saved, ProofDelivered or Delivered. Self-designs are Saved; a published Dony final design is Delivered; ProofDelivered remains only on legacy records. Immutable content and source_design_request_id survive copies and ordered snapshots. | Preserve designs and fee provenance. |
| BR-002 | Submitted → UnderReview; Simple → Approved; Complex → FeeProposed (may be re-assessed) → Approved on exact acceptance; Approved → Assigned → InProgress → Delivered when staff publish the final design. Submitted/UnderReview → Rejected; any state before an order → Cancelled (once assigned or once a fee is accepted: with the fee, cancelled after a Sales Admin confirms the payment). Delivered/Cancelled/Rejected are terminal; no auto-expiry. | Define request lifecycle. |
| BR-003 | Approved requests automatically follow the current classified lead owner when eligible, without waiting for committed_due_at. A Sales Admin or the lead's Sales owner sets/changes that future commitment (owner decision 2026-12-22, confirmed in C-37). Before assignment and before any fee acceptance the Customer cancels free; after either, the Customer cancels with a reason; when a fee is due it is recorded as paid (simulated) and the request is cancelled only after a Sales Admin confirms the payment (owner decision 2026-12-22). Lock competing transitions. | Keep accountable assignment and cancellation races safe. |
| BR-004 | Fee is null before assessment, 0 for Simple, or integer 1..9999999999 VND for Complex. The configurable design_service_fee_vnd (default 200000) is suggested at assessment and confirmed/overridden by Admin. Accepted fee is collected only through MFG-06 order pricing, never a standalone transaction. | Keep assessed pricing explicit. |
| BR-005 | Request attachments are 0-5 PNG/JPEG/WebP files <=10 MiB each, actual MIME checked/scanned. Final-design files other than garment images and the logo may also be PDF. | Protect users and storage. |
| BR-006 | Consultation CRM state is independent and never changes order status. | Keep sales workflow separate from fulfillment. |
| BR-007 | Customer accepts exact Complex proposal amount/version; store customer_id, accepted_fee_vnd, accepted_fee_version equal to proposal_version, and accepted_at. Proposal/approval is immutable; changed work/fee requires eligible cancellation and a new request. All mutations use expected_version and idempotency; no request payment/refund. | Preserve explicit consent and concurrency safety. |
| BR-008 | Material/fabric choices come from Published product rules; selecting a fabric never implies unsupported catalogue additions or different geometry. Size stays on S30. | Keep product validation authoritative. |
| BR-009 | Chest shortcuts use wearer left/right; default 70 mm width and <=90 mm height with aspect ratio retained, clamped to current print bounds. Centre uses the physical print area's centre; users may refine numeric placement. | Make common corporate logo placement usable. |
| BR-010 | Processed artwork may become a scanned private design asset only on explicit design save; session-only personal try-on images/results are excluded from all save/order payloads. Preserve original/processed distinction and immutable saved versions. | Separate reusable production artwork from personal previews. |
| BR-011 | AI provider credentials remain backend-only in an ignored secret file or secret manager; never return keys/provider raw errors or log request images/headers. Production requires authenticated owner authorization, request quotas and concurrency limits. | Protect credentials and control provider costs. |
| BR-012 | User photo replacement/removal revokes consent; results of an older design revision are labelled "Earlier design". One active generation per customer session; no automatic retries. Cancelling UI work cannot promise cancellation of provider billing/processing. | Prevent wrong-photo results and accidental repeated charges. |
| BR-013 | Artwork may not cover a no-print zone (buttons, zips, pockets); zones come from the product's S19 shapes or, when none are drawn, the style's built-in zones. Artwork must also stay inside the product version's "Print boundary" outline for that side when one is stored (MFG-04 BR-007); otherwise the style's model outline applies where one exists. | Protect production quality. |
| BR-014 | A final design can be published only while the request is Assigned/InProgress and the lead is at Assigned, Contacted or Design & Spec Alignment; assessment is offered from Design & Spec Alignment. | Keep design work inside the sales stage where it is agreed. |
| BR-015 | A self-design needs a re-save when its product version changes; a Dony-made design stays orderable on the current Published version and is re-checked at ordering. | Customers cannot edit Dony-made designs. |
| BR-016 | Printable areas reach the hem on every product. Where a product version stores a garment outline ("Print boundary"), the whole artwork must stay inside it; the outline is enforced but not drawn on the canvas. Versions without an outline keep their earlier limits. When an area changes width, reopened artwork keeps its place on the garment. | Use the whole garment without printing past its edge; accepted designs are not judged again. |
| BR-017 | A Customer has ten AI artwork edits per calendar day (Vietnam time), shared by AI background removal and AI logo redraw; one runs at a time and failed attempts count. Browser tools (solid background, touch-up, tracing, crop and erase) are not limited (owner decision 2026-12-22). | Control provider cost. |
| BR-018 | An AI edit never supplies the final pixels of a background removal, and an AI-redrawn logo is used only after the Customer confirms the comparison. The first upload is always kept. | Protect brand marks from AI changes. |

### 5.4 Final design publication and imports (owner decision 2026-12-19/20)

S25 is the Saved / Requested gallery, S26 is the customer request detail with the published final design and cancellation, S29 is the staff design workspace, and the case page in S27/S28 is CRM orchestration. The design is agreed between Sales and the Customer outside the website; WeaveLink records only the agreed result.

Publishing (FR-010) records one immutable version with its files and print choices, sets design and request Delivered and notifies the Customer. Publishing again creates a newer current version; placed orders keep the version and files they were created from. A Dony proof keeps two files: the image the Customer sees and the print file for production.

Customer-provided imports (FR-019/FR-020) remain: staff import unchanged supplied artwork for a registered linked Customer on a classified lead, during the same lead stages as publication; it becomes Saved/orderable only with CustomerProvidedConfirmation for that exact file, which is not approval of Dony work.

The in-website review loop (SharedForReview, customer revision feedback, staff replies, CustomerApproval) is retired. Existing review records stay readable; no new ones are created.

Business Buyer and Individual leads allow CustomerProvided or DonySupportRequired. Fee proposals and first-order fee allocation remain unchanged; no standalone design payment is introduced.

Eligible Approved requests follow the classified lead's current Sales owner atomically at approval/fee acceptance or lead assignment, even if committed_due_at is null. Reassignment transfers active Assigned/InProgress requests and retains their dates. A Sales Admin or the lead's Sales owner sets or changes the absolute future commitment separately; missing is not overdue. Request cancellation and assignment lock the same record and cannot both win. Prospective/unclassified leads cannot create owned designs or activate service work until customer linkage/classification is resolved.

## 6. Key entities (mandatory)

| Entity | Attributes (from Input/Output fields) | Relationships |
| --- | --- | --- |
| Design | customer/product IDs and optional buyer_organization_id, product/design versions, status, options, assets, preview, source_design_request_id nullable, timestamps | Immutable saved versions; customer-owned and Dony staff-authorized; server-derived provenance retained on copies; client cannot clear/replace it |
| DesignRequest | customer_id, buyer_organization_id?, product_id, buyer_type, requirements, contact_phone, contact_email, company_name?, estimated_quantity?, preferred_contact_time, attachments, requested_deadline, committed_due_at nullable until Admin sets it, complexity, rationale/rejection_reason, assessed_by/at, fee_vnd, proposal_version, accepted_fee_version, accepted_fee_vnd, accepted_by/at, fee_order_id nullable, fee_allocation_version, state, assignee, version | Standalone until order creation; optional organization identifies a Business Buyer but grants no authority; contact email (required since 2026-12-21, null on older requests) prefills the order form; Approved before assignment; MFG-06 BR-008 owns fee allocation. |
| DesignVersion | design/version IDs, immutable assets/configuration, source, uploader/time, original channel, change note, review_state and current/shared references | Exact-version source and approval evidence; private Drafts excluded from customer APIs. |
| DesignFeedback / StaffReply | ID, design_version_id, author/role/time, structured feedback or reply text, safe attachment IDs, decision/key | Legacy, read-only (review loop retired 2026-12-20). |
| CustomerApproval | customer_id, design_version_id, approved_at, request/version/key | Legacy, read-only. |
| FinalDesignFile | design_version_id, kind (front image, back image, logo, other), asset, mockup/print file | Files published with a Dony final design; copied to the order as OrderDesignFile (MFG-06). |
| DesignServiceCancellation | design_request_id, reason, fee_vnd, paid (simulated), created_at | Cancellation after assignment. Every cancellation of a request, free or with a fee, notifies the lead's active Sales owner; Sales Admins are notified of a cancellation after assignment or fee acceptance and must confirm a paid one (C-36). A request without an order has no payment transaction for its fee, so it does not appear in S41. |
| CustomerProvidedConfirmation | design_version_id, confirmer/time, original channel, source evidence/key | Unchanged imports only; separate from approval of Dony work. |
| Consultation | customer_id, buyer_organization_id?, sales_user_id, notes, related IDs, CRM status | Internal notes visible only to assigned Sales and Sales Admin. |
| Notification | event/recipient/type/payload/delivery state | Deduplicated; in-app only |
| DesignAsset variant | Original/processed artwork reference, side, X/Y/width/height mm, processing method (Original, SolidBackgroundRemoval, SubjectSegmentation, VectorLogo), linked SVG for a vector logo | Owned scanned asset on explicit save; preserves original artwork lineage. Hand edits of an AI cut-out keep SubjectSegmentation; other hand edits are stored as SolidBackgroundRemoval. |
| ProductMockupTemplate | Product/version, view ID, base image, calibrated surface grid, masks, material/colour support | Per-product rendering assets; no personal data. |
| TryOn session job | Session/job token, design revision, consent, processing state, transient photo/result | Open page only; no persisted personal photo/result entity. |

## 7. Screens involved

| Screen ID | Screen name | Priority | Screen Spec file |
| --- | --- | --- | --- |
| S15 | Product detail and design entry | Must | `screens/S15-product-detail.md` |
| S20 | Product design workspace, with the vector logo and Crop & erase dialogs (Should) | Must | `screens/S20-design-tool.md` |
| S25 | Customer design gallery | Must (saved self-design) | `screens/S25-design-gallery.md` |
| S24 | Design service request | Could | `screens/S24-design-service-request.md` |
| S27 | Sales Admin assessment / commitment within pipeline | Could | `screens/S27-admin-sales-pipeline.md` |
| S28/S29 | Assigned pipeline / per-design staff workspace | Could | `screens/S28-sales-pipeline.md`, `screens/S29-staff-design-workspace.md` |
| S30 | Order eligible design | Must | `screens/S30-create-order.md` |
| S26 | Customer request status, final design and cancellation | Could | `screens/S26-design-request-detail.md` |
| S54 | Case page, Design service tab: assessment, rejection, fee change, due date and confirmation of a paid cancellation | Could | `screens/S54-sales-case-page.md` |
| S57 | Admin design-request triage: no page of its own, merged into S54 (Design service tab; `/admin/design-requests` redirects; owner answers 2026-12-22, C-05) | Could | `screens/S57-design-request-triage.md` |
| S13 | Notifications | Must (design-service notices: Could) | `screens/S13-notifications.md` |
| S21 | Remove artwork background | Should | `screens/S21-remove-background.md` |
| S22 | Mockups (3D model or photos) and approval PDF | Should | `screens/S22-product-mockups.md` |
| S23 | Virtual try-on | Should | `screens/S23-virtual-try-on.md` |

## 8. Success criteria (mandatory)

| SC ID | Criterion | How it is measured |
| --- | --- | --- |
| SC-001 | MVP self-design safely saves versioned, orderable work. | Verify rule validation, saved versions and order eligibility. |
| SC-002 | Simple approval or explicit Complex fee acceptance makes a request assignable; cancellation is free before assignment and records the accepted fee after it. | Verify both assessment branches, fee consent, both cancellation paths, cancellation/assignment races and deferred order fee. |
| SC-003 | Ownership, assignment, idempotency and concurrent delivery are enforced; all functions map to FRs. | Exercise authorization/retry/race cases and compare F-DES IDs with FRs. |
| SC-004 | Removal preserves interior colours, original recovery and coordinates. | Compare border-connected/subject inputs; apply/cancel/restore and save/reopen tests. |
| SC-005 | Multi-angle prints follow calibrated garment surfaces and matching side. | Visually approve all angles and chest/centre/bounds cases per product template; no provider request on switching. |
| SC-006 | Personal images and secrets do not enter persistent application storage or client credentials. | Inspect save payloads/storage/logs; test no-consent, quota/failure, stale result and reload disposal paths. |
| SC-007 | Artwork on a no-print zone cannot be saved or ordered. | Place a logo over a placket in S20; expect it to stop at the zone edge; send a crafted save/order with that geometry and expect 422. |
| SC-008 | "Add final design" and assessment appear only in the allowed request states and lead stages. | Check the case page at each lead stage; call the publish API outside them and expect rejection. |
| SC-009 | Describing or painting one part of a logo returns that part unchanged in place, shape and colour, even when the AI reply moved or resized it. | Use a logo with a word mark and text lines; compare the result with the original. |
| SC-010 | A vector logo keeps its SVG through save and order, and only the owner's design or order gives staff access to it. | Save and order a vector logo; download the SVG as Sales; try another customer's asset and expect 404. |

## 9. Assumptions

- DBIZ 3 classroom demo by Group B; approved by Group B; no client approver; demo business/contact data are fictional samples.
- Self-design is Must; assessed design service and consultant workflow are Could.
- The lead's Sales owner or a Sales Admin assesses; S26 owns acceptance/cancellation. There is no standalone design-service payment screen or route; a cancellation fee is a classroom simulation.
- FR-007/F-DES-007 replaces obsolete settlement with assessment; FR-012/F-DES-012 adds fee acceptance; FR-013/F-DES-013 formalizes existing US-4/BR-002/BR-003 cancellation, not a second cancellation function.
- No order means no collection; first-order fee allocation and subsequent-order rules are MFG-06 BR-008.
- 2D editing is required; 3D model preview exists for every style with a turntable set (12 styles, 2026-12-22); 3D editing is outside this scope. The Miora/Hy3D model terms are still open (spec-sync C-08).

## 10. Open questions

| # | Question | Blocking? | Owner | Status |
| --- | --- | --- | --- | --- |
| 1 | Are any design/request state, fee, deadline, cancellation, refund or delivery decisions still undecided? | No | Group B | Resolved — no remaining open questions; sections 3–6 define the complete behavior. |

## 11. Traceability to DBIZ2

The repository DBIZ2 baseline is [`docs/spec/docs/function-list.md`](../docs/function-list.md), section V MFG-05. Each historical function ID below identifies a concrete source-table row; the linked use case and screen references identify the corresponding repository figures/specifications. DBIZ3 additions explicitly state that they have no DBIZ2 predecessor.

| Spec section | DBIZ2 source | Location |
| --- | --- | --- |
| Scope and actors | Function List MFG-05 | Function entries; IDs appear in FR table |
| Design/customize | UC-C01; F-DES-001..003 | S20; sections 3 and 5 |
| Saved designs | UC-C03; F-DES-004 | S25; sections 3 and 5 |
| Service request/delivery | UC-C04, UC-S03; F-DES-005..013 | S24, S27, S28, S29, S26; SD-05B/05C; sections 3 and 5 |
| Design add-ons | User-approved 2026-09-27 extension of UC-C01; F-DES-014..016 (new, not historical DBIZ2 IDs) | S20, S21, S22, S23; US-6..8; FR-014..016 |
| Website collaboration | User-confirmed 2026-09-27 extension; F-DES-017..021 (F-DES-017, 018, 021 retired 2026-12-20) | S25 gallery, S27/S28 pipeline, S29 staff workspace, S26 customer request; section 5.4 |
| No-print zones and garment outline | DBIZ3 extension; F-DES-022 (FR-022) | S19, S20, S30 |
| Vector logo; crop and erase | DBIZ3 extension, owner decision 2026-12-22; F-DES-023, F-DES-024 (new, not historical DBIZ2 IDs) | S20, S54, S56; US-9, US-10; FR-023, FR-024 |

## Completion checklist

- [x] Scope, actors, scenarios, flows and edge cases are defined.
- [x] Function, state, entity, screen and ID traceability is complete.
- [x] MVP priorities and demo assumptions are explicit.
- [x] No unresolved placeholders remain.


## 12. Design add-on implementation handoff

The user validated the AI try-on demo as feasible on 2026-09-27. This is feasibility acceptance, not a client signature or a guarantee of exact identity/logo preservation. Polo is the first demo product; it does not amend MFG-04 catalogue/seed data. Self-design saving/order rules remain unchanged. S21, S22 and S23 are Should items under the [MVP scope](../../prd.md); the S20 preview remains Must. No local try-on fallback is required.

Production source of truth is this module and S20/S21/S22/S23. A throwaway prototype validated the approach: calibrated angle grids and wearer chest geometry, single-assignment alpha-safe print rasterization with fabric light, revision/session invalidation, server-side validation, connected background removal, and a multipart image edit that sends the person photo first and the polo second with high input fidelity, medium quality and no retries. The AI provider and model are chosen at Plan and configured in the backend. Try-on is not a sizing engine.

The approved left/right demo grids were manually calibrated against collar alignment. Their numeric values belong to the current synthetic template only; reuse the algorithm and verify new templates rather than copying offsets across products. Keep client physical coordinates independent of preview geometry. Subject background removal is separate from virtual try-on; background removal may run locally, while try-on uses only the external AI image provider.

AI provider credentials live only in backend secrets (the git-ignored `.env` locally, a secret manager in production) and are never committed. Production uses owner-authenticated endpoints, private asset storage and bounded jobs; do not reuse a local demo security boundary as production authorization. Provider retention must be disclosed separately from session-only application storage.

### Final CRM/design authorization decisions

Add lead links or creates the Customer account by the email Sales Admin types, without checking that it is verified; the system emails a new account its activation link and the person activates and enters by themselves (S59), and account activation itself proves the email (owner answers 2026-12-22, C-39). Conflicting links or duplicate open leads are rejected. Name/phone never trigger automatic matching. Unlinked leads remain internal CRM only and cannot create/share Customer-owned designs. Customer alone creates requests at S24 and accepts the current assessed fee/version at S26; staff can guide or import supplied artwork, without acting as requester/fee acceptor. A committed date change uses the separate authorized operation. No first-contact SLA, Unassign, backward moves, Archive or lead deletion is included; existing reassign and guarded reopen remain.

### Final gallery navigation

S25 owns `/designs?tab=saved` and `/designs?tab=requested`; default Saved. Saved lists own designs and finished Dony designs ("Designed by Dony"); Requested lists design-service requests, including work before a design exists and historical terminal requests; no staff Draft is exposed and no artificial request is created for a technical import. S26 owns `/design-requests/{request_id}` and `/designs/{design_id}?tab=feedback` (read-only legacy review), including exact fee acceptance and cancellation. Status, order eligibility, lineage fee allocation and Could release scope are unchanged.
