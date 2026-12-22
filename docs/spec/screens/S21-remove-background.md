# Screen Spec: S21 Remove Background

| Field | Value |
|---|---|
| Screen ID | `S21` |
| Screen name | Remove Background |
| Actor | Customer owner |
| Priority | Should (MVP) |
| Belongs to module | [MFG-05](../specs/spec-MFG-05.md) |
| Route | Dialog on S20; deep link `/designs/new?product_id={id}&design_id={id}&mode=design&dialog=remove-background&asset_id={asset_id}` |
| Mockup image | img/S21-01-remove-background.png |
| Status | Resolved implementation specification; synced with the website 2026-12-22 |


## 1. Purpose

**Shown when:** The Customer selects an artwork on S20 and chooses "Remove background". The dialog "Remove artwork background" shows the original and the transparent result before the change is applied to the draft (MFG-05 FR-014). It starts from the first upload, or from the cropped artwork after a crop.

**The user leaves this screen when:** They Apply (the artwork in the draft is replaced, placement kept) or Cancel.

## 2. Mockup

![S21 screen mockup](img/S21-01-remove-background.png)

Screenshot of the live website at 1440 × 900 with synthetic demo data, captured 2026-12-22 (spec-sync step 3), before the Describe it, Paint over it and touch-up tools were added. Written requirements take precedence.

## 3. Element inventory

| # | Element | Type | Content / data source | Required | Validation |
|---|---|---|---|---|---|
| 1 | Method | Buttons | Automatic (AI), Describe it (AI), Paint over it (AI): "A reduced copy is sent to Dony's AI provider. Uses 1 of your 10 AI edits a day."; Solid background: "Runs in this browser." | Yes | Default Automatic (AI). |
| 1a | What do you want to print? | Text | Describe it only; example "only the cat, without the text" | Yes for Describe it | 1–200 characters. |
| 1b | Paint brush | Brush on the original | Paint over it only; "Paint over the part to keep. A rough shape is enough.", Brush size, Clear paint | Yes for Paint over it | — |
| 2 | Tolerance (5–100) | Number | Solid mode only | Yes for Solid | "Solid mode samples the top-left pixel and removes only matching border-connected pixels." |
| 3 | Remove background | Action | Run the method; "Removing background" | Yes | Artwork ≤ 10 MiB and ≤ 16 million pixels. |
| 4 | Original / Transparent result | Previews | "Press Remove background to see the result." | Yes | — |
| 4a | Touch up | Brushes on the result | "Bring back" (without the plain background), "Erase", Brush size, "Undo touch-ups" | No | After a result; no AI edit used. |
| 5 | Apply | Action | Replace the artwork in the draft | After a result | Result PNG ≤ 10 MiB. |
| 6 | Cancel | Action | Close without change | Yes | — |

## 4. States

| State | What the user sees | Trigger |
|---|---|---|
| Processing | "Removing background" | Running |
| Too detailed | "This artwork is too detailed to send. Use a smaller image." with "Use Solid background instead" | AI input over 4 MiB |
| No match | "AI could not find that part in your image. Describe it differently, paint over it, or use Crop & erase." | The AI reply does not match the artwork |
| Daily limit | "You have used today's 10 AI edits, or one is still running. Try again later; the tools that run in this browser stay available." | Limit reached (MFG-05 BR-017) |
| Failed | "Subject segmentation failed. Your draft is unchanged." / "Processing cancelled or timed out. Retry; your draft is unchanged." | Error |

## 5. Interactions and navigation

| # | Element | User action | System response | Goes to screen |
|---|---|---|---|---|
| 1 | Remove background | Activate | Show the result. | S21 |
| 1a | Bring back / Erase | Paint on the result | Restore or remove those pixels; "Undo touch-ups" returns to the first result. | S21 |
| 2 | Apply | Activate | Replace the artwork, keep its physical placement. | S20 |
| 3 | Cancel | Activate | Close. | S20 |

## 6. Screen-level rules

| Rule ID | Rule | Source |
|---|---|---|
| SR-001 | Check access and ownership on the server; never trust submitted customer, role, price, stage or status values. Apply the documented 401/403/404 behavior and field rules. | Project baseline |
| SR-002 | IDs are UUIDs; timestamps are UTC and displayed in Asia/Ho_Chi_Minh; money and quantities are integers. Mutations use expected versions and idempotency keys where specified. | Project baseline |
| SR-003 | The draft changes only on Apply; "Restore original" on S20 brings back the original artwork. | MFG-05 FR-014 |
| SR-004 | The AI reply only says which part to keep. That part is located in the original and cut from the original pixels; the result is never the AI's own picture. | MFG-05 BR-018 |

### Acceptance scenarios

1. Solid background removes border-connected pixels matching the top-left colour within the tolerance.
2. Cancel leaves the draft unchanged; Apply keeps the artwork's position and size.
3. Describing or painting only the word mark of a logo keeps exactly that word mark, in place and in its original colours.
4. Bring back on a logo with a plain background restores the letters without a white patch.

## 7. Linked requirements

| FR ID (from the module spec) | What this screen does for it |
|---|---|
| MFG-05/FR-014 | Background removal by automatic AI, description, painting or solid colour, with review, touch-up, apply, cancel and restore. |

## 8. Responsive and accessibility notes

Follow S20: 360px through desktop, navy/gold Dony storefront shell, labelled keyboard-operable tabs/buttons, visible focus and aria-live progress/errors. On narrow screens stack panels; make thumbnails horizontally scrollable and keep primary controls reachable. Text contrast >=4.5:1; controls >=24px. Images have descriptive alt text; alpha comparisons use a labelled checkerboard. Modal focus is trapped and restored to its trigger. Do not use colour alone for status.

## 9. Open questions

| # | Question | Blocking? | Status |
|---|---|---|---|
| 1 | Remaining screen behavior decisions? | No | Resolved by MFG-05 and the user-approved add-on scope. |

## Completion checklist

- [x] Route, actor, module, priority and illustrative image identified.
- [x] Fields, actions, ownership, validation and session boundaries defined.
- [x] Loading/error/retry/conflict/success states and navigation defined.
- [x] Acceptance scenarios and accessibility requirements defined.
