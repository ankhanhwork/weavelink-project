# Data Model and Mockup Data: MFG-06 Module Data Model

## 1. Scope

This module index assigns data ownership for MFG-06 Order & Payment, synced with `supabase/migrations/` on 2026-12-22 (spec-sync step 6; spec sync 2 the same day, migrations up to `20261222242000_batch_foreign_keys.sql`). The full catalogue is `data/04-data-model.md`; this file lists the tables MFG-06 owns, their column types, the migrations that create and change them, and the foreign keys that cross the module boundary.

## 2. Owned entities

| Table | Kind | Specification entity | Canonical attributes and constraints |
|---|---|---|---|
| `cancellation_requests` | Business | CancellationRequest | [`data/04-data-model.md`](04-data-model.md) |
| `order_buyer_ids` | Business | OrderBuyerId | [`data/04-data-model.md`](04-data-model.md) |
| `order_design_files` | Business | OrderDesignFiles | [`data/04-data-model.md`](04-data-model.md) |
| `order_events` | Business | OrderTimelineEvent | [`data/04-data-model.md`](04-data-model.md) |
| `order_quotes` | Business | Quote | [`data/04-data-model.md`](04-data-model.md) |
| `order_refunds` | Business | OrderRefund | [`data/04-data-model.md`](04-data-model.md) |
| `order_samples` | Business | ProductionSample | [`data/04-data-model.md`](04-data-model.md) |
| `orders` | Business | Order | [`data/04-data-model.md`](04-data-model.md) |
| `payment_attempts` | Business | PaymentTransaction | [`data/04-data-model.md`](04-data-model.md) |
| `quote_request_prices` | Business | QuoteRequestPrice | [`data/04-data-model.md`](04-data-model.md) |
| `quote_requests` | Business | QuoteRequest | [`data/04-data-model.md`](04-data-model.md) |
| `order_idempotency` | Technical | — | [`data/04-data-model.md`](04-data-model.md) |
| `order_number_counters` | Technical | — | [`data/04-data-model.md`](04-data-model.md) |

## 3. Attribute traceability

