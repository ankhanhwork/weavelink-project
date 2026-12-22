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
| Correctness | Pass | Cardinalities follow explicit ownership, lifecycle and version language in MFG-01..12; every ERD relationship has a citation comment. Physical types, required fields, checks and unique keys follow `supabase/migrations/`; `phone` and citizen ID are `text`. Order cancellation and change-over-time behavior use the confirmed human answers. | None. |
| Minimality | Pass | Identity values live on User rather than being duplicated on StaffAccount; no BuyerOrganization master, cancellation table, SystemCapability table, StaffWorkSummary table, search-index table, MergeRecommendation table, TryOn table or AI chat/result table is introduced. | None. |
| Readability | Pass | The logical model is grouped into identity, catalogue, design, order/payment/contract, CRM/production and analytics/operations domains; canonical aliases are recorded in `01`. | None. |
| Extensibility | Pass | Product rules and order quantities are normalized and versioned; immutable Quote/Order snapshots and OrderQuoteCycle preserve historical behavior when current catalogue data changes. | None. |
| Integration | Pass | Payment is an internal simulation recorded in `payment_attempts`; SMTP/in-app delivery uses OutboxEvent/Notification; private files use Asset; AI try-on and analytics conversation are transient according to the external-system boundaries. | None. Provider/runtime selection remains a Plan task and is not invented here. |
| Traceability | Pass | Every table row, spec-declared type, conflict decision and ERD relationship cites `docs/spec/` or a confirmed human decision grounded in the interrogation module. `07-end-to-end-traceability.md` covers every specified FR ID from PRD scope through field contract, entity/attribute, deterministic seed evidence and screen. Natural-key coverage explicitly assesses the logical tables without promoting operational uniqueness rules into unsupported business identities. | None. |

## Seed scenario coverage

Coverage refers to the seed regenerated on 2026-12-22 (C-19). It means that the CSV package contains the persistent data prerequisites and representative states for the scenario. It does not claim that application code, external providers or deferred screens exist.
`Must` is the approved MVP path; `Should`, `Could`, and `Won't` retain the meanings defined in `docs/prd.md §1`. Release status is recorded here instead of inventing a priority column in product tables.

