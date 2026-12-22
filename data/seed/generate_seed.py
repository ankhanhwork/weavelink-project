"""Generate the deterministic synthetic WeaveLink seed CSV files.

Run from the repository root:
    uv run data/seed/generate_seed.py

Standard library only. Table and column names come from supabase/migrations/ (replayed by
data/tools/schema_model.py); UUIDs and timestamps are fixed, so two runs write identical bytes.
Every schema and business assertion runs before the first file is written.
All values are synthetic: reserved example.invalid emails, invented people and numbers, and token
hashes that are not the hash of any string.
"""

from __future__ import annotations

import csv
import hashlib
import io
import json
import re
import sys
import uuid
from datetime import datetime, timedelta
from pathlib import Path

OUT = Path(__file__).resolve().parent
sys.path.insert(0, str(OUT.parent / "tools"))
sys.dont_write_bytecode = True

from constraints import check_rows  # noqa: E402
from schema_model import replay  # noqa: E402

NS = uuid.UUID("1ebc511e-1c37-4ca6-a15d-a644e9ee9cf0")
EXCLUDED = json.loads((OUT / "excluded-tables.json").read_text(encoding="utf-8"))
SIZES = ["S", "M", "L", "XL"]
SHIPPING = 30000
DESIGN_FEE = 200000
ROWS: dict[str, list[dict]] = {}


def uid(kind: str, number: int) -> str:
    """Stable identifiers; kinds and numbers match the 2026-11 package where the record still exists."""
    return str(uuid.uuid5(NS, f"weavelink:{kind}:{number}"))


def at(day: str, hour: int = 2, minute: int = 0) -> str:
    """'11-05' is 5 November 2026 (UTC)."""
    return f"2026-{day}T{hour:02d}:{minute:02d}:00Z"


def later(moment: str, **delta: int) -> str:
    value = datetime.fromisoformat(moment.replace("Z", "+00:00")) + timedelta(**delta)
    return value.strftime("%Y-%m-%dT%H:%M:%SZ")


def digest(text: str) -> str:
    return hashlib.sha256(text.encode()).hexdigest()


def fake_hash(number: int) -> str:
    """64 hex characters that are no known string's SHA-256, so no token or password can match."""
    return f"{number:064x}"


def add(table: str, **values: object) -> dict:
    ROWS.setdefault(table, []).append(values)
    return values


def money(value: int) -> int:
    return (value + 500) // 1000 * 1000


USER = {n: uid("user", n) for n in range(1, 14)}
STAFF = {n: uid("staff", n) for n in (1, 2, 3, 11, 12, 13)}
SALES_ADMIN, SALES, SYSTEM_ADMIN = USER[1], USER[2], USER[3]
PRODUCT = {n: uid("product", n) for n in range(1, 7)}
VERSION = {n: uid("product_version", n) for n in range(1, 7)}
MATERIAL = {n: uid("material", n) for n in range(1, 5)}
METHOD = {n: uid("print_method", n) for n in range(1, 4)}
ASSET = {n: uid("asset", n) for n in range(1, 41)}
ORDER = {n: uid("order", n) for n in range(1, 6)}


def people() -> None:
    names = [
        "Nguyen Minh An", "Tran Gia Binh", "Le Hoai Chau", "Pham Duc Duy", "Vo Khanh Giang", "Dang Thu Ha",
        "Bui Nhat Khang", "Do Mai Lan", "Ho Nam Phuong", "Ta Quang Son", "Ly Bao Vy", "Mai Tuan Kiet", "Cao Yen Nhi",
    ]
    for n, name in enumerate(names, 1):
        customer = 4 <= n <= 10
        created = at(f"10-{n:02d}", 1)
        add("users", user_id=USER[n], email=f"demo.user{n:02d}@example.invalid", full_name=name,
            customer_capability=customer, verified_at=None if n in (8, 11) else later(created, hours=1),
            invited_at=created if n in (8, 11) else None, active=n != 9,
            closed_at=at("11-20", 3) if n == 9 else None, version=2 if n == 9 else 1,
            created_at=created, updated_at=at("11-20", 3) if n == 9 else later(created, hours=1))
    # user 8: Customer account made by "Add lead", not activated. user 10: verified Customer with no activity.
    for n, role, status in [(1, "SalesAdmin", "Active"), (2, "Sales", "Active"), (3, "SystemAdmin", "Active"),
                            (11, "Sales", "Invited"), (12, "Sales", "Suspended"), (13, "Sales", "Deleted")]:
        add("staff_accounts", staff_account_id=STAFF[n], user_id=USER[n], role=role, roles=[role], status=status,
            invited_at=at("10-01", 1), activated_at=None if status == "Invited" else at("10-01", 5),
            deleted_at=at("11-25", 3) if status == "Deleted" else None)
    for number, (n, created, accepted) in enumerate([(2, at("10-01", 1), at("10-01", 5)), (11, at("12-01", 2), None)], 1):
        add("staff_invitations", invitation_id=uid("invitation", number), staff_account_id=STAFF[n],
            email_snapshot=f"demo.user{n:02d}@example.invalid", role_snapshot="Sales", roles_snapshot=["Sales"],
            token_hash=fake_hash(100 + number), created_at=created, expires_at=later(created, hours=24),
            accepted_at=accepted, delivery_status="Delivered")
    for number, (user, purpose, portal, minutes, consumed) in enumerate([
        (USER[4], "EmailVerification", "Customer", 24 * 60, True),
        (USER[5], "PasswordReset", "Customer", 30, True),
        (USER[6], "EmailChange", "Customer", 24 * 60, False),
        (USER[11], "StaffInvitation", "Staff", 24 * 60, False),
    ], 1):
        created = at("12-01", 3, 30)
        add("one_time_tokens", token_id=uid("token", number), user_id=user, purpose=purpose, portal=portal,
            token_hash=fake_hash(200 + number), created_at=created, expires_at=later(created, minutes=minutes),
            consumed_at=later(created, minutes=5) if consumed else None)
    for number, user, portal, revoked in [(5, USER[5], "Customer", None), (1, SALES_ADMIN, "Staff", at("12-02", 4, 10))]:
        created = at("12-02", 4)
        add("sessions", session_id=uid("session", number), user_id=user, token_hash=f"{portal}:{fake_hash(300 + number)}",
            created_at=created, idle_expires_at=later(created, minutes=30), absolute_expires_at=later(created, hours=24),
            revoked_at=revoked)


def assets() -> None:
    def asset(number: int, owner: str | None, mime: str, **extra: object) -> None:
        add("assets", asset_id=ASSET[number], owner_user_id=owner, ownership="User" if owner else "Dony",
            mime_type=mime, scan_status="Safe", storage_key=f"synthetic/assets/{number:03d}",
            size_bytes=120000 + number, created_at=at("10-02", 1, number % 60), **extra)

    for number in range(1, 13):  # catalogue photos and mockups (asset 9 is the try-on template fixture)
        asset(number, None, "PNG")
    asset(13, USER[5], "SVG")
    asset(14, USER[5], "PNG", vector_asset_id=ASSET[13])  # logo redrawn as vector, rendered to PNG
    asset(15, USER[5], "PNG")  # the logo as uploaded
    for number, owner in [(16, USER[6]), (17, USER[7]), (18, USER[4]), (19, USER[5]), (20, USER[5]), (21, USER[7]),
                          (22, USER[7]), (23, USER[7]), (24, USER[7]), (25, USER[6])]:
        asset(number, owner, "PNG")
    asset(26, USER[7], "PDF")  # design-request reference


