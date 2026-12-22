# Data Model and Mockup Data: MFG-04 Module Data Model

## 1. Scope

This module index assigns data ownership for MFG-04 Product Catalog, synced with `supabase/migrations/` on 2026-12-22 (spec-sync step 6; spec sync 2 the same day, migrations up to `20261222242000_batch_foreign_keys.sql`). The full catalogue is `data/04-data-model.md`; this file lists the tables MFG-04 owns, their column types, the migrations that create and change them, and the foreign keys that cross the module boundary.

## 2. Owned entities

| Table | Kind | Specification entity | Canonical attributes and constraints |
|---|---|---|---|
| `catalog_account_conversations` | Business | ChatSession / ChatMessage | [`data/04-data-model.md`](04-data-model.md) |
| `catalog_categories` | Business | CatalogCategory | [`data/04-data-model.md`](04-data-model.md) |
| `compare_groups` | Business | CompareGroup | [`data/04-data-model.md`](04-data-model.md) |
| `fabric_colors` | Business | FabricColor | [`data/04-data-model.md`](04-data-model.md) |
| `industries` | Business | Industry | [`data/04-data-model.md`](04-data-model.md) |
| `material_print_overrides` | Business | MaterialPrintOverride | [`data/04-data-model.md`](04-data-model.md) |
| `material_profiles` | Business | MaterialProfile | [`data/04-data-model.md`](04-data-model.md) |
| `print_areas` | Business | PrintArea | [`data/04-data-model.md`](04-data-model.md) |
| `print_methods` | Business | PrintMethod | [`data/04-data-model.md`](04-data-model.md) |
| `print_shapes` | Business | PrintShape (no-print zone) | [`data/04-data-model.md`](04-data-model.md) |
| `product_colors` | Business | ProductColor | [`data/04-data-model.md`](04-data-model.md) |
| `product_english_copy` | Business | ProductEnglishCopy | [`data/04-data-model.md`](04-data-model.md) |
| `product_images` | Business | ProductImage | [`data/04-data-model.md`](04-data-model.md) |
| `product_industries` | Business | ProductIndustry | [`data/04-data-model.md`](04-data-model.md) |
| `product_material_colors` | Business | ProductMaterialColor | [`data/04-data-model.md`](04-data-model.md) |
| `product_materials` | Business | ProductMaterial | [`data/04-data-model.md`](04-data-model.md) |
| `product_options` | Business | ProductOption | [`data/04-data-model.md`](04-data-model.md) |
| `product_sizes` | Business | ProductSize | [`data/04-data-model.md`](04-data-model.md) |
| `product_variant_images` | Business | ProductVariantImage | [`data/04-data-model.md`](04-data-model.md) |
| `product_versions` | Business | ProductVersion | [`data/04-data-model.md`](04-data-model.md) |
| `products` | Business | Product | [`data/04-data-model.md`](04-data-model.md) |
| `size_charts` | Business | SizeChart | [`data/04-data-model.md`](04-data-model.md) |
| `subcategory_model_images` | Business | SubcategoryModelImage | [`data/04-data-model.md`](04-data-model.md) |
| `volume_pricing_tiers` | Business | VolumePricingTier | [`data/04-data-model.md`](04-data-model.md) |
| `catalog_conversations` | Legacy | ChatSession (legacy) | [`data/04-data-model.md`](04-data-model.md) |
| `catalog_ai_budgets` | Technical | — | [`data/04-data-model.md`](04-data-model.md) |
| `catalog_ai_leases` | Technical | — | [`data/04-data-model.md`](04-data-model.md) |
| `catalog_mutations` | Technical | — | [`data/04-data-model.md`](04-data-model.md) |

## 3. Attribute traceability

