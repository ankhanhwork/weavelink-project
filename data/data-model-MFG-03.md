# Data Model and Mockup Data: MFG-03 Module Data Model

## 1. Scope

This module index assigns data ownership for MFG-03 Dony Staff Accounts, synced with `supabase/migrations/` on 2026-12-22 (spec-sync step 6; spec sync 2 the same day, migrations up to `20261222242000_batch_foreign_keys.sql`). The full catalogue is `data/04-data-model.md`; this file lists the tables MFG-03 owns, their column types, the migrations that create and change them, and the foreign keys that cross the module boundary.

## 2. Owned entities

| Table | Kind | Specification entity | Canonical attributes and constraints |
|---|---|---|---|
| `staff_accounts` | Business | StaffAccount | [`data/04-data-model.md`](04-data-model.md) |
| `staff_invitations` | Business | StaffInvitation | [`data/04-data-model.md`](04-data-model.md) |
| `staff_admin_commands` | Technical | — | [`data/04-data-model.md`](04-data-model.md) |

## 3. Attribute traceability

| Table | Persisted attributes (column type) | Trace source |
|---|---|---|
| `staff_accounts` | `staff_account_id uuid`, `user_id uuid`, `role text`, `status text`, `invited_at timestamptz`, `activated_at timestamptz`, `deleted_at timestamptz`, `version bigint`, `roles text[]` | `20261028045834_identity_session_foundation.sql`; `20261125071132_staff_role_sets.sql`; spec-MFG-03.md §6 StaffAccount; spec-MFG-01.md §6 |
| `staff_invitations` | `invitation_id uuid`, `staff_account_id uuid`, `email_snapshot text`, `role_snapshot text`, `token_hash text`, `created_at timestamptz`, `expires_at timestamptz`, `accepted_at timestamptz`, `delivery_status text`, `version bigint`, `roles_snapshot text[]` | `20261111100100_mfg03_staff_accounts.sql`; `20261125071132_staff_role_sets.sql`; spec-MFG-03.md §6 StaffInvitation |
| `staff_admin_commands` | `actor_id uuid`, `command_key uuid`, `payload_hash text`, `result jsonb`, `created_at timestamptz` | `20261111100100_mfg03_staff_accounts.sql`; spec-MFG-03.md §5.1 FR-004 |

## 4. Relationships and cross-module references

| Referencing table and field | Referenced table and field | Check |
|---|---|---|
| `design_requests.assignee_staff_id` | `staff_accounts.staff_account_id` | Foreign key in `supabase/migrations/20261031092540_design_request_submission.sql`. |
| `individual_production_plans.approved_by_staff_id` | `staff_accounts.staff_account_id` | Foreign key in `supabase/migrations/20261110145411_mfg10_r7_production_planning.sql`. |
| `individual_production_plans.started_by_staff_id` | `staff_accounts.staff_account_id` | Foreign key in `supabase/migrations/20261110145411_mfg10_r7_production_planning.sql`. |
| `production_batches.approved_by_staff_id` | `staff_accounts.staff_account_id` | Foreign key in `supabase/migrations/20261110145411_mfg10_r7_production_planning.sql`. |
| `production_capacity_profiles.updated_by_staff_id` | `staff_accounts.staff_account_id` | Foreign key in `supabase/migrations/20261110132735_mfg10_r7_flexibility_capacity.sql`. |
| `quote_requests.priced_by` | `staff_accounts.staff_account_id` | Foreign key in `supabase/migrations/20261222120000_dony_quote_requests.sql`. |
| `sales_admin_reviews.requested_by` | `staff_accounts.` | Foreign key in `supabase/migrations/20261108180000_mfg08_review_and_notes.sql`. |
| `sales_admin_reviews.decision_by` | `staff_accounts.` | Foreign key in `supabase/migrations/20261108180000_mfg08_review_and_notes.sql`. |
| `sales_assignment_history.staff_account_id` | `staff_accounts.staff_account_id` | Foreign key in `supabase/migrations/20261108120000_mfg08_crm_foundation.sql`. |
| `sales_assignment_history.assigned_by` | `staff_accounts.staff_account_id` | Foreign key in `supabase/migrations/20261108120000_mfg08_crm_foundation.sql`. |
| `sales_consultations.owner_staff_id` | `staff_accounts.staff_account_id` | Foreign key in `supabase/migrations/20261108120000_mfg08_crm_foundation.sql`. |
| `sales_consultations.ready_marked_by` | `staff_accounts.` | Foreign key in `supabase/migrations/20261127175025_mfg08_lead_designs_readiness.sql`. |
| `sales_interactions.actor_staff_id` | `staff_accounts.` | Foreign key in `supabase/migrations/20261108160000_mfg08_stage_gates.sql`. |
| `sales_lead_designs.linked_by` | `staff_accounts.` | Foreign key in `supabase/migrations/20261127175025_mfg08_lead_designs_readiness.sql`. |
| `sales_lead_designs.scope_changed_by` | `staff_accounts.` | Foreign key in `supabase/migrations/20261127175025_mfg08_lead_designs_readiness.sql`. |
| `sales_notes.author_staff_id` | `staff_accounts.` | Foreign key in `supabase/migrations/20261108180000_mfg08_review_and_notes.sql`. |
| `sales_stage_history.actor_staff_id` | `staff_accounts.` | Foreign key in `supabase/migrations/20261127173110_mfg08_pipeline_board_profile.sql`. |
| `staff_accounts.user_id` | `users.user_id` | Foreign key in `supabase/migrations/20261028045834_identity_session_foundation.sql`. |
| `staff_admin_commands.actor_id` | `users.user_id` | Foreign key in `supabase/migrations/20261111100100_mfg03_staff_accounts.sql`. |
| `staff_invitations.staff_account_id` | `staff_accounts.staff_account_id` | Foreign key in `supabase/migrations/20261111100100_mfg03_staff_accounts.sql`. |
| `staff_replies.author_staff_id` | `staff_accounts.staff_account_id` | Foreign key in `supabase/migrations/20261108220000_mfg05_customer_review.sql`. |

## 5. Diagram check

The canonical Mermaid ERD is `data/03-erd.mmd`; `data/04-data-model.md` embeds a verbatim copy. This module's business tables appear as entities: `STAFF_ACCOUNTS`, `STAFF_INVITATIONS`. Left out of the ERD as legacy or technical tables: `staff_admin_commands`. Who-did-it foreign keys and extra file links are listed in section 4 but not drawn. The ERD was checked with Mermaid 11.17.2 on 2026-12-22.

## 6. Normalization and rule enforcement

Deliberate snapshots, JSON columns and asset-ID arrays are recorded in `data/04-data-model.md` section **Normalization check and deliberate exceptions**; the enforcement point for each business rule is in its **Business-rule enforcement map**. This module adds no second owner or duplicate business fact.

## 7. Schema and seed evidence

The authoritative schema is `supabase/migrations/` (schema `app_private`). The seed in `data/seed/` and the SQLite validation schema in `data/schema/` still follow the 2026-11 logical model and were not regenerated in spec sync (C-19 in `docs/build/spec-sync.md`).

| Table | Seed CSV in `data/seed/` |
|---|---|
| `staff_accounts` | `25_staff_accounts.csv` |
| `staff_invitations` | `33_staff_invitations.csv` |
| `staff_admin_commands` | Not seeded (technical table). |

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
