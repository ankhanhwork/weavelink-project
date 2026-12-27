---
artifact: Logical Data Model
step: S4
generated: 2026-12-22
synced: spec-sync step 6 (code is the reference); analytics_conversations added 2026-12-22; spec sync 2 on 2026-12-22 (Claude, for Long): 20 migrations up to 20261222242000_batch_foreign_keys.sql; design-tool sync (team) added 20261222233000_vector_logo.sql (columns only); spec sync 3 added 20261222250000_order_sleeve_images.sql (columns only) and 20261222252000_public_company_email.sql (function only)
sources: supabase/migrations/ (209 files, 20261028045834_identity_session_foundation.sql to 20261222253000_order_owner_answers.sql); docs/prd.md; docs/spec/README.md; docs/spec/specs/spec-MFG-01.md through spec-MFG-12.md; data/01-entity-dictionary.md; data/03-erd.mmd
---

# WeaveLink Logical Data Model

The model lists every table in schema `app_private` after replaying `supabase/migrations/` in order; the migrations are the reference and the specification gives the business meaning. Table names are the physical names; the Purpose column gives the specification entity name. Attribute lists record column names, optionality (`?`) and the value sets or ranges from `CHECK` constraints (`{...}` = allowed values, `[x..y]` = range). Each table is marked as business (no prefix), **Legacy** (kept for older records, no new rows) or **Technical** (limits, idempotency, events, sessions). The ERD shows business tables only.

## Tables

### Identity and access

| Table | Purpose | Attributes (field names; `?` = optional) | Keys and constraints | Citation |
|---|---|---|---|---|
| `notifications` | In-app inbox item for one recipient (both portals); the only business emails are order placed and delivery verified, sent outside this record (owner decision 2026-12-22). Entity: Notification. | `notification_id`; `recipient_user_id`; `source_event_id`; `type`; `title`; `body`; `target_route?`; `email_delivery_state`; `created_at`; `read_at?` | PK `notification_id`; FK `recipient_user_id`→`users`; FK `source_event_id`→`outbox_events`; unique `(source_event_id,recipient_user_id)`; One row per source event and recipient; `email_delivery_state` is stored, but the two order emails do not use it. | `20261031092540_design_request_submission.sql`; spec-MFG-01.md §6 Notification; S13 |
| `users` | Customer or employee identity linked to the Supabase Auth user; password held by Supabase Auth. Entity: User. | `user_id`; `email`; `full_name`; `password_hash?`; `customer_capability`; `verified_at?`; `active`; `closed_at?`; `anonymized_at?`; `version` [>0]; `created_at`; `updated_at`; `auth_user_id?`; `pending_email?`; `pending_email_session?`; `pending_email_version?`; `pending_email_expires_at?`; `invited_at?` | PK `user_id`; FK `auth_user_id`→`auth.users`; unique `(email)`; unique `(auth_user_id)`; Email normalized lower-case; `auth_user_id` links the Supabase Auth user, which holds the password; `pending_email*` is used only for a staff email change; `invited_at` marks a Customer account that Sales Admin created with "+ Add lead" (no password; unactivated until the person follows the emailed link and sets a password, then `verified_at` is set); closing revokes access without deleting commercial history. | `20261028045834_identity_session_foundation.sql` (+3 later, `invited_at` in `20261222160000_lead_account_invite.sql`); spec-MFG-01.md §6 User; spec-MFG-02.md §6 User |
| `email_delivery_attempts` | Technical. Retry lease for the early verification-email worker; Supabase Auth now sends account email. | `outbox_event_id`; `attempt_count` [1..4]; `next_attempt_at`; `lease_id?`; `lease_until?` | PK `outbox_event_id`; FK `outbox_event_id`→`outbox_events` | `20261028083736_verification_delivery_worker.sql`; spec-MFG-01.md §5.1 FR-003 |
| `login_limits` | Technical. Login attempt counter per account/IP bucket (5 per 15 minutes). | `bucket_key`; `window_started_at`; `attempt_count` [0..5] | PK `bucket_key` | `20261028060522_login_request_limits.sql`; spec-MFG-01.md §5.2 BR-009 |
| `one_time_tokens` | Technical. Early hashed verification/reset/email-change token store; verification codes are now issued by Supabase Auth. Entity: OneTimeToken. | `token_id`; `user_id`; `purpose` {EmailVerification,PasswordReset,EmailChange,StaffInvitation}; `portal?` {Customer,Staff}; `token_hash`; `expires_at`; `consumed_at?`; `created_at` | PK `token_id`; FK `user_id`→`users`; unique `(token_hash)`; unique `(user_id,purpose,COALESCE(portal, ''))` where `consumed_at IS NULL`; One unconsumed token per user, purpose and portal; EmailVerification is Customer-only. | `20261028071308_verification_outbox_foundation.sql`; spec-MFG-01.md §6 OneTimeToken |
| `outbox_events` | Technical. Post-commit event written by the owning module; the source of every notification row. Entity: OutboxEvent. | `outbox_event_id`; `source_module`; `source_entity_type`; `source_entity_id`; `event_type`; `payload_json`; `delivery_state` {Pending,Delivered,Failed}; `created_at`; `delivered_at?` | PK `outbox_event_id`; unique `(source_module,source_entity_type,source_entity_id,event_type)`; Payload ≤4096 bytes; one event per source module, entity and event type; Delivered ⇔ `delivered_at`. | `20261028071308_verification_outbox_foundation.sql`; spec-MFG-01.md §6 Notification; spec-MFG-07.md §6 |
| `password_recovery_requests` | Technical. Hashed portal-bound password-reset request, one per user. Entity: OneTimeToken. | `user_id`; `portal` {Customer,Staff}; `link_hash`; `expires_at`; `consumed_at?` | PK `user_id`; FK `user_id`→`users` | `20261125054955_bind_recovery_to_portal.sql`; spec-MFG-01.md §6 OneTimeToken; FR-009 |
| `registration_limits` | Technical. Registration counter per hashed IP (10 per hour). | `ip_hash`; `window_started_at`; `request_count` [0..10] | PK `ip_hash` | `20261028084021_registration_limits.sql`; spec-MFG-01.md §5.2 BR-009 |
| `sessions` | Technical. Server session record with hashed token, idle and absolute expiry; revoked after sensitive changes. Entity: Session. | `session_id`; `user_id`; `token_hash`; `idle_expires_at`; `absolute_expires_at`; `revoked_at?`; `created_at` | PK `session_id`; FK `user_id`→`users`; unique `(token_hash)`; Raw token never stored; idle expiry before absolute expiry, absolute ≤24 hours after creation. | `20261028045834_identity_session_foundation.sql`; spec-MFG-01.md §6 Session; BR-004 |
| `verification_limits` | Technical. Verification and recovery email counter per email/IP bucket (3 per hour). | `bucket_key`; `window_started_at`; `request_count` [0..3] | PK `bucket_key` | `20261028071514_customer_verification_operations.sql`; spec-MFG-01.md §5.2 BR-009 |
| `staff_accounts` | Dony employee lifecycle and role set linked one-to-one to a User. Entity: StaffAccount. | `staff_account_id`; `user_id`; `role` {Sales,SalesAdmin,SystemAdmin}; `status` {Invited,Active,Suspended,Deleted}; `invited_at?`; `activated_at?`; `deleted_at?`; `version` [>0]; `roles` | PK `staff_account_id`; FK `user_id`→`users`; unique `(user_id)`; `roles` holds 1–3 distinct roles in canonical order and `role` is the first one; Deleted is terminal; the last active System Admin is protected by the staff functions. | `20261028045834_identity_session_foundation.sql`; `20261125071132_staff_role_sets.sql`; spec-MFG-03.md §6 StaffAccount; spec-MFG-01.md §6 |
| `staff_invitations` | Single-use 24-hour employee invitation accepted on `/staff/invitation`. Entity: StaffInvitation. | `invitation_id`; `staff_account_id`; `email_snapshot`; `role_snapshot` {Sales,SalesAdmin,SystemAdmin}; `token_hash`; `created_at`; `expires_at`; `accepted_at?`; `delivery_status` {Pending,Delivered,Failed}; `version` [>0]; `roles_snapshot` | PK `invitation_id`; FK `staff_account_id`→`staff_accounts`; unique `(token_hash)`; 24 hours, single-use; a new invitation or a role change replaces the previous token; `roles_snapshot` follows the same rule as `staff_accounts.roles`. | `20261111100100_mfg03_staff_accounts.sql`; `20261125071132_staff_role_sets.sql`; spec-MFG-03.md §6 StaffInvitation |
| `staff_admin_commands` | Technical. Idempotency record for staff-administration commands. | `actor_id`; `command_key`; `payload_hash`; `result`; `created_at` | PK `actor_id,command_key`; FK `actor_id`→`users` | `20261111100100_mfg03_staff_accounts.sql`; spec-MFG-03.md §5.1 FR-004 |

### Catalogue and assets