| Table | Persisted attributes (column type) | Trace source |
|---|---|---|
| `catalog_account_conversations` | `user_id uuid`, `selection uuid[]`, `exchanges jsonb`, `version integer`, `conversation_id uuid`, `updated_at timestamptz` | `20261216090127_catalog_account_conversations.sql`; `20261216091907_catalog_chat_threads.sql`; spec-MFG-04.md §6 ChatSession, ChatMessage; FR-026; BR-019 |
| `catalog_categories` | `code text`, `parent_code text`, `name_vi text`, `name_en text`, `sort_order integer`, `compare_group text`, `price_key text` | `20261123070424_mfg04_catalogue_restructure.sql`; spec-MFG-04.md §5.6.1; FR-027; BR-020; S52 |
| `compare_groups` | `code text`, `name_vi text`, `name_en text`, `criteria text[]`, `sort_order integer` | `20261123070424_mfg04_catalogue_restructure.sql`; spec-MFG-04.md §5.6.5 |
| `fabric_colors` | `color_id uuid`, `material_profile_id uuid`, `name text`, `internal_code text`, `supplier_code text`, `hex text`, `color_group text`, `is_light boolean`, `status text` | `20261123070424_mfg04_catalogue_restructure.sql`; spec-MFG-04.md §5.6.3 |
| `industries` | `code text`, `name_vi text`, `name_en text`, `sort_order integer` | `20261123070424_mfg04_catalogue_restructure.sql`; spec-MFG-04.md §5.6.1 |
| `material_print_overrides` | `material_profile_id uuid`, `print_method_id uuid`, `allowed boolean`, `reason text` | `20261123070424_mfg04_catalogue_restructure.sql`; spec-MFG-04.md §5.6.4 |
| `material_profiles` | `material_profile_id uuid`, `material_label text`, `durability text`, `breathability text`, `wash_durability text`, `wrinkle_resistance text`, `abrasion_resistance text`, `stain_resistance text`, `suited_occupations_json jsonb`, `suited_seasons_json jsonb`, `pros_json jsonb`, `cons_json jsonb`, `material_code text`, `family text`, `cotton_pct smallint`, `polyester_pct smallint`, `other_composition text`, `weave text`, `gsm smallint`, `price_grade text`, `score_breathability smallint`, `score_wash_durability smallint`, `score_wrinkle_resistance smallint`, `score_abrasion_resistance smallint`, `score_stretch smallint`, `score_shape_retention smallint`, `product_lines text[]`, `swatch_asset_id uuid`, `status text`, `english jsonb` | `20261028080332_catalog_options.sql`; `20261123070424_mfg04_catalogue_restructure.sql`; `20261222055118_catalog_english_content.sql`; spec-MFG-04.md §6 MaterialProfile |
| `print_areas` | `print_area_id uuid`, `product_version_id uuid`, `size_label text`, `side text`, `width_mm numeric`, `height_mm numeric`, `origin_x_mm numeric`, `origin_y_mm numeric` | `20261028080332_catalog_options.sql`; S19; S20; spec-MFG-04.md BR-007 |
| `print_methods` | `print_method_id uuid`, `name text`, `multicolor_support boolean`, `fine_detail_support boolean`, `notes text`, `compatible_materials_json jsonb`, `incompatible_materials_json jsonb`, `code text`, `min_cotton_pct smallint`, `min_polyester_pct smallint`, `light_only boolean`, `max_colors smallint`, `gradient_support boolean`, `recommended_min_qty integer`, `recommended_max_qty integer` | `20261028080332_catalog_options.sql` (+2 later); spec-MFG-04.md §6 PrintMethod; §5.6.4 |
| `print_shapes` | `print_shape_id uuid`, `product_version_id uuid`, `side text`, `mode text`, `label text`, `points jsonb`, `display_order integer` | `20261207070331_mfg05_print_shapes.sql`; spec-MFG-04.md BR-007; spec-MFG-05.md FR-022, BR-013; S19 |
| `product_colors` | `product_color_id uuid`, `product_version_id uuid`, `color_label text`, `display_order integer` | `20261028080332_catalog_options.sql`; spec-MFG-04.md §6 Product.available_colors |
| `product_english_copy` | `product_version_id uuid`, `copy jsonb` | `20261222055118_catalog_english_content.sql`; `20261222231000_print_area_to_hem.sql` (copied to the new versions); spec-MFG-04.md BR-021; FR-006 |
| `product_images` | `product_image_id uuid`, `product_version_id uuid`, `asset_id uuid`, `display_order integer` | `20261028080332_catalog_options.sql`; spec-MFG-04.md BR-003/004 |
| `product_industries` | `product_id uuid`, `industry_code text` | `20261123070424_mfg04_catalogue_restructure.sql`; spec-MFG-04.md §5.6.1 |
| `product_material_colors` | `product_version_id uuid`, `material_profile_id uuid`, `color_id uuid` | `20261123070424_mfg04_catalogue_restructure.sql`; spec-MFG-04.md §5.6.3 |
| `product_materials` | `product_material_id uuid`, `product_version_id uuid`, `material_profile_id uuid`, `material_label_snapshot text`, `option_surcharge_vnd bigint` | `20261028080332_catalog_options.sql`; spec-MFG-04.md §6 Product; §5.5 |
| `product_options` | `product_option_id uuid`, `product_version_id uuid`, `option_type text`, `option_value text`, `print_method_id uuid`, `option_surcharge_vnd bigint` | `20261028080332_catalog_options.sql`; spec-MFG-04.md §6 Product.options; S19 |
| `product_sizes` | `product_size_id uuid`, `product_version_id uuid`, `size_label text`, `display_order integer` | `20261028080332_catalog_options.sql`; S17 §3; spec-MFG-04.md BR-003 |
| `product_variant_images` | `product_id uuid`, `material_profile_id uuid`, `color_name text`, `asset_id uuid`, `generated boolean`, `side text`, `print_frame jsonb` | `20261123085944_mfg04_variant_images.sql` (+2 later); spec-MFG-04.md §5.6.3; S15; S20 |
| `product_versions` | `product_version_id uuid`, `product_id uuid`, `version integer`, `name text`, `description text`, `category text`, `branch text`, `sub_type text`, `base_unit_price_vnd bigint`, `min_order_quantity integer`, `max_units_per_order integer`, `keywords text`, `created_at timestamptz`, `merge_enabled boolean`, `small_order_max_quantity integer`, `production_type_key text`, `subcategory_code text`, `audience text`, `collar_style text`, `sleeve_style text`, `individual_min_quantity integer`, `unit_cost_vnd bigint` | `20261028075613_catalog_identity_foundation.sql` (+4 later); spec-MFG-04.md §6 ProductVersion; §5.6.2; BR-002/006/018 |
| `products` | `product_id uuid`, `sku text`, `status text`, `current_version integer`, `created_at timestamptz`, `updated_at timestamptz`, `ever_published boolean` | `20261028075613_catalog_identity_foundation.sql`; `20261028154530_catalog_management.sql`; spec-MFG-04.md §6 Product; BR-001/005 |
| `size_charts` | `product_version_id uuid`, `audience text`, `unit text`, `measurements_json jsonb`, `tolerance text` | `20261123070424_mfg04_catalogue_restructure.sql`; spec-MFG-04.md §5.6.3 |
| `subcategory_model_images` | `subcategory_code text`, `asset_id uuid`, `label text`, `sort_order integer`, `color_name text`, `print_frame jsonb`, `side text` | `20261124081452_mfg04_subcategory_model_images.sql` (+2 later); spec-MFG-05.md FR-016; S23 |
| `volume_pricing_tiers` | `tier_id uuid`, `product_version_id uuid`, `quantity_from integer`, `quantity_to integer`, `unit_price_vnd bigint` | `20261028080332_catalog_options.sql`; spec-MFG-04.md FR-006; BR-008; §5.6.2 |
| `catalog_conversations` | `session_id uuid`, `selection uuid[]`, `exchanges jsonb`, `version integer`, `expires_at timestamptz` | `20261028160127_catalog_copilot_storage.sql`; spec-MFG-04.md §5.5 |
| `catalog_ai_budgets` | `endpoint_hash text`, `used integer` | `20261028170336_catalog_ai_budget.sql`; spec-MFG-04.md §5.5 |
| `catalog_ai_leases` | `request_id uuid`, `endpoint_hash text`, `expires_at timestamptz` | `20261028170336_catalog_ai_budget.sql`; spec-MFG-04.md §5.5 |
| `catalog_mutations` | `actor_id uuid`, `key uuid`, `payload jsonb`, `result jsonb`, `created_at timestamptz` | `20261028154530_catalog_management.sql`; spec-MFG-04.md FR-006/008 |

