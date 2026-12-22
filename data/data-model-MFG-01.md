# Data Model and Mockup Data: MFG-01 Module Data Model

## 1. Scope

This module index assigns data ownership for MFG-01 Identity & Access, synced with `supabase/migrations/` on 2026-12-22 (spec-sync step 6; spec sync 2 the same day, migrations up to `20261222242000_batch_foreign_keys.sql`). The full catalogue is `data/04-data-model.md`; this file lists the tables MFG-01 owns, their column types, the migrations that create and change them, and the foreign keys that cross the module boundary.

## 2. Owned entities

| Table | Kind | Specification entity | Canonical attributes and constraints |
|---|---|---|---|
| `notifications` | Business | Notification | [`data/04-data-model.md`](04-data-model.md) |
| `users` | Business | User | [`data/04-data-model.md`](04-data-model.md) |
| `email_delivery_attempts` | Technical | — | [`data/04-data-model.md`](04-data-model.md) |
| `login_limits` | Technical | — | [`data/04-data-model.md`](04-data-model.md) |
| `one_time_tokens` | Technical | OneTimeToken | [`data/04-data-model.md`](04-data-model.md) |
| `outbox_events` | Technical | OutboxEvent | [`data/04-data-model.md`](04-data-model.md) |
| `password_recovery_requests` | Technical | OneTimeToken | [`data/04-data-model.md`](04-data-model.md) |
| `registration_limits` | Technical | — | [`data/04-data-model.md`](04-data-model.md) |
| `sessions` | Technical | Session | [`data/04-data-model.md`](04-data-model.md) |
| `verification_limits` | Technical | — | [`data/04-data-model.md`](04-data-model.md) |

## 3. Attribute traceability

| Table | Persisted attributes (column type) | Trace source |
|---|---|---|
| `notifications` | `notification_id uuid`, `recipient_user_id uuid`, `source_event_id uuid`, `type text`, `title text`, `body text`, `target_route text`, `email_delivery_state text`, `created_at timestamptz`, `read_at timestamptz` | `20261031092540_design_request_submission.sql`; spec-MFG-01.md §6 Notification; S13 |
| `users` | `user_id uuid`, `email text`, `full_name text`, `password_hash text`, `customer_capability boolean`, `verified_at timestamptz`, `active boolean`, `closed_at timestamptz`, `anonymized_at timestamptz`, `version bigint`, `created_at timestamptz`, `updated_at timestamptz`, `auth_user_id uuid`, `pending_email text`, `pending_email_session uuid`, `pending_email_version bigint`, `pending_email_expires_at timestamptz`, `invited_at timestamptz` | `20261028045834_identity_session_foundation.sql` (+3 later, `invited_at` in `20261222160000_lead_account_invite.sql`); spec-MFG-01.md §6 User; spec-MFG-02.md §6 User |
| `email_delivery_attempts` | `outbox_event_id uuid`, `attempt_count integer`, `next_attempt_at timestamptz`, `lease_id uuid`, `lease_until timestamptz` | `20261028083736_verification_delivery_worker.sql`; spec-MFG-01.md §5.1 FR-003 |
| `login_limits` | `bucket_key text`, `window_started_at timestamptz`, `attempt_count integer` | `20261028060522_login_request_limits.sql`; spec-MFG-01.md §5.2 BR-009 |
| `one_time_tokens` | `token_id uuid`, `user_id uuid`, `purpose text`, `portal text`, `token_hash text`, `expires_at timestamptz`, `consumed_at timestamptz`, `created_at timestamptz` | `20261028071308_verification_outbox_foundation.sql`; spec-MFG-01.md §6 OneTimeToken |
| `outbox_events` | `outbox_event_id uuid`, `source_module text`, `source_entity_type text`, `source_entity_id uuid`, `event_type text`, `payload_json jsonb`, `delivery_state text`, `created_at timestamptz`, `delivered_at timestamptz` | `20261028071308_verification_outbox_foundation.sql`; spec-MFG-01.md §6 Notification; spec-MFG-07.md §6 |
| `password_recovery_requests` | `user_id uuid`, `portal text`, `link_hash text`, `expires_at timestamptz`, `consumed_at timestamptz` | `20261125054955_bind_recovery_to_portal.sql`; spec-MFG-01.md §6 OneTimeToken; FR-009 |
| `registration_limits` | `ip_hash text`, `window_started_at timestamptz`, `request_count integer` | `20261028084021_registration_limits.sql`; spec-MFG-01.md §5.2 BR-009 |
| `sessions` | `session_id uuid`, `user_id uuid`, `token_hash text`, `idle_expires_at timestamptz`, `absolute_expires_at timestamptz`, `revoked_at timestamptz`, `created_at timestamptz` | `20261028045834_identity_session_foundation.sql`; spec-MFG-01.md §6 Session; BR-004 |
| `verification_limits` | `bucket_key text`, `window_started_at timestamptz`, `request_count integer` | `20261028071514_customer_verification_operations.sql`; spec-MFG-01.md §5.2 BR-009 |

