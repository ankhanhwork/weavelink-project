# Data Model and Mockup Data: MFG-05 Module Data Model

## 1. Scope

This module index assigns data ownership for MFG-05 Product Design, synced with `supabase/migrations/` on 2026-12-22 (spec-sync step 6; spec sync 2 the same day, migrations up to `20261222242000_batch_foreign_keys.sql`). The full catalogue is `data/04-data-model.md`; this file lists the tables MFG-05 owns, their column types, the migrations that create and change them, and the foreign keys that cross the module boundary.

## 2. Owned entities

| Table | Kind | Specification entity | Canonical attributes and constraints |
|---|---|---|---|
| `assets` | Business | Asset | [`data/04-data-model.md`](04-data-model.md) |
| `customer_provided_confirmations` | Business | CustomerProvidedConfirmation | [`data/04-data-model.md`](04-data-model.md) |
| `design_placements` | Business | DesignAsset variant | [`data/04-data-model.md`](04-data-model.md) |
| `design_request_assets` | Business | DesignRequestAsset | [`data/04-data-model.md`](04-data-model.md) |
| `design_requests` | Business | DesignRequest | [`data/04-data-model.md`](04-data-model.md) |
| `design_service_cancellations` | Business | DesignServiceCancellation | [`data/04-data-model.md`](04-data-model.md) |
| `design_version_mockups` | Business | FinalDesignFile | [`data/04-data-model.md`](04-data-model.md) |
| `design_versions` | Business | DesignVersion | [`data/04-data-model.md`](04-data-model.md) |
| `designs` | Business | Design | [`data/04-data-model.md`](04-data-model.md) |
| `product_mockup_templates` | Business | ProductMockupTemplate | [`data/04-data-model.md`](04-data-model.md) |
| `customer_approvals` | Legacy | CustomerApproval | [`data/04-data-model.md`](04-data-model.md) |
| `design_feedback` | Legacy | DesignFeedback | [`data/04-data-model.md`](04-data-model.md) |
| `staff_replies` | Legacy | StaffReply | [`data/04-data-model.md`](04-data-model.md) |
| `design_mutations` | Technical | — | [`data/04-data-model.md`](04-data-model.md) |

## 3. Attribute traceability

