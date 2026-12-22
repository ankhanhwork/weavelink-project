# Data Model and Mockup Data: MFG-10 Module Data Model

## 1. Scope

This module index assigns data ownership for MFG-10 Batch, synced with `supabase/migrations/` on 2026-12-22 (spec-sync step 6; spec sync 2 the same day, migrations up to `20261222242000_batch_foreign_keys.sql`). The full catalogue is `data/04-data-model.md`; this file lists the tables MFG-10 owns, their column types, the migrations that create and change them, and the foreign keys that cross the module boundary.

## 2. Owned entities

| Table | Kind | Specification entity | Canonical attributes and constraints |
|---|---|---|---|
| `batch_registrations` | Business | BatchRegistration | [`data/04-data-model.md`](04-data-model.md) |
| `batch_settings` | Business | BatchSettings | [`data/04-data-model.md`](04-data-model.md) |
| `batch_ship_together` | Business | BatchShipTogether | [`data/04-data-model.md`](04-data-model.md) |
| `batches` | Business | Batch | [`data/04-data-model.md`](04-data-model.md) |
| `production_capacity_profiles` | Business | ProductionCapacityProfile | [`data/04-data-model.md`](04-data-model.md) |
| `production_holidays` | Business | — | [`data/04-data-model.md`](04-data-model.md) |
| `batch_memberships` | Legacy | BatchMembership | [`data/04-data-model.md`](04-data-model.md) |
| `flexible_preferences` | Legacy | FlexiblePreference | [`data/04-data-model.md`](04-data-model.md) |
| `individual_production_plans` | Legacy | IndividualProductionPlan | [`data/04-data-model.md`](04-data-model.md) |
| `production_batches` | Legacy | ProductionBatch | [`data/04-data-model.md`](04-data-model.md) |
| `production_notice_settings` | Legacy | — | [`data/04-data-model.md`](04-data-model.md) |
| `production_readiness` | Legacy | ProductionReadiness | [`data/04-data-model.md`](04-data-model.md) |
| `production_risk_notices` | Legacy | — | [`data/04-data-model.md`](04-data-model.md) |
| `production_wait_notices` | Legacy | — | [`data/04-data-model.md`](04-data-model.md) |

## 3. Attribute traceability

