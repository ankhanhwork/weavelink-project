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
| Status | Route checked 2026-12-22 (spec-sync step 2): kept as its own screen ID for the contract section of S35. |


## 1. Purpose

**Shown when:** The Customer's sample is approved (or the order needs no sample) and Dony has generated the contract. The Customer reads it, confirms their identity and signs it on the order page. Signing unlocks the deposit.

**The user leaves this screen when:** They sign (the order page then offers "Pay deposit", [S40](S40-order-payment.md)), download the PDF, or leave the order page.

## 2. Mockup

![S38 screen mockup](img/S38-01-customer-contract.png)

The screenshot shows the contract section of S35 (`/orders/{order_id}#contract`). Screenshot of the live website at 1440 × 900 with synthetic demo data, captured 2026-12-22 (spec-sync step 3). Written requirements take precedence.

## 3. Element inventory

| # | Element | Type | Content / data source | Required | Validation |
|---|---|---|---|---|---|
| 1 | Contract heading | Heading | "Contract {number}", version, status; "Dony is preparing your contract" before it exists | Yes | — |
| 2 | Download contract PDF | Link | The generated PDF of this version | Yes | Owner only. |
| 3 | Next action text | Text | "Your sample is approved. Read the contract below, then sign it to unlock the deposit." / "Your sample is approved. You will be notified when the contract is ready to sign." | Yes | — |
| 4 | Confirm identity | Step 1 | Current password; "Confirming your password issues a one-time signing code for this contract version, valid for 10 minutes." | Yes | "Identity check failed." |
| 5 | Signature name | Input | "Your full name (as in your profile)"; "Type your full name, not your email address." | Yes | Must match the profile name. |
| 6 | Consent | Checkbox | "I consent to this classroom demo contract" | Yes | — |
| 7 | Sign contract | Submit | Uses the signing code | Yes | Expired code: "Your signing code expired after 10 minutes. Confirm your password again." with "Start again"; "Signing failed." |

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
| 3 | Download contract PDF | Activate | Opens the PDF | — |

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