| Table | Persisted attributes (column type) | Trace source |
|---|---|---|
| `assets` | `asset_id uuid`, `owner_user_id uuid`, `ownership text`, `mime_type text`, `scan_status text`, `storage_key text`, `size_bytes bigint`, `created_at timestamptz`, `vector_asset_id uuid` | `20261028080332_catalog_options.sql`; `20261222233000_vector_logo.sql`; spec-MFG-04.md §6 Asset; spec-MFG-05.md BR-005 |
| `customer_provided_confirmations` | `confirmation_id uuid`, `design_version_id uuid`, `confirmed_by_user_id uuid`, `confirmed_at timestamptz`, `original_channel text`, `staff_note text`, `sales_interaction_id uuid`, `idempotency_key uuid`, `created_at timestamptz`, `confirmation_channel text` | `20261108032450_mfg05_s29_customer_import_confirmation_adjustment.sql`; `20261108033723_mfg05_customer_confirmation_evidence_policy.sql`; spec-MFG-05.md §6 CustomerProvidedConfirmation; FR-020 |
| `design_placements` | `placement_id uuid`, `design_version_id uuid`, `asset_id uuid`, `original_asset_id uuid`, `side text`, `x_mm numeric`, `y_mm numeric`, `width_mm numeric`, `height_mm numeric`, `processing_method text` | `20261031080509_design_self_save.sql`; `20261222233000_vector_logo.sql`; spec-MFG-05.md §6 DesignAsset variant; S20 |
| `design_request_assets` | `design_request_asset_id uuid`, `design_request_id uuid`, `asset_id uuid`, `display_order integer` | `20261031092540_design_request_submission.sql`; spec-MFG-05.md FR-006 |
| `design_requests` | `design_request_id uuid`, `customer_id uuid`, `product_id uuid`, `product_version_id uuid`, `requirements text`, `requested_deadline date`, `committed_due_at timestamptz`, `complexity text`, `rationale text`, `rejection_reason text`, `fee_vnd bigint`, `proposal_version integer`, `accepted_fee_version integer`, `accepted_fee_vnd bigint`, `assignee_staff_id uuid`, `state text`, `version integer`, `created_at timestamptz`, `updated_at timestamptz`, `creation_tx bigint`, `accepted_by_user_id uuid`, `accepted_at timestamptz`, `fee_order_id uuid`, `fee_allocation_version bigint`, `consultation_id uuid`, `buyer_type text`, `estimated_quantity integer`, `contact_phone text`, `company_name text`, `preferred_contact_time text`, `contact_email text` | `20261031092540_design_request_submission.sql` (+6 later); spec-MFG-05.md §6 DesignRequest; FR-005..013; S24 |
| `design_service_cancellations` | `cancellation_id uuid`, `customer_id uuid`, `order_id uuid`, `design_request_id uuid`, `reason text`, `status text`, `fee_vnd bigint`, `shop_note text`, `created_at timestamptz`, `paid_at timestamptz`, `decided_at timestamptz`, `decided_by_user_id uuid` | `20261219090100_cancellation_requests.sql`; `20261222240000_cancel_pay_then_confirm.sql` (pay, then Sales Admin confirms); spec-MFG-05.md §6 DesignServiceCancellation; FR-013 |
| `design_version_mockups` | `design_version_id uuid`, `asset_id uuid`, `back_asset_id uuid`, `extra_asset_ids uuid[]`, `both_sides boolean` | `20261217094303_design_request_contact_and_proof_mockup.sql` (+2 later); spec-MFG-05.md §6 FinalDesignFile; FR-010 |
| `design_versions` | `design_version_id uuid`, `design_id uuid`, `version integer`, `product_version_id uuid`, `source text`, `review_state text`, `uploader_user_id uuid`, `original_channel text`, `change_note text`, `configuration_json jsonb`, `created_at timestamptz`, `creation_tx bigint` | `20261031080509_design_self_save.sql`; spec-MFG-05.md §6 DesignVersion; §5.4 |
| `designs` | `design_id uuid`, `customer_id uuid`, `product_id uuid`, `source_design_request_id uuid`, `status text`, `current_version integer`, `created_at timestamptz`, `updated_at timestamptz`, `shared_version integer` | `20261031080509_design_self_save.sql`; `20261108230000_mfg05_staff_workspace.sql`; spec-MFG-05.md §6 Design |
| `product_mockup_templates` | `mockup_template_id uuid`, `product_version_id uuid`, `view_id text`, `base_asset_id uuid`, `surface_grid_json jsonb`, `masks_json jsonb`, `material_color_support_json jsonb` | `20261028163927_catalog_calibrated_templates.sql`; spec-MFG-05.md §6 ProductMockupTemplate; FR-015 |
| `customer_approvals` | `approval_id uuid`, `design_version_id uuid`, `customer_id uuid`, `approved_at timestamptz`, `request_version bigint`, `idempotency_key uuid` | `20261108220000_mfg05_customer_review.sql`; spec-MFG-05.md §6 CustomerApproval; FR-018 (Retired) |
| `design_feedback` | `feedback_id uuid`, `design_version_id uuid`, `author_user_id uuid`, `decision text`, `change_request_text text`, `preferred_colour text`, `additional_notes text`, `created_at timestamptz`, `idempotency_key uuid`, `attachment_ids uuid[]` | `20261108220000_mfg05_customer_review.sql`; `20261129163005_mfg05_feedback_attachments.sql`; spec-MFG-05.md §6 DesignFeedback / StaffReply; FR-017 (Retired) |
| `staff_replies` | `staff_reply_id uuid`, `design_version_id uuid`, `author_staff_id uuid`, `reply_text text`, `created_at timestamptz`, `idempotency_key uuid` | `20261108220000_mfg05_customer_review.sql`; spec-MFG-05.md §6 DesignFeedback / StaffReply; FR-021 (Retired) |
| `design_mutations` | `actor_id uuid`, `key uuid`, `payload jsonb`, `result jsonb`, `created_at timestamptz` | `20261031080509_design_self_save.sql`; spec-MFG-05.md FR-003 |

## 4. Relationships and cross-module references