| Table | Purpose | Attributes (field names; `?` = optional) | Keys and constraints | Citation |
|---|---|---|---|---|
| `assets` | Private scanned file metadata and storage key owned by a User or Dony. Entity: Asset. | `asset_id`; `owner_user_id?`; `ownership` {User,Dony}; `mime_type` {PNG,JPEG,WebP,PDF,SVG}; `scan_status`; `storage_key`; `size_bytes` [>0]; `created_at`; `vector_asset_id?` | PK `asset_id`; FK `owner_user_id`→`users`; FK `vector_asset_id`→`assets`; Owner required when ownership is User; `vector_asset_id` links a PNG to the SVG it was made from. | `20261028080332_catalog_options.sql`; `20261222233000_vector_logo.sql`; spec-MFG-04.md §6 Asset; spec-MFG-05.md BR-005 |
| `catalog_account_conversations` | Dony AI conversation of a signed-in Customer; `exchanges` holds the messages. Entity: ChatSession / ChatMessage. | `user_id`; `selection`; `exchanges`; `version` [>0]; `conversation_id`; `updated_at` | PK `user_id,conversation_id`; FK `user_id`→`users`; Several conversations per Customer; deleted with the user (`on delete cascade`). | `20261216090127_catalog_account_conversations.sql`; `20261216091907_catalog_chat_threads.sql`; spec-MFG-04.md §6 ChatSession, ChatMessage; FR-026; BR-019 |
| `catalog_categories` | Two-level category tree; a sub-category has one compare group and price key. Entity: CatalogCategory. | `code`; `parent_code?`; `name_vi`; `name_en`; `sort_order`; `compare_group?`; `price_key?` {tee,shirt,jacket,ppe_top,ppe_set,trousers,headwear} | PK `code`; FK `parent_code`→`catalog_categories`; FK `compare_group`→`compare_groups`; Level-1 rows have no compare group; a sub-category has exactly one; codes are fixed and never deleted. | `20261123070424_mfg04_catalogue_restructure.sql`; spec-MFG-04.md §5.6.1; FR-027; BR-020; S52 |
| `compare_groups` | Group of interchangeable sub-categories compared together by Dony AI. Entity: CompareGroup. | `code`; `name_vi`; `name_en`; `criteria`; `sort_order` | PK `code` | `20261123070424_mfg04_catalogue_restructure.sql`; spec-MFG-04.md §5.6.5 |
| `fabric_colors` | Colour in one material's colour library. Entity: FabricColor. | `color_id`; `material_profile_id`; `name` [length 1..40]; `internal_code`; `supplier_code?`; `hex`; `color_group` {neutral,blue,red,yellow_orange,green,purple,pink,pastel,neon}; `is_light`; `status` {active,inactive,seasonal,needs_confirmation} | PK `color_id`; FK `material_profile_id`→`material_profiles`; unique `(material_profile_id,name)`; unique `(material_profile_id,internal_code)` | `20261123070424_mfg04_catalogue_restructure.sql`; spec-MFG-04.md §5.6.3 |
| `industries` | Industry/use label used as filter and collection. Entity: Industry. | `code`; `name_vi`; `name_en`; `sort_order` | PK `code` | `20261123070424_mfg04_catalogue_restructure.sql`; spec-MFG-04.md §5.6.1 |
| `material_print_overrides` | Per-material exception to the print composition rules. Entity: MaterialPrintOverride. | `material_profile_id`; `print_method_id`; `allowed`; `reason` [length 1..300] | PK `material_profile_id,print_method_id`; FK `material_profile_id`→`material_profiles`; FK `print_method_id`→`print_methods` | `20261123070424_mfg04_catalogue_restructure.sql`; spec-MFG-04.md §5.6.4 |
| `material_profiles` | Technical fabric profile keyed by material label and code, used by Dony AI and print rules. Entity: MaterialProfile. | `material_profile_id`; `material_label`; `durability?`; `breathability?`; `wash_durability?`; `wrinkle_resistance?`; `abrasion_resistance?`; `stain_resistance?`; `suited_occupations_json?`; `suited_seasons_json?`; `pros_json?`; `cons_json?`; `material_code?`; `family?`; `cotton_pct?` [0..100]; `polyester_pct?` [0..100]; `other_composition?`; `weave?`; `gsm?` [60..600]; `price_grade?` {basic,standard,premium}; `score_breathability?` [1..5]; `score_wash_durability?` [1..5]; `score_wrinkle_resistance?` [1..5]; `score_abrasion_resistance?` [1..5]; `score_stretch?` [1..5]; `score_shape_retention?` [1..5]; `product_lines`; `swatch_asset_id?`; `status` {active,needs_confirmation,inactive}; `english` | PK `material_profile_id`; FK `swatch_asset_id`→`assets`; unique `(material_label)`; unique `(material_code)`; Cotton plus polyester ≤100%; `english` (JSON, default empty) holds the English label, weave, pros and cons shown on the English storefront. | `20261028080332_catalog_options.sql`; `20261123070424_mfg04_catalogue_restructure.sql`; `20261222055118_catalog_english_content.sql`; spec-MFG-04.md §6 MaterialProfile |
| `print_areas` | Printable rectangle per ProductVersion, size and side. Entity: PrintArea. | `print_area_id`; `product_version_id`; `size_label`; `side` {Front,Back}; `width_mm` [>0]; `height_mm` [>0]; `origin_x_mm`; `origin_y_mm` | PK `print_area_id`; FK `product_version_id`→`product_versions`; unique `(product_version_id,size_label,side)` | `20261028080332_catalog_options.sql`; S19; S20; spec-MFG-04.md BR-007 |
| `print_methods` | Print capability and composition limits. Entity: PrintMethod. | `print_method_id`; `name`; `multicolor_support`; `fine_detail_support`; `notes?`; `compatible_materials_json?`; `incompatible_materials_json?`; `code?`; `min_cotton_pct?` [0..100]; `min_polyester_pct?` [0..100]; `light_only`; `max_colors?` [>0]; `gradient_support`; `recommended_min_qty?` [>0]; `recommended_max_qty?` | PK `print_method_id`; unique `(name)`; unique `(code)` | `20261028080332_catalog_options.sql` (+2 later); spec-MFG-04.md §6 PrintMethod; §5.6.4 |
| `print_shapes` | Allowed or blocked polygon on a ProductVersion side; `block` shapes are the no-print zones. Entity: PrintShape (no-print zone). | `print_shape_id`; `product_version_id`; `side` {Front,Back}; `mode` {allow,block}; `label` [length ≤60]; `points`; `display_order` [>=0] | PK `print_shape_id`; FK `product_version_id`→`product_versions`; unique `(product_version_id,side,display_order)`; 3–200 points per polygon; `mode` block is a no-print zone; an `allow` row labelled "Print boundary" is the garment outline (BR-016), other `allow` rows are kept for older versions and unused. | `20261207070331_mfg05_print_shapes.sql`; spec-MFG-04.md BR-007; spec-MFG-05.md FR-022, BR-013; S19 |
| `product_colors` | Supported colour label of a ProductVersion. Entity: ProductColor. | `product_color_id`; `product_version_id`; `color_label`; `display_order` [>=0] | PK `product_color_id`; FK `product_version_id`→`product_versions`; unique `(product_version_id,color_label)` | `20261028080332_catalog_options.sql`; spec-MFG-04.md §6 Product.available_colors |
| `product_english_copy` | English display copy of a ProductVersion (name, description, keywords, sub-type, collar and sleeve style), shown when the storefront is in English. Entity: ProductEnglishCopy. | `product_version_id`; `copy` [JSON object] | PK `product_version_id`; FK `product_version_id`→`product_versions` (`on delete cascade`); At most one copy per version; a new catalogue version copies it forward; the Vietnamese fields on `product_versions` stay the source of the product content. | `20261222055118_catalog_english_content.sql`; `20261222231000_print_area_to_hem.sql`; spec-MFG-04.md BR-021; FR-006 |
| `product_images` | Ordered catalogue image of a ProductVersion. Entity: ProductImage. | `product_image_id`; `product_version_id`; `asset_id`; `display_order` [>=0] | PK `product_image_id`; FK `product_version_id`→`product_versions`; FK `asset_id`→`assets`; unique `(product_version_id,display_order)` | `20261028080332_catalog_options.sql`; spec-MFG-04.md BR-003/004 |
| `product_industries` | Industry a Product suits. Entity: ProductIndustry. | `product_id`; `industry_code` | PK `product_id,industry_code`; FK `product_id`→`products`; FK `industry_code`→`industries` | `20261123070424_mfg04_catalogue_restructure.sql`; spec-MFG-04.md §5.6.1 |
| `product_material_colors` | Colour a ProductVersion offers for one of its materials. Entity: ProductMaterialColor. | `product_version_id`; `material_profile_id`; `color_id` | PK `product_version_id,material_profile_id,color_id`; FK `product_version_id`→`product_versions`; FK `material_profile_id`→`material_profiles`; FK `color_id`→`fabric_colors` | `20261123070424_mfg04_catalogue_restructure.sql`; spec-MFG-04.md §5.6.3 |
| `product_materials` | Material option of a ProductVersion linked to a MaterialProfile, with surcharge. Entity: ProductMaterial. | `product_material_id`; `product_version_id`; `material_profile_id`; `material_label_snapshot`; `option_surcharge_vnd` [>=0] | PK `product_material_id`; FK `product_version_id`→`product_versions`; FK `material_profile_id`→`material_profiles`; unique `(product_version_id,material_profile_id)` | `20261028080332_catalog_options.sql`; spec-MFG-04.md §6 Product; §5.5 |
| `product_options` | Material, print method, print side or add-on option of a ProductVersion with surcharge. Entity: ProductOption. | `product_option_id`; `product_version_id`; `option_type` {Material,PrintMethod,PrintSide,Addon}; `option_value`; `print_method_id?`; `option_surcharge_vnd` [>=0] | PK `product_option_id`; FK `product_version_id`→`product_versions`; FK `print_method_id`→`print_methods`; unique `(product_version_id,option_type,option_value,print_method_id)`; One option per version, type, value and print method (`unique nulls not distinct`). | `20261028080332_catalog_options.sql`; spec-MFG-04.md §6 Product.options; S19 |
| `product_sizes` | Supported size of a ProductVersion. Entity: ProductSize. | `product_size_id`; `product_version_id`; `size_label`; `display_order` [>=0] | PK `product_size_id`; FK `product_version_id`→`product_versions`; unique `(product_version_id,size_label)` | `20261028080332_catalog_options.sql`; S17 §3; spec-MFG-04.md BR-003 |
| `product_variant_images` | Photo of a product in one material and colour per side, with optional calibrated print frame. Entity: ProductVariantImage. | `product_id`; `material_profile_id`; `color_name` [length 1..40]; `asset_id`; `generated`; `side` {Front,Back}; `print_frame?` | PK `product_id,material_profile_id,color_name,side`; FK `product_id`→`products`; FK `material_profile_id`→`material_profiles`; FK `asset_id`→`assets` | `20261123085944_mfg04_variant_images.sql` (+2 later); spec-MFG-04.md §5.6.3; S15; S20 |
| `product_versions` | Versioned content, category, pricing limits, MOQ, capacity and optional unit cost of a Product. Entity: ProductVersion. | `product_version_id`; `product_id`; `version` [>0]; `name?` [length 1..120]; `description?`; `category?`; `branch?` {Đồng phục,Đồ bảo hộ lao động}; `sub_type?`; `base_unit_price_vnd?` [>=0]; `min_order_quantity?` [>=1]; `max_units_per_order?` [1..10000]; `keywords?`; `created_at`; `merge_enabled`; `small_order_max_quantity?`; `production_type_key?`; `subcategory_code?`; `audience?` {unisex,male,female}; `collar_style?` [length 1..60]; `sleeve_style?` [length 1..60]; `individual_min_quantity`; `unit_cost_vnd?` [>=0] | PK `product_version_id`; FK `product_id`→`products`; FK `subcategory_code`→`catalog_categories`; unique `(product_id,version)`; MOQ ≤ capacity ≤ 10000; `individual_min_quantity` ≤ MOQ; `merge_enabled` and `small_order_max_quantity` are v4.2 fields; optional `unit_cost_vnd` keeps every tier at 30% margin (BR-018, checked by the catalogue functions). | `20261028075613_catalog_identity_foundation.sql` (+4 later); spec-MFG-04.md §6 ProductVersion; §5.6.2; BR-002/006/018 |
| `products` | Stable configurable garment identity with Dony-wide unique SKU and visibility state. Entity: Product. | `product_id`; `sku`; `status` {Draft,Published,Hidden,Archived}; `current_version` [>0]; `created_at`; `updated_at`; `ever_published` | PK `product_id`; unique `(sku)`; Archived is terminal; a Draft never published (`ever_published` false) may be hard-deleted. | `20261028075613_catalog_identity_foundation.sql`; `20261028154530_catalog_management.sql`; spec-MFG-04.md §6 Product; BR-001/005 |
| `size_charts` | Measurements of a ProductVersion shown on S15. Entity: SizeChart. | `product_version_id`; `audience` {unisex,male,female}; `unit` {cm,inch}; `measurements_json`; `tolerance?` | PK `product_version_id`; FK `product_version_id`→`product_versions` | `20261123070424_mfg04_catalogue_restructure.sql`; spec-MFG-04.md §5.6.3 |
| `subcategory_model_images` | Model photo of a sub-category used by try-on presets, with optional print frame. Entity: SubcategoryModelImage. | `subcategory_code`; `asset_id`; `label` {male,female}; `sort_order`; `color_name`; `print_frame?`; `side` {Front,Back} | PK `subcategory_code,asset_id`; FK `subcategory_code`→`catalog_categories`; FK `asset_id`→`assets` | `20261124081452_mfg04_subcategory_model_images.sql` (+2 later); spec-MFG-05.md FR-016; S23 |
| `volume_pricing_tiers` | Quantity tier and unit price of a ProductVersion (10–49, 50–99, 100–299, 300–499). Entity: VolumePricingTier. | `tier_id`; `product_version_id`; `quantity_from` [>0]; `quantity_to?`; `unit_price_vnd` [>=0] | PK `tier_id`; FK `product_version_id`→`product_versions`; unique `(product_version_id,quantity_from)`; Tiers start at the product MOQ; 500 or more garments needs a quote request (no tier). | `20261028080332_catalog_options.sql`; spec-MFG-04.md FR-006; BR-008; §5.6.2 |
| `catalog_conversations` | Legacy, kept for older records. Session-bound 30-minute AI context from before 2026-12-16; no longer written, expired rows are deleted by a scheduled job. Entity: ChatSession (legacy). | `session_id`; `selection`; `exchanges`; `version` [>0]; `expires_at` | PK `session_id`; FK `session_id`→`sessions` | `20261028160127_catalog_copilot_storage.sql`; spec-MFG-04.md §5.5 |
| `catalog_ai_budgets` | Technical. AI call budget per hashed endpoint. | `endpoint_hash`; `used` [0..1000] | PK `endpoint_hash` | `20261028170336_catalog_ai_budget.sql`; spec-MFG-04.md §5.5 |
| `catalog_ai_leases` | Technical. Lease limiting concurrent AI calls. | `request_id`; `endpoint_hash`; `expires_at` | PK `request_id`; FK `endpoint_hash`→`catalog_ai_budgets` | `20261028170336_catalog_ai_budget.sql`; spec-MFG-04.md §5.5 |
| `catalog_mutations` | Technical. Idempotency record for catalogue writes. | `actor_id`; `key`; `payload`; `result`; `created_at` | PK `actor_id,key`; FK `actor_id`→`users` | `20261028154530_catalog_management.sql`; spec-MFG-04.md FR-006/008 |

### Designs

| Table | Purpose | Attributes (field names; `?` = optional) | Keys and constraints | Citation |
|---|---|---|---|---|
| `customer_provided_confirmations` | Evidence that an unchanged imported design is the Customer's own artwork. Entity: CustomerProvidedConfirmation. | `confirmation_id`; `design_version_id`; `confirmed_by_user_id`; `confirmed_at`; `original_channel` {Zalo,Email,Messenger,Phone,Meeting,Other}; `staff_note` [length 1..500]; `sales_interaction_id?`; `idempotency_key`; `created_at`; `confirmation_channel` {Zalo,Email,Messenger,Phone,Meeting,Other} | PK `confirmation_id`; FK `design_version_id`→`design_versions`; FK `confirmed_by_user_id`→`users`; FK `sales_interaction_id`→`sales_interactions`; unique `(design_version_id)` | `20261108032450_mfg05_s29_customer_import_confirmation_adjustment.sql`; `20261108033723_mfg05_customer_confirmation_evidence_policy.sql`; spec-MFG-05.md §6 CustomerProvidedConfirmation; FR-020 |
| `design_placements` | Placement of one artwork Asset on a side of a DesignVersion. Entity: DesignAsset variant. | `placement_id`; `design_version_id`; `asset_id`; `original_asset_id?`; `side` {Front,Back}; `x_mm` [>=0]; `y_mm` [>=0]; `width_mm` [>0]; `height_mm` [>0]; `processing_method` {Original,SolidBackgroundRemoval,SubjectSegmentation,VectorLogo} | PK `placement_id`; FK `design_version_id`→`design_versions`; FK `asset_id`→`assets`; FK `original_asset_id`→`assets`; unique `(design_version_id,asset_id)`; `original_asset_id` required, and different from `asset_id`, for every method except Original. | `20261031080509_design_self_save.sql`; `20261222233000_vector_logo.sql`; spec-MFG-05.md §6 DesignAsset variant; S20 |
| `design_request_assets` | Attachment of a DesignRequest (0–5 images). Entity: DesignRequestAsset. | `design_request_asset_id`; `design_request_id`; `asset_id`; `display_order` [0..4] | PK `design_request_asset_id`; FK `design_request_id`→`design_requests`; FK `asset_id`→`assets`; unique `(design_request_id,display_order)`; unique `(design_request_id,asset_id)` | `20261031092540_design_request_submission.sql`; spec-MFG-05.md FR-006 |
| `design_requests` | Customer request for Dony design service, with contact, assessment, fee and lead link. Entity: DesignRequest. | `design_request_id`; `customer_id`; `product_id`; `product_version_id`; `requirements`; `requested_deadline?`; `committed_due_at?`; `complexity?` {Simple,Complex}; `rationale?`; `rejection_reason?`; `fee_vnd?` [0..9999999999]; `proposal_version?`; `accepted_fee_version?`; `accepted_fee_vnd?`; `assignee_staff_id?`; `state` {Submitted,UnderReview,FeeProposed,Approved,Assigned,InProgress,Delivered,Cancelled,Rejected}; `version` [>0]; `created_at`; `updated_at`; `creation_tx`; `accepted_by_user_id?`; `accepted_at?`; `fee_order_id?`; `fee_allocation_version?`; `consultation_id?`; `buyer_type?` {BusinessBuyer,Individual}; `estimated_quantity?` [1..100000]; `contact_phone?`; `company_name?` [length 1..200]; `preferred_contact_time?` {Anytime,Morning,Afternoon,Evening}; `contact_email?` | PK `design_request_id`; FK `customer_id`→`users`; FK `product_id`→`products`; FK `product_version_id`→`product_versions`; FK `assignee_staff_id`→`staff_accounts`; FK `accepted_by_user_id`→`users`; FK `fee_order_id`→`orders`; FK `consultation_id`→`sales_consultations`; Fee, complexity and assignee empty while Submitted or UnderReview; deadline ≥ creation date + 3 days (Asia/Ho_Chi_Minh); contact fields empty only on older requests; `consultation_id` links the lead. | `20261031092540_design_request_submission.sql` (+6 later); spec-MFG-05.md §6 DesignRequest; FR-005..013; S24 |
| `design_service_cancellations` | Customer cancellation of a design request or design-service order after assignment, with fee. Entity: DesignServiceCancellation. | `cancellation_id`; `customer_id`; `order_id?`; `design_request_id?`; `reason` [length 1..500]; `status` {Requested,AwaitingPayment,Paid,Approved,Rejected,Withdrawn}; `fee_vnd?` [0..100000000]; `shop_note?` [length ≤500]; `created_at`; `paid_at?`; `decided_at?`; `decided_by_user_id?` | PK `cancellation_id`; FK `customer_id`→`users`; FK `order_id`→`orders`; FK `design_request_id`→`design_requests`; FK `decided_by_user_id`→`users`; unique `(order_id)` where `status IN ('Requested', 'AwaitingPayment', 'Paid')`; unique `(design_request_id)` where `status IN ('Requested', 'AwaitingPayment', 'Paid')`; Exactly one of `order_id` and `design_request_id`; at most one open (Requested, AwaitingPayment, Paid) cancellation per order and per request; since 2026-12-22 a cancellation with a fee is written as Paid (simulated payment, `paid_at`) and becomes Approved only when Sales Admin confirms the payment; with no fee it is Approved at once (`decided_at`); free cancellation of a request ends once a design fee is accepted (`design_requests.accepted_fee_version`). | `20261219090100_cancellation_requests.sql`; `20261222240000_cancel_pay_then_confirm.sql`; spec-MFG-05.md §6 DesignServiceCancellation; FR-013 |
| `design_version_mockups` | Files published with a Dony final design: front, back and extra assets. Entity: FinalDesignFile. | `design_version_id`; `asset_id`; `back_asset_id?`; `extra_asset_ids`; `both_sides` | PK `design_version_id`; FK `design_version_id`→`design_versions`; FK `asset_id`→`assets`; FK `back_asset_id`→`assets` | `20261217094303_design_request_contact_and_proof_mockup.sql` (+2 later); spec-MFG-05.md §6 FinalDesignFile; FR-010 |
| `design_versions` | Immutable saved, imported or Dony-made design content (`configuration_json`). Entity: DesignVersion. | `design_version_id`; `design_id`; `version` [>0]; `product_version_id`; `source` {CustomerUploaded,CustomerProvidedImport,DonyTechnicalAdjustment,DonyDesign}; `review_state` {Draft,SharedForReview,Approved,Superseded}; `uploader_user_id`; `original_channel`; `change_note?`; `configuration_json`; `created_at`; `creation_tx` | PK `design_version_id`; FK `design_id`→`designs`; FK `product_version_id`→`product_versions`; FK `uploader_user_id`→`users`; unique `(design_id,version)`; Content immutable; `configuration_json` holds options, text saved as image and the polo-sleeve pilot data (C-08). | `20261031080509_design_self_save.sql`; spec-MFG-05.md §6 DesignVersion; §5.4 |
| `designs` | Customer-owned design of one Product with version pointers. Entity: Design. | `design_id`; `customer_id`; `product_id`; `source_design_request_id?`; `status` {Draft,Saved,ProofDelivered,Delivered}; `current_version` [>0]; `created_at`; `updated_at`; `shared_version?` | PK `design_id`; FK `customer_id`→`users`; FK `product_id`→`products`; FK `source_design_request_id`→`design_requests`; unique `(source_design_request_id)` where `source_design_request_id IS NOT NULL`; One Design per source design request. | `20261031080509_design_self_save.sql`; `20261108230000_mfg05_staff_workspace.sql`; spec-MFG-05.md §6 Design |
| `product_mockup_templates` | Calibrated per-ProductVersion rendering template per view. Entity: ProductMockupTemplate. | `mockup_template_id`; `product_version_id`; `view_id` {Front,Back}; `base_asset_id`; `surface_grid_json`; `masks_json`; `material_color_support_json` | PK `mockup_template_id`; FK `product_version_id`→`product_versions`; FK `base_asset_id`→`assets`; unique `(product_version_id,view_id)` | `20261028163927_catalog_calibrated_templates.sql`; spec-MFG-05.md §6 ProductMockupTemplate; FR-015 |
| `customer_approvals` | Legacy, kept for older records. Approval of a shared version from the retired review loop; read-only. Entity: CustomerApproval. | `approval_id`; `design_version_id`; `customer_id`; `approved_at`; `request_version`; `idempotency_key` | PK `approval_id`; FK `design_version_id`→`design_versions`; FK `customer_id`→`users`; unique `(design_version_id)`; unique `(customer_id,idempotency_key)` | `20261108220000_mfg05_customer_review.sql`; spec-MFG-05.md §6 CustomerApproval; FR-018 (Retired) |
| `design_feedback` | Legacy, kept for older records. Customer revision feedback from the retired review loop; read-only. Entity: DesignFeedback. | `feedback_id`; `design_version_id`; `author_user_id`; `decision`; `change_request_text` [length 10..500]; `preferred_colour?` [length ≤500]; `additional_notes?` [length ≤500]; `created_at`; `idempotency_key`; `attachment_ids` | PK `feedback_id`; FK `design_version_id`→`design_versions`; FK `author_user_id`→`users`; unique `(author_user_id,idempotency_key)`; unique `(design_version_id)`; One feedback per shared version; up to 3 attachment IDs in `attachment_ids`. | `20261108220000_mfg05_customer_review.sql`; `20261129163005_mfg05_feedback_attachments.sql`; spec-MFG-05.md §6 DesignFeedback / StaffReply; FR-017 (Retired) |
| `staff_replies` | Legacy, kept for older records. Staff reply from the retired review loop; read-only. Entity: StaffReply. | `staff_reply_id`; `design_version_id`; `author_staff_id`; `reply_text` [length 1..5000]; `created_at`; `idempotency_key` | PK `staff_reply_id`; FK `design_version_id`→`design_versions`; FK `author_staff_id`→`staff_accounts`; unique `(author_staff_id,idempotency_key)` | `20261108220000_mfg05_customer_review.sql`; spec-MFG-05.md §6 DesignFeedback / StaffReply; FR-021 (Retired) |
| `design_mutations` | Technical. Idempotency record for design writes. | `actor_id`; `key`; `payload`; `result`; `created_at` | PK `actor_id,key`; FK `actor_id`→`users` | `20261031080509_design_self_save.sql`; spec-MFG-05.md FR-003 |

