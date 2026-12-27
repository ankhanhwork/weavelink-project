# MVP Scope v2: WeaveLink

| Field | Value |
|---|---|
| Status | Approved by Client, 2026-09-30; synced with the website 2026-12-22 (spec-sync step 5; spec sync 2 with the code at `1ae5be3d`, 2026-12-22, Claude (spec sync 2, for Long)); label changes in section 7 accepted by the owner 2026-12-22 (spec-sync C-18); owner answers 2026-12-22 (C-01, C-03, C-05) |
| Role | Single source for MVP release priority. Module specs, `docs/spec/docs/screen-list.md` and screen Priority fields use the same labels. |
| Size | 12 modules, 54 use cases (53 active), 125 function IDs (119 active), 58 screens (54 on the website) |

## 1. Priority labels

### 1.1 Problem and target users

**Problem.** Dony is a made-to-order garment factory. Before WeaveLink, design and order coordination ran through phone, Zalo, email and chat: designs, quantities, sample decisions, contracts and payments were scattered across conversations, customers could not see where their order stood, and staff had no single view of each customer case. Small orders were expensive because each one was cut and sewn on its own.

**Target users.**

- **Customers** commissioning garments: a Business Buyer ordering uniforms or garments for an organisation (B2B), or an Individual buyer ordering for themselves, family or a group, from 10 garments (B2C).
- **Dony staff:** Sales (their own assigned customers), Sales Admin (products, Sales Pipeline, orders, contracts, payments, batches, analytics) and System Admin (staff accounts and system settings).

**Core value.** WeaveLink replaces scattered coordination with one traceable path from product discovery and design to contract, payment, production and delivery. Customers design on the website or ask Dony to design, always see the next step of their order, and can join a batch to pay less for a small order. Staff see every design request and order as part of one lead in the Sales Pipeline. AI helps customers choose and preview products and helps Sales Admin read analytics, but never changes business records.

**MVP scope in one line.** Must is the end-to-end order path: sign up → choose a product → design → order (the digital design is approved when ordering) → approve physical sample (when required) → sign contract → pay deposit → production and delivery → pay balance → complete.

- **Must**: required for the end-to-end order path above.
- **Should**: built immediately after Must; includes the AI features.
- **Could**: built only if time allows.
- **Won't**: excluded from the MVP. S49 and S50 were built later as an **extension**, after the Must order path (roadmap R9 follows R1–R7), and are not part of the MVP done criteria in section 6.

The website now implements every item in sections 2–5, including Should, Could and Won't items, and no route returns 404 for being unreleased. The labels still record release priority. Section 7 lists labels that changed after approval.

### 1.2 Initial MVP scope baseline

The following initial MVP scope was reviewed and adopted by Group B as the baseline for refinement. It records the original release priorities before the detailed specification work and is kept unchanged as history (for example, VNPay was later replaced by simulated payment).

| Priority | Feature / item | Notes |
|---|---|---|
| Must | Role-based Authentication & Access (Customer, Sales Consultant, Company Admin) | Foundation — every other feature depends on secure, role-aware access (MFG-01). |
| Must | Product Catalog (browse, search, view product detail) | Entry point for customers to find a base product to customize (MFG-04). |
| Must | Product Design Workspace (self-design, upload artwork, preview, save design) | Core value proposition — replaces scattered email/chat design specifications, Dony's primary operational pain point (MFG-05). |
| Must | Order & Payment (checkout, VNPay integration, order creation) | Core revenue flow — must work before design and order has value (MFG-06). |
| Should | Order Tracking & Status Updates (customer order list/detail, admin status update) | Addresses reactive customer service; early orders can otherwise be tracked manually (MFG-07). |
| Should | Digital Contract Generation & E-signature | Builds trust for business clients; emailed or paper contracts are an acceptable launch stopgap (MFG-09). |
| Could | Order Optimization / Merge (batch small orders into one production run) | Addresses high operational overhead after sufficient order volume exists (MFG-10). |
| Could | Paid Design Service Request (consultant-assisted design) | Alternative to self-design for complex custom-design customers (MFG-05). |
| Could | Sales Consultant assignment & task dashboard | Needed when consultation volume justifies a dedicated queue (MFG-08). |
| Won't | Data Analytics dashboard & data export | Deferred until there is sufficient order history to analyse (MFG-11). |
| Won't | Company Accounts & System Operations (multi-admin roles, system logs, backup/restore) | A single admin login is sufficient at launch; full account and system administration is deferred (MFG-03, MFG-12). |

### 1.3 Scope refinement rationale

