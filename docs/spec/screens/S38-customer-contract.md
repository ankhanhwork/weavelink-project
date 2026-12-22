# Screen Spec: S38 Contract Detail (Customer)

| Field | Value |
|---|---|
| Screen ID | `S38` |
| Screen name | Contract Detail (Customer) |
| Actor | Customer (signed in, order owner) |
| Priority | Must (MVP) |
| Belongs to module | [MFG-09](../specs/spec-MFG-09.md) (contract), [MFG-06](../specs/spec-MFG-06.md) |
| Route | No page of its own: the contract is the section `/orders/{order_id}#contract` of [S35](S35-customer-order-detail.md). The PDF is served from `/api/orders/{order_id}/contracts/{contract_id}/pdf`. (The spec previously said `/contracts/{contract_id}`; that route does not exist.) |
| Mockup image | `img/S38-01-customer-contract.png` |
| Status | Route checked 2026-12-22 (spec-sync step 2): kept as its own screen ID for the contract section of S35. Updated 2026-12-22 by Claude (spec sync 2, for Long): "Review the contract" header, View/Download buttons, sample row, fingerprint fold, two-step signing labels, batch official delivery date in the PDF. |


## 1. Purpose

**Shown when:** The Customer's sample is approved (or the order needs no sample) and Dony has generated the contract. The Customer reads it, confirms their identity and signs it on the order page. Signing unlocks the deposit.

While the order is `PendingContract`, the whole order page is headed "Review the contract" ([S35](S35-customer-order-detail.md) element 1).

**The user leaves this screen when:** They sign (the order page then offers "Pay deposit", [S40](S40-order-payment.md)), view or download the PDF, or leave the order page.

## 2. Mockup

![S38 screen mockup](img/S38-01-customer-contract.png)

The screenshot shows the contract section of S35 (`/orders/{order_id}#contract`). Screenshot of the live website at 1440 × 900 with synthetic demo data, captured 2026-12-22 (spec-sync step 3). Written requirements take precedence.

## 3. Element inventory

| # | Element | Type | Content / data source | Required | Validation |
|---|---|---|---|---|---|
| 1 | Contract heading | Heading | "Contract" with status; "Version {n} · prepared by Dony for order #{number}"; "Dony is preparing your contract" before it exists | Yes | — |
| 1a | Sample | Fact | "Approved sample: #{short reference} · round {n}" with "Approved on {date}", or "Physical sample: None. This order went to contract without a sample." | Yes | — |
| 2 | View contract / Download contract PDF | Button / link | "View contract" opens the generated PDF of this version in a new tab; "Download contract PDF" downloads it. No inline preview. | Yes | Owner only. |
| 2a | Contract fingerprint (SHA-256) | Collapsed section | The PDF hash; "Dony records this code with your signature, so the signed text can be checked later." | Yes | — |
| 3 | Next action text | Text | "Your sample is approved. Read the contract below, then sign it to unlock the deposit." / "Your sample is approved. You will be notified when the contract is ready to sign."; without a sample "Your design is approved. …" | Yes | — |
| 3a | Sign the contract | Heading | "Sign the contract"; "Confirm your identity first. You can then sign this contract within 10 minutes." | Ready contract | — |
| 4 | Confirm identity | Step 1 | Current password; "Confirming your password issues a one-time signing code for this contract version, valid for 10 minutes."; "Step 1 of 2: Confirm identity"; then "✓ Identity confirmed. Your one-time signing code is valid until {time}." | Yes | "Identity check failed." |
| 5 | Signature name | Input | "Your full name (as in your profile)"; "Type your full name, not your email address." | Yes | Must match the profile name. |
| 6 | Consent | Checkbox | "I have read this contract and agree to its terms." | Yes | — |
| 7 | Sign contract | Submit | "Step 2 of 2: Sign contract"; uses the signing code; "Start again" | Yes | Expired code: "Your signing code expired after 10 minutes. Confirm your password again." with "Start again"; "Signing failed." |
| 8 | Batch terms in the PDF | PDF content | For an order whose batch has closed: "Batch production terms" with "Official delivery date: {dd/mm/yyyy}" (owner answer C-11, MFG-09) | Batch orders | — |

## 4. States

| State | What the user sees | Trigger |
|---|---|---|
| Not ready | "Dony is preparing your contract" | No contract yet |
| Ready | Signing steps | Contract Ready |
| Code expired | Message and "Start again" | `CHALLENGE_EXPIRED` |
| Signed | "Your contract is signed. Pay the {percent}% deposit to confirm production." | Signed |
| Replaced | New version shown; the old one is Superseded | Sales Admin replaced an unsigned contract |

## 5. Interactions and navigation

| # | Element | User action | System response | Goes to screen |
|---|---|---|---|---|
| 1 | Confirm identity | Submit password | One-time signing code for 10 minutes | S38 |
| 2 | Sign contract | Submit | Contract Signed; order moves to AwaitingDeposit | S35 / S40 |
| 3 | View contract / Download contract PDF | Activate | Opens the PDF in a new tab / downloads it | — |

## 6. Screen-level rules

| Rule ID | Rule | Source |
|---|---|---|
| SR-001 | Check access and ownership on the server; never trust submitted customer, role, price, stage or status values. Apply the documented 401/403/404 behavior and field rules. | Project baseline |
| SR-002 | IDs are UUIDs; timestamps are UTC and displayed in Asia/Ho_Chi_Minh; money and quantities are integers. Mutations use expected versions and idempotency keys where specified. | Project baseline |
| SR-003 | Signing needs a fresh password check; the code is valid 10 minutes and only for this contract version. | MFG-09 |
| SR-004 | Signed contracts cannot be edited or replaced. | MFG-09 |
| SR-005 | This is a classroom demo signature, not a legal e-signature. | Project baseline |

### Acceptance scenarios

1. Waiting more than 10 minutes after the password check makes signing fail with the expired-code message.
2. After signing, the order shows "Pay deposit".

## 7. Linked requirements

| FR ID (from the module spec) | What this screen does for it |
|---|---|
| MFG-09 | Contract review, identity check, signing, PDF. |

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