| Referencing table and field | Referenced table and field | Check |
|---|---|---|
| `analytics_checkouts.design_id` | `designs.design_id` | Foreign key in `supabase/migrations/20261110130841_mfg11_checkout_attribution.sql`. |
| `analytics_design_attribution.design_id` | `designs.design_id` | Foreign key in `supabase/migrations/20261110084215_mfg11_journey_attribution.sql`. |
| `analytics_design_attribution.first_version_id` | `design_versions.design_version_id` | Foreign key in `supabase/migrations/20261110084215_mfg11_journey_attribution.sql`. |
| `analytics_journeys.origin_design_id` | `designs.design_id` | Foreign key in `supabase/migrations/20261110084215_mfg11_journey_attribution.sql`. |
| `assets.owner_user_id` | `users.user_id` | Foreign key in `supabase/migrations/20261028080332_catalog_options.sql`. |
| `assets.vector_asset_id` | `assets.asset_id` | Foreign key in `supabase/migrations/20261222233000_vector_logo.sql`. |
| `customer_approvals.design_version_id` | `design_versions.design_version_id` | Foreign key in `supabase/migrations/20261108220000_mfg05_customer_review.sql`. |
| `customer_approvals.customer_id` | `users.user_id` | Foreign key in `supabase/migrations/20261108220000_mfg05_customer_review.sql`. |
| `customer_provided_confirmations.design_version_id` | `design_versions.design_version_id` | Foreign key in `supabase/migrations/20261108032450_mfg05_s29_customer_import_confirmation_adjustment.sql`. |
| `customer_provided_confirmations.confirmed_by_user_id` | `users.user_id` | Foreign key in `supabase/migrations/20261108032450_mfg05_s29_customer_import_confirmation_adjustment.sql`. |
| `customer_provided_confirmations.sales_interaction_id` | `sales_interactions.interaction_id` | Foreign key in `supabase/migrations/20261108032450_mfg05_s29_customer_import_confirmation_adjustment.sql`. |
| `design_feedback.design_version_id` | `design_versions.design_version_id` | Foreign key in `supabase/migrations/20261108220000_mfg05_customer_review.sql`. |
| `design_feedback.author_user_id` | `users.user_id` | Foreign key in `supabase/migrations/20261108220000_mfg05_customer_review.sql`. |
| `design_mutations.actor_id` | `users.user_id` | Foreign key in `supabase/migrations/20261031080509_design_self_save.sql`. |
| `design_placements.design_version_id` | `design_versions.design_version_id` | Foreign key in `supabase/migrations/20261031080509_design_self_save.sql`. |
| `design_placements.asset_id` | `assets.asset_id` | Foreign key in `supabase/migrations/20261031080509_design_self_save.sql`. |
| `design_placements.original_asset_id` | `assets.asset_id` | Foreign key in `supabase/migrations/20261031080509_design_self_save.sql`. |
| `design_request_assets.design_request_id` | `design_requests.design_request_id` | Foreign key in `supabase/migrations/20261031092540_design_request_submission.sql`. |
| `design_request_assets.asset_id` | `assets.asset_id` | Foreign key in `supabase/migrations/20261031092540_design_request_submission.sql`. |
| `design_requests.customer_id` | `users.user_id` | Foreign key in `supabase/migrations/20261031092540_design_request_submission.sql`. |
| `design_requests.product_id` | `products.product_id` | Foreign key in `supabase/migrations/20261031092540_design_request_submission.sql`. |
| `design_requests.product_version_id` | `product_versions.product_version_id` | Foreign key in `supabase/migrations/20261031092540_design_request_submission.sql`. |
| `design_requests.assignee_staff_id` | `staff_accounts.staff_account_id` | Foreign key in `supabase/migrations/20261031092540_design_request_submission.sql`. |
| `design_requests.accepted_by_user_id` | `users.user_id` | Foreign key in `supabase/migrations/20261108210000_order_design_fee_allocation.sql`. |
| `design_requests.fee_order_id` | `orders.order_id` | Foreign key in `supabase/migrations/20261108210000_order_design_fee_allocation.sql`. |
| `design_requests.consultation_id` | `sales_consultations.consultation_id` | Foreign key in `supabase/migrations/20261127134106_mfg08_design_request_lead_link.sql`. |
| `design_service_cancellations.customer_id` | `users.user_id` | Foreign key in `supabase/migrations/20261219090100_cancellation_requests.sql`. |
| `design_service_cancellations.order_id` | `orders.order_id` | Foreign key in `supabase/migrations/20261219090100_cancellation_requests.sql`. |
| `design_service_cancellations.design_request_id` | `design_requests.design_request_id` | Foreign key in `supabase/migrations/20261219090100_cancellation_requests.sql`. |
| `design_service_cancellations.decided_by_user_id` | `users.user_id` | Foreign key in `supabase/migrations/20261219090100_cancellation_requests.sql`. |
| `design_version_mockups.design_version_id` | `design_versions.design_version_id` | Foreign key in `supabase/migrations/20261217094303_design_request_contact_and_proof_mockup.sql`. |
| `design_version_mockups.asset_id` | `assets.asset_id` | Foreign key in `supabase/migrations/20261217094303_design_request_contact_and_proof_mockup.sql`. |
| `design_version_mockups.back_asset_id` | `assets.asset_id` | Foreign key in `supabase/migrations/20261219090000_design_service_offline_and_order_files.sql`. |
| `design_versions.design_id` | `designs.design_id` | Foreign key in `supabase/migrations/20261031080509_design_self_save.sql`. |
| `design_versions.product_version_id` | `product_versions.product_version_id` | Foreign key in `supabase/migrations/20261031080509_design_self_save.sql`. |
| `design_versions.uploader_user_id` | `users.user_id` | Foreign key in `supabase/migrations/20261031080509_design_self_save.sql`. |
| `designs.customer_id` | `users.user_id` | Foreign key in `supabase/migrations/20261031080509_design_self_save.sql`. |
| `designs.product_id` | `products.product_id` | Foreign key in `supabase/migrations/20261031080509_design_self_save.sql`. |
| `designs.source_design_request_id` | `design_requests.design_request_id` | Foreign key in `supabase/migrations/20261031092540_design_request_submission.sql`. |
| `material_profiles.swatch_asset_id` | `assets.asset_id` | Foreign key in `supabase/migrations/20261123070424_mfg04_catalogue_restructure.sql`. |
| `order_design_files.front_asset_id` | `assets.asset_id` | Foreign key in `supabase/migrations/20261219090000_design_service_offline_and_order_files.sql`. |
| `order_design_files.back_asset_id` | `assets.asset_id` | Foreign key in `supabase/migrations/20261219090000_design_service_offline_and_order_files.sql`. |
| `order_design_files.drawing_asset_id` | `assets.asset_id` | Foreign key in `supabase/migrations/20261219090000_design_service_offline_and_order_files.sql`. |
| `order_design_files.left_asset_id` | `assets.asset_id` | Foreign key in `supabase/migrations/20261222250000_order_sleeve_images.sql`. |
| `order_design_files.right_asset_id` | `assets.asset_id` | Foreign key in `supabase/migrations/20261222250000_order_sleeve_images.sql`. |
| `order_quotes.design_id` | `designs.design_id` | Foreign key in `supabase/migrations/20261107010437_mfg06_server_quotes.sql`. |
| `order_quotes.design_version_id` | `design_versions.design_version_id` | Foreign key in `supabase/migrations/20261107010437_mfg06_server_quotes.sql`. |
| `order_samples.design_version_id` | `design_versions.design_version_id` | Foreign key in `supabase/migrations/20261107020938_mfg06_r4_completion.sql`. |
| `orders.design_id` | `designs.design_id` | Foreign key in `supabase/migrations/20261107005429_mfg06_order_payment_core.sql`. |
| `orders.design_version_id` | `design_versions.design_version_id` | Foreign key in `supabase/migrations/20261107005429_mfg06_order_payment_core.sql`. |
| `product_images.asset_id` | `assets.asset_id` | Foreign key in `supabase/migrations/20261028080332_catalog_options.sql`. |
| `product_mockup_templates.product_version_id` | `product_versions.product_version_id` | Foreign key in `supabase/migrations/20261028163927_catalog_calibrated_templates.sql`. |
| `product_mockup_templates.base_asset_id` | `assets.asset_id` | Foreign key in `supabase/migrations/20261028163927_catalog_calibrated_templates.sql`. |
| `product_variant_images.asset_id` | `assets.asset_id` | Foreign key in `supabase/migrations/20261123085944_mfg04_variant_images.sql`. |
| `quote_requests.design_id` | `designs.design_id` | Foreign key in `supabase/migrations/20261222120000_dony_quote_requests.sql`. |
| `quote_requests.design_version_id` | `design_versions.design_version_id` | Foreign key in `supabase/migrations/20261222120000_dony_quote_requests.sql`. |
| `sales_case_first_orders.design_request_id` | `design_requests.design_request_id` | Foreign key in `supabase/migrations/20261212154000_claim_first_sales_case_order.sql`. |
| `sales_lead_designs.design_id` | `designs.` | Foreign key in `supabase/migrations/20261127175025_mfg08_lead_designs_readiness.sql`. |
| `staff_replies.design_version_id` | `design_versions.design_version_id` | Foreign key in `supabase/migrations/20261108220000_mfg05_customer_review.sql`. |
| `staff_replies.author_staff_id` | `staff_accounts.staff_account_id` | Foreign key in `supabase/migrations/20261108220000_mfg05_customer_review.sql`. |
| `subcategory_model_images.asset_id` | `assets.asset_id` | Foreign key in `supabase/migrations/20261124081452_mfg04_subcategory_model_images.sql`. |

