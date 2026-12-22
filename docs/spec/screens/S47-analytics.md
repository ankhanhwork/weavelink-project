# Screen Spec: S47 Analytics Dashboard

| Field | Value |
| --- | --- |
| Screen ID | `S47` |
| Screen name | Analytics Dashboard |
| Actor | Sales Admin |
| Priority | Should (MVP) for Overview; Journey & conversion, AI panel and exports are Could |
| Belongs to module | [MFG-11](../specs/spec-MFG-11.md) |
| Route | Overview `/admin/analytics` (menu "Analytics"); Journey & conversion `/admin/analytics/journey` (order cohorts) and `/admin/analytics/intents` (journey-intent and product-entry cohorts) |
| Mockup image | img/S47-01-analytics.png (Overview); img/S47-02-ai-analysis.png (view 02); img/S47-03-journey-conversion.png (view 03) |
| Status | Synced with the website 2026-12-22 (spec-sync step 2); AI panel updated for MFG-11 v1.7 on 2026-12-22; spec sync 2 (2026-12-22, Claude for Long): C-13 skipped samples and SERVICE_FEE cash; owner answers 2026-12-22 (C-03) |


## 1. Purpose

**Shown when:** The Sales Admin opens Analytics from the staff menu: "Dony Analytics — Insights on orders, revenue and customer growth across all Dony operations." Two report tabs, Overview and Journey & conversion, share an "Analyze with AI" panel and an export panel. Times are Asia/Ho_Chi_Minh (GMT+7).

**The user leaves this screen when:** They switch tab, open an order from a waiting list (pipeline case S54), or follow a staff-menu link.

## 2. Mockups

![S47 Overview mockup](img/S47-01-analytics.png)

![S47 AI analysis mockup](img/S47-02-ai-analysis.png)

![S47 Journey and conversion mockup](img/S47-03-journey-conversion.png)

Screenshot of the live website at 1440 × 900 with synthetic demo data, captured 2026-12-22 (spec-sync step 3). Written requirements take precedence. The AI analysis image (view 02) predates Chat history, New chat and proposed figures.

## 3. Element inventory and layout

### 3.1 Shared frame

| # | Element | Type | Content / data source | Required | Validation |
|---|---|---|---|---|---|
| 1 | Header | Heading | "Dony Analytics"; timezone "Asia/Ho_Chi_Minh (GMT+7)" | Yes | — |
| 2 | Report tabs | Tabs | Overview / Journey & conversion | Yes | Filters are remembered per tab. |
| 3 | Analyze with AI | Drawer | "Chat history" ("Saved conversations"), "New chat"; question box "Ask about these metrics…", Suggested questions, chat of questions and answers with "Source:" and "Caveats", "From a previous report"; proposed periods and filters with "Show these figures" | Could | Question 3–500 characters. Every figure comes from a saved result; supported questions and limits in MFG-11 §5.5. |
| 4 | Export this report | Panel | Dataset, Format (CSV / Excel (.xlsx)), "Download file"; "Uses this saved report’s dates and data, even with unapplied filter changes." | Could | "Load a report before exporting."; "Export failed ({code}). Retry the same request for a temporary failure." |

### 3.2 Overview

| # | Element | Type | Content / data source | Required | Validation |
|---|---|---|---|---|---|
| 1 | Filters | Toolbar | Period ("Last 12 months" or "Choose dates", "Through (inclusive)"), Product ("All products"), Organization ("All organizations"), Buyer segment ("All segments", Business buyers, Individual buyers); Apply, Clear filters | No | Date range at most 366 days within the last 12 months (MFG-11 FR-001). |
| 2 | Key metrics | Tiles | Order revenue, Cash collected, Orders, New customers, Cancelled orders, Design fees | Yes | "Net negative (refunds exceed revenue)" shown when negative. Cash collected includes accepted deposit, balance and service-fee (cancellation fee) payments (MFG-11 BR-001, C-13). |
| 3 | Charts | Charts | "Recognized order revenue by period", "Net cash collected by period", "Created orders and new customers by period" (left / right axis) | Yes | — |
| 4 | Revenue composition | Table | Component, Amount, Share: Product revenue (excl. design fee), Design fee (included), Total order revenue | Yes | "Shares are not shown because revenue is zero or negative…" |
| 5 | Daily data table and coverage | Table | Local date, Orders, New customers, Revenue, Net cash | Yes | — |
| 6 | Notes on calculations | Text | Recognized revenue = completed-order amounts less recognized refunds; Cash collected = accepted payments less refunds; design fee included once; cancelled orders; customer counts; "Payments and refunds are simulated" | Yes | — |
| 7 | Records | Table | Order, Product, Status, Order total (VND); "No matching orders." | Yes | — |

### 3.3 Journey & conversion

