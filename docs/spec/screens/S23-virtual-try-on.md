# Screen Spec: S23 Virtual Try On

| Field | Value |
|---|---|
| Screen ID | `S23` |
| Screen name | Virtual Try On |
| Actor | Customer owner |
| Priority | Should (MVP) |
| Belongs to module | [MFG-05](../specs/spec-MFG-05.md) |
| Route | `/designs/new?product_id={id}&mode=try-on` |
| Mockup image | img/S23-01-virtual-try-on.png |
| Status | Resolved implementation specification; synced with the website 2026-12-22 |


## 1. Purpose

**Shown when:** The Customer switches S20 to "Try on". Two options (MFG-05 FR-016):

- **Try on · model photos / synthetic presets**: the design on prepared model photos; no personal photo and no AI request.
- **Try on with your photo**: the Customer adds a photo (choose a file or take one with the camera) and, after consenting, an AI provider creates a preview of them wearing the design. This option can be turned off ("Personal photo try-on is turned off").

**The user leaves this screen when:** They switch to Design or Mockups.

## 2. Mockup

![S23 screen mockup](img/S23-01-virtual-try-on.png)

Screenshot of the live website at 1440 × 900 with synthetic demo data, captured 2026-12-22 (spec-sync step 3). Written requirements take precedence.

## 3. Element inventory

| # | Element | Type | Content / data source | Required | Validation |
|---|---|---|---|---|---|
| 1 | Model photos | Gallery | Synthetic person presets with the design | Yes | No AI request. |
| 2 | Add photo | Actions | "Choose a photo", "Use camera" → "Take photo" / "Use this photo" | For personal try-on | PNG/JPEG/WebP, ≤ 10 MiB, ≤ 16 million pixels; camera errors explained (not allowed, not found, in use). |
| 3 | About your photo | Consent text | Explains sending the photo to the AI provider | Yes | Explicit consent before sending. |
| 4 | Try on me | Action | "Creating your preview. Please wait a moment." | Yes | "The provider may still finish and bill the request." on cancel. |
| 5 | Preview gallery | Images | All previews of this page session with "Current design" or "Earlier design" label; Previous/Next; Show original / Show preview | Yes | Kept while the page is open, not stored on the server. |
| 6 | Download | Actions | "Download this preview", "Download your photo" | No | Browser download. |
| 7 | Try on again / Try on again with new design | Actions | New request | No | — |
| 8 | Remove photo | Action | Remove the photo from the page | No | — |
| 9 | Disclaimer | Text | "AI preview for illustration only; not a size, fit or colour guarantee." | Yes | — |

## 4. States

| State | What the user sees | Trigger |
|---|---|---|
| Creating | "Creating preview" | Request pending |
| Failed | "Try-on failed. Your design is unchanged." | Error |
| Turned off | Personal try-on hidden; model photos only | Feature disabled |

## 5. Interactions and navigation

| # | Element | User action | System response | Goes to screen |
|---|---|---|---|---|
| 1 | Try on me | Activate | Send the photo and a derived garment image to the AI provider; show the result. | S23 |
| 2 | Design / Mockups tab | Activate | Switch mode. | S20 / S22 |

## 6. Screen-level rules

| Rule ID | Rule | Source |
|---|---|---|
| SR-001 | Check access and ownership on the server; never trust submitted customer, role, price, stage or status values. Apply the documented 401/403/404 behavior and field rules. | Project baseline |
| SR-002 | IDs are UUIDs; timestamps are UTC and displayed in Asia/Ho_Chi_Minh; money and quantities are integers. Mutations use expected versions and idempotency keys where specified. | Project baseline |
| SR-003 | The personal photo is sent only after consent and is not stored with the design. | MFG-05 FR-016 |

### Acceptance scenarios

1. Model photos work without any photo or AI request.
2. After the design changes, earlier previews stay in the gallery labelled "Earlier design".
3. A photo over 10 MiB is refused before any request.

## 7. Linked requirements

| FR ID (from the module spec) | What this screen does for it |
|---|---|
| MFG-05/FR-016 | Presets and consent-gated AI try-on with camera, gallery and download. |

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
