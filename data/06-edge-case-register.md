# Seed Edge Case Register

This register records the edge-case evidence required for the Session 7 seed review. It does not replace the canonical entity definitions in `data/04-data-model.md` or the deterministic assertions in `data/seed/generate_seed.py`. The generator validates the in-memory package before it writes any CSV file.

Number prefixes of CSV files in this document date from before 2026-11-23, except in rows added on 2026-12-18. Match a file by its table name; `data/seed/seed-order.json` has the current numbers.

## Current verified evidence

| Requirement | Seed evidence | Automated check | Checked by |
|---|---|---|---|
| Referential integrity | All 75 numerically ordered CSV files | `generate_seed.py` checks every declared FK before writing; SQLite checks the same references at commit. | Đinh An Khánh |
| Deterministic regeneration | All 75 generated CSV files | Fixed UUID namespace, timestamps, seed order and sorted PKs; generation succeeds before files are written. | Đinh An Khánh |
| Unique identity and business keys | `09_users.csv`, `07_products.csv`, `61_orders.csv` | Unique normalized email, SKU, and immutable order-number assertions; the validation schema also has matching unique constraints. | Đinh An Khánh |
| Order money formula | `61_orders.csv` | Every row satisfies merchandise subtotal minus discount plus shipping plus tax plus design fee plus sample fee equals total. | Đinh An Khánh |
| Lifecycle edge cases | Product, staff, design request/version, contract, payment and order CSVs | The generator asserts required lifecycle values, including Archived Product, Deleted StaffAccount, Approved/Assigned DesignRequest and Superseded DesignVersion. | Đinh An Khánh |
| Empty state | `09_users.csv` | A verified Customer with no Design, DesignRequest, Consultation, or Order is asserted. | Đinh An Khánh |
| Date boundary/order | `09_users.csv`, `61_orders.csv`, `64_payment_transactions.csv`, `16_one_time_tokens.csv` | Created timestamps do not exceed updated or paid timestamps; verification/email-change/reset/invitation TTLs are asserted against their specification durations. | Đinh An Khánh |
| Data privacy | `09_users.csv`, `02_assets.csv`, all provider and token fields | Reserved email domain, synthetic asset namespace, synthetic hashes/references and no personal TryOn fixture are asserted or structurally documented. | Đinh An Khánh |

## Enumerated-value and boundary coverage

The rows below record currently verified enum and boundary coverage. Each filename is loaded deterministically and its first column is the primary key. Group B must add a separate row if a later requirement introduces a new enum value, boundary, or business rule.

