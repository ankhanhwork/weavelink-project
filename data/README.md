# WeaveLink Data Package

This folder contains the approved Session 5 data-model package for WeaveLink. It translates the product specification in [`docs/spec/`](../docs/spec/) into a traceable entity dictionary, CRUD analysis, conceptual ERD, logical model, review report, and deterministic synthetic seed data.

`docs/spec/` remains the source of truth for product requirements. Files in this folder describe those requirements as data structures; they do not replace or silently amend the specification.

## Contents

| Path | Purpose |
|---|---|
| [`01-entity-dictionary.md`](01-entity-dictionary.md) | Canonical entities, definitions, ownership, aliases, classifications, and approved conflict resolutions. |
| [`02-crud-matrix.md`](02-crud-matrix.md) | Function-to-entity Create/Read/Update/Delete interactions, entity coverage, and resolved anomalies. |
| [`03-erd.mmd`](03-erd.mmd) | Mermaid ERD of the 79 business tables in `supabase/migrations/` (133 cited relationships, cardinality and optionality); the header lists the 16 technical and 12 legacy tables left out. |
| [`04-data-model.md`](04-data-model.md) | Catalogue of the 107 tables created by `supabase/migrations/` (203 files, last synced in spec sync 2 on 2026-12-22) (attributes, keys, constraints, citations) and the ERD embedded unchanged. |
| [`05-review.md`](05-review.md) | Quality rubric, scenario and release-priority coverage, seed exceptions, and integrity-check results. |
| [`06-edge-case-register.md`](06-edge-case-register.md) | Enumerated lifecycle, boundary, privacy, and data-rule fixture coverage. |
| [`07-end-to-end-traceability.md`](07-end-to-end-traceability.md) | PRD-to-FR-to-field-to-seed-to-screen index and three reviewer-ready trace examples. |
| [`data-model-MFG-01.md` ... `data-model-MFG-12.md`](.) | Per-module data-model views; each persisted entity has exactly one schema owner module. |
| [`schema/`](schema/) | Generated `current-schema.sql` (the 107 current tables) and `load-seed.sql` (psql load script). |
| [`seed/`](seed/) | Deterministic generator, 86 CSV files with the current table and column names, load order and the list of tables without a CSV. |
| [`tools/check_data_package.py`](tools/check_data_package.py) | Checks catalogue, ERD, schema scripts and seed against `supabase/migrations/`. |
| [`tools/check_end_to_end_traceability.py`](tools/check_end_to_end_traceability.py) | Checks FR coverage, every cited seed file and row ID, and the three trace fixtures. |
| [`archive/2026-11/`](archive/2026-11/) | The 2026-11 seed and SQLite schema, kept as mid-term evidence; nothing uses it. |

## Traceability and scope

- Every persisted entity, field group, relationship, and constraint is traceable to relevant material under `docs/spec/`.
- Since the spec sync of 2026-12-22 the table catalogue, column types and seed follow `supabase/migrations/`; `docs/spec/` still declares the business domain.
- The logical model covers the approved product scope. Seed coverage distinguishes the Must/MVP, Should, Could, and Won't priorities defined in `docs/prd.md`.
- The package does not add behavior that is absent from the specification. Unsupported seed quantities or scenarios are documented as evidence-based exceptions in [`05-review.md`](05-review.md).
- `03-erd.mmd` is a diagram-only file. The copy embedded in `04-data-model.md` must remain unchanged from it.

## Seed data

All CSV content is synthetic. No row may contain data from a real person, organization, payment, order, or product. Emails use `example.invalid`, there are no password hashes, and token hashes are not the hash of any string.

The package has one CSV for every business table (79) and for a few technical or legacy tables: 86 files, 476 rows. `seed/excluded-tables.json` lists the other 21 tables with the reason. Files use:

- the physical table and column names of schema `app_private`, all columns, in table order;
- rows sorted by primary key, deterministic UUIDs and timestamps, UTF-8 and LF;
- an empty field for `NULL`; in a `NOT NULL` text column an empty field is an empty string;
- PostgreSQL literals for arrays (`{a,b}`) and JSON for `jsonb`;
- a two-digit filename prefix that is the load order (`seed/seed-order.json`, written by the generator).

The story covers five orders: `SO-2026-0001` from design to Completed; `SO-2026-0002` under 50 garments without a sample (Individual buyer); `SO-2026-0003` cancelled with a retained sample fee and refund; `SO-2026-0004` with a Dony design and its sample on the way (polo sleeve files); `SO-2026-0005` waiting in a batch.

Regenerate from the repository root (standard library only):

```powershell
uv run data/seed/generate_seed.py
```

The script runs the schema and business assertions before writing any file.

## Checks and schema scripts

No database is needed for the checks. The migrations are replayed by `tools/schema_model.py` and `CHECK` expressions are evaluated by `tools/constraints.py`; a migration or expression they cannot read fails the run. Triggers, functions, row-level security and grants are not executed.

```powershell
uv run data/tools/check_data_package.py
uv run data/tools/check_end_to_end_traceability.py
```

After a new migration, refresh the generated files (`generate_seed.py` if columns or rules changed, then):

```powershell
uv run data/tools/check_data_package.py --write-schema
```

`schema/current-schema.sql` is one readable script with tables, keys, `CHECK` constraints, unique indexes and the functions those checks call, for an empty database. It is not a replacement for the migrations. To load the seed into a throwaway PostgreSQL 15 or later database (never a shared or remote one):

```powershell
psql -v ON_ERROR_STOP=1 -f data/schema/current-schema.sql
psql -v ON_ERROR_STOP=1 -f data/schema/load-seed.sql
```

These two scripts have not yet been run against a PostgreSQL server.

## Git policy

- `data/seed/generate_seed.py`, `data/seed/excluded-tables.json`, the generated `data/seed/*.csv`, `data/seed/seed-order.json` and `data/schema/*.sql` are version-controlled.
- Do not edit generated files manually; update the approved model and generator, then regenerate them.
- Do not modify `docs/spec/` as part of a data-model change unless a human explicitly requests that exact specification change.

## Change workflow

1. Confirm the requirement in `docs/spec/` and its citation.
2. Update the entity dictionary and CRUD matrix when the affected concept or interaction changes.
3. Update the conceptual ERD and keep its embedded copy in the logical model byte-equivalent.
4. Update the logical model without introducing uncited requirements.
5. Regenerate seed CSV files and run all integrity checks.
6. Refresh `data/schema/` with `check_data_package.py --write-schema`.
7. Update the review report with coverage, exceptions, and validation results.