| Table | Persisted attributes (column type) | Trace source |
|---|---|---|
| `cancellation_requests` | `request_id uuid`, `order_id uuid`, `requested_by_user_id uuid`, `reason text`, `status text`, `fee_vnd bigint`, `retained_from_deposit_vnd bigint`, `decided_by_user_id uuid`, `decided_at timestamptz`, `decision_note text`, `pay_due_at timestamptz`, `reminded_at timestamptz`, `created_at timestamptz`, `resolved_at timestamptz` | `20261218140000_cancellation_requests.sql`; spec-MFG-06.md §6 CancellationRequest; FR-007; BR-013 |
| `order_buyer_ids` | `order_id uuid`, `citizen_id text`, `created_at timestamptz` | `20261218220000_order_buyer_contact.sql`; spec-MFG-06.md §6 OrderBuyerId; BR-021 |
| `order_design_files` | `order_id uuid`, `front_asset_id uuid`, `back_asset_id uuid`, `logo_asset_ids uuid[]`, `extra_asset_ids uuid[]`, `spec jsonb`, `customer_changed text[]`, `drawing_asset_id uuid`, `updated_at timestamptz`, `left_asset_id uuid`, `right_asset_id uuid` | `20261219090000_design_service_offline_and_order_files.sql`; `20261222250000_order_sleeve_images.sql`; spec-MFG-06.md §6 OrderDesignFiles; BR-022 |
| `order_events` | `event_id uuid`, `order_id uuid`, `actor_user_id uuid`, `event_type text`, `details jsonb`, `created_at timestamptz` | `20261107005429_mfg06_order_payment_core.sql`; spec-MFG-06.md §6 OrderTimelineEvent; spec-MFG-07.md §6 |
| `order_quotes` | `quote_id uuid`, `customer_id uuid`, `design_id uuid`, `design_version_id uuid`, `product_version_id uuid`, `request_json jsonb`, `merchandise_subtotal_vnd bigint`, `shipping_vnd bigint`, `tax_vnd bigint`, `total_vnd bigint`, `expires_at timestamptz`, `consumed_at timestamptz`, `created_at timestamptz`, `order_id uuid`, `quote_purpose text`, `revision_cycle integer`, `design_fee_vnd bigint`, `merge_opt_in boolean`, `merge_discount_vnd bigint`, `merge_policy_version text`, `replaces_quote_id uuid`, `sample_choice text`, `sample_fee_vnd bigint`, `sample_cost_vnd bigint`, `quote_request_id uuid` | `20261107010437_mfg06_server_quotes.sql` (+6 later, `quote_request_id` in `20261222120000_dony_quote_requests.sql`); spec-MFG-06.md §6 Quote; FR-002 |
| `order_refunds` | `refund_id uuid`, `order_id uuid`, `payment_attempt_id uuid`, `amount_vnd bigint`, `status text`, `requested_by_user_id uuid`, `requested_at timestamptz`, `settled_by_user_id uuid`, `settled_at timestamptz`, `failure_reason text` | `20261108155554_mfg06_r6_cancellation_refunds.sql`; spec-MFG-06.md §6 OrderRefund; FR-005; BR-013 |
| `order_samples` | `sample_id uuid`, `order_id uuid`, `cycle integer`, `design_version_id uuid`, `status text`, `carrier text`, `tracking_number text`, `revision_reason text`, `estimated_delivery_from date`, `estimated_delivery_to date`, `started_at timestamptz`, `dispatched_at timestamptz`, `received_at timestamptz`, `decided_at timestamptz` | `20261107020938_mfg06_r4_completion.sql`; spec-MFG-06.md §6 ProductionSample; BR-015 |
| `orders` | `order_id uuid`, `order_number text`, `customer_id uuid`, `design_id uuid`, `design_version_id uuid`, `product_version_id uuid`, `product_name_snapshot text`, `sku_snapshot text`, `buyer_type text`, `buyer_legal_name text`, `buyer_tax_id text`, `billing_address text`, `size_quantities jsonb`, `recipient_name text`, `phone text`, `address_line text`, `ward text`, `province text`, `country text`, `merchandise_subtotal_vnd bigint`, `shipping_vnd bigint`, `tax_vnd bigint`, `total_vnd bigint`, `status text`, `contract_total_vnd bigint`, `deposit_percent integer`, `accepted_deposit_vnd bigint`, `balance_due_vnd bigint`, `digital_approved_at timestamptz`, `sample_started_at timestamptz`, `sample_carrier text`, `sample_tracking text`, `sample_dispatched_at timestamptz`, `sample_received_at timestamptz`, `sample_approved_at timestamptz`, `contract_signed_at timestamptz`, `production_started_at timestamptz`, `carrier text`, `tracking_number text`, `shipment_received_at timestamptz`, `shipped_at timestamptz`, `delivery_evidence text`, `received_at timestamptz`, `created_at timestamptz`, `updated_at timestamptz`, `version integer`, `current_sample_cycle integer`, `sample_estimated_delivery_from date`, `sample_estimated_delivery_to date`, `estimated_delivery_from date`, `estimated_delivery_to date`, `delivery_evidence_verified_at timestamptz`, `balance_due_at timestamptz`, `design_fee_vnd bigint`, `cancelled_at timestamptz`, `cancelled_by_user_id uuid`, `cancellation_reason text`, `cancelled_from_status text`, `merge_opt_in boolean`, `merge_discount_vnd bigint`, `merge_policy_version text`, `sample_choice text`, `sample_fee_vnd bigint`, `sample_delivered_at timestamptz`, `sample_response_due_at timestamptz`, `sample_cost_vnd bigint`, `contact_phone text`, `contact_email text`, `signer_position text` | `20261107005429_mfg06_order_payment_core.sql` (+7 later); spec-MFG-06.md §6 Order, BuyerOrganization snapshot; spec-MFG-07.md §6 Order |
| `payment_attempts` | `payment_attempt_id uuid`, `order_id uuid`, `customer_id uuid`, `purpose text`, `amount_vnd bigint`, `status text`, `created_at timestamptz`, `settled_at timestamptz`, `reconciled_by_user_id uuid`, `reconciled_at timestamptz`, `reconciliation_note text` | `20261107005429_mfg06_order_payment_core.sql`; `20261111162935_mfg06_r6_manual_reconciliation.sql`; spec-MFG-06.md §6 PaymentTransaction; FR-004/005 |
| `quote_request_prices` | `price_id uuid`, `quote_request_id uuid`, `total_vnd bigint`, `priced_at timestamptz`, `valid_until timestamptz` | `20261222180000_quote_history.sql`; spec-MFG-06.md §6 QuoteRequestPrice; FR-011 |
| `quote_requests` | `quote_request_id uuid`, `customer_id uuid`, `design_id uuid`, `design_version_id uuid`, `product_version_id uuid`, `request_json jsonb`, `product_name text`, `quantity integer`, `buyer_type text`, `buyer_name text`, `total_vnd bigint`, `priced_by uuid`, `priced_at timestamptz`, `valid_until timestamptz`, `created_at timestamptz` | `20261222120000_dony_quote_requests.sql`; spec-MFG-06.md §6 QuoteRequest; FR-011; spec-MFG-06.md FR-002 |
| `order_idempotency` | `actor_user_id uuid`, `idempotency_key uuid`, `request_hash text`, `response jsonb`, `created_at timestamptz` | `20261107005429_mfg06_order_payment_core.sql`; spec-MFG-06.md FR-003 |
| `order_number_counters` | `order_year integer`, `last_number integer` | `20261107005429_mfg06_order_payment_core.sql`; spec-MFG-06.md BR-017 |

