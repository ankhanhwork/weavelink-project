# Context Diagram

Synced with the website as of 2026-12-22 (spec-sync step 5; spec sync 2 with the code at `1ae5be3d`, 2026-12-22, Claude (spec sync 2, for Long)).

```mermaid
flowchart LR
    Guest["Guest"] -->|Browse Home, catalog and Contact; register; recover password| Platform["WeaveLink<br/>Storefront and Staff CRM"]
    Buyer["Customer: Business Buyer (B2B)"] -->|Design, request design service or a quote, order, approve, sign, pay| Platform
    Individual["Customer: Individual buyer (B2C)"] -->|Design, request design service or a quote, order, approve, sign, pay| Platform
    Platform -->|Garment bases, designs, quotes, order progress, contracts, in-app notifications| Buyer
    Platform -->|Garment bases, designs, quotes, order progress, contracts, in-app notifications| Individual
    Consultant["Sales"] -->|Own leads, case pages, final designs, customer profiles| Platform
    Admin["Sales Admin"] -->|Products, pipeline, leads, quote prices, orders, contracts, payments, batches, analytics| Platform
    Platform -->|Pipeline, order work and analytics| Admin
    SystemAdmin["System Admin"] -->|Staff accounts, customer account list, configuration, audit logs| Platform
    Platform -->|Redacted audit events and configuration status| SystemAdmin
    Platform -->|Sign-up verification, password reset, email change, staff invitation, customer account activation| Auth["Supabase Auth email"]
    Platform -->|Order placed, delivery verified| Mailbox["Project mailbox (SMTP)"]
    Auth -->|Verification link or 6-digit code returns to the portal| Platform
    Platform -->|Signed-in chat question and Published product facts| ShopAI["n8n Dony AI workflow: compare, product and policy answers"]
    ShopAI -->|Grounded answer and suggested questions; no business actions| Platform
    Platform -->|Selected artwork, optional description or painted area| Segment["n8n background-removal and logo-redraw workflow"]
    Segment -->|Cut-out or redrawn logo for review; placement unchanged| Platform
    Platform -->|Consented photo and current design| TryOn["n8n try-on workflow"]
    TryOn -->|Illustrative image kept in the open page only| Platform
    Platform -->|Redacted question and allowed report topics; no figures| Explainer["n8n Analytics Explainer workflow"]
    Explainer -->|Selected topics or proposed query plan; no queries or writes| Platform
    Platform -->|Embedded map of Dony's listing on S03| Maps["Google Maps embed"]
```

WeaveLink is two websites in one repository: the customer Storefront and the internal Staff CRM. Both use the same Supabase database, Auth and Storage. The diagram shows only the people and outside services the system exchanges data with.

- **Customers.** New requests, orders and lead classifications use two buyer types: Business Buyer (B2B) and Individual buyer (B2C). Reseller Shop is retired for new records since 2026-12-17; older records keep the label.
- **Payment is simulated.** There is no payment gateway. The Customer chooses "Simulate success" or "Simulate failure" on S40, and Sales Admin records reconciliation and refund outcomes on S41/S42 (MFG-06).
- **Email.** Supabase Auth sends the account emails: sign-up verification (link or 6-digit code), resend, password reset, staff email change, staff invitations and the activation link for a Customer account that a Sales Admin created with "+ Add lead" (S59). Business events (orders, designs, contracts, batches, configuration) create in-app notifications (MFG-01 S13). Two order events also send an email from the project mailbox to the order's contact email: order placed and delivery verified (owner decision 2026-12-22). No other business email is sent.
- **AI.** Every AI call goes from the application server to an n8n workflow over HTTPS with a shared header secret; each feature has its own call budget or concurrency limit; AI artwork edits are also limited to ten per Customer and day (MFG-05 BR-017). The workflows use OpenAI models; the Dony AI policy answers also retrieve excerpts from a Pinecone index. No workflow has database access or can change business records. Dony AI requires sign-in for every chat action, including comparison (MFG-04 BR-019). Personal-photo try-on runs only after explicit consent and only where the deployment turns it on; synthetic model photos are always available (MFG-05). The Analytics Explainer receives the redacted question, up to three earlier questions, the report context and lists of allowed topics; it receives no metric values, and the server computes and words every answer (MFG-11).
- **Analytics.** Guest browsing emits no analytics events. Only signed-in Customer interactions and committed business events feed MFG-11. Sales Admin alone sees commercial analytics; System Admin sees redacted operational audit events.
- **3D garment views** (S01, S15, S22) are rendered in the browser from model files served by the Storefront; no outside service is called.
