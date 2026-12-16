# Storefront defect register

[Plan](../../test_plan.md) · [System report](../../test_report.md) · [Cases](test_cases.md) · [Defects](bug_report.md) · [App report](test_report.md)

## Current defects

One current-cycle defect (BUG-17). The historical import below is partial. Do not count it as a current open or closed issue.

| ID | Case and failed run | Impact and severity | Owner and priority | Latest status | Fix SHA | Retest and regression | Reviewer |
|---|---|---|---|---|---|---|---|
| BUG-17 | SF-INT-002 run-001 | Price sort returns products in creation-date order for `/api/catalog` without `view=styles`. Medium; the catalog page is not affected | Unassigned · P2 | Open | — | Retest SF-INT-002 after a fix | — |

## Append-only transition history

| Timestamp | Bug | From → to | Actor | Action, cause or reason | Run, change and evidence |
|---|---|---|---|---|---|
| 2026-12-16 23:00 +07:00 | BUG-17 | — → Open | QA (Quốc Anh) | Found by SF-INT-002 step 6 | [run-001](02_integration/SF-INT-002_public-catalog/run-001_2026-12-16/result.md) |

For each new issue add a section with steps, expected and actual outcomes, affected role and build, reproducibility, scope, root cause, fix, subsequent attempts and closure decision. Keep all failed retests visible.

### BUG-17 · Medium · Storefront · price sorting in the catalog API

- Steps: `GET /api/catalog?page_size=100&sort=unit_price_vnd` (or `price_desc`), Guest.
- Expected: products ordered by the From price (MFG-04, S14 sort).
- Actual: ordered by creation date (equal prices by name). Observed ascending: 49000, 196000, 219000, 49000, …
- Affected: `dev` `4e90c08` (code unchanged since `6ee3c60`, 2026-11-23). Always reproducible when the products differ in price and creation time.
- Not affected: the catalog page (`view=styles` sorts again) and Finder (drops `sort`).
- Root cause: operator precedence in `apps/storefront/src/lib/catalog-query.ts:58` (`a ?? b ? x : y`). Likely fix: parenthesise, `byPrice(a,b) ?? (input.sort==="created_at" ? … : …)`. Not applied here.
- Why unit tests missed it: no case sorts by price without `view=styles`.

## Tester 1 history

2026-11-10 · NA · dev-na-tester1-uat · base 0298cd5 · localhost with synthetic data. Initial observations, developer updates and branch acceptance are distinct. The pre-PR check still required independent confirmation. Mixed results remain mixed.

