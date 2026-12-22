# WeaveLink Platform

WeaveLink is a web-based system for Dony, a made-to-order garment factory. Dony does not sell ready-made clothing from inventory: every commercial order is manufactured for a customer's selected garment specifications, artwork or design, quantity, and production requirements. WeaveLink supports product-base discovery, customization, design services, sample approval, ordering, payment, contract management, sales consultation, batch production for small orders, analytics, and internal administration. The Customer experience is Dony's public storefront; Dony employees use a separate internal CRM and operations portal.

## Problem, target users and core value

**Problem.** Dony took made-to-order requests by phone, Zalo, email and chat. Designs, quantities, sample decisions, contracts and payments were scattered across conversations, so customers could not see where their order stood and Dony staff could not see every customer case in one place. Small orders were also expensive to make one by one.

**Target users.**

- Customers who commission garments: a **Business Buyer** ordering uniforms or garments for an organisation (B2B), or an **Individual buyer** ordering for themselves, family or a group, from 10 garments (B2C).
- Dony staff: **Sales** who handle their assigned customers, **Sales Admin** who runs products, the Sales Pipeline, orders, contracts, payments, batches and analytics, and **System Admin** who manages staff accounts and system settings.

**Core value.**

- One traceable path from choosing a garment base to design, quote (or a Dony price for a large order), digital and physical-sample approval, contract, deposit, production, delivery and balance, with the next step always shown to the Customer.
- Self-design on the website (artwork, text, no-print zones, 3D or photo mockups), or Dony's design service for customers who want Dony to design.
- One Sales Pipeline in which every design request and order belongs to a lead, so staff see each customer case and its stage in one place.
- Batch production that lets small orders of the same garment, fabric and colour share one cutting and sewing run at a better price.
- AI help where it is safe: Dony AI shopping chat for signed-in customers, background removal, virtual try-on and grounded analytics explanations. AI never changes business records.

## Dony business model

Dony serves two made-to-order customer models:

- **B2B — Business Buyer:** a company or organisation commissions Dony to manufacture uniforms or other garments for its employees or internal use.
- **B2C — Individual buyer:** a person commissions garments for themselves, family or a group, from 10 garments.

**Reseller Shop (B2B2C) is retired** for new design requests, orders and lead classifications (owner decision 2026-12-17); records stored before then keep the Reseller Shop label. In both current models Dony manufactures against a customer-specific order. The public Product Catalog therefore represents configurable garment bases, materials, colours, print or embroidery methods, and production rules; it is not an inventory of finished garments available for immediate purchase.

WeaveLink is operated by one manufacturer, Dony. It is not a multi-tenant marketplace and does not provision other manufacturers or customer companies as system operators. A customer account declares its buyer type on each design request and order, while `Sales`, `Sales Admin`, and `System Admin` are Dony employees. Information about a buyer's company is customer and billing data, not a tenant or staff-authorization boundary. Customer pages share the storefront header/navigation and footer; employee pages use internal CRM navigation and must not reuse the customer-store shell. Customer authentication routes are `/sign-up`, `/verify-email`, `/login`, `/forgot-password`, `/reset-password` and `/activate` (an account Dony created from the Sales pipeline); employee routes are `/staff/login`, `/staff/invitation`, `/staff/forgot-password`, and `/staff/reset-password`. Both use email/password only, with no Google, Facebook, or other third-party login.

This folder contains the software design documentation for the DBIZ 3 Group B classroom project: specifications, traceability tables, screen descriptions, mockups, and architecture diagrams. The application itself is in `apps/` and `packages/` of the repository. The documents describe the system built on the website and were synced with it on 2026-12-22 (spec sync 2: code `1ae5be3d`); the MVP scope below records the approved release priority.

## Documentation overview

| Area | Contents | Location |
|---|---|---|
| Function list | 12 MFG modules; 125 subfunction IDs (119 active, 6 retired), including 14 DBIZ3 extensions | [`docs/function-list.md`](docs/function-list.md) |
| Use cases | 54 use cases (53 active, 1 retired) with actors, relationships, and functions | [`docs/architecture/use-case.md`](docs/architecture/use-case.md) |
| Architecture | Context diagram, system configuration, and end-to-end usage flow | [`docs/architecture/`](docs/architecture/) |
| Sequence diagrams | Business and operations sequences SD-01 through SD-14, including SD-02A account activation, SD-04A Dony AI, SD-05A/05B/05C design and SD-13A prompt analysis | [`docs/architecture/sequence.md`](docs/architecture/sequence.md) |
| Screen catalogue | 59 screens S01 through S59 with one MVP label per screen; 55 are on the website, S02 and S32 are removed and S36/S37 are merged into S27/S28/S54 | [`docs/screen-list.md`](docs/screen-list.md) |
| Screen specifications | Detailed specifications and mockups for every screen | [`screens/`](screens/) |
| Module specifications | Scope, actors, scenarios, flows, requirements, entities, business rules, success criteria, decisions, and traceability | [`specs/`](specs/) |
| MVP scope | Problem, users, approved Must/Should/Could/Won't release scope and MVP done criteria | [`docs/prd.md`](../prd.md) |

