# Screen Spec: S39 Contract Detail (Sales Admin)

| Field | Value |
|---|---|
| Screen ID | `S39` |
| Screen name | Contract Detail (Sales Admin) |
| Actor | Sales Admin |
| Priority | Must (MVP) |
| Belongs to module | [MFG-09](../specs/spec-MFG-09.md) |
| Route | `/admin/contracts/{contract_id}` (breadcrumb "Sales / Contracts / Contract details"; opened from the Contracts tab of S43) |
| Mockup image | img/S39-01-admin-contract.png |
| Status | Synced with the website 2026-12-22 (spec-sync step 2). Updated 2026-12-22 by Claude (spec sync 2, for Long): keyboard-reachable Versions region; batch official delivery date in the PDF. |


## 1. Purpose

**Shown when:** The Sales Admin opens a contract from the Contracts tab of [S43](S43-contract-templates.md). It shows one generated contract with its status, commercial details and version history, and lets the Sales Admin replace an unsigned contract. Contracts are generated from the case page ([S54](S54-sales-case-page.md), Order tab).

**The user leaves this screen when:** They open the order (pipeline case page), another version, or return to Contracts.

## 2. Mockup

![S39 screen mockup](img/S39-01-admin-contract.png)

Screenshot of the live website at 1440 × 900 with synthetic demo data, captured 2026-12-22 (spec-sync step 3). Written requirements take precedence.

## 3. Element inventory

| # | Element | Type | Content / data source | Required | Validation |
|---|---|---|---|---|---|
| 1 | Contract status | Facts | Status (Ready, Signed, Superseded, Voided), Version, Template (or "Original fixed template"), language (English / Tiếng Việt), Ready at, Signed at, Voided at, SHA-256 of the PDF | Yes | — |
| 2 | Download PDF | Link | Stored PDF. A batch order's contract generated after its batch closed includes "Batch production terms" with the official delivery date (owner answer C-11, MFG-09) | Yes | — |
| 3 | Contract details | Facts | Order (with "Open"), Customer approval, Design version, Approved sample ("No sample record is linked to this contract.") | Yes | — |
| 4 | Commercial details (VND) | Totals | Merchandise, Merge discount (legacy), Design fee, Sample fee, Shipping, Total, Deposit, "Balance (after delivery receipt)" | Yes | "Amounts come from the order snapshot; there is no manual override." |
| 5 | Versions | Table | Every version with status; "Viewing" marks this one. The table is a labelled region ("Versions") that can take keyboard focus and scrolls sideways on narrow screens | Yes | — |
| 6 | Contract action | Button | "Replace unsigned contract" with template and language; confirm "Replace the unsigned contract? The current version becomes Superseded and the Customer must sign the new one." | Conditional | Only for the current unsigned contract of a PendingContract order; "Signed contracts cannot be edited or replaced."; "No active template. Publish one before replacing." |

## 4. States

| State | What the user sees | Trigger |
|---|---|---|
| Loading | "Loading contract…" | Read pending |
| Replace failed | "Replacement failed." | Server refusal |
| Signed | Replace action hidden; message | Status Signed |

## 5. Interactions and navigation

| # | Element | User action | System response | Goes to screen |
|---|---|---|---|---|
| 1 | Replace unsigned contract | Confirm | New version generated and saved as PDF; old version Superseded; Customer notified in the app | S39 |
| 2 | Open order | Activate | `/admin/orders/{id}` redirects to the pipeline case | S54 |
| 3 | Contracts breadcrumb | Activate | Back to the Contracts tab | S43 |

## 6. Screen-level rules

| Rule ID | Rule | Source |
|---|---|---|
| SR-001 | Check access and ownership on the server; never trust submitted customer, role, price, stage or status values. Apply the documented 401/403/404 behavior and field rules. | Project baseline |
| SR-002 | IDs are UUIDs; timestamps are UTC and displayed in Asia/Ho_Chi_Minh; money and quantities are integers. Mutations use expected versions and idempotency keys where specified. | Project baseline |
| SR-003 | A replacement uses the same approved sample and commercial snapshot; the new PDF is saved before the old version becomes Superseded. | MFG-09 |
| SR-004 | Sales open contracts read-only from `/consultant/contracts` (S43); they cannot replace. | MFG-09 |

### Acceptance scenarios

1. A signed contract shows no replace action.
2. Replacing an unsigned contract creates version N+1 and marks version N Superseded.

## 7. Linked requirements

| FR ID (from the module spec) | What this screen does for it |
|---|---|
| MFG-09 | Contract detail, versions, replacement. |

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
