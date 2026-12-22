---
artifact: Entity Dictionary
step: S1
generated: 2026-09-28
synced: 2026-12-22 (spec-sync step 6, checked against supabase/migrations/)
sources: supabase/migrations/; docs/prd.md; docs/spec/README.md; docs/spec/specs/spec-MFG-01.md through spec-MFG-12.md; docs/spec/screens/S01 through S50
---

# WeaveLink Entity Dictionary

The Aliases column now ends with the table that stores the entity in schema `app_private` (from `supabase/migrations/`), or says that no table stores it. **Legacy** marks a table kept only for older records; **retired** marks an entity that is no longer built.

## Entities

| Canonical name | Definition (one sentence) | THING/EVENT | Owner | Aliases | Citation |
|---|---|---|---|---|---|
| User | First-party identity holding the normalized email, name, verification and access state; the password is held by Supabase Auth through `auth_user_id`. | THING | MFG-01 | Customer identity, Member; table `users` | `spec-MFG-01.md §6 User`; `spec-MFG-02.md §6 User`; approved interrogation: Account deletion |
| StaffAccount | Dony employee role and lifecycle record linked one-to-one to a User when present. | THING | MFG-03 | Employee account; table `staff_accounts` | `spec-MFG-01.md §6 StaffAccount`; `spec-MFG-03.md §6 StaffAccount`; approved D3 |
| Session | Revocable authenticated server session for one User. | THING | MFG-01 | technical table `sessions`; sign-in sessions are issued by Supabase Auth | `spec-MFG-01.md §6 Session`; `spec-MFG-01.md §5.2 BR-004` |
| OneTimeToken | Hashed, purpose-bound, expiring verification, recovery or email-change token. | THING | MFG-01 | Verification token, reset token; technical tables `one_time_tokens`, `password_recovery_requests`; verification codes are issued by Supabase Auth | `spec-MFG-01.md §6 OneTimeToken`; `spec-MFG-02.md §6 OneTimeToken` |
| Notification | Persisted in-app inbox item for one recipient. | EVENT | MFG-01 | Inbox notification; table `notifications` | `spec-MFG-01.md §6 Notification`; `S13-notifications.md §3` |
| OutboxEvent | Post-commit event written by the owning module and turned into notifications. Order placed and delivery verified also send one email, outside this outbox (owner decision 2026-12-22). | EVENT | MFG-01 | Notification/outbox event; technical table `outbox_events` | `spec-MFG-07.md §6 Notification/outbox event`; `spec-MFG-01.md §5 FR-003/009`; source modules emit their own events through this MFG-01-owned delivery record |
| StaffInvitation | Single-use employee activation invitation. | EVENT | MFG-03 | Invitation; table `staff_invitations` | `spec-MFG-03.md §6 StaffInvitation` |
| SystemCapability | Read projection of active staff role capabilities, not a separately persisted table. | THING | MFG-01 | Capabilities; no table (derived from `staff_accounts.roles`) | `spec-MFG-01.md §6 SystemCapability`; `spec-MFG-01.md §5.2 BR-002`; approved D1/D3 |
| StaffWorkSummary | Derived open-work counts used to decide whether staff removal is safe. | THING | MFG-03 | Open work counts; no table (derived) | `spec-MFG-03.md §6 StaffWorkSummary`; `S48-staff-accounts.md §3 open_work_counts`; approved D1 |
| Product | Dony-owned configurable garment base rather than finished-goods inventory. | THING | MFG-04 | Product base; table `products` | `spec-MFG-04.md §6 Product`; `README.md §Dony business model` |
| ProductVersion | Immutable version marker and rule/price snapshot for a Product. | EVENT | MFG-04 | Product snapshot version; table `product_versions` | `spec-MFG-04.md §6 ProductVersion`; `spec-MFG-04.md §5.2 BR-006` |
| ProductSize | Supported size value for a ProductVersion. | THING | MFG-04 | supported_sizes; table `product_sizes` | `S17-product-create.md §3 supported_sizes`; `spec-MFG-04.md §5.2 BR-003`; approved D2 |
| ProductColor | Supported colour value for a ProductVersion. | THING | MFG-04 | available_colors, supported colors; table `product_colors` | `spec-MFG-04.md §6 Product.available_colors`; `S17-product-create.md §3 supported_sizes/colors/materials`; approved D2 |
| ProductMaterial | Supported material option linked to a MaterialProfile for a ProductVersion. | THING | MFG-04 | materials, material_label; table `product_materials` | `spec-MFG-04.md §6 Product`; `spec-MFG-04.md §5.5`; approved D2 |
| VolumePricingTier | Aggregate-quantity lower/upper bound and unit price for a ProductVersion. | THING | MFG-04 | volume_pricing_tiers; table `volume_pricing_tiers` | `spec-MFG-04.md §5.1 FR-006`; `spec-MFG-04.md §5.2 BR-008`; approved D2 |
| ProductOption | Per-garment configurable option and surcharge for a ProductVersion. | THING | MFG-04 | options, print option; table `product_options` | `spec-MFG-04.md §6 Product.options`; `S19-product-design-rules.md §3`; approved D2 |
| PrintArea | Bounded side-specific two-dimensional printable geometry for a ProductVersion and size. | THING | MFG-04 | design rule, printable area; table `print_areas` | `S19-product-design-rules.md §3 print_area`; `S20-design-tool.md §3`; approved D2 |
| PrintShape | Polygon on a print area: the garment outline ("Print boundary"), an older printable shape or a no-print block. | THING | MFG-04 | print shape; table `print_shapes` | `spec-MFG-04.md §5.1 FR-007`; `S19-product-design-rules.md §3` |
| ProductImage | Ordered relationship between a ProductVersion and an Asset. | THING | MFG-04 | images, image_asset_ids; table `product_images` | `spec-MFG-04.md §6 Product.images`; `S17-product-create.md §3 image_asset_ids`; approved D2/D8 |
| ProductVariantImage | Photo of one material and colour of a ProductVersion, front or back. | THING | MFG-04 | variant photo; table `product_variant_images` | `spec-MFG-04.md §5.6.3`; `S17-product-create.md §3` |
| SubcategoryModelImage | Model photo shown for a catalogue sub-category. | THING | MFG-04 | model photo; table `subcategory_model_images` | `spec-MFG-04.md §5.6.1` |
| Asset | Private scanned file metadata and storage reference owned by a User or Dony; a vector logo is a print PNG linked to its SVG. | THING | MFG-05 | Design asset, PDF asset, delivery evidence; table `assets` | `spec-MFG-04.md §6 Asset`; `spec-MFG-05.md §5.3 BR-005`; approved D8; MFG-04 and MFG-09 reference the MFG-05-owned record |
| ProductSearchIndex | Derived Published-product search projection built in the storefront application. | THING | MFG-04 | Search index; no table; built in the application | `spec-MFG-04.md §6 ProductSearchIndex`; `spec-MFG-04.md §10 Q2`; approved D1 |
| SearchSynonymSet | Server-owned synonym mapping used by catalogue search. | THING | MFG-04 | Synonym set; no table; synonyms are kept in the repository (`apps/storefront/src/lib/search-config.ts`) | `spec-MFG-04.md §6 SearchSynonymSet`; `spec-MFG-04.md §5.2 BR-011` |
| PrintMethod | Print capability and material-compatibility reference. | THING | MFG-04 | table `print_methods` | `spec-MFG-04.md §6 PrintMethod` |
| MaterialProfile | Technical comparison profile keyed by exact material label and material code. | THING | MFG-04 | table `material_profiles` | `spec-MFG-04.md §6 MaterialProfile` |
| CompareGroup | Set of sub-categories whose products can replace each other and are compared together. | THING | MFG-04 | table `compare_groups` | `spec-MFG-04.md §5.6.5` |
| CatalogCategory | Two-level catalogue node; a sub-category carries one compare group and price key. | THING | MFG-04 | category; table `catalog_categories` | `spec-MFG-04.md §5.6.1` |
| Industry | Industry / use label used as a filter and landing collection. | THING | MFG-04 | table `industries` | `spec-MFG-04.md §5.6.1` |
| ProductIndustry | Link between a product and an industry it suits. | THING | MFG-04 | table `product_industries` | `spec-MFG-04.md §5.6.1` |
| FabricColor | Colour in one material's colour library. | THING | MFG-04 | available_colors; table `fabric_colors` | `spec-MFG-04.md §5.6.3` |
| ProductMaterialColor | Colour a ProductVersion offers for one of its materials. | THING | MFG-04 | available_colors; table `product_material_colors` | `spec-MFG-04.md §5.6.3` |
| MaterialPrintOverride | Per-material exception to print composition rules. | THING | MFG-04 | table `material_print_overrides` | `spec-MFG-04.md §5.6.4` |
| SizeChart | Measurements of a ProductVersion shown on S15. | THING | MFG-04 | table `size_charts` | `spec-MFG-04.md §5.6.3` |
| ChatSession | AI catalogue conversation owned by one signed-in Customer; one account may keep several conversations. | THING | MFG-04 | Compare/advisory context; table `catalog_account_conversations` (legacy `catalog_conversations`) | `spec-MFG-04.md §6 ChatSession`; `spec-MFG-04.md §5.5`; approved D1 |
| ChatMessage | One question/answer item in a catalogue AI conversation; the latest five are sent as context. | EVENT | MFG-04 | no table; entries of `catalog_account_conversations.exchanges` | `spec-MFG-04.md §6 ChatMessage`; approved D1 |
| Design | Customer-owned design aggregate bound to a Product and immutable versions. | THING | MFG-05 | Saved design; table `designs` | `spec-MFG-05.md §6 Design`; `spec-MFG-05.md §5.3 BR-001` |
| DesignVersion | Immutable saved/imported/staff-produced design content and review state. | EVENT | MFG-05 | Design revision; table `design_versions` | `spec-MFG-05.md §6 DesignVersion`; `spec-MFG-05.md §5.4` |
| DesignPlacement | Side-specific physical placement of one artwork Asset in a DesignVersion. | THING | MFG-05 | DesignAsset variant, artwork placement; table `design_placements` | `spec-MFG-05.md §6 DesignAsset variant`; `S20-design-tool.md §3 Artwork placement`; approved D2/D8 |
| DesignRequest | Customer request for assessed Dony design service. | EVENT | MFG-05 | Service request; table `design_requests` | `spec-MFG-05.md §6 DesignRequest`; `spec-MFG-05.md §5.3 BR-002` |
| DesignRequestAsset | Relationship from a DesignRequest to one safe attachment Asset. | THING | MFG-05 | attachment_ids; table `design_request_assets` | `spec-MFG-05.md §5.1 FR-006`; `S24-design-service-request.md §3 attachment_ids`; approved D8 |
| DesignFeedback | Legacy, read-only Customer feedback on one shared DesignVersion (review loop retired 2026-12-20). | EVENT | MFG-05 | Customer feedback; legacy table `design_feedback` | `spec-MFG-05.md §6 DesignFeedback / StaffReply`; `spec-MFG-05.md §5.1 FR-017`; approved D4 |
| DesignFeedbackAsset | Relationship from DesignFeedback to one safe image attachment. | THING | MFG-05 | feedback attachment_ids; retired; no table (`design_feedback.attachment_ids` array) | `spec-MFG-05.md §5.1 FR-017`; approved D8 |
| StaffReply | Legacy, read-only staff response to DesignFeedback (review loop retired 2026-12-20). | EVENT | MFG-05 | DesignFeedback / StaffReply; legacy table `staff_replies` | `spec-MFG-05.md §6 DesignFeedback / StaffReply`; `spec-MFG-05.md §5.1 FR-021`; approved D4 |
| StaffReplyAsset | Relationship from StaffReply to one safe image attachment. | THING | MFG-05 | reply attachment_ids; retired; no table | `spec-MFG-05.md §5.1 FR-021`; approved D8 |
| CustomerApproval | Legacy, read-only Customer approval of one shared DesignVersion. | EVENT | MFG-05 | Design approval; legacy table `customer_approvals` | `spec-MFG-05.md §6 CustomerApproval`; `spec-MFG-05.md §5.1 FR-018` |
| CustomerProvidedConfirmation | Evidence that an unchanged imported design is the Customer's own source. | EVENT | MFG-05 | Source confirmation; table `customer_provided_confirmations` | `spec-MFG-05.md §6 CustomerProvidedConfirmation`; `spec-MFG-05.md §5.1 FR-020` |
| FinalDesignFile | Files published with a Dony final design (front, back, logo, other) and their mockups. | THING | MFG-05 | final design files; table `design_version_mockups` | `spec-MFG-05.md §6 FinalDesignFile`; `spec-MFG-05.md §5.1 FR-022` |
| DesignServiceCancellation | Customer cancellation of a paid Dony design service, with its fee and Sales Admin decision. | EVENT | MFG-05 | design service cancellation; table `design_service_cancellations` | `spec-MFG-05.md §6 DesignServiceCancellation` |
| ProductMockupTemplate | Calibrated per-product rendering template and supported view metadata. | THING | MFG-05 | Mockup template; table `product_mockup_templates` | `spec-MFG-05.md §6 ProductMockupTemplate`; `spec-MFG-05.md §5.1 FR-015` |
| TryOnSessionJob | Session-only AI try-on processing state, explicitly not persisted. | EVENT | MFG-05 | TryOn session job; no table (session-only) | `spec-MFG-05.md §6 TryOn session job`; `spec-MFG-05.md §5.3 BR-010`; approved D1 |
| Quote | Expiring server-computed immutable commercial proposal owned by a Customer. | EVENT | MFG-06 | Price quote; table `order_quotes` | `spec-MFG-06.md §6 Quote`; `spec-MFG-06.md §5.1 FR-002` |
| QuoteSizeQuantity | Quantity for one supported size in a Quote snapshot. | THING | MFG-06 | quantities, quantity_by_size; no table; stored in `order_quotes.request_json` | `spec-MFG-06.md §5.1 FR-002`; `S30-create-order.md §3 quantity_by_size`; approved D2 |
| Order | Made-to-order commercial aggregate with immutable product, design, buyer, buyer-contact, address, quantity, sample-choice and price snapshots. | EVENT | MFG-06 | Production order; table `orders` | `spec-MFG-06.md §6 Order`; approved interrogation: Change over time; `spec-MFG-06.md` Owner decisions 2026-12-16 and 2026-12-18 |
| OrderBuyerId | Citizen ID of an Individual buyer, kept apart from the Order so that reading an Order never returns it. | THING | MFG-06 | Citizen ID, CCCD, buyer_citizen_id; table `order_buyer_ids` | `spec-MFG-06.md` Owner decisions 2026-12-18; `S33-order-summary.md` Owner decisions 2026-12-18 |
| OrderDesignFiles | The order's own design files and print choices, copied from the final design. | THING | MFG-06 | order files; table `order_design_files` | `spec-MFG-06.md §6 OrderDesignFiles`; `spec-MFG-06.md §5.2 BR-022` |
| CancellationRequest | Customer request to cancel an order, with fee, payment due date and Sales Admin decision. | EVENT | MFG-06 | cancellation request; table `cancellation_requests` | `spec-MFG-06.md §6 CancellationRequest`; `spec-MFG-06.md §5.1 FR-007` |
| OrderSizeQuantity | Immutable size quantity copied into an Order snapshot. | THING | MFG-06 | quantity snapshot; no table; stored in `orders.size_quantities` | `spec-MFG-06.md §6 Order`; `S35-customer-order-detail.md §3 item_snapshot`; approved D2 |
| OrderQuoteCycle | Association preserving each immutable design/quote/sample revision cycle of one Order. | EVENT | MFG-06 | Design/quote approval cycle; no table; `order_quotes.order_id`, `revision_cycle`, `replaces_quote_id` and `order_samples.cycle` | `spec-MFG-06.md §5.2 BR-015`; order transition `SampleShipped→AwaitingDigitalApproval`; approved D5 |
| ProductionSample | Versioned physical-sample cycle for an Order. | THING | MFG-06 | Sample; table `order_samples` | `spec-MFG-06.md §6 ProductionSample`; `spec-MFG-06.md §5.2 BR-015` |
| PaymentTransaction | Simulated DEPOSIT, BALANCE or SERVICE_FEE payment attempt and its outcome; one Pending attempt per order and purpose. | EVENT | MFG-06 | Payment attempt; table `payment_attempts` | `spec-MFG-06.md §6 PaymentTransaction`; `spec-MFG-06.md §5.2 BR-005` |
| RefundRecord | Refund of one captured DEPOSIT or BALANCE payment of a cancelled order (spec name OrderRefund). | EVENT | MFG-06 | Refund workflow reference; OrderRefund, table `order_refunds` | `spec-MFG-06.md §5.1 FR-005`; `spec-MFG-06.md §5.2 BR-013`; approved interrogation: Cancellation |
| OrderTimelineEvent | Append-only evidence of an Order transition, actor/source and bound versions. | EVENT | MFG-06 | Order timeline event; table `order_events` | `spec-MFG-06.md §6 OrderTimelineEvent`; `spec-MFG-07.md §6 Order timeline event`; approved interrogation: Cancellation; MFG-07 reads and causes transitions on the MFG-06-owned record |
| CustomerAssignment | Current Sales ownership plus retained assignment history for a Customer/open lead. | EVENT | MFG-08 | Sales assignment; tables `customer_assignments`, `sales_assignment_history` | `spec-MFG-08.md §6 CustomerAssignment`; `spec-MFG-08.md §5.2 BR-001` |
| Consultation | One open classified or unclassified Sales lead for a Customer. | THING | MFG-08 | Consultation (Lead); table `sales_consultations` | `spec-MFG-08.md §6 Consultation (Lead)` |
| LeadDesignLink | Lead-specific commercial scope link to an authoritative Design. | THING | MFG-08 | table `sales_lead_designs` | `spec-MFG-08.md §6 LeadDesignLink`; `spec-MFG-08.md §5.2 BR-008` |
| StageHistory | Append-only Consultation pipeline transition. | EVENT | MFG-08 | table `sales_stage_history` | `spec-MFG-08.md §6 StageHistory` |
| InteractionLog | Append-only summary of external Customer contact. | EVENT | MFG-08 | Customer interaction; table `sales_interactions` | `spec-MFG-08.md §6 InteractionLog`; `spec-MFG-08.md §5.4` |
| InternalNote | Append-only staff-only Consultation note. | EVENT | MFG-08 | table `sales_notes` | `spec-MFG-08.md §6 InternalNote`; `spec-MFG-08.md §5.4` |
| AdminReview | Structured Sales-to-Sales-Admin decision record. | EVENT | MFG-08 | table `sales_admin_reviews` | `spec-MFG-08.md §6 AdminReview`; `spec-MFG-08.md §5.2 BR-011` |
| SalesCaseFirstOrder | Link from a Sales case (design request) to the first order placed from it. | THING | MFG-08 | case first order; table `sales_case_first_orders` | `spec-MFG-08.md §5.1 FR-009` |
| ContractTemplate | Dony-owned contract template with immutable versions; status Draft, Active or Archived. | THING | MFG-09 | tables `contract_templates`, `contract_template_versions` | `spec-MFG-09.md §6 ContractTemplate`; `spec-MFG-09.md §5.2 BR-002` |
| Contract | Immutable generated order contract and private PDF reference. | THING | MFG-09 | table `order_contracts` | `spec-MFG-09.md §6 Contract` |
| SignatureEvidence | Customer acknowledgement evidence bound to one Contract version/hash. | EVENT | MFG-09 | Signature; no table; `order_contracts.signature_evidence` (JSON) | `spec-MFG-09.md §6 SignatureEvidence`; `spec-MFG-09.md §5.2 BR-004/005` |
| SigningChallenge | Single-use 10-minute challenge issued after password re-entry and bound to one contract version and hash. | EVENT | MFG-09 | signing challenge; table `contract_signing_challenges` | `spec-MFG-09.md §6 SigningChallenge` |
| FlexiblePreference | Customer's immutable accepted standard/flexible commercial choice on a Quote. | EVENT | MFG-10 | FlexiblePreference; legacy table `flexible_preferences` | `spec-MFG-10.md §6 FlexiblePreference / production plan`; `spec-MFG-10.md §5.1 FR-003`; approved D4 |
| IndividualProductionPlan | Sales-Admin-approved non-batch plan for a flexible Order. | THING | MFG-10 | production plan; legacy table `individual_production_plans` | `spec-MFG-10.md §5.1 FR-006`; `spec-MFG-10.md §5.2 BR-003/006`; approved D4 |
| ProductionReadiness | Snapshotted readiness/calendar dates and accepted production window for an Order. | THING | MFG-10 | legacy table `production_readiness`; its v4.2 notice tables `production_notice_settings`, `production_risk_notices`, `production_wait_notices` are legacy too | `spec-MFG-10.md §6 ProductionReadiness`; `spec-MFG-10.md §5.3` |
| ProductionCapacityProfile | Versioned shared daily throughput for one garment production type/material identity. | THING | MFG-10 | Capacity profile; table `production_capacity_profiles` | `spec-MFG-10.md §6 ProductionCapacityProfile`; approved interrogation: Duplicates |
| MergeRecommendation | Nonbinding calculated batch candidate that reserves no capacity. | THING | MFG-10 | Recommendation; no table (derived) | `spec-MFG-10.md §6 MergeRecommendation`; `spec-MFG-10.md §5.2 BR-006`; approved D1 |
| ProductionBatch | Human-approved shared sewing run and lifecycle. | THING | MFG-10 | Batch; legacy table `production_batches`; replaced by Batch | `spec-MFG-10.md §6 ProductionBatch` |
| BatchMembership | Exclusive active association between a ProductionBatch and an Order, with release/start history. | EVENT | MFG-10 | legacy table `batch_memberships`; replaced by BatchRegistration | `spec-MFG-10.md §6 BatchMembership`; `spec-MFG-10.md §5.2 BR-007` |
| Batch | Shared sewing run for one product, material and colour, with a target and a status from Open to Completed or Cancelled. | THING | MFG-10 | batch; table `batches` | `spec-MFG-10.md §6 Batch` |
| BatchRegistration | One order's place in a Batch, with its quantity, state and batch/alone subtotals. | EVENT | MFG-10 | registration; table `batch_registrations` | `spec-MFG-10.md §6 BatchRegistration` |
| BatchJoinBlock | Derived rule: two Expired registrations of the Customer in the last 30 days block joining a batch. | THING | MFG-10 | no table (derived) | `spec-MFG-10.md §6 BatchJoinBlock` |
| BatchSettings | Staff-entered single row of batch targets, windows and cost figures. | THING | MFG-10 | settings; table `batch_settings` | `spec-MFG-10.md §6 BatchSettings` |
| ProductionHoliday | Day off excluded from batch and production workday counts. | THING | MFG-10 | holiday; table `production_holidays` | `spec-MFG-10.md §6 BatchSettings` |
| ProductEntry | Authenticated Product detail entry evidence used for analytics attribution. | EVENT | MFG-11 | ProductEntry / Journey attribution; table `analytics_product_entries` | `spec-MFG-11.md §6 ProductEntry / Journey attribution`; approved D4 |
| JourneyIntent | Explicit design/order intent and continuation attribution. | EVENT | MFG-11 | Journey attribution; tables `analytics_journeys`, `analytics_checkouts`, `analytics_design_attribution`, `analytics_quote_attribution`, `analytics_order_attribution` | `spec-MFG-11.md §5.3`; `spec-MFG-11.md §6 ProductEntry / Journey attribution`; approved D4 |
| AnalyticsEvent | Deduplicated validated interaction or authoritative business-event projection. | EVENT | MFG-11 | no table; analytics reads `orders`, `order_events`, `payment_attempts` and the attribution tables | `spec-MFG-11.md §6 AnalyticsEvent`; `spec-MFG-11.md §5.4` |
| AnalyticsResult | Protected immutable aggregate result shared by charts, exports and AI. | THING | MFG-11 | table `analytics_results` | `spec-MFG-11.md §6 AnalyticsResult`; `spec-MFG-11.md §5.7` |
| ExportRequest | Asynchronous private export job pinned to an AnalyticsResult. | EVENT | MFG-11 | Export job; table `analytics_export_requests` | `spec-MFG-11.md §6 ExportRequest`; `spec-MFG-11.md §5.6/5.7` |
| AIAnalysisResult | Grounded aggregate answer to one Analytics question; a final answer is saved as one exchange of a chat. | EVENT | MFG-11 | no table; entries of `analytics_conversations.exchanges` | `spec-MFG-11.md §6 AIAnalysisResult`; `spec-MFG-11.md §5.7` |
| AnalyticsConversation | Analytics AI chat owned by one Sales Admin account; one account may keep several chats. | THING | MFG-11 | Chat history; table `analytics_conversations` | `spec-MFG-11.md §6 AnalyticsConversation`; `spec-MFG-11.md §5.7`; D-04 |
| AuditEvent | Redacted append-only operational audit record. | EVENT | MFG-12 | System log; table `audit_events` | `spec-MFG-12.md §6 AuditEvent`; `spec-MFG-12.md §5.2 BR-001` |
| Backup | Retired: backup is not built (spec-MFG-12 §6). | THING | MFG-12 | Backup job; retired 2026-12-22; no table | `spec-MFG-12.md §6 Backup`; `spec-MFG-12.md §5.2 BR-002/003` |
| SystemConfig | Immutable activated configuration version. | THING | MFG-12 | Settings version; table `system_configs` | `spec-MFG-12.md §6 SystemConfig`; `spec-MFG-12.md §5.2 BR-005` |
| RestoreJournal | Retired: restore is not built (spec-MFG-12 §6). | EVENT | MFG-12 | Restore journal; retired 2026-12-22; no table | `spec-MFG-12.md §6 Restore journal`; `spec-MFG-12.md §5.2 BR-004` |

