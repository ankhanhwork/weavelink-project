# Seed Edge Case Register

This register records the edge-case evidence required for the Session 7 seed review. It does not replace the canonical entity definitions in `data/04-data-model.md` or the deterministic assertions in `data/seed/generate_seed.py`. The generator validates the in-memory package before it writes any CSV file.

The seed was regenerated on 2026-12-22 (C-19). The previous register evidence for the 2026-11 package is in git history; the package is in `data/archive/2026-11/`.

## Current verified evidence

| Requirement | Seed evidence | Automated check | Checked by |
|---|---|---|---|
| Referential integrity | All 86 CSV files | `generate_seed.py` and `check_data_package.py` check every foreign key of the migrations. | Claude (for Group B) |
| Deterministic regeneration | All 86 CSV files | Fixed UUID namespace and timestamps, sorted primary keys; the checker fails when a CSV differs from the generator. | Claude (for Group B) |
| Unique identity and business keys | `10_users.csv`; `07_products.csv`; `66_orders.csv` | Every unique key and unique index of the migrations is checked. | Claude (for Group B) |
| Order money formula | `66_orders.csv`; `76_order_quotes.csv` | The `orders` total check; each order matches a consumed quote. | Claude (for Group B) |
| Completed order path | `66_orders.csv`; `83_order_contracts.csv`; `78_payment_attempts.csv`; `77_order_samples.csv` | Signed contract, deposit and balance, approved sample, shipment and receipt. | Claude (for Group B) |
| Cancellation with fee | `71_cancellation_requests.csv`; `84_order_refunds.csv` | Refund plus retained fee equals the captured deposit. | Claude (for Group B) |
| Empty state | `10_users.csv` | A verified Customer with no other record (`demo.user10@example.invalid`). | Claude (for Group B) |
| Data privacy | `10_users.csv`; `14_assets.csv`; `22_one_time_tokens.csv` | Reserved email domain, no password hash, synthetic storage keys, no try-on photo. | Claude (for Group B) |

## Enumerated-value and boundary coverage

A state not listed here has no seed row; the database constraint still applies.

| Source rule or enumerated field | CSV file | Boundary or expected outcome | Checked by |
|---|---|---|---|
| Asset ownership and vector link | `14_assets.csv` | `Dony`/`User`; PNG with `vector_asset_id` to an SVG. | Claude (for Group B) |
| Product and template status | `07_products.csv`; `19_contract_templates.csv` | Product Draft/Hidden/Published/Archived; template Draft/Active/Archived. | Claude (for Group B) |
| Staff role and account lifecycle | `09_staff_accounts.csv`; `25_staff_invitations.csv` | Sales, SalesAdmin, SystemAdmin; Active, Invited, Suspended, Deleted; invitation valid 24 hours. | Claude (for Group B) |
| Token purpose and duration | `22_one_time_tokens.csv` | EmailVerification 24h, PasswordReset 30m, EmailChange 24h, StaffInvitation 24h. | Claude (for Group B) |
| Design request and design source | `36_design_requests.csv`; `54_designs.csv`; `57_design_versions.csv` | Request Submitted/Delivered/Rejected/Cancelled; CustomerUploaded, CustomerProvidedImport, DonyDesign. | Claude (for Group B) |
| Contract and payment | `83_order_contracts.csv`; `78_payment_attempts.csv`; `84_order_refunds.csv` | Signed/Voided; DEPOSIT and BALANCE; Succeeded and Failed; one refund. | Claude (for Group B) |
| Buyer type and citizen ID | `66_orders.csv`; `73_order_buyer_ids.csv` | BusinessBuyer and Individual; an Individual has no tax ID or signer position and one fake 12-digit citizen ID with leading zeros. | Claude (for Group B) |
| Lead stages | `24_sales_consultations.csv` | LEAD_IN (no model or owner), ASSIGNED, PROPOSAL_QUOTATION, SAMPLE_CONTRACT, CLOSED_WON, CLOSED_LOST with reason. | Claude (for Group B) |
| Sample choice and fee | `66_orders.csv`; `77_order_samples.csv` | Required and free at 50 garments; Requested with a fee under 50; Skipped with no sample record. | Claude (for Group B) |
| Batch | `52_batches.csv`; `69_batch_registrations.csv`; `70_batch_ship_together.csv` | Open batch, Reserved registration with a price not above the alone price, one removed ship-together row. | Claude (for Group B) |
| Quantity and price limits | `51_volume_pricing_tiers.csv`; `66_orders.csv`; `67_quote_requests.csv` | MOQ 10; 10 to 499 garments per order; 600 garments goes to a Dony quote request. | Claude (for Group B) |

The retired Reseller Shop buyer type has no seed row; the database `CHECK` still allows the stored value `ResellerShop` for old rows.

## Data-rule fixture coverage

Rules that only regulate a live request, authorization, provider call, scheduler or UI behaviour stay in the module specification and are followed through `data/07-end-to-end-traceability.md`.