## 4. Relationships and cross-module references

| Referencing table and field | Referenced table and field | Check |
|---|---|---|
| `analytics_order_attribution.order_id` | `orders.order_id` | Foreign key in `supabase/migrations/20261110130841_mfg11_checkout_attribution.sql`. |
| `analytics_quote_attribution.quote_id` | `order_quotes.quote_id` | Foreign key in `supabase/migrations/20261110130841_mfg11_checkout_attribution.sql`. |
| `batch_memberships.order_id` | `orders.order_id` | Foreign key in `supabase/migrations/20261110145411_mfg10_r7_production_planning.sql`. |
| `batch_registrations.order_id` | `orders.order_id` | Foreign key in `supabase/migrations/20261218090000_batch_production.sql`. |
| `batch_ship_together.order_id` | `orders.order_id` | Foreign key in `supabase/migrations/20261222232000_batch_ship_together.sql`. |
| `cancellation_requests.order_id` | `orders.order_id` | Foreign key in `supabase/migrations/20261218140000_cancellation_requests.sql`. |
| `cancellation_requests.requested_by_user_id` | `users.user_id` | Foreign key in `supabase/migrations/20261218140000_cancellation_requests.sql`. |
| `cancellation_requests.decided_by_user_id` | `users.user_id` | Foreign key in `supabase/migrations/20261218140000_cancellation_requests.sql`. |
| `design_requests.fee_order_id` | `orders.order_id` | Foreign key in `supabase/migrations/20261108210000_order_design_fee_allocation.sql`. |
| `design_service_cancellations.order_id` | `orders.order_id` | Foreign key in `supabase/migrations/20261219090100_cancellation_requests.sql`. |
| `flexible_preferences.quote_id` | `order_quotes.quote_id` | Foreign key in `supabase/migrations/20261110135703_mfg10_r7_flexible_terms.sql`. |
| `individual_production_plans.order_id` | `orders.order_id` | Foreign key in `supabase/migrations/20261110145411_mfg10_r7_production_planning.sql`. |
| `order_buyer_ids.order_id` | `orders.order_id` | Foreign key in `supabase/migrations/20261218220000_order_buyer_contact.sql`. |
| `order_contracts.order_id` | `orders.order_id` | Foreign key in `supabase/migrations/20261107005429_mfg06_order_payment_core.sql`. |
| `order_contracts.approved_sample_id` | `order_samples.sample_id` | Foreign key in `supabase/migrations/20261107020938_mfg06_r4_completion.sql`. |
| `order_design_files.order_id` | `orders.order_id` | Foreign key in `supabase/migrations/20261219090000_design_service_offline_and_order_files.sql`. |
| `order_design_files.front_asset_id` | `assets.asset_id` | Foreign key in `supabase/migrations/20261219090000_design_service_offline_and_order_files.sql`. |
| `order_design_files.back_asset_id` | `assets.asset_id` | Foreign key in `supabase/migrations/20261219090000_design_service_offline_and_order_files.sql`. |
| `order_design_files.drawing_asset_id` | `assets.asset_id` | Foreign key in `supabase/migrations/20261219090000_design_service_offline_and_order_files.sql`. |
| `order_design_files.left_asset_id` | `assets.asset_id` | Foreign key in `supabase/migrations/20261222250000_order_sleeve_images.sql`. |
| `order_design_files.right_asset_id` | `assets.asset_id` | Foreign key in `supabase/migrations/20261222250000_order_sleeve_images.sql`. |
| `order_events.order_id` | `orders.order_id` | Foreign key in `supabase/migrations/20261107005429_mfg06_order_payment_core.sql`. |
| `order_events.actor_user_id` | `users.user_id` | Foreign key in `supabase/migrations/20261107005429_mfg06_order_payment_core.sql`. |
| `order_idempotency.actor_user_id` | `users.user_id` | Foreign key in `supabase/migrations/20261107005429_mfg06_order_payment_core.sql`. |
| `order_quotes.customer_id` | `users.user_id` | Foreign key in `supabase/migrations/20261107010437_mfg06_server_quotes.sql`. |
| `order_quotes.design_id` | `designs.design_id` | Foreign key in `supabase/migrations/20261107010437_mfg06_server_quotes.sql`. |
| `order_quotes.design_version_id` | `design_versions.design_version_id` | Foreign key in `supabase/migrations/20261107010437_mfg06_server_quotes.sql`. |
| `order_quotes.product_version_id` | `product_versions.product_version_id` | Foreign key in `supabase/migrations/20261107010437_mfg06_server_quotes.sql`. |
| `order_quotes.order_id` | `orders.order_id` | Foreign key in `supabase/migrations/20261107020938_mfg06_r4_completion.sql`. |
| `order_quotes.replaces_quote_id` | `order_quotes.quote_id` | Foreign key in `supabase/migrations/20261110135703_mfg10_r7_flexible_terms.sql`. |
| `order_quotes.quote_request_id` | `quote_requests.quote_request_id` | Foreign key in `supabase/migrations/20261222120000_dony_quote_requests.sql`. |
| `order_refunds.order_id` | `orders.order_id` | Foreign key in `supabase/migrations/20261108155554_mfg06_r6_cancellation_refunds.sql`. |
| `order_refunds.payment_attempt_id` | `payment_attempts.payment_attempt_id` | Foreign key in `supabase/migrations/20261108155554_mfg06_r6_cancellation_refunds.sql`. |
| `order_refunds.requested_by_user_id` | `users.user_id` | Foreign key in `supabase/migrations/20261108155554_mfg06_r6_cancellation_refunds.sql`. |
| `order_refunds.settled_by_user_id` | `users.user_id` | Foreign key in `supabase/migrations/20261108155554_mfg06_r6_cancellation_refunds.sql`. |
| `order_samples.order_id` | `orders.order_id` | Foreign key in `supabase/migrations/20261107020938_mfg06_r4_completion.sql`. |
| `order_samples.design_version_id` | `design_versions.design_version_id` | Foreign key in `supabase/migrations/20261107020938_mfg06_r4_completion.sql`. |
| `orders.customer_id` | `users.user_id` | Foreign key in `supabase/migrations/20261107005429_mfg06_order_payment_core.sql`. |
| `orders.design_id` | `designs.design_id` | Foreign key in `supabase/migrations/20261107005429_mfg06_order_payment_core.sql`. |
| `orders.design_version_id` | `design_versions.design_version_id` | Foreign key in `supabase/migrations/20261107005429_mfg06_order_payment_core.sql`. |
| `orders.product_version_id` | `product_versions.product_version_id` | Foreign key in `supabase/migrations/20261107005429_mfg06_order_payment_core.sql`. |
| `orders.cancelled_by_user_id` | `users.user_id` | Foreign key in `supabase/migrations/20261108155554_mfg06_r6_cancellation_refunds.sql`. |
| `payment_attempts.order_id` | `orders.order_id` | Foreign key in `supabase/migrations/20261107005429_mfg06_order_payment_core.sql`. |
| `payment_attempts.customer_id` | `users.user_id` | Foreign key in `supabase/migrations/20261107005429_mfg06_order_payment_core.sql`. |
| `payment_attempts.reconciled_by_user_id` | `users.user_id` | Foreign key in `supabase/migrations/20261111162935_mfg06_r6_manual_reconciliation.sql`. |
| `production_readiness.order_id` | `orders.order_id` | Foreign key in `supabase/migrations/20261110135703_mfg10_r7_flexible_terms.sql`. |
| `production_wait_notices.order_id` | `orders.order_id` | Foreign key in `supabase/migrations/20261110151950_mfg10_r7_wait_notices.sql`. |
| `quote_request_prices.quote_request_id` | `quote_requests.quote_request_id` | Foreign key in `supabase/migrations/20261222180000_quote_history.sql`. |
| `quote_requests.customer_id` | `users.user_id` | Foreign key in `supabase/migrations/20261222120000_dony_quote_requests.sql`. |
| `quote_requests.design_id` | `designs.design_id` | Foreign key in `supabase/migrations/20261222120000_dony_quote_requests.sql`. |
| `quote_requests.design_version_id` | `design_versions.design_version_id` | Foreign key in `supabase/migrations/20261222120000_dony_quote_requests.sql`. |
| `quote_requests.product_version_id` | `product_versions.product_version_id` | Foreign key in `supabase/migrations/20261222120000_dony_quote_requests.sql`. |
| `quote_requests.priced_by` | `staff_accounts.staff_account_id` | Foreign key in `supabase/migrations/20261222120000_dony_quote_requests.sql`. |
| `sales_case_first_orders.order_id` | `orders.order_id` | Foreign key in `supabase/migrations/20261212154000_claim_first_sales_case_order.sql`. |

