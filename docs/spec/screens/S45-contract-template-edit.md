# Screen Spec: S45 Contract Template Edit

| Field | Value |
|---|---|
| Screen ID | `S45` |
| Screen name | Contract Template Edit |
| Actor | Sales Admin; Sales (read-only view) |
| Priority | Could |
| Belongs to module | [MFG-09](../specs/spec-MFG-09.md) |
| Route | Sales Admin: `/admin/contracts/templates/{template_id}/edit`; Sales: `/consultant/contracts/templates/{template_id}` (read-only) |
| Mockup image | img/S45-01-contract-template-edit.png |
| Status | Synced with the website 2026-12-22 (spec-sync step 2). Updated 2026-12-22 by Claude (spec sync 2, for Long): keyboard-reachable Version history region. |


## 1. Purpose

**Shown when:** The Sales Admin opens Edit on a template in [S43](S43-contract-templates.md), or a Sales opens View. The page edits the template as new versions, previews the real PDF, and shows the version history.

**The user leaves this screen when:** They return to Contracts.

## 2. Mockup

![S45 screen mockup](img/S45-01-contract-template-edit.png)

Screenshot of the live website at 1440 × 900 with synthetic demo data, captured 2026-12-22 (spec-sync step 3). Written requirements take precedence.

## 3. Element inventory

| # | Element | Type | Content / data source | Required | Validation |
|---|---|---|---|---|---|
| 1 | Template name | Input | "Template name *" | Yes | Required. |
| 2 | Contract language | Radio | English / Tiếng Việt: "The whole PDF (order summary, payment, signatures and these terms) is printed in this language. It cannot be changed later." | Yes (new only) | Fixed after creation: "The language is fixed for this template. Create another template for the other language." |
| 3 | Contract terms · page 2 onwards | Rich text | Starts with "ARTICLE 1. PARTIES"; note "Page 1 of the contract is filled automatically from the order (parties, products, amounts, payment). This template is the contract terms, printed from page 2, followed by the confirmation block." | Yes | Valid terms required for preview and save. |
| 4 | Placeholders | Chip list | "Click to insert at the cursor. Values come only from the order, customer and address snapshots, in the template's language." | No | Allowlisted placeholders only. |
| 5 | PDF preview | Embedded PDF | Real PDF rendered with "Fixed sample data · SO-MAU-0001", watermark "PREVIEW" / "BẢN XEM TRƯỚC"; "Open PDF in new tab"; "Preview with" | — | "Choose the contract language to see the PDF."; "Enter a name and valid contract terms to see the PDF."; "The PDF is loading… Please wait a few seconds."; "PDF preview failed." |
| 6 | Save as v{n+1} | Button | "Saving creates v{n+1}. Publish it to use it for new contracts."; "Saved · v{n}" | — | Every save is a new version; nothing is overwritten. |
| 7 | Publish v{n} | Button | "Save the new version before publishing."; "The latest version is published." | — | — |
| 8 | Version history | Table (labelled region "Version history" that can take keyboard focus) | Versions with date, "Renamed: …", "Restored from v{n}"; View ("Viewing v{n} from {date} (read-only)", "Back to latest v{n}", "Back to my edits"); Restore (confirm "Restore v{n} as new version v{m}? History is kept; publish it afterwards to use it for new contracts.") | Yes | Contracts keep the version they were generated with. |
| 9 | Read-only notice | Text | Sales: "Read-only. Only Sales Admin can create or edit templates." | Sales | — |

## 4. States

| State | What the user sees | Trigger |
|---|---|---|
| Loading | "Loading template…" | Read pending |
| Unsaved | "Unsaved changes" | Edit |
| Viewing old version | Read-only banner | View in history |
| Save failed | "Saving failed." | Server refusal |

## 5. Interactions and navigation

| # | Element | User action | System response | Goes to screen |
|---|---|---|---|---|
| 1 | Save | Activate | New version | S45 |
| 2 | Publish | Activate | Version becomes Active for new contracts | S45 |
| 3 | Restore | Confirm | Copies an old version into a new one | S45 |
| 4 | Contracts breadcrumb | Activate | Navigate | S43 |

## 6. Screen-level rules

| Rule ID | Rule | Source |
|---|---|---|
| SR-001 | Check access and ownership on the server; never trust submitted customer, role, price, stage or status values. Apply the documented 401/403/404 behavior and field rules. | Project baseline |
| SR-002 | IDs are UUIDs; timestamps are UTC and displayed in Asia/Ho_Chi_Minh; money and quantities are integers. Mutations use expected versions and idempotency keys where specified. | Project baseline |
| SR-003 | Versions are immutable; restore copies into a new version. | MFG-09 |
| SR-004 | Sales cannot save, publish or restore. | MFG-09 |

### Acceptance scenarios

1. Saving twice creates two new versions; the active version stays until Publish.
2. A Sales sees the template and PDF preview with no edit controls.

## 7. Linked requirements

| FR ID (from the module spec) | What this screen does for it |
|---|---|
| MFG-09 | Template versions, publish, restore, PDF preview. |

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