## Implied but never declared

| Field name | Source | Why it looks like an entity |
|---|---|---|
| supported_sizes | `S17-product-create.md §3`; `spec-MFG-04.md §5.2 BR-003` | Repeating values with version ownership; approved as ProductSize under D2. |
| available_colors | `spec-MFG-04.md §6 Product`; `spec-MFG-04.md §5.2 BR-016` | Repeating product variants; approved as ProductColor under D2. |
| materials / material_label | `spec-MFG-04.md §6 Product`; `spec-MFG-04.md §5.5` | Multi-material options must link to exact MaterialProfile labels; approved as ProductMaterial. |
| volume_pricing_tiers | `spec-MFG-04.md §5.1 FR-006`; `spec-MFG-04.md §5.2 BR-008` | Ordered repeating bounds/prices; approved as VolumePricingTier. |
| design_rules / print_area | `spec-MFG-04.md §6 Product`; `S19-product-design-rules.md §3` | Versioned repeating side/size geometry; approved as PrintArea/ProductOption. |
| quantity_by_size | `S30-create-order.md §3`; `spec-MFG-06.md §5.1 FR-002` | Repeating size/quantity facts copied to Quote and Order; the migrations store them as JSON (`order_quotes.request_json`, `orders.size_quantities`). |
| artwork placement | `S20-design-tool.md §3`; `spec-MFG-05.md §6 DesignAsset variant` | Repeating Asset/version/side geometry; approved as DesignPlacement. |
| request/feedback/reply attachment_ids | `spec-MFG-05.md §5.1 FR-006/017/021` | Repeating safe Asset references; `design_request_assets` is a table, feedback attachments are the `design_feedback.attachment_ids` array, and staff-reply attachments are retired. |
| design/quote/sample cycle | `spec-MFG-06.md §5.2 BR-015` | Revision creates repeatable cycle evidence; recorded on `order_quotes` (`revision_cycle`, `replaces_quote_id`) and `order_samples.cycle`, no separate table. |
| refund workflow reference | `spec-MFG-06.md §5.1 FR-003/005`; `spec-MFG-06.md §5.2 BR-013` | Refund of a cancelled order's captured payment has its own status; stored as OrderRefund in `order_refunds`. |

