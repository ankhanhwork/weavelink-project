# 2026-11 data package (archived)

Mid-term evidence: the synthetic seed (75 tables, 2026-11 logical model), its generator, the SQLite validation schema and loader, and the two tools that belonged to it.

Nothing uses this folder. Table and column names differ from the current database (`supabase/migrations/`), and the scripts are not maintained: their paths assume the old locations under `data/`, so they do not run from here without changes. The last state in which they ran in place is in git history.

The current package is in `data/seed/`, `data/schema/` and `data/tools/`.