| Source rule or enumerated field | CSV filename | Primary-key value | Boundary or expected outcome | Checked by |
|---|---|---|---|---|
| Asset ownership, MIME type, and scan status | `02_assets.csv` | All `asset_id` rows | Covers `Dony`/`User`, `PDF`/`PNG`, and `Safe`/`Rejected`. | Đinh An Khánh |
| Product and contract-template lifecycle status | `07_products.csv`; `03_contract_templates.csv` | All `product_id` and `contract_template_id` rows | Covers Product `Draft`/`Hidden`/`Published`/`Archived` and ContractTemplate `Draft`/`Published`/`Archived`. | Đinh An Khánh |
| Staff role and account lifecycle | `20_staff_accounts.csv`; `34_staff_invitations.csv` | All `staff_account_id` and `invitation_id` rows | Covers `Sales`, `SalesAdmin`, `SystemAdmin`; account `Active`, `Invited`, `Suspended`, `Deleted`; invitation delivery `Delivered` and `Failed`. | Đinh An Khánh |
| One-time-token purpose and duration | `16_one_time_tokens.csv` | All `token_id` rows | Covers EmailVerification 24h, PasswordReset 30m, EmailChange 24h and StaffInvitation 48h. | Đinh An Khánh |
| Catalogue branch and printable side | `18_product_versions.csv`; `25_print_areas.csv` | All `product_version_id` and `print_area_id` rows | Covers both garment branches and `Front`/`Back` placement. | Đinh An Khánh |
| Design request and version lifecycle | `50_design_requests.csv`; `51_designs.csv`; `52_design_versions.csv` | All design request, design, and design-version IDs | Covers request `Submitted`/`UnderReview`/`FeeProposed`/`Approved`/`Assigned`/`InProgress`/`Delivered`/`Cancelled`/`Rejected` and version `Draft`/`SharedForReview`/`Approved`/`Superseded`. | Đinh An Khánh |
| Contract and payment lifecycle | `40_contracts.csv`; `64_payment_transactions.csv`; `66_refund_records.csv` | All contract, payment, and refund IDs | Covers contract lifecycle, both `DEPOSIT`/`BALANCE` purposes, payment `Pending`/`Succeeded`/`Failed`/`Expired`, and refund states. | Đinh An Khánh |
| Buyer type, buyer contact and citizen ID | `70_orders.csv`; `67_order_buyer_ids.csv` | All `order_id` rows | Covers `BusinessBuyer`, `Individual` and a stored `ResellerShop` without contact; an Individual has no tax ID or signer position and exactly one fake 12-digit citizen ID with leading zeros. | Thanh |
| Declared buyer type and lead model | `58_design_requests.csv`; `15_consultations.csv` | All `design_request_id` and `consultation_id` rows | Covers `BusinessBuyer`, `ResellerShop`, `Individual` and an older request without a type; leads cover `B2B`, `B2B2C`, `Individual` and `Unclassified`. | Thanh |
| Price tiers | `45_volume_pricing_tiers.csv`; `70_orders.csv` | All `tier_id` and `order_id` rows | Orders at the two lower boundaries 10 and 50; unit price equals tier plus material and print surcharge. | Thanh |
| Sample choice and fee | `70_orders.csv`; `71_order_size_quantities.csv`; `69_production_samples.csv` | All `order_id` rows | Covers `Required` at exactly 50 garments with no fee, `Requested` at 10 garments with a fee of one garment, and `Skipped` with no sample and no fee. | Thanh |
| Order lifecycle | `61_orders.csv`; `63_order_timeline_events.csv` | All `order_id` and `event_id` rows | Covers active lifecycle states plus `Cancelled` and `Completed`; timeline records include Customer and Staff actors. | Đinh An Khánh |
| Production sample and batch lifecycle | `60_production_samples.csv`; `37_production_batches.csv`; `58_individual_production_plans.csv` | All sample, batch, and individual-plan IDs | Covers sample, batch, and fallback-plan states, including revision and locked/in-production cases. | Đinh An Khánh |
| Analytics and export state | `14_export_requests.csv`; `38_analytics_events.csv` | All export-request and analytics-event IDs | Covers `CSV`/`XLSX`, all supported datasets, queued/running/succeeded/failed exports, and both analytics source kinds. | Đinh An Khánh |
| Audit, backup, and restore outcome | `10_audit_events.csv`; `11_backups.csv`; `33_restore_journals.csv` | All audit-event, backup, and restore-journal IDs | Covers `INFO`/`WARN`/`ERROR`, succeeded/failed outcomes, and backup/restore `Succeeded`/`Failed`/`Running`. | Đinh An Khánh |
| Numeric and date boundaries | `18_product_versions.csv`; `25_print_areas.csv`; `55_quotes.csv`; `61_orders.csv`; `64_payment_transactions.csv` | All rows in the cited files | Covers MOQ 10, at most 499 garments per order, positive placement dimensions, text phone values retaining a leading zero, order-money reconciliation, payment expiry and timestamp ordering. | Đinh An Khánh |

## Data-rule fixture coverage

The rows below cover business rules that create, constrain or prohibit persisted data. Rules that only regulate a live request, authorization response, provider call, scheduler or UI behavior remain in the module spec and are followed through `data/07-end-to-end-traceability.md`; this package does not invent a fake persisted record for a session-only or external action.