## 4. Relationships and cross-module references

| Referencing table and field | Referenced table and field | Check |
|---|---|---|
| `analytics_journeys.product_id` | `products.product_id` | Foreign key in `supabase/migrations/20261110084215_mfg11_journey_attribution.sql`. |
| `analytics_product_entries.product_id` | `products.product_id` | Foreign key in `supabase/migrations/20261110011320_mfg11_product_entries.sql`. |
| `batches.product_id` | `products.product_id` | Foreign key in `supabase/migrations/20261218090000_batch_production.sql`. |
| `batches.material_profile_id` | `material_profiles.material_profile_id` | Foreign key in `supabase/migrations/20261222242000_batch_foreign_keys.sql`. |
| `catalog_account_conversations.user_id` | `users.user_id` | Foreign key in `supabase/migrations/20261216090127_catalog_account_conversations.sql`. |
| `catalog_ai_leases.endpoint_hash` | `catalog_ai_budgets.endpoint_hash` | Foreign key in `supabase/migrations/20261028170336_catalog_ai_budget.sql`. |
| `catalog_categories.parent_code` | `catalog_categories.code` | Foreign key in `supabase/migrations/20261123070424_mfg04_catalogue_restructure.sql`. |
| `catalog_categories.compare_group` | `compare_groups.code` | Foreign key in `supabase/migrations/20261123070424_mfg04_catalogue_restructure.sql`. |
| `catalog_conversations.session_id` | `sessions.session_id` | Foreign key in `supabase/migrations/20261028160127_catalog_copilot_storage.sql`. |
| `catalog_mutations.actor_id` | `users.user_id` | Foreign key in `supabase/migrations/20261028154530_catalog_management.sql`. |
| `design_requests.product_id` | `products.product_id` | Foreign key in `supabase/migrations/20261031092540_design_request_submission.sql`. |
| `design_requests.product_version_id` | `product_versions.product_version_id` | Foreign key in `supabase/migrations/20261031092540_design_request_submission.sql`. |
| `design_versions.product_version_id` | `product_versions.product_version_id` | Foreign key in `supabase/migrations/20261031080509_design_self_save.sql`. |
| `designs.product_id` | `products.product_id` | Foreign key in `supabase/migrations/20261031080509_design_self_save.sql`. |
| `fabric_colors.material_profile_id` | `material_profiles.material_profile_id` | Foreign key in `supabase/migrations/20261123070424_mfg04_catalogue_restructure.sql`. |
| `material_print_overrides.material_profile_id` | `material_profiles.material_profile_id` | Foreign key in `supabase/migrations/20261123070424_mfg04_catalogue_restructure.sql`. |
| `material_print_overrides.print_method_id` | `print_methods.print_method_id` | Foreign key in `supabase/migrations/20261123070424_mfg04_catalogue_restructure.sql`. |
| `material_profiles.swatch_asset_id` | `assets.asset_id` | Foreign key in `supabase/migrations/20261123070424_mfg04_catalogue_restructure.sql`. |
| `order_quotes.product_version_id` | `product_versions.product_version_id` | Foreign key in `supabase/migrations/20261107010437_mfg06_server_quotes.sql`. |
| `orders.product_version_id` | `product_versions.product_version_id` | Foreign key in `supabase/migrations/20261107005429_mfg06_order_payment_core.sql`. |
| `print_areas.product_version_id` | `product_versions.product_version_id` | Foreign key in `supabase/migrations/20261028080332_catalog_options.sql`. |
| `print_shapes.product_version_id` | `product_versions.product_version_id` | Foreign key in `supabase/migrations/20261207070331_mfg05_print_shapes.sql`. |
| `product_colors.product_version_id` | `product_versions.product_version_id` | Foreign key in `supabase/migrations/20261028080332_catalog_options.sql`. |
| `product_english_copy.product_version_id` | `product_versions.product_version_id` | Foreign key in `supabase/migrations/20261222055118_catalog_english_content.sql`. |
| `product_images.product_version_id` | `product_versions.product_version_id` | Foreign key in `supabase/migrations/20261028080332_catalog_options.sql`. |
| `product_images.asset_id` | `assets.asset_id` | Foreign key in `supabase/migrations/20261028080332_catalog_options.sql`. |
| `product_industries.product_id` | `products.product_id` | Foreign key in `supabase/migrations/20261123070424_mfg04_catalogue_restructure.sql`. |
| `product_industries.industry_code` | `industries.code` | Foreign key in `supabase/migrations/20261123070424_mfg04_catalogue_restructure.sql`. |
| `product_material_colors.product_version_id` | `product_versions.product_version_id` | Foreign key in `supabase/migrations/20261123070424_mfg04_catalogue_restructure.sql`. |
| `product_material_colors.material_profile_id` | `material_profiles.material_profile_id` | Foreign key in `supabase/migrations/20261123070424_mfg04_catalogue_restructure.sql`. |
| `product_material_colors.color_id` | `fabric_colors.color_id` | Foreign key in `supabase/migrations/20261123070424_mfg04_catalogue_restructure.sql`. |
| `product_materials.product_version_id` | `product_versions.product_version_id` | Foreign key in `supabase/migrations/20261028080332_catalog_options.sql`. |
| `product_materials.material_profile_id` | `material_profiles.material_profile_id` | Foreign key in `supabase/migrations/20261028080332_catalog_options.sql`. |
| `product_mockup_templates.product_version_id` | `product_versions.product_version_id` | Foreign key in `supabase/migrations/20261028163927_catalog_calibrated_templates.sql`. |
| `product_options.product_version_id` | `product_versions.product_version_id` | Foreign key in `supabase/migrations/20261028080332_catalog_options.sql`. |
| `product_options.print_method_id` | `print_methods.print_method_id` | Foreign key in `supabase/migrations/20261028080332_catalog_options.sql`. |
| `product_sizes.product_version_id` | `product_versions.product_version_id` | Foreign key in `supabase/migrations/20261028080332_catalog_options.sql`. |
| `product_variant_images.product_id` | `products.product_id` | Foreign key in `supabase/migrations/20261123085944_mfg04_variant_images.sql`. |
| `product_variant_images.material_profile_id` | `material_profiles.material_profile_id` | Foreign key in `supabase/migrations/20261123085944_mfg04_variant_images.sql`. |
| `product_variant_images.asset_id` | `assets.asset_id` | Foreign key in `supabase/migrations/20261123085944_mfg04_variant_images.sql`. |
| `product_versions.product_id` | `products.product_id` | Foreign key in `supabase/migrations/20261028075613_catalog_identity_foundation.sql`. |
| `product_versions.subcategory_code` | `catalog_categories.code` | Foreign key in `supabase/migrations/20261123070424_mfg04_catalogue_restructure.sql`. |
| `production_capacity_profiles.material_profile_id` | `material_profiles.material_profile_id` | Foreign key in `supabase/migrations/20261110132735_mfg10_r7_flexibility_capacity.sql`. |
| `quote_requests.product_version_id` | `product_versions.product_version_id` | Foreign key in `supabase/migrations/20261222120000_dony_quote_requests.sql`. |
| `size_charts.product_version_id` | `product_versions.product_version_id` | Foreign key in `supabase/migrations/20261123070424_mfg04_catalogue_restructure.sql`. |
| `subcategory_model_images.subcategory_code` | `catalog_categories.code` | Foreign key in `supabase/migrations/20261124081452_mfg04_subcategory_model_images.sql`. |
| `subcategory_model_images.asset_id` | `assets.asset_id` | Foreign key in `supabase/migrations/20261124081452_mfg04_subcategory_model_images.sql`. |
| `volume_pricing_tiers.product_version_id` | `product_versions.product_version_id` | Foreign key in `supabase/migrations/20261028080332_catalog_options.sql`. |

