---
artifact: CRUD Matrix
step: S2
generated: 2026-09-28
synced: 2026-12-22 (spec-sync step 6, checked against supabase/migrations/ and the application code); spec sync 2 on 2026-12-22 (Claude, for Long): migrations up to 20261222242000_batch_foreign_keys.sql
sources: supabase/migrations/; docs/spec/docs/function-list.md; docs/spec/specs/spec-MFG-01.md through spec-MFG-12.md; docs/spec/screens/S01 through S50
---

# WeaveLink CRUD Matrix

Ops apply to persisted logical records. Entity names follow `data/01-entity-dictionary.md`, which names the table in `supabase/migrations/` that stores each entity. Read-only projections and transient objects are identified in Anomalies rather than treated as tables. Retired functions (F-DES-017, F-DES-018, F-DES-021, F-SYS-003..005) keep their rows with the retirement noted, so the earlier records they created stay traceable.

## Interactions

| Function | Entity | Ops | Citation |
|---|---|---|---|
| F-USER-001 Registration Screen | User | R | `spec-MFG-01.md §5 FR-001`; `S04-customer-sign-up.md §3` |
| F-USER-002 Registration Logic | User | C | `spec-MFG-01.md §5 FR-002` |
| F-USER-003 Send verification link | OneTimeToken | C,U | `spec-MFG-01.md §5 FR-003`; `spec-MFG-01.md §5.2 BR-005` |
| F-USER-003 Send verification link | OutboxEvent | C | `spec-MFG-01.md §5 FR-003` |
| F-USER-004 Login Screen | User | R | `spec-MFG-01.md §5 FR-004` |
| F-USER-004 Login Screen | StaffAccount | R | `spec-MFG-01.md §5 FR-004` |
| F-USER-005 Login Logic | User | R | `spec-MFG-01.md §5 FR-005` |
| F-USER-005 Login Logic | StaffAccount | R | `spec-MFG-01.md §5 FR-005` |
| F-USER-005 Login Logic | Session | C | `spec-MFG-01.md §5 FR-005` |
| F-USER-006 Logout | Session | U | `spec-MFG-01.md §5 FR-006` |
| F-USER-008 Recovery validation | User | R | `spec-MFG-01.md §5 FR-008` |
| F-USER-009 Reset-link issue | OneTimeToken | C,U | `spec-MFG-01.md §5 FR-009` |
| F-USER-009 Reset-link issue | OutboxEvent | C | `spec-MFG-01.md §5 FR-009` |
| F-USER-010 Token verification | OneTimeToken | R | `spec-MFG-01.md §5 FR-010` |
| F-USER-011 Reset password | User | U | `spec-MFG-01.md §5 FR-011` |
| F-USER-011 Reset password | OneTimeToken | U | `spec-MFG-01.md §5 FR-011` |
| F-USER-011 Reset password | Session | U | `spec-MFG-01.md §5 FR-011` |
| F-USER-012 View notifications | Notification | R | `spec-MFG-01.md §5 FR-012` |
| F-USER-013 Mark notification read | Notification | U | `spec-MFG-01.md §5 FR-013` |
| F-PROF-001 View profile | User | R | `spec-MFG-02.md §5 FR-001` |
| F-PROF-002 Edit profile screen | User | R | `spec-MFG-02.md §5 FR-002` |
| F-PROF-003 Save profile/email change | User | U | `spec-MFG-02.md §5 FR-003` |
| F-PROF-003 Save profile/email change | OneTimeToken | C | `spec-MFG-02.md §5 FR-003`; `spec-MFG-02.md §5.2 BR-003` |
| F-PROF-004 Change-password screen | User | R | `spec-MFG-02.md §5 FR-004` |
| F-PROF-005 Change password | User | U | `spec-MFG-02.md §5 FR-005` |
| F-PROF-005 Change password | Session | U | `spec-MFG-02.md §5 FR-005` |
| F-ACC-001 List staff | StaffAccount | R | `spec-MFG-03.md §5 FR-001` |
| F-ACC-002 Staff creation form | StaffAccount | R | `spec-MFG-03.md §5 FR-002` |
| F-ACC-003 Issue invitation | StaffInvitation | C,U | `spec-MFG-03.md §5 FR-003`; `spec-MFG-03.md §5.2 BR-003` |
| F-ACC-003 Issue invitation | OutboxEvent | C | `spec-MFG-03.md §5 FR-003` |
| F-ACC-004 Create staff account | User | C | `spec-MFG-03.md §5 FR-004`; approved D3 |
| F-ACC-004 Create staff account | StaffAccount | C | `spec-MFG-03.md §5 FR-004` |
| F-ACC-004 Create staff account | StaffInvitation | C | `spec-MFG-03.md §5 FR-004` |
| F-ACC-005 View staff detail | StaffAccount | R | `spec-MFG-03.md §5 FR-005` |
| F-ACC-006 Update staff | StaffAccount | U | `spec-MFG-03.md §5 FR-006` |
| F-ACC-006 Update staff | Session | U | `spec-MFG-03.md §5 FR-006` |
| F-ACC-007 Removal eligibility | StaffAccount | R | `spec-MFG-03.md §5 FR-007` |
| F-ACC-007 Removal eligibility | CustomerAssignment | R | `spec-MFG-03.md §6 StaffWorkSummary`; `S48-staff-accounts.md §3 open_work_counts` |
| F-ACC-007 Removal eligibility | DesignRequest | R | `spec-MFG-03.md §6 StaffWorkSummary` |
| F-ACC-007 Removal eligibility | Order | R | `spec-MFG-03.md §6 StaffWorkSummary` |
| F-ACC-008 Soft-delete staff | StaffAccount | U | `spec-MFG-03.md §5 FR-008` |
| F-ACC-008 Soft-delete staff | Session | U | `spec-MFG-03.md §5 FR-008` |
| F-ACC-008 Soft-delete staff | AuditEvent | C | `spec-MFG-03.md §5 FR-008` |
| F-ACC-009 Customer account list | User | R | `spec-MFG-03.md §5 FR-009`; `S51` `/system/customers` |
| F-PROD-001 Browse catalogue | Product | R | `spec-MFG-04.md §5 FR-001` |
| F-PROD-001 Browse catalogue | ProductImage | R | `S14-product-catalog.md §3` |
| F-PROD-002 Product detail | Product | R | `spec-MFG-04.md §5 FR-002` |
| F-PROD-002 Product detail | ProductSize | R | `S15-product-detail.md §3` |
| F-PROD-002 Product detail | ProductColor | R | `S15-product-detail.md §3` |
| F-PROD-002 Product detail | ProductMaterial | R | `S15-product-detail.md §3` |
| F-PROD-002 Product detail | VolumePricingTier | R | `spec-MFG-04.md §5.2 BR-008` |
| F-PROD-002 Product detail | ProductOption | R | `S15-product-detail.md §3` |
| F-PROD-003 Search products | Product | R | `spec-MFG-04.md §5 FR-003` |
| F-PROD-004 Product management list | Product | R | `spec-MFG-04.md §5 FR-004` |
| F-PROD-005 Product creation form | Product | R | `spec-MFG-04.md §5 FR-005` |
| F-PROD-006 Save product | Product | C | `spec-MFG-04.md §5 FR-006` |
| F-PROD-006 Save product | ProductVersion | C | `spec-MFG-04.md §5.2 BR-006` |
| F-PROD-006 Save product | ProductSize | C | `spec-MFG-04.md §5.1 FR-006`; approved D2 |
| F-PROD-006 Save product | ProductColor | C | `spec-MFG-04.md §5.1 FR-006`; approved D2 |
| F-PROD-006 Save product | ProductMaterial | C | `spec-MFG-04.md §5.1 FR-006`; approved D2 |
| F-PROD-006 Save product | VolumePricingTier | C | `spec-MFG-04.md §5.1 FR-006`; approved D2 |
| F-PROD-006 Save product | ProductOption | C | `spec-MFG-04.md §5.1 FR-006`; approved D2 |
| F-PROD-006 Save product | ProductImage | C | `spec-MFG-04.md §5.1 FR-006`; approved D2/D8 |
| F-PROD-007 Product edit model | Product | R | `spec-MFG-04.md §5 FR-007` |
| F-PROD-008 Update product | Product | U | `spec-MFG-04.md §5 FR-008` |
| F-PROD-008 Update product | ProductVersion | C | `spec-MFG-04.md §5.2 BR-006` |
| F-PROD-008 Update product | ProductSize | C,R | `S19-product-design-rules.md §3`; approved D2 |
| F-PROD-008 Update product | ProductColor | C,R | `S19-product-design-rules.md §3`; approved D2 |
| F-PROD-008 Update product | ProductMaterial | C,R | `S19-product-design-rules.md §3`; approved D2 |
| F-PROD-008 Update product | ProductOption | C,R | `S19-product-design-rules.md §3`; approved D2 |
| F-PROD-008 Update product | PrintArea | C,R | `S19-product-design-rules.md §3`; approved D2 |
| F-PROD-009 Archive confirmation | Product | R | `spec-MFG-04.md §5 FR-009` |
| F-PROD-010 Archive/delete product | Product | U,D | `spec-MFG-04.md §5 FR-010`; `spec-MFG-04.md §5.2 BR-005` |
| F-PROD-011 Visibility change | Product | U | `spec-MFG-04.md §5 FR-011` |
| F-PROD-012 Product Finder | Product | R | `spec-MFG-04.md §5 FR-012..017` |
| F-PROD-012 Product Finder | SearchSynonymSet | R | `spec-MFG-04.md §5.2 BR-011`; kept in the repository, not a table |
| F-PROD-013 AI Compare | Product | R | `spec-MFG-04.md §5 FR-018..025` |
| F-PROD-013 AI Compare | MaterialProfile | R | `spec-MFG-04.md §5 FR-025` |
| F-PROD-013 AI Compare | PrintMethod | R | `spec-MFG-04.md §5 FR-023/025` |
| F-PROD-014 Product advisory | Product | R | `spec-MFG-04.md §5 FR-021..025` |
| F-PROD-014 Product advisory | MaterialProfile | R | `spec-MFG-04.md §5 FR-025` |
| F-PROD-001/003 View/search catalogue | CatalogCategory, Industry, ProductIndustry, FabricColor, ProductMaterialColor | R | `spec-MFG-04.md §5.6.1`, §5.6.6 |
| F-PROD-006/008 Save product | ProductIndustry, ProductMaterialColor, SizeChart | C/D (per version) | `spec-MFG-04.md §5.6`; S17–S19 owner decision 2026-11-23 |
| F-PROD-013 AI Compare | CompareGroup, MaterialPrintOverride | R | `spec-MFG-04.md §5.6.4–5.6.5` |
| F-PROD-014 Product advisory | PrintMethod | R | `spec-MFG-04.md §5 FR-023/025` |
| F-PROD-015 Dony AI conversation history | ChatSession | C,R,U,D | `spec-MFG-04.md §5 FR-026`; `catalog_account_conversations` |
| F-PROD-015 Dony AI conversation history | Product | R | `spec-MFG-04.md §5 FR-026` |
| F-PROD-016 Category management | CatalogCategory | C,R,U | `spec-MFG-04.md §5 FR-027`; categories are never deleted |
| F-PROD-016 Category management | CompareGroup | R | `spec-MFG-04.md §5 FR-027` |
| F-PROD-017 Sales product list | Product | R | `spec-MFG-04.md §5 FR-028` |
| F-PROD-006/008 Save product | PrintShape, ProductVariantImage | C,U,D (per version) | `spec-MFG-04.md §5 FR-006/008`; `S19-product-design-rules.md §3` |
| F-PROD-001/002 View catalogue | ProductVariantImage, SubcategoryModelImage | R | `spec-MFG-04.md §5.6.1/5.6.3` |
| F-PROD-001/002 View catalogue | ProductEnglishCopy, MaterialProfile (English copy) | R | `spec-MFG-04.md §5.2 BR-021`; English storefront; `product_english_copy`, `material_profiles.english` (`20261222055118_catalog_english_content.sql`) |
| F-PROD-006/008 Save product | ProductEnglishCopy | C (per version) | `spec-MFG-04.md §5 FR-006`; BR-021; saved with each new product version; `20261222055118_catalog_english_content.sql` |
| F-DES-001 Design workspace | Product | R | `spec-MFG-05.md §5 FR-001` |
| F-DES-001 Design workspace | PrintArea | R | `S20-design-tool.md §3` |
| F-DES-002 Preview design | Asset | R | `spec-MFG-05.md §5 FR-002` |
| F-DES-002 Preview design | ProductOption | R | `spec-MFG-05.md §5 FR-002` |
| F-DES-003 Save design | Design | C,U | `spec-MFG-05.md §5 FR-003` |
| F-DES-003 Save design | DesignVersion | C | `spec-MFG-05.md §5 FR-003` |
| F-DES-003 Save design | DesignPlacement | C | `S20-design-tool.md §3`; approved D2 |
| F-DES-004 View designs | Design | R | `spec-MFG-05.md §5 FR-004` |
| F-DES-004 View designs | DesignRequest | R | `spec-MFG-05.md §5 FR-004` |
| F-DES-004 View designs | DesignVersion | R | `spec-MFG-05.md §5 FR-004` |
| F-DES-005 Request form | Product | R | `spec-MFG-05.md §5 FR-005` |
| F-DES-006 Submit request | DesignRequest | C | `spec-MFG-05.md §5 FR-006` |
| F-DES-006 Submit request | DesignRequestAsset | C | `spec-MFG-05.md §5.1 FR-006`; approved D8 |
| F-DES-006 Submit request | OutboxEvent | C | `spec-MFG-05.md §5 FR-006/008` |
| F-DES-007 Assess request | DesignRequest | U | `spec-MFG-05.md §5 FR-007` |
| F-DES-008 Notify request event | OutboxEvent | C | `spec-MFG-05.md §5 FR-008` |
| F-DES-009 List design work | DesignRequest | R | `spec-MFG-05.md §5 FR-009` |
| F-DES-009 List design work | CustomerAssignment | R | `spec-MFG-05.md §5.3 BR-003` |
| F-DES-010 Create/share version | Design | C,U | `spec-MFG-05.md §5 FR-010` |
| F-DES-010 Create/share version | DesignVersion | C,U | `spec-MFG-05.md §5 FR-010` |
| F-DES-010 Create/share version | DesignPlacement | C | `spec-MFG-05.md §6 DesignAsset variant`; approved D2 |
| F-DES-011 Notify collaboration | OutboxEvent | C | `spec-MFG-05.md §5 FR-011` |
| F-DES-012 Accept fee | DesignRequest | U | `spec-MFG-05.md §5 FR-012` |
| F-DES-013 Cancel request | DesignRequest | U | `spec-MFG-05.md §5 FR-013` |
| F-DES-014 Remove background | Asset | C,R | `spec-MFG-05.md §5 FR-014`; `spec-MFG-05.md §5.3 BR-010` |
| F-DES-015 Render mockups | ProductMockupTemplate | R | `spec-MFG-05.md §5 FR-015` |
| F-DES-015 Render mockups | DesignVersion | R | `spec-MFG-05.md §5 FR-015` |
| F-DES-016 Virtual try-on | DesignVersion | R | `spec-MFG-05.md §5 FR-016` |
| F-DES-017 Revision feedback (retired 2026-12-20) | DesignFeedback | R | `spec-MFG-05.md §5 FR-017`; legacy rows read-only |
| F-DES-017 Revision feedback (retired 2026-12-20) | Asset | R | `spec-MFG-05.md §5 FR-017`; attachments in `design_feedback.attachment_ids` |
| F-DES-018 Approve design (retired 2026-12-20) | CustomerApproval | R | `spec-MFG-05.md §5 FR-018`; legacy rows read-only |
| F-DES-019 Import design | Design | C | `spec-MFG-05.md §5 FR-019` |
| F-DES-019 Import design | DesignVersion | C | `spec-MFG-05.md §5 FR-019` |
| F-DES-020 Confirm customer source | CustomerProvidedConfirmation | C | `spec-MFG-05.md §5 FR-020` |
| F-DES-020 Confirm customer source | Design | U | `spec-MFG-05.md §5 FR-020` |
| F-DES-021 Staff reply (retired 2026-12-20) | StaffReply | R | `spec-MFG-05.md §5 FR-021`; legacy rows read-only |
| F-DES-022 No-print zone check | PrintShape | R | `spec-MFG-05.md §5 FR-022` |
| F-DES-022 No-print zone check | DesignPlacement | R | `spec-MFG-05.md §5 FR-022` |
| F-DES-023 Vector logo | Asset | C,R | `spec-MFG-05.md §5 FR-023`; print PNG and linked SVG |
| F-DES-024 Crop and erase | Asset | C,R | `spec-MFG-05.md §5 FR-024` |
| F-DES-010 Publish final design | FinalDesignFile | C,U | `spec-MFG-05.md §6 FinalDesignFile`; `design_version_mockups` |
| F-DES-013 Cancel request | DesignServiceCancellation | C,U | `spec-MFG-05.md §6 DesignServiceCancellation`; cancellation after assignment or after a design fee was accepted; with a fee the Customer pays (Paid) and Sales Admin confirms (Approved), with no fee it is Approved at once (`20261222240000_cancel_pay_then_confirm.sql`) |
| F-DES-013 Cancel request | PaymentTransaction | C | `spec-MFG-05.md §6 DesignServiceCancellation`; simulated SERVICE_FEE payment only when an order exists (C-30) |
| F-PAY-001 Order workflow model | Design | R | `spec-MFG-06.md §5 FR-001` |
| F-PAY-001 Order workflow model | Product | R | `spec-MFG-06.md §5 FR-001` |
| F-PAY-002 Create quote | Quote | C | `spec-MFG-06.md §5 FR-002` |
| F-PAY-002 Create quote | ProductVersion | R | `spec-MFG-06.md §5 FR-002` |
| F-PAY-002 Create quote | DesignVersion | R | `spec-MFG-06.md §5 FR-002` |
| F-PAY-002 Create quote | QuoteRequest | C,R | `spec-MFG-06.md §5 FR-002`; above the product's capacity the Customer asks Dony for a price (`20261222120000_dony_quote_requests.sql`); the quote built from a Dony price sets `order_quotes.quote_request_id` |
| F-PAY-003 Create/advance order | Order | C,U | `spec-MFG-06.md §5 FR-003` |
| F-PAY-003 Create/advance order | OrderBuyerId | C | `spec-MFG-06.md` Owner decisions 2026-12-18; `S33-order-summary.md` Owner decisions 2026-12-18 |
| F-PAY-003 Create/advance order | Quote | C,U | `spec-MFG-06.md §5.2 BR-015`; sample-revision quote (`order_quotes.revision_cycle`, `replaces_quote_id`) |
| F-PAY-003 Create/advance order | OrderDesignFiles | C,U | `spec-MFG-06.md §6 OrderDesignFiles`; `spec-MFG-06.md §5.2 BR-022` |
| F-PAY-003 Create/advance order | FinalDesignFile | R | `spec-MFG-05.md §6 FinalDesignFile` |
| F-PAY-003 Create/advance order | ProductionSample | C,U | `spec-MFG-06.md §5 FR-003` |
| F-PAY-003 Create/advance order | OrderTimelineEvent | C | `spec-MFG-06.md §5.2 BR-010` |
| F-PAY-003 Create/advance order | QuoteRequest | R | Order at exactly the Dony price while it is valid; the request then shows Ordered |
| F-PAY-004 Start payment | PaymentTransaction | C | `spec-MFG-06.md §5 FR-004` |
| F-PAY-004 Start payment | Order | R | `spec-MFG-06.md §5 FR-004` |
| F-PAY-005 Reconcile/refund | PaymentTransaction | R,U | `spec-MFG-06.md §5 FR-005` |
| F-PAY-005 Reconcile/refund | RefundRecord | C,U | `spec-MFG-06.md §5 FR-005`; `spec-MFG-06.md §5.2 BR-013` |
| F-PAY-005 Reconcile/refund | Order | U | `spec-MFG-06.md §5.2 BR-003/006` |
| F-PAY-005 Reconcile/refund | OrderTimelineEvent | C | `spec-MFG-06.md §5.2 BR-010` |
| F-PAY-006 Payment summary | Order | R | `spec-MFG-06.md §5 FR-006` |
| F-PAY-006 Payment summary | PaymentTransaction | R | `spec-MFG-06.md §5 FR-006` |
| F-PAY-006 Payment summary | RefundRecord | R | `spec-MFG-06.md §5 FR-006` |
| F-PAY-007 Cancellation and cancellation request | CancellationRequest | C,R,U | `spec-MFG-06.md §5 FR-007`; `spec-MFG-06.md §5.2 BR-013` |
| F-PAY-007 Cancellation and cancellation request | Order | U | `spec-MFG-06.md §5 FR-007` |
| F-PAY-007 Cancellation and cancellation request | PaymentTransaction | C | `spec-MFG-06.md §5 FR-007`; SERVICE_FEE payment |
| F-PAY-007 Cancellation and cancellation request | RefundRecord | C | `spec-MFG-06.md §6 OrderRefund` |
| F-PAY-007 Cancellation and cancellation request | OrderTimelineEvent | C | `spec-MFG-06.md §5 FR-007` |
| F-PAY-007 Cancellation and cancellation request | DesignServiceCancellation | C,U | Order with a Dony design or a sample (`cancellation_required`): pay the fee, then Sales Admin confirms; no fee cancels the order at once (`20261222240000_cancel_pay_then_confirm.sql`) |
| F-PAY-008 Order timer | Order | R,U | `spec-MFG-06.md §5 FR-008`; `run_order_timers` |
| F-PAY-008 Order timer | OrderTimelineEvent | C | `spec-MFG-06.md §5 FR-008` |
| F-PAY-008 Order timer | CancellationRequest | U | `spec-MFG-06.md §5 FR-008`; unpaid approved requests expire |
| F-PAY-008 Order timer | BatchRegistration | R,U | `spec-MFG-06.md §5 FR-008`; sample-response timer |
| F-ORD-001 List own orders | Order | R | `spec-MFG-07.md §5 FR-001` |
| F-ORD-002 Order detail | Order | R | `spec-MFG-07.md §5 FR-002` |
| F-ORD-002 Order detail | OrderBuyerId | R | `spec-MFG-06.md` Owner decisions 2026-12-18; last four digits only |
| F-ORD-002 Order detail | OrderTimelineEvent | R | `spec-MFG-07.md §5 FR-002` |
| F-ORD-002 Order detail | Contract | R | `spec-MFG-07.md §5 FR-002` |
| F-ORD-002 Order detail | PaymentTransaction | R | `spec-MFG-07.md §5 FR-002` |
| F-ORD-003 Cancel order | Order | U | `spec-MFG-07.md §5 FR-003`; approved interrogation: Cancellation |
| F-ORD-003 Cancel order | OrderTimelineEvent | C | `spec-MFG-07.md §5 FR-003`; approved interrogation: Cancellation |
| F-ORD-003 Cancel order | RefundRecord | C | `spec-MFG-07.md §5.2 BR-003`; only when applicable |
| F-ORD-004 Cancellation notice | OutboxEvent | C | `spec-MFG-07.md §5 FR-004` |
| F-ORD-005 Staff order list | Order | R | `spec-MFG-07.md §5 FR-005` |
| F-ORD-005 Staff order list | CustomerAssignment | R | `spec-MFG-07.md §5 FR-005` |
| F-ORD-006 Fulfilment transition | Order | U | `spec-MFG-07.md §5 FR-006` |
| F-ORD-006 Fulfilment transition | OrderTimelineEvent | C | `spec-MFG-07.md §5 FR-006` |
| F-ORD-007 Status notice | OutboxEvent | C | `spec-MFG-07.md §5 FR-007` |
| F-SALES-001 Admin pipeline | Consultation | R | `spec-MFG-08.md §5 FR-001` |
| F-SALES-002 Lead context | Consultation | R | `spec-MFG-08.md §5 FR-002` |
| F-SALES-002 Lead context | LeadDesignLink | R | `spec-MFG-08.md §5 FR-002` |
| F-SALES-003 Assign/reassign | CustomerAssignment | C,U | `spec-MFG-08.md §5 FR-003` |
| F-SALES-003 Assign/reassign | Consultation | U | `spec-MFG-08.md §5 FR-003` |
| F-SALES-003 Assign/reassign | StageHistory | C | `spec-MFG-08.md §5 FR-003` |
| F-SALES-003 Assign/reassign | DesignRequest | U | `spec-MFG-08.md §5 FR-003` |
| F-SALES-004 Sales notices | OutboxEvent | C | `spec-MFG-08.md §5 FR-004` |
| F-SALES-005 My pipeline | Consultation | R | `spec-MFG-08.md §5 FR-005` |
| F-SALES-005 My pipeline | CustomerAssignment | R | `spec-MFG-08.md §5 FR-005` |
| F-SALES-006 Lead activity | Consultation | R | `spec-MFG-08.md §5 FR-006` |
| F-SALES-006 Lead activity | StageHistory | R | `spec-MFG-08.md §5 FR-006` |
| F-SALES-006 Lead activity | InteractionLog | R | `spec-MFG-08.md §5 FR-006` |
| F-SALES-007 Lead detail | Consultation | R | `spec-MFG-08.md §5 FR-007` |
| F-SALES-007 Lead detail | InternalNote | R | `spec-MFG-08.md §5 FR-007` |
| F-SALES-007 Lead detail | AdminReview | R | `spec-MFG-08.md §5 FR-007` |
| F-SALES-008 Pipeline actions | Consultation | U | `spec-MFG-08.md §5 FR-008` |
| F-SALES-008 Pipeline actions | StageHistory | C | `spec-MFG-08.md §5 FR-008` |
| F-SALES-008 Pipeline actions | InteractionLog | C | `spec-MFG-08.md §5 FR-008` |
| F-SALES-008 Pipeline actions | InternalNote | C | `spec-MFG-08.md §5 FR-008` |
| F-SALES-008 Pipeline actions | AdminReview | C,U | `spec-MFG-08.md §5 FR-008` |
| F-SALES-008 Pipeline actions | LeadDesignLink | C,U | `spec-MFG-08.md §5 FR-008` |
| F-SALES-009 Case page | Consultation | R | `spec-MFG-08.md §5 FR-009`; `S54` |
| F-SALES-009 Case page | DesignRequest | R | `spec-MFG-08.md §5 FR-009` |
| F-SALES-009 Case page | Order | R | `spec-MFG-08.md §5 FR-009` |
| F-SALES-009 Case page | SalesCaseFirstOrder | C,R | `spec-MFG-08.md §5 FR-009`; `sales_case_first_orders` |
| F-SALES-010 CRM customer directory | User | R | `spec-MFG-08.md §5 FR-010`; `S55`/`S56` |
| F-SALES-010 CRM customer directory | CustomerAssignment | R | `spec-MFG-08.md §5 FR-010` |
| F-SALES-003 Assign/reassign (`add_lead`) | User | C | `spec-MFG-08.md §5 FR-003`; BR-014; S27; a new email creates an unactivated Customer account (`users.invited_at`) and the link can be resent to a corrected email (`20261222160000_lead_account_invite.sql`) |
| F-SALES-003 Assign/reassign (`add_lead`) | Consultation | C,U | `spec-MFG-08.md §5 FR-003`; S27; need, product, quantity, date, organization, contact title and phone, optional source (`20261222150000_add_lead_form.sql`, `20261222190000_simpler_gates.sql`) |
| F-SALES-011 Quote requests | QuoteRequest | R,U | `spec-MFG-08.md §5 FR-011`; quote cards on S27/S28 and S54; only Sales Admin writes the price (`staff_price_quote`) |
| F-SALES-011 Quote requests | QuoteRequestPrice | C,R | `spec-MFG-08.md §5 FR-011`; written by trigger each time the Sales Admin prices a request (`20261222180000_quote_history.sql`) |
| F-SALES-001 Admin pipeline | BatchRegistration, BatchShipTogether | R | Merge badge on order cards (`order_merge_status`, `20261222232000_batch_ship_together.sql`) |
| F-SALES-008 Pipeline actions (`edit_contact`) | Consultation | U | `spec-MFG-08.md §5 FR-008`; contact phone, organization, contact title and source while the lead is open (`sales_update_contact`, `20261222170000_edit_lead_contact.sql`) |
| F-SALES-011 Quote requests | Quote | R | `spec-MFG-08.md §5 FR-011`; price history of the lead on S54 (`sales_quote_history`) |
| F-CONTR-001 Find templates | ContractTemplate | R | `spec-MFG-09.md §5 FR-001` |
| F-CONTR-001 Find templates | Order | R | `spec-MFG-09.md §5 FR-001` |
| F-CONTR-002 Preview template | ContractTemplate | R | `spec-MFG-09.md §5 FR-002` |
| F-CONTR-003 Generate draft | Contract | C | `spec-MFG-09.md §5 FR-003` |
| F-CONTR-003 Generate draft | Order | R | `spec-MFG-09.md §5 FR-003` |
| F-CONTR-003 Generate draft | OrderBuyerId | R | `spec-MFG-09.md` Owner decisions 2026-12-18; full number in the PDF only |
| F-CONTR-004 Persist Ready contract | Contract | C,U | `spec-MFG-09.md §5 FR-004` |
| F-CONTR-004 Persist Ready contract | Asset | C | `spec-MFG-09.md §5 FR-004` |
| F-CONTR-005 Ready notice | OutboxEvent | C | `spec-MFG-09.md §5 FR-005` |
| F-CONTR-006 Manage templates | ContractTemplate | C,R,U | `spec-MFG-09.md §5 FR-006` |
| F-CONTR-007 Regenerate contract | Contract | C,U | `spec-MFG-09.md §5 FR-007` |
| F-CONTR-008 Sign contract | SigningChallenge | C,U | `spec-MFG-09.md §6 SigningChallenge` |
| F-CONTR-008 Sign contract | SignatureEvidence | C | `spec-MFG-09.md §5 FR-008`; stored in `order_contracts.signature_evidence` |
| F-CONTR-008 Sign contract | Contract | U | `spec-MFG-09.md §5 FR-008` |
| F-CONTR-008 Sign contract | Order | U | `spec-MFG-09.md §5.2 BR-005` |
| F-CONTR-009 Signing notice | OutboxEvent | C | `spec-MFG-09.md §5 FR-009` |
| F-MER-001 Batch choice view | Product | R | `spec-MFG-10.md §5 FR-001` |
| F-MER-001 Batch choice view | Batch | R | `spec-MFG-10.md §5 FR-001` |
| F-MER-001 Batch choice view | BatchSettings | R | `spec-MFG-10.md §6 BatchSettings` |
| F-MER-001 Batch choice view | Quote | R | `spec-MFG-10.md §5 FR-001` |
| F-MER-002 Batch policy view | BatchSettings | R | `spec-MFG-10.md §5 FR-001`; policy version kept in code |
| F-MER-003 Join batch | Batch | C,U | `spec-MFG-10.md §5 FR-003`; a new batch opens when none fits |
| F-MER-003 Join batch | BatchRegistration | C | `spec-MFG-10.md §5 FR-003`; one active registration per order |
| F-MER-003 Join batch | Quote | R | `spec-MFG-10.md §5 FR-003` |
| F-MER-004 Production planning console | Batch | R | `spec-MFG-10.md §5 FR-004`; `S46` |
| F-MER-004 Production planning console | BatchRegistration | R | `spec-MFG-10.md §5 FR-004` |
| F-MER-004 Production planning console | BatchSettings | R,U | `spec-MFG-10.md §6 BatchSettings`; Settings tab |
| F-MER-004 Production planning console | ProductionHoliday | C,R,D | `spec-MFG-10.md §6 BatchSettings`; holiday list |
| F-MER-004 Production planning console | ProductionCapacityProfile | C,R,U | `spec-MFG-10.md §6 ProductionCapacityProfile` |
| F-MER-008 Add paid order to a batch run | BatchShipTogether | C,R,U | `spec-MFG-10.md §5 FR-009`; "Extra orders" tab: Sales Admin adds or removes a paid order in the batch run; the order keeps its price and date (`20261222232000_batch_ship_together.sql`) |
| F-MER-004 Production planning console | Order | R | Paid orders that fit the batch's product, material and colour |
| F-MER-005 Batch economics estimate | Batch | R | `spec-MFG-10.md §5 FR-005` |
| F-MER-005 Batch economics estimate | BatchSettings | R | `spec-MFG-10.md §5 FR-005` |
| F-MER-006 Batch close and confirmation | Batch | U | `spec-MFG-10.md §5 FR-006` |
| F-MER-006 Batch close and confirmation | BatchRegistration | U | `spec-MFG-10.md §5 FR-006`; roll-over changes `batch_id` |
| F-MER-006 Batch close and confirmation | Order | U | `spec-MFG-10.md §5 FR-006` |
| F-MER-006 Batch close and confirmation | Contract | C | `spec-MFG-10.md §5 FR-006`; signing window after close |
| F-MER-007 Batch status notice and order-alone switch | BatchRegistration | R,U | `spec-MFG-10.md §5 FR-007` |
| F-MER-007 Batch status notice and order-alone switch | Order | U | `spec-MFG-10.md §6 Order alone switch` |
| F-MER-007 Batch status notice and order-alone switch | OrderTimelineEvent | C | `spec-MFG-10.md §6 Order alone switch`; `BatchLeftOrderAlone` |
| F-MER-007 Batch status notice and order-alone switch | OutboxEvent, Notification | C | One notice per Customer when a batch becomes Shortfall or Cancelled (trigger `batch_customer_notice`, `20261222241000_batch_customer_notices.sql`) |
| F-DA-001 Dashboard | AnalyticsResult | C,R | `spec-MFG-11.md §5 FR-001`; `spec-MFG-11.md §6` |
| F-DA-001 Dashboard | Order, OrderTimelineEvent, PaymentTransaction | R | `spec-MFG-11.md §5.4`; AnalyticsEvent has no table |
| F-DA-002 Metric detail | AnalyticsResult | C,R | `spec-MFG-11.md §5 FR-002` |
| F-DA-003 Export | ExportRequest | C,R,U | `spec-MFG-11.md §5 FR-003`; `spec-MFG-11.md §5.6` |
| F-DA-003 Export | AnalyticsResult | R | `spec-MFG-11.md §5.6` |
| F-DA-004 Funnel | ProductEntry | R | `spec-MFG-11.md §5.3/5.4` |
| F-DA-004 Funnel | JourneyIntent | R | `spec-MFG-11.md §5.3/5.4` |
| F-DA-004 Funnel | Order, Quote | R | `spec-MFG-11.md §5.4`; through the attribution tables |
| F-DA-004 Funnel | AnalyticsResult | C,R | `spec-MFG-11.md §5 FR-004` |
| F-DA-006 AI analysis | AnalyticsResult | C,R | `spec-MFG-11.md §5.5`; a confirmed plan creates new results |
| F-DA-006 AI analysis | AnalyticsConversation | C,R,U | `spec-MFG-11.md §5.7`; `analytics_conversations`; no delete action (open question 5) |
| F-SYS-001 View logs | AuditEvent | R | `spec-MFG-12.md §5 FR-001` |
| F-SYS-002 Search logs | AuditEvent | R | `spec-MFG-12.md §5 FR-002` |
| F-SYS-003 Backup console (retired 2026-12-22) | Backup | — | `spec-MFG-12.md §5 FR-003`; no table |
| F-SYS-004 Run backup (retired 2026-12-22) | Backup | — | `spec-MFG-12.md §5 FR-004`; no table |
| F-SYS-005 Restore (retired 2026-12-22) | RestoreJournal | — | `spec-MFG-12.md §5 FR-005`; no table |
| F-SYS-006 Settings form | SystemConfig | R | `spec-MFG-12.md §5 FR-006` |
| F-SYS-007 Save configuration | SystemConfig | C | `spec-MFG-12.md §5 FR-007`; versioned activation |
| F-SYS-007 Save configuration | AuditEvent | C | `spec-MFG-12.md §5 FR-007` |
| F-SYS-008 Config notice | OutboxEvent | C | `spec-MFG-12.md §5 FR-008` |