## 5. Diagram check

The canonical Mermaid ERD is `data/03-erd.mmd`; `data/04-data-model.md` embeds a verbatim copy. This module's business tables appear as entities: `CANCELLATION_REQUESTS`, `ORDER_BUYER_IDS`, `ORDER_DESIGN_FILES`, `ORDER_EVENTS`, `ORDER_QUOTES`, `ORDER_REFUNDS`, `ORDER_SAMPLES`, `ORDERS`, `PAYMENT_ATTEMPTS`, `QUOTE_REQUEST_PRICES`, `QUOTE_REQUESTS`. Left out of the ERD as legacy or technical tables: `order_idempotency`, `order_number_counters`. Who-did-it foreign keys and extra file links are listed in section 4 but not drawn. The ERD was checked with Mermaid 11.17.2 on 2026-12-22.

## 6. Normalization and rule enforcement

Deliberate snapshots, JSON columns and asset-ID arrays are recorded in `data/04-data-model.md` section **Normalization check and deliberate exceptions**; the enforcement point for each business rule is in its **Business-rule enforcement map**. This module adds no second owner or duplicate business fact.

## 7. Schema and seed evidence

The authoritative schema is `supabase/migrations/` (schema `app_private`). The synthetic seed in `data/seed/` and the generated script `data/schema/current-schema.sql` use the same table and column names; regenerated on 2026-12-22 (C-19).

