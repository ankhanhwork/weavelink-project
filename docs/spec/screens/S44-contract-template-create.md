# Screen Spec: S44 Contract Template Create

| Field | Value |
|---|---|
| Screen ID | `S44` |
| Screen name | Contract Template Create |
| Actor | Sales Admin |
| Priority | Could |
| Belongs to module | [MFG-09](../specs/spec-MFG-09.md) |
| Route | `/admin/contracts/templates/new` (breadcrumb "Sales / Contracts / New template") |
| Mockup image | img/S44-01-contract-template-create.png |
| Status | Synced with the website 2026-12-22 (spec-sync step 2). |


## 1. Purpose

**Shown when:** The Sales Admin chooses "Create a template" on [S43](S43-contract-templates.md). "New templates start as Draft. No contract is created."

**The user leaves this screen when:** They save (to the template's edit page, [S45](S45-contract-template-edit.md)) or Cancel (back to S43).

## 2. Mockup

![S44 screen mockup](img/S44-01-contract-template-create.png)

Screenshot of the live website at 1440 × 900 with synthetic demo data, captured 2026-12-22 (spec-sync step 3). Written requirements take precedence.

## 3. Element inventory

| # | Element | Type | Content / data source | Required | Validation |
|---|---|---|---|---|---|
| 1 | Template name | Input | "Template name *" | Yes | Required. |
| 2 | Contract language | Radio | English / Tiếng Việt: "The whole PDF (order summary, payment, signatures and these terms) is printed in this language. It cannot be changed later." | Yes (new only) | Fixed after creation: "The language is fixed for this template. Create another template for the other language." |
| 3 | Contract terms · page 2 onwards | Rich text | Starts with "ARTICLE 1. PARTIES"; note "Page 1 of the contract is filled automatically from the order (parties, products, amounts, payment). This template is the contract terms, printed from page 2, followed by the confirmation block." | Yes | Valid terms required for preview and save. |
| 4 | Placeholders | Chip list | "Click to insert at the cursor. Values come only from the order, customer and address snapshots, in the template's language." | No | Allowlisted placeholders only. |
| 5 | PDF preview | Embedded PDF | Real PDF rendered with "Fixed sample data · SO-MAU-0001", watermark "PREVIEW" / "BẢN XEM TRƯỚC"; "Open PDF in new tab"; "Preview with" | — | "Choose the contract language to see the PDF."; "Enter a name and valid contract terms to see the PDF."; "The PDF is loading… Please wait a few seconds."; "PDF preview failed." |
| 6 | Save draft / Save and publish | Buttons | "Draft · not saved", "Unsaved changes" | Yes | "Saving failed." |
| 7 | Cancel | Link | Back to S43 | — | — |

## 4. States

| State | What the user sees | Trigger |
|---|---|---|
| New | "New contract template"; "Draft · not saved" | Page load |
| Preview loading | "The PDF is loading…" | Preview |
| Save failed | "Saving failed." | Server refusal |

## 5. Interactions and navigation

| # | Element | User action | System response | Goes to screen |
|---|---|---|---|---|
| 1 | Save draft | Activate | Creates v1 as Draft | S45 |
| 2 | Save and publish | Activate | Creates v1 and makes it Active | S45 |
| 3 | Cancel | Activate | Navigate | S43 |

## 6. Screen-level rules

| Rule ID | Rule | Source |
|---|---|---|
| SR-001 | Check access and ownership on the server; never trust submitted customer, role, price, stage or status values. Apply the documented 401/403/404 behavior and field rules. | Project baseline |
| SR-002 | IDs are UUIDs; timestamps are UTC and displayed in Asia/Ho_Chi_Minh; money and quantities are integers. Mutations use expected versions and idempotency keys where specified. | Project baseline |
| SR-003 | The preview uses fixed sample data only, never a real order. | MFG-09 |
| SR-004 | The language cannot be changed after creation. | MFG-09 |

### Acceptance scenarios

1. Without a language, the preview says "Choose the contract language to see the PDF."
2. Save draft creates a Draft template that new contracts cannot use until published.

## 7. Linked requirements

| FR ID (from the module spec) | What this screen does for it |
|---|---|
| MFG-09 | Create a template with PDF preview. |

## 8. Responsive and accessibility notes

Support 360px through desktop; stack columns and use labelled horizontal-scroll tables on narrow screens. Controls are keyboard-operable with visible focus, logical headings, associated form labels, and aria-live status/error announcements. Text contrast is at least 4.5:1 (large text 3:1); pointer targets are at least 24px. Preserve user-entered data after recoverable failures. Confirm destructive actions, disable duplicate submit while pending, and enforce idempotency on the server.

## 9. Open questions

| # | Question | Blocking? | Status |
|---|---|---|---|
| 1 | None. | No | Resolved |

## Completion checklist

- [x] Route, actor, module, priority, and mockup status are identified.
- [x] Element fields, actions, validation, and data ownership are documented.
- [x] Loading, empty, error, success and conflict states are documented.
- [x] Navigation and acceptance scenarios are explicit.
- [x] Responsive and accessibility requirements are documented in this screen.