def catalogue() -> dict[int, dict]:
    for order, (code, vi, en, criteria) in enumerate([
        ("uniform_top", "Áo đồng phục", "Uniform tops", ["price_tiers", "breathability", "print_methods", "moq"]),
        ("jacket", "Áo khoác", "Jackets", ["price_tiers", "abrasion_resistance", "moq"]),
        ("ppe_top", "Áo và gile bảo hộ", "Protective tops and vests", ["price_tiers", "reflective"]),
        ("ppe_trousers", "Quần bảo hộ", "Protective trousers", ["price_tiers", "stretch"]),
    ], 1):
        add("compare_groups", code=code, name_vi=vi, name_en=en, criteria=criteria, sort_order=order)
    for order, (code, vi, en) in enumerate([("cat01", "Áo thun và Polo", "T-shirts and Polos"), ("cat02", "Áo sơ mi", "Shirts"),
                                            ("cat03", "Áo khoác", "Jackets"), ("cat06", "Đồ bảo hộ", "Protective workwear")], 1):
        add("catalog_categories", code=code, name_vi=vi, name_en=en, sort_order=order)
    # code, parent, name, compare group, price key, SKU, status, 10-49 price (Dony 2025 list +15%), standard surcharge
    lines = [
        ("tee_crew_short", "cat01", "Crew-neck T-shirt", "uniform_top", "tee", "DEMO-TEE-001", "Published", 115000, 15000),
        ("polo", "cat01", "Fold-over collar polo", "uniform_top", "tee", "DEMO-POLO-002", "Published", 115000, 15000),
        ("shirt_office", "cat02", "Long-sleeve office shirt", "uniform_top", "shirt", "DEMO-SHIRT-003", "Published", 253000, 30000),
        ("jacket_single", "cat03", "Uniform jacket", "jacket", "jacket", "DEMO-JACKET-004", "Hidden", 219000, 25000),
        ("ppe_vest", "cat06", "Reflective vest", "ppe_top", "ppe_top", "DEMO-WORK-005", "Draft", 196000, 30000),
        ("ppe_trousers", "cat06", "Protective trousers", "ppe_trousers", "trousers", "DEMO-PANTS-006", "Archived", 161000, 65000),
    ]
    for order, (code, parent, name, group, key, *_) in enumerate(lines, 1):
        add("catalog_categories", code=code, parent_code=parent, name_vi=name, name_en=name, sort_order=order,
            compare_group=group, price_key=key)
    for order, (code, vi, en) in enumerate([("company", "Đồng phục công ty", "Company"), ("office", "Đồng phục công sở", "Office"),
                                            ("worker", "Đồng phục công nhân", "Factory worker")], 1):
        add("industries", code=code, name_vi=vi, name_en=en, sort_order=order)

    # label, code, family, cotton, polyester, weave, gsm, grade, status
    materials = [("100% cotton", "COT-100", "Cotton", 100, 0, "Knit", 200, "premium", "active"),
                 ("65/35 cotton-polyester", "CVC-6535", "CVC", 65, 35, "Knit", 210, "standard", "active"),
                 ("Anti-wrinkle polyester", "POLY-WR", "Polyester", 0, 100, "Knit", 180, "basic", "active"),
                 ("Protective kaki", "KAKI-BH", "Kaki", 35, 65, "Woven", 240, "basic", "needs_confirmation")]
    for n, (label, code, family, cotton, poly, weave, gsm, grade, status) in enumerate(materials, 1):
        add("material_profiles", material_profile_id=MATERIAL[n], material_label=label, material_code=code, family=family,
            cotton_pct=cotton, polyester_pct=poly, weave=weave, gsm=gsm, price_grade=grade, status=status,
            durability="High" if n > 2 else "Medium", breathability="High" if n == 1 else "Medium",
            score_breathability=5 - n if n < 4 else 3, score_wash_durability=4, score_wrinkle_resistance=3,
            score_abrasion_resistance=4, score_stretch=3, score_shape_retention=4,
            suited_occupations_json=["office"] if n < 4 else ["factory"], suited_seasons_json=["all year"],
            pros_json=["Synthetic strength note"], cons_json=["Synthetic limitation note"], product_lines=["uniform"],
            english={"label": label})
    colours = [("White", "WHT", "#FFFFFF", "neutral", True), ("Navy", "NVY", "#263442", "blue", False)]
    for m in MATERIAL:
        for n, (name, short, hex_code, group, light) in enumerate(colours, 1):
            add("fabric_colors", color_id=uid("fabric_color", m * 10 + n), material_profile_id=MATERIAL[m], name=name,
                internal_code=f"{materials[m - 1][1]}-{short}", hex=hex_code, color_group=group, is_light=light,
                status="needs_confirmation")
    for n, (name, code, multi, fine, colours_max, gradient, low, high) in enumerate([
        ("Direct print", "dtg", True, True, None, True, 1, None),
        ("Embroidery", "embroidery", True, False, 15, True, 10, None),
        ("Screen print", "screen_print", True, False, 8, True, 50, None),
    ], 1):
        add("print_methods", print_method_id=METHOD[n], name=name, code=code, multicolor_support=multi,
            fine_detail_support=fine, max_colors=colours_max, gradient_support=gradient, recommended_min_qty=low,
            recommended_max_qty=high, min_cotton_pct=80 if code == "dtg" else None, light_only=False,
            compatible_materials_json=[], incompatible_materials_json=[])
    add("material_print_overrides", material_profile_id=MATERIAL[4], print_method_id=METHOD[1], allowed=False,
        reason="Demo rule: dark protective kaki is not direct printed until Dony confirms.")

    products: dict[int, dict] = {}
    for p, (code, _parent, name, _group, _key, sku, status, base, standard) in enumerate(lines, 1):
        mats = [1, 2, 3] if p <= 3 else [2, 3] if p == 4 else [4]
        surcharge = {m: {1: standard * 2, 2: standard}.get(m, 0) for m in mats}
        tiers = [(low, high, money(base * percent // 100)) for low, high, percent in
                 [(10, 49, 100), (50, 99, 95), (100, 299, 90), (300, 499, 85)]]
        products[p] = {"name": name, "sku": sku, "tiers": tiers, "surcharge": surcharge}
        add("products", product_id=PRODUCT[p], sku=sku, status=status, current_version=1,
            ever_published=status in ("Published", "Hidden", "Archived"), created_at=at("10-03", p), updated_at=at("10-04", p))
        add("product_versions", product_version_id=VERSION[p], product_id=PRODUCT[p], version=1, name=name,
            description=f"Synthetic made-to-order {name.lower()}.", category=name.split()[-1],
            branch="Đồng phục" if p <= 4 else "Đồ bảo hộ lao động", sub_type=name, base_unit_price_vnd=tiers[0][2],
            min_order_quantity=10, individual_min_quantity=10, max_units_per_order=499, keywords="uniform, made to order",
            subcategory_code=code, audience="unisex", merge_enabled=p == 2, small_order_max_quantity=299 if p == 2 else None,
            production_type_key="POLO" if p == 2 else None, unit_cost_vnd=money(base * 6 // 10), created_at=at("10-03", p))
        if p <= 3:
            add("product_english_copy", product_version_id=VERSION[p], copy={"name": name, "keywords": "uniform"})
        for order, size in enumerate(SIZES, 1):
            add("product_sizes", product_size_id=uid("product_size", p * 10 + order), product_version_id=VERSION[p],
                size_label=size, display_order=order)
            for s, side in enumerate(["Front", "Back"], 1):
                add("print_areas", print_area_id=uid("print_area", p * 100 + order * 10 + s), product_version_id=VERSION[p],
                    size_label=size, side=side, width_mm=300, height_mm=400, origin_x_mm=0, origin_y_mm=0)
        for order, (colour, *_) in enumerate(colours, 1):
            add("product_colors", product_color_id=uid("product_color", p * 10 + order), product_version_id=VERSION[p],
                color_label=colour, display_order=order)
        for m in mats:
            add("product_materials", product_material_id=uid("product_material", p * 10 + m), product_version_id=VERSION[p],
                material_profile_id=MATERIAL[m], material_label_snapshot=materials[m - 1][0], option_surcharge_vnd=surcharge[m])
            for n in (1, 2):
                add("product_material_colors", product_version_id=VERSION[p], material_profile_id=MATERIAL[m],
                    color_id=uid("fabric_color", m * 10 + n))
        for t, (low, high, price) in enumerate(tiers, 1):
            add("volume_pricing_tiers", tier_id=uid("tier", p * 10 + t), product_version_id=VERSION[p], quantity_from=low,
                quantity_to=high, unit_price_vnd=price)
        for s, side in enumerate(["Front", "Back"], 1):
            add("product_options", product_option_id=uid("option", p * 100 + 30 + s), product_version_id=VERSION[p],
                option_type="PrintSide", option_value=side, print_method_id=METHOD[2], option_surcharge_vnd=5000 + 10000 * s)
        for order in (1, 2):
            add("product_images", product_image_id=uid("product_image", p * 10 + order), product_version_id=VERSION[p],
                asset_id=ASSET[(p - 1) * 2 + order], display_order=order)
        add("product_industries", product_id=PRODUCT[p], industry_code="worker" if p > 4 else "company")
    add("product_industries", product_id=PRODUCT[3], industry_code="office")
    add("size_charts", product_version_id=VERSION[2], audience="unisex", unit="cm", tolerance="±1 cm (demo)",
        measurements_json=[{"Size": size, "Chest": 96 + 4 * i, "Length": 66 + 2 * i} for i, size in enumerate(SIZES)])
    surface = {"width_mm": 300, "height_mm": 400}
    for p in (1, 2, 3):
        for s, side in enumerate(["Front", "Back"], 1):
            number = 51 if (p, s) == (1, 1) else p * 100 + s
            add("product_mockup_templates", mockup_template_id=uid("mockup", number), product_version_id=VERSION[p],
                view_id=side, base_asset_id=ASSET[9 if (p, s) == (1, 1) else (p - 1) * 2 + s], surface_grid_json=surface,
                masks_json=[], material_color_support_json=[])
    frame = {"origin": [0.3, 0.25], "u": [0.4, 0], "v": [0, 0.45]}
    for s, side in enumerate(["Front", "Back"], 1):
        add("product_variant_images", product_id=PRODUCT[1], material_profile_id=MATERIAL[1], color_name="White",
            asset_id=ASSET[s], side=side, print_frame=frame, generated=False)
    for order, (label, asset) in enumerate([("male", 3), ("female", 4)], 1):
        add("subcategory_model_images", subcategory_code="polo", asset_id=ASSET[asset], label=label, sort_order=order,
            color_name="White", side="Front", print_frame=frame)
    add("print_shapes", print_shape_id=uid("print_shape", 1), product_version_id=VERSION[2], side="Front", mode="allow",
        label="Chest", points=[[20, 20], [280, 20], [280, 300], [20, 300]], display_order=0)
    add("print_shapes", print_shape_id=uid("print_shape", 2), product_version_id=VERSION[2], side="Front", mode="block",
        label="Button placket", points=[[140, 20], [160, 20], [160, 140]], display_order=1)
    add("catalog_account_conversations", user_id=USER[5], conversation_id=uid("chat", 1), selection=[PRODUCT[1], PRODUCT[2]],
        exchanges=[{"question": "Which shirt suits an office team?", "answer": "Synthetic catalogue answer."}],
        updated_at=at("11-01", 3))
    return products


DESIGN = {n: uid("design", n) for n in range(1, 5)}
DESIGN_VERSION = {n: uid("design_version", n * 10 + 1) for n in range(1, 5)}
REQUEST = {n: uid("design_request", n) for n in (1, 3, 7, 8)}
LEAD = {n: uid("consultation", n) for n in range(4, 11)}


def designs() -> None:
    # design, customer, product, source, status, request, day
    for n, customer, product, source, status, request, day in [
        (1, 5, 2, "CustomerUploaded", "Saved", None, "11-02"),
        (2, 6, 1, "CustomerUploaded", "Saved", None, "11-03"),
        (3, 7, 2, "DonyDesign", "Delivered", 3, "11-06"),
        (4, 4, 3, "CustomerProvidedImport", "ProofDelivered", None, "11-04"),
    ]:
        imported = source != "CustomerUploaded"
        add("designs", design_id=DESIGN[n], customer_id=USER[customer], product_id=PRODUCT[product], status=status,
            source_design_request_id=REQUEST[request] if request else None, current_version=1,
            shared_version=1 if n == 3 else None, created_at=at(day, 3), updated_at=at(day, 4))
        add("design_versions", design_version_id=DESIGN_VERSION[n], design_id=DESIGN[n], version=1,
            product_version_id=VERSION[product], source=source, review_state="Approved",
            uploader_user_id=SALES if imported else USER[customer], original_channel="Email" if imported else "",
            change_note="Synthetic checked design.", configuration_json={"material": "CVC-6535", "colour": "White"},
            created_at=at(day, 4), creation_tx=1)
    for number, (design, asset, original, side, method) in enumerate([
        (1, 14, 15, "Front", "VectorLogo"), (2, 16, None, "Front", "Original"),
        (3, 17, None, "Back", "Original"), (4, 18, None, "Front", "Original")], 1):
        add("design_placements", placement_id=uid("placement", number), design_version_id=DESIGN_VERSION[design],
            asset_id=ASSET[asset], original_asset_id=ASSET[original] if original else None, side=side, x_mm=15, y_mm=20,
            width_mm=70, height_mm=80, processing_method=method)
    add("design_version_mockups", design_version_id=DESIGN_VERSION[3], asset_id=ASSET[21], back_asset_id=ASSET[22],
        extra_asset_ids=[], both_sides=True)

    # request, customer, state, extra
    delivered = dict(complexity="Complex", rationale="Needs technical redrawing.", fee_vnd=DESIGN_FEE, proposal_version=1,
                     accepted_fee_version=1, accepted_fee_vnd=DESIGN_FEE, accepted_by_user_id=USER[7],
                     accepted_at=at("11-05", 3), assignee_staff_id=STAFF[2], committed_due_at=at("11-12", 10),
                     fee_order_id=ORDER[4], fee_allocation_version=1, version=5)
    cancelled = dict(complexity="Complex", rationale="Needs technical redrawing.", fee_vnd=DESIGN_FEE, proposal_version=1,
                     accepted_fee_version=1, accepted_fee_vnd=DESIGN_FEE, accepted_by_user_id=USER[5],
                     accepted_at=at("11-09", 3), version=4)
    for n, customer, buyer, state, lead, day, extra in [
        (1, 6, "Individual", "Submitted", 10, "12-01", {}),
        (3, 7, "BusinessBuyer", "Delivered", 7, "11-04", delivered),
        (7, 4, "Individual", "Rejected", 4, "11-07", {"rejection_reason": "Outside the product templates.", "version": 2}),
        (8, 5, "BusinessBuyer", "Cancelled", 5, "11-08", cancelled),
    ]:
        add("design_requests", design_request_id=REQUEST[n], customer_id=USER[customer], product_id=PRODUCT[2],
            product_version_id=VERSION[2], buyer_type=buyer, state=state, consultation_id=LEAD[lead],
            requirements="Synthetic request: place the team logo on the chest and keep its proportions.",
            requested_deadline=f"2026-{'12-15' if n == 1 else '11-30'}", estimated_quantity=20,
            contact_phone=f"0900000{n:03d}", contact_email=f"demo.user{customer:02d}@example.invalid",
            company_name="Demo Company 07" if buyer == "BusinessBuyer" else None, preferred_contact_time="Anytime",
            created_at=at(day), updated_at=at(day, 5), creation_tx=1, **extra)
    add("design_request_assets", design_request_asset_id=uid("request_asset", 3), design_request_id=REQUEST[3],
        asset_id=ASSET[26], display_order=0)
    add("design_service_cancellations", cancellation_id=uid("design_cancellation", 1), customer_id=USER[5],
        design_request_id=REQUEST[8], reason="The event was called off (synthetic).", status="Approved", fee_vnd=DESIGN_FEE,
        created_at=at("11-10"), paid_at=at("11-10"), decided_at=at("11-10", 6), decided_by_user_id=SALES_ADMIN)

    add("customer_provided_confirmations", confirmation_id=uid("confirmation", 1), design_version_id=DESIGN_VERSION[4],
        confirmed_by_user_id=USER[4], confirmed_at=at("11-04", 5), original_channel="Email", confirmation_channel="Zalo",
        staff_note="Customer confirmed the unchanged imported file (synthetic).",
        sales_interaction_id=uid("interaction", 1), idempotency_key=uid("confirmation_key", 1), created_at=at("11-04", 5))
    # Retired review loop: read-only legacy rows.
    add("design_feedback", feedback_id=uid("feedback", 1), design_version_id=DESIGN_VERSION[4], author_user_id=USER[4],
        decision="RevisionRequested", change_request_text="Please move the synthetic logo slightly higher.",
        preferred_colour="White", created_at=at("11-04", 6), idempotency_key=uid("feedback_key", 1), attachment_ids=[])
    add("staff_replies", staff_reply_id=uid("reply", 1), design_version_id=DESIGN_VERSION[4], author_staff_id=STAFF[2],
        reply_text="Synthetic reply from the retired review loop.", created_at=at("11-04", 7), idempotency_key=uid("reply_key", 1))
    add("customer_approvals", approval_id=uid("approval", 2), design_version_id=DESIGN_VERSION[4], customer_id=USER[4],
        approved_at=at("11-04", 8), request_version=1, idempotency_key=uid("approval_key", 2))


# order number -> facts used by the order, its quote and the checks
ORDERS = {
    1: dict(customer=5, design=1, product=2, material=2, sizes={"M": 30, "L": 20}, sample="Required", day="11-05"),
    2: dict(customer=6, design=2, product=1, material=1, sizes={"M": 10}, sample="Skipped", day="11-12"),
    3: dict(customer=4, design=4, product=3, material=2, sizes={"S": 8, "M": 12}, sample="Requested", day="11-13"),
    4: dict(customer=7, design=3, product=2, material=2, sizes={"L": 20}, sample="Requested", day="11-16"),
    5: dict(customer=5, design=1, product=2, material=2, sizes={"M": 20, "XL": 10}, sample="Skipped", day="11-28"),
}
BATCH_TARGET = 100


def price(number: int, products: dict[int, dict]) -> dict[str, int]:
    """Server pricing: tier price + material surcharge + front print, then shipping, design fee and sample fee."""
    facts = ORDERS[number]
    product = products[facts["product"]]
    quantity = sum(facts["sizes"].values())
    surcharges = product["surcharge"][facts["material"]] + 15000
    tier = next(p for low, high, p in product["tiers"] if low <= quantity <= high)
    small = product["tiers"][0][2]
    merchandise = quantity * (tier + surcharges)
    if number == 5:  # batch price: the tier of the batch target
        merchandise = quantity * (next(p for low, high, p in product["tiers"] if low <= BATCH_TARGET <= high) + surcharges)
    design_fee = DESIGN_FEE if number == 4 else 0
    sample_fee = 2 * small + surcharges if facts["sample"] == "Requested" else 0
    return dict(quantity=quantity, merchandise=merchandise, design_fee=design_fee, sample_fee=sample_fee,
                sample_cost=small + surcharges if facts["sample"] == "Required" else 0,
                alone=quantity * (tier + surcharges), total=merchandise + SHIPPING + design_fee + sample_fee)


def templates() -> dict[str, str]:
    bodies = {
        4: ("Demo business order contract", "Active", "vi", "Hợp đồng demo cho đơn {{order.id}} giữa Dony và {{buyer.legal_name}}. Tạm ứng {{order.deposit_percent}}."),
        5: ("Demo individual order terms", "Active", "vi", "Điều khoản demo cho đơn {{order.id}} của khách cá nhân {{buyer.legal_name}}. Tạm ứng {{order.deposit_percent}}."),
        1: ("Demo English draft", "Draft", "en", "Draft demo contract for order {{order.id}}."),
        2: ("Demo retired terms", "Archived", "vi", "Mẫu demo đã ngừng dùng cho đơn {{order.id}}."),
    }
    for number, (name, status, language, body) in bodies.items():
        add("contract_templates", template_id=uid("template", number), name=name, status=status, language=language,
            latest_version=1, active_version=1 if status == "Active" else None, created_by_user_id=SALES_ADMIN,
            created_at=at("10-05"), updated_at=at("10-06"), published_at=at("10-06") if status != "Draft" else None,
            archived_at=at("10-20") if status == "Archived" else None)
        add("contract_template_versions", template_id=uid("template", number), version=1, name=name, body=body,
            created_by_user_id=SALES_ADMIN, created_at=at("10-05"))
    return {"BusinessBuyer": uid("template", 4), "Individual": uid("template", 5)}


def event(number: int, order: int, actor: str | None, kind: str, moment: str, notify: bool = True) -> None:
    """One order event with its outbox row and the Customer's notification, as recordOrderEvent writes them."""
    event_id = uid("timeline", number)
    add("order_events", event_id=event_id, order_id=ORDER[order], actor_user_id=actor, event_type=kind, details={}, created_at=moment)
    snake = re.sub(r"(?<!^)(?=[A-Z])", "_", kind).lower()
    outbox_id = uid("outbox", 100 + number)
    add("outbox_events", outbox_event_id=outbox_id, source_module="MFG-06", source_entity_type="OrderEvent",
        source_entity_id=event_id, event_type=snake, payload_json={"order_id": ORDER[order], "event_type": kind},
        delivery_state="Delivered", created_at=moment, delivered_at=later(moment, minutes=1))
    if notify:
        add("notifications", notification_id=uid("notification", 100 + number), source_event_id=outbox_id,
            recipient_user_id=USER[ORDERS[order]["customer"]], type="OrderUpdated", title="Order update",
            body=f"Synthetic update: {kind}.", target_route=f"/orders/{ORDER[order]}", email_delivery_state="Delivered",
            created_at=later(moment, minutes=1), read_at=later(moment, hours=1) if order == 1 else None)


def orders(products: dict[int, dict], template: dict[str, str]) -> None:
    quote_ids = {1: uid("quote", 12), 2: uid("quote", 21), 3: uid("quote", 23), 4: uid("quote", 24), 5: uid("quote", 25)}
    status = {1: "Completed", 2: "InProduction", 3: "Cancelled", 4: "SampleShipped", 5: "PendingContract"}
    for n, facts in ORDERS.items():
        amounts = price(n, products)
        day, customer = facts["day"], facts["customer"]
        created = at(day, 3)
        business = customer in (5, 7)
        buyer_type = "BusinessBuyer" if business else "Individual"
        product = products[facts["product"]]
        delivery = dict(recipient_name=f"Demo recipient {n}", phone=f"091000000{n}", address_line=f"{n} Demo Street",
                        ward="Demo Ward", province="Ho Chi Minh City")
        buyer = dict(buyer_type=buyer_type, buyer_legal_name=f"Demo Company {customer:02d}" if business else f"Demo Person {customer:02d}",
                     buyer_tax_id=f"SYNTH-00{customer:02d}" if business else "", billing_address=f"{n} Demo Billing Road",
                     contact_phone=f"091000000{n}", contact_email=f"demo.user{customer:02d}@example.invalid",
                     signer_position="Purchasing lead" if business else None)
        order = dict(order_id=ORDER[n], order_number=f"SO-2026-{n:04d}", customer_id=USER[customer],
                     design_id=DESIGN[facts["design"]], design_version_id=DESIGN_VERSION[facts["design"]],
                     product_version_id=VERSION[facts["product"]], product_name_snapshot=product["name"],
                     sku_snapshot=product["sku"], **buyer, size_quantities=facts["sizes"], **delivery, country="Vietnam",
                     merchandise_subtotal_vnd=amounts["merchandise"], shipping_vnd=SHIPPING, tax_vnd=0,
                     design_fee_vnd=amounts["design_fee"], sample_choice=facts["sample"], sample_fee_vnd=amounts["sample_fee"],
                     sample_cost_vnd=amounts["sample_cost"], total_vnd=amounts["total"], status=status[n],
                     digital_approved_at=created, created_at=created, updated_at=later(created, days=12),
                     version=2, current_sample_cycle=1, merge_opt_in=False, merge_discount_vnd=0, accepted_deposit_vnd=0)
        add("orders", **order)
        add("order_quotes", quote_id=quote_ids[n], customer_id=USER[customer], design_id=order["design_id"],
            design_version_id=order["design_version_id"], product_version_id=order["product_version_id"],
            request_json={"design_id": order["design_id"], "size_quantities": facts["sizes"], **buyer, **delivery},
            merchandise_subtotal_vnd=amounts["merchandise"], shipping_vnd=SHIPPING, tax_vnd=0,
            design_fee_vnd=amounts["design_fee"], sample_choice=facts["sample"], sample_fee_vnd=amounts["sample_fee"],
            sample_cost_vnd=amounts["sample_cost"], total_vnd=amounts["total"], quote_purpose="Initial", merge_opt_in=False,
            created_at=later(created, minutes=-10), expires_at=later(created, minutes=20), consumed_at=created)
        if not business:
            add("order_buyer_ids", order_id=ORDER[n], citizen_id=f"00000000000{n}", created_at=created)

    rows = {int(row["order_number"][-4:]): row for row in ROWS["orders"]}

    def sample(n: int, state: str, day: str) -> str:
        sample_id = uid("sample", n)
        decided = state == "Approved"
        add("order_samples", sample_id=sample_id, order_id=ORDER[n], cycle=1, design_version_id=rows[n]["design_version_id"],
            status=state, carrier="Demo Carrier", tracking_number=f"SAMPLE-{n:04d}", started_at=at(day, 2),
            dispatched_at=at(day, 8), received_at=later(at(day, 8), days=1) if decided else None,
            decided_at=later(at(day, 8), days=1, hours=3) if decided else None)
        rows[n].update(sample_started_at=at(day, 2), sample_dispatched_at=at(day, 8), sample_carrier="Demo Carrier",
                       sample_tracking=f"SAMPLE-{n:04d}")
        if decided:
            moment = later(at(day, 8), days=1, hours=3)
            rows[n].update(sample_received_at=later(at(day, 8), days=1), sample_delivered_at=later(at(day, 8), days=1),
                           sample_approved_at=moment)
        return sample_id

    def contract(n: int, number: int, day: str, sample_id: str | None, state: str) -> None:
        row = rows[n]
        contract_id = uid("contract", number)
        template_id = template[row["buyer_type"]]
        body = next(v["body"] for v in ROWS["contract_template_versions"] if v["template_id"] == template_id)
        content = body.replace("{{order.id}}", row["order_number"]).replace("{{buyer.legal_name}}", row["buyer_legal_name"]).replace("{{order.deposit_percent}}", "50%")
        signed = at(day, 5)
        signer = row["customer_id"]
        name = next(u["full_name"] for u in ROWS["users"] if u["user_id"] == signer)
        add("order_contracts", contract_id=contract_id, order_id=ORDER[n], version=1, template_code="DEMO-ORDER",
            template_id=template_id, template_version=1, content=content, content_sha256=digest(content), deposit_percent=50,
            contract_total_vnd=row["total_vnd"], design_fee_vnd=row["design_fee_vnd"], sample_fee_vnd=row["sample_fee_vnd"],
            consent_text_version="demo-consent-v1", signer_user_id=signer, typed_full_name=name, generated_at=at(day, 4),
            signed_at=signed, status=state, sample_cycle=1, approved_sample_id=sample_id,
            signature_evidence={"synthetic": True, "consent": True}, pdf_storage_key=f"contracts/{ORDER[n]}/{contract_id}.pdf",
            voided_at=at("11-23", 3) if state == "Voided" else None)
        add("contract_signing_challenges", challenge_id=uid("challenge", number), user_id=signer, contract_id=contract_id,
            contract_version=1, content_sha256=digest(content), challenge_sha256=fake_hash(400 + number),
            reauthenticated_at=later(signed, minutes=-3), created_at=later(signed, minutes=-2),
            expires_at=later(signed, minutes=8), used_at=signed)
        deposit = row["total_vnd"] * 50 // 100
        row.update(contract_total_vnd=row["total_vnd"], deposit_percent=50, contract_signed_at=signed,
                   accepted_deposit_vnd=deposit, balance_due_vnd=row["total_vnd"] - deposit)

    def pay(number: int, n: int, purpose: str, amount: int, moment: str, state: str = "Succeeded") -> str:
        payment_id = uid("payment", number)
        add("payment_attempts", payment_attempt_id=payment_id, order_id=ORDER[n], customer_id=rows[n]["customer_id"],
            purpose=purpose, amount_vnd=amount, status=state, created_at=moment,
            settled_at=None if state == "Pending" else later(moment, minutes=2))
        return payment_id

    # Order 1: design -> quote -> order -> sample -> contract -> deposit -> production -> delivery -> balance.
    approved = sample(1, "Approved", "11-07")
    contract(1, 11, "11-10", approved, "Signed")
    pay(7, 1, "DEPOSIT", rows[1]["accepted_deposit_vnd"], at("11-10", 5, 30), "Failed")
    pay(5, 1, "DEPOSIT", rows[1]["accepted_deposit_vnd"], at("11-10", 6))
    pay(6, 1, "BALANCE", rows[1]["balance_due_vnd"], at("11-24", 4))
    rows[1].update(production_started_at=at("11-11"), carrier="Demo Carrier", tracking_number="SHIP-0001",
                   shipped_at=at("11-18"), shipment_received_at=at("11-20"), delivery_evidence="Synthetic delivery note DN-0001",
                   delivery_evidence_verified_at=at("11-20", 4), received_at=at("11-21"),
                   balance_due_at=later(at("11-21"), days=7), balance_due_vnd=0, estimated_delivery_from="2026-11-18",
                   estimated_delivery_to="2026-11-22", updated_at=at("11-24", 4, 5), version=9)
    # Order 2: below 50 without a sample, Individual buyer.
    contract(2, 12, "11-13", None, "Signed")
    pay(8, 2, "DEPOSIT", rows[2]["accepted_deposit_vnd"], at("11-13", 6))
    rows[2].update(production_started_at=at("11-14"))
    # Order 3: sample approved and deposit paid, then a cancellation request that keeps the sample fee.
    approved = sample(3, "Approved", "11-17")
    contract(3, 13, "11-20", approved, "Voided")
    paid = pay(9, 3, "DEPOSIT", rows[3]["accepted_deposit_vnd"], at("11-20", 6))
    fee = rows[3]["sample_fee_vnd"]
    rows[3].update(cancelled_at=at("11-23", 3), cancelled_by_user_id=rows[3]["customer_id"], cancelled_from_status="Confirmed",
                   cancellation_reason="Synthetic reason: the event was cancelled.", balance_due_vnd=0, updated_at=at("11-23", 3))
    add("cancellation_requests", request_id=uid("cancellation", 1), order_id=ORDER[3], requested_by_user_id=rows[3]["customer_id"],
        reason="Synthetic reason: the event was cancelled.", status="Completed", fee_vnd=fee, retained_from_deposit_vnd=fee,
        decided_by_user_id=SALES_ADMIN, decided_at=at("11-23", 3), created_at=at("11-22"), resolved_at=at("11-23", 3))
    add("order_refunds", refund_id=uid("refund", 1), order_id=ORDER[3], payment_attempt_id=paid,
        amount_vnd=rows[3]["accepted_deposit_vnd"] - fee, status="Succeeded", requested_by_user_id=SALES_ADMIN,
        requested_at=at("11-23", 3), settled_by_user_id=SALES_ADMIN, settled_at=at("11-23", 5))
    # Order 4: Dony design with its fee, optional sample on the way.
    sample(4, "Shipped", "11-19")

    # Files on the order; the polo sleeves carry their own print on order 4.
    add("order_design_files", order_id=ORDER[1], front_asset_id=ASSET[19], back_asset_id=ASSET[20],
        logo_asset_ids=[ASSET[14]], extra_asset_ids=[], customer_changed=[], spec={"print": "Embroidery"}, updated_at=at("11-05", 4))
    add("order_design_files", order_id=ORDER[4], front_asset_id=ASSET[21], back_asset_id=ASSET[22], left_asset_id=ASSET[23],
        right_asset_id=ASSET[24], logo_asset_ids=[], extra_asset_ids=[], customer_changed=[], spec={"print": "Embroidery"},
        updated_at=at("11-16", 4))

    steps = [
        (1, 1, 5, "OrderCreated", at("11-05", 3)), (2, 1, 5, "DigitalDesignApproved", at("11-05", 3, 1)),
        (3, 1, 1, "SampleStarted", at("11-07")), (4, 1, 1, "SampleDispatched", at("11-07", 8)),
        (5, 1, 5, "SampleApproved", at("11-08", 11)), (6, 1, 5, "ContractSigned", at("11-10", 5)),
        (7, 1, 5, "DemoPaymentSucceeded", at("11-10", 6, 2)), (8, 1, 1, "ProductionStarted", at("11-11")),
        (9, 1, 1, "OrderShipped", at("11-18")), (10, 1, 5, "CustomerReceiptConfirmed", at("11-21")),
        (11, 1, 5, "DemoPaymentSucceeded", at("11-24", 4, 2)),
        (12, 2, 6, "OrderCreated", at("11-12", 3)), (13, 2, 6, "ContractSigned", at("11-13", 5)),
        (14, 2, 1, "ProductionStarted", at("11-14")),
        (15, 3, 4, "OrderCreated", at("11-13", 3)), (16, 3, 4, "CancellationRequested", at("11-22")),
        (17, 3, 1, "OrderCancelled", at("11-23", 3)), (18, 3, 1, "RefundSucceeded", at("11-23", 5)),
        (19, 4, 7, "OrderCreated", at("11-16", 3)), (20, 4, 1, "SampleDispatched", at("11-19", 8)),
        (21, 5, 5, "OrderCreated", at("11-28", 3)),
    ]
    for number, order, actor, kind, moment in steps:
        event(number, order, USER[actor], kind, moment, notify=number not in (2, 3))

    quantity = price(5, products)["quantity"]
    add("batch_settings", singleton=True, targets=[50, 100, 300], floor_percent=80, open_days=7, extension_workdays=5,
        signing_workdays=2, sample_response_workdays=1, max_sewing_days=7, min_orders=3, customer_share_pct=60,
        setup_cost_vnd=500000, cutting_cost_vnd=300000, coordination_cost_vnd=200000, fabric_saving_pct="5.0",
        updated_by_user_id=SALES_ADMIN, updated_at=at("11-01"))
    add("production_capacity_profiles", capacity_profile_id=uid("capacity", 1), production_type_key="POLO",
        material_profile_id=MATERIAL[2], daily_output_capacity=120, active=True, finishing_workdays=1,
        updated_by_staff_id=STAFF[1], updated_at=at("11-01"))
    for day, label in [("2026-09-02", "National Day (demo)"), ("2027-01-01", "New Year (demo)")]:
        add("production_holidays", holiday_on=day, label=label)
    add("batches", batch_id=uid("batch", 1), product_id=PRODUCT[2], material_profile_id=MATERIAL[2], fabric_color="White",
        capacity_profile_id=uid("capacity", 1), target=BATCH_TARGET, status="Open", opened_at=at("11-27"),
        closes_on="2026-12-04", extended=False)
    add("batch_registrations", order_id=ORDER[5], batch_id=uid("batch", 1), customer_id=USER[5], quantity=quantity,
        needed_by="2026-12-31", state="Reserved", batch_subtotal_vnd=price(5, products)["merchandise"],
        alone_subtotal_vnd=price(5, products)["alone"], registered_at=at("11-28", 3, 5), updated_at=at("11-28", 3, 5))
    add("batch_ship_together", shared_id=uid("shared", 1), batch_id=uid("batch", 1), order_id=ORDER[2],
        added_by_user_id=SALES_ADMIN, added_at=at("11-28", 4), removed_at=at("11-28", 5))

    # Above the per-order maximum: Dony prices the request by hand, valid 7 days.
    add("quote_requests", quote_request_id=uid("quote_request", 1), customer_id=USER[7], design_id=DESIGN[3],
        design_version_id=DESIGN_VERSION[3], product_version_id=VERSION[2], request_json={"size_quantities": {"L": 600}},
        product_name=products[2]["name"], quantity=600, buyer_type="BusinessBuyer", buyer_name="Demo Company 07",
        total_vnd=70000000, priced_by=STAFF[1], priced_at=at("12-01"), valid_until=later(at("12-01"), days=7),
        created_at=at("11-30"))
    add("quote_request_prices", price_id=uid("quote_price", 1), quote_request_id=uid("quote_request", 1),
        total_vnd=70000000, priced_at=at("12-01"), valid_until=later(at("12-01"), days=7))
    # Older flexible-merge quote (v4.2), never ordered; kept readable after Batch replaced it.
    legacy = next(q for q in ROWS["order_quotes"] if q["quote_id"] == quote_ids[2])
    add("order_quotes", **{**legacy, "quote_id": uid("quote", 2), "merge_opt_in": True, "merge_discount_vnd": 80000,
                           "merge_policy_version": "MFG10-v4", "total_vnd": legacy["total_vnd"] - 80000,
                           "created_at": at("10-15"), "expires_at": at("10-15", 2, 30), "consumed_at": None})
    add("flexible_preferences", flexible_preference_id=uid("preference", 2), quote_id=uid("quote", 2), merge_opt_in=True,
        accepted_policy_version="MFG10-v4", accepted_at=at("10-15"), incentive_vnd=80000, created_at=at("10-15"))


def sales() -> None:
    # lead, customer, stage, model, owner, extra. Leads 9 and 10 are the open leads of returning customers.
    for n, customer, stage, model, owner, extra in [
        (4, 4, "CLOSED_LOST", "Individual", 2, {"lost_reason": "RequirementsChanged"}),
        (5, 5, "CLOSED_WON", "BusinessBuyer", 2, {}),
        (6, 6, "CLOSED_WON", "Individual", 2, {}),
        (7, 7, "SAMPLE_CONTRACT", "BusinessBuyer", 2, {"design_readiness": "ReadyForQuotation", "ready_marked_by": STAFF[2],
                                                       "ready_marked_at": at("11-15")}),
        (8, 8, "LEAD_IN", None, None, {"source": "Zalo", "organization_name": "Demo Organisation 08",
                                       "contact_title": "Office manager", "contact_phone": "0900 000 008"}),
        (9, 5, "PROPOSAL_QUOTATION", "BusinessBuyer", 2, {}),
        (10, 6, "ASSIGNED", "Individual", 2, {}),
    ]:
        add("sales_consultations", consultation_id=LEAD[n], customer_id=USER[customer], customer_model=model,
            pipeline_stage=stage, owner_staff_id=STAFF[owner] if owner else None, design_checklist={},
            requirement_summary="Synthetic uniform need.", product_interest="Polo", estimated_quantity=20,
            stage_entered_at=at("11-15"), created_at=at("11-01", n), updated_at=at("11-15"), **extra)
        add("sales_stage_history", history_id=uid("history", n), consultation_id=LEAD[n], to_stage=stage,
            actor_staff_id=STAFF[owner] if owner else None, reason=extra.get("lost_reason"), occurred_at=at("11-15"))
        if owner:
            add("sales_assignment_history", assignment_id=uid("lead_assignment", n), consultation_id=LEAD[n],
                staff_account_id=STAFF[owner], assigned_by=STAFF[1], assigned_at=at("11-02"))
    for number, customer, active in [(6, 5, True), (7, 7, True), (1, 4, False)]:
        add("customer_assignments", assignment_id=uid("assignment", number), customer_id=USER[customer], sales_user_id=SALES,
            assigned_by_user_id=SALES_ADMIN, assigned_at=at("11-02"), active=active, ended_at=None if active else at("11-23"))
    add("sales_interactions", interaction_id=uid("interaction", 1), consultation_id=LEAD[4], actor_staff_id=STAFF[2],
        occurred_at=at("11-04"), interaction_type="DesignDiscussion", channel="Zalo",
        summary="Synthetic discussion of the imported design.", created_at=at("11-04"))
    add("sales_notes", note_id=uid("note", 1), consultation_id=LEAD[7], author_staff_id=STAFF[2], pinned=True,
        body="Synthetic note: confirm the sleeve print on the sample.", created_at=at("11-18"))
    add("sales_admin_reviews", review_id=uid("review", 1), consultation_id=LEAD[7], requested_by=STAFF[2],
        request_type="CommittedDueDateChange", details="Synthetic request to move the design due date by one day.",
        status="Approved", decision_by=STAFF[1], created_at=at("11-09"), decided_at=at("11-09", 4))
    for lead, design, day in [(4, 4, "11-13"), (5, 1, "11-05"), (6, 2, "11-12"), (7, 3, "11-06"), (9, 1, "11-28")]:
        add("sales_lead_designs", consultation_id=LEAD[lead], design_id=DESIGN[design], design_scope="InScope",
            linked_by=STAFF[2] if lead == 7 else None, linked_at=at(day, 5))
    add("sales_case_first_orders", design_request_id=REQUEST[3], order_id=ORDER[4])


def operations() -> None:
    config_id = uid("config", 1)
    add("system_configs", version=1, config_id=config_id, actor_id=SYSTEM_ADMIN, activated_at=at("10-08"),
        typed_values={"design_service_fee_vnd": DESIGN_FEE, "company_phone": "+84900000000",
                      "company_address": "1 Demo Street, Ho Chi Minh City", "shipping_vnd": SHIPPING})
    # outbox number, module, entity type, entity id, event, payload, recipient, route
    for number, module, entity, entity_id, kind, payload, recipient, route in [
        (1, "MFG-01", "OneTimeToken", uid("token", 1), "VerificationQueued", {"token_id": uid("token", 1)}, None, None),
        (5, "MFG-09", "Contract", uid("contract", 11), "ContractReady", {"order_id": ORDER[1]}, USER[5], f"/orders/{ORDER[1]}"),
        (8, "MFG-12", "SystemConfig", config_id, "SystemConfigActivated", {"version": 1, "keys": ["shipping_vnd"]},
         SYSTEM_ADMIN, "/system/configuration"),
    ]:
        add("outbox_events", outbox_event_id=uid("outbox", number), source_module=module, source_entity_type=entity,
            source_entity_id=entity_id, event_type=kind, payload_json=payload, delivery_state="Delivered",
            created_at=at("11-10", number), delivered_at=at("11-10", number, 1))
        if recipient:
            add("notifications", notification_id=uid("notification", number), recipient_user_id=recipient,
                source_event_id=uid("outbox", number), type=kind, title="Demo notice", body="Synthetic safe notice.",
                target_route=route, email_delivery_state="Delivered", created_at=at("11-10", number, 2))

    for number, actor, target, target_id, action, outcome, severity in [
        (1, SYSTEM_ADMIN, "SystemConfig", config_id, "ConfigUpdate", "Succeeded", "INFO"),
        (2, SALES_ADMIN, "StaffAccount", STAFF[12], "StaffSuspend", "Succeeded", "WARN"),
        (7, SYSTEM_ADMIN, "SystemConfig", config_id, "ConfigUpdate", "Failed", "ERROR"),
    ]:
        add("audit_events", audit_event_id=uid("audit", number), actor_id=actor, target_type=target, target_id=target_id,
            action=action, outcome=outcome, severity=severity, request_id=f"demo-request-{number}",
            occurred_at=at("11-26", number), redacted_details_json={"version": 1})

    result_id = uid("analytics_result", 6)
    add("analytics_results", result_id=result_id, generated_at=at("11-29"), expires_at=later(at("11-29"), hours=168),
        payload={"orders": 5}, source_projection={})
    add("analytics_export_requests", export_id=uid("export", 3), actor_user_id=SALES_ADMIN,
        idempotency_key=uid("export_key", 3), result_id=result_id, dataset="orders", format="csv",
        request_hash=digest("demo export request"), state="Succeeded", source_projection={},
        storage_key=f"analytics-exports/{uid('export_file', 3)}.csv", row_count=5, attempt=1, created_at=at("11-29"),
        started_at=at("11-29", 2, 1), finished_at=at("11-29", 2, 2), file_expires_at=later(at("11-29", 2, 2), hours=168))
    entry, journey = uid("product_entry", 1), uid("journey", 1)
    add("analytics_product_entries", product_entry_id=entry, customer_id=USER[5], product_id=PRODUCT[2],
        occurred_at=at("11-02", 2, 50), received_at=at("11-02", 2, 50), schema_version=1, dataset="synthetic")
    add("analytics_journeys", journey_id=journey, customer_id=USER[5], product_id=PRODUCT[2], template="self_design",
        product_entry_id=entry, occurred_at=at("11-02", 2, 55), dataset="synthetic")
    add("analytics_design_attribution", design_id=DESIGN[1], journey_id=journey, first_version_id=DESIGN_VERSION[1],
        occurred_at=at("11-02", 4))
    add("analytics_checkouts", journey_id=journey, design_id=DESIGN[1], occurred_at=at("11-05", 2, 45))
    add("analytics_quote_attribution", quote_id=uid("quote", 12), journey_id=journey, occurred_at=at("11-05", 2, 50))
    add("analytics_order_attribution", order_id=ORDER[1], journey_id=journey, quote_id=uid("quote", 12), occurred_at=at("11-05", 3))
    add("analytics_conversations", user_id=USER[5], conversation_id=uid("chat", 1),
        exchanges=[{"question": "Synthetic question", "answer": "Synthetic answer"}], updated_at=at("11-01", 3))


def literal_default(expression: str | None):
    """Value of a column default that is a constant; other defaults must be given by the row."""
    if expression is None:
        return None
    if match := re.fullmatch(r"'(.*)'(::[\w\[\]]+)?", expression):
        text = match.group(1)
        return {"{}": [] if "[]" in (match.group(2) or "") else {}, "[]": []}.get(text, text)
    if re.fullmatch(r"-?\d+", expression):
        return int(expression)
    return {"true": True, "false": False}.get(expression)


def cell(kind: str, value: object) -> str:
    if value is None:
        return ""
    if kind.endswith("[]"):
        return "{" + ",".join(str(item) for item in value) + "}"
    if kind == "jsonb":
        return json.dumps(value, ensure_ascii=False, sort_keys=True, separators=(",", ":"))
    if isinstance(value, bool):
        return "true" if value else "false"
    return str(value)


def build(schema) -> dict[str, list[dict[str, str]]]:
    ROWS.clear()
    people()
    assets()
    products = catalogue()
    designs()
    orders(products, templates())
    sales()
    operations()
    data = {}
    for name, rows in ROWS.items():
        columns = schema[name].columns
        for row in rows:
            unknown = set(row) - set(columns)
            if unknown:
                raise AssertionError(f"{name}: unknown columns {sorted(unknown)}")
        data[name] = [
            {column: cell(spec.type, row[column] if column in row else literal_default(spec.default))
             for column, spec in columns.items()}
            for row in rows
        ]
        key = schema[name].primary_key or list(columns)
        data[name].sort(key=lambda row: tuple(row[column] for column in key))
    return data


def business_checks(schema, data: dict[str, list[dict[str, str]]]) -> list[tuple[str, bool]]:
    """Cross-row rules the database leaves to the application (or to triggers)."""
    orders_ = {row["order_id"]: row for row in data["orders"]}
    users = {row["user_id"]: row for row in data["users"]}
    contracts = {row["order_id"]: row for row in data["order_contracts"]}
    samples = {row["order_id"] for row in data["order_samples"]}
    succeeded = [p for p in data["payment_attempts"] if p["status"] == "Succeeded"]

    def quantity(order: dict) -> int:
        return sum(json.loads(order["size_quantities"]).values())

    def paid(order_id: str, purpose: str) -> int:
        return sum(int(p["amount_vnd"]) for p in succeeded if p["order_id"] == order_id and p["purpose"] == purpose)

    def quote_matches(order: dict) -> bool:
        fields = ["customer_id", "design_version_id", "merchandise_subtotal_vnd", "shipping_vnd", "design_fee_vnd", "sample_fee_vnd", "total_vnd"]
        return any(q["consumed_at"] and all(q[f] == order[f] for f in fields) for q in data["order_quotes"])

    everything = [value for rows in data.values() for row in rows for value in row.values()]
    emails = [email for value in everything for email in re.findall(r"[\w.+-]+@[\w.-]+", value)]
    done = next(o for o in orders_.values() if o["status"] == "Completed")
    idle = next(u for u, row in users.items() if row["email"] == "demo.user10@example.invalid")
    referenced = {row[column] for rows in data.values() for row in rows for column in row
                  if column in ("customer_id", "user_id", "recipient_user_id") and rows is not data["users"]}
    return [
        ("every business table has rows; every other table is listed with its reason",
         set(data) | set(EXCLUDED) == set(schema) and not set(data) & set(EXCLUDED) and all(data.values())),
        ("no retired buyer type or lead model", not any("ResellerShop" in v or "B2B2C" in v for v in everything)),
        ("only reserved example.invalid emails", all(email.endswith("@example.invalid") for email in emails)),
        ("no password hashes", not any(row["password_hash"] for row in data["users"])),
        ("each order has 10 to 499 garments", all(10 <= quantity(o) <= 499 for o in orders_.values())),
        ("samples are required from 50 garments and optional below",
         all((o["sample_choice"] == "Required") == (quantity(o) >= 50) for o in orders_.values())),
        ("an order under 50 without a sample exists",
         any(o["sample_choice"] == "Skipped" and quantity(o) < 50 and k not in samples for k, o in orders_.items())),
        ("each order matches a consumed quote", all(map(quote_matches, orders_.values()))),
        ("contracts keep 50% deposit, their order total and a true content hash",
         all(c["contract_total_vnd"] == orders_[k]["total_vnd"] and c["content_sha256"] == digest(c["content"]) for k, c in contracts.items())),
        ("succeeded deposits equal half the contract total",
         all(paid(k, "DEPOSIT") == int(c["contract_total_vnd"]) // 2 for k, c in contracts.items())),
        ("completed order: signed contract, both payments, approved sample, shipment and receipt",
         contracts[done["order_id"]]["status"] == "Signed" and done["balance_due_vnd"] == "0"
         and paid(done["order_id"], "DEPOSIT") + paid(done["order_id"], "BALANCE") == int(done["total_vnd"])
         and any(s["order_id"] == done["order_id"] and s["status"] == "Approved" for s in data["order_samples"])
         and bool(done["shipped_at"] and done["received_at"])),
        ("cancelled order: refund plus retained fee equals the captured deposit",
         all(int(r["amount_vnd"]) + int(c["retained_from_deposit_vnd"]) == paid(c["order_id"], "DEPOSIT")
             for c in data["cancellation_requests"] for r in data["order_refunds"] if r["order_id"] == c["order_id"])),
        ("citizen IDs exist for Individual orders only",
         {r["order_id"] for r in data["order_buyer_ids"]} == {k for k, o in orders_.items() if o["buyer_type"] == "Individual"}),
        ("Individual orders carry no tax ID or signer position",
         all(not o["buyer_tax_id"] and not o["signer_position"] for o in orders_.values() if o["buyer_type"] == "Individual")),
        ("every order has a lead linked to its design; unfinished orders have an open lead",
         all(any(lead["customer_id"] == o["customer_id"] and (link["consultation_id"], link["design_id"]) == (lead["consultation_id"], o["design_id"])
                 and (o["status"] in ("Confirmed", "InProduction", "Shipped", "DeliveredAwaitingBalance", "Completed", "Cancelled")
                      or lead["pipeline_stage"] not in ("CLOSED_WON", "CLOSED_LOST"))
                 for lead in data["sales_consultations"] for link in data["sales_lead_designs"]) for o in orders_.values())),
        ("batch registration quantities match their orders",
         all(int(r["quantity"]) == quantity(orders_[r["order_id"]]) for r in data["batch_registrations"])),
        ("staff invitations last 24 hours",
         all(later(i["created_at"], hours=24) == i["expires_at"] for i in data["staff_invitations"])),
        ("a verified Customer with no activity exists", idle not in referenced),
    ]


def render(rows: list[dict[str, str]]) -> str:
    buffer = io.StringIO()
    writer = csv.DictWriter(buffer, fieldnames=list(rows[0]), lineterminator="\n")
    writer.writeheader()
    writer.writerows(rows)
    return buffer.getvalue()


def load_order(schema, tables) -> list[str]:
    """Parents before children; deferrable foreign keys may point forward."""
    needs = {name: {f.target for f in schema[name].fks
                    if f.target in tables and f.target != name and "deferrable" not in f.options.replace("not deferrable", "")}
             for name in tables}
    order: list[str] = []
    while needs:
        ready = sorted(name for name, targets in needs.items() if targets <= set(order))
        if not ready:
            raise AssertionError(f"foreign-key cycle without a deferrable key: {sorted(needs)}")
        order += ready
        for name in ready:
            del needs[name]
    return order


def main() -> None:
    schema = replay()
    data = build(schema)
    errors = check_rows(schema, data)
    failed = [label for label, passed in business_checks(schema, data) if not passed]
    if errors or failed:
        raise AssertionError("seed not written:\n" + "\n".join(errors + [f"business rule: {label}" for label in failed]))
    order = load_order(schema, set(data))
    files = {name: f"{number:02d}_{name}.csv" for number, name in enumerate(order, 1)}
    for stale in OUT.glob("*.csv"):
        if stale.name not in files.values():
            stale.unlink()
    for name, filename in files.items():
        (OUT / filename).write_text(render(data[name]), encoding="utf-8", newline="")
    (OUT / "seed-order.json").write_text(json.dumps({n: i for i, n in enumerate(order, 1)}, indent=2) + "\n",
                                         encoding="utf-8", newline="")
    print("PASS column, type, NOT NULL, CHECK, unique and foreign-key checks")
    for label, _ in business_checks(schema, data):
        print(f"PASS {label}")
    print(f"Wrote {len(files)} CSV files, {sum(map(len, data.values()))} rows.")


if __name__ == "__main__":
    main()
