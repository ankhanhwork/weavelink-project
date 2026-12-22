# 1.3b System Overall Configuration

This system provides services via the Web in a client-server format. Synced with the website as of 2026-12-22 (spec-sync step 5; spec sync 2 with the code at `1ae5be3d`, 2026-12-22, Claude (spec sync 2, for Long)).

```mermaid
flowchart TD
    Browser["Web browser"] --> StoreApp["Storefront website<br/>Next.js app apps/storefront<br/>Vercel project"]
    Browser --> StaffApp["Staff CRM website<br/>Next.js app apps/staff<br/>Vercel project"]
    StoreApp --> StoreAPI["Storefront route handlers<br/>session, ownership and input checks"]
    StaffApp --> StaffAPI["Staff route handlers<br/>session and role checks"]
    StoreAPI --> Shared["Shared packages<br/>packages/auth and packages/domain"]
    StaffAPI --> Shared
    Shared --> DB[("Supabase PostgreSQL<br/>business tables, timeline and outbox events,<br/>in-app notifications, audit log")]
    StoreAPI --> DB
    StaffAPI --> DB
    Shared --> Auth["Supabase Auth<br/>passwords, sessions, verification,<br/>reset, email change, invitation<br/>and account activation email"]
    StoreAPI --> Storage["Supabase Storage<br/>private artwork, design files,<br/>contract PDFs, analytics exports"]
    StaffAPI --> Storage
    Cron["pg_cron jobs in the database"] --> DB
    StoreAPI --> ShopAI["n8n: Dony AI workflow"]
    StoreAPI --> Segment["n8n: background-removal and logo-redraw workflow"]
    StoreAPI --> TryOn["n8n: personal try-on workflow<br/>only when turned on"]
    StaffAPI --> Explainer["n8n: Analytics Explainer workflow"]
    ShopAI --> Models["OpenAI models;<br/>Pinecone policy index"]
    Segment --> Models
    TryOn --> Models
    Explainer --> Models
```

| Part | What runs there | Modules |
|---|---|---|
| Storefront website | Customer pages: Home, catalog and Dony AI, design tool, design requests, orders, contract signing, simulated payment, profile, notifications | MFG-01, 02, 04, 05, 06, 07, 09, 10, 11 (event collection) |
| Staff CRM website | Staff pages: Sales Pipeline and case page, customers, products and categories, design workspace, contracts and templates, payments, Production Planning, Analytics, staff and customer accounts, configuration, logs | MFG-01, 02, 03, 04, 05, 06, 07, 08, 09, 10, 11, 12 |
| Shared packages | Sign-in and session handling (`packages/auth`); pricing, design, order, batch and analytics rules used by both websites (`packages/domain`) | All |
| Supabase PostgreSQL | All business records, versions and order timeline; outbox events and in-app notifications written in the same transaction as the business change (a database trigger writes the batch Shortfall and Cancelled notices); audit events | All |
| Supabase Auth | Customer and staff passwords and sessions; the only sender of email, including the activation link of a Customer account added by Sales Admin | MFG-01, 02, 03, 08 |
| Supabase Storage | Private uploads and generated files, served through authorized routes or short-lived links | MFG-04, 05, 06, 09, 11 |
| pg_cron | Every 5 minutes: the order timer (receipt auto-confirmation, sample-response and balance-overdue notices, expiry of unpaid approved cancellation requests) and notices kept for older MFG-10 v4.2 orders; every minute: expiry of old Dony AI context | MFG-04, 06, 10 |
| n8n workflows | AI processing only, called by the application server with a shared header secret; no database access and no business writes | MFG-04, 05, 11 |

- **No payment gateway.** Payment attempts and their simulated outcomes are recorded by the Storefront and Staff route handlers (MFG-06). Nothing contacts a bank or VNPay.
- **Email.** Order, design, contract, batch and configuration events become in-app notifications. Supabase Auth sends the account emails (MFG-01, MFG-02, MFG-03). Order placed and delivery verified also send an email from the project mailbox, set by the server environment variables `SMTP_USER` and `SMTP_PASSWORD` in both apps; without them these two emails are off (owner decision 2026-12-22).
- **Batches have no scheduler.** The system opens, counts, closes and rolls over batches when a batch page or the S31 option list is read; Sales Admin confirms, extends or cancels a batch and adds paid orders to a batch's run, and production never starts automatically (MFG-10).
- **Analytics.** The Storefront records signed-in Customer product-entry and intent events; committed order events come from the timeline. S47 reads these through one shared metric layer that keeps result snapshots with their definitions and coverage; exports and AI answers use saved results from the same layer. AI chats are stored in the application database per Sales Admin account. Neither analytics nor AI is on the order or payment path (MFG-11).
- **Backup and restore are not offered** on the current Supabase plan (MFG-12 FR-003..FR-005 retired); S49 says so.
- Both Vercel projects deploy from the same repository with their own root directory, domain and environment variables. Secrets live only in environment variables, never in the repository.
