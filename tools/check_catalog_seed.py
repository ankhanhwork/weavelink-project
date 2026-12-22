"""Emit catalog seed SQL. Default rolls back; --apply-demo commits to an empty development catalog."""

import csv
import json
import subprocess
import sys
from pathlib import Path

repo = Path(__file__).resolve().parent.parent
# The committed demo-asset manifest belongs to the archived 2026-11 seed package.
seed = repo / "data" / "archive" / "2026-11" / "seed"
apply_demo = sys.argv[1:] == ["--apply-demo"]
if sys.argv[1:] and not apply_demo:
    raise SystemExit("Usage: python tools/check_catalog_seed.py [--apply-demo]")


def read(prefix):
    paths = list(seed.glob(prefix + "_*.csv"))
    assert len(paths) == 1, f"Expected one CSV for {prefix}"
    with paths[0].open(encoding="utf-8-sig", newline="") as source:
        return list(csv.DictReader(source))


mapping = [
    ("02", "assets"), ("04", "material_profiles"), ("06", "print_methods"),
    ("07", "products"), ("18", "product_versions"), ("25", "print_areas"),
    ("26", "product_colors"), ("28", "product_materials"), ("30", "product_options"),
    ("31", "product_sizes"), ("36", "volume_pricing_tiers"), ("27", "product_images"),
    ("29", "product_mockup_templates"),
]
tables = {name: read(prefix) for prefix, name in mapping}
images = tables["product_images"]
image_ids = {row["asset_id"] for row in images}
tables["assets"] = [row for row in tables["assets"] if row["asset_id"] in image_ids]
assets = {row["asset_id"]: row for row in tables["assets"]}
assert len(assets) == len(image_ids), "Missing image metadata"
for row in assets.values():
    assert row["ownership"] == "Dony" and row["scan_status"] == "Safe"
    assert row["mime_type"] in {"PNG", "JPEG", "WebP"} and 0 < int(row["size_bytes"]) <= 10485760

versions = {(row["product_id"], row["version"]): row for row in tables["product_versions"]}
for product in tables["products"]:
    if product["status"] != "Published":
        continue
    version = versions[(product["product_id"], product["current_version"])]
    version_id = version["product_version_id"]
    assert all(version[field] for field in ("name", "category", "branch", "min_order_quantity", "max_units_per_order"))
    for name in ("product_sizes", "product_colors", "product_materials", "product_images"):
        assert any(row["product_version_id"] == version_id for row in tables[name]), f"Missing {name}"
    tiers = sorted((row for row in tables["volume_pricing_tiers"] if row["product_version_id"] == version_id), key=lambda row: int(row["quantity_from"]))
    assert 1 <= len(tiers) <= 10 and int(tiers[0]["quantity_from"]) == 1
    for previous, current in zip(tiers, tiers[1:]):
        assert previous["quantity_to"] and int(previous["quantity_to"]) < int(current["quantity_from"])

if apply_demo:
    # Reuse only the previously accepted and validated Git illustration bytes.
    root = repo / "apps" / "storefront" / "demo-assets"
    published = {versions[(p["product_id"], p["current_version"])]["product_version_id"]
                 for p in tables["products"] if p["status"] == "Published"}
    for image in images:
        asset = assets[image["asset_id"]]
        version_id = image["product_version_id"]
        if version_id not in published:
            asset["scan_status"] = "Pending"
            continue
        path = root / (version_id + ".png")
        content = path.read_bytes()
        assert content.startswith(b"\x89PNG\r\n\x1a\n") and len(content) <= 10485760
        accepted = subprocess.run(["git", "show", "HEAD:apps/storefront/demo-assets/" + path.name],
                                  cwd=repo, capture_output=True, check=True).stdout
        assert content == accepted, "Illustration differs from the accepted Git snapshot; validate it before import"
        asset["storage_key"] = "demo-assets/" + path.name
        asset["size_bytes"] = str(len(content))
        asset["mime_type"] = "PNG"

print("begin;")
print("do $$ begin assert current_user='postgres', 'Bootstrap requires the administrator'; "
      "assert not exists(select 1 from app_private.products) "
      "and not exists(select 1 from app_private.assets), 'Seed requires an empty catalog'; end $$;")
print("set local weavelink.catalog_bootstrap='on';")
for _, name in mapping:
    records = []
    for source in tables[name]:
        row = {key: (json.loads(value) if key.endswith("_json") and value else value or None)
               for key, value in source.items()}
        if name == "print_methods":
            row["compatible_materials_json"] = ["100% cotton", "65/35 cotton-polyester"] if row["name"] == "Direct print" else None
        records.append(row)
    payload = json.dumps(records, ensure_ascii=True, separators=(",", ":")).replace("'", "''")
    columns = ",".join('"' + key.replace('"', '""') + '"' for key in records[0])
    print(f"insert into app_private.{name}({columns}) select {columns} from jsonb_populate_recordset(null::app_private.{name}, '{payload}'::jsonb);")
print("set constraints all immediate;")
print("set local role weavelink_catalog;")
print("select (select count(*) from app_private.products) as visible_products,"
      "(select count(*) from app_private.product_versions) as visible_versions,"
      "(select count(*) from app_private.product_images) as visible_images,"
      "(select count(*) from app_private.assets) as visible_safe_asset_metadata,"
      "(select count(*) from app_private.product_materials) as visible_materials,"
      "(select count(*) from app_private.volume_pricing_tiers) as visible_tiers;")
print("reset role;" if apply_demo else "")
print("commit;" if apply_demo else "rollback;")