## 5. Diagram check

The canonical Mermaid ERD is `data/03-erd.mmd`; `data/04-data-model.md` embeds a verbatim copy. This module's business tables appear as entities: `ASSETS`, `CUSTOMER_PROVIDED_CONFIRMATIONS`, `DESIGN_PLACEMENTS`, `DESIGN_REQUEST_ASSETS`, `DESIGN_REQUESTS`, `DESIGN_SERVICE_CANCELLATIONS`, `DESIGN_VERSION_MOCKUPS`, `DESIGN_VERSIONS`, `DESIGNS`, `PRODUCT_MOCKUP_TEMPLATES`. Left out of the ERD as legacy or technical tables: `customer_approvals`, `design_feedback`, `staff_replies`, `design_mutations`. Who-did-it foreign keys and extra file links are listed in section 4 but not drawn. The ERD was checked with Mermaid 11.17.2 on 2026-12-22.

## 6. Normalization and rule enforcement

Deliberate snapshots, JSON columns and asset-ID arrays are recorded in `data/04-data-model.md` section **Normalization check and deliberate exceptions**; the enforcement point for each business rule is in its **Business-rule enforcement map**. This module adds no second owner or duplicate business fact.

## 7. Schema and seed evidence

The authoritative schema is `supabase/migrations/` (schema `app_private`). The synthetic seed in `data/seed/` and the generated script `data/schema/current-schema.sql` use the same table and column names; regenerated on 2026-12-22 (C-19).