## 5. Diagram check

The canonical Mermaid ERD is `data/03-erd.mmd`; `data/04-data-model.md` embeds a verbatim copy. This module's business tables appear as entities: `CATALOG_ACCOUNT_CONVERSATIONS`, `CATALOG_CATEGORIES`, `COMPARE_GROUPS`, `FABRIC_COLORS`, `INDUSTRIES`, `MATERIAL_PRINT_OVERRIDES`, `MATERIAL_PROFILES`, `PRINT_AREAS`, `PRINT_METHODS`, `PRINT_SHAPES`, `PRODUCT_COLORS`, `PRODUCT_ENGLISH_COPY`, `PRODUCT_IMAGES`, `PRODUCT_INDUSTRIES`, `PRODUCT_MATERIAL_COLORS`, `PRODUCT_MATERIALS`, `PRODUCT_OPTIONS`, `PRODUCT_SIZES`, `PRODUCT_VARIANT_IMAGES`, `PRODUCT_VERSIONS`, `PRODUCTS`, `SIZE_CHARTS`, `SUBCATEGORY_MODEL_IMAGES`, `VOLUME_PRICING_TIERS`. Left out of the ERD as legacy or technical tables: `catalog_conversations`, `catalog_ai_budgets`, `catalog_ai_leases`, `catalog_mutations`. Who-did-it foreign keys and extra file links are listed in section 4 but not drawn. The ERD was checked with Mermaid 11.17.2 on 2026-12-22.