After the initial scope baseline, Group B refined the MVP during detailed specification and data-model work. The refinement decomposes broad features into testable module, function and screen commitments; makes the end-to-end made-to-order path executable; and adds supporting capabilities required to complete that path safely, including account recovery, notifications, digital and physical approval steps, contract generation and signing, deposit and balance payment, and staff order operations. New AI and operational features remain in Should, Could or Won't unless they are necessary to complete the Must path. The detailed scope below is the approved working scope for this repository and remains traceable to its owning modules, functions and screens. On 2026-12-22 the rows were synced with what the website does; the release labels were kept, except those listed in section 7.

## 2. Must

| # | Item | Module | Screens | Functions | MVP scope |
|---|---|---|---|---|---|
| M-1 | Customer sign-up, email verification, login, logout, password recovery | MFG-01 | S04–S07 | F-USER-001 → 011 | Email/password only; Supabase Auth sends the verification email (link or 6-digit code at `/verify-email`) and the reset email |
| M-2 | Staff login and password recovery | MFG-01 | S08–S10 | F-USER-004, 005, 007 → 011 | Login routes each role to its workspace; invitation acceptance on `/staff/invitation` is Could (C-5) |
| M-3 | Home, catalog, product detail | MFG-04 | S01, S14, S15 | F-PROD-001, 002 | Bilingual storytelling Home; catalog with filters, sort and pagination; detail with 360° view, tier prices and options |
| M-4 | Self-design tool | MFG-05 | S20 | F-DES-001 → 003, F-DES-022 | Front/back, up to 5 artworks including text saved as images, mm placement, printing down to the hem inside the garment outline, no-print zones checked in the editor, on Save and at ordering, immutable saved versions |
| M-5 | Saved-design gallery | MFG-05 | S25 (Saved tab) | F-DES-004 (Saved) | Product and Status filters, grid or table; the Requested tab is Could (C-2) |
| M-6 | Create order, quote, order summary | MFG-06 | S30, S33, S58 | F-PAY-001 → 003 | Order alone; form prefilled from the latest order; 30-minute server quote; above the product's maximum a quote request priced by Sales Admin for 7 days and ordered from My quote requests (S58); logos checked for 150 dpi; the digital approval is recorded when the order is placed; order keeps its own design files; the batch choice S31 is Should (SH-12) |
| M-7 | Customer orders | MFG-06, MFG-07 | S34, S35 | F-ORD-001 → 004; F-PAY-007, F-PAY-008 | Order cards with progress and next step; sample approval; a changed sample is agreed with Dony outside the website (BUG-61, 2026-12-22) (digital approval only for orders placed before 2026-12-22); receipt confirmation; cancellation, cancellation requests and pay-then-confirm cancellation (MFG-06 BR-013); 5-minute order timer for receipt auto-confirmation and overdue notices |
| M-8 | Staff orders | MFG-07 | S36, S37 (merged into the S27/S28 List view and the S54 case page, spec-sync C-04) | F-ORD-005 → 007 | Sales Admin runs sample, production, shipping, delivery evidence and receipt confirmation on the Customer's behalf; Sales is read-only on assigned customers |
| M-9 | Contract generation and signing | MFG-09 | S39, S38 (contract section of S35) | F-CONTR-003, 004, 005, 008, 009 | Sales Admin generates from the Active template for the buyer's language and type; the Customer consents, types the matching name, re-enters the password and enters a 10-minute signing code; not a certified digital signature |
| M-10 | Simulated deposit and balance | MFG-06 | S40 | F-PAY-004 → 006 | Classroom simulation ("Simulate success" / "Simulate failure"); no bank or VNPay; repeated outcomes never settle twice; staff cannot mark an order paid |
| M-11 | In-app notifications | MFG-01 | S13 | F-USER-012, 013 | Both portals; list, unread filter, mark read, reauthorized links; staff updates grouped per order; business email only for order placed and delivery verified, sent to the order's contact email (owner decision 2026-12-22) |

### 2.1 MVP rules (MFG-06 BR-019) — retired

BR-019 allowed a shortened MVP: cancellation only before a deposit, no in-system refund, no 3-day auto-confirmation timer, no Overdue automation and one seeded Sales assignment. The website runs the full rules instead, so BR-019 is retired (MFG-06 v2.2):

| # | Former MVP rule | Rule on the website |
|---|---|---|
| R-1 | Cancellation only before a successful deposit | MFG-06 BR-013: cancel at once while nothing is chargeable; otherwise a cancellation request, decided by Sales Admin, up to `Confirmed` |
| R-2 | Late deposit on a Cancelled order flagged for manual refund | Refunds are requested in the system and Sales Admin records the simulated outcome (MFG-06 FR-005) |
| R-3 | No receipt timer | Receipt auto-confirms 3 days after verified delivery evidence (MFG-06 BR-007, FR-008) |
| R-4 | `balance_due_at` displayed only | One Overdue notice is sent; no late fee (MFG-06 BR-014, FR-008) |
| R-5 | One seeded Sales assignment | Sales Admin assigns leads in the Sales Pipeline (MFG-08) |