[Other app and shared issues](../staff/bug_report.md#tester-1-history) · [System history](../../test_report.md#tester-1-baseline) · [Integration matrix](../../test_report.md#integration-review)

### BUG-01 · Cao · Cần quyết định — Storefront chỉ hiện 20/50 sản phẩm Published; sản phẩm mới tạo ở Staff không bao giờ lên Storefront
- **Trang/Spec:** Storefront S14 `/catalog`, S01; Staff S16/S17. Spec: MFG-04 FR-001, SC-001 ("Published products"), S14 acceptance #1; test X1/X3.
- **Tái hiện:** Đăng nhập Staff (Sales Admin) → `/admin/products` thấy 54 sản phẩm (50 Published: Bảo hộ 17, Thun 10, Khoác 9, Polo 9, Sơ mi 9). Mở Storefront `/catalog` → "Showing 20 of 20" (Bảo hộ 8, Khoác 8, Polo 4). `GET /api/catalog?category=Thun` → 0.
- **Thực tế:** `apps/storefront/src/lib/catalog-query.ts:29` chỉ cho qua SKU nằm trong danh sách cố định (`hasCatalogPresentation`), dòng 32 cắt cứng 20. Sản phẩm mới Publish ở Staff (kể cả đủ ảnh) không có trong danh sách này nên không hiện ở Home/Catalog/tìm kiếm.
- **Mong đợi:** Mọi sản phẩm Published hợp lệ hiện ở Catalog, phân trang theo `page_size` (≤100).
- **Ghi chú:** Build log 08/11 ghi giới hạn 20 sản phẩm do chủ dự án yêu cầu để demo. Cần chủ dự án xác nhận giữ hay bỏ trước R10.

| Issue | Developer update | Details |
|---|---|---|
| BUG-01, BUG-02 | Đã sửa trong code, chưa tái kiểm độc lập | Catalog hiện 50/50 sản phẩm Published, phân trang 20/20/10, sản phẩm Thun tìm được bằng SKU |

| Issue | Pre-PR result | Observation | Reference |
|---|---|---|---|
| BUG-01 | PASS | `/api/catalog` trả 50 (khớp 50 Published bên Staff), 3 trang 20/20/10 | `catalog-query.ts`, `catalog-presentation.ts` |

### BUG-02 · TB — Sản phẩm Published ngoài danh sách vẫn mở được bằng URL nhưng không tìm/liệt kê được
- **Spec:** S15 acceptance #1, S14 acceptance #1/#2 (cùng quy tắc hiển thị).
- **Tái hiện:** Trên Storefront mở `/products/bf86a373-470c-4ed3-9c91-22850cf71746` (SKU `DEMO-MFG04-TEE-08`, Published).
- **Thực tế:** Trang chi tiết trả 200; nhưng `GET /api/catalog?q=DEMO-MFG04-TEE-08` → 0 kết quả, không có trong Catalog.
- **Mong đợi:** Cùng một quy tắc hiển thị cho danh sách, tìm kiếm và chi tiết.
- **Đã đạt:** Draft/Hidden/Archived đều trả 404 ở cả API lẫn trang (S15-3 ✓).

| Issue | Developer update | Details |
|---|---|---|
| BUG-01, BUG-02 | Đã sửa trong code, chưa tái kiểm độc lập | Catalog hiện 50/50 sản phẩm Published, phân trang 20/20/10, sản phẩm Thun tìm được bằng SKU |

| Issue | Pre-PR result | Observation | Reference |
|---|---|---|---|
| BUG-02 | PASS | SKU `DEMO-MFG04-TEE-08` tìm được và mở được; Draft/Hidden/Archived → 404 ở API và trang | `catalog-query.ts` |

### BUG-04 · TB — Bộ lọc/từ khóa gợi ý trỏ tới danh mục không có sản phẩm
- **Spec:** S14 (bộ lọc allowlist theo dữ liệu hiện có), MFG-04 §5.4.
- **Tái hiện:** `/catalog` → ô Category có "Thun", "Sơ mi"; từ khóa phổ biến "thun". Chọn Category = Thun.
- **Thực tế:** 0 sản phẩm ("Thun" và "Sơ mi" không có sản phẩm nào trong danh sách hiển thị — hệ quả BUG-01). Cũng không kiểm chứng được ca `aothun` (SC-004) vì không có sản phẩm thun hiển thị.
- **Mong đợi:** Chỉ liệt kê danh mục/từ khóa có kết quả, hoặc catalog có sản phẩm tương ứng.

| Issue | Developer update | Details |
|---|---|---|
| BUG-04 | Đã sửa trong code, chưa tái kiểm độc lập | Danh mục và từ khóa phổ biến chỉ hiện khi có sản phẩm Published tương ứng; `aothun` trả 9 kết quả |

| Issue | Pre-PR result | Observation | Reference |
|---|---|---|---|
| BUG-04 | PASS | Cả 5 danh mục đều có sản phẩm; `aothun` 9 kết quả, Thun 9, Sơ mi 9; danh mục/từ khóa chỉ hiện khi có sản phẩm | `catalog-query.ts`, `tests/catalog-query.test.mjs` |

### BUG-06 · Thấp · Cần quyết định — Trang Contact lệch spec S03
- **Tái hiện:** `/contact`.
- **Thực tế:** (a) không có link website `dongphuc.dony.vn` (S03 mục 3 #5); (b) nút "Request Design Service" dẫn tới `/catalog` (nhãn không khớp đích; S03 không có CTA này, S24 hoãn trong MVP); (c) có thêm khối "Prepare your inquiry" (3 bước) không có trong spec.
- **Mong đợi:** Khớp S03 hoặc có quyết định đổi spec. Log 08/11 cho thấy (a)(b) là yêu cầu của chủ dự án.

No separate fix entry in this source.

| Issue | Pre-PR result | Observation | Reference |
|---|---|---|---|
| BUG-06 | BLOCKED | Chờ quyết định theo spec S03 hay theo thay đổi đã yêu cầu | `contact/page.tsx` |

### BUG-07 · Thấp — About: ba thẻ "Business areas" là link tới /catalog
- **Tái hiện:** `/about`, thẻ "Fashion manufacturing →", "Export garment production →", "Uniforms and workwear →".
- **Thực tế:** cả ba đều dẫn `/catalog`, trong khi catalog chỉ có đồng phục/bảo hộ; spec S02 mục 3 #4 coi đây là nội dung thông tin tĩnh.
- **Mong đợi:** Không là link, hoặc dẫn đúng đích.

| Issue | Developer update | Details |
|---|---|---|
| BUG-07 | Đã sửa | Thẻ lĩnh vực ở About không còn là link |

| Issue | Pre-PR result | Observation | Reference |
|---|---|---|---|
| BUG-07 | PASS | 3 thẻ lĩnh vực là `<article>`, không phải link | `about/page.tsx` |

### BUG-08 · Thấp · Cần quyết định — "Request design service" đang hiển thị
- **Spec:** S01/S14/S15 "Mockup deviations": ẩn trong MVP vì S24 hoãn.
- **Thực tế:** Nút hiện ở S15 (`/design-requests/new?product_id=…`) và Contact. Kế hoạch dự án xây toàn bộ hệ thống nên có thể là chủ ý (R5 đã làm luồng này) — cần xác nhận quy tắc hiển thị cho bản hiện tại.

No separate fix entry in this source.

| Issue | Pre-PR result | Observation | Reference |
|---|---|---|---|
| BUG-08 | BLOCKED | Chờ quyết định bản MVP hay bản đầy đủ | `products/[id]/page.tsx` |

### BUG-09 · Thấp — Tên sản phẩm khác nhau giữa các màn hình
- **Tái hiện:** Catalog hiện "Áo Gile Bảo Hộ Màu Hồng Phối Trắng Nổi Bật"; bấm "Customize this product" → công cụ thiết kế (S20) hiển thị "Áo bảo hộ lao động · Demo 4"; Staff S16 cũng dùng tên DB.
- **Nguyên nhân:** `catalog-presentation.ts` đổi tên/ảnh chỉ ở lớp hiển thị Storefront công khai.
- **Mong đợi:** Một tên nhất quán qua Catalog → thiết kế → đơn → Staff (spec SR-003/BR-006: snapshot đơn hàng giữ tên).

| Issue | Developer update | Details |
|---|---|---|
| BUG-09 | Đã sửa | Tên lấy từ DB cho mọi màn hình; giữ ảnh studio của 20 SKU cũ |

| Issue | Pre-PR result | Observation | Reference |
|---|---|---|---|
| BUG-09 | PASS | Cùng tên "Áo bảo hộ lao động · Demo 4" ở Catalog, chi tiết và công cụ thiết kế (Customer đăng nhập); ảnh studio của 20 SKU cũ được giữ | `catalog-presentation.ts` |

### BUG-11 · Thấp — Vùng bấm nhỏ hơn 24px (spec §8)
- Storefront 360px: link footer (17px cao), breadcrumb (18px), "← Back to results" (18px), "Clear all" (16px), "Request design service" (22px).
- Staff 360px: "Next" (19px), "Create product" (19px), "Back to products"/"Cancel"/"Edit design rules" (22px).

| Issue | Developer update | Details |
|---|---|---|
| BUG-11 | Đã sửa trừ footer | Footer là phần dùng chung, chờ xác nhận phạm vi |

| Issue | Pre-PR result | Observation | Reference |
|---|---|---|---|
| BUG-11 | PASS | 360px: không còn link dưới 24px ở Home, About, Contact, Catalog, chi tiết, footer; Staff các trang sản phẩm đạt | hai `globals.css` |