| Scenario ID | Rows that make it runnable | Covered? |
|---|---|---|
| MFG-01 US-1 Register account | `users`, `one_time_tokens`, `outbox_events` | Yes (Must/MVP) |
| MFG-01 US-2 Log in | `users`, `staff_accounts`, `sessions` | Yes (Must/MVP) |
| MFG-01 US-3 Forgot password | `users`, `one_time_tokens`, `outbox_events` | Yes (Must/MVP) |
| MFG-01 US-4 Reset password | consumed and open rows in `one_time_tokens`; revoked row in `sessions` | Yes (Must/MVP) |
| MFG-01 US-5 Log out | revoked row in `sessions` | Yes (Must/MVP) |
| MFG-01 US-6 View notifications | read and unread rows in `notifications` | Yes (Must/MVP); no failed-email row |
| MFG-02 US-1 View profile | active verified rows in `users` | Yes (Should) |
| MFG-02 US-2 Manage profile | versioned/updated rows in `users` and email-change token row | Yes (Should) |
| MFG-02 US-3 Edit profile | `users.version` and `updated_at` rows | Yes (Should) |
| MFG-02 US-4 Change password | `users`, current/revoked `sessions` | Yes (Should) |
| MFG-03 US-1 Add staff | `users`, `staff_accounts`, `staff_invitations` | Yes (Could) |
| MFG-03 US-2 Update staff | Active/Suspended/Invited/Deleted rows in `staff_accounts` | Yes (Could) |
| MFG-03 US-3 Deactivate/delete staff | Suspended and Deleted rows plus retained assignment/history records | Yes (Could) |
| MFG-03 US-4 Manage staff | role/lifecycle variants in `staff_accounts` | Yes (Could) |
| MFG-04 US-1 View catalogue | Published `products`, versions, images, options, sizes, colors, materials and tiers | Yes (Must) |
| MFG-04 US-2 Search products | Published products; synonyms live in application configuration (no table) | Yes (Should) |
| MFG-04 US-3 Add product | Draft row in `products` with normalized child data | Yes (Should) |
| MFG-04 US-4 Update product | immutable `product_versions` structure and version fields | Yes (Should) |
| MFG-04 US-5 Delete product | Draft and Archived lifecycle evidence in catalogue schema; no unsupported historical hard-delete row | Yes (Should) |
| MFG-04 US-6 Publish/unpublish | Published, Hidden, Draft and Archived rows in `products` | Yes (Should) |
| MFG-04 US-7 Manage catalogue | complete normalized catalogue dataset | Yes (Should) |
| MFG-04 US-8 Everyday keyword search | exact synonym examples and searchable product labels | Yes (Should) |
| MFG-04 US-9 AI Compare | six products across two branches, four material profiles and three print methods | Yes for data prerequisites (Should); provider runtime not simulated |
| MFG-04 US-10 Product advisory | same grounded Product/MaterialProfile/PrintMethod facts | Yes for data prerequisites (Should); provider runtime not simulated |
| MFG-05 US-1 Design product | Saved `designs`, immutable versions and placements | Yes (Must) |
| MFG-05 US-2 Product customization | product rules, assets, placements and versions | Yes (Must) |
| MFG-05 US-3 View saved design | Saved/Delivered/ProofDelivered/Draft rows | Yes (Must) |
| MFG-05 US-4 Request design service | `design_requests` in Submitted, Delivered, Rejected and Cancelled | Yes (Could) |
| MFG-05 US-5 Send design to customer | delivered Dony design with mockups; legacy feedback, reply and approval rows | Yes (Could) |
| MFG-05 US-6 Remove background | original/processed Asset metadata and placement preservation fields | Yes for data prerequisites (Should); transient processing is intentionally not seeded |
| MFG-05 US-9 Vector logo | model fields `assets.vector_asset_id` and method `VectorLogo` | Yes (Should); one vectorized logo with a `VectorLogo` placement |
| MFG-05 US-10 Crop and erase | original/processed Asset metadata and placement fields | Yes for data prerequisites (Should); editing runs in the browser and is not seeded |
| MFG-05 US-7 Preview supported angles | Front/Back `product_mockup_templates` | Yes (Should) |
| MFG-05 US-8 Virtual try-on | valid design/product/assets exist | Yes for data prerequisites (Should); personal photos/jobs are intentionally session-only |
| MFG-06 US-1 Create order/digital approval | `order_quotes`, `orders` with size quantities, `order_events` | Yes (Must) |
| MFG-06 US-2 Physical sample | `order_samples` Approved and Shipped; no revision cycle | Yes (Must) |
| MFG-06 US-3 Contract/deposit | Signed and Voided contracts and succeeded DEPOSIT payments | Yes (Must) |
| MFG-06 US-4 Delivery/balance/completion | one Completed order with delivery evidence and BALANCE payment | Yes (Must) |
| MFG-06 US-5 Reconcile/refund | Succeeded and Failed payments and one refund | Yes (Should reconciliation / Could refund) |
| MFG-07 US-1 Track order | orders in Completed, InProduction, Cancelled, SampleShipped and PendingContract, with `order_events` | Yes (Must) |
| MFG-07 US-2 Cancel order | Cancelled order, `cancellation_requests`, `order_refunds`, `design_service_cancellations` | Yes |
| MFG-07 US-3 Update order status | canonical state/timeline examples | Yes (Must) |
| MFG-08 US-1 Assign/reassign Sales | active/history `customer_assignments` | Yes (Could) |
| MFG-08 US-2 Work Sales Pipeline | leads in LEAD_IN, ASSIGNED, PROPOSAL_QUOTATION, SAMPLE_CONTRACT, CLOSED_WON and CLOSED_LOST | Yes (Could) |
| MFG-08 US-3 CRM context/notes/reviews | scoped designs, interactions, notes and review outcomes | Yes (Could) |
| MFG-09 US-1 Manage/generate contracts | Draft, Active and Archived templates; Signed and Voided contracts | Yes (Must/Could) |
| MFG-09 US-2 Review/sign contract | `order_contracts.signature_evidence` and `contract_signing_challenges` | Yes (Must) |
| MFG-09 US-3 Update/notify contract | Voided contract and `ContractReady` outbox event | Yes (Could) |
| MFG-10 US-1 Choose production terms | `batch_registrations`; one legacy `flexible_preferences` row | Yes (Could) |
| MFG-10 US-2 Prioritize scheduled production | one open `batches` row with a registration and capacity profile | Yes (Could) |
| MFG-10 US-2a Calculate calendar/capacity | `batch_settings`, `production_holidays`, `production_capacity_profiles` | Yes (Could) |
| MFG-10 US-3 Group/fallback | one batch and one removed `batch_ship_together` row | Yes (Could) |
| MFG-11 US-1 Business overview | orders, payments and one `analytics_results` row | Yes (Should) |
| MFG-11 US-2 Export result | one Succeeded export job | Yes (Could) |
| MFG-11 US-3 Funnel/waiting states | product entry, journey, checkout and attribution rows | Yes (Could) |
| MFG-11 US-4 Prompt analysis | `analytics_results` and one `analytics_conversations` row | Yes for data prerequisites (Could) |
| MFG-12 US-1 Monitor logs | INFO/WARN/ERROR redacted audit rows | Yes (Won't) |
| MFG-12 US-2 Backup/restore | backup and restore are retired (no table) | Not applicable |
| MFG-12 US-3 Configure system | one configuration version with a `SystemConfigActivated` outbox event and notification | Yes (Won't) |

## Seed quantity exceptions

The seed is deliberately compact: a few coherent rows per table, centred on five orders (completed; under 50 without a sample; cancelled; sample on the way; in a batch). A table with one row is not an exception that needs a separate reason. States without a row (for example a sample revision or a Pending payment) are listed in the coverage table above; rules for them are database checks, listed in `06-edge-case-register.md`. Tables without a CSV file are listed with their reason in `data/seed/excluded-tables.json`.

## Integrity-check results

- Generator: `data/seed/generate_seed.py`
- Regeneration command: `uv run data/seed/generate_seed.py`
- Output: 86 CSV files, 476 rows, UTF-8, LF, header row, deterministic UUIDs and sorted primary keys. Schema and business assertions run before any file is written.
- Cross-artifact checks: `uv run data/tools/check_data_package.py` (catalogue, ERD, schema script, column names, types, NOT NULL, CHECK, unique keys, foreign keys, business rules) and `uv run data/tools/check_end_to_end_traceability.py`.
- Not done: no load into a PostgreSQL server, so triggers, functions and row-level security were not exercised against these rows.

## Files produced

| File | Step | Status |
|---|---|---|
| `data/01-entity-dictionary.md` | S1 | Complete |
| `data/02-crud-matrix.md` | S2 | Complete |
| `data/03-erd.mmd` | S3 | Complete; Mermaid only |
| `data/04-data-model.md` | S4 | Complete; conceptual ERD embedded unchanged |
| `data/data-model-MFG-01.md` through `data/data-model-MFG-12.md` | S7 | Module ownership indexes generated from the canonical whole-system model |
| `data/schema/current-schema.sql` | S7 | Generated current schema (107 tables) from `supabase/migrations/` |
| `data/schema/load-seed.sql` | S7 | Generated `psql` script that loads the CSV files into that schema; not yet run against a server |
| `data/seed/generate_seed.py` | S5 | Complete; version-controlled deterministic generator |
| `data/seed/*.csv` (86 files) | S5/S7 | Complete; generated, version-controlled, numbered in load order |
| `data/archive/2026-11/` | S5/S7 | The 2026-11 seed, SQLite schema and tools, kept as mid-term evidence; not used |
| `data/05-review.md` | S6 | Complete |
| `data/06-edge-case-register.md` | S7 | Complete; data-rule and edge-case coverage evidence |
| `data/07-end-to-end-traceability.md` | S7 | Complete; exact PRD-to-FR-to-seed-to-screen review index |
| `data/tools/check_data_package.py` | S7 | Complete; cross-artifact consistency checker |
| `data/tools/check_end_to_end_traceability.py` | S7 | Complete; FR and exact-fixture trace checker |
| `.gitignore` | S5 | Generator-only ignore rule added |

## History of the 2026-11 package (archived)

The three change records below describe the package now in `data/archive/2026-11/`, not the current seed.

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
- Seed orders now cover five Individual orders, one older order without buyer contact, and all three sample choices. Order 5 has 50 garments so that the sample is required and free. Amounts derived from order totals changed with the sample fee.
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

## Change 2026-12-22 — Seed rebuilt on the current database (C-19)

- Owner approved rebuilding the package to match the database that `supabase/migrations/` creates. The generator takes table and column names, checks and keys from the migrations.
- The 2026-11 package moved to `data/archive/2026-11/`.