## 4. Relationships and cross-module references

| Referencing table and field | Referenced table and field | Check |
|---|---|---|
| `analytics_conversations.user_id` | `users.user_id` | Foreign key in `supabase/migrations/20261222230000_analytics_conversations.sql`. |
| `analytics_export_requests.actor_user_id` | `users.user_id` | Foreign key in `supabase/migrations/20261109093516_mfg11_analytics_exports.sql`. |
| `analytics_journeys.customer_id` | `users.user_id` | Foreign key in `supabase/migrations/20261110084215_mfg11_journey_attribution.sql`. |
| `analytics_product_entries.customer_id` | `users.user_id` | Foreign key in `supabase/migrations/20261110011320_mfg11_product_entries.sql`. |
| `assets.owner_user_id` | `users.user_id` | Foreign key in `supabase/migrations/20261028080332_catalog_options.sql`. |
| `audit_events.actor_id` | `users.user_id` | Foreign key in `supabase/migrations/20261111100100_mfg03_staff_accounts.sql`. |
| `batch_settings.updated_by_user_id` | `users.user_id` | Foreign key in `supabase/migrations/20261222242000_batch_foreign_keys.sql`. |
| `batch_ship_together.added_by_user_id` | `users.user_id` | Foreign key in `supabase/migrations/20261222232000_batch_ship_together.sql`. |
| `batches.confirmed_by_user_id` | `users.user_id` | Foreign key in `supabase/migrations/20261222242000_batch_foreign_keys.sql`. |
| `cancellation_requests.requested_by_user_id` | `users.user_id` | Foreign key in `supabase/migrations/20261218140000_cancellation_requests.sql`. |
| `cancellation_requests.decided_by_user_id` | `users.user_id` | Foreign key in `supabase/migrations/20261218140000_cancellation_requests.sql`. |
| `catalog_account_conversations.user_id` | `users.user_id` | Foreign key in `supabase/migrations/20261216090127_catalog_account_conversations.sql`. |
| `catalog_conversations.session_id` | `sessions.session_id` | Foreign key in `supabase/migrations/20261028160127_catalog_copilot_storage.sql`. |
| `catalog_mutations.actor_id` | `users.user_id` | Foreign key in `supabase/migrations/20261028154530_catalog_management.sql`. |
| `contract_signing_challenges.user_id` | `users.user_id` | Foreign key in `supabase/migrations/20261111161454_mfg09_r6_signing_challenges.sql`. |
| `contract_template_versions.created_by_user_id` | `users.user_id` | Foreign key in `supabase/migrations/20261111155919_mfg09_r6_contract_templates.sql`. |
| `contract_templates.created_by_user_id` | `users.user_id` | Foreign key in `supabase/migrations/20261111155919_mfg09_r6_contract_templates.sql`. |
| `customer_approvals.customer_id` | `users.user_id` | Foreign key in `supabase/migrations/20261108220000_mfg05_customer_review.sql`. |
| `customer_assignments.customer_id` | `users.user_id` | Foreign key in `supabase/migrations/20261107125950_mfg07_assigned_sales_order_scope.sql`. |
| `customer_assignments.sales_user_id` | `users.user_id` | Foreign key in `supabase/migrations/20261107125950_mfg07_assigned_sales_order_scope.sql`. |
| `customer_assignments.assigned_by_user_id` | `users.user_id` | Foreign key in `supabase/migrations/20261107125950_mfg07_assigned_sales_order_scope.sql`. |
| `customer_provided_confirmations.confirmed_by_user_id` | `users.user_id` | Foreign key in `supabase/migrations/20261108032450_mfg05_s29_customer_import_confirmation_adjustment.sql`. |
| `design_feedback.author_user_id` | `users.user_id` | Foreign key in `supabase/migrations/20261108220000_mfg05_customer_review.sql`. |
| `design_mutations.actor_id` | `users.user_id` | Foreign key in `supabase/migrations/20261031080509_design_self_save.sql`. |
| `design_requests.customer_id` | `users.user_id` | Foreign key in `supabase/migrations/20261031092540_design_request_submission.sql`. |
| `design_requests.accepted_by_user_id` | `users.user_id` | Foreign key in `supabase/migrations/20261108210000_order_design_fee_allocation.sql`. |
| `design_service_cancellations.customer_id` | `users.user_id` | Foreign key in `supabase/migrations/20261219090100_cancellation_requests.sql`. |
| `design_service_cancellations.decided_by_user_id` | `users.user_id` | Foreign key in `supabase/migrations/20261219090100_cancellation_requests.sql`. |
| `design_versions.uploader_user_id` | `users.user_id` | Foreign key in `supabase/migrations/20261031080509_design_self_save.sql`. |
| `designs.customer_id` | `users.user_id` | Foreign key in `supabase/migrations/20261031080509_design_self_save.sql`. |
| `email_delivery_attempts.outbox_event_id` | `outbox_events.outbox_event_id` | Foreign key in `supabase/migrations/20261028083736_verification_delivery_worker.sql`. |
| `notifications.recipient_user_id` | `users.user_id` | Foreign key in `supabase/migrations/20261031092540_design_request_submission.sql`. |
| `notifications.source_event_id` | `outbox_events.outbox_event_id` | Foreign key in `supabase/migrations/20261031092540_design_request_submission.sql`. |
| `one_time_tokens.user_id` | `users.user_id` | Foreign key in `supabase/migrations/20261028071308_verification_outbox_foundation.sql`. |
| `order_contracts.signer_user_id` | `users.user_id` | Foreign key in `supabase/migrations/20261107005429_mfg06_order_payment_core.sql`. |
| `order_events.actor_user_id` | `users.user_id` | Foreign key in `supabase/migrations/20261107005429_mfg06_order_payment_core.sql`. |
| `order_idempotency.actor_user_id` | `users.user_id` | Foreign key in `supabase/migrations/20261107005429_mfg06_order_payment_core.sql`. |
| `order_quotes.customer_id` | `users.user_id` | Foreign key in `supabase/migrations/20261107010437_mfg06_server_quotes.sql`. |
| `order_refunds.requested_by_user_id` | `users.user_id` | Foreign key in `supabase/migrations/20261108155554_mfg06_r6_cancellation_refunds.sql`. |
| `order_refunds.settled_by_user_id` | `users.user_id` | Foreign key in `supabase/migrations/20261108155554_mfg06_r6_cancellation_refunds.sql`. |
| `orders.customer_id` | `users.user_id` | Foreign key in `supabase/migrations/20261107005429_mfg06_order_payment_core.sql`. |
| `orders.cancelled_by_user_id` | `users.user_id` | Foreign key in `supabase/migrations/20261108155554_mfg06_r6_cancellation_refunds.sql`. |
| `password_recovery_requests.user_id` | `users.user_id` | Foreign key in `supabase/migrations/20261125054955_bind_recovery_to_portal.sql`. |
| `payment_attempts.customer_id` | `users.user_id` | Foreign key in `supabase/migrations/20261107005429_mfg06_order_payment_core.sql`. |
| `payment_attempts.reconciled_by_user_id` | `users.user_id` | Foreign key in `supabase/migrations/20261111162935_mfg06_r6_manual_reconciliation.sql`. |
| `production_notice_settings.saved_by_user_id` | `users.user_id` | Foreign key in `supabase/migrations/20261110151950_mfg10_r7_wait_notices.sql`. |
| `production_risk_notices.outbox_event_id` | `outbox_events.outbox_event_id` | Foreign key in `supabase/migrations/20261130092748_mfg10_s46_late_risk_notices.sql`. |
| `production_wait_notices.outbox_event_id` | `outbox_events.outbox_event_id` | Foreign key in `supabase/migrations/20261110151950_mfg10_r7_wait_notices.sql`. |
| `quote_requests.customer_id` | `users.user_id` | Foreign key in `supabase/migrations/20261222120000_dony_quote_requests.sql`. |
| `sales_commands.actor_id` | `users.user_id` | Foreign key in `supabase/migrations/20261108120000_mfg08_crm_foundation.sql`. |
| `sales_consultations.customer_id` | `users.user_id` | Foreign key in `supabase/migrations/20261108120000_mfg08_crm_foundation.sql`. |
| `sessions.user_id` | `users.user_id` | Foreign key in `supabase/migrations/20261028045834_identity_session_foundation.sql`. |
| `staff_accounts.user_id` | `users.user_id` | Foreign key in `supabase/migrations/20261028045834_identity_session_foundation.sql`. |
| `staff_admin_commands.actor_id` | `users.user_id` | Foreign key in `supabase/migrations/20261111100100_mfg03_staff_accounts.sql`. |
| `system_configs.actor_id` | `users.user_id` | Foreign key in `supabase/migrations/20261111103440_mfg12_configuration_and_logs.sql`. |
| `users.auth_user_id` | `auth.users.id` | Foreign key in `supabase/migrations/20261109150416_supabase_auth_signup_recovery.sql`. |

