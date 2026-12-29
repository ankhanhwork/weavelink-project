# Screen Spec: S13 Notification Panel

| Field | Value |
|---|---|
| Screen ID | `S13` |
| Screen name | Notification Panel |
| Actor | Authenticated user (Customer on the storefront; Dony employee on the staff portal) |
| Priority | Must (MVP) |
| Belongs to module | [MFG-01](../specs/spec-MFG-01.md) |
| Route | `/notifications?return_to={route}` on both portals; the same panel also opens as a popover from the bell in the header account menu |
| Mockup image | img/S13-01-notifications.png |
| Status | Resolved implementation specification; synced with the website 2026-12-22. Updated 2026-12-22 by Claude (spec sync 2, for Long): batch shortfall and cancellation notices, pay-then-confirm cancellation notices, no notice for the automatic digital approval. spec sync 3 (code at `4a17a2ec`, 2026-12-22): the Customer sees the sample-shipped notice; notices follow the header language. Owner answers 2026-12-22 applied (C-28, C-36, C-42). |


## 1. Purpose

**Shown when:** A signed-in user opens the bell in the header (popover) or the `/notifications` page. The panel lists the user's persisted in-app notifications. Business notifications (orders, designs, contracts, cancellations, system configuration) live in this inbox (MFG-01 FR-012, BR-010); only order placed and delivery verified also send an email (owner decision 2026-12-22). A visitor without a session is sent to the portal sign-in route with `return_to` back to this page.

**The user leaves this screen when:** They open a notification (the target route), close the panel (popover closes; the page returns to the validated `return_to` or `/`), or follow another menu route.

## 2. Mockup

![Screen mockup](img/S13-01-notifications.png)

Screenshot of the live website at 1440 × 900 with synthetic demo data, captured 2026-12-22 (spec-sync step 3). Written requirements take precedence.

## 3. Element inventory

| # | Element | Type | Content / data source | Required | Validation |
|---|---|---|---|---|---|
| 1 | Heading | Heading | "Notifications" with an unread badge (99+ cap) | Yes | Badge shown only when unread > 0. |
| 2 | Close | Icon button / link | "Close notifications" | Yes | Popover: closes and returns focus to the bell. Page: goes to `return_to` (allowlisted) or `/`. |
| 3 | Filter | Toggle buttons | All / Unread | Yes | Switching resets to page 1. |
| 4 | Mark all read | Action | Shown when unread > 0; "Saving…" while pending | Conditional | Idempotent; marks every owned unread notification read. |
| 5 | Notification row | Link or button | Unread dot; "{reference} · {title}"; body; time (vi-VN, Asia/Ho_Chi_Minh); "Earlier updates: {n}" when grouped. Stored notices are shown in the chosen header language (Vietnamese or English) | Yes | Reference is the order number (MFG-06 BR-017) or another business reference, never a UUID. |
| 6 | Grouping (staff) | Server rule | One row per order for a staff member's updates; `earlier` counts the hidden older updates | Yes | MFG-01 BR-010. |
| 7 | Hidden events | Server rule | Events the reader caused, or routine for the reader, are not listed (they stay stored). The Customer does see the notice that the sample was shipped | Yes | MFG-01 BR-010. |
| 8 | Pagination | Pager | "‹ Page {n} of {pages} ›", 20 rows per page | Conditional | Shown when more than one page. |
| 9 | Open notification | Row action | `/api/notifications/{id}/open` marks read, reauthorizes the target and redirects | Yes | A row with no reachable target is a button that only marks read in place. |
| 10 | Error | Alert | "{code}: {message} · {request_id}" with Retry and "Sign in again" | Conditional | Read failure or expired session. |

## 4. States

| State | What the user sees | Trigger |
|---|---|---|
| Loading | "Loading notifications…" | Read in progress |
| Empty | "You are all caught up." | No row for the filter |
| List | Rows, filter, Mark all read and pager as applicable. | Read succeeds |
| Error | Element 10. | Read fails |
| Not signed in | Redirect to `/login` or `/staff/login` with `return_to`. | No session |

## 5. Interactions and navigation