## Coverage per entity

| Entity | Created by | Read by | Updated by | Deleted by |
|---|---|---|---|---|
| User | F-USER-002, F-ACC-004, F-SALES-003 (`add_lead`) | F-USER-001/004/005/008, F-PROF-001/002/004, F-ACC-009, F-SALES-010 | F-USER-011, F-PROF-003/005 | — |
| StaffAccount | F-ACC-004 | F-USER-004/005, F-ACC-001/002/005/007 | F-ACC-006/008 | Soft-delete through F-ACC-008 |
| Session | F-USER-005 (Supabase Auth) | — | F-USER-006/011, F-PROF-005, F-ACC-006/008 | — |
| OneTimeToken | F-USER-003/009, F-PROF-003 | F-USER-010 | F-USER-003/009/011 | — |
| Notification | Owning outbox projection | F-USER-012 | F-USER-013 | — |
| OutboxEvent | Notification-producing functions | Worker projection | Delivery worker | — |
| StaffInvitation | F-ACC-003/004 | — | F-ACC-003 | — |
| Product and normalized children (incl. ProductEnglishCopy) | F-PROD-006 | F-PROD-001..014, F-DES-001/002, F-PAY-001/002 | F-PROD-008/011 | Draft hard-delete only; otherwise archive |
| Asset/ProductImage | Upload/save/generate functions | Product, design, contract and evidence functions | Scan/lifecycle processing | No unsupported deletion rule |
| SearchSynonymSet | Repository file (no table) | F-PROD-012 | Code change | — |
| CatalogCategory/CompareGroup | Seed; F-PROD-016 | F-PROD-001/003/013/016 | F-PROD-016 | Never deleted |
| PrintShape/ProductVariantImage/SubcategoryModelImage | F-PROD-006/008 | F-PROD-001/002, F-DES-001/022 | F-PROD-008 | Per version |
| ChatSession | F-PROD-015 | F-PROD-015 | F-PROD-015 | Deleted with the user; the Customer can delete a conversation |
| PrintMethod/MaterialProfile | Seed/reference source | F-PROD-013/014 | Administration not specified | — |
| Design/DesignVersion/Placement | F-DES-003/010/019 | F-DES-004/015/016/022, F-PAY-001/002 | F-DES-010/020 | — |
| FinalDesignFile | F-DES-010 | F-DES-004, F-PAY-003 | F-DES-010 | — |
| DesignServiceCancellation | F-DES-013, F-PAY-007 | Design request and order views, Sales Admin | F-DES-013, F-PAY-007 (Sales Admin confirms a paid fee) | — |
| DesignRequest | F-DES-006 | F-DES-004/009, F-ACC-007, F-SALES-009 | F-DES-007/012/013, F-SALES-003 | — |
| DesignFeedback/StaffReply/CustomerApproval (legacy) | No longer created (F-DES-017/018/021 retired) | Design detail views | — | — |
| CustomerProvidedConfirmation | F-DES-020 | Design detail views | Append-only | — |
| Quote (sizes in `request_json`) | F-PAY-002, F-PAY-003 (sample revision) | F-PAY-003, F-MER-001/003 | F-PAY-003 | — |
| QuoteRequest/QuoteRequestPrice | F-PAY-002; price rows by trigger (F-SALES-011) | F-PAY-002/003, F-SALES-011 | F-SALES-011 (Sales Admin price) | Price rows go with the request |
| Order (sizes in `size_quantities`) | F-PAY-003 | F-PAY-004/006/008, F-ORD-001/002/005, F-SALES-009, contract and batch functions | Payment, cancellation, timer, fulfilment, contract and batch functions | — |
| OrderDesignFiles | F-PAY-003 | F-ORD-002, staff order pages | F-PAY-003 | — |
| CancellationRequest | F-PAY-007 | F-ORD-002, Sales Admin order pages | F-PAY-007/008 | — |
| OrderBuyerId | F-PAY-003 | F-ORD-002, F-CONTR-003 | No change after ordering | — |
| ProductionSample | F-PAY-003 | Order detail/contract generation | F-PAY-003 | — |
| PaymentTransaction/RefundRecord | F-PAY-004/005/007, F-DES-013 | F-PAY-005/006, F-ORD-002, F-DA-001 | F-PAY-005 | — |
| OrderTimelineEvent | Order/payment/fulfilment transitions | F-ORD-002, analytics projection | Append-only | — |
| Consultation and CRM children | F-SALES-003/008 or approved S27 lead action | F-SALES-001/002/005/006/007 | F-SALES-003/008/009 | — |
| ContractTemplate | F-CONTR-006 | F-CONTR-001/002 | F-CONTR-006 | Archive only |
| Contract/SignatureEvidence | F-CONTR-003/004/007/008, F-MER-006 | F-ORD-002 and contract views | F-CONTR-004/007/008 | Void/supersede only |
| SigningChallenge | F-CONTR-008 | F-CONTR-008 | F-CONTR-008 (used once) | Expires after 10 minutes |
| SalesCaseFirstOrder | F-SALES-009 | F-SALES-009 | — | — |
| Batch/BatchRegistration | F-MER-003 | F-MER-001/004/005/007, F-PAY-008 | F-MER-003/006/007, F-PAY-008 | — |
| BatchShipTogether | F-MER-004 | F-MER-004, F-SALES-001 | F-MER-004 (removal sets `removed_at`) | — |
| BatchSettings/ProductionHoliday | Seed; F-MER-004 | F-MER-001/002/004/005 | F-MER-004 | Holidays can be removed |
| FlexiblePreference (legacy) | No longer created | Order detail of older orders | — | — |
| ProductionReadiness/IndividualProductionPlan/ProductionBatch/BatchMembership (legacy) | No longer created | Order detail of older orders | — | — |
| ProductionCapacityProfile | F-MER-004 | F-MER-001/004/006 | F-MER-004 | Inactivation/versioning only |
| ProductEntry/JourneyIntent (and attribution rows) | Validated collector/owning events | F-DA-001/004 | Append-only | Retention cleanup only |
| AnalyticsConversation | F-DA-006 | F-DA-006 | F-DA-006 | Only with the account |
| AnalyticsResult | F-DA-001/002/004/006 | F-DA-001/002/003/004/006 | — | Seven-day expiry cleanup |
| ExportRequest | F-DA-003 | F-DA-003 | F-DA-003 worker | Seven-day expiry cleanup |
| AuditEvent | Business/system actions | F-SYS-001/002 | Append-only | 365-day retention cleanup |
| Backup (retired) | — | — | — | — |
| SystemConfig | F-SYS-007 | F-SYS-006 | New version, not in-place | — |
| RestoreJournal (retired) | — | — | — | — |