| Table | Persisted attributes (column type) | Trace source |
|---|---|---|
| `batch_registrations` | `order_id uuid`, `batch_id uuid`, `customer_id uuid`, `quantity integer`, `needed_by date`, `state text`, `batch_subtotal_vnd bigint`, `alone_subtotal_vnd bigint`, `registered_at timestamptz`, `ready_at timestamptz`, `updated_at timestamptz` | `20261218090000_batch_production.sql`; spec-MFG-10.md §6 BatchRegistration |
| `batch_settings` | `singleton boolean`, `targets integer[]`, `floor_percent integer`, `open_days integer`, `extension_workdays integer`, `signing_workdays integer`, `sample_response_workdays integer`, `max_sewing_days integer`, `version integer`, `updated_by_user_id uuid`, `updated_at timestamptz`, `min_orders integer`, `customer_share_pct integer`, `setup_cost_vnd bigint`, `cutting_cost_vnd bigint`, `coordination_cost_vnd bigint`, `fabric_saving_pct numeric(4, 1)` | `20261219100000_batch_settings.sql`; `20261219110000_batch_economics.sql`; `20261222242000_batch_foreign_keys.sql`; spec-MFG-10.md §6 BatchSettings |
| `batch_ship_together` | `shared_id uuid`, `batch_id uuid`, `order_id uuid`, `added_by_user_id uuid`, `added_at timestamptz`, `removed_at timestamptz` | `20261222232000_batch_ship_together.sql`; spec-MFG-10.md §6 BatchShipTogether; FR-009 |
| `batches` | `batch_id uuid`, `product_id uuid`, `material_profile_id uuid`, `fabric_color text`, `capacity_profile_id uuid`, `target integer`, `status text`, `opened_at timestamptz`, `closes_on date`, `extended boolean`, `closed_on date`, `signing_deadline date`, `confirmed_by_user_id uuid`, `confirmed_at timestamptz`, `version integer` | `20261218090000_batch_production.sql`; `20261222242000_batch_foreign_keys.sql`; `20261222241000_batch_customer_notices.sql` (Shortfall/Cancelled notice trigger); spec-MFG-10.md §6 Batch |
| `production_capacity_profiles` | `capacity_profile_id uuid`, `production_type_key text`, `material_profile_id uuid`, `daily_output_capacity integer`, `active boolean`, `version integer`, `updated_by_staff_id uuid`, `updated_at timestamptz`, `finishing_workdays integer` | `20261110132735_mfg10_r7_flexibility_capacity.sql`; `20261130092818_mfg10_profile_finishing_days.sql`; spec-MFG-10.md §6 ProductionCapacityProfile |
| `production_holidays` | `holiday_on date`, `label text` | `20261219100000_batch_settings.sql`; spec-MFG-10.md §5.2 |
| `batch_memberships` | `batch_membership_id uuid`, `batch_id uuid`, `order_id uuid`, `assigned_at timestamptz`, `released_at timestamptz`, `started_at timestamptz`, `active boolean`, `lock_start_version integer` | `20261110145411_mfg10_r7_production_planning.sql`; spec-MFG-10.md v4.2 |
| `flexible_preferences` | `flexible_preference_id uuid`, `quote_id uuid`, `merge_opt_in boolean`, `accepted_policy_version text`, `accepted_at timestamptz`, `incentive_vnd bigint`, `created_at timestamptz` | `20261110135703_mfg10_r7_flexible_terms.sql`; spec-MFG-10.md v4.2 (superseded by Batch v5) |
| `individual_production_plans` | `individual_plan_id uuid`, `order_id uuid`, `approved_by_staff_id uuid`, `approved_at timestamptz`, `started_by_staff_id uuid`, `started_at timestamptz`, `status text`, `retained_incentive_vnd bigint`, `version integer`, `capacity_profile_id uuid`, `scheduled_start_at timestamptz`, `planned_completion_at timestamptz`, `total_quantity integer`, `required_workdays integer`, `released_at timestamptz` | `20261110145411_mfg10_r7_production_planning.sql`; `20261130092801_mfg10_individual_plan_capacity.sql`; spec-MFG-10.md v4.2 |
| `production_batches` | `batch_id uuid`, `capacity_profile_id uuid`, `kind text`, `status text`, `scheduled_start_at timestamptz`, `planned_completion_at timestamptz`, `daily_capacity_snapshot integer`, `total_quantity integer`, `required_workdays integer`, `approved_by_staff_id uuid`, `approved_at timestamptz`, `locked_at timestamptz`, `started_at timestamptz`, `version integer` | `20261110145411_mfg10_r7_production_planning.sql`; spec-MFG-10.md v4.2 |
| `production_notice_settings` | `setting_version integer`, `warning_lead_workdays integer`, `saved_by_user_id uuid`, `saved_at timestamptz` | `20261110151950_mfg10_r7_wait_notices.sql`; spec-MFG-10.md v4.2 |
| `production_readiness` | `production_readiness_id uuid`, `order_id uuid`, `production_ready_at timestamptz`, `readiness_day_1 date`, `last_waiting_date date`, `wait_end_exclusive_at timestamptz`, `production_window_first_date date`, `earliest_completion_date date`, `production_due_date date`, `production_due_end_exclusive_at timestamptz`, `calendar_version text`, `waiting_workdays integer`, `production_window_min_workdays integer`, `production_window_max_workdays integer`, `created_at timestamptz` | `20261110135703_mfg10_r7_flexible_terms.sql`; spec-MFG-10.md v4.2 |
| `production_risk_notices` | `notice_id uuid`, `plan_kind text`, `plan_id uuid`, `reason text`, `due_date date`, `earliest_finish date`, `outbox_event_id uuid`, `created_at timestamptz` | `20261130092748_mfg10_s46_late_risk_notices.sql`; spec-MFG-10.md v4.2 |
| `production_wait_notices` | `notice_id uuid`, `order_id uuid`, `notice_kind text`, `last_waiting_date date`, `setting_version integer`, `outbox_event_id uuid`, `created_at timestamptz` | `20261110151950_mfg10_r7_wait_notices.sql`; spec-MFG-10.md v4.2 |