| # | Element | User action | System response | Goes to screen |
|---|---|---|---|---|
| 1 | All / Unread | Activate | Reload page 1 with the filter. | S13 |
| 2 | Mark all read | Activate | Persist read_at on all unread rows; idempotent. | S13 |
| 3 | Open notification | Activate the row | Mark read, reauthorize the target, redirect. | Target route (for example S35, S26, S40, case page S54, S46, S49) or S13 |
| 4 | Close | Activate | Close popover / return. | Origin |

### Notification sources (current website)

- **Customer**: order lifecycle events of their own orders (quote, sample, contract ready, payment results, shipment, cancellation request decisions, batch status), design-request decisions and final design delivery. When a batch falls short or is cancelled, each Customer with a reserved, ready or signed place gets one notice: "Your batch is short" ("The batch did not reach its quantity. Open your order to wait or to order alone.") or "Your batch was cancelled" ("Open your order to order alone or to cancel it."), opening the order, or My orders when the order is unknown (owner answer C-17). A lower price at close sends "Your batch price went down"; an order that no later batch can deliver in time gets "No later batch fits your date". Sales Admin gets "A batch closed: make its contracts" (MFG-10 v5.6). When Sales Admin confirms a paid cancellation the Customer gets "Your cancel request was updated". The digital approval recorded automatically when an order is placed sends no notice (MFG-06 BR-010). Payloads omit CRM notes and internal discussion.
- **Sales / Sales Admin**: lead assignment, new design requests, order events grouped per order, cancellation requests, design-service events; active Sales Admins are told of a pay-then-confirm cancellation: "Cancellation fee paid" ("Check the payment, then confirm the cancellation.") or "Customer cancelled" ("The customer cancelled. No fee was due."), opening the case page (MFG-06 BR-013); when the cancellation is of a design request, the lead's Sales owner gets the same notice, opening the lead (C-36); Sales Admin also receives refund-required and system configuration activation notices (MFG-12 FR-008).
- **System Admin**: system configuration activation notices.

An old notification never bypasses current ownership or assignment checks. Marking a notification read does not approve a design, accept a fee, approve a cancellation or change a stage.

## 6. Screen-level rules

| Rule ID | Rule | Source |
|---|---|---|
| SR-001 | The server lists only the session owner's notifications; a submitted recipient is ignored. | MFG-01 FR-012 |
| SR-002 | Timestamps are UTC and displayed in Asia/Ho_Chi_Minh. | Project baseline |
| SR-003 | Opening a target rechecks authorization at the target route. | MFG-01 FR-012 |
| SR-004 | The in-app inbox is the authoritative business notification channel; only order placed and delivery verified also send an email (owner decision 2026-12-22). | MFG-01 (v1.1) |

### Acceptance scenarios

1. A user sees only their own notifications, 20 per page; All/Unread filters work; repeated Mark all read is idempotent.
2. Opening an unauthorized or stale target is blocked after a fresh server access check.
3. An event the reader caused does not appear in their list.
4. For a staff member, several updates of one order appear as one row with "Earlier updates: n".

## 7. Linked requirements

| FR ID (from the module spec) | What this screen does for it |
|---|---|
| MFG-01/FR-012 | List the owner's notifications with unread count, All/Unread filter, 20 per page, hidden own-action events, staff grouping and reauthorized links. |
| MFG-01/FR-013 | Mark an owned notification, or all unread, read idempotently. |
| MFG-01/BR-010 | Hide and group notifications. |


## 8. Responsive and accessibility notes

Support 360px through desktop; stack columns and use labelled horizontal-scroll tables on narrow screens. Controls are keyboard-operable with visible focus, logical headings, associated form labels, and aria-live status/error announcements. Text contrast is at least 4.5:1 (large text 3:1); pointer targets are at least 24px. Preserve user-entered data after recoverable failures. Confirm destructive actions, disable duplicate submit while pending, and enforce idempotency on the server.

## 9. Open questions

| # | Question | Blocking? | Status |
|---|---|---|---|
| 1 | No unresolved screen behavior questions remain; routes, fields, permissions, and defaults are resolved in this specification and its linked module requirements. | No | Resolved |

## Completion checklist

- [x] Route, actor, module, priority, and mockup status are identified.
- [x] Element fields, actions, validation, and data ownership are documented.
- [x] Loading, empty, forbidden, error, retry, success, and conflict states are documented.
- [x] Navigation and acceptance scenarios are explicit.
- [x] Responsive and accessibility requirements are documented in this screen.
- [x] No unresolved screen-level decisions remain.