### 2.2 Required seed data

- At least one Published product with variants, sizes, colours, materials, print options, volume-tier prices, images and design rules.
- Active contract templates for the buyer types and languages offered (MFG-09 BR-007).
- Accounts: one Sales Admin, one Sales, one System Admin, one verified Customer.
- One `CustomerAssignment` for the demo Customer and demo Sales.
- All data is synthetic; no real personal data or live credentials.

## 3. Should

| # | Item | Module | Screens | Functions | Scope |
|---|---|---|---|---|---|
| SH-1 | AI Compare | MFG-04 | S14, S15 | F-PROD-013 | 2–3 Published products of one garment type in the Dony AI chat; signed-in Customers only |
| SH-2 | AI shopping assistance | MFG-04 | S14, S15 | F-PROD-014, F-PROD-015 | Signed-in questions about Published products and verified Dony shopping policies in the same chat; account conversation history and suggested questions |
| SH-3 | AI virtual try-on | MFG-05 | S23 | F-DES-016 | Synthetic model photos for everyone; personal or camera photo only after explicit consent and where turned on; kept only while the page is open; can be downloaded; never a design asset or order attachment |
| SH-4 | Artwork tools: background removal, vector logo, crop and erase | MFG-05 | S20, S21 | F-DES-014, F-DES-023, F-DES-024 | Remove a background automatically, by description, by painting or by solid colour; turn a logo into a vector (SVG) that staff can download; crop and erase by hand; review/apply/cancel; placement unchanged; ten AI edits per Customer and day |
| SH-5 | Mockups | MFG-05 | S22 | F-DES-015 | 3D model with 360° turn and shaped views for modelled garment styles, calibrated photos for the others; approval PDF |
| SH-6 | Keyword search and Product Finder | MFG-04 | S14 | F-PROD-003, 012 | |
| SH-7 | Profile and change password | MFG-02 | S11, S12 | F-PROF-001 → 005 | Both portals; email change for staff only |
| SH-8 | Product administration | MFG-04 | S16–S18, S52, S53 | F-PROD-004 → 011, F-PROD-016, F-PROD-017 | Includes category management (S52) and the read-only Sales product list (S53) |
| SH-9 | Payment list and reconciliation | MFG-06 | S41, S42 | F-PAY-005 (reconcile, refunds) | Sales Admin records simulated reconciliation and refund outcomes |
| SH-10 | Contact | — | S03 | — | Read-only page with a map, call, Zalo, email and social links; About was removed on 2026-12-20 (`/about` redirects to `/`) |
| SH-11 | Analytics Overview | MFG-11 | S47 (Overview) | F-DA-001, 002 (Overview) | Revenue, cash, orders, cancellations, new customers; no funnel or AI |
| SH-12 | Batch choice | MFG-10 | S31 | F-MER-001 → 003 | Order alone or Join a batch with Batch policy acceptance; label changed from Could, see section 7 |

The AI features run as n8n workflows that call OpenAI models; each has a call budget or concurrency limit. If an AI service is unavailable, the feature shows a safe error and the Must path is unaffected.

## 4. Could

| # | Item | Module | Screens | Functions |
|---|---|---|---|---|
| C-1 | Design-rules editor (garment surfaces and no-print zones) | MFG-04 | S19 | F-PROD-007, 008 (rules) |
| C-2 | Offline design service and final-design publication | MFG-05 | S24, S25 (Requested), S26, S29, S54 (Design service tab) | F-DES-005 → 013, 019, 020 (017, 018, 021 retired) |
| C-3 | Sales Pipeline, assignment, case page, large-order quote pricing and customer CRM; activation of accounts created by Add lead | MFG-08, MFG-01 | S27, S28, S54, S55, S56, S59 | F-SALES-001 → 011, F-USER-014 |
| C-4 | Contract template administration and regeneration | MFG-09 | S43–S45 | F-CONTR-001, 002, 006, 007 |
| C-5 | Staff accounts, invitation acceptance and Customer accounts | MFG-03 | S48, S08 (invitation), S51 | F-ACC-001 → 009 |
| C-6 | Full cancellation/refund, auto-confirmation timer and Overdue — moved to Must (M-7) on 2026-12-22 | MFG-06, MFG-07 | S35, S42, S54 | MFG-06 FR-007, FR-008 (F-PAY-007, F-PAY-008) |
| C-7 | Analytics journey and conversion, prompt analysis and export | MFG-11 | S47 | F-DA-003, 004, 006 |
| C-8 | Batch production planning (formerly Order merge), including paid orders added to a batch's run; the customer batch choice S31 is SH-12 | MFG-10 | S46; S32 removed 2026-12-22 (spec-sync C-02) | F-MER-004 → 008 |

