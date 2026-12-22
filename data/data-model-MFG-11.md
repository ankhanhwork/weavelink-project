# Data Model and Mockup Data: MFG-11 Module Data Model

## 1. Scope

This module index assigns data ownership for MFG-11 Data Analytics, synced with `supabase/migrations/` on 2026-12-22 (spec-sync step 6; `analytics_conversations` added the same day). The full catalogue is `data/04-data-model.md`; this file lists the tables MFG-11 owns, their column types, the migrations that create and change them, and the foreign keys that cross the module boundary.

## 2. Owned entities

| Table | Kind | Specification entity | Canonical attributes and constraints |
|---|---|---|---|
| `analytics_checkouts` | Business | JourneyIntent (checkout) | [`data/04-data-model.md`](04-data-model.md) |
| `analytics_conversations` | Business | AnalyticsConversation | [`data/04-data-model.md`](04-data-model.md) |
| `analytics_design_attribution` | Business | JourneyIntent (design) | [`data/04-data-model.md`](04-data-model.md) |
| `analytics_export_requests` | Business | ExportRequest | [`data/04-data-model.md`](04-data-model.md) |
| `analytics_journeys` | Business | JourneyIntent | [`data/04-data-model.md`](04-data-model.md) |
| `analytics_order_attribution` | Business | JourneyIntent (order) | [`data/04-data-model.md`](04-data-model.md) |
| `analytics_product_entries` | Business | ProductEntry | [`data/04-data-model.md`](04-data-model.md) |
| `analytics_quote_attribution` | Business | JourneyIntent (quote) | [`data/04-data-model.md`](04-data-model.md) |
| `analytics_results` | Business | AnalyticsResult | [`data/04-data-model.md`](04-data-model.md) |

## 3. Attribute traceability

| Table | Persisted attributes (column type) | Trace source |
|---|---|---|
| `analytics_checkouts` | `journey_id uuid`, `design_id uuid`, `occurred_at timestamptz` | `20261110130841_mfg11_checkout_attribution.sql`; spec-MFG-11.md §5.3 |
| `analytics_conversations` | `user_id uuid`, `conversation_id uuid`, `exchanges jsonb`, `updated_at timestamptz` | `20261222230000_analytics_conversations.sql`; spec-MFG-11.md §6 AnalyticsConversation; §5.7 |
| `analytics_design_attribution` | `design_id uuid`, `journey_id uuid`, `first_version_id uuid`, `occurred_at timestamptz` | `20261110084215_mfg11_journey_attribution.sql`; spec-MFG-11.md §5.3 |
| `analytics_export_requests` | `export_id uuid`, `actor_user_id uuid`, `idempotency_key uuid`, `result_id uuid`, `dataset text`, `format text`, `request_hash text`, `state text`, `source_projection jsonb`, `storage_key text`, `row_count integer`, `safe_error_code text`, `attempt integer`, `lease_id uuid`, `lease_expires_at timestamptz`, `created_at timestamptz`, `started_at timestamptz`, `finished_at timestamptz`, `file_expires_at timestamptz` | `20261109093516_mfg11_analytics_exports.sql`; spec-MFG-11.md §6 ExportRequest; FR-003 |
| `analytics_journeys` | `journey_id uuid`, `customer_id uuid`, `product_id uuid`, `template text`, `product_entry_id uuid`, `origin_design_id uuid`, `occurred_at timestamptz`, `dataset text` | `20261110084215_mfg11_journey_attribution.sql`; spec-MFG-11.md §6; §5.3 |
| `analytics_order_attribution` | `order_id uuid`, `journey_id uuid`, `quote_id uuid`, `occurred_at timestamptz` | `20261110130841_mfg11_checkout_attribution.sql`; spec-MFG-11.md §5.3 |
| `analytics_product_entries` | `product_entry_id uuid`, `customer_id uuid`, `product_id uuid`, `occurred_at timestamptz`, `received_at timestamptz`, `schema_version integer`, `dataset text` | `20261110011320_mfg11_product_entries.sql`; spec-MFG-11.md §6 ProductEntry / Journey attribution |
| `analytics_quote_attribution` | `quote_id uuid`, `journey_id uuid`, `occurred_at timestamptz` | `20261110130841_mfg11_checkout_attribution.sql`; spec-MFG-11.md §5.3 |
| `analytics_results` | `result_id uuid`, `generated_at timestamptz`, `expires_at timestamptz`, `payload jsonb`, `source_projection jsonb` | `20261109084422_mfg11_analytics_results.sql`; `20261109093516_mfg11_analytics_exports.sql`; spec-MFG-11.md §6 AnalyticsResult |

## 4. Relationships and cross-module references