## 4. Relationships and cross-module references

| Referencing table and field | Referenced table and field | Check |
|---|---|---|
| `batch_memberships.batch_id` | `production_batches.batch_id` | Foreign key in `supabase/migrations/20261110145411_mfg10_r7_production_planning.sql`. |
| `batch_memberships.order_id` | `orders.order_id` | Foreign key in `supabase/migrations/20261110145411_mfg10_r7_production_planning.sql`. |
| `batch_registrations.order_id` | `orders.order_id` | Foreign key in `supabase/migrations/20261218090000_batch_production.sql`. |
| `batch_registrations.batch_id` | `batches.batch_id` | Foreign key in `supabase/migrations/20261218090000_batch_production.sql`. |
| `batch_settings.updated_by_user_id` | `users.user_id` | Foreign key in `supabase/migrations/20261222242000_batch_foreign_keys.sql`. |
| `batch_ship_together.batch_id` | `batches.batch_id` | Foreign key in `supabase/migrations/20261222232000_batch_ship_together.sql`. |
| `batch_ship_together.order_id` | `orders.order_id` | Foreign key in `supabase/migrations/20261222232000_batch_ship_together.sql`. |
| `batch_ship_together.added_by_user_id` | `users.user_id` | Foreign key in `supabase/migrations/20261222232000_batch_ship_together.sql`. |
| `batches.product_id` | `products.product_id` | Foreign key in `supabase/migrations/20261218090000_batch_production.sql`. |
| `batches.capacity_profile_id` | `production_capacity_profiles.capacity_profile_id` | Foreign key in `supabase/migrations/20261218090000_batch_production.sql`. |
| `batches.material_profile_id` | `material_profiles.material_profile_id` | Foreign key in `supabase/migrations/20261222242000_batch_foreign_keys.sql`. |
| `batches.confirmed_by_user_id` | `users.user_id` | Foreign key in `supabase/migrations/20261222242000_batch_foreign_keys.sql`. |
| `flexible_preferences.quote_id` | `order_quotes.quote_id` | Foreign key in `supabase/migrations/20261110135703_mfg10_r7_flexible_terms.sql`. |
| `individual_production_plans.order_id` | `orders.order_id` | Foreign key in `supabase/migrations/20261110145411_mfg10_r7_production_planning.sql`. |
| `individual_production_plans.approved_by_staff_id` | `staff_accounts.staff_account_id` | Foreign key in `supabase/migrations/20261110145411_mfg10_r7_production_planning.sql`. |
| `individual_production_plans.started_by_staff_id` | `staff_accounts.staff_account_id` | Foreign key in `supabase/migrations/20261110145411_mfg10_r7_production_planning.sql`. |
| `individual_production_plans.capacity_profile_id` | `production_capacity_profiles.capacity_profile_id` | Foreign key in `supabase/migrations/20261130092801_mfg10_individual_plan_capacity.sql`. |
| `production_batches.capacity_profile_id` | `production_capacity_profiles.capacity_profile_id` | Foreign key in `supabase/migrations/20261110145411_mfg10_r7_production_planning.sql`. |
| `production_batches.approved_by_staff_id` | `staff_accounts.staff_account_id` | Foreign key in `supabase/migrations/20261110145411_mfg10_r7_production_planning.sql`. |
| `production_capacity_profiles.material_profile_id` | `material_profiles.material_profile_id` | Foreign key in `supabase/migrations/20261110132735_mfg10_r7_flexibility_capacity.sql`. |
| `production_capacity_profiles.updated_by_staff_id` | `staff_accounts.staff_account_id` | Foreign key in `supabase/migrations/20261110132735_mfg10_r7_flexibility_capacity.sql`. |
| `production_notice_settings.saved_by_user_id` | `users.user_id` | Foreign key in `supabase/migrations/20261110151950_mfg10_r7_wait_notices.sql`. |
| `production_readiness.order_id` | `orders.order_id` | Foreign key in `supabase/migrations/20261110135703_mfg10_r7_flexible_terms.sql`. |
| `production_risk_notices.outbox_event_id` | `outbox_events.outbox_event_id` | Foreign key in `supabase/migrations/20261130092748_mfg10_s46_late_risk_notices.sql`. |
| `production_wait_notices.order_id` | `orders.order_id` | Foreign key in `supabase/migrations/20261110151950_mfg10_r7_wait_notices.sql`. |
| `production_wait_notices.setting_version` | `production_notice_settings.setting_version` | Foreign key in `supabase/migrations/20261110151950_mfg10_r7_wait_notices.sql`. |
| `production_wait_notices.outbox_event_id` | `outbox_events.outbox_event_id` | Foreign key in `supabase/migrations/20261110151950_mfg10_r7_wait_notices.sql`. |