## Conflicts requiring a human decision

| Type (synonym / collision / shared ownership / type mismatch) | Items | Sources | What must be decided | Decision |
|---|---|---|---|---|
| synonym | Order timeline event / OrderTimelineEvent | `spec-MFG-06.md §6`; `spec-MFG-07.md §6` | Canonical name | Use `OrderTimelineEvent`; table `order_events`. |
| synonym | Consultation / Consultation (Lead) | `spec-MFG-05.md §6`; `spec-MFG-08.md §6` | Whether both describe the CRM lead | Use one `Consultation` owned by MFG-08; MFG-05 references it. |
| collision | Notification / Notification-outbox event | `spec-MFG-01.md §6`; `spec-MFG-07.md §6` | Inbox record versus delivery event | Keep separate `Notification` and `OutboxEvent` entities (approved D4). |
| shared ownership | User identity fields / StaffAccount identity fields | `spec-MFG-01.md §6`; `spec-MFG-03.md §6` | Authoritative owner of name/email/password | User owns identity fields; StaffAccount owns role/lifecycle (approved D3). |
| type mismatch | Product.material_label / supported materials | `spec-MFG-04.md §6`; `S17-product-create.md §3` | Single label versus multi-material Product | Normalize to ProductMaterial rows, each referencing one MaterialProfile (approved D2). |
| synonym | capacity / max_units_per_order | `spec-MFG-04.md §6`; `S17-product-create.md §3` | Canonical field | Use `max_units_per_order`; it is a validation ceiling, not stock. |
| collision | DesignFeedback / StaffReply | `spec-MFG-05.md §6`; `spec-MFG-05.md §5.1 FR-017/021` | One table or distinct event types | Separate entities (approved D4). |
| collision | FlexiblePreference / production plan | `spec-MFG-10.md §6`; `spec-MFG-10.md §5.1 FR-003/006` | Commercial consent versus operational plan | Separate FlexiblePreference and IndividualProductionPlan/ProductionBatch (approved D4); all three are legacy since Batch (v5) replaced them. |
| collision | ProductEntry / Journey attribution | `spec-MFG-11.md §6`; `spec-MFG-11.md §5.3` | Entry versus intent | Separate ProductEntry and JourneyIntent (approved D4). |
| shared ownership | BuyerOrganization snapshot | `spec-MFG-06.md §6`; `README.md §Dony business model` | Master organization or transaction value object | No master table; embed immutable buyer snapshot fields in Quote, Order and Contract (approved D7). The citizen ID is the one exception: it is kept only in OrderBuyerId (Owner decisions 2026-12-18). |
| deletion behavior | Customer account and commercial history | approved interrogation: Account deletion; `spec-MFG-03.md §5.2 BR-006` | Cascade delete versus retained history | Revoke access; retain justified commercial evidence, then delete/anonymize personal data when retention no longer applies. |
| synonym | RefundRecord / OrderRefund; PaymentTransaction / payment attempt | `spec-MFG-06.md §6`; `supabase/migrations/` | Canonical name | Keep the spec names; the tables are `order_refunds` and `payment_attempts`. |
| collision | ProductionBatch / Batch | `spec-MFG-10.md §6`; `20261218090000_batch_production.sql` | Which batch model is current | `batches` and `batch_registrations` are current; `production_batches` and `batch_memberships` stay for older orders only. |