| Table | Seed CSV in `data/seed/` |
|---|---|
| `cancellation_requests` | `71_cancellation_requests.csv` |
| `order_buyer_ids` | `73_order_buyer_ids.csv` |
| `order_design_files` | `74_order_design_files.csv` |
| `order_events` | `75_order_events.csv` |
| `order_quotes` | `76_order_quotes.csv` |
| `order_refunds` | `84_order_refunds.csv` |
| `order_samples` | `77_order_samples.csv` |
| `orders` | `66_orders.csv` |
| `payment_attempts` | `78_payment_attempts.csv` |
| `quote_request_prices` | `79_quote_request_prices.csv` |
| `quote_requests` | `67_quote_requests.csv` |
| `order_idempotency` | No CSV (technical). |
| `order_number_counters` | No CSV (technical). |

## 8. End-to-end traceability

`data/07-end-to-end-traceability.md` links the PRD item, module function requirement, input/output contract, table and column, representative seed row and screen. It records when an output is session-only or derived rather than stored.

## 9. Validation record

On 2026-12-22 the migrations were replayed in filename order and the tables, columns, constraints and foreign keys above were read from the result; the ERD was parsed and rendered with Mermaid 11.17.2. After the seed regeneration (C-19) `uv run data/seed/generate_seed.py`, `uv run data/tools/check_data_package.py` and `uv run data/tools/check_end_to_end_traceability.py` pass; no load into a PostgreSQL server has been run.

## 10. Source and scope control

This is a derived data document. The running website and `supabase/migrations/` are the reference since spec sync (2026-12); `docs/prd.md` and `docs/spec/` give the business meaning. A new table, column, relationship or rule needs a migration and a cited specification section.

## 11. Privacy declaration

- [x] This file lists table and column names only; it contains no row data, password, key or personal data.
- [x] Every seed row is synthetic; email fixtures use the reserved `example.invalid` domain; assets use synthetic storage keys.
- [x] Passwords are held by Supabase Auth and tokens only as hashes, never live values.
- [x] Personal try-on photos and generated results are session-only and never appear in seed, schema or order payloads.
