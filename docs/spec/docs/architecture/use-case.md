Use cases synced with the module specs, the [function list](../function-list.md) and the website as of 2026-12-22 (spec-sync step 5; spec sync 2 with the code at `1ae5be3d`, 2026-12-22, Claude (spec sync 2, for Long)). Use case IDs are kept; names marked "formerly" changed with the website. Retired functions stay listed with "(retired)"; a use case whose functions are all retired is marked Retired.

| Use Case ID | Use case | Primary actor | Other actors | Includes | Subfunctions |
|---|---|---|---|---|---|
| UC-G01 | View product catalog | Guest | Member; Sales (read-only product list) | — | MFG-04/F-PROD-001, MFG-04/F-PROD-002, MFG-04/F-PROD-017 |
| UC-G02 | Search products | Guest | Member | — | MFG-04/F-PROD-003; Should keyword matching/suggestions: MFG-04/F-PROD-012 |
| UC-G03 | Register account | Guest | System (Supabase Auth verification email) | — | MFG-01/F-USER-001, MFG-01/F-USER-002, MFG-01/F-USER-003 |
| UC-G04 | Compare products with AI | Member | Guest (must sign in first); AI workflow service | — | MFG-04/F-PROD-013 |
| UC-G05 | Ask product advisory | Member | Guest (must sign in first); AI workflow service | — | MFG-04/F-PROD-014, MFG-04/F-PROD-015 |
| UC-G06 | Activate account created by Dony (DBIZ3 extension, added 2026-12-22) | Guest (invited Customer) | Sales Admin (adds the lead and resends the link); System (Supabase Auth activation email) | — | MFG-01/F-USER-014 |
| UC-M01 | Log in | Guest | Invited employee (invitation acceptance) | — | MFG-01/F-USER-004, MFG-01/F-USER-005 |
| UC-M02 | Forgot password | Guest | System (Supabase Auth reset email) | — | MFG-01/F-USER-007, MFG-01/F-USER-008, MFG-01/F-USER-009 |
| UC-M03 | Reset password | Guest | None | — | MFG-01/F-USER-010, MFG-01/F-USER-011 |
| UC-M04 | Log out | Member | None | — | MFG-01/F-USER-006 |
| UC-M09 | View notifications | Member | System (in-app notifications written with committed events) | — | MFG-01/F-USER-012, MFG-01/F-USER-013 |
| UC-M05 | View Profile | Member | None | — | MFG-02/F-PROF-001 |
| UC-M06 | Manage profile | Member | None | UC-M05, UC-M07, UC-M08 | MFG-02/F-PROF-001, MFG-02/F-PROF-002, MFG-02/F-PROF-003, MFG-02/F-PROF-004, MFG-02/F-PROF-005 |
| UC-M07 | Edit Profile | Member | None | — | MFG-02/F-PROF-002, MFG-02/F-PROF-003 |
| UC-M08 | Change password | Member | None | — | MFG-02/F-PROF-004, MFG-02/F-PROF-005 |
| UC-C01 | Design product | Customer | System (no-print zone check); AI workflow service (background removal, logo redraw, try-on) | — | MFG-05/F-DES-001, MFG-05/F-DES-002, MFG-05/F-DES-003, MFG-05/F-DES-014, MFG-05/F-DES-015, MFG-05/F-DES-016, MFG-05/F-DES-022, MFG-05/F-DES-023, MFG-05/F-DES-024 |
| UC-C02 | Product Customization | Customer | None | UC-C01, UC-C03, UC-C04 | MFG-05/F-DES-001, MFG-05/F-DES-002, MFG-05/F-DES-003 |
| UC-C03 | View designs and design requests (formerly View designs and review shared versions) | Customer | Lead's Sales owner / Sales Admin (unchanged-import confirmation) | — | MFG-05/F-DES-004, MFG-05/F-DES-020; retired: MFG-05/F-DES-017, MFG-05/F-DES-018 |
| UC-C04 | Request design service | Customer | Lead's Sales owner / Sales Admin (complexity assessment); System (in-app notifications) | — | MFG-05/F-DES-005, MFG-05/F-DES-006, MFG-05/F-DES-007, MFG-05/F-DES-008, MFG-05/F-DES-012, MFG-05/F-DES-013 |
| UC-C05 | Finalize order | Customer | Sales Admin (sample steps; prices large-order quote requests) | — | MFG-06/F-PAY-001, MFG-06/F-PAY-002, MFG-06/F-PAY-003 |
| UC-C06 | Choose production option (formerly Choose merge option) | Customer | None | — | MFG-10/F-MER-001, MFG-10/F-MER-002, MFG-10/F-MER-003 |
| UC-C07 | Cancel order | Customer | Sales Admin (cancellation requests, confirmation of paid cancellations, staff cancellation); System (order timer) | — | MFG-07/F-ORD-003, MFG-07/F-ORD-004, MFG-06/F-PAY-007 |
| UC-C08 | Track order status | Customer | None | — | MFG-07/F-ORD-001, MFG-07/F-ORD-002 |
| UC-C09 | View/Sign contract | Customer | None | UC-C10, UC-C11 | None; composite use case |
| UC-C10 | Receive Ready contract notice | Customer | None | — | MFG-09/F-CONTR-005 |
| UC-C11 | Sign contract | Customer | None | — | MFG-09/F-CONTR-008, MFG-09/F-CONTR-009 |
| UC-C12 | Make payment | Customer | Sales Admin (reconciliation and refund outcomes) | — | MFG-06/F-PAY-004, MFG-06/F-PAY-005, MFG-06/F-PAY-006 |
| UC-S01 | View assignment | Sales | Sales Admin | — | MFG-08/F-SALES-005, MFG-08/F-SALES-006, MFG-08/F-SALES-010 |
| UC-S02 | Update customer consultation | Sales | Sales Admin (also prices large-order quote requests) | — | MFG-08/F-SALES-007, MFG-08/F-SALES-008, MFG-08/F-SALES-009, MFG-08/F-SALES-011 |
| UC-S03 | Prepare and publish final design (formerly Prepare/share design and reply to feedback) | Sales | Sales Admin; Customer (unchanged-import confirmation) | — | MFG-05/F-DES-009, MFG-05/F-DES-010, MFG-05/F-DES-011, MFG-05/F-DES-019; retired: MFG-05/F-DES-021 |
| UC-S04 | Update order status | Sales Admin | Sales (assigned-customer orders, read-only); System (order timer) | — | MFG-07/F-ORD-005, MFG-07/F-ORD-006, MFG-07/F-ORD-007, MFG-06/F-PAY-008 |
| UC-C14 | Generate contracts | Sales Admin | None | — | MFG-09/F-CONTR-001, MFG-09/F-CONTR-002, MFG-09/F-CONTR-003, MFG-09/F-CONTR-004 |
| UC-C15 | Manage contract templates and unsigned revisions | Sales Admin | Sales (read-only templates) | — | MFG-09/F-CONTR-006, MFG-09/F-CONTR-007 |
| UC-C13 | Manage company contracts | Sales Admin | None | UC-C14, UC-C15 | MFG-09/F-CONTR-001, MFG-09/F-CONTR-002, MFG-09/F-CONTR-003, MFG-09/F-CONTR-004, MFG-09/F-CONTR-006, MFG-09/F-CONTR-007 |
| UC-C17 | View production planning and batches (formerly View merge-eligible orders) | Sales Admin | System | — | MFG-10/F-MER-004, MFG-10/F-MER-005 |
| UC-C18 | Confirm batch (formerly Confirm merge batch) | Sales Admin | Customer (batch status, Shortfall/Cancelled notices and Order alone switch); System | — | MFG-10/F-MER-006, MFG-10/F-MER-007, MFG-10/F-MER-008 |
| UC-C16 | Optimize order through batch production (formerly Optimize order) | Sales Admin | None | UC-C17, UC-C18 | MFG-10/F-MER-004, MFG-10/F-MER-005, MFG-10/F-MER-006, MFG-10/F-MER-007, MFG-10/F-MER-008 |
| UC-C19 | Assign consultant | Sales Admin | System (Supabase Auth activation email for a lead added with a new email) | — | MFG-08/F-SALES-001, MFG-08/F-SALES-002, MFG-08/F-SALES-003, MFG-08/F-SALES-004 |
| UC-C21 | View dashboard and journey conversion | Sales Admin | System (validated evidence and aggregation) | — | MFG-11/F-DA-001, MFG-11/F-DA-002, MFG-11/F-DA-004 |
| UC-C22 | Export data | Sales Admin | None | — | MFG-11/F-DA-003 |
| UC-C20 | Data Analytics and prompt-based explanation | Sales Admin | AI workflow service (n8n "Analytics Explainer") | UC-C21, UC-C22 | MFG-11/F-DA-001, MFG-11/F-DA-002, MFG-11/F-DA-003, MFG-11/F-DA-004, MFG-11/F-DA-006 |
| UC-C24 | Add product | Sales Admin | None | — | MFG-04/F-PROD-004, MFG-04/F-PROD-005, MFG-04/F-PROD-006 |
| UC-C25 | Update product info | Sales Admin | None | — | MFG-04/F-PROD-007, MFG-04/F-PROD-008 |
| UC-C26 | Delete product | Sales Admin | None | — | MFG-04/F-PROD-009, MFG-04/F-PROD-010 |
| UC-C27 | Publish/ Unpublish product | Sales Admin | None | — | MFG-04/F-PROD-011 |
| UC-C23 | Manage product catalog | Sales Admin | None | UC-C24, UC-C25, UC-C26, UC-C27 | MFG-04/F-PROD-004, MFG-04/F-PROD-005, MFG-04/F-PROD-006, MFG-04/F-PROD-007, MFG-04/F-PROD-008, MFG-04/F-PROD-009, MFG-04/F-PROD-010, MFG-04/F-PROD-011, MFG-04/F-PROD-016 |
| UC-S06 | Add Dony staff account | System Admin | System (Supabase Auth invitation email) | — | MFG-03/F-ACC-001, MFG-03/F-ACC-002, MFG-03/F-ACC-003, MFG-03/F-ACC-004 |
| UC-S07 | Update Dony staff information, role or status | System Admin | None | — | MFG-03/F-ACC-005, MFG-03/F-ACC-006 |
| UC-S08 | Deactivate or delete Dony staff account | System Admin | None | — | MFG-03/F-ACC-007, MFG-03/F-ACC-008 |
| UC-S05 | Manage Dony staff accounts | System Admin | None | UC-S06, UC-S07, UC-S08 | MFG-03/F-ACC-001, MFG-03/F-ACC-002, MFG-03/F-ACC-003, MFG-03/F-ACC-004, MFG-03/F-ACC-005, MFG-03/F-ACC-006, MFG-03/F-ACC-007, MFG-03/F-ACC-008 |
| UC-S12 | View customer accounts (DBIZ3 extension, added 2026-12-22) | System Admin | None | — | MFG-03/F-ACC-009 |
| UC-S09 | Monitor system logs | System Admin | None | — | MFG-12/F-SYS-001, MFG-12/F-SYS-002 |
| UC-S10 | Backup & restore data — Retired 2026-12-22 (not offered on the website) | System Admin | None | — | retired: MFG-12/F-SYS-003, MFG-12/F-SYS-004, MFG-12/F-SYS-005 |
| UC-S11 | Configure system | System Admin | None | — | MFG-12/F-SYS-006, MFG-12/F-SYS-007, MFG-12/F-SYS-008 |