C-6 stays listed so its ID is kept; MFG-06 BR-019 was retired and the website runs only the full rules (section 2.1). See section 7.

## 5. Won't (built later as an extension)

| Item | Module | Screens | Status on the website |
|---|---|---|---|
| System configuration | MFG-12 | S49 | Built (F-SYS-006 → 008): typed settings saved as a new active version after password confirmation; backup and restore are not offered (F-SYS-003 → 005 retired) |
| System log viewer | MFG-12 | S50 | Built (F-SYS-001, 002): redacted audit events with filters and search |

## 6. MVP done criteria

- A demo Customer completes: sign up → design → order (digital approval recorded) → sample receipt and approval (when required) → contract → simulated deposit → receipt → simulated balance → `Completed`.
- A Customer who is unhappy with the sample agrees the next step with Dony outside the website; until the sample is approved the order stays at `SampleShipped` and no contract can be made, unless the order is cancelled (BUG-61, 2026-12-22).
- No gate can be skipped (contract before sample approval, deposit before contract, balance before receipt).
- Deposit plus balance equals the contract total in integer VND; a repeated simulated outcome never settles twice.
- Cancellation follows MFG-06 BR-013: direct while nothing is chargeable, otherwise through a cancellation request decided by Sales Admin; fees owed are kept from the refund or paid as a service fee; an order from a design-service request or with a sample record is cancelled only after a Sales Admin confirms the fee the Customer paid (pay-then-confirm).
- Sales sees only assigned-customer orders; Sales Admin sees all; a Customer sees only their own orders.

## 7. Label changes after approval

These labels differ from the scope approved on 2026-09-30. They follow the module and screen specs synced with the website; the owner accepted them on 2026-12-22 (spec-sync C-18). The rows marked "spec sync 2" were added after that answer and still need the owner's confirmation.

| Item | Approved label | Current label | Reason |
|---|---|---|---|
| S31 Batch choice (F-MER-001 → 003) | Could (C-8 Order merge) | Should (SH-12) | Screen spec S31 relabelled when S31 became the Order alone / Join a batch step of Batch v5 (2026-12-22) |
| Cancellation requests, refunds, receipt timer, Overdue notice (MFG-06 FR-007, FR-008) | Could (C-6) | Must (M-7) | MFG-06 BR-019 retired: the website runs only the full rules on the order path |
| No-print zone check (F-DES-022) | — (new) | Must (M-4) | DBIZ3 extension added with MFG-05 FR-022 |
| Vector logo (F-DES-023), crop and erase (F-DES-024) | — (new) | Should (SH-4) | DBIZ3 extensions added with MFG-05 FR-023, FR-024 (2026-12-22) |
| Dony AI history (F-PROD-015), categories S52 (F-PROD-016), Sales product list S53 (F-PROD-017) | — (new) | Should | DBIZ3 extensions in MFG-04 |
| Customer accounts S51 (F-ACC-009), case page S54 (F-SALES-009), customer directory and profile S55/S56 (F-SALES-010) | — (new) | Could | DBIZ3 extensions in MFG-03, MFG-08 and MFG-05 |
| S57 Design request triage | Could | Could — merged into S54 2026-12-22 | Owner removed the page; assessment and cancellation confirmation happen on the case page (spec-sync C-05) |
| S02 About Dony | Should | Should — removed 2026-12-20; outside the screen catalogue | Owner removed the page and retired the screen (owner answers 2026-12-22, C-01) |
| S49, S50 | Won't | Won't — built | Built on the website although excluded from the release scope |
| S58 My quote requests (MFG-06 BR-024, in F-PAY-002) | — (new) | Must (M-6) | spec sync 2: large orders above the product's maximum are priced by Dony; MFG-06 lists the screen as Must |
| S59 account activation (F-USER-014), large-order quote pricing (F-SALES-011) | — (new) | Could (C-3) | spec sync 2: DBIZ3 extensions in MFG-01 and MFG-08, labelled with the Sales Pipeline's "+ Add lead" and quote cards (MFG-01 open question 3) |
| Paid orders added to a batch's run (F-MER-008) | — (new) | Could (C-8) | spec sync 2: DBIZ3 extension in MFG-10 (FR-009), on the S46 batch page |
| S32 Production terms (legacy) | Could (C-8) | Could — removed 2026-12-22 | Owner removed the page; `/orders/merge/terms` redirects to `/orders` (spec-sync C-02) |
| S36, S37 Staff order list and detail | Must (M-8) | Must — merged into S27/S28/S54 2026-12-22 | Owner decision (spec-sync C-04) |
