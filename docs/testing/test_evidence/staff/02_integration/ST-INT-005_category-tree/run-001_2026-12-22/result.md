# ST-INT-005 · run-001 · Cycle 5

**PASS · 23:24–23:29 UTC+7** · 2026-12-22 · UTC+7 · Thanh / Codex · Windows 11 Home 26300 · Node 24.19.0 · npm 11.17.0 · [dev 9bbd7c8c](https://github.com/ankhanhwork/weavelink-project/commit/9bbd7c8ceb890073ced1d596636ab015eee3cd0a). Chrome 159.0.8154.113 via Playwright 1.65.2, English, localhost:3001 (next start). Developer regression. Member acceptance pending.

Category create, edit, duplicate, compare-group and Storefront visibility checks passed with isolated data.

Sales Admin loaded 38 categories and eight groups on localhost. Code was disabled in Edit, no Delete control, and the new subcategory form required a group with a default selection. Cancelled both forms. No shared catalog writes.

For the write path used disposable PostgreSQL 16.15 with the repository taxonomy definition from 20261123070424. Bound the Sales Admin and catalog database callbacks to a local transaction and called the actual [Staff handler](../../../../../../../apps/staff/src/lib/category-admin.ts) and [Storefront reader](../../../../../../../apps/storefront/src/lib/catalog-query.ts). Used minimal synthetic product tables. Initial fixture used integer instead of bigint for price and was corrected before the successful run.

| Check | Expected and observed |
|---|---|
| Create uat_top and uat_child | 200 each |
| Reuse either code | 409 DUPLICATE_CATEGORY twice |
| Omit child compare group | 422 INVALID_CATEGORY |
| Without a published product | Neither node appears |
| Publish one fixture, edit both names | Updated top and Updated child, count 1 each, original codes |

Rollback confirmed, temporary server stopped. The write path exercised handlers directly, not a shared-site save.

[Capture 1](Sales-Admin-S52-edit.jpg) · [Capture 2](Sales-Admin-S52-new.jpg)

[Case register](../../../test_cases.md) · [Cycle 5](../../../../../test_report.md#cycle-5-staff-local-checks)
