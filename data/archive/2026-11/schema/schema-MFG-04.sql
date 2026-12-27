-- SQLite validation schema for MFG-04.
CREATE TABLE IF NOT EXISTS "compare_groups" (
    "code" TEXT PRIMARY KEY,
    "name_vi" TEXT,
    "name_en" TEXT,
    "criteria_json" JSONB,
    "sort_order" BIGINT
);
CREATE TABLE IF NOT EXISTS "catalog_categories" (
    "code" TEXT PRIMARY KEY,
    "parent_code" TEXT,
    "name_vi" TEXT,
    "name_en" TEXT,
    "sort_order" BIGINT,
    "compare_group" TEXT REFERENCES "compare_groups" ("code") DEFERRABLE INITIALLY DEFERRED,
    "price_key" TEXT
);
CREATE TABLE IF NOT EXISTS "industries" (
    "code" TEXT PRIMARY KEY,
    "name_vi" TEXT,
    "name_en" TEXT,
    "sort_order" BIGINT
);
CREATE TABLE IF NOT EXISTS "product_industries" (
    "product_industry_id" UUID PRIMARY KEY,
    "product_id" UUID REFERENCES "products" ("product_id") DEFERRABLE INITIALLY DEFERRED,
    "industry_code" TEXT REFERENCES "industries" ("code") DEFERRABLE INITIALLY DEFERRED
);
CREATE TABLE IF NOT EXISTS "fabric_colors" (
    "color_id" UUID PRIMARY KEY,
    "material_profile_id" UUID REFERENCES "material_profiles" ("material_profile_id") DEFERRABLE INITIALLY DEFERRED,
    "name" TEXT,
    "internal_code" TEXT,
    "supplier_code" TEXT,
    "hex" TEXT,
    "color_group" TEXT,
    "is_light" BOOLEAN,
    "status" TEXT
);
CREATE TABLE IF NOT EXISTS "product_material_colors" (
    "product_material_color_id" UUID PRIMARY KEY,
    "product_version_id" UUID REFERENCES "product_versions" ("product_version_id") DEFERRABLE INITIALLY DEFERRED,
    "material_profile_id" UUID,
    "color_id" UUID REFERENCES "fabric_colors" ("color_id") DEFERRABLE INITIALLY DEFERRED
);
CREATE TABLE IF NOT EXISTS "material_print_overrides" (
    "material_print_override_id" UUID PRIMARY KEY,
    "material_profile_id" UUID,
    "print_method_id" UUID REFERENCES "print_methods" ("print_method_id") DEFERRABLE INITIALLY DEFERRED,
    "allowed" BOOLEAN,
    "reason" TEXT
);
CREATE TABLE IF NOT EXISTS "size_charts" (
    "product_version_id" UUID PRIMARY KEY REFERENCES "product_versions" ("product_version_id") DEFERRABLE INITIALLY DEFERRED,
    "audience" TEXT,
    "unit" TEXT,
    "measurements_json" JSONB,
    "tolerance" TEXT
);
CREATE TABLE IF NOT EXISTS "products" (
    "product_id" UUID PRIMARY KEY,
    "sku" TEXT NOT NULL UNIQUE,
    "status" TEXT NOT NULL,
    "current_version" BIGINT NOT NULL,
    "created_at" TIMESTAMPTZ NOT NULL,
    "updated_at" TIMESTAMPTZ NOT NULL
);
CREATE TABLE IF NOT EXISTS "product_versions" (
    "product_version_id" UUID PRIMARY KEY,
    "product_id" UUID REFERENCES "products" ("product_id") DEFERRABLE INITIALLY DEFERRED,
    "version" BIGINT,
    "name" TEXT,
    "description" TEXT,
    "category" TEXT,
    "branch" TEXT,
    "sub_type" TEXT,
    "base_unit_price_vnd" BIGINT,
    "min_order_quantity" BIGINT,
    "max_units_per_order" BIGINT,
    "keywords" TEXT,
    "created_at" TIMESTAMPTZ,
    "subcategory_code" TEXT REFERENCES "catalog_categories" ("code") DEFERRABLE INITIALLY DEFERRED,
    "audience" TEXT,
    "collar_style" TEXT,
    "sleeve_style" TEXT
);
CREATE TABLE IF NOT EXISTS "product_sizes" (
    "product_size_id" UUID PRIMARY KEY,
    "product_version_id" UUID REFERENCES "product_versions" ("product_version_id") DEFERRABLE INITIALLY DEFERRED,
    "size_label" TEXT,
    "display_order" BIGINT
);
CREATE TABLE IF NOT EXISTS "product_colors" (
    "product_color_id" UUID PRIMARY KEY,
    "product_version_id" UUID REFERENCES "product_versions" ("product_version_id") DEFERRABLE INITIALLY DEFERRED,
    "color_label" TEXT,
    "display_order" BIGINT
);
CREATE TABLE IF NOT EXISTS "material_profiles" (
    "material_profile_id" UUID PRIMARY KEY,
    "material_label" TEXT,
    "durability" TEXT,
    "breathability" TEXT,
    "wash_durability" TEXT,
    "wrinkle_resistance" TEXT,
    "abrasion_resistance" TEXT,
    "stain_resistance" TEXT,
    "suited_occupations_json" JSONB,
    "suited_seasons_json" JSONB,
    "pros_json" JSONB,
    "cons_json" JSONB,
    "material_code" TEXT,
    "family" TEXT,
    "cotton_pct" BIGINT,
    "polyester_pct" BIGINT,
    "weave" TEXT,
    "gsm" BIGINT,
    "price_grade" TEXT,
    "score_breathability" BIGINT,
    "score_wash_durability" BIGINT,
    "score_wrinkle_resistance" BIGINT,
    "score_abrasion_resistance" BIGINT,
    "score_stretch" BIGINT,
    "score_shape_retention" BIGINT,
    "status" TEXT
);
CREATE TABLE IF NOT EXISTS "product_materials" (
    "product_material_id" UUID PRIMARY KEY,
    "product_version_id" UUID REFERENCES "product_versions" ("product_version_id") DEFERRABLE INITIALLY DEFERRED,
    "material_profile_id" UUID REFERENCES "material_profiles" ("material_profile_id") DEFERRABLE INITIALLY DEFERRED,
    "material_label_snapshot" TEXT,
    "option_surcharge_vnd" BIGINT
);
CREATE TABLE IF NOT EXISTS "print_methods" (
    "print_method_id" UUID PRIMARY KEY,
    "name" TEXT,
    "multicolor_support" BOOLEAN,
    "fine_detail_support" BOOLEAN,
    "notes" TEXT,
    "code" TEXT,
    "min_cotton_pct" BIGINT,
    "min_polyester_pct" BIGINT,
    "light_only" BOOLEAN,
    "max_colors" BIGINT,
    "gradient_support" BOOLEAN,
    "recommended_min_qty" BIGINT,
    "recommended_max_qty" BIGINT
);
CREATE TABLE IF NOT EXISTS "volume_pricing_tiers" (
    "tier_id" UUID PRIMARY KEY,
    "product_version_id" UUID REFERENCES "product_versions" ("product_version_id") DEFERRABLE INITIALLY DEFERRED,
    "quantity_from" BIGINT,
    "quantity_to" BIGINT,
    "unit_price_vnd" BIGINT
);
CREATE TABLE IF NOT EXISTS "product_options" (
    "product_option_id" UUID PRIMARY KEY,
    "product_version_id" UUID REFERENCES "product_versions" ("product_version_id") DEFERRABLE INITIALLY DEFERRED,
    "option_type" TEXT,
    "option_value" TEXT,
    "print_method_id" UUID REFERENCES "print_methods" ("print_method_id") DEFERRABLE INITIALLY DEFERRED,
    "option_surcharge_vnd" BIGINT
);
CREATE TABLE IF NOT EXISTS "print_areas" (
    "print_area_id" UUID PRIMARY KEY,
    "product_version_id" UUID REFERENCES "product_versions" ("product_version_id") DEFERRABLE INITIALLY DEFERRED,
    "size_label" TEXT,
    "side" TEXT,
    "width_mm" NUMERIC,
    "height_mm" NUMERIC,
    "origin_x_mm" NUMERIC,
    "origin_y_mm" NUMERIC
);
CREATE TABLE IF NOT EXISTS "product_images" (
    "product_image_id" UUID PRIMARY KEY,
    "product_version_id" UUID REFERENCES "product_versions" ("product_version_id") DEFERRABLE INITIALLY DEFERRED,
    "asset_id" UUID REFERENCES "assets" ("asset_id") DEFERRABLE INITIALLY DEFERRED,
    "display_order" BIGINT
);
CREATE TABLE IF NOT EXISTS "search_synonym_sets" (
    "synonym_set_id" UUID PRIMARY KEY,
    "version" BIGINT,
    "entries_json" JSONB,
    "updated_by_user_id" UUID,
    "updated_at" TIMESTAMPTZ
);