## 5. Diagram check

The canonical Mermaid ERD is `data/03-erd.mmd`; `data/04-data-model.md` embeds a verbatim copy. This module's business tables appear as entities: `BATCH_REGISTRATIONS`, `BATCH_SETTINGS`, `BATCH_SHIP_TOGETHER`, `BATCHES`, `PRODUCTION_CAPACITY_PROFILES`, `PRODUCTION_HOLIDAYS`. Left out of the ERD as legacy or technical tables: `batch_memberships`, `flexible_preferences`, `individual_production_plans`, `production_batches`, `production_notice_settings`, `production_readiness`, `production_risk_notices`, `production_wait_notices`. Who-did-it foreign keys and extra file links are listed in section 4 but not drawn. The ERD was checked with Mermaid 11.17.2 on 2026-12-22.

## 6. Normalization and rule enforcement

Deliberate snapshots, JSON columns and asset-ID arrays are recorded in `data/04-data-model.md` section **Normalization check and deliberate exceptions**; the enforcement point for each business rule is in its **Business-rule enforcement map**. This module adds no second owner or duplicate business fact.

## 7. Schema and seed evidence

The authoritative schema is `supabase/migrations/` (schema `app_private`). The synthetic seed in `data/seed/` and the generated script `data/schema/current-schema.sql` use the same table and column names; regenerated on 2026-12-22 (C-19).

| Table | Seed CSV in `data/seed/` |
|---|---|
| `batch_registrations` | `69_batch_registrations.csv` |
| `batch_settings` | `16_batch_settings.csv` |
| `batch_ship_together` | `70_batch_ship_together.csv` |
| `batches` | `52_batches.csv` |
| `production_capacity_profiles` | `49_production_capacity_profiles.csv` |
| `production_holidays` | `06_production_holidays.csv` |
| `batch_memberships` | No CSV (legacy v4.2 batch assignment). |
| `flexible_preferences` | `82_flexible_preferences.csv` |
| `individual_production_plans` | No CSV (legacy v4.2 fallback plan). |
| `production_batches` | No CSV (legacy v4.2 production run). |
| `production_notice_settings` | No CSV (legacy v4.2 waiting-notice setting). |
| `production_readiness` | No CSV (legacy v4.2 readiness calendar). |
| `production_risk_notices` | No CSV (legacy v4.2 risk notices). |
| `production_wait_notices` | No CSV (legacy v4.2 waiting notices). |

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