| # | Element | Type | Content / data source | Required | Validation |
|---|---|---|---|---|---|
| 1 | Filters | Toolbar | Unit (Order, Journey, Product-page entry), Template (Self-design, Existing-design checkout, Design service), Product, Period, Follow-up days ("Fixed follow-up"); Apply, Clear filters | No | — |
| 2 | Cohort summary | Tiles | Eligible, Started, Reached …; "Same eligible cohort population at every stage" | Yes | "Each cohort unit counts once. Not-yet-progressed units are not classified as abandoned." |
| 3 | Stage chart | Bar chart | "Achieved stages; select a stage for detail" | Yes | An order that skips the sample passes "Physical sample approved" when the sample is skipped and keeps counting in later stages (MFG-11 §5.3, C-13). |
| 4 | Full stage table, coverage and limitations | Table | Stage, Observation, Coverage; "Authenticated customers only", "Guest browsing is not tracked" | Yes | — |
| 5 | Current order waiting | Table | "Current order states", Responsible party, Waiting age, "Median wait", Sample cycles, Evidence, "View order …"; "How waiting time is measured" | Yes | "No matching orders." |

## 4. States

| State | What the user sees | Trigger |
|---|---|---|
| Loading | "Loading authorized order history…" / "Loading authorized conversion evidence…" / "Loading saved records…" | Report runs |
| Old saved result | "Unavailable in this older saved result. Refresh to create a new result." | Result format changed |
| Saved result | "Reports cover the rolling last 12 calendar months… This saved result expires {time}." | Result shown |
| Error | Message with "Retry" | Read failure |
| AI proposal | "This needs figures outside the open report:" with periods, filters and "Show these figures" | Question needs another period, product or buyer group |
| No saved chats | "No saved conversations yet." | Chat history opened before any saved answer |
| Chat not saved | "This answer could not be saved to your chat history." | Save failure; the answer is still shown |
| History unavailable | "Chat history could not be loaded. Close and reopen the chat to retry." | History read failure; questions still work |

## 5. Interactions and navigation

| # | Element | User action | System response | Goes to screen |
|---|---|---|---|---|
| 1 | Apply | Activate | Creates a saved report result for the filters | S47 |
| 2 | Tab | Activate | Switch report | S47 |
| 3 | Analyze with AI | Open, ask | Restores the chat in use or the account's latest chat; answers from the saved result or proposes other figures | S47 |
| 3a | Show these figures | Activate | Runs the proposed query as new saved results and shows the answer; the report on screen does not change | S47 |
| 3b | Chat history | Activate, choose a chat | Lists the account's saved chats, newest activity first; opens the chosen chat | S47 |
| 3c | New chat | Activate | Starts an empty chat; it is listed after its first saved answer | S47 |
| 4 | Download file | Activate | Export job, then download | — |
| 5 | View order | Activate | Pipeline case | S54 |

## 6. Screen-level rules and acceptance scenarios

| Rule ID | Rule | Source |
|---|---|---|
| SR-001 | Check access and ownership on the server; never trust submitted customer, role, price, stage or status values. Apply the documented 401/403/404 behavior and field rules. | Project baseline |
| SR-002 | IDs are UUIDs; timestamps are UTC and displayed in Asia/Ho_Chi_Minh; money and quantities are integers. Mutations use expected versions and idempotency keys where specified. | Project baseline |
| SR-003 | Sales Admin only. Guest behaviour is not collected. | MFG-11 |
| SR-004 | Pending payment attempts are never revenue; payments and refunds are simulated. | MFG-07, MFG-11 |
| SR-005 | Exports and AI answers use saved results, not unapplied filters. Figures outside the open report are queried only after the Sales Admin confirms them. | MFG-11 |
| SR-006 | AI chats are saved per Sales Admin account; no other account can read them. Proposals and errors are not saved. | MFG-11 D-04 |

### Acceptance scenarios

1. A period longer than 366 days is refused with `INVALID_FILTER`.
2. Refunds larger than revenue show "Net negative" and no shares.
3. Exporting after changing filters without Apply still exports the saved result.
4. After a page reload, opening Analyze with AI shows the latest saved chat; New chat starts empty and the earlier chat stays in Chat history.
5. A question about another period shows the proposed period first and returns figures only after "Show these figures".

## 7. Linked requirements

| FR ID (from the module spec) | What this screen does for it |
|---|---|
| MFG-11 | Overview, journey and conversion, AI panel with saved chats, exports. |

## 8. Responsive and accessibility notes

Support 360px through desktop; stack columns and use labelled horizontal-scroll tables on narrow screens. Controls are keyboard-operable with visible focus, logical headings, associated form labels, and aria-live status/error announcements. Text contrast is at least 4.5:1 (large text 3:1); pointer targets are at least 24px. Preserve user-entered data after recoverable failures. Confirm destructive actions, disable duplicate submit while pending, and enforce idempotency on the server.

## 9. Open questions

| # | Question | Blocking? | Status |
|---|---|---|---|
| 1 | The order funnel treats orders that skip the sample as a coverage gap; see C-13 in `docs/build/spec-sync.md`. | No | Resolved 2026-12-22 (C-13): skipped samples keep counting; see element 3.3-3. |
| 2 | The Overview limitations text still says "Net cash is accepted deposit/balance…", although cash now also includes service-fee payments (C-13). Update the on-screen text? | No | Open |

## Completion checklist

- [x] Route, actor, module, priority, and mockup status are identified.
- [x] Element fields, actions, validation, and data ownership are documented.
- [x] Loading, empty, error, success and conflict states are documented.
- [x] Navigation and acceptance scenarios are explicit.
- [x] Responsive and accessibility requirements are documented in this screen.