## 6. Normalization and rule enforcement

Deliberate snapshots, JSON columns and asset-ID arrays are recorded in `data/04-data-model.md` section **Normalization check and deliberate exceptions**; the enforcement point for each business rule is in its **Business-rule enforcement map**. This module adds no second owner or duplicate business fact.

## 7. Schema and seed evidence

The authoritative schema is `supabase/migrations/` (schema `app_private`). The seed in `data/seed/` and the SQLite validation schema in `data/schema/` still follow the 2026-11 logical model and were not regenerated in spec sync (C-19 in `docs/build/spec-sync.md`).

| Table | Seed CSV in `data/seed/` |
|---|---|
| `catalog_account_conversations` | None yet (C-19). |
| `catalog_categories` | `14_catalog_categories.csv` |
| `compare_groups` | `03_compare_groups.csv` |
| `fabric_colors` | `18_fabric_colors.csv` |
| `industries` | `05_industries.csv` |
| `material_print_overrides` | `19_material_print_overrides.csv` |
| `material_profiles` | `06_material_profiles.csv` |
| `print_areas` | `35_print_areas.csv` |
| `print_methods` | `08_print_methods.csv` |
| `print_shapes` | None yet (C-19). |
| `product_colors` | `36_product_colors.csv` |
| `product_english_copy` | None yet (C-19). |
| `product_images` | `37_product_images.csv` |
| `product_industries` | `23_product_industries.csv` |
| `product_material_colors` | `38_product_material_colors.csv` |
| `product_materials` | `39_product_materials.csv` |
| `product_options` | `41_product_options.csv` |
| `product_sizes` | `42_product_sizes.csv` |
| `product_variant_images` | None yet (C-19). |
| `product_versions` | `30_product_versions.csv` |
| `products` | `09_products.csv` |
| `size_charts` | `44_size_charts.csv` |
| `subcategory_model_images` | None yet (C-19). |
| `volume_pricing_tiers` | `45_volume_pricing_tiers.csv` |
| `catalog_conversations` | None yet (C-19). |
| `catalog_ai_budgets` | Not seeded (technical table). |
| `catalog_ai_leases` | Not seeded (technical table). |
| `catalog_mutations` | Not seeded (technical table). |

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