| Referencing table and field | Referenced table and field | Check |
|---|---|---|
| `analytics_checkouts.journey_id` | `analytics_journeys.journey_id` | Foreign key in `supabase/migrations/20261110130841_mfg11_checkout_attribution.sql`. |
| `analytics_checkouts.design_id` | `designs.design_id` | Foreign key in `supabase/migrations/20261110130841_mfg11_checkout_attribution.sql`. |
| `analytics_conversations.user_id` | `users.user_id` | Foreign key in `supabase/migrations/20261222230000_analytics_conversations.sql`. |
| `analytics_design_attribution.design_id` | `designs.design_id` | Foreign key in `supabase/migrations/20261110084215_mfg11_journey_attribution.sql`. |
| `analytics_design_attribution.journey_id` | `analytics_journeys.journey_id` | Foreign key in `supabase/migrations/20261110084215_mfg11_journey_attribution.sql`. |
| `analytics_design_attribution.first_version_id` | `design_versions.design_version_id` | Foreign key in `supabase/migrations/20261110084215_mfg11_journey_attribution.sql`. |
| `analytics_export_requests.actor_user_id` | `users.user_id` | Foreign key in `supabase/migrations/20261109093516_mfg11_analytics_exports.sql`. |
| `analytics_export_requests.result_id` | `analytics_results.result_id` | Foreign key in `supabase/migrations/20261109093516_mfg11_analytics_exports.sql`. |
| `analytics_journeys.customer_id` | `users.user_id` | Foreign key in `supabase/migrations/20261110084215_mfg11_journey_attribution.sql`. |
| `analytics_journeys.product_id` | `products.product_id` | Foreign key in `supabase/migrations/20261110084215_mfg11_journey_attribution.sql`. |
| `analytics_journeys.product_entry_id` | `analytics_product_entries.product_entry_id` | Foreign key in `supabase/migrations/20261110084215_mfg11_journey_attribution.sql`. |
| `analytics_journeys.origin_design_id` | `designs.design_id` | Foreign key in `supabase/migrations/20261110084215_mfg11_journey_attribution.sql`. |
| `analytics_order_attribution.order_id` | `orders.order_id` | Foreign key in `supabase/migrations/20261110130841_mfg11_checkout_attribution.sql`. |
| `analytics_order_attribution.journey_id` | `analytics_checkouts.journey_id` | Foreign key in `supabase/migrations/20261110130841_mfg11_checkout_attribution.sql`. |
| `analytics_order_attribution.quote_id` | `analytics_quote_attribution.quote_id` | Foreign key in `supabase/migrations/20261110130841_mfg11_checkout_attribution.sql`. |
| `analytics_product_entries.customer_id` | `users.user_id` | Foreign key in `supabase/migrations/20261110011320_mfg11_product_entries.sql`. |
| `analytics_product_entries.product_id` | `products.product_id` | Foreign key in `supabase/migrations/20261110011320_mfg11_product_entries.sql`. |
| `analytics_quote_attribution.quote_id` | `order_quotes.quote_id` | Foreign key in `supabase/migrations/20261110130841_mfg11_checkout_attribution.sql`. |
| `analytics_quote_attribution.journey_id` | `analytics_checkouts.journey_id` | Foreign key in `supabase/migrations/20261110130841_mfg11_checkout_attribution.sql`. |

## 5. Diagram check

The canonical Mermaid ERD is `data/03-erd.mmd`; `data/04-data-model.md` embeds a verbatim copy. This module's business tables appear as entities: `ANALYTICS_CHECKOUTS`, `ANALYTICS_CONVERSATIONS`, `ANALYTICS_DESIGN_ATTRIBUTION`, `ANALYTICS_EXPORT_REQUESTS`, `ANALYTICS_JOURNEYS`, `ANALYTICS_ORDER_ATTRIBUTION`, `ANALYTICS_PRODUCT_ENTRIES`, `ANALYTICS_QUOTE_ATTRIBUTION`, `ANALYTICS_RESULTS`. Who-did-it foreign keys and extra file links are listed in section 4 but not drawn. The ERD was checked with Mermaid 11.17.2 on 2026-12-22.

## 6. Normalization and rule enforcement

Deliberate snapshots, JSON columns and asset-ID arrays are recorded in `data/04-data-model.md` section **Normalization check and deliberate exceptions**; the enforcement point for each business rule is in its **Business-rule enforcement map**. This module adds no second owner or duplicate business fact.

## 7. Schema and seed evidence

The authoritative schema is `supabase/migrations/` (schema `app_private`). The seed in `data/seed/` and the SQLite validation schema in `data/schema/` still follow the 2026-11 logical model and were not regenerated in spec sync (C-19 in `docs/build/spec-sync.md`).

| Table | Seed CSV in `data/seed/` |
|---|---|
| `analytics_checkouts` | None yet (C-19). |
| `analytics_conversations` | None yet (C-19). |
| `analytics_design_attribution` | None yet (C-19). |
| `analytics_export_requests` | `17_export_requests.csv` (seeded under the old name `export_requests`) |
| `analytics_journeys` | `29_journey_intents.csv` (seeded under the old name `journey_intents`) |
| `analytics_order_attribution` | None yet (C-19). |
| `analytics_product_entries` | `22_product_entries.csv` (seeded under the old name `product_entries`) |
| `analytics_quote_attribution` | None yet (C-19). |
| `analytics_results` | `01_analytics_results.csv` |

## 8. End-to-end traceability

`data/07-end-to-end-traceability.md` links the PRD item, module function requirement, input/output contract, table and column, representative seed row and screen. It records when an output is session-only or derived rather than stored.

## 9. Validation record

On 2026-12-22 the migrations were replayed in filename order and the tables, columns, constraints and foreign keys above were read from the result; the ERD was parsed and rendered with Mermaid 11.17.2. `uv run data/tools/check_data_package.py` reports a count mismatch against the 75-table seed until C-19 is resolved; after the seed is regenerated, `uv run data/seed/generate_seed.py` and `uv run data/schema/load_seed.py --database data/schema/weavelink-midterm.db` must both pass.

## 10. Source and scope control

This is a derived data document. The running website and `supabase/migrations/` are the reference since spec sync (2026-12); `docs/prd.md` and `docs/spec/` give the business meaning. A new table, column, relationship or rule needs a migration and a cited specification section.

## 11. Privacy declaration

- [x] This file lists table and column names only; it contains no row data, password, key or personal data.
- [x] Every seed row is synthetic; email fixtures use the reserved `example.invalid` domain; assets use synthetic storage keys.
- [x] Passwords are held by Supabase Auth and tokens only as hashes, never live values.
- [x] Personal try-on photos and generated results are session-only and never appear in seed, schema or order payloads.
