# Data Model and Mockup Data: MFG-08 Module Data Model

## 1. Scope

This module index assigns data ownership for MFG-08 Sales, synced with `supabase/migrations/` on 2026-12-22 (spec-sync step 6; spec sync 2 the same day, migrations up to `20261222242000_batch_foreign_keys.sql`). The full catalogue is `data/04-data-model.md`; this file lists the tables MFG-08 owns, their column types, the migrations that create and change them, and the foreign keys that cross the module boundary.

## 2. Owned entities

| Table | Kind | Specification entity | Canonical attributes and constraints |
|---|---|---|---|
| `customer_assignments` | Business | CustomerAssignment | [`data/04-data-model.md`](04-data-model.md) |
| `sales_admin_reviews` | Business | AdminReview | [`data/04-data-model.md`](04-data-model.md) |
| `sales_assignment_history` | Business | CustomerAssignment (per lead) | [`data/04-data-model.md`](04-data-model.md) |
| `sales_case_first_orders` | Business | — | [`data/04-data-model.md`](04-data-model.md) |
| `sales_consultations` | Business | Consultation (Lead) | [`data/04-data-model.md`](04-data-model.md) |
| `sales_interactions` | Business | InteractionLog | [`data/04-data-model.md`](04-data-model.md) |
| `sales_lead_designs` | Business | LeadDesignLink | [`data/04-data-model.md`](04-data-model.md) |
| `sales_notes` | Business | InternalNote | [`data/04-data-model.md`](04-data-model.md) |
| `sales_stage_history` | Business | StageHistory | [`data/04-data-model.md`](04-data-model.md) |
| `sales_commands` | Technical | — | [`data/04-data-model.md`](04-data-model.md) |

## 3. Attribute traceability

| Table | Persisted attributes (column type) | Trace source |
|---|---|---|
| `customer_assignments` | `assignment_id uuid`, `customer_id uuid`, `sales_user_id uuid`, `assigned_by_user_id uuid`, `assigned_at timestamptz`, `ended_at timestamptz`, `active boolean`, `version bigint` | `20261107125950_mfg07_assigned_sales_order_scope.sql`; spec-MFG-08.md §6 CustomerAssignment |
| `sales_admin_reviews` | `review_id uuid`, `consultation_id uuid`, `requested_by uuid`, `request_type text`, `details text`, `status text`, `decision_by uuid`, `decision_note text`, `created_at timestamptz`, `decided_at timestamptz` | `20261108180000_mfg08_review_and_notes.sql`; spec-MFG-08.md §6 AdminReview; BR-011 |
| `sales_assignment_history` | `assignment_id uuid`, `consultation_id uuid`, `staff_account_id uuid`, `assigned_by uuid`, `assigned_at timestamptz`, `ended_at timestamptz` | `20261108120000_mfg08_crm_foundation.sql`; spec-MFG-08.md §6 CustomerAssignment; FR-003 |
| `sales_case_first_orders` | `design_request_id uuid`, `order_id uuid` | `20261212154000_claim_first_sales_case_order.sql`; spec-MFG-08.md BR-012; FR-009 |
| `sales_consultations` | `consultation_id uuid`, `customer_id uuid`, `customer_model text`, `pipeline_stage text`, `owner_staff_id uuid`, `design_source text`, `design_readiness text`, `version bigint`, `created_at timestamptz`, `updated_at timestamptz`, `requirement_summary text`, `product_interest text`, `estimated_quantity integer`, `requested_deadline date`, `technical_adjustment_required boolean`, `lost_reason text`, `lost_note text`, `stage_entered_at timestamptz`, `design_checklist jsonb`, `technical_adjustment_reason text`, `ready_marked_by uuid`, `ready_marked_at timestamptz`, `source text`, `organization_name text`, `contact_title text`, `contact_phone text` | `20261108120000_mfg08_crm_foundation.sql` (+4 later, contact fields in `20261222150000_add_lead_form.sql`); spec-MFG-08.md §6 Consultation |
| `sales_interactions` | `interaction_id uuid`, `consultation_id uuid`, `actor_staff_id uuid`, `occurred_at timestamptz`, `interaction_type text`, `channel text`, `summary text`, `created_at timestamptz` | `20261108160000_mfg08_stage_gates.sql`; spec-MFG-08.md §6 InteractionLog |
| `sales_lead_designs` | `consultation_id uuid`, `design_id uuid`, `design_scope text`, `linked_by uuid`, `linked_at timestamptz`, `scope_changed_by uuid`, `scope_changed_at timestamptz` | `20261127175025_mfg08_lead_designs_readiness.sql`; spec-MFG-08.md §6 LeadDesignLink |
| `sales_notes` | `note_id uuid`, `consultation_id uuid`, `author_staff_id uuid`, `body text`, `pinned boolean`, `created_at timestamptz` | `20261108180000_mfg08_review_and_notes.sql`; spec-MFG-08.md §6 InternalNote |
| `sales_stage_history` | `history_id uuid`, `consultation_id uuid`, `from_stage text`, `to_stage text`, `actor_staff_id uuid`, `reason text`, `note text`, `occurred_at timestamptz` | `20261127173110_mfg08_pipeline_board_profile.sql`; spec-MFG-08.md §6 StageHistory |
| `sales_commands` | `actor_id uuid`, `command_key uuid`, `payload jsonb`, `result jsonb` | `20261108120000_mfg08_crm_foundation.sql`; spec-MFG-08.md FR-003/008 |

