"""Print one rollback SQL check with repository-owned fixture includes expanded."""
from pathlib import Path
import sys

root = Path(__file__).resolve().parents[1] / "supabase" / "tests"
allowed = {"catalog_foundation.sql", "catalog_admin_read.sql", "catalog_options.sql", "catalog_management.sql", "catalog_copilot_storage.sql", "catalog_geometry.sql", "catalog_bootstrap.sql", "catalog_ai_budget.sql"}
if len(sys.argv) != 2 or sys.argv[1] not in allowed:
    raise SystemExit("Choose a catalog SQL test filename.")
sql = (root / sys.argv[1]).read_text(encoding="utf-8")
sql = sql.replace("-- include: catalog-fixture.sql", (root / "catalog-fixture.sql").read_text(encoding="utf-8"))
assert "begin;" in sql.lower() and sql.rstrip().endswith("rollback;"), "Checks must roll back"
sys.stdout.reconfigure(encoding="utf-8")
print(sql)