## Anomalies

| Kind | Entity or function | Hypothesis (missing function / surplus entity) | Resolution |
|---|---|---|---|
| Entity with no C | SearchSynonymSet | Missing administration function | Kept in the repository (`apps/storefront/src/lib/search-config.ts`), not a table; changed by a code change (spec-MFG-04 open question resolved in spec sync). |
| Entity with no C | PrintMethod, MaterialProfile, ProductMockupTemplate | Missing administration function | Retain as seeded reference data because product comparison/mockup functions require them; do not invent admin functions. |
| Entity with no C | ProductionCapacityProfile | Missing function in function list | Written on the S46 Settings tab through F-MER-004 (`save_capacity_profile`). |
| Entity with no C/U/D | StaffWorkSummary | Surplus persisted entity | Treat as a derived read projection, not a table or CSV (approved D1). |
| Entity with no C/U/D | ProductSearchIndex | Surplus mandated table | Treat as a logical derived projection; physical storage is a Plan decision (approved D1). |
| Entity with no C/U/D | MergeRecommendation, BatchJoinBlock | Surplus persisted entity | Derived; no table. BatchJoinBlock counts Expired registrations (`batch_expired_count`). |
| Entity with no C/U/D | TryOnSessionJob | Surplus persisted entity | Keep session-memory only as explicitly required; no table/CSV (approved D1). |
| Declared entity untouched | AIAnalysisResult | Missing persistence decision | Resolved 2026-12-22: a final answer is an entry of `analytics_conversations.exchanges` (spec-MFG-11 D-04). |
| Function touching no entity | F-USER-007 Recovery form | Missing function | Screen-only function; no persisted interaction required. |
| Function touching no entity | Static About/Contact screens | Missing function | Static content; intentionally outside business data CRUD. |
| Multiple creators | Notification | Ownership unclear | Owning modules create OutboxEvent; MFG-01 projection creates the recipient Notification, separating ownership (approved D4). |
| Multiple creators | AuditEvent | Ownership unclear | Events originate across modules but MFG-12 owns schema, redaction and retention. |
| Declared entity untouched | SystemCapability | Surplus entity | Derive from active StaffAccount and User capability; no separate table (approved D1/D3). |
| Declared entity untouched | ChatMessage | Missing persistence decision | Resolved: ChatSession is stored in `catalog_account_conversations` (F-PROD-015) and ChatMessage is an entry of its `exchanges` array. |
| Retired function | F-DES-017, F-DES-018, F-DES-021 | Surplus entities | DesignFeedback, StaffReply and CustomerApproval are legacy tables read only for older designs; no function creates rows. |
| Retired function | F-SYS-003..005 | Surplus entities | Backup and RestoreJournal have no table (retired 2026-12-22). |
| Entity with no function | Legacy v4.2 production tables | Surplus entities | `flexible_preferences`, `production_readiness`, `individual_production_plans`, `production_batches`, `batch_memberships` and the three notice tables stay for older orders only (`20261218090000_batch_production.sql`). |
| Entity with no C/U/D | AnalyticsEvent | Surplus entity | No table; analytics reads `orders`, `order_events`, `payment_attempts` and the attribution tables directly. |
| New function | F-SALES-011 Quote requests | Function list | Declared in `spec-MFG-08.md §5 FR-011` (spec sync 2); Added to `docs/spec/docs/function-list.md` in spec sync 2. |
| Function without its own ID | BatchShipTogether ("Extra orders" tab, MFG-10 FR-009) | Missing function | Added as F-MER-008 in spec sync 2. |
