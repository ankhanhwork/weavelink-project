# WeaveLink — Bug report Tester 1 (đợt UAT localhost đầu tiên)

Ngày: 2026-11-10 · Thành viên: NA · Nhánh: `dev-na-tester1-uat` (từ `dev` @ `0298cd5`) · Môi trường: localhost (Storefront :3000, Staff :3001), DB Supabase dev dùng chung, dữ liệu synthetic. Test case gốc: `tester1-test-cases.md`.

Chưa sửa code. Mức độ: **Cao** (sai nghiệp vụ/mất dữ liệu/chặn luồng), **TB**, **Thấp**. Mục "Cần quyết định" là điểm có thể do chủ dự án chủ ý; chưa kết luận là lỗi.

## 1. Kết quả kiểm tra tự động

| Lệnh | Kết quả |
|---|---|
| `npm run typecheck` | Đạt (3 workspace) |
| `npm run build` | Đạt (Storefront + Staff) |
| `npm test` | **Lần 1: 141/143** — 2 test `scaffold.test.mjs:16` (storefront, staff) lỗi `ECONNRESET`. **Sau `npm run build`: 143/143**. Hai test này khởi chạy server production nên cần bản build có sẵn; README không nêu điều kiện này (BUG-14). |

## 2. Danh sách lỗi

### BUG-01 · Cao · Cần quyết định — Storefront chỉ hiện 20/50 sản phẩm Published; sản phẩm mới tạo ở Staff không bao giờ lên Storefront
- **Trang/Spec:** Storefront S14 `/catalog`, S01; Staff S16/S17. Spec: MFG-04 FR-001, SC-001 ("Published products"), S14 acceptance #1; test X1/X3.
- **Tái hiện:** Đăng nhập Staff (Sales Admin) → `/admin/products` thấy 54 sản phẩm (50 Published: Bảo hộ 17, Thun 10, Khoác 9, Polo 9, Sơ mi 9). Mở Storefront `/catalog` → "Showing 20 of 20" (Bảo hộ 8, Khoác 8, Polo 4). `GET /api/catalog?category=Thun` → 0.
- **Thực tế:** `apps/storefront/src/lib/catalog-query.ts:29` chỉ cho qua SKU nằm trong danh sách cố định (`hasCatalogPresentation`), dòng 32 cắt cứng 20. Sản phẩm mới Publish ở Staff (kể cả đủ ảnh) không có trong danh sách này nên không hiện ở Home/Catalog/tìm kiếm.
- **Mong đợi:** Mọi sản phẩm Published hợp lệ hiện ở Catalog, phân trang theo `page_size` (≤100).
- **Ghi chú:** Build log 08/11 ghi giới hạn 20 sản phẩm do chủ dự án yêu cầu để demo. Cần chủ dự án xác nhận giữ hay bỏ trước R10.

### BUG-02 · TB — Sản phẩm Published ngoài danh sách vẫn mở được bằng URL nhưng không tìm/liệt kê được
- **Spec:** S15 acceptance #1, S14 acceptance #1/#2 (cùng quy tắc hiển thị).
- **Tái hiện:** Trên Storefront mở `/products/bf86a373-470c-4ed3-9c91-22850cf71746` (SKU `DEMO-MFG04-TEE-08`, Published).
- **Thực tế:** Trang chi tiết trả 200; nhưng `GET /api/catalog?q=DEMO-MFG04-TEE-08` → 0 kết quả, không có trong Catalog.
- **Mong đợi:** Cùng một quy tắc hiển thị cho danh sách, tìm kiếm và chi tiết.
- **Đã đạt:** Draft/Hidden/Archived đều trả 404 ở cả API lẫn trang (S15-3 ✓).

### BUG-03 · TB — Tạo sản phẩm (S17) lưu được Draft không có tên
- **Spec:** S17 mục 3: `name` bắt buộc, 1..120 ký tự.
- **Tái hiện:** Staff → `/admin/products/new` → bỏ trống "Product name", nhập SKU mới + Category + Branch + giá/MOQ/capacity hợp lệ → "Save draft".
- **Thực tế:** Draft được tạo (version 1) và chuyển sang trang Edit với tên rỗng. Cùng dữ liệu trên trang Edit bị từ chối (`INVALID_PRODUCT … name`) nên hai màn hình không nhất quán.
- **Mong đợi:** Create cũng từ chối tên rỗng với lỗi theo trường.
- **Dọn dẹp:** Bản ghi test `UAT-T1-NONAME` đã xóa qua API `action=delete` (Draft chưa Publish); tổng sản phẩm về lại 54.