| Source rule(s) | Seed evidence |
|---|---|
| MFG-01 | `10_users.csv`; `08_sessions.csv`; `22_one_time_tokens.csv`; `04_outbox_events.csv`; `21_notifications.csv` |
| MFG-02 | `10_users.csv`; `22_one_time_tokens.csv` |
| MFG-03 | `09_staff_accounts.csv`; `25_staff_invitations.csv`; `15_audit_events.csv` |
| MFG-04 | `07_products.csv`; `29_product_versions.csv`; `51_volume_pricing_tiers.csv`; `39_print_areas.csv`; `40_print_shapes.csv` |
| MFG-05 | `54_designs.csv`; `57_design_versions.csv`; `64_design_placements.csv`; `36_design_requests.csv`; `72_design_service_cancellations.csv` |
| MFG-06 | `76_order_quotes.csv`; `66_orders.csv`; `77_order_samples.csv`; `78_payment_attempts.csv`; `75_order_events.csv`; `71_cancellation_requests.csv` |
| MFG-07 | `66_orders.csv`; `75_order_events.csv`; `20_customer_assignments.csv` |
| MFG-08 | `24_sales_consultations.csv`; `34_sales_stage_history.csv`; `32_sales_interactions.csv`; `33_sales_notes.csv`; `30_sales_admin_reviews.csv`; `58_sales_lead_designs.csv` |
| MFG-09 | `19_contract_templates.csv`; `27_contract_template_versions.csv`; `83_order_contracts.csv`; `86_contract_signing_challenges.csv` |
| MFG-10 | `52_batches.csv`; `69_batch_registrations.csv`; `16_batch_settings.csv`; `06_production_holidays.csv`; `49_production_capacity_profiles.csv`; `82_flexible_preferences.csv` |
| MFG-11 | `01_analytics_results.csv`; `12_analytics_export_requests.csv`; `13_analytics_product_entries.csv`; `56_analytics_journeys.csv`; `59_analytics_checkouts.csv`; `11_analytics_conversations.csv` |
| MFG-12 | `26_system_configs.csv`; `15_audit_events.csv`; `04_outbox_events.csv`; `21_notifications.csv` |

## Database-constraint coverage (`supabase/migrations/`)

Added on 2026-12-22 (spec-sync step 6; rows for `quote_requests`, `batch_ship_together`, lead contact fields and the three batch foreign keys added in spec sync 2 the same day). The running database enforces the edge cases below whatever the seed contains; each is a `CHECK`, unique index or foreign key in `supabase/migrations/` and is listed per table in `data/04-data-model.md`.

| Edge case | Table and constraint | Expected outcome |
|---|---|---|
| Duplicate email, SKU, order number, material label/code, print method name/code | `users`, `products`, `orders`, `material_profiles`, `print_methods` unique constraints | Second insert rejected. |
| Contract template name differing only in case or outer spaces | `contract_templates` unique index on `lower(btrim(name))` | Rejected as a duplicate. |
| Second Pending payment for the same order and purpose | `payment_attempts` partial unique index where `status = 'Pending'` | Rejected; purposes are `DEPOSIT`, `BALANCE`, `SERVICE_FEE` only. |
| Second open lead for one Customer | `sales_consultations` partial unique index on `customer_id` outside `CLOSED_WON`/`CLOSED_LOST` | Rejected. |
| Second active Sales assignment for one Customer | `customer_assignments` partial unique index where `active` | Rejected. |
| Second Pending or Approved cancellation request for one order | `cancellation_requests` | Rejected (BR-013). |
| Second open design-service cancellation (Requested, AwaitingPayment, Paid) for one order or request; both or neither of `order_id` and `design_request_id` | `design_service_cancellations` | Rejected. |
| Citizen ID not exactly 12 digits | `order_buyer_ids.citizen_id` check | Rejected; leading zeros kept. |
| Non-zero tax | `order_quotes` check | Rejected. The 30-minute expiry is a column default, not a check; a quote built from a Dony price expires no later than that price's `valid_until`. |
| Dony price outside 100,000..9,999,999,999 VND; quote request quantity 0 or less | `quote_requests` checks | Rejected; only the Sales Admin role can write a price. |
| Second live batch run for one order | `batch_ship_together` partial unique index on `order_id` where `removed_at IS NULL` | Rejected. |
| Batch with a material or confirming user that does not exist; batch settings saved by an unknown user | `batches` and `batch_settings` foreign keys (`20261222242000_batch_foreign_keys.sql`) | Rejected. |
| Lead source outside Hotline, Zalo, Facebook, Referral, WalkIn, Other; organization over 200 or contact title over 100 characters; contact phone not 8–20 of digits, spaces and `+().-` | `sales_consultations` checks | Rejected. |
| Contract deposit other than 50%; design fee above contract total | `order_contracts` checks | Rejected. |
| Signing challenge older than 10 minutes or created more than 5 minutes after password re-entry | `contract_signing_challenges` checks | Rejected. |
| Batch target outside 11..300; registration quantity outside 10..299; alone subtotal below batch subtotal | `batches`, `batch_registrations`, `batch_settings` checks | Rejected. |
| Sample Shipped/Approved without carrier, tracking and dispatch time; revision reason outside 10..1000 characters | `order_samples` checks | Rejected. |
| Analytics result expiry other than 168 hours | `analytics_results` check | Rejected. |
| Outbox payload over 4096 bytes; audit details over 2048 bytes | `outbox_events`, `audit_events` checks | Rejected. |
| Login over 5 attempts per 15 minutes; registration over 10 per hour; verification email over 3 per hour | `login_limits`, `registration_limits`, `verification_limits` | Request refused. |

## Regeneration proof

- Generator: `data/seed/generate_seed.py`
- Deterministic basis: fixed UUID namespace, fixed timestamps and sorted primary keys; no pseudorandom input is used.
- Regeneration command: `uv run data/seed/generate_seed.py`
- Expected output: 86 CSV files and 476 rows; assertions run before write and report `PASS`.
- Cross-artifact commands: `uv run data/tools/check_data_package.py` and `uv run data/tools/check_end_to_end_traceability.py`
- Not done: no load into a PostgreSQL server.