### Orders, payments and contracts

| Table | Purpose | Attributes (field names; `?` = optional) | Keys and constraints | Citation |
|---|---|---|---|---|
| `cancellation_requests` | Customer cancellation request decided by Sales Admin, with fee and retained deposit. Entity: CancellationRequest. | `request_id`; `order_id`; `requested_by_user_id`; `reason` [length 1..500]; `status` {Pending,Approved,Rejected,Withdrawn,Completed,Expired}; `fee_vnd?` [>=0]; `retained_from_deposit_vnd?` [>=0]; `decided_by_user_id?`; `decided_at?`; `decision_note?` [length 1..500]; `pay_due_at?`; `reminded_at?`; `created_at`; `resolved_at?` | PK `request_id`; FK `order_id`→`orders`; FK `requested_by_user_id`→`users`; FK `decided_by_user_id`→`users`; unique `(order_id)` where `status IN ('Pending', 'Approved')`; At most one Pending or Approved request per order. | `20261218140000_cancellation_requests.sql`; spec-MFG-06.md §6 CancellationRequest; FR-007; BR-013 |
| `order_buyer_ids` | Citizen ID of an Individual buyer, kept apart from the Order. Entity: OrderBuyerId. | `order_id`; `citizen_id`; `created_at` | PK `order_id`; FK `order_id`→`orders`; Exactly 12 digits, leading zeros kept; screens show the last four digits. | `20261218220000_order_buyer_contact.sql`; spec-MFG-06.md §6 OrderBuyerId; BR-021 |
| `order_design_files` | The order's own design files and print choices. Entity: OrderDesignFiles. | `order_id`; `front_asset_id?`; `back_asset_id?`; `logo_asset_ids`; `extra_asset_ids`; `spec?`; `customer_changed`; `drawing_asset_id?`; `updated_at`; `left_asset_id?`; `right_asset_id?` | PK `order_id`; FK `order_id`→`orders`; FK `front_asset_id`→`assets`; FK `back_asset_id`→`assets`; FK `drawing_asset_id`→`assets`; FK `left_asset_id`→`assets`; FK `right_asset_id`→`assets`; The two sleeve images are stored only for a design that prints on a sleeve. | `20261219090000_design_service_offline_and_order_files.sql`; spec-MFG-06.md §6 OrderDesignFiles; BR-022 |
| `order_events` | Append-only order timeline event with actor and details. Entity: OrderTimelineEvent. | `event_id`; `order_id`; `actor_user_id?`; `event_type`; `details`; `created_at` | PK `event_id`; FK `order_id`→`orders`; FK `actor_user_id`→`users`; unique `(order_id)` where `event_type = 'BalanceOverdue'`; unique `(order_id)` where `event_type = 'SampleResponseOverdue'`; Append-only; only system events (automatic receipt, overdue, expiry) have no actor; one BalanceOverdue and one SampleResponseOverdue per order. | `20261107005429_mfg06_order_payment_core.sql`; spec-MFG-06.md §6 OrderTimelineEvent; spec-MFG-07.md §6 |
| `order_quotes` | 30-minute server-computed quote (initial or sample revision), with sample choice and fees. Entity: Quote. | `quote_id`; `customer_id`; `design_id`; `design_version_id`; `product_version_id`; `request_json`; `merchandise_subtotal_vnd` [>0]; `shipping_vnd` [>=0]; `tax_vnd` [= 0]; `total_vnd`; `expires_at`; `consumed_at?`; `created_at`; `order_id?`; `quote_purpose` {Initial,SampleRevision}; `revision_cycle?`; `design_fee_vnd` [0..9999999999]; `merge_opt_in`; `merge_discount_vnd` [0..250000]; `merge_policy_version?`; `replaces_quote_id?`; `sample_choice?` {Required,Requested,Skipped}; `sample_fee_vnd` [>=0]; `sample_cost_vnd` [>=0]; `quote_request_id?` | PK `quote_id`; FK `customer_id`→`users`; FK `design_id`→`designs`; FK `design_version_id`→`design_versions`; FK `product_version_id`→`product_versions`; FK `order_id`→`orders`; FK `replaces_quote_id`→`order_quotes`; FK `quote_request_id`→`quote_requests`; unique `(replaces_quote_id)`; Expires 30 minutes after creation (column default; a quote built from a Dony price expires no later than that price's `valid_until`); `tax_vnd` = 0; `merge_*` columns are v4.2 and stay false/0 for new orders; `replaces_quote_id` chains sample-revision quotes; `quote_request_id` marks a quote made at a Dony price. | `20261107010437_mfg06_server_quotes.sql` (+6 later, `quote_request_id` in `20261222120000_dony_quote_requests.sql`); spec-MFG-06.md §6 Quote; FR-002 |
| `order_refunds` | Refund of one captured payment of a cancelled order (simulated, recorded by Sales Admin). Entity: OrderRefund. | `refund_id`; `order_id`; `payment_attempt_id`; `amount_vnd` [>0]; `status` {Pending,Succeeded,Failed}; `requested_by_user_id`; `requested_at`; `settled_by_user_id?`; `settled_at?`; `failure_reason?` [length 1..500] | PK `refund_id`; FK `order_id`→`orders`; FK `payment_attempt_id`→`payment_attempts`; FK `requested_by_user_id`→`users`; FK `settled_by_user_id`→`users`; unique `(payment_attempt_id)` where `status <> 'Failed'`; Pending until settled; Failed needs a reason; at most one non-failed refund per payment. | `20261108155554_mfg06_r6_cancellation_refunds.sql`; spec-MFG-06.md §6 OrderRefund; FR-005; BR-013 |
| `order_samples` | Physical sample cycle of an Order. Entity: ProductionSample. | `sample_id`; `order_id`; `cycle` [>0]; `design_version_id`; `status` {InPreparation,Shipped,Approved,RevisionRequested}; `carrier?`; `tracking_number?`; `revision_reason?`; `estimated_delivery_from?`; `estimated_delivery_to?`; `started_at`; `dispatched_at?`; `received_at?`; `decided_at?` | PK `sample_id`; FK `order_id`→`orders`; FK `design_version_id`→`design_versions`; unique `(order_id,cycle)`; Shipped/Approved need carrier, tracking and dispatch time; RevisionRequested needs a 10–1000 character reason. | `20261107020938_mfg06_r4_completion.sql`; spec-MFG-06.md §6 ProductionSample; BR-015 |
| `orders` | Made-to-order aggregate with buyer, contact, delivery, quantity, price, sample and lifecycle fields. Entity: Order. | `order_id`; `order_number`; `customer_id`; `design_id`; `design_version_id`; `product_version_id`; `product_name_snapshot`; `sku_snapshot`; `buyer_type` {BusinessBuyer,Individual}; `buyer_legal_name`; `buyer_tax_id`; `billing_address`; `size_quantities`; `recipient_name`; `phone`; `address_line`; `ward`; `province`; `country`; `merchandise_subtotal_vnd` [>=0]; `shipping_vnd` [>=0]; `tax_vnd` [= 0]; `total_vnd`; `status` {AwaitingDigitalApproval,DigitalDesignApproved,SampleInPreparation,SampleShipped,PendingContract,AwaitingDeposit,Confirmed,InProduction,Shipped,DeliveredAwaitingBalance,Completed,Cancelled}; `contract_total_vnd?`; `deposit_percent?`; `accepted_deposit_vnd`; `balance_due_vnd?`; `digital_approved_at?`; `sample_started_at?`; `sample_carrier?`; `sample_tracking?`; `sample_dispatched_at?`; `sample_received_at?`; `sample_approved_at?`; `contract_signed_at?`; `production_started_at?`; `carrier?`; `tracking_number?`; `shipment_received_at?`; `shipped_at?`; `delivery_evidence?`; `received_at?`; `created_at`; `updated_at`; `version` [>0]; `current_sample_cycle` [>0]; `sample_estimated_delivery_from?`; `sample_estimated_delivery_to?`; `estimated_delivery_from?`; `estimated_delivery_to?`; `delivery_evidence_verified_at?`; `balance_due_at?`; `design_fee_vnd` [0..9999999999]; `cancelled_at?`; `cancelled_by_user_id?`; `cancellation_reason?` [length 1..500]; `cancelled_from_status?`; `merge_opt_in`; `merge_discount_vnd` [0..250000]; `merge_policy_version?`; `sample_choice` {Required,Requested,Skipped}; `sample_fee_vnd` [>=0]; `sample_delivered_at?`; `sample_response_due_at?`; `sample_cost_vnd` [>=0]; `contact_phone?`; `contact_email?` [length 3..254]; `signer_position?` [length 1..100] | PK `order_id`; FK `customer_id`→`users`; FK `design_id`→`designs`; FK `design_version_id`→`design_versions`; FK `product_version_id`→`product_versions`; FK `cancelled_by_user_id`→`users`; unique `(order_number)`; unique `(customer_id,order_id)`; `total_vnd` = merchandise − merge discount + shipping + tax + design fee + sample fee; `tax_vnd` = 0; `sample_response_due_at` only after `sample_delivered_at`; size quantities in `size_quantities` JSON; the citizen ID is never on this table. | `20261107005429_mfg06_order_payment_core.sql` (+7 later); spec-MFG-06.md §6 Order, BuyerOrganization snapshot; spec-MFG-07.md §6 Order |
| `payment_attempts` | Simulated DEPOSIT, BALANCE or SERVICE_FEE attempt and reconciliation. Entity: PaymentTransaction. | `payment_attempt_id`; `order_id`; `customer_id`; `purpose` {DEPOSIT,BALANCE,SERVICE_FEE}; `amount_vnd` [>0]; `status` {Pending,Succeeded,Failed}; `created_at`; `settled_at?`; `reconciled_by_user_id?`; `reconciled_at?`; `reconciliation_note?` [length 1..500] | PK `payment_attempt_id`; FK `order_id`→`orders`; FK `customer_id`→`users`; FK `reconciled_by_user_id`→`users`; unique `(order_id,purpose)` where `status = 'Pending'`; One Pending attempt per order and purpose; reconciliation user, time and note set together, only after settlement. | `20261107005429_mfg06_order_payment_core.sql`; `20261111162935_mfg06_r6_manual_reconciliation.sql`; spec-MFG-06.md §6 PaymentTransaction; FR-004/005 |
| `quote_request_prices` | Each price Dony sent for one quote request, kept for the case page price history. Entity: QuoteRequestPrice. | `price_id`; `quote_request_id`; `total_vnd`; `priced_at`; `valid_until?` | PK `price_id`; FK `quote_request_id`→`quote_requests` (`on delete cascade`); Written by a trigger each time Sales Admin prices or re-prices the request; staff read it only through `sales_quote_history`. | `20261222180000_quote_history.sql`; spec-MFG-06.md §6 QuoteRequestPrice; FR-011 |
| `quote_requests` | Customer request for a Dony price on an order above the product's capacity (`product_versions.max_units_per_order`); one open request per Customer and design; Sales Admin answers with a total valid 7 days, and the Customer orders at exactly that price. Entity: QuoteRequest. | `quote_request_id`; `customer_id`; `design_id`; `design_version_id`; `product_version_id`; `request_json`; `product_name`; `quantity` [>0]; `buyer_type`; `buyer_name`; `total_vnd?` [100000..9999999999]; `priced_by?`; `priced_at?`; `valid_until?`; `created_at` | PK `quote_request_id`; FK `customer_id`→`users`; FK `design_id`→`designs`; FK `design_version_id`→`design_versions`; FK `product_version_id`→`product_versions`; FK `priced_by`→`staff_accounts`; Status is derived: Requested (no price), Quoted, Expired (`valid_until` passed) or Ordered (a consumed `order_quotes` row points to it); only Sales Admin writes the price (`valid_until` = pricing time + 7 days); a new request opens a Lead In like a first order. | `20261222120000_dony_quote_requests.sql`; spec-MFG-06.md §6 QuoteRequest; FR-011; spec-MFG-06.md FR-002 |
| `order_idempotency` | Technical. Idempotency record for order commands. | `actor_user_id`; `idempotency_key`; `request_hash`; `response`; `created_at` | PK `actor_user_id,idempotency_key`; FK `actor_user_id`→`users` | `20261107005429_mfg06_order_payment_core.sql`; spec-MFG-06.md FR-003 |
| `order_number_counters` | Technical. Yearly counter for `order_number`. | `order_year`; `last_number` [>0] | PK `order_year` | `20261107005429_mfg06_order_payment_core.sql`; spec-MFG-06.md BR-017 |
| `contract_signing_challenges` | Single-use 10-minute signing code issued after password re-entry. Entity: SigningChallenge. | `challenge_id`; `user_id`; `contract_id`; `contract_version` [>0]; `content_sha256`; `challenge_sha256`; `reauthenticated_at`; `created_at`; `expires_at`; `used_at?` | PK `challenge_id`; FK `user_id`→`users`; FK `contract_id`→`order_contracts`; unique `(challenge_sha256)`; Created ≤5 minutes after password re-entry; expires exactly 10 minutes after creation; used once before expiry. | `20261111161454_mfg09_r6_signing_challenges.sql`; spec-MFG-09.md §6 SigningChallenge; FR-008 |
| `contract_template_versions` | Immutable saved version of a template body. Entity: ContractTemplate (version). | `template_id`; `version` [>0]; `name` [length 1..120]; `body` [length 1..16000]; `created_by_user_id?`; `created_at`; `restored_from_version?` | PK `template_id,version`; FK `template_id`→`contract_templates`; FK `created_by_user_id`→`users`; Body 1–16000 characters; `restored_from_version` is an earlier version. | `20261111155919_mfg09_r6_contract_templates.sql`; `20261217160000_contract_template_language.sql`; spec-MFG-09.md §6 ContractTemplate; FR-006 |
| `contract_templates` | Dony contract template per language with status and active version. Entity: ContractTemplate. | `template_id`; `name` [length 1..120]; `status` {Draft,Active,Archived}; `latest_version` [>0]; `active_version?`; `version` [>0]; `created_by_user_id?`; `created_at`; `updated_at`; `published_at?`; `archived_at?`; `language` {vi,en} | PK `template_id`; FK `created_by_user_id`→`users`; unique `(lower(btrim(name)))`; Name unique ignoring case and spaces; Active ⇔ active version set and not archived; Archived ⇔ `archived_at`. | `20261111155919_mfg09_r6_contract_templates.sql`; `20261217160000_contract_template_language.sql`; spec-MFG-09.md §6 ContractTemplate |
| `order_contracts` | Generated contract version of an Order; signature evidence is stored on the row. Entity: Contract, SignatureEvidence. | `contract_id`; `order_id`; `version` [>0]; `template_code`; `content`; `content_sha256`; `deposit_percent` [= 50]; `contract_total_vnd` [>0]; `consent_text_version`; `signer_user_id?`; `typed_full_name?`; `generated_at`; `signed_at?`; `status` {Ready,Signed,Superseded,Voided}; `sample_cycle` [>0]; `signature_evidence?`; `approved_sample_id?`; `pdf_storage_key?`; `design_fee_vnd`; `voided_at?`; `template_id?`; `template_version?`; `sample_fee_vnd` [>=0] | PK `contract_id`; FK `order_id`→`orders`; FK `signer_user_id`→`users`; FK `approved_sample_id`→`order_samples`; FK `template_id,template_version`→`contract_template_versions`; unique `(order_id,version)`; unique `(pdf_storage_key)`; `deposit_percent` = 50; template and version set together; PDF key under `contracts/`; `signature_evidence` JSON holds the acknowledgement; design fee ≤ contract total. | `20261107005429_mfg06_order_payment_core.sql` (+5 later); spec-MFG-09.md §6 Contract, SignatureEvidence |

### CRM and production planning

| Table | Purpose | Attributes (field names; `?` = optional) | Keys and constraints | Citation |
|---|---|---|---|---|
| `customer_assignments` | Current Sales owner of a Customer and its history. Entity: CustomerAssignment. | `assignment_id`; `customer_id`; `sales_user_id`; `assigned_by_user_id`; `assigned_at`; `ended_at?`; `active`; `version` [>0] | PK `assignment_id`; FK `customer_id`→`users`; FK `sales_user_id`→`users`; FK `assigned_by_user_id`→`users`; unique `(customer_id)` where `active`; One active assignment per Customer; ended assignments keep `ended_at`. | `20261107125950_mfg07_assigned_sales_order_scope.sql`; spec-MFG-08.md §6 CustomerAssignment |
| `sales_admin_reviews` | Sales-to-Sales-Admin decision record. Entity: AdminReview. | `review_id`; `consultation_id`; `requested_by`; `request_type` {CommittedDueDateChange,Other}; `details` [length 1..5000]; `status` {Pending,Approved,Rejected}; `decision_by?`; `decision_note?`; `created_at`; `decided_at?` | PK `review_id`; FK `consultation_id`→`sales_consultations`; FK `requested_by`→`staff_accounts`; FK `decision_by`→`staff_accounts`; Pending has no decider; a decision has decider and time; Rejected needs a note. | `20261108180000_mfg08_review_and_notes.sql`; spec-MFG-08.md §6 AdminReview; BR-011 |
| `sales_assignment_history` | Sales owner history of one lead. Entity: CustomerAssignment (per lead). | `assignment_id`; `consultation_id`; `staff_account_id`; `assigned_by`; `assigned_at`; `ended_at?` | PK `assignment_id`; FK `consultation_id`→`sales_consultations`; FK `staff_account_id`→`staff_accounts`; FK `assigned_by`→`staff_accounts`; unique `(consultation_id)` where `ended_at IS NULL`; One open assignment per lead. | `20261108120000_mfg08_crm_foundation.sql`; spec-MFG-08.md §6 CustomerAssignment; FR-003 |
| `sales_case_first_orders` | First order created from a design request, so the lead and its order form one sales case. | `design_request_id`; `order_id` | PK `design_request_id`; FK `design_request_id`→`design_requests`; FK `order_id`→`orders`; unique `(order_id)` | `20261212154000_claim_first_sales_case_order.sql`; spec-MFG-08.md BR-012; FR-009 |
| `sales_consultations` | Sales lead of a Customer: stage, customer model, owner, requirement and lost fields. Entity: Consultation (Lead). | `consultation_id`; `customer_id`; `customer_model?` {BusinessBuyer,Individual}; `pipeline_stage` {LEAD_IN,ASSIGNED,CONTACTED,DESIGN_CONSULTATION,PROPOSAL_QUOTATION,SAMPLE_CONTRACT,CLOSED_WON,CLOSED_LOST}; `owner_staff_id?`; `design_source?`; `design_readiness` {NotReady,ReadyForQuotation}; `version` [>0]; `created_at`; `updated_at`; `requirement_summary?`; `product_interest?`; `estimated_quantity?` [>0]; `requested_deadline?`; `technical_adjustment_required`; `lost_reason?` {PriceNotAccepted,BelowMOQ,DeadlineNotFeasible,ChoseAnotherSupplier,NoResponse,RequirementsChanged,Duplicate,Other}; `lost_note?` [length ≤500]; `stage_entered_at`; `design_checklist`; `technical_adjustment_reason?` [length ≤500]; `ready_marked_by?`; `ready_marked_at?`; `source?` {Hotline,Zalo,Facebook,Referral,WalkIn,Other}; `organization_name?` [length ≤200]; `contact_title?` [length ≤100]; `contact_phone?` [8–20 of digits, spaces and `+().-`] | PK `consultation_id`; FK `customer_id`→`users`; FK `owner_staff_id`→`staff_accounts`; FK `ready_marked_by`→`staff_accounts`; unique `(customer_id)` where `pipeline_stage NOT IN ('CLOSED_WON', 'CLOSED_LOST')`; One open lead per Customer; Lead In has no owner, other open stages need one; Closed Lost needs a lost reason (Other needs a note); `customer_model` may be empty only in Lead In or Closed Lost; `source`, `organization_name`, `contact_title` and `contact_phone` are what Sales Admin typed in "+ Add lead" (all optional since 2026-12-22) and can be edited on the case page while the lead is open; the pipeline card shows them when no order or design request has them. | `20261108120000_mfg08_crm_foundation.sql` (+4 later, contact fields in `20261222150000_add_lead_form.sql`; edited through `20261222170000_edit_lead_contact.sql`; source optional in `20261222190000_simpler_gates.sql`); spec-MFG-08.md §6 Consultation; S27 |
| `sales_interactions` | Staff summary of an external customer contact. Entity: InteractionLog. | `interaction_id`; `consultation_id`; `actor_staff_id`; `occurred_at`; `interaction_type` {General,DesignDiscussion}; `channel` {Phone,Email,Zalo,Messenger,Meeting,Other}; `summary` [length 1..5000]; `created_at` | PK `interaction_id`; FK `consultation_id`→`sales_consultations`; FK `actor_staff_id`→`staff_accounts` | `20261108160000_mfg08_stage_gates.sql`; spec-MFG-08.md §6 InteractionLog |
| `sales_lead_designs` | Design in or dropped from a lead's commercial scope. Entity: LeadDesignLink. | `consultation_id`; `design_id`; `design_scope` {InScope,Dropped}; `linked_by?`; `linked_at`; `scope_changed_by?`; `scope_changed_at?` | PK `consultation_id,design_id`; FK `consultation_id`→`sales_consultations`; FK `design_id`→`designs`; FK `linked_by`→`staff_accounts`; FK `scope_changed_by`→`staff_accounts` | `20261127175025_mfg08_lead_designs_readiness.sql`; spec-MFG-08.md §6 LeadDesignLink |
| `sales_notes` | Staff-only lead note, optionally pinned. Entity: InternalNote. | `note_id`; `consultation_id`; `author_staff_id`; `body` [length 1..5000]; `pinned`; `created_at` | PK `note_id`; FK `consultation_id`→`sales_consultations`; FK `author_staff_id`→`staff_accounts` | `20261108180000_mfg08_review_and_notes.sql`; spec-MFG-08.md §6 InternalNote |
| `sales_stage_history` | Append-only pipeline stage change. Entity: StageHistory. | `history_id`; `consultation_id`; `from_stage?`; `to_stage`; `actor_staff_id?`; `reason?`; `note?`; `occurred_at` | PK `history_id`; FK `consultation_id`→`sales_consultations`; FK `actor_staff_id`→`staff_accounts` | `20261127173110_mfg08_pipeline_board_profile.sql`; spec-MFG-08.md §6 StageHistory |
| `sales_commands` | Technical. Idempotency record for CRM commands. | `actor_id`; `command_key`; `payload`; `result` | PK `actor_id,command_key`; FK `actor_id`→`users` | `20261108120000_mfg08_crm_foundation.sql`; spec-MFG-08.md FR-003/008 |
| `batch_registrations` | Registration of one order in a batch, with batch and alone prices. Entity: BatchRegistration. | `order_id`; `batch_id`; `customer_id`; `quantity` [10..299]; `needed_by`; `state` {Reserved,Ready,Signed,Left,Expired}; `batch_subtotal_vnd` [>0]; `alone_subtotal_vnd`; `registered_at`; `ready_at?`; `updated_at` | PK `order_id`; FK `order_id`→`orders`; FK `batch_id`→`batches`; One registration per order; `alone_subtotal_vnd` ≥ `batch_subtotal_vnd`. | `20261218090000_batch_production.sql`; spec-MFG-10.md §6 BatchRegistration |
| `batch_settings` | Staff-entered singleton of batch rules and economics. Entity: BatchSettings. | `singleton`; `targets`; `floor_percent` [1..100]; `open_days` [1..30]; `extension_workdays` [1..15]; `signing_workdays` [1..5]; `sample_response_workdays` [1..5]; `max_sewing_days` [1..14]; `version`; `updated_by_user_id?`; `updated_at`; `min_orders` [1..20]; `customer_share_pct` [0..100]; `setup_cost_vnd` [0..100000000]; `cutting_cost_vnd` [0..100000000]; `coordination_cost_vnd` [0..100000000]; `fabric_saving_pct` [0..50] | PK `singleton`; FK `updated_by_user_id`→`users`; Single row; 1–6 targets, each above 10 and at most 300. | `20261219100000_batch_settings.sql`; `20261219110000_batch_economics.sql`; `20261222242000_batch_foreign_keys.sql`; spec-MFG-10.md §6 BatchSettings |
| `batch_ship_together` | Paid order that Sales Admin adds to a batch's sewing run without the Customer joining the batch ("Extra orders" tab on S46). Entity: BatchShipTogether. | `shared_id`; `batch_id`; `order_id`; `added_by_user_id`; `added_at`; `removed_at?` | PK `shared_id`; FK `batch_id`→`batches`; FK `order_id`→`orders`; FK `added_by_user_id`→`users`; unique `(order_id)` where `removed_at IS NULL`; An order is in at most one run at a time; removal sets `removed_at`; the order keeps its own price, contract and due date and no order event is written; staff only (Sales read, Sales Admin writes), never shown to the Customer. | `20261222232000_batch_ship_together.sql`; spec-MFG-10.md §6 BatchShipTogether; FR-009; BR-018–BR-019 |
| `batches` | Batch of one product, material and colour with target, status and dates. Entity: Batch. | `batch_id`; `product_id`; `material_profile_id`; `fabric_color`; `capacity_profile_id`; `target` [11..300]; `status` {Open,Shortfall,Signing,Confirmed,Cancelled,Completed}; `opened_at`; `closes_on`; `extended`; `closed_on?`; `signing_deadline?`; `confirmed_by_user_id?`; `confirmed_at?`; `version` | PK `batch_id`; FK `product_id`→`products`; FK `material_profile_id`→`material_profiles`; FK `capacity_profile_id`→`production_capacity_profiles`; FK `confirmed_by_user_id`→`users`; One batch per product, material and colour at a time (enforced by the batch functions); a change of status to Shortfall or Cancelled notifies each Customer with a live registration once (trigger `batch_customer_notice`, 20261222241000). | `20261218090000_batch_production.sql`; `20261222242000_batch_foreign_keys.sql`; `20261222241000_batch_customer_notices.sql`; spec-MFG-10.md §6 Batch |
| `production_capacity_profiles` | Daily sewing capacity per production type and material. Entity: ProductionCapacityProfile. | `capacity_profile_id`; `production_type_key`; `material_profile_id`; `daily_output_capacity` [1..100000]; `active`; `version` [>0]; `updated_by_staff_id`; `updated_at`; `finishing_workdays` [0..15] | PK `capacity_profile_id`; FK `material_profile_id`→`material_profiles`; FK `updated_by_staff_id`→`staff_accounts`; unique `(production_type_key,material_profile_id)` where `active`; One active profile per production type and material. | `20261110132735_mfg10_r7_flexibility_capacity.sql`; `20261130092818_mfg10_profile_finishing_days.sql`; spec-MFG-10.md §6 ProductionCapacityProfile |
| `production_holidays` | Non-working dates used to count working days. | `holiday_on`; `label` | PK `holiday_on` | `20261219100000_batch_settings.sql`; spec-MFG-10.md §5.2 |
| `batch_memberships` | Legacy, kept for older records. v4.2 order membership in a sewing run; kept for existing orders. Entity: BatchMembership. | `batch_membership_id`; `batch_id`; `order_id`; `assigned_at`; `released_at?`; `started_at?`; `active`; `lock_start_version?` | PK `batch_membership_id`; FK `batch_id`→`production_batches`; FK `order_id`→`orders`; unique `(order_id)` where `active` | `20261110145411_mfg10_r7_production_planning.sql`; spec-MFG-10.md v4.2 |
| `flexible_preferences` | Legacy, kept for older records. v4.2 flexible/merge choice on a quote; kept for existing orders. Entity: FlexiblePreference. | `flexible_preference_id`; `quote_id`; `merge_opt_in`; `accepted_policy_version?`; `accepted_at?`; `incentive_vnd` [0..250000]; `created_at` | PK `flexible_preference_id`; FK `quote_id`→`order_quotes`; unique `(quote_id)` | `20261110135703_mfg10_r7_flexible_terms.sql`; spec-MFG-10.md v4.2 (superseded by Batch v5) |
| `individual_production_plans` | Legacy, kept for older records. v4.2 individual sewing plan; kept for existing orders. Entity: IndividualProductionPlan. | `individual_plan_id`; `order_id`; `approved_by_staff_id`; `approved_at`; `started_by_staff_id?`; `started_at?`; `status` {Approved,Started,Completed,Released}; `retained_incentive_vnd` [0..250000]; `version` [>0]; `capacity_profile_id?`; `scheduled_start_at?`; `planned_completion_at?`; `total_quantity?` [>=0]; `required_workdays?` [>0]; `released_at?` | PK `individual_plan_id`; FK `order_id`→`orders`; FK `approved_by_staff_id`→`staff_accounts`; FK `started_by_staff_id`→`staff_accounts`; FK `capacity_profile_id`→`production_capacity_profiles`; unique `(order_id)` where `status IN ('Approved', 'Started')` | `20261110145411_mfg10_r7_production_planning.sql`; `20261130092801_mfg10_individual_plan_capacity.sql`; spec-MFG-10.md v4.2 |
| `production_batches` | Legacy, kept for older records. v4.2 sewing run; kept for existing orders. Entity: ProductionBatch. | `batch_id`; `capacity_profile_id`; `kind` {BaseRun,NewSewingGroup}; `status` {ScheduledOpen,Locked,InProduction,Completed}; `scheduled_start_at`; `planned_completion_at`; `daily_capacity_snapshot` [>0]; `total_quantity` [>=0]; `required_workdays` [>0]; `approved_by_staff_id`; `approved_at`; `locked_at?`; `started_at?`; `version` [>0] | PK `batch_id`; FK `capacity_profile_id`→`production_capacity_profiles`; FK `approved_by_staff_id`→`staff_accounts` | `20261110145411_mfg10_r7_production_planning.sql`; spec-MFG-10.md v4.2 |
| `production_notice_settings` | Legacy, kept for older records. v4.2 warning lead time for waiting orders. | `setting_version` [>0]; `warning_lead_workdays` [1..6]; `saved_by_user_id`; `saved_at` | PK `setting_version`; FK `saved_by_user_id`→`users` | `20261110151950_mfg10_r7_wait_notices.sql`; spec-MFG-10.md v4.2 |
| `production_readiness` | Legacy, kept for older records. v4.2 readiness and waiting dates of an order; kept for existing orders. Entity: ProductionReadiness. | `production_readiness_id`; `order_id`; `production_ready_at`; `readiness_day_1`; `last_waiting_date`; `wait_end_exclusive_at`; `production_window_first_date`; `earliest_completion_date`; `production_due_date`; `production_due_end_exclusive_at`; `calendar_version`; `waiting_workdays` [= 7]; `production_window_min_workdays` [= 8]; `production_window_max_workdays` [= 14]; `created_at` | PK `production_readiness_id`; FK `order_id`→`orders`; unique `(order_id)` | `20261110135703_mfg10_r7_flexible_terms.sql`; spec-MFG-10.md v4.2 |
| `production_risk_notices` | Legacy, kept for older records. v4.2 late-risk notice record. | `notice_id`; `plan_kind` {Batch,Individual}; `plan_id`; `reason` {StartMissed,FinishAfterDue}; `due_date`; `earliest_finish`; `outbox_event_id?`; `created_at` | PK `notice_id`; FK `outbox_event_id`→`outbox_events`; unique `(plan_kind,plan_id,reason,due_date)` | `20261130092748_mfg10_s46_late_risk_notices.sql`; spec-MFG-10.md v4.2 |
| `production_wait_notices` | Legacy, kept for older records. v4.2 waiting-order notice record. | `notice_id`; `order_id`; `notice_kind` {NegativeBenefitWarning,WaitingExpired}; `last_waiting_date`; `setting_version?`; `outbox_event_id?`; `created_at` | PK `notice_id`; FK `order_id`→`orders`; FK `setting_version`→`production_notice_settings`; FK `outbox_event_id`→`outbox_events`; unique `(order_id,notice_kind,last_waiting_date)` | `20261110151950_mfg10_r7_wait_notices.sql`; spec-MFG-10.md v4.2 |

### Analytics and system operations

| Table | Purpose | Attributes (field names; `?` = optional) | Keys and constraints | Citation |
|---|---|---|---|---|
| `analytics_checkouts` | Checkout step of a journey for one design. Entity: JourneyIntent (checkout). | `journey_id`; `design_id`; `occurred_at` | PK `journey_id`; FK `journey_id`→`analytics_journeys`; FK `design_id`→`designs` | `20261110130841_mfg11_checkout_attribution.sql`; spec-MFG-11.md §5.3 |
| `analytics_conversations` | Analytics AI chat of one Sales Admin account; `exchanges` holds each redacted question and final answer. Entity: AnalyticsConversation. | `user_id`; `conversation_id`; `exchanges` [JSON array]; `updated_at` | PK `user_id,conversation_id`; FK `user_id`→`users`; Several chats per account; row-level security limits access to the owner as SalesAdmin; deleted with the user (`on delete cascade`); no expiry (spec-MFG-11 open question 5). | `20261222230000_analytics_conversations.sql`; spec-MFG-11.md §6 AnalyticsConversation; §5.7 |
| `analytics_design_attribution` | Design created inside a journey. Entity: JourneyIntent (design). | `design_id`; `journey_id`; `first_version_id`; `occurred_at` | PK `design_id`; FK `design_id`→`designs`; FK `journey_id`→`analytics_journeys`; FK `first_version_id`→`design_versions` | `20261110084215_mfg11_journey_attribution.sql`; spec-MFG-11.md §5.3 |
| `analytics_export_requests` | CSV/XLSX export job pinned to a result. Entity: ExportRequest. | `export_id`; `actor_user_id`; `idempotency_key`; `result_id`; `dataset` {revenue,orders,customers,funnel}; `format` {csv,xlsx}; `request_hash`; `state` {Queued,Running,Succeeded,Failed}; `source_projection?`; `storage_key?`; `row_count?` [0..100000]; `safe_error_code?` {TRANSIENT,ROW_LIMIT,SOURCE_UNAVAILABLE,INVALID_PROJECTION,STORAGE_FAILED}; `attempt` [0..5]; `lease_id?`; `lease_expires_at?`; `created_at`; `started_at?`; `finished_at?`; `file_expires_at?` | PK `export_id`; FK `actor_user_id`→`users`; FK `result_id`→`analytics_results`; unique `(storage_key)`; unique `(actor_user_id,idempotency_key)`; One export per actor and idempotency key; state fields follow Queued → Running → Succeeded/Failed. | `20261109093516_mfg11_analytics_exports.sql`; spec-MFG-11.md §6 ExportRequest; FR-003 |
| `analytics_journeys` | Explicit design or existing-design checkout journey of a Customer. Entity: JourneyIntent. | `journey_id`; `customer_id`; `product_id`; `template` {self_design,existing_design_checkout}; `product_entry_id?`; `origin_design_id?`; `occurred_at`; `dataset` | PK `journey_id`; FK `customer_id`→`users`; FK `product_id`→`products`; FK `product_entry_id`→`analytics_product_entries`; FK `origin_design_id`→`designs`; `dataset` = synthetic; self_design has no origin design; existing_design_checkout has one and no product entry. | `20261110084215_mfg11_journey_attribution.sql`; spec-MFG-11.md §6; §5.3 |
| `analytics_order_attribution` | Order created from an attributed quote. Entity: JourneyIntent (order). | `order_id`; `journey_id`; `quote_id`; `occurred_at` | PK `order_id`; FK `order_id`→`orders`; FK `journey_id`→`analytics_checkouts`; FK `quote_id`→`analytics_quote_attribution`; unique `(quote_id)` | `20261110130841_mfg11_checkout_attribution.sql`; spec-MFG-11.md §5.3 |
| `analytics_product_entries` | Authenticated product-detail entry used for attribution. Entity: ProductEntry. | `product_entry_id`; `customer_id`; `product_id`; `occurred_at`; `received_at`; `schema_version` [= 1]; `dataset` | PK `product_entry_id`; FK `customer_id`→`users`; FK `product_id`→`products` | `20261110011320_mfg11_product_entries.sql`; spec-MFG-11.md §6 ProductEntry / Journey attribution |
| `analytics_quote_attribution` | Quote created from a journey checkout. Entity: JourneyIntent (quote). | `quote_id`; `journey_id`; `occurred_at` | PK `quote_id`; FK `quote_id`→`order_quotes`; FK `journey_id`→`analytics_checkouts` | `20261110130841_mfg11_checkout_attribution.sql`; spec-MFG-11.md §5.3 |
| `analytics_results` | Immutable aggregate result kept 168 hours and shared by charts and exports. Entity: AnalyticsResult. | `result_id`; `generated_at`; `expires_at`; `payload`; `source_projection` | PK `result_id`; Expires exactly 168 hours after generation. | `20261109084422_mfg11_analytics_results.sql`; `20261109093516_mfg11_analytics_exports.sql`; spec-MFG-11.md §6 AnalyticsResult |
| `audit_events` | Redacted append-only audit record (staff account actions and configuration saves). Entity: AuditEvent. | `audit_event_id`; `actor_id?`; `buyer_organization_context?`; `target_type`; `target_id`; `action`; `outcome` {Succeeded,Rejected,Failed}; `severity` {INFO,WARN,ERROR}; `request_id` [length 1..100]; `occurred_at`; `redacted_details_json?`; `buyer_organization_id?` | PK `audit_event_id`; FK `actor_id`→`users`; Redacted details ≤2048 bytes; append-only. | `20261111100100_mfg03_staff_accounts.sql`; `20261121080021_mfg12_operations_filters_and_settings.sql`; spec-MFG-12.md §6 AuditEvent; BR-001 |
| `system_configs` | Immutable activated configuration version. Entity: SystemConfig. | `version` [>0]; `config_id`; `typed_values`; `activated_at`; `actor_id?` | PK `version`; FK `actor_id`→`users`; unique `(config_id)`; `typed_values` must pass `system_config_valid`; every save adds a version. | `20261111103440_mfg12_configuration_and_logs.sql`; spec-MFG-12.md §6 SystemConfig |

## Spec-declared data types

Physical types are now taken from `supabase/migrations/` (PostgreSQL, schema `app_private`); the specification declares the business domain and the migration fixes the storage type. The column-by-column types are in section 3 of each `data-model-MFG-xx.md`. Conventions used across all 107 tables:

| Domain | Physical type in the migrations | Example | Citation |
|---|---|---|---|
| Identifiers | `uuid` (`gen_random_uuid()`); a few business codes are `text` keys (`catalog_categories.code`, `compare_groups`, `industries`) | `users.user_id`, `orders.order_id` | `20261028045834_identity_session_foundation.sql`; `spec-MFG-01.md §5.1` |
| Money | `bigint` integer VND, checked `>= 0` or `> 0`; every `*_vnd` column | `orders.total_vnd`, `payment_attempts.amount_vnd` | `20261107005429_mfg06_order_payment_core.sql`; `spec-MFG-06.md §5.2 BR-003` |
| Enumerations | `text` with a `CHECK (... IN (...))` list; the value sets are shown in braces in the catalogue above | `orders.status`, `payment_attempts.purpose {DEPOSIT,BALANCE,SERVICE_FEE}` | per table, see Citation column |
| Role sets | `text[]` of 1–3 distinct roles in canonical order | `staff_accounts.roles`, `staff_invitations.roles_snapshot` | `spec-MFG-03.md §5.1 FR-001/003/004` |
| Timestamps and dates | `timestamptz`; calendar days (deadlines, holidays, batch close dates) are `date` in Asia/Ho_Chi_Minh business days | `design_requests.requested_deadline`, `production_holidays.holiday_on` | `spec-MFG-05.md §5.1 FR-006`; `spec-MFG-10.md` |
| Versions and counts | `bigint` versions (`> 0`); `integer`/`smallint` quantities and percentages | `users.version`, `material_profiles.cotton_pct` | per table |
| Structured values | `jsonb` for snapshots, rule data, configuration, English display copy and bounded payloads; `uuid[]` for lists of asset IDs | `orders.size_quantities`, `design_versions.configuration_json`, `product_english_copy.copy`, `order_design_files.logo_asset_ids` | see **Normalization check** |
| Citizen ID, tax ID, phone | `text`; digits-only values keep leading zeros; the citizen ID is exactly 12 digits | `order_buyer_ids.citizen_id`, `orders.buyer_tax_id` | `S30-create-order.md`; `S33-order-summary.md` |
| Buyer type | `{BusinessBuyer,Individual}` on orders, design requests and leads (`sales_consultations.customer_model`); Reseller Shop was removed from the product, but the database `CHECK` still allows the stored value `ResellerShop` for old rows | `orders.buyer_type` | `spec-MFG-06.md` Owner decisions 2026-12-16; `spec-MFG-08.md §6` |
| Analytics export | format `{csv,xlsx}`, dataset `{revenue,orders,customers,funnel}` | `analytics_export_requests` | `spec-MFG-11.md §5.1 FR-003` |

## Relationships

```mermaid
erDiagram
    %% WeaveLink ERD, synced with supabase/migrations/ on 2026-12-22 (spec-sync step 6; analytics_conversations added the same day;
    %%   spec sync 2 added product_english_copy, quote_requests, quote_request_prices, batch_ship_together and the batches.material_profile_id key).
    %% Business tables only: 79 entities. Entity name = table name in schema app_private, upper case.
    %% Line style: -- the foreign key is required; .. it is optional. Who-did-it columns (decided_by, settled_by,
    %% created_by, actor, author and similar) and extra file links are left out; data-model-MFG-xx.md lists every foreign key.
    %% Omitted technical tables (16): catalog_ai_budgets, catalog_ai_leases, catalog_mutations, design_mutations, email_delivery_attempts, login_limits, one_time_tokens, order_idempotency,
    %%   order_number_counters, outbox_events, password_recovery_requests, registration_limits, sales_commands, sessions, staff_admin_commands, verification_limits.
    %% Omitted legacy tables kept for older records (12): batch_memberships, catalog_conversations, customer_approvals, design_feedback, flexible_preferences, individual_production_plans,
    %%   production_batches, production_notice_settings, production_readiness, production_risk_notices, production_wait_notices, staff_replies.

    %% MFG-01 Identity & Access
    %% notifications.recipient_user_id -> users; 20261031092540_design_request_submission.sql; spec-MFG-01.md §6 Notification
    USERS ||--o{ NOTIFICATIONS : "receives"

    %% MFG-03 Dony Staff Accounts
    %% staff_accounts.user_id -> users; 20261028045834_identity_session_foundation.sql; spec-MFG-03.md §6 StaffAccount
    USERS ||--o| STAFF_ACCOUNTS : "may hold employee account"
    %% staff_invitations.staff_account_id -> staff_accounts; 20261111100100_mfg03_staff_accounts.sql; spec-MFG-03.md §6 StaffInvitation
    STAFF_ACCOUNTS ||--o{ STAFF_INVITATIONS : "is invited through"

    %% MFG-04 Product Catalog
    %% catalog_account_conversations.user_id -> users; 20261216090127_catalog_account_conversations.sql; spec-MFG-04.md §6 ChatSession, ChatMessage
    USERS ||--o{ CATALOG_ACCOUNT_CONVERSATIONS : "chats with Dony AI"
    %% catalog_categories.parent_code -> catalog_categories; 20261123070424_mfg04_catalogue_restructure.sql; spec-MFG-04.md §5.6.1
    CATALOG_CATEGORIES |o..o{ CATALOG_CATEGORIES : "parents"
    %% catalog_categories.compare_group -> compare_groups; 20261123070424_mfg04_catalogue_restructure.sql; spec-MFG-04.md §5.6.1
    COMPARE_GROUPS |o..o{ CATALOG_CATEGORIES : "groups sub-categories"
    %% fabric_colors.material_profile_id -> material_profiles; 20261123070424_mfg04_catalogue_restructure.sql; spec-MFG-04.md §5.6.3
    MATERIAL_PROFILES ||--o{ FABRIC_COLORS : "offers colour"
    %% material_print_overrides.material_profile_id -> material_profiles; 20261123070424_mfg04_catalogue_restructure.sql; spec-MFG-04.md §5.6.4
    MATERIAL_PROFILES ||--o{ MATERIAL_PRINT_OVERRIDES : "overrides"
    %% material_print_overrides.print_method_id -> print_methods; 20261123070424_mfg04_catalogue_restructure.sql; spec-MFG-04.md §5.6.4
    PRINT_METHODS ||--o{ MATERIAL_PRINT_OVERRIDES : "is overridden"
    %% print_areas.product_version_id -> product_versions; 20261028080332_catalog_options.sql; S19
    PRODUCT_VERSIONS ||--o{ PRINT_AREAS : "bounds artwork"
    %% print_shapes.product_version_id -> product_versions; 20261207070331_mfg05_print_shapes.sql; spec-MFG-04.md BR-007
    PRODUCT_VERSIONS ||--o{ PRINT_SHAPES : "allows or blocks print"
    %% product_colors.product_version_id -> product_versions; 20261028080332_catalog_options.sql; spec-MFG-04.md §6 Product.available_colors
    PRODUCT_VERSIONS ||--o{ PRODUCT_COLORS : "supports colour"
    %% product_english_copy.product_version_id -> product_versions; 20261222055118_catalog_english_content.sql; spec-MFG-04.md BR-021
    PRODUCT_VERSIONS ||--o| PRODUCT_ENGLISH_COPY : "has English copy"
    %% product_images.product_version_id -> product_versions; 20261028080332_catalog_options.sql; spec-MFG-04.md BR-003/004
    PRODUCT_VERSIONS ||--o{ PRODUCT_IMAGES : "shows"
    %% product_images.asset_id -> assets; 20261028080332_catalog_options.sql; spec-MFG-04.md BR-003/004
    ASSETS ||--o{ PRODUCT_IMAGES : "image file"
    %% product_industries.product_id -> products; 20261123070424_mfg04_catalogue_restructure.sql; spec-MFG-04.md §5.6.1
    PRODUCTS ||--o{ PRODUCT_INDUSTRIES : "suits"
    %% product_industries.industry_code -> industries; 20261123070424_mfg04_catalogue_restructure.sql; spec-MFG-04.md §5.6.1
    INDUSTRIES ||--o{ PRODUCT_INDUSTRIES : "labels"
    %% product_material_colors.product_version_id -> product_versions; 20261123070424_mfg04_catalogue_restructure.sql; spec-MFG-04.md §5.6.3
    PRODUCT_VERSIONS ||--o{ PRODUCT_MATERIAL_COLORS : "allows"
    %% product_material_colors.material_profile_id -> material_profiles; 20261123070424_mfg04_catalogue_restructure.sql; spec-MFG-04.md §5.6.3
    MATERIAL_PROFILES ||--o{ PRODUCT_MATERIAL_COLORS : "for material"
    %% product_material_colors.color_id -> fabric_colors; 20261123070424_mfg04_catalogue_restructure.sql; spec-MFG-04.md §5.6.3
    FABRIC_COLORS ||--o{ PRODUCT_MATERIAL_COLORS : "mapped as"
    %% product_materials.product_version_id -> product_versions; 20261028080332_catalog_options.sql; spec-MFG-04.md §6 Product
    PRODUCT_VERSIONS ||--o{ PRODUCT_MATERIALS : "supports material"
    %% product_materials.material_profile_id -> material_profiles; 20261028080332_catalog_options.sql; spec-MFG-04.md §6 Product
    MATERIAL_PROFILES ||--o{ PRODUCT_MATERIALS : "grounds"
    %% product_options.product_version_id -> product_versions; 20261028080332_catalog_options.sql; spec-MFG-04.md §6 Product.options
    PRODUCT_VERSIONS ||--o{ PRODUCT_OPTIONS : "offers"
    %% product_options.print_method_id -> print_methods; 20261028080332_catalog_options.sql; spec-MFG-04.md §6 Product.options
    PRINT_METHODS |o..o{ PRODUCT_OPTIONS : "implements print option"
    %% product_sizes.product_version_id -> product_versions; 20261028080332_catalog_options.sql; S17 §3
    PRODUCT_VERSIONS ||--o{ PRODUCT_SIZES : "supports size"
    %% product_variant_images.product_id -> products; 20261123085944_mfg04_variant_images.sql; spec-MFG-04.md §5.6.3
    PRODUCTS ||--o{ PRODUCT_VARIANT_IMAGES : "photographed as"
    %% product_variant_images.material_profile_id -> material_profiles; 20261123085944_mfg04_variant_images.sql; spec-MFG-04.md §5.6.3
    MATERIAL_PROFILES ||--o{ PRODUCT_VARIANT_IMAGES : "in material"
    %% product_variant_images.asset_id -> assets; 20261123085944_mfg04_variant_images.sql; spec-MFG-04.md §5.6.3
    ASSETS ||--o{ PRODUCT_VARIANT_IMAGES : "photo file"
    %% product_versions.product_id -> products; 20261028075613_catalog_identity_foundation.sql; spec-MFG-04.md §6 ProductVersion
    PRODUCTS ||--o{ PRODUCT_VERSIONS : "has versions"
    %% product_versions.subcategory_code -> catalog_categories; 20261123070424_mfg04_catalogue_restructure.sql; spec-MFG-04.md §6 ProductVersion
    CATALOG_CATEGORIES |o..o{ PRODUCT_VERSIONS : "classifies"
    %% size_charts.product_version_id -> product_versions; 20261123070424_mfg04_catalogue_restructure.sql; spec-MFG-04.md §5.6.3
    PRODUCT_VERSIONS ||--o| SIZE_CHARTS : "measures"
    %% subcategory_model_images.subcategory_code -> catalog_categories; 20261124081452_mfg04_subcategory_model_images.sql; spec-MFG-05.md FR-016
    CATALOG_CATEGORIES ||--o{ SUBCATEGORY_MODEL_IMAGES : "model photo of"
    %% subcategory_model_images.asset_id -> assets; 20261124081452_mfg04_subcategory_model_images.sql; spec-MFG-05.md FR-016
    ASSETS ||--o{ SUBCATEGORY_MODEL_IMAGES : "photo file"
    %% volume_pricing_tiers.product_version_id -> product_versions; 20261028080332_catalog_options.sql; spec-MFG-04.md FR-006
    PRODUCT_VERSIONS ||--o{ VOLUME_PRICING_TIERS : "prices by quantity"

    %% MFG-05 Product Design
    %% assets.owner_user_id -> users; 20261028080332_catalog_options.sql; spec-MFG-04.md §6 Asset
    USERS |o..o{ ASSETS : "owns file"
    %% customer_provided_confirmations.design_version_id -> design_versions; 20261108032450_mfg05_s29_customer_import_confirmation_adjustment.sql; spec-MFG-05.md §6 CustomerProvidedConfirmation
    DESIGN_VERSIONS ||--o| CUSTOMER_PROVIDED_CONFIRMATIONS : "confirms source"
    %% customer_provided_confirmations.sales_interaction_id -> sales_interactions; 20261108032450_mfg05_s29_customer_import_confirmation_adjustment.sql; spec-MFG-05.md §6 CustomerProvidedConfirmation
    SALES_INTERACTIONS |o..o{ CUSTOMER_PROVIDED_CONFIRMATIONS : "evidenced by contact"
    %% design_placements.design_version_id -> design_versions; 20261031080509_design_self_save.sql; spec-MFG-05.md §6 DesignAsset variant
    DESIGN_VERSIONS ||--o{ DESIGN_PLACEMENTS : "places artwork"
    %% design_placements.asset_id -> assets; 20261031080509_design_self_save.sql; spec-MFG-05.md §6 DesignAsset variant
    ASSETS ||--o{ DESIGN_PLACEMENTS : "artwork file"
    %% design_request_assets.design_request_id -> design_requests; 20261031092540_design_request_submission.sql; spec-MFG-05.md FR-006
    DESIGN_REQUESTS ||--o{ DESIGN_REQUEST_ASSETS : "has attachments"
    %% design_request_assets.asset_id -> assets; 20261031092540_design_request_submission.sql; spec-MFG-05.md FR-006
    ASSETS ||--o{ DESIGN_REQUEST_ASSETS : "attachment file"
    %% design_requests.customer_id -> users; 20261031092540_design_request_submission.sql; spec-MFG-05.md §6 DesignRequest
    USERS ||--o{ DESIGN_REQUESTS : "submits"
    %% design_requests.product_id -> products; 20261031092540_design_request_submission.sql; spec-MFG-05.md §6 DesignRequest
    PRODUCTS ||--o{ DESIGN_REQUESTS : "is requested for"
    %% design_requests.product_version_id -> product_versions; 20261031092540_design_request_submission.sql; spec-MFG-05.md §6 DesignRequest
    PRODUCT_VERSIONS ||--o{ DESIGN_REQUESTS : "requested on version"
    %% design_requests.assignee_staff_id -> staff_accounts; 20261031092540_design_request_submission.sql; spec-MFG-05.md §6 DesignRequest
    STAFF_ACCOUNTS |o..o{ DESIGN_REQUESTS : "is assigned to"
    %% design_requests.fee_order_id -> orders; 20261108210000_order_design_fee_allocation.sql; spec-MFG-05.md §6 DesignRequest
    ORDERS |o..o{ DESIGN_REQUESTS : "fee charged on"
    %% design_requests.consultation_id -> sales_consultations; 20261127134106_mfg08_design_request_lead_link.sql; spec-MFG-05.md §6 DesignRequest
    SALES_CONSULTATIONS |o..o{ DESIGN_REQUESTS : "belongs to lead"
    %% design_service_cancellations.customer_id -> users; 20261219090100_cancellation_requests.sql; spec-MFG-05.md §6 DesignServiceCancellation
    USERS ||--o{ DESIGN_SERVICE_CANCELLATIONS : "cancels service"
    %% design_service_cancellations.order_id -> orders; 20261219090100_cancellation_requests.sql; spec-MFG-05.md §6 DesignServiceCancellation
    ORDERS |o..o{ DESIGN_SERVICE_CANCELLATIONS : "cancels service order"
    %% design_service_cancellations.design_request_id -> design_requests; 20261219090100_cancellation_requests.sql; spec-MFG-05.md §6 DesignServiceCancellation
    DESIGN_REQUESTS |o..o{ DESIGN_SERVICE_CANCELLATIONS : "cancels request"
    %% design_version_mockups.design_version_id -> design_versions; 20261217094303_design_request_contact_and_proof_mockup.sql; spec-MFG-05.md §6 FinalDesignFile
    DESIGN_VERSIONS ||--o| DESIGN_VERSION_MOCKUPS : "publishes final files"
    %% design_version_mockups.asset_id -> assets; 20261217094303_design_request_contact_and_proof_mockup.sql; spec-MFG-05.md §6 FinalDesignFile
    ASSETS ||--o{ DESIGN_VERSION_MOCKUPS : "final file"
    %% design_versions.design_id -> designs; 20261031080509_design_self_save.sql; spec-MFG-05.md §6 DesignVersion
    DESIGNS ||--o{ DESIGN_VERSIONS : "has versions"
    %% design_versions.product_version_id -> product_versions; 20261031080509_design_self_save.sql; spec-MFG-05.md §6 DesignVersion
    PRODUCT_VERSIONS ||--o{ DESIGN_VERSIONS : "built on version"
    %% designs.customer_id -> users; 20261031080509_design_self_save.sql; spec-MFG-05.md §6 Design
    USERS ||--o{ DESIGNS : "owns"
    %% designs.product_id -> products; 20261031080509_design_self_save.sql; spec-MFG-05.md §6 Design
    PRODUCTS ||--o{ DESIGNS : "customizes"
    %% designs.source_design_request_id -> design_requests; 20261031080509_design_self_save.sql; spec-MFG-05.md §6 Design
    DESIGN_REQUESTS |o..o{ DESIGNS : "produces"
    %% product_mockup_templates.product_version_id -> product_versions; 20261028163927_catalog_calibrated_templates.sql; spec-MFG-05.md §6 ProductMockupTemplate
    PRODUCT_VERSIONS ||--o{ PRODUCT_MOCKUP_TEMPLATES : "renders through"
    %% product_mockup_templates.base_asset_id -> assets; 20261028163927_catalog_calibrated_templates.sql; spec-MFG-05.md §6 ProductMockupTemplate
    ASSETS ||--o{ PRODUCT_MOCKUP_TEMPLATES : "base image"

    %% MFG-06 Order & Payment
    %% cancellation_requests.order_id -> orders; 20261218140000_cancellation_requests.sql; spec-MFG-06.md §6 CancellationRequest
    ORDERS ||--o{ CANCELLATION_REQUESTS : "requests cancellation"
    %% order_buyer_ids.order_id -> orders; 20261218220000_order_buyer_contact.sql; spec-MFG-06.md §6 OrderBuyerId
    ORDERS ||--o| ORDER_BUYER_IDS : "keeps citizen ID"
    %% order_design_files.order_id -> orders; 20261219090000_design_service_offline_and_order_files.sql; spec-MFG-06.md §6 OrderDesignFiles
    ORDERS ||--o| ORDER_DESIGN_FILES : "keeps design files"
    %% order_events.order_id -> orders; 20261107005429_mfg06_order_payment_core.sql; spec-MFG-06.md §6 OrderTimelineEvent
    ORDERS ||--o{ ORDER_EVENTS : "records timeline"
    %% order_quotes.customer_id -> users; 20261107010437_mfg06_server_quotes.sql; spec-MFG-06.md §6 Quote
    USERS ||--o{ ORDER_QUOTES : "requests"
    %% order_quotes.design_id -> designs; 20261107010437_mfg06_server_quotes.sql; spec-MFG-06.md §6 Quote
    DESIGNS ||--o{ ORDER_QUOTES : "prices design"
    %% order_quotes.design_version_id -> design_versions; 20261107010437_mfg06_server_quotes.sql; spec-MFG-06.md §6 Quote
    DESIGN_VERSIONS ||--o{ ORDER_QUOTES : "prices version"
    %% order_quotes.product_version_id -> product_versions; 20261107010437_mfg06_server_quotes.sql; spec-MFG-06.md §6 Quote
    PRODUCT_VERSIONS ||--o{ ORDER_QUOTES : "snapshots product"
    %% order_quotes.order_id -> orders; 20261107020938_mfg06_r4_completion.sql; spec-MFG-06.md §6 Quote
    ORDERS |o..o{ ORDER_QUOTES : "revises order"
    %% order_quotes.replaces_quote_id -> order_quotes; 20261110135703_mfg10_r7_flexible_terms.sql; spec-MFG-06.md §6 Quote
    ORDER_QUOTES |o..o| ORDER_QUOTES : "replaces"
    %% order_quotes.quote_request_id -> quote_requests; 20261222120000_dony_quote_requests.sql; spec-MFG-06.md §6 Quote
    QUOTE_REQUESTS |o..o{ ORDER_QUOTES : "orders at Dony price"
    %% order_refunds.order_id -> orders; 20261108155554_mfg06_r6_cancellation_refunds.sql; spec-MFG-06.md §6 OrderRefund
    ORDERS ||--o{ ORDER_REFUNDS : "refunds order"
    %% order_refunds.payment_attempt_id -> payment_attempts; 20261108155554_mfg06_r6_cancellation_refunds.sql; spec-MFG-06.md §6 OrderRefund
    PAYMENT_ATTEMPTS ||--o{ ORDER_REFUNDS : "refunds payment"
    %% order_samples.order_id -> orders; 20261107020938_mfg06_r4_completion.sql; spec-MFG-06.md §6 ProductionSample
    ORDERS ||--o{ ORDER_SAMPLES : "has sample cycles"
    %% order_samples.design_version_id -> design_versions; 20261107020938_mfg06_r4_completion.sql; spec-MFG-06.md §6 ProductionSample
    DESIGN_VERSIONS ||--o{ ORDER_SAMPLES : "samples version"
    %% orders.customer_id -> users; 20261107005429_mfg06_order_payment_core.sql; spec-MFG-06.md §6 Order, BuyerOrganization snapshot
    USERS ||--o{ ORDERS : "places"
    %% orders.design_id -> designs; 20261107005429_mfg06_order_payment_core.sql; spec-MFG-06.md §6 Order, BuyerOrganization snapshot
    DESIGNS ||--o{ ORDERS : "orders design"
    %% orders.design_version_id -> design_versions; 20261107005429_mfg06_order_payment_core.sql; spec-MFG-06.md §6 Order, BuyerOrganization snapshot
    DESIGN_VERSIONS ||--o{ ORDERS : "freezes version"
    %% orders.product_version_id -> product_versions; 20261107005429_mfg06_order_payment_core.sql; spec-MFG-06.md §6 Order, BuyerOrganization snapshot
    PRODUCT_VERSIONS ||--o{ ORDERS : "freezes product"
    %% payment_attempts.order_id -> orders; 20261107005429_mfg06_order_payment_core.sql; spec-MFG-06.md §6 PaymentTransaction
    ORDERS ||--o{ PAYMENT_ATTEMPTS : "has payment attempts"
    %% payment_attempts.customer_id -> users; 20261107005429_mfg06_order_payment_core.sql; spec-MFG-06.md §6 PaymentTransaction
    USERS ||--o{ PAYMENT_ATTEMPTS : "pays"
    %% quote_request_prices.quote_request_id -> quote_requests; 20261222180000_quote_history.sql; spec-MFG-06.md §6 QuoteRequestPrice
    QUOTE_REQUESTS ||--o{ QUOTE_REQUEST_PRICES : "keeps each price"
    %% quote_requests.customer_id -> users; 20261222120000_dony_quote_requests.sql; spec-MFG-06.md §6 QuoteRequest
    USERS ||--o{ QUOTE_REQUESTS : "asks Dony for a price"
    %% quote_requests.design_id -> designs; 20261222120000_dony_quote_requests.sql; spec-MFG-06.md §6 QuoteRequest
    DESIGNS ||--o{ QUOTE_REQUESTS : "price asked for design"
    %% quote_requests.design_version_id -> design_versions; 20261222120000_dony_quote_requests.sql; spec-MFG-06.md §6 QuoteRequest
    DESIGN_VERSIONS ||--o{ QUOTE_REQUESTS : "price asked for version"
    %% quote_requests.product_version_id -> product_versions; 20261222120000_dony_quote_requests.sql; spec-MFG-06.md §6 QuoteRequest
    PRODUCT_VERSIONS ||--o{ QUOTE_REQUESTS : "snapshots product"

    %% MFG-08 Sales
    %% customer_assignments.customer_id, sales_user_id -> users; 20261107125950_mfg07_assigned_sales_order_scope.sql; spec-MFG-08.md §6 CustomerAssignment
    USERS ||--o{ CUSTOMER_ASSIGNMENTS : "assigns Sales owner"
    %% sales_admin_reviews.consultation_id -> sales_consultations; 20261108180000_mfg08_review_and_notes.sql; spec-MFG-08.md §6 AdminReview
    SALES_CONSULTATIONS ||--o{ SALES_ADMIN_REVIEWS : "requests decisions"
    %% sales_assignment_history.consultation_id -> sales_consultations; 20261108120000_mfg08_crm_foundation.sql; spec-MFG-08.md §6 CustomerAssignment
    SALES_CONSULTATIONS ||--o{ SALES_ASSIGNMENT_HISTORY : "records owners"
    %% sales_assignment_history.staff_account_id -> staff_accounts; 20261108120000_mfg08_crm_foundation.sql; spec-MFG-08.md §6 CustomerAssignment
    STAFF_ACCOUNTS ||--o{ SALES_ASSIGNMENT_HISTORY : "owns lead"
    %% sales_case_first_orders.design_request_id -> design_requests; 20261212154000_claim_first_sales_case_order.sql; spec-MFG-08.md BR-012
    DESIGN_REQUESTS ||--o| SALES_CASE_FIRST_ORDERS : "first order of request"
    %% sales_case_first_orders.order_id -> orders; 20261212154000_claim_first_sales_case_order.sql; spec-MFG-08.md BR-012
    ORDERS ||--o| SALES_CASE_FIRST_ORDERS : "is first order"
    %% sales_consultations.customer_id -> users; 20261108120000_mfg08_crm_foundation.sql; spec-MFG-08.md §6 Consultation
    USERS ||--o{ SALES_CONSULTATIONS : "becomes a lead"
    %% sales_consultations.owner_staff_id -> staff_accounts; 20261108120000_mfg08_crm_foundation.sql; spec-MFG-08.md §6 Consultation
    STAFF_ACCOUNTS |o..o{ SALES_CONSULTATIONS : "owns lead"
    %% sales_interactions.consultation_id -> sales_consultations; 20261108160000_mfg08_stage_gates.sql; spec-MFG-08.md §6 InteractionLog
    SALES_CONSULTATIONS ||--o{ SALES_INTERACTIONS : "records contact"
    %% sales_lead_designs.consultation_id -> sales_consultations; 20261127175025_mfg08_lead_designs_readiness.sql; spec-MFG-08.md §6 LeadDesignLink
    SALES_CONSULTATIONS ||--o{ SALES_LEAD_DESIGNS : "scopes designs"
    %% sales_lead_designs.design_id -> designs; 20261127175025_mfg08_lead_designs_readiness.sql; spec-MFG-08.md §6 LeadDesignLink
    DESIGNS ||--o{ SALES_LEAD_DESIGNS : "is scoped by leads"
    %% sales_notes.consultation_id -> sales_consultations; 20261108180000_mfg08_review_and_notes.sql; spec-MFG-08.md §6 InternalNote
    SALES_CONSULTATIONS ||--o{ SALES_NOTES : "has staff notes"
    %% sales_stage_history.consultation_id -> sales_consultations; 20261127173110_mfg08_pipeline_board_profile.sql; spec-MFG-08.md §6 StageHistory
    SALES_CONSULTATIONS ||--o{ SALES_STAGE_HISTORY : "records stage changes"

    %% MFG-09 Contract Management
    %% contract_signing_challenges.user_id -> users; 20261111161454_mfg09_r6_signing_challenges.sql; spec-MFG-09.md §6 SigningChallenge
    USERS ||--o{ CONTRACT_SIGNING_CHALLENGES : "receives signing code"
    %% contract_signing_challenges.contract_id -> order_contracts; 20261111161454_mfg09_r6_signing_challenges.sql; spec-MFG-09.md §6 SigningChallenge
    ORDER_CONTRACTS ||--o{ CONTRACT_SIGNING_CHALLENGES : "signing code for"
    %% contract_template_versions.template_id -> contract_templates; 20261111155919_mfg09_r6_contract_templates.sql; spec-MFG-09.md §6 ContractTemplate
    CONTRACT_TEMPLATES ||--o{ CONTRACT_TEMPLATE_VERSIONS : "has versions"
    %% order_contracts.order_id -> orders; 20261107005429_mfg06_order_payment_core.sql; spec-MFG-09.md §6 Contract, SignatureEvidence
    ORDERS ||--o{ ORDER_CONTRACTS : "has contract versions"
    %% order_contracts.signer_user_id -> users; 20261107005429_mfg06_order_payment_core.sql; spec-MFG-09.md §6 Contract, SignatureEvidence
    USERS |o..o{ ORDER_CONTRACTS : "signs"
    %% order_contracts.approved_sample_id -> order_samples; 20261107020938_mfg06_r4_completion.sql; spec-MFG-09.md §6 Contract, SignatureEvidence
    ORDER_SAMPLES |o..o{ ORDER_CONTRACTS : "binds approved sample"
    %% order_contracts.template_id,template_version -> contract_template_versions; 20261111155919_mfg09_r6_contract_templates.sql; spec-MFG-09.md §6 Contract, SignatureEvidence
    CONTRACT_TEMPLATE_VERSIONS |o..o{ ORDER_CONTRACTS : "generated from"

    %% MFG-10 Batch
    %% batch_registrations.order_id -> orders; 20261218090000_batch_production.sql; spec-MFG-10.md §6 BatchRegistration
    ORDERS ||--o| BATCH_REGISTRATIONS : "registers order"
    %% batch_registrations.batch_id -> batches; 20261218090000_batch_production.sql; spec-MFG-10.md §6 BatchRegistration
    BATCHES ||--o{ BATCH_REGISTRATIONS : "contains"
    %% batch_ship_together.batch_id -> batches; 20261222232000_batch_ship_together.sql; spec-MFG-10.md §6 BatchShipTogether
    BATCHES ||--o{ BATCH_SHIP_TOGETHER : "sews extra order"
    %% batch_ship_together.order_id -> orders; 20261222232000_batch_ship_together.sql; spec-MFG-10.md §6 BatchShipTogether
    ORDERS ||--o{ BATCH_SHIP_TOGETHER : "added to a batch run"
    %% batches.product_id -> products; 20261218090000_batch_production.sql; spec-MFG-10.md §6 Batch
    PRODUCTS ||--o{ BATCHES : "batches product"
    %% batches.material_profile_id -> material_profiles; 20261222242000_batch_foreign_keys.sql; spec-MFG-10.md §6 Batch
    MATERIAL_PROFILES ||--o{ BATCHES : "batches material"
    %% batches.capacity_profile_id -> production_capacity_profiles; 20261218090000_batch_production.sql; spec-MFG-10.md §6 Batch
    PRODUCTION_CAPACITY_PROFILES ||--o{ BATCHES : "uses capacity"
    %% production_capacity_profiles.material_profile_id -> material_profiles; 20261110132735_mfg10_r7_flexibility_capacity.sql; spec-MFG-10.md §6 ProductionCapacityProfile
    MATERIAL_PROFILES ||--o{ PRODUCTION_CAPACITY_PROFILES : "capacity for material"

    %% MFG-11 Data Analytics
    %% analytics_checkouts.journey_id -> analytics_journeys; 20261110130841_mfg11_checkout_attribution.sql; spec-MFG-11.md §5.3
    ANALYTICS_JOURNEYS ||--o| ANALYTICS_CHECKOUTS : "continues to checkout"
    %% analytics_checkouts.design_id -> designs; 20261110130841_mfg11_checkout_attribution.sql; spec-MFG-11.md §5.3
    DESIGNS ||--o{ ANALYTICS_CHECKOUTS : "checks out"
    %% analytics_conversations.user_id -> users; 20261222230000_analytics_conversations.sql; spec-MFG-11.md §6 AnalyticsConversation
    USERS ||--o{ ANALYTICS_CONVERSATIONS : "chats with Analytics AI"
    %% analytics_design_attribution.design_id -> designs; 20261110084215_mfg11_journey_attribution.sql; spec-MFG-11.md §5.3
    DESIGNS ||--o| ANALYTICS_DESIGN_ATTRIBUTION : "attributes design"
    %% analytics_design_attribution.journey_id -> analytics_journeys; 20261110084215_mfg11_journey_attribution.sql; spec-MFG-11.md §5.3
    ANALYTICS_JOURNEYS ||--o{ ANALYTICS_DESIGN_ATTRIBUTION : "creates design in"
    %% analytics_design_attribution.first_version_id -> design_versions; 20261110084215_mfg11_journey_attribution.sql; spec-MFG-11.md §5.3
    DESIGN_VERSIONS ||--o{ ANALYTICS_DESIGN_ATTRIBUTION : "first version"
    %% analytics_export_requests.result_id -> analytics_results; 20261109093516_mfg11_analytics_exports.sql; spec-MFG-11.md §6 ExportRequest
    ANALYTICS_RESULTS ||--o{ ANALYTICS_EXPORT_REQUESTS : "pins export"
    %% analytics_journeys.customer_id -> users; 20261110084215_mfg11_journey_attribution.sql; spec-MFG-11.md §6
    USERS ||--o{ ANALYTICS_JOURNEYS : "starts journey"
    %% analytics_journeys.product_id -> products; 20261110084215_mfg11_journey_attribution.sql; spec-MFG-11.md §6
    PRODUCTS ||--o{ ANALYTICS_JOURNEYS : "journey for"
    %% analytics_journeys.product_entry_id -> analytics_product_entries; 20261110084215_mfg11_journey_attribution.sql; spec-MFG-11.md §6
    ANALYTICS_PRODUCT_ENTRIES |o..o{ ANALYTICS_JOURNEYS : "starts from entry"
    %% analytics_journeys.origin_design_id -> designs; 20261110084215_mfg11_journey_attribution.sql; spec-MFG-11.md §6
    DESIGNS |o..o{ ANALYTICS_JOURNEYS : "reorders design"
    %% analytics_order_attribution.order_id -> orders; 20261110130841_mfg11_checkout_attribution.sql; spec-MFG-11.md §5.3
    ORDERS ||--o| ANALYTICS_ORDER_ATTRIBUTION : "attributes order"
    %% analytics_order_attribution.journey_id -> analytics_checkouts; 20261110130841_mfg11_checkout_attribution.sql; spec-MFG-11.md §5.3
    ANALYTICS_CHECKOUTS ||--o{ ANALYTICS_ORDER_ATTRIBUTION : "orders from checkout"
    %% analytics_order_attribution.quote_id -> analytics_quote_attribution; 20261110130841_mfg11_checkout_attribution.sql; spec-MFG-11.md §5.3
    ANALYTICS_QUOTE_ATTRIBUTION ||--o| ANALYTICS_ORDER_ATTRIBUTION : "orders attributed quote"
    %% analytics_product_entries.customer_id -> users; 20261110011320_mfg11_product_entries.sql; spec-MFG-11.md §6 ProductEntry / Journey attribution
    USERS ||--o{ ANALYTICS_PRODUCT_ENTRIES : "enters product"
    %% analytics_product_entries.product_id -> products; 20261110011320_mfg11_product_entries.sql; spec-MFG-11.md §6 ProductEntry / Journey attribution
    PRODUCTS ||--o{ ANALYTICS_PRODUCT_ENTRIES : "entry for"
    %% analytics_quote_attribution.quote_id -> order_quotes; 20261110130841_mfg11_checkout_attribution.sql; spec-MFG-11.md §5.3
    ORDER_QUOTES ||--o| ANALYTICS_QUOTE_ATTRIBUTION : "attributes quote"
    %% analytics_quote_attribution.journey_id -> analytics_checkouts; 20261110130841_mfg11_checkout_attribution.sql; spec-MFG-11.md §5.3
    ANALYTICS_CHECKOUTS ||--o{ ANALYTICS_QUOTE_ATTRIBUTION : "quotes from checkout"

    %% MFG-12 System Operations
    %% audit_events.actor_id -> users; 20261111100100_mfg03_staff_accounts.sql; spec-MFG-12.md §6 AuditEvent
    USERS |o..o{ AUDIT_EVENTS : "acts in"
    %% system_configs.actor_id -> users; 20261111103440_mfg12_configuration_and_logs.sql; spec-MFG-12.md §6 SystemConfig
    USERS |o..o{ SYSTEM_CONFIGS : "activates"

    %% Business tables with no foreign key to another business table
    %% batch_settings: 20261219100000_batch_settings.sql; spec-MFG-10.md §6 BatchSettings
    BATCH_SETTINGS {
        boolean singleton PK
    }
    %% production_holidays: 20261219100000_batch_settings.sql; spec-MFG-10.md §5.2
    PRODUCTION_HOLIDAYS {
        date holiday_on PK
    }
```

## Type conflicts and decisions needed

| Table/field | Conflicting declarations | Sources | Decision |
|---|---|---|---|
| Staff name and email | Repeated on StaffAccount and User | `spec-MFG-01.md §6`; `spec-MFG-03.md §6` | Stored only on `users`; `staff_accounts.user_id` is one-to-one. Same in the migrations. |
| Product material | Singular label and several materials | `spec-MFG-04.md §6`; §5.5 | `product_materials` rows reference `material_profiles`; `material_label` and `material_code` are both unique. |
| Buyer organisation | Snapshot only, not a tenant | `spec-MFG-06.md §6`; `S30 §3` | Buyer fields are embedded in `orders` and the contract text; no organisation table. |
| Cancellation | 2026-11 model had no cancellation table | `spec-MFG-06.md §5.1 FR-007` (F-PAY-007); `spec-MFG-05.md §6 DesignServiceCancellation` | The migrations add `cancellation_requests` (order cancellation) and `design_service_cancellations` (paid design service); the 2026-11 decision is superseded. |
| Size quantities | Child rows in the 2026-11 model | `spec-MFG-06.md §6 Quote/Order` | `order_quotes.request_json` and `orders.size_quantities` (`jsonb`) hold the size split; no child table. |
| Signature evidence | Separate entity in the 2026-11 model | `spec-MFG-09.md §6 SignatureEvidence` | Stored in `order_contracts.signature_evidence` (`jsonb`) together with `signer_user_id`, `typed_full_name` and `content_sha256`. |
| Order quote cycle | Separate entity in the 2026-11 model | `spec-MFG-06.md §6` | `order_quotes.order_id`, `revision_cycle` and `replaces_quote_id` plus `order_samples.cycle` record each sample-revision cycle. |
| Contract template version | Template carried a version number only | `spec-MFG-09.md §6 ContractTemplate` | `contract_template_versions` keeps each immutable body; `contract_templates.status` is `{Draft,Active,Archived}` (renamed from the earlier `Published`). |
| Product/order change over time | Current Product versus transaction snapshot | `spec-MFG-04.md §5.2 BR-006`; `spec-MFG-06.md §6` | Orders keep `product_version_id` plus name/SKU snapshots and the design version; a later catalogue edit does not rewrite an order. |

## Natural keys to confirm

Natural keys below are enforced by a unique constraint or unique index in `supabase/migrations/`. A per-table unique constraint that only enforces one active record or one-to-one cardinality is not listed as a natural key.

| Table | Natural key | Evidence | Decision |
|---|---|---|---|
| `users` | normalized `email` | unique `(email)`, `20261028045834_identity_session_foundation.sql`; `spec-MFG-01.md §5.2 BR-001` | Confirmed. |
| `products` | `sku` | unique `(sku)`; `spec-MFG-04.md §5.2 BR-001` | Confirmed, unique across the Dony catalogue. |
| `orders` | `order_number` | unique `(order_number)`; `spec-MFG-06.md §5.2 BR-017` | Confirmed, never reused. |
| `material_profiles` | `material_label`; `material_code` | two unique constraints; `spec-MFG-04.md §6 MaterialProfile` | Confirmed. |
| `print_methods` | `name`; `code` | two unique constraints; `spec-MFG-04.md §6` | Confirmed. |
| `catalog_categories` | `code` (primary key) | `spec-MFG-04.md §6`; catalogue category migrations | Confirmed; codes are fixed. |
| `contract_templates` | `lower(btrim(name))` | unique index; `spec-MFG-09.md §6 ContractTemplate` | Confirmed; the name is unique ignoring case and outer spaces. |
| `contract_template_versions` | `(template_id, version)` | primary key; `spec-MFG-09.md §5.2 BR-002` | Confirmed; each version is immutable. |
| `notifications` | `(source_event_id, recipient_user_id)` | unique constraint; `spec-MFG-01.md §6 Notification` | Confirmed for deduplication. |
| `order_contracts` | `(order_id, version)`; `pdf_storage_key` | unique constraints; `spec-MFG-09.md §6 Contract` | Confirmed. |
| `payment_attempts` | one Pending `(order_id, purpose)` | partial unique index where `status = 'Pending'`; `spec-MFG-06.md §5.2 BR-005` | Conditional uniqueness, not a permanent identity. |
| `production_capacity_profiles` | active `(production_type_key, material_profile_id)` | partial unique index where `active`; `spec-MFG-10.md §5.2` | Conditional uniqueness. |
| `system_configs` | `version` (primary key); `config_id` unique | `spec-MFG-12.md §6 SystemConfig` | Each save adds a version. |

### Tables without another specification-supported natural key

The other tables use a surrogate `uuid` key (or the parent key for one-to-one tables such as `order_buyer_ids`, `order_design_files`, `design_version_mockups`, `product_english_copy`, `batch_registrations` and `sales_case_first_orders`). Unique rules such as one open lead per Customer (`sales_consultations`), one active assignment per Customer (`customer_assignments`), one open cancellation per order (`cancellation_requests`), one live batch run per order (`batch_ship_together`) and one size, colour or option per product version are operational constraints, not natural keys. No natural key is added by inference.

## Ownership and attribute traceability

Every table in `app_private` has exactly one owner module. The owner maintains the table definition and its constraints; another module may reference it by foreign key or through the owner's functions, but that does not make it a second owner.

| Owner module | Tables owned exactly once |
|---|---|
| MFG-01 | `notifications`, `users`; Technical: `email_delivery_attempts`, `login_limits`, `one_time_tokens`, `outbox_events`, `password_recovery_requests`, `registration_limits`, `sessions`, `verification_limits` |
| MFG-02 | None; profile changes use MFG-01 identity tables (`users`, Supabase Auth). |
| MFG-03 | `staff_accounts`, `staff_invitations`; Technical: `staff_admin_commands` |
| MFG-04 | `catalog_account_conversations`, `catalog_categories`, `compare_groups`, `fabric_colors`, `industries`, `material_print_overrides`, `material_profiles`, `print_areas`, `print_methods`, `print_shapes`, `product_colors`, `product_english_copy`, `product_images`, `product_industries`, `product_material_colors`, `product_materials`, `product_options`, `product_sizes`, `product_variant_images`, `product_versions`, `products`, `size_charts`, `subcategory_model_images`, `volume_pricing_tiers`; Legacy: `catalog_conversations`; Technical: `catalog_ai_budgets`, `catalog_ai_leases`, `catalog_mutations` |
| MFG-05 | `assets`, `customer_provided_confirmations`, `design_placements`, `design_request_assets`, `design_requests`, `design_service_cancellations`, `design_version_mockups`, `design_versions`, `designs`, `product_mockup_templates`; Legacy: `customer_approvals`, `design_feedback`, `staff_replies`; Technical: `design_mutations` |
| MFG-06 | `cancellation_requests`, `order_buyer_ids`, `order_design_files`, `order_events`, `order_quotes`, `order_refunds`, `order_samples`, `orders`, `payment_attempts`, `quote_request_prices`, `quote_requests`; Technical: `order_idempotency`, `order_number_counters` |
| MFG-07 | None; it moves MFG-06 `orders` through fulfilment and writes `order_events` and `order_samples` through MFG-06 functions. |
| MFG-08 | `customer_assignments`, `sales_admin_reviews`, `sales_assignment_history`, `sales_case_first_orders`, `sales_consultations`, `sales_interactions`, `sales_lead_designs`, `sales_notes`, `sales_stage_history`; Technical: `sales_commands` |
| MFG-09 | `contract_signing_challenges`, `contract_template_versions`, `contract_templates`, `order_contracts` |
| MFG-10 | `batch_registrations`, `batch_settings`, `batch_ship_together`, `batches`, `production_capacity_profiles`, `production_holidays`; Legacy: `batch_memberships`, `flexible_preferences`, `individual_production_plans`, `production_batches`, `production_notice_settings`, `production_readiness`, `production_risk_notices`, `production_wait_notices` |
| MFG-11 | `analytics_checkouts`, `analytics_conversations`, `analytics_design_attribution`, `analytics_export_requests`, `analytics_journeys`, `analytics_order_attribution`, `analytics_product_entries`, `analytics_quote_attribution`, `analytics_results` |
| MFG-12 | `audit_events`, `system_configs` |

`assets` is owned by MFG-05 and referenced by MFG-04, MFG-06, MFG-09 and MFG-10; `outbox_events` and `notifications` are owned by MFG-01 while every module writes events; `order_events` is owned by MFG-06 while MFG-07 adds fulfilment events. These choices do not change the business-rule owner named in the specifications.

Every attribute in the Tables catalogue is a column created or altered in `supabase/migrations/`. Section 3 of each `data-model-MFG-xx.md` lists the column types and the migrations that created and later changed each owned table.

## Diagram and schema check

| Check | Result on 2026-12-22 | How it is kept aligned |
|---|---:|---|
| Tables in `app_private` after replaying `supabase/migrations/` (209 files, to `20261222253000_order_owner_answers.sql`) | 107 | The `## Tables` catalogue lists every table once. Spec sync 2 added `product_english_copy`, `quote_requests`, `quote_request_prices` and `batch_ship_together`; `20261222233000_vector_logo.sql` and `20261222250000_order_sleeve_images.sql` add columns only. |
| Business tables | 79 | Shown in the ERD. |
| Legacy tables kept for older records | 12 | Listed in the ERD header comment and in the catalogue; not drawn. |
| Technical tables | 16 | Listed in the ERD header comment and in the catalogue; not drawn. |
| Mermaid ERD entities | 79 | `data/03-erd.mmd` is the canonical diagram; the Mermaid block above is a verbatim copy. |
| Mermaid ERD relationships | 133 | One line per business-to-business foreign key group, each with a comment naming the column, the migration and the specification section. |
| Seed CSV tables (`data/seed/`) | 86 | All 79 business tables plus 7 technical or legacy tables; `data/seed/excluded-tables.json` lists the other 21 with a reason. Regenerated on 2026-12-22 (C-19). |
| Schema script (`data/schema/current-schema.sql`) | 107 | Generated from `supabase/migrations/` by `check_data_package.py --write-schema`. |

The ERD was checked with Mermaid 11.17.2 (parse and render in Chromium) on 2026-12-22, parsed again after `analytics_conversations` was added, and rendered again with `@mermaid-js/mermaid-cli` 12.2.0 after spec sync 2. `uv run data/tools/check_data_package.py` replays the migrations and compares the catalogue, the ERD, the schema script and the seed with them. The migration replay ignores tables that a migration creates and drops inside one file (temporary helper tables) and applies the dynamic `DO` blocks that drop old `product_options` and `individual_production_plans` checks.

The live Supabase project and the repository migrations were not identical at spec-sync step 6 (recorded in `docs/build/spec-sync.md` section 4.7, C-21). Spec sync 2 brought 20 more migrations into the repository, including several that were then remote-only (`add_lead_form`, `dony_quote_requests`, `lead_account_invite`, `pipeline_card_contact`, `sample_dispatch_grant`, `batch_hidden_products`, `catalog_english_content`, `expand_catalog_colours`). A read-only name-by-name comparison with the live project on 2026-12-22 still finds 12 migration names only on the live database (for example `design_service_cancellations`, `design_service_pay_and_cancel`, `vector_logo`) and 6 only in the repository (for example `cancel_pay_and_cancel`, `catalog_print_zones`); the live version numbers also differ from the repository file names. This data model follows the repository migrations.

## Normalization check and deliberate exceptions

| Deliberate exception or structure | Why it remains | Upkeep rule |
|---|---|---|
| Order snapshots (`product_name_snapshot`, `sku_snapshot`, buyer and delivery fields, prices) and contract content | Commercial records keep what the Customer approved after a catalogue or profile change. | Write once with the order or contract; never rewrite from current tables. |
| `order_buyer_ids` one-to-one with `orders` | Reading an order must never return the citizen ID. | Written with the order; joined only for contract generation and the last four digits. |
| Size quantities in `order_quotes.request_json` and `orders.size_quantities` | The size split is read and written as one value with the quote or order. | Validated by the order functions; totals are stored in the money columns. |
| `order_contracts.signature_evidence` | The acknowledgement is one immutable record per contract version. | Written once at signing with `signed_at`, `typed_full_name` and `content_sha256`. |
| `design_versions.configuration_json`, mockup-template JSON, catalogue rule JSON, `system_configs.typed_values` | Bounded rule or rendering data owned by one module. | Validated at the owning module boundary; not a second source for a relational fact. |
| Asset ID arrays (`order_design_files.logo_asset_ids`/`extra_asset_ids`, `design_version_mockups.extra_asset_ids`, `design_feedback.attachment_ids`) | Ordered lists of extra files for one record. | No foreign key on array elements; the owning function checks each asset. |
| `outbox_events.payload_json`, `audit_events.redacted_details_json` | Bounded event and diagnostic payloads. | Size checked in the database; secrets and private CRM data are excluded. |
| Legacy v4.2 production tables and the retired review loop | Older orders and designs still reference them. | Read-only for new work; listed as Legacy and left out of the ERD. |
| Session-only try-on and AI chat values | Personal try-on photos and results are not stored; Dony AI keeps only conversation text for signed-in Customers (`catalog_account_conversations`); Analytics AI keeps redacted questions and final aggregate answers per Sales Admin (`analytics_conversations`). | Keep try-on data out of every table. |

## Business-rule enforcement map

Rule IDs in a range are enforced by the named boundary; every mutation also runs the owning module's authorization, version and idempotency checks (database functions in `app_private`).

| Source rules | Named enforcement point | Persisted evidence / validation |
|---|---|---|
| MFG-01 BR-001 | Supabase Auth plus `users.email` unique constraint | Normalized email and User row. |
| MFG-01 BR-002, BR-008 | Server-side session and role guard | Supabase Auth session; active `staff_accounts` role set. |
| MFG-01 BR-003–BR-005, BR-007, BR-009 | Supabase Auth and the identity functions | `password_recovery_requests`, `login_limits`, `registration_limits`, `verification_limits`; no raw secret column. |
| MFG-01 BR-006 | Shared mutation boundary | Version columns and `outbox_events`. |
| MFG-02 BR-001–BR-006 | Profile functions | `users.version`, pending staff email fields, `outbox_events`. |
| MFG-03 BR-001–BR-007 | Staff-administration functions | `staff_accounts`, `staff_invitations`, `staff_admin_commands`, `audit_events`. |
| MFG-04 BR-001–BR-018 | Catalogue write, search and quote-calculation functions | Product/version children, `catalog_mutations`, price tiers, unit cost and 30% margin check. |
| MFG-05 BR-001–BR-012 | Design and design-request functions | `design_versions`, `design_requests`, `design_service_cancellations`, `design_version_mockups`, `design_mutations`. |
| MFG-06 BR-001–BR-019 | Order and payment state machine | `orders`, `order_quotes`, `quote_requests`, `quote_request_prices`, `order_samples`, `payment_attempts`, `order_refunds`, `cancellation_requests`, `order_events`, `order_idempotency`. |
| MFG-07 BR-001–BR-005 | Fulfilment transition functions | `orders` status and evidence columns, `order_events`. |
| MFG-08 BR-001–BR-011 | CRM assignment and pipeline functions | `customer_assignments`, `sales_consultations`, `sales_*` history tables, `sales_commands`. |
| MFG-09 BR-001–BR-005 | Contract generation and signing functions | `order_contracts`, `contract_template_versions`, `contract_signing_challenges`. |
| MFG-10 BR-001–BR-010 | Batch functions | `batches`, `batch_registrations`, `batch_ship_together`, `batch_settings`, `production_holidays`, `production_capacity_profiles`; Shortfall/Cancelled notices through `outbox_events` and `notifications`. |
| MFG-11 BR-001–BR-011 | Analytics and export functions | `analytics_*` tables; reads `orders`, `order_events` and `payment_attempts` directly. |
| MFG-12 BR-001–BR-006 | Audit and configuration functions | `audit_events`, versioned `system_configs`. Backup and restore are retired (no table). |

## 11. Privacy declaration

- [x] This document lists table and column names only; it contains no row data, password, key or personal data.
- [x] Seed rows in `data/seed/` remain synthetic (`example.invalid` emails, `synthetic/` storage keys) and use the current table and column names (regenerated on 2026-12-22, C-19).
- [x] Passwords are held by Supabase Auth; tokens are stored only as hashes; the citizen ID is kept apart in `order_buyer_ids`.
- [x] No personal try-on image, generated try-on result, secret value or raw payment-card value is stored in any table.
