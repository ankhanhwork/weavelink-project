# Data Model and Mockup Data: MFG-02 Module Data Model

## 1. Scope

This module index assigns data ownership for MFG-02 Profile & Settings, synced with `supabase/migrations/` on 2026-12-22 (spec-sync step 6). The full catalogue is `data/04-data-model.md`; this file lists the tables MFG-02 owns, their column types, the migrations that create and change them, and the foreign keys that cross the module boundary.

MFG-02 owns no table. Profile and settings changes write `users` (MFG-01) through the profile functions and Supabase Auth; a staff email change uses the `pending_email*` columns on `users`.

## 2. Owned entities

None; see section 1.

## 3. Attribute traceability

No persisted attribute is owned by this module.

## 4. Relationships and cross-module references

No foreign key points to or from this module's tables.

## 5. Diagram check

The canonical Mermaid ERD is `data/03-erd.mmd`; `data/04-data-model.md` embeds a verbatim copy. Who-did-it foreign keys and extra file links are listed in section 4 but not drawn. The ERD was checked with Mermaid 11.17.2 on 2026-12-22.

## 6. Normalization and rule enforcement

Deliberate snapshots, JSON columns and asset-ID arrays are recorded in `data/04-data-model.md` section **Normalization check and deliberate exceptions**; the enforcement point for each business rule is in its **Business-rule enforcement map**. This module adds no second owner or duplicate business fact.

## 7. Schema and seed evidence

The authoritative schema is `supabase/migrations/` (schema `app_private`). The seed in `data/seed/` and the SQLite validation schema in `data/schema/` still follow the 2026-11 logical model and were not regenerated in spec sync (C-19 in `docs/build/spec-sync.md`).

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