### BUG-04 · TB — Bộ lọc/từ khóa gợi ý trỏ tới danh mục không có sản phẩm
- **Spec:** S14 (bộ lọc allowlist theo dữ liệu hiện có), MFG-04 §5.4.
- **Tái hiện:** `/catalog` → ô Category có "Thun", "Sơ mi"; từ khóa phổ biến "thun". Chọn Category = Thun.
- **Thực tế:** 0 sản phẩm ("Thun" và "Sơ mi" không có sản phẩm nào trong danh sách hiển thị — hệ quả BUG-01). Cũng không kiểm chứng được ca `aothun` (SC-004) vì không có sản phẩm thun hiển thị.
- **Mong đợi:** Chỉ liệt kê danh mục/từ khóa có kết quả, hoặc catalog có sản phẩm tương ứng.

### BUG-05 · Thấp — Giao diện lệch mockup (S14, S16)
- **S14:** thẻ sản phẩm chỉ có ảnh/tên/giá/MOQ + "View product" (mockup: mã SKU, Material, Sizes, Print, "From", nút Customize, nhãn Bestseller/New); bộ lọc dạng dropdown không có số đếm theo danh mục; dòng gợi ý Finder không có SKU (spec §3 "Row content" yêu cầu SKU).
- **S16:** thiếu số đếm trên tab trạng thái, bộ lọc Category, ảnh thumbnail thật (đang dùng ký hiệu ◇), menu "…" theo dòng (Publish/Hide/Archive/Delete), chọn số dòng/trang, thanh thông báo "Archiving preserves history…"; "Create product" là link chữ thay vì nút nổi bật.
- **Ghi chú:** Spec ưu tiên chữ hơn hình, nhưng yêu cầu "so mockup" của tiêu chuẩn 1 và 2 chưa đạt đầy đủ. Mockup S01/S02/S03/S15/S17–S19 chưa được đối chiếu hình ảnh đợt này.