## 5. Diagram check

The canonical Mermaid ERD is `data/03-erd.mmd`; `data/04-data-model.md` embeds a verbatim copy. This module's business tables appear as entities: `NOTIFICATIONS`, `USERS`. Left out of the ERD as legacy or technical tables: `email_delivery_attempts`, `login_limits`, `one_time_tokens`, `outbox_events`, `password_recovery_requests`, `registration_limits`, `sessions`, `verification_limits`. Who-did-it foreign keys and extra file links are listed in section 4 but not drawn. The ERD was checked with Mermaid 11.17.2 on 2026-12-22.

## 6. Normalization and rule enforcement

Deliberate snapshots, JSON columns and asset-ID arrays are recorded in `data/04-data-model.md` section **Normalization check and deliberate exceptions**; the enforcement point for each business rule is in its **Business-rule enforcement map**. This module adds no second owner or duplicate business fact.

## 7. Schema and seed evidence

The authoritative schema is `supabase/migrations/` (schema `app_private`). The seed in `data/seed/` and the SQLite validation schema in `data/schema/` still follow the 2026-11 logical model and were not regenerated in spec sync (C-19 in `docs/build/spec-sync.md`).

| Table | Seed CSV in `data/seed/` |
|---|---|
| `notifications` | `20_notifications.csv` |
| `users` | `11_users.csv` |
| `email_delivery_attempts` | Not seeded (technical table). |
| `login_limits` | Not seeded (technical table). |
| `one_time_tokens` | `21_one_time_tokens.csv` |
| `outbox_events` | `07_outbox_events.csv` |
| `password_recovery_requests` | Not seeded (technical table). |
| `registration_limits` | Not seeded (technical table). |
| `sessions` | `24_sessions.csv` |
| `verification_limits` | Not seeded (technical table). |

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