## Totals

54 use case IDs: 53 active and 1 retired (UC-S10). Each use case is counted once, under the module that owns most of its functions; UC-C07 and UC-S04 also use one MFG-06 function each (F-PAY-007, F-PAY-008).

| Module | Use cases | Active | Use case IDs |
|---|---:|---:|---|
| MFG-01 Identity & Access | 7 | 7 | UC-G03, UC-G06, UC-M01, UC-M02, UC-M03, UC-M04, UC-M09 |
| MFG-02 Profile & Settings | 4 | 4 | UC-M05, UC-M06, UC-M07, UC-M08 |
| MFG-03 Dony Staff Accounts | 5 | 5 | UC-S05, UC-S06, UC-S07, UC-S08, UC-S12 |
| MFG-04 Product Catalog | 9 | 9 | UC-G01, UC-G02, UC-G04, UC-G05, UC-C23, UC-C24, UC-C25, UC-C26, UC-C27 |
| MFG-05 Product Design | 5 | 5 | UC-C01, UC-C02, UC-C03, UC-C04, UC-S03 |
| MFG-06 Order & Payment | 2 | 2 | UC-C05, UC-C12 |
| MFG-07 Order Management | 3 | 3 | UC-C07, UC-C08, UC-S04 |
| MFG-08 Sales | 3 | 3 | UC-C19, UC-S01, UC-S02 |
| MFG-09 Contract Management | 6 | 6 | UC-C09, UC-C10, UC-C11, UC-C13, UC-C14, UC-C15 |
| MFG-10 Order Optimization (Merge) — Batch | 4 | 4 | UC-C06, UC-C16, UC-C17, UC-C18 |
| MFG-11 Data Analytics | 3 | 3 | UC-C20, UC-C21, UC-C22 |
| MFG-12 System Operations | 3 | 2 | UC-S09, UC-S10 (retired), UC-S11 |
| **Total** | **54** | **53** | |

Each of the 125 function IDs appears in the use case named in its function-list row. Composite use cases repeat the functions of the use cases they include; F-PROD-016 (categories) and F-DA-006 (prompt analysis) belong to the composite use cases UC-C23 and UC-C20 themselves. F-CONTR-005 (Ready contract notice) belongs only to UC-C10.