## 4. Relationships and cross-module references

| Referencing table and field | Referenced table and field | Check |
|---|---|---|
| `customer_assignments.customer_id` | `users.user_id` | Foreign key in `supabase/migrations/20261107125950_mfg07_assigned_sales_order_scope.sql`. |
| `customer_assignments.sales_user_id` | `users.user_id` | Foreign key in `supabase/migrations/20261107125950_mfg07_assigned_sales_order_scope.sql`. |
| `customer_assignments.assigned_by_user_id` | `users.user_id` | Foreign key in `supabase/migrations/20261107125950_mfg07_assigned_sales_order_scope.sql`. |
| `customer_provided_confirmations.sales_interaction_id` | `sales_interactions.interaction_id` | Foreign key in `supabase/migrations/20261108032450_mfg05_s29_customer_import_confirmation_adjustment.sql`. |
| `design_requests.consultation_id` | `sales_consultations.consultation_id` | Foreign key in `supabase/migrations/20261127134106_mfg08_design_request_lead_link.sql`. |
| `sales_admin_reviews.consultation_id` | `sales_consultations.` | Foreign key in `supabase/migrations/20261108180000_mfg08_review_and_notes.sql`. |
| `sales_admin_reviews.requested_by` | `staff_accounts.` | Foreign key in `supabase/migrations/20261108180000_mfg08_review_and_notes.sql`. |
| `sales_admin_reviews.decision_by` | `staff_accounts.` | Foreign key in `supabase/migrations/20261108180000_mfg08_review_and_notes.sql`. |
| `sales_assignment_history.consultation_id` | `sales_consultations.consultation_id` | Foreign key in `supabase/migrations/20261108120000_mfg08_crm_foundation.sql`. |
| `sales_assignment_history.staff_account_id` | `staff_accounts.staff_account_id` | Foreign key in `supabase/migrations/20261108120000_mfg08_crm_foundation.sql`. |
| `sales_assignment_history.assigned_by` | `staff_accounts.staff_account_id` | Foreign key in `supabase/migrations/20261108120000_mfg08_crm_foundation.sql`. |
| `sales_case_first_orders.design_request_id` | `design_requests.design_request_id` | Foreign key in `supabase/migrations/20261212154000_claim_first_sales_case_order.sql`. |
| `sales_case_first_orders.order_id` | `orders.order_id` | Foreign key in `supabase/migrations/20261212154000_claim_first_sales_case_order.sql`. |
| `sales_commands.actor_id` | `users.user_id` | Foreign key in `supabase/migrations/20261108120000_mfg08_crm_foundation.sql`. |
| `sales_consultations.customer_id` | `users.user_id` | Foreign key in `supabase/migrations/20261108120000_mfg08_crm_foundation.sql`. |
| `sales_consultations.owner_staff_id` | `staff_accounts.staff_account_id` | Foreign key in `supabase/migrations/20261108120000_mfg08_crm_foundation.sql`. |
| `sales_consultations.ready_marked_by` | `staff_accounts.` | Foreign key in `supabase/migrations/20261127175025_mfg08_lead_designs_readiness.sql`. |
| `sales_interactions.consultation_id` | `sales_consultations.` | Foreign key in `supabase/migrations/20261108160000_mfg08_stage_gates.sql`. |
| `sales_interactions.actor_staff_id` | `staff_accounts.` | Foreign key in `supabase/migrations/20261108160000_mfg08_stage_gates.sql`. |
| `sales_lead_designs.consultation_id` | `sales_consultations.` | Foreign key in `supabase/migrations/20261127175025_mfg08_lead_designs_readiness.sql`. |
| `sales_lead_designs.design_id` | `designs.` | Foreign key in `supabase/migrations/20261127175025_mfg08_lead_designs_readiness.sql`. |
| `sales_lead_designs.linked_by` | `staff_accounts.` | Foreign key in `supabase/migrations/20261127175025_mfg08_lead_designs_readiness.sql`. |
| `sales_lead_designs.scope_changed_by` | `staff_accounts.` | Foreign key in `supabase/migrations/20261127175025_mfg08_lead_designs_readiness.sql`. |
| `sales_notes.consultation_id` | `sales_consultations.` | Foreign key in `supabase/migrations/20261108180000_mfg08_review_and_notes.sql`. |
| `sales_notes.author_staff_id` | `staff_accounts.` | Foreign key in `supabase/migrations/20261108180000_mfg08_review_and_notes.sql`. |
| `sales_stage_history.consultation_id` | `sales_consultations.` | Foreign key in `supabase/migrations/20261127173110_mfg08_pipeline_board_profile.sql`. |
| `sales_stage_history.actor_staff_id` | `staff_accounts.` | Foreign key in `supabase/migrations/20261127173110_mfg08_pipeline_board_profile.sql`. |