| Source rule(s) | Seed evidence | Generator assertion or review outcome |
|---|---|---|
| MFG-01 BR-001 | `09_users.csv` | Normalized email is unique and uses the synthetic `example.invalid` domain. |
| MFG-01 BR-004, BR-007 | `19_sessions.csv`; `16_one_time_tokens.csv` | Session timestamps and token TTL are checked; password reset lasts exactly 30 minutes. |
| MFG-01 BR-005–006 | `16_one_time_tokens.csv`; UUID/version fields across CSVs | Token purpose/hash fixtures and deterministic UUID/version values are generated before write. |
| MFG-02 BR-002–BR-004 | `09_users.csv`; `16_one_time_tokens.csv`; `05_outbox_events.csv` | Email-change token lasts 24 hours; user/session/notification prerequisites are present. |
| MFG-03 BR-002–BR-003, BR-006 | `20_staff_accounts.csv`; `34_staff_invitations.csv` | Staff lifecycle includes Deleted; invitation fixture uses a 48-hour token. |
| MFG-04 BR-001–BR-003, BR-005 | `07_products.csv`; `18_product_versions.csv`; catalogue children | SKU uniqueness, complete lifecycle fixtures, versions and required product-child prerequisites are present. |
| MFG-04 BR-002, BR-008 | `18_product_versions.csv`; `36_volume_pricing_tiers.csv`; `55_quotes.csv` | MOQ/capacity/tier boundaries and integer-VND quote/order arithmetic are checked. |
| MFG-05 BR-001–BR-005, BR-007 | `50_design_requests.csv`; `51_designs.csv`; `52_design_versions.csv`; approval/feedback tables | Request and design lifecycles, exact fee states, immutable version history and evidence rows are represented. |
| MFG-05 BR-010–BR-012 | `02_assets.csv`; `29_product_mockup_templates.csv` | Synthetic safe design assets/templates are present; personal TryOn photo/result is intentionally absent. |
| MFG-06 BR-001–BR-005, BR-012 | `55_quotes.csv` through `64_payment_transactions.csv` | Order lifecycle, immutable quote/order data, one pending attempt per order/purpose and every order-money formula are asserted. |
| MFG-06 BR-008–BR-010, BR-015–BR-019 | `59_order_quote_cycles.csv`; `60_production_samples.csv`; `63_order_timeline_events.csv`; `05_outbox_events.csv` | Revision cycles, sample states, timeline records and notification prerequisites are represented without replacing MVP limits. |
| MFG-07 BR-001–BR-005 | `61_orders.csv`; `63_order_timeline_events.csv`; `13_customer_assignments.csv` | Cancellation/completion states, actor timeline evidence and Sales assignment scope prerequisites are represented. |
| MFG-08 BR-001–BR-011 | `13_customer_assignments.csv`; `12_consultations.csv`; `22_admin_reviews.csv` through `54_interaction_logs.csv` | Active assignment uniqueness, stage history, scoped design, interaction/note/review fixtures are present. |
| MFG-09 BR-001–BR-005 | `03_contract_templates.csv`; `40_contracts.csv`; `41_signature_evidence.csv` | Template/contract state variants, immutable signed evidence and sample-bound contract fixtures are present. |
| MFG-10 BR-001–BR-010 | `56_flexible_preferences.csv`; `65_production_readiness.csv`; batch/plan tables | Flexible policy/incentive, readiness, capacity, batch, membership and individual-plan fixtures are present. |
| MFG-11 BR-001–BR-011 | `01_analytics_results.csv`; `17_product_entries.csv`; `24_journey_intents.csv`; `38_analytics_events.csv`; `14_export_requests.csv` | Result metadata, linked evidence and export lifecycle are available; AI chats (`analytics_conversations`) have no seed. |
| MFG-12 BR-001–BR-006 | `10_audit_events.csv`; `11_backups.csv`; `21_system_configs.csv`; `33_restore_journals.csv`; `05_outbox_events.csv` | Redacted audit states, backup/restore outcomes, secret references and ConfigChanged notice fixture are present. |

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

## Seed values that no longer match the migrations

The seed in `data/seed/` was not regenerated in spec sync (`data/seed/` is out of scope); see C-19 in `docs/build/spec-sync.md`. Until then, these seed values differ from the running database:

| Seed file (table name in the seed) | Seed value | Current database rule |
|---|---|---|
| `staff_invitations`, `one_time_tokens` | StaffInvitation token valid 48 hours | Invitation valid 24 hours (`20261112150000_supabase_auth_staff_invitations.sql`). |
| `contract_templates` | Status `Published` | Status `{Draft,Active,Archived}`; `contract_template_versions` holds each body. |
| `contracts` (`order_contracts`) | Status `Draft` | Status `{Ready,Signed,Superseded,Voided}`. |
| `payment_transactions` (`payment_attempts`) | Status `Expired`; no `SERVICE_FEE` purpose | Status `{Pending,Succeeded,Failed}`; purpose adds `SERVICE_FEE`. |
| `consultations` (`sales_consultations`) | Model `B2B`/`B2B2C`/`Unclassified`; stages `LeadIn`, `Qualified` and similar | Model `{BusinessBuyer,ResellerShop,Individual}` or empty; stages `LEAD_IN` … `CLOSED_LOST`. |
| `backups`, `restore_journals`, `analytics_events`, `search_synonym_sets`, `signature_evidence`, size-quantity and quote-cycle files | Rows present | No table; retired or stored in another table. |
| — | No rows | New tables without seed: `batches`, `batch_registrations`, `batch_settings`, `production_holidays`, `cancellation_requests`, `design_service_cancellations`, `order_design_files`, `design_version_mockups`, `contract_template_versions`, `contract_signing_challenges`, `sales_case_first_orders`, `print_shapes`, `product_variant_images`, `subcategory_model_images`, `catalog_account_conversations`, `analytics_conversations`, `product_english_copy`, `quote_requests`, `quote_request_prices`, `batch_ship_together` and the analytics attribution tables. |

## Regeneration proof

- Generator: `data/seed/generate_seed.py`
- Deterministic basis: fixed UUID namespace, fixed timestamps, sorted primary keys and `seed-order.json`; no pseudorandom input is used.
- Regeneration command: `uv run data/seed/generate_seed.py`
- Expected output: 75 CSV files and 744 rows; validation runs before write and reports every assertion as `PASS`.
- Load command: `uv run data/schema/load_seed.py --database data/schema/weavelink-midterm.db`
- Cross-artifact command: `uv run data/tools/check_data_package.py` and `uv run data/tools/check_end_to_end_traceability.py`
- Status on 2026-12-22 (spec sync 2): the data model now follows `supabase/migrations/` (107 tables); `check_data_package.py` reports a count mismatch against the 75-table seed until the seed, `data/schema/` and the checker are regenerated (C-19).