## Main actors

- `Guest`: browses Home, the catalog, product details and Contact, searches products, registers, signs in, requests account recovery, and activates an account Dony created. Dony AI chat requires sign-in.
- `Member`: umbrella term for an authenticated user; manages profile, password, notifications, and logout.
- `Customer`: a Business Buyer or Individual buyer; owns their designs and design requests, uses Dony AI, places and tracks made-to-order orders (the digital design is approved when ordering) or asks Dony to price a large order, approves the physical sample, joins batches, signs contracts, pays, and cancels or requests cancellation.
- Customer accounts register at `/sign-up`, verify their email by link or 6-digit code, and sign in at `/login` through the storefront shell; an account a Sales Admin created with "+ Add lead" is activated at `/activate` (S59). Dony employees use the separate internal CRM at `/staff/login`; System Admin invites staff through MFG-03 and invited employees accept at `/staff/invitation`. Employees cannot self-register, and neither portal supports Google, Facebook, or other third-party sign-in.
- `Sales`: a Dony employee who works only on their own assigned leads, customers, design requests and final designs, and reads their customers' orders, Published products and active contract templates.
- `Sales Admin`: a Dony employee who manages product bases and categories, the Sales Pipeline, leads and assignments, prices of large-order quote requests, design-request assessment, orders and samples, confirmation of paid cancellations, contracts and templates, payment reconciliation, Production Planning batches (including paid orders added to a batch's run), and analytics.
- `System Admin`: a Dony employee who manages Dony staff accounts, views the read-only Customer account list, and operates configuration and audit logs. This role does not provision customer companies as system tenants.
- `System`: runs the 5-minute order timer, closes batches when they are read, writes timeline events and in-app notifications (including batch Shortfall and Cancelled notices), and asks Supabase Auth to send account email.
- `AI workflow service`: n8n workflows (Dony AI, background removal and logo redraw, try-on, Analytics Explainer) called by the application server; they return answers or images and never change business records.

Payment is a classroom simulation on S40 ("Simulate success" / "Simulate failure"); there is no payment gateway. Supabase Auth sends the account emails; business events are in-app notifications, and order placed and delivery verified also send an email from the project mailbox (owner decision 2026-12-22).

## MFG modules

| Module | Name | Function IDs | Active functions | Use cases | Specification |
|---|---|---:|---:|---:|---|
| MFG-01 | Identity & Access | 14 | 14 | 7 | [`spec-MFG-01.md`](specs/spec-MFG-01.md) |
| MFG-02 | Profile & Settings | 5 | 5 | 4 | [`spec-MFG-02.md`](specs/spec-MFG-02.md) |
| MFG-03 | Dony Staff Accounts | 9 | 9 | 5 | [`spec-MFG-03.md`](specs/spec-MFG-03.md) |
| MFG-04 | Product Catalog | 17 | 17 | 9 | [`spec-MFG-04.md`](specs/spec-MFG-04.md) |
| MFG-05 | Product Design | 24 | 21 | 5 | [`spec-MFG-05.md`](specs/spec-MFG-05.md) |
| MFG-06 | Order & Payment | 8 | 8 | 2 | [`spec-MFG-06.md`](specs/spec-MFG-06.md) |
| MFG-07 | Order Management | 7 | 7 | 3 | [`spec-MFG-07.md`](specs/spec-MFG-07.md) |
| MFG-08 | Sales | 11 | 11 | 3 | [`spec-MFG-08.md`](specs/spec-MFG-08.md) |
| MFG-09 | Contract Management | 9 | 9 | 6 | [`spec-MFG-09.md`](specs/spec-MFG-09.md) |
| MFG-10 | Order Optimization (Merge) — Batch | 8 | 8 | 4 | [`spec-MFG-10.md`](specs/spec-MFG-10.md) |
| MFG-11 | Data Analytics | 5 | 5 | 3 | [`spec-MFG-11.md`](specs/spec-MFG-11.md) |
| MFG-12 | System Operations | 8 | 5 | 3 (1 retired) | [`spec-MFG-12.md`](specs/spec-MFG-12.md) |
| **Total** | | **125** | **119** | **54 (53 active)** | |

Retired IDs keep their rows: F-DES-017, F-DES-018, F-DES-021 (in-website design review and replies, replaced by the offline design service), F-SYS-003..F-SYS-005 and UC-S10 (backup and restore, not offered). Use cases are counted once, under the module that owns most of their functions.

## MVP Scope

The approved release scope is defined in [`docs/prd.md`](../prd.md), which is the single source for MVP priority. Each screen carries one MVP label (Must / Should / Could / Won't) in [`docs/screen-list.md`](docs/screen-list.md) and in its own Priority field; module FR priorities use the same labels. The website implements the full system, including Should, Could and Won't items; the labels record release priority, not what is missing.

| Priority | Screens | Scope summary |
|---|---:|---|
| **Must** | 23 | End-to-end standard order path: Customer sign-up with email verification and login, staff login and recovery (MFG-01), in-app notifications (S13), Home, catalog browse/filter and product detail (MFG-04), self-design with no-print zones and the Saved designs gallery (MFG-05), quote, Dony-priced quote requests for large orders (S58), order with automatic digital approval, physical-sample approval, contract generation and signing, simulated deposit and balance, cancellation and the order timer (MFG-06, MFG-07, MFG-09). Staff order work runs on the Sales Pipeline case page; S36/S37 are merged there. |
| **Should** | 16 | Dony AI chat (compare, product advice, history; sign-in required) and AI virtual try-on; background removal, vector logo, crop and erase, and 3D/photo mockups; keyword search and Product Finder; profile and change password (MFG-02); product administration S16–S18, categories S52 and the Sales product list S53; payment list/reconciliation S41/S42; Contact S03 (S02 About removed); Batch choice S31; analytics Overview (S47). |
| **Could** | 18 | Design-rules editor (S19), offline design service (S24, S25 Requested, S26, S29, S57), Sales Pipeline, case page and customer CRM (MFG-08: S27, S28, S54–S56) with account activation for added leads (S59), contract template administration (S43–S45), staff accounts, invitation acceptance and Customer accounts (MFG-03: S48, S51), analytics journey/AI/export and Production Planning batches (S46); the legacy terms page S32 was removed on 2026-12-22. |
| **Won't** | 2 | System operations (MFG-12): S49 configuration and S50 system logs were excluded from the release scope but are built on the website; backup and restore are not offered. |

**MVP order path on the website:**

1. **Access:** the Customer signs up, verifies the email by link or code and signs in; staff sign in on the CRM and land on their role workspace (Sales → `/consultant/pipeline`, Sales Admin → `/admin/pipeline`, System Admin → `/system/staff`).
2. **Catalog and design:** the Customer browses a Published product base and self-designs and saves it (MFG-04, MFG-05), or orders a design delivered by Dony.
3. **Quote, order and physical sample:** the Customer creates a quote and order (S30, S33; S31 when the quote can join a batch; above the product's maximum a quote request that a Sales Admin prices, ordered from S58); the digital approval is recorded when the order is placed and every uploaded logo must reach 150 dpi; from 50 garments a free sample is required, below 50 it can be requested. Sales Admin prepares, ships and records the sample on the case page; the Customer approves it or requests a revision, which returns to a new design/quote cycle.
4. **Contract and deposit:** Sales Admin generates the contract from the Active template for the buyer's language and type; the Customer signs in the contract section of the order page with consent, matching name, password re-entry and a 10-minute signing code, then pays the simulated deposit. This acknowledgement is not a certified digital signature.
5. **Production, delivery and balance:** Sales Admin starts production (batch orders after their batch is confirmed), ships, and records verified delivery evidence. The Customer confirms receipt, Sales Admin confirms on the Customer's behalf, or the order timer confirms after 3 days; the simulated balance then completes the order. Staff cannot mark an order paid.

Cancellation follows MFG-06 BR-013: the Customer cancels at once while nothing is chargeable, otherwise sends a cancellation request that Sales Admin approves or rejects; fees owed are kept from the refund or paid as a service fee. An order from a design-service request or with a sample record is cancelled by pay-then-confirm: the Customer pays the fee and the order is cancelled once a Sales Admin confirms the payment. The earlier MVP shortcut rules (MFG-06 BR-019) are retired because the full rules run on the website.

Business rules have a single source: the owning module specification.

## Suggested reading order

1. [Architecture context](docs/architecture/context.md)
2. [System configuration](docs/architecture/system-configuration.md)
3. [Use cases](docs/architecture/use-case.md)
4. [Function list](docs/function-list.md)
5. The relevant module specification in [specs/](specs/)
6. Its linked screen specifications and [sequence diagrams](docs/architecture/sequence.md)