### BUG-06 · Thấp · Cần quyết định — Trang Contact lệch spec S03
- **Tái hiện:** `/contact`.
- **Thực tế:** (a) không có link website `dongphuc.dony.vn` (S03 mục 3 #5); (b) nút "Request Design Service" dẫn tới `/catalog` (nhãn không khớp đích; S03 không có CTA này, S24 hoãn trong MVP); (c) có thêm khối "Prepare your inquiry" (3 bước) không có trong spec.
- **Mong đợi:** Khớp S03 hoặc có quyết định đổi spec. Log 08/11 cho thấy (a)(b) là yêu cầu của chủ dự án.

### BUG-07 · Thấp — About: ba thẻ "Business areas" là link tới /catalog
- **Tái hiện:** `/about`, thẻ "Fashion manufacturing →", "Export garment production →", "Uniforms and workwear →".
- **Thực tế:** cả ba đều dẫn `/catalog`, trong khi catalog chỉ có đồng phục/bảo hộ; spec S02 mục 3 #4 coi đây là nội dung thông tin tĩnh.
- **Mong đợi:** Không là link, hoặc dẫn đúng đích.

### BUG-08 · Thấp · Cần quyết định — "Request design service" đang hiển thị
- **Spec:** S01/S14/S15 "Mockup deviations": ẩn trong MVP vì S24 hoãn.
- **Thực tế:** Nút hiện ở S15 (`/design-requests/new?product_id=…`) và Contact. Kế hoạch dự án xây toàn bộ hệ thống nên có thể là chủ ý (R5 đã làm luồng này) — cần xác nhận quy tắc hiển thị cho bản hiện tại.

### BUG-09 · Thấp — Tên sản phẩm khác nhau giữa các màn hình
- **Tái hiện:** Catalog hiện "Áo Gile Bảo Hộ Màu Hồng Phối Trắng Nổi Bật"; bấm "Customize this product" → công cụ thiết kế (S20) hiển thị "Áo bảo hộ lao động · Demo 4"; Staff S16 cũng dùng tên DB.
- **Nguyên nhân:** `catalog-presentation.ts` đổi tên/ảnh chỉ ở lớp hiển thị Storefront công khai.
- **Mong đợi:** Một tên nhất quán qua Catalog → thiết kế → đơn → Staff (spec SR-003/BR-006: snapshot đơn hàng giữ tên).

### BUG-10 · Thấp — Thông báo lỗi chưa đủ chi tiết
- Catalog với bộ lọc sai (`/catalog?category=bogus`) chỉ hiện "Check the catalog filters. Clear filters and retry", không có code/request_id (spec §4 yêu cầu hiện code, message, field_errors, request_id).
- API 4xx (`/api/catalog`, `/api/admin/products`) trả `field_errors: {}` rỗng; form Staff báo "name: Check this field." chung chung, không chỉ ra giới hạn (ví dụ tối đa 120 ký tự) và hiện ở đầu form chứ không cạnh trường; lỗi cũ không tự xóa khi người dùng sửa tiếp.
- Mã lỗi `page=0`/`page_size=101` là 400 (còn lọc sai là 422) — cần chốt quy ước 400/422 theo spec.

### BUG-11 · Thấp — Vùng bấm nhỏ hơn 24px (spec §8)
- Storefront 360px: link footer (17px cao), breadcrumb (18px), "← Back to results" (18px), "Clear all" (16px), "Request design service" (22px).
- Staff 360px: "Next" (19px), "Create product" (19px), "Back to products"/"Cancel"/"Edit design rules" (22px).

### BUG-12 · Thấp — Mobile 360px
- Staff: menu ngang chỉ thấy "Sales pipeline", "Design requests"; "Orders" và "Products" phải cuộn ngang mới thấy, trang hiện tại không nằm trong tầm nhìn.
- Storefront: bộ lọc Catalog chiếm gần hết màn hình đầu, người dùng phải cuộn nhiều mới thấy sản phẩm.
- **Đã đạt:** không có cuộn ngang trang ở mọi trang đã kiểm tra; header mobile Storefront hiển thị đủ (gate "header mobile" của log: đạt ở 360px).

### BUG-13 · Thấp — Tiêu đề tab giống nhau
- Mọi trang Storefront có `<title>` là "WeaveLink | Storefront" (Staff: "WeaveLink | Staff CRM"). Khó phân biệt tab, kém cho truy cập/SEO.

### BUG-14 · Thấp — Test scaffold cần build trước (tài liệu)
- Xem mục 1. README mục Verification nên ghi chạy `npm run build` trước `npm test`.

### BUG-15 · Thấp — Chi tiết nhỏ
- Dropdown "Front/Back template" ở S17/S18/S19 liệt kê trùng các mục "Áo polo doanh nghiệp · Demo N · Front".
- Mỗi thẻ sản phẩm ở Catalog có 3 link trùng đích (ảnh, tên, nút) — người dùng bàn phím/trình đọc màn hình phải tab 3 lần.
- Mô tả sản phẩm hiển thị nguyên văn "Mẫu dữ liệu giả lập phục vụ học tập…" cho khách (chấp nhận được với dữ liệu demo; cần thay khi có nội dung thật).
- Bảng giá bậc hiển thị "1–49" trong khi MOQ là 10 (nên làm rõ).

## 3. Các điểm đã đạt (bằng chứng ở localhost)

- S01: sản phẩm/ảnh tải đủ (7/7 ảnh), link điều hướng đúng, quy trình 6 bước khớp MFG-06, không tràn ngang.
- S02: đủ 3 số liệu, 3 lĩnh vực, 4 dịch vụ; không có testimonial/chứng nhận; link hiện tại được đánh dấu.
- S03: SĐT là link `tel:`, địa chỉ đúng, không có form hay ghim bản đồ.
- S14 (API + UI): lọc sai → 422 và không mở rộng; `q` 100 ký tự được, 101 ký tự → 422; sort sai → 400; `page_size` 1..100; bộ lọc/sort giữ trong URL và truyền sang trang chi tiết ("Back to results" giữ bộ lọc); Finder: ô rỗng hiện 4 gợi ý, `somi` → 2 kết quả, bàn phím ↑↓ + Enter mở đúng sản phẩm, `polp`→Polo, `pq`/`bh`/`mu` mở rộng đúng, SKU đầy đủ xếp đầu.
- S15: 404 cho UUID sai/không tồn tại/Draft/Hidden/Archived; Guest bấm Customize → `/login?return_to=…`; sau đăng nhập Customer về đúng `/designs/new?product_id=…`; giá nguyên VND; bậc giá đúng.
- S16–S19 (Staff): Guest không vào được trang và API (401/redirect); tài khoản Customer đăng nhập Staff → 401; lọc trạng thái/phân trang (54 sản phẩm, 3 trang); SKU trùng → `DUPLICATE_PRODUCT`, không lưu dở; lưu version cũ → 409 `VERSION_CONFLICT`; chuyển trạng thái sai (Draft→Hide) → 409; archive thiếu `confirmed` → 422; publish thiếu dữ liệu → 422 `PUBLICATION_INCOMPLETE`; checklist điều kiện Publish hiển thị; số âm/thập phân/capacity ngoài 1..10000 bị chặn bởi form; trang S19 có Save rules/Cancel; bảng ở 360px nằm trong vùng cuộn ngang có nhãn.

## 4. Chưa kiểm tra được / giới hạn

- Hộp xác nhận Publish/Hide/Archive/Delete dùng `window.confirm`; công cụ trình duyệt tự hủy hộp này nên chưa chạy được các thao tác đó qua giao diện (đã kiểm tra qua API trên bản ghi test của tôi). Không Publish/Hide/Archive sản phẩm thật dùng chung.
- Upload ảnh (định dạng, 10 MiB, tối đa 5 ảnh), thêm/xóa ảnh khi sửa, Save rules ở S19 với dữ liệu hợp lệ/không hợp lệ, vùng in, phụ phí → phụ phí vào giá: chưa chạy.
- Trạng thái rỗng của S01/S14 (cần DB không có sản phẩm), Loading/503, Esc/nút xóa của Finder, hiển thị Customer ở 360px khi đã đăng nhập.
- Sales (không phải Admin) và System Admin vào `/admin/products`: chỉ có tài khoản Sales Admin và Customer.
- Hai người sửa đồng thời qua giao diện hai tab (chỉ kiểm tra qua API).
- Compare with AI / Ask AI Copilot (R8, thuộc Dev 2): chỉ ghi nhận nút hiện diện.
- S19 trường R7 (merge_enabled…) chưa có — đúng kỳ vọng, chưa đến lượt.
- Đối chiếu hình ảnh mockup chỉ làm cho S14 và S16.

## 5. Dịch vụ và dữ liệu đã dùng

- Supabase dev (dùng chung): đọc danh sách sản phẩm; tạo 1 Draft test (`UAT-T1-NONAME`) rồi xóa; đăng nhập/đăng xuất 2 tài khoản demo. Không dùng n8n, AI, email, Vercel hay Production.

## 6. Trạng thái xử lý (2026-11-10, chờ người khác tái kiểm)

| Lỗi | Trạng thái | Ghi chú |
|---|---|---|
| BUG-01, BUG-02 | Đã sửa trong code, chưa tái kiểm độc lập | Catalog hiện 50/50 sản phẩm Published, phân trang 20/20/10, sản phẩm Thun tìm được bằng SKU |
| BUG-03 | Đã sửa trong code, chưa tái kiểm độc lập | Tên rỗng, toàn khoảng trắng hoặc dài 121 ký tự bị từ chối với thông báo theo trường |
| BUG-04 | Đã sửa trong code, chưa tái kiểm độc lập | Danh mục và từ khóa phổ biến chỉ hiện khi có sản phẩm Published tương ứng; `aothun` trả 9 kết quả |
| BUG-14 | Đã sửa tài liệu | README ghi chạy `npm run build` trước `npm test` |
| Các lỗi còn lại | Chưa xử lý | Chờ quyết định của chủ dự án hoặc đợt sửa tiếp theo |

### Cập nhật 2026-11-10 (đợt UI/UX, chưa tái kiểm độc lập)

| Lỗi | Trạng thái | Ghi chú |
|---|---|---|
| BUG-05 | Đã sửa một phần | S14: thẻ có SKU/Material/Sizes, dropdown có số đếm, Finder có SKU. S16: tab có số đếm, lọc Category, thumbnail, nút Create nổi bật. Còn lại: menu "…" theo dòng, chọn số dòng/trang, thanh thông báo, ảnh mockup S15/S17–S19 chưa đối chiếu |
| BUG-07 | Đã sửa | Thẻ lĩnh vực ở About không còn là link |
| BUG-09 | Đã sửa | Tên lấy từ DB cho mọi màn hình; giữ ảnh studio của 20 SKU cũ |
| BUG-10 | Đã sửa một phần | Catalog hiện code + request id; form Staff hiện lỗi dưới từng trường và tự xóa khi sửa. API vẫn trả `field_errors` rỗng ở một số lỗi (ví dụ SKU trùng) |
| BUG-11 | Đã sửa trừ footer | Footer là phần dùng chung, chờ xác nhận phạm vi |
| BUG-12 | Chưa sửa | Menu ngang Staff nằm trong `staff-shell.tsx` dùng chung; chờ xác nhận |
| BUG-13 | Đã sửa | Tiêu đề riêng cho Catalog, About, Contact, Product và các trang sản phẩm Staff; trang chủ giữ tiêu đề mặc định |