| Table | Seed CSV in `data/seed/` |
|---|---|
| `assets` | `14_assets.csv` |
| `customer_provided_confirmations` | `62_customer_provided_confirmations.csv` |
| `design_placements` | `64_design_placements.csv` |
| `design_request_assets` | `53_design_request_assets.csv` |
| `design_requests` | `36_design_requests.csv` |
| `design_service_cancellations` | `72_design_service_cancellations.csv` |
| `design_version_mockups` | `65_design_version_mockups.csv` |
| `design_versions` | `57_design_versions.csv` |
| `designs` | `54_designs.csv` |
| `product_mockup_templates` | `45_product_mockup_templates.csv` |
| `customer_approvals` | `61_customer_approvals.csv` |
| `design_feedback` | `63_design_feedback.csv` |
| `staff_replies` | `68_staff_replies.csv` |
| `design_mutations` | No CSV (technical). |

## 8. End-to-end traceability

`data/07-end-to-end-traceability.md` links the PRD item, module function requirement, input/output contract, table and column, representative seed row and screen. It records when an output is session-only or derived rather than stored.

## 9. Validation record

On 2026-12-22 the migrations were replayed in filename order and the tables, columns, constraints and foreign keys above were read from the result; the ERD was parsed and rendered with Mermaid 11.17.2. After the seed regeneration (C-19) `uv run data/seed/generate_seed.py`, `uv run data/tools/check_data_package.py` and `uv run data/tools/check_end_to_end_traceability.py` pass; no load into a PostgreSQL server has been run.

## 10. Source and scope control

This is a derived data document. The running website and `supabase/migrations/` are the reference since spec sync (2026-12); `docs/prd.md` and `docs/spec/` give the business meaning. A new table, column, relationship or rule needs a migration and a cited specification section.

## 11. Privacy declaration

- [x] This file lists table and column names only; it contains no row data, password, key or personal data.
- [x] Every seed row is synthetic; email fixtures use the reserved `example.invalid` domain; assets use synthetic storage keys.
- [x] Passwords are held by Supabase Auth and tokens only as hashes, never live values.
- [x] Personal try-on photos and generated results are session-only and never appear in seed, schema or order payloads.
