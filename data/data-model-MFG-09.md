# Data Model and Mockup Data: MFG-09 Module Data Model

## 1. Scope

This module index assigns data ownership for MFG-09 Contract Management, synced with `supabase/migrations/` on 2026-12-22 (spec-sync step 6). The full catalogue is `data/04-data-model.md`; this file lists the tables MFG-09 owns, their column types, the migrations that create and change them, and the foreign keys that cross the module boundary.

## 2. Owned entities

| Table | Kind | Specification entity | Canonical attributes and constraints |
|---|---|---|---|
| `contract_signing_challenges` | Business | SigningChallenge | [`data/04-data-model.md`](04-data-model.md) |
| `contract_template_versions` | Business | ContractTemplate (version) | [`data/04-data-model.md`](04-data-model.md) |
| `contract_templates` | Business | ContractTemplate | [`data/04-data-model.md`](04-data-model.md) |
| `order_contracts` | Business | Contract, SignatureEvidence | [`data/04-data-model.md`](04-data-model.md) |

## 3. Attribute traceability

| Table | Persisted attributes (column type) | Trace source |
|---|---|---|
| `contract_signing_challenges` | `challenge_id uuid`, `user_id uuid`, `contract_id uuid`, `contract_version integer`, `content_sha256 text`, `challenge_sha256 text`, `reauthenticated_at timestamptz`, `created_at timestamptz`, `expires_at timestamptz`, `used_at timestamptz` | `20261111161454_mfg09_r6_signing_challenges.sql`; spec-MFG-09.md §6 SigningChallenge; FR-008 |
| `contract_template_versions` | `template_id uuid`, `version integer`, `name text`, `body text`, `created_by_user_id uuid`, `created_at timestamptz`, `restored_from_version integer` | `20261111155919_mfg09_r6_contract_templates.sql`; `20261217160000_contract_template_language.sql`; spec-MFG-09.md §6 ContractTemplate; FR-006 |
| `contract_templates` | `template_id uuid`, `name text`, `status text`, `latest_version integer`, `active_version integer`, `version integer`, `created_by_user_id uuid`, `created_at timestamptz`, `updated_at timestamptz`, `published_at timestamptz`, `archived_at timestamptz`, `language text` | `20261111155919_mfg09_r6_contract_templates.sql`; `20261217160000_contract_template_language.sql`; spec-MFG-09.md §6 ContractTemplate |
| `order_contracts` | `contract_id uuid`, `order_id uuid`, `version integer`, `template_code text`, `content text`, `content_sha256 text`, `deposit_percent integer`, `contract_total_vnd bigint`, `consent_text_version text`, `signer_user_id uuid`, `typed_full_name text`, `generated_at timestamptz`, `signed_at timestamptz`, `status text`, `sample_cycle integer`, `signature_evidence jsonb`, `approved_sample_id uuid`, `pdf_storage_key text`, `design_fee_vnd bigint`, `voided_at timestamptz`, `template_id uuid`, `template_version integer`, `sample_fee_vnd bigint` | `20261107005429_mfg06_order_payment_core.sql` (+5 later); spec-MFG-09.md §6 Contract, SignatureEvidence |

## 4. Relationships and cross-module references

| Referencing table and field | Referenced table and field | Check |
|---|---|---|
| `contract_signing_challenges.user_id` | `users.user_id` | Foreign key in `supabase/migrations/20261111161454_mfg09_r6_signing_challenges.sql`. |
| `contract_signing_challenges.contract_id` | `order_contracts.contract_id` | Foreign key in `supabase/migrations/20261111161454_mfg09_r6_signing_challenges.sql`. |
| `contract_template_versions.template_id` | `contract_templates.template_id` | Foreign key in `supabase/migrations/20261111155919_mfg09_r6_contract_templates.sql`. |
| `contract_template_versions.created_by_user_id` | `users.user_id` | Foreign key in `supabase/migrations/20261111155919_mfg09_r6_contract_templates.sql`. |
| `contract_templates.created_by_user_id` | `users.user_id` | Foreign key in `supabase/migrations/20261111155919_mfg09_r6_contract_templates.sql`. |
| `order_contracts.order_id` | `orders.order_id` | Foreign key in `supabase/migrations/20261107005429_mfg06_order_payment_core.sql`. |
| `order_contracts.signer_user_id` | `users.user_id` | Foreign key in `supabase/migrations/20261107005429_mfg06_order_payment_core.sql`. |
| `order_contracts.approved_sample_id` | `order_samples.sample_id` | Foreign key in `supabase/migrations/20261107020938_mfg06_r4_completion.sql`. |
| `order_contracts.template_id,template_version` | `contract_template_versions.template_id,version` | Foreign key in `supabase/migrations/20261111155919_mfg09_r6_contract_templates.sql`. |

## 5. Diagram check

The canonical Mermaid ERD is `data/03-erd.mmd`; `data/04-data-model.md` embeds a verbatim copy. This module's business tables appear as entities: `CONTRACT_SIGNING_CHALLENGES`, `CONTRACT_TEMPLATE_VERSIONS`, `CONTRACT_TEMPLATES`, `ORDER_CONTRACTS`. Who-did-it foreign keys and extra file links are listed in section 4 but not drawn. The ERD was checked with Mermaid 11.17.2 on 2026-12-22.

## 6. Normalization and rule enforcement

Deliberate snapshots, JSON columns and asset-ID arrays are recorded in `data/04-data-model.md` section **Normalization check and deliberate exceptions**; the enforcement point for each business rule is in its **Business-rule enforcement map**. This module adds no second owner or duplicate business fact.

## 7. Schema and seed evidence

The authoritative schema is `supabase/migrations/` (schema `app_private`). The seed in `data/seed/` and the SQLite validation schema in `data/schema/` still follow the 2026-11 logical model and were not regenerated in spec sync (C-19 in `docs/build/spec-sync.md`).

| Table | Seed CSV in `data/seed/` |
|---|---|
| `contract_signing_challenges` | None yet (C-19). |
| `contract_template_versions` | None yet (C-19). |
| `contract_templates` | `04_contract_templates.csv` |
| `order_contracts` | `48_contracts.csv` (seeded under the old name `contracts`) |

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
