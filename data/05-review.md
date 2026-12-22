---
artifact: Data Model Review
step: S7
generated: 2026-09-30
sources: docs/prd.md; docs/spec/README.md; docs/spec/specs/spec-MFG-01.md through spec-MFG-12.md; docs/spec/screens/S01 through S50; data/01-entity-dictionary.md; data/02-crud-matrix.md; data/03-erd.mmd; data/04-data-model.md; data/06-edge-case-register.md; data/07-end-to-end-traceability.md; data/seed/*.csv
---

# WeaveLink Data Model Review

## Rubric

| Criterion | Result | Evidence from the input | Minimum change proposed |
|---|---|---|---|
| Completeness | Pass | Every persisted field group in module §5 I/O and §6 entity tables is represented directly, as a cited normalized child, or as a cited immutable snapshot in `04-data-model.md`. Transient/derived objects are explicitly excluded under `01-entity-dictionary.md` D1. | None. Revisit only if the Plan step chooses persistence for catalogue chat/search projections. |
| Correctness | Pass | Cardinalities follow explicit ownership, lifecycle and version language in MFG-01..12; every ERD relationship has a citation comment. The Session 7 validation schema preserves `phone` as `TEXT`, applies supported required/unique constraints, and keeps all other physical type choices conservative for the Plan step. Order cancellation and change-over-time behavior use the confirmed human answers. | None. |
| Minimality | Pass | Identity values live on User rather than being duplicated on StaffAccount; no BuyerOrganization master, cancellation table, SystemCapability table, StaffWorkSummary table, search-index table, MergeRecommendation table, TryOn table or AI chat/result table is introduced. | None. |
| Readability | Pass | The logical model is grouped into identity, catalogue, design, order/payment/contract, CRM/production and analytics/operations domains; canonical aliases are recorded in `01`. | None. |
| Extensibility | Pass | Product rules and order quantities are normalized and versioned; immutable Quote/Order snapshots and OrderQuoteCycle preserve historical behavior when current catalogue data changes. | None. |
| Integration | Pass | VNPay uses PaymentTransaction/provider identities and RestoreJournal; SMTP/in-app delivery uses OutboxEvent/Notification; private files use Asset; AI try-on and analytics conversation are transient according to the external-system boundaries. | None. Provider/runtime selection remains a Plan task and is not invented here. |
| Traceability | Pass | Every table row, spec-declared type, conflict decision and ERD relationship cites `docs/spec/` or a confirmed human decision grounded in the interrogation module. `07-end-to-end-traceability.md` covers every specified FR ID from PRD scope through field contract, entity/attribute, deterministic seed evidence and screen. Natural-key coverage explicitly assesses all 66 logical tables without promoting operational uniqueness rules into unsupported business identities. | None. |

## Seed scenario coverage

Coverage means that the CSV package contains the persistent data prerequisites and representative states for the scenario. It does not claim that application code, external providers or deferred screens exist.
`Must` is the approved MVP path; `Should`, `Could`, and `Won't` retain the meanings defined in `docs/prd.md §1`. Release status is recorded here instead of inventing a priority column in product tables.

| Scenario ID | Rows that make it runnable | Covered? |
|---|---|---|
| MFG-01 US-1 Register account | `users`, `one_time_tokens`, `outbox_events` | Yes (Must/MVP) |
| MFG-01 US-2 Log in | `users`, `staff_accounts`, `sessions` | Yes (Must/MVP) |
| MFG-01 US-3 Forgot password | `users`, `one_time_tokens`, `outbox_events` | Yes (Must/MVP) |
| MFG-01 US-4 Reset password | consumed and active rows in `one_time_tokens`; revoked row in `sessions` | Yes (Must/MVP) |
| MFG-01 US-5 Log out | revoked row in `sessions` | Yes (Must/MVP) |
| MFG-01 US-6 View notifications | read/unread and failed-email rows in `notifications` | Yes (Must/MVP) |
| MFG-02 US-1 View profile | active verified rows in `users` | Yes (Should) |
| MFG-02 US-2 Manage profile | versioned/updated rows in `users` and email-change token row | Yes (Should) |
| MFG-02 US-3 Edit profile | `users.version` and `updated_at` rows | Yes (Should) |
| MFG-02 US-4 Change password | `users`, current/revoked `sessions` | Yes (Should) |
| MFG-03 US-1 Add staff | `users`, `staff_accounts`, `staff_invitations` | Yes (Could) |
| MFG-03 US-2 Update staff | Active/Suspended/Invited/Deleted rows in `staff_accounts` | Yes (Could) |
| MFG-03 US-3 Deactivate/delete staff | Suspended and Deleted rows plus retained assignment/history records | Yes (Could) |
| MFG-03 US-4 Manage staff | role/lifecycle variants in `staff_accounts` | Yes (Could) |
| MFG-04 US-1 View catalogue | Published `products`, versions, images, options, sizes, colors, materials and tiers | Yes (Must) |
| MFG-04 US-2 Search products | Published products and `search_synonym_sets` | Yes (Should) |
| MFG-04 US-3 Add product | Draft row in `products` with normalized child data | Yes (Should) |
| MFG-04 US-4 Update product | immutable `product_versions` structure and version fields | Yes (Should) |
| MFG-04 US-5 Delete product | Draft and Archived lifecycle evidence in catalogue schema; no unsupported historical hard-delete row | Yes (Should) |
| MFG-04 US-6 Publish/unpublish | Published, Hidden, Draft and Archived rows in `products` | Yes (Should) |
| MFG-04 US-7 Manage catalogue | complete normalized catalogue dataset | Yes (Should) |
| MFG-04 US-8 Everyday keyword search | exact synonym examples and searchable product labels | Yes (Should) |
| MFG-04 US-9 AI Compare | six products across two branches, five material profiles and supported print data | Yes for data prerequisites (Should); provider runtime not simulated |
| MFG-04 US-10 Product advisory | same grounded Product/MaterialProfile/PrintMethod facts | Yes for data prerequisites (Should); provider runtime not simulated |
| MFG-05 US-1 Design product | Saved `designs`, immutable versions and placements | Yes (Must) |
| MFG-05 US-2 Product customization | product rules, assets, placements and versions | Yes (Must) |
| MFG-05 US-3 View saved design | Saved/Delivered/ProofDelivered/Draft rows | Yes (Must) |
| MFG-05 US-4 Request design service | DesignRequest lifecycle states from Submitted through Rejected, including Approved and Assigned | Yes (Could) |
| MFG-05 US-5 Send design to customer | shared versions, feedback, replies and approvals | Yes (Could) |
| MFG-05 US-6 Remove background | original/processed Asset metadata and placement preservation fields | Yes for data prerequisites (Should); transient processing is intentionally not seeded |
| MFG-05 US-9 Vector logo | model fields `assets.vector_asset_id` and method `VectorLogo` | No seed row yet (Should); the seed predates the fields (C-19) |
| MFG-05 US-10 Crop and erase | original/processed Asset metadata and placement fields | Yes for data prerequisites (Should); editing runs in the browser and is not seeded |
| MFG-05 US-7 Preview supported angles | Front/Back `product_mockup_templates` | Yes (Should) |
| MFG-05 US-8 Virtual try-on | valid design/product/assets exist | Yes for data prerequisites (Should); personal photos/jobs are intentionally session-only |
| MFG-06 US-1 Create order/digital approval | Quote, size quantities, Order, cycle and timeline rows | Yes (Must) |
| MFG-06 US-2 Physical sample | all sample states including RevisionRequested and Approved | Yes (Must) |
| MFG-06 US-3 Contract/deposit | Ready/Signed contracts and succeeded DEPOSIT transactions | Yes (Must) |
| MFG-06 US-4 Delivery/balance/completion | Shipped, DeliveredAwaitingBalance and Completed Orders with evidence and BALANCE | Yes (Must) |
| MFG-06 US-5 Reconcile/refund | Pending/Succeeded/Failed/Expired payments and limited full-system refund records | Yes (Should reconciliation / Could refund); Must/MVP manual-refund behavior is not replaced |
| MFG-07 US-1 Track order | every canonical Order status and append-only timeline | Yes (Must) |
| MFG-07 US-2 Cancel order | Cancelled Order and cancellation timeline evidence; no cancellation table | Yes (Must/MVP pre-deposit cancellation; Could full cancellation) |
| MFG-07 US-3 Update order status | canonical state/timeline examples | Yes (Must) |
| MFG-08 US-1 Assign/reassign Sales | active/history `customer_assignments` | Yes (Could) |
| MFG-08 US-2 Work Sales Pipeline | all principal open/closed-lost pipeline states | Yes (Could) |
| MFG-08 US-3 CRM context/notes/reviews | scoped designs, interactions, notes and review outcomes | Yes (Could) |
| MFG-09 US-1 Manage/generate contracts | template statuses and Contract Draft/Ready/Signed/Superseded/Voided | Yes (Must/Could) |
| MFG-09 US-2 Review/sign contract | `signature_evidence` bound to Signed contracts | Yes (Must) |
| MFG-09 US-3 Update/notify contract | Superseded/Voided/Ready rows plus outbox events | Yes (Could) |
| MFG-10 US-1 Choose production terms | standard/flexible rows in `flexible_preferences` | Yes (Could) |
| MFG-10 US-2 Prioritize scheduled production | ScheduledOpen batches and memberships | Yes (Could) |
| MFG-10 US-2a Calculate calendar/capacity | readiness calendar and unique active capacity profiles | Yes (Could) |
| MFG-10 US-3 Group/fallback | shared batches plus individual Approved/Started/Completed plans | Yes (Could) |
| MFG-11 US-1 Business overview | validated events and Overview results | Yes (Should) |
| MFG-11 US-2 Export result | Queued/Running/Succeeded/Failed export jobs | Yes (Could) |
| MFG-11 US-3 Funnel/waiting states | ProductEntry, JourneyIntent, milestone events and Funnel results | Yes (Could) |
| MFG-11 US-4 Prompt analysis | protected AnalyticsResult facts exist | Yes for data prerequisites (Could); since 2026-12-22 AI chats are saved in `analytics_conversations`, which has no seed |
| MFG-12 US-1 Monitor logs | INFO/WARN/ERROR redacted audit rows | Yes (Won't) |
| MFG-12 US-2 Backup/restore | successful/failed/running backups and restore journals | Yes (Won't), with row-count exception below |
| MFG-12 US-3 Configure system | immutable configuration versions plus ConfigChanged outbox/notification evidence | Yes (Won't), with row-count exception below |

## Seed quantity exceptions

These exceptions avoid inventing unsupported business data merely to reach five rows.

| Table | Rows | Reason and evidence |
|---|---:|---|
| `search_synonym_sets.csv` | 1 | The spec defines one versioned mapping but leaves ownership/storage to Plan (`spec-MFG-04.md §10 Q3`); extra releases would invent change history. |
| `print_methods.csv` | 2 | Direct print is specified in `spec-MFG-04.md §9`; embroidery is explicitly referenced as separate decoration in MFG-10. No additional named methods are invented. |
| `customer_provided_confirmations.csv` | 4 | Only unchanged Customer-provided imports may receive this evidence (`spec-MFG-05.md §5.4`); Dony-created/changed versions are deliberately excluded. |
| `refund_records.csv` | 3 | Refund is Could/full-system behavior; MVP BR-019 uses `manual_refund_required` and explicitly creates no provider refund request. |
| `system_configs.csv` | 3 | MFG-12 is Won't and configuration versions must represent actual approved changes; extra versions would invent a change history. |
| `restore_journals.csv` | 3 | MFG-12 is Won't and restore operations are exceptional; the rows cover Succeeded, Failed and Running without inventing more operations. |

## Integrity-check results

- Generator: `data/seed/generate_seed.py`
- Regeneration command: `uv run data/seed/generate_seed.py`
- Output: 66 CSV files, 597 rows, UTF-8, LF, header row, deterministic UUIDs and sorted primary keys. The generator validates all assertions before writing a CSV.
- Passed: all checked foreign keys; unique normalized email, SKU and immutable order number; unique active production type/material profile; exact token TTLs; required lifecycle variants; approved TryOn prerequisites without a personal-photo row; MFG-12 ConfigChanged notice chain; one design-fee-bearing first Order; every Order total formula; Cancelled/Completed coverage; verified Customer empty state.
- Cross-artifact checks: 66 catalogue/ERD/schema/seed tables agree; 86 Mermaid relationships agree; every persisted table has exactly one owner; supported schema constraints and text phone representation are present; every specified FR ID is indexed; all three reviewer-ready trace fixtures join correctly.

## Files produced

| File | Step | Status |
|---|---|---|
| `data/01-entity-dictionary.md` | S1 | Complete |
| `data/02-crud-matrix.md` | S2 | Complete |
| `data/03-erd.mmd` | S3 | Complete; Mermaid only |
| `data/04-data-model.md` | S4 | Complete; conceptual ERD embedded unchanged |
| `data/data-model-MFG-01.md` through `data/data-model-MFG-12.md` | S7 | Module ownership indexes generated from the canonical whole-system model |
| `data/schema/schema-MFG-01.sql` through `data/schema/schema-MFG-12.sql` | S7 | SQLite validation schema; all foreign keys are deferrable and validated at seed-load commit |
| `data/schema/load_seed.py` | S7 | Creates the schema and imports numerically ordered CSV files in filename order |
| `data/seed/generate_seed.py` | S5 | Complete; version-controlled deterministic generator |
| `data/seed/*.csv` (75 files) | S5/S7 | Complete; generated, version-controlled, and numerically ordered for deterministic SQLite loading |
| `data/05-review.md` | S6 | Complete |
| `data/06-edge-case-register.md` | S7 | Complete; data-rule and edge-case coverage evidence |
| `data/07-end-to-end-traceability.md` | S7 | Complete; exact PRD-to-FR-to-seed-to-screen review index |
| `data/tools/check_data_package.py` | S7 | Complete; cross-artifact consistency checker |
| `data/tools/check_end_to_end_traceability.py` | S7 | Complete; FR and exact-fixture trace checker |
| `.gitignore` | S5 | Generator-only ignore rule added |

## Change 2026-11-23 — MFG-04 §5.6 catalogue restructure

- Added 8 MFG-04 tables (compare_groups, catalog_categories, industries, product_industries, fabric_colors, product_material_colors, material_print_overrides, size_charts) and new columns on product_versions, material_profiles and print_methods, following the owner-approved spec change.
- Seed pricing, MOQ and per-order maximum now follow the Dony reference price list; colours are mapped per material; print methods carry composition rules. Values Dony has not confirmed are marked `needs_confirmation`.
- The validation schema keeps its single-column primary-key convention, so link tables have surrogate ids here; the Supabase migration uses composite keys.
- Adding tables renumbered the generated CSV prefixes (owner approved removing the superseded files).
- Checks: generate_seed.py all assertions PASS; check_data_package.py PASS (74 tables, 97 relationships); load_seed.py PASS; check_end_to_end_traceability.py PASS.

## Change 2026-12-18 — MFG-06 buyer contact, citizen ID, Individual buyers and sample fee

- Source: Owner decisions 2026-12-16 and 2026-12-18 in `spec-MFG-06.md`, `spec-MFG-09.md`, S30 and S33. Owner approved this data change on 2026-12-18.
- New optional columns `contact_phone`, `contact_email` and `signer_position` on `quotes`, `orders` and `contracts`; new columns `sample_choice` and `sample_fee_vnd` on `quotes` and `orders`; buyer type Individual.
- New MFG-06 table `order_buyer_ids` for the citizen ID of Individual buyers. All five seeded numbers are visibly fake (`000000000002` to `000000000012`).
- Seed orders now cover five Individual orders, one stored Reseller Shop order without buyer contact, and all three sample choices. Order 5 has 50 garments so that the sample is required and free. Amounts derived from order totals changed with the sample fee.
- Samples were linked to the wrong orders: an order's approved sample could belong to another order and not be Approved. Sample 1 now belongs to order 3 and sample 3 to order 9; orders and contracts bind their own Approved sample, or none when the sample was skipped. The generator asserts this.
- `03-erd.mmd` differed from the embedded copy in one label since 2026-11-25 ("may hold employee role"), so `check_data_package.py` failed. The file now uses the later wording, "may hold employee account".
- The new table renumbered CSV files 67 to 74, which are now 68 to 75.
- Not covered at that time, done in the next change: the buyer type on `design_requests`, the Individual model on `consultations`, and seed unit prices that follow the volume tiers.
- Output: 75 CSV files, 739 rows.
- Checks: generate_seed.py all assertions PASS; check_data_package.py PASS (75 tables, 98 relationships); load_seed.py PASS; check_end_to_end_traceability.py PASS.

## Change 2026-12-18 — Declared buyer type and prices that follow the price list

- Source: Owner decisions 2026-12-16 in `spec-MFG-04.md` §5.6.2, S24 §9a and S27 (Customer-declared model). Owner approved this data change on 2026-12-18.
- `design_requests.buyer_type` is new and optional; `consultations.customer_model` also allows Individual. The seed lead takes the type declared on the Customer's first request; request 1 has none, so its lead stays Unclassified.
- Every product now has MOQ 10, at most 499 garments per order, and the tiers 10–49, 50–99, 100–299 and 300–499. The higher tiers are 95%, 90% and 85% of the first price. This is the later owner decision of 2026-12-16 recorded in `docs/build/build-log.md` and used by the live catalogue; §5.6.2 was updated to it on 2026-12-18.
- Order unit price = volume tier + material surcharge + print surcharge (BR-008). The sample fee uses the first tier. Totals, deposits, contracts, payments, refunds and flexible incentives are derived from it, and the generator asserts the price of every order.
- Orders for jackets and protective wear named 100% cotton, which those products do not offer. They now use an offered material, with screen print because direct print needs 80% cotton.
- Known and unchanged: some orders use a design made for another product, because seven designs are shared by twelve orders.
- Output: 75 CSV files, 744 rows.
- Checks: generate_seed.py all assertions PASS; check_data_package.py PASS (75 tables, 98 relationships); load_seed.py PASS; check_end_to_end_traceability.py PASS.