## 5. Diagram check

The canonical Mermaid ERD is `data/03-erd.mmd`; `data/04-data-model.md` embeds a verbatim copy. This module's business tables appear as entities: `CUSTOMER_ASSIGNMENTS`, `SALES_ADMIN_REVIEWS`, `SALES_ASSIGNMENT_HISTORY`, `SALES_CASE_FIRST_ORDERS`, `SALES_CONSULTATIONS`, `SALES_INTERACTIONS`, `SALES_LEAD_DESIGNS`, `SALES_NOTES`, `SALES_STAGE_HISTORY`. Left out of the ERD as legacy or technical tables: `sales_commands`. Who-did-it foreign keys and extra file links are listed in section 4 but not drawn. The ERD was checked with Mermaid 11.17.2 on 2026-12-22.

## 6. Normalization and rule enforcement

Deliberate snapshots, JSON columns and asset-ID arrays are recorded in `data/04-data-model.md` section **Normalization check and deliberate exceptions**; the enforcement point for each business rule is in its **Business-rule enforcement map**. This module adds no second owner or duplicate business fact.

## 7. Schema and seed evidence

The authoritative schema is `supabase/migrations/` (schema `app_private`). The seed in `data/seed/` and the SQLite validation schema in `data/schema/` still follow the 2026-11 logical model and were not regenerated in spec sync (C-19 in `docs/build/spec-sync.md`).

| Table | Seed CSV in `data/seed/` |
|---|---|
| `customer_assignments` | `16_customer_assignments.csv` |
| `sales_admin_reviews` | `27_admin_reviews.csv` (seeded under the old name `admin_reviews`) |
| `sales_assignment_history` | None yet (C-19). |
| `sales_case_first_orders` | None yet (C-19). |
| `sales_consultations` | `15_consultations.csv` (seeded under the old name `consultations`) |
| `sales_interactions` | `62_interaction_logs.csv` (seeded under the old name `interaction_logs`) |
| `sales_lead_designs` | `61_lead_design_links.csv` (seeded under the old name `lead_design_links`) |
| `sales_notes` | `28_internal_notes.csv` (seeded under the old name `internal_notes`) |
| `sales_stage_history` | `34_stage_histories.csv` (seeded under the old name `stage_histories`) |
| `sales_commands` | Not seeded (technical table). |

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
