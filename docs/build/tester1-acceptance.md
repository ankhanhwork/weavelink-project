# WeaveLink — Bảng nghiệm thu Tester 1 (trước khi tạo PR)

Ngày: 2026-11-10 · Thành viên: NA · Nhánh: `dev-na-tester1-uat` (từ `dev` @ `0298cd5`) · Môi trường: localhost (Storefront :3000, Staff :3001), DB Supabase dev dùng chung, dữ liệu synthetic, tài khoản demo Customer và Sales Admin.

Mọi kết quả dưới đây được chạy lại trên bản code cuối cùng của nhánh. **PASS** = đã kiểm chứng đạt; **FAIL** = đã kiểm chứng và chưa đạt/chưa làm; **BLOCKED** = không kiểm chứng hoặc không xử lý được vì thiếu quyết định, quyền hoặc công cụ. Tự kiểm tra của người sửa chưa phải nghiệm thu cuối: theo working-plan, một thành viên khác phải tái hiện lại các ca đã sửa.

## 1. Lệnh kiểm tra và khả năng khởi chạy (R1)

| Hạng mục | Trạng thái | Kết quả thực tế | Bằng chứng |
|---|---|---|---|
| `npm run typecheck` | PASS | 3 workspace không lỗi | Chạy lại ở bước đóng gói |
| `npm run build` | PASS | Build Storefront và Staff đạt | Chạy lại ở bước đóng gói |
| `npm test` | PASS | 146/146 (143 cũ + 3 test mới) | Chạy lại sau build; trước build 2 test scaffold lỗi `ECONNRESET` (đã ghi vào README) |
| `git diff --check` | PASS | Không lỗi khoảng trắng | Chạy lại ở bước đóng gói |
| Khởi chạy Storefront | PASS | `/`, `/about`, `/contact`, `/catalog`, `/products/{id}` đều 200 | `preview_start storefront`, kiểm tra route |
| Khởi chạy Staff | PASS | `/staff/login` 200; `/admin/products*` chưa đăng nhập → chuyển về đăng nhập; đăng nhập Sales Admin vào được | `preview_start staff`, đăng nhập thật |

## 2. Từng trang phụ trách

| Trang | Trạng thái | Kết quả thực tế | File liên quan |
|---|---|---|---|
| S01 Home | PASS (chức năng, 360px) / BLOCKED (so mockup) | Link, ảnh, quy trình 6 bước, empty/error state có sẵn; không tràn ngang và không link dưới 24px ở 360px; chưa so mockup S01 bằng mắt | `apps/storefront/src/app/page.tsx` |
| S02 About | PASS / BLOCKED (so mockup) | Thẻ lĩnh vực không còn là link; tiêu đề trang đúng; số liệu nguồn chưa xác nhận lại | `about/page.tsx` |
| S03 Contact | BLOCKED | Chạy đúng, nhưng thiếu link website, nút "Request Design Service" dẫn `/catalog` và có thêm khối "Prepare your inquiry" so với spec; chờ chủ dự án quyết định | `contact/page.tsx` |
| S14 Catalog | PASS | 50/50 sản phẩm, phân trang 20/20/10, bộ lọc có số đếm, thẻ có SKU/Material/Sizes, Finder có SKU, tên từ DB | `catalog-grid.tsx`, `product-finder.tsx`, `catalog-query.ts` |
| S15 Product Detail | PASS (chức năng) / BLOCKED (BUG-08) | Tên và dữ liệu đúng DB; Draft/Hidden/Archived và ID sai → 404 với trang "không có sẵn" và link về catalog; Customize vào đúng công cụ thiết kế; nút "Request design service" còn hiển thị chờ quyết định | `products/[id]/page.tsx`, `not-found.tsx`, `error.tsx` |
| S16 Product List | PASS | Tab có số đếm, lọc Category, thumbnail, nút Create nổi bật, phân quyền đúng | `product-list.tsx`, `staff-catalog.ts` |
| S17 Create | PASS | Tên bắt buộc 1..120 ký tự; lỗi hiện dưới từng trường và tự xóa khi sửa; không lưu dở dang | `product-input.ts`, `product-editor.tsx` |
| S18 Edit | PASS | Mở bản nháp lịch sử đúng dữ liệu; xung đột phiên bản → 409; chuyển trạng thái sai bị chặn | `product-editor.tsx`, `product-admin.ts` (không đổi) |
| S19 Design rules | PASS (mở trang, lỗi theo trường) / BLOCKED (lưu quy tắc) | Trang mở và dùng chung form/lỗi; chưa kiểm tra lưu quy tắc hợp lệ/không hợp lệ, vùng in và phụ phí | `product-editor.tsx` (chế độ `rules`) |
| Tiêu đề trang | PASS | Catalog, About Dony, Contact, Product; Staff: Products, New/Edit product, Design rules; Home giữ tiêu đề mặc định | Các file `page.tsx` |

## 3. Từng BUG thuộc phạm vi Tester 1

| BUG | Trạng thái | Kết quả thực tế (kiểm chứng trên bản cuối) | File liên quan |
|---|---|---|---|
| BUG-01 | PASS | `/api/catalog` trả 50 (khớp 50 Published bên Staff), 3 trang 20/20/10 | `catalog-query.ts`, `catalog-presentation.ts` |
| BUG-02 | PASS | SKU `DEMO-MFG04-TEE-08` tìm được và mở được; Draft/Hidden/Archived → 404 ở API và trang | `catalog-query.ts` |
| BUG-03 | PASS | Tên rỗng, toàn khoảng trắng, 121 ký tự → 422 `Enter 1 to 120 characters.`, không lưu bản ghi; tên hợp lệ được cắt khoảng trắng | `product-input.ts`, `product-editor.tsx`, `tests/product-input.test.mjs` |
| BUG-04 | PASS | Cả 5 danh mục đều có sản phẩm; `aothun` 9 kết quả, Thun 9, Sơ mi 9; danh mục/từ khóa chỉ hiện khi có sản phẩm | `catalog-query.ts`, `tests/catalog-query.test.mjs` |
| BUG-05 | PASS (phần được giao) / FAIL (phần còn lại) | Đạt: SKU/Material/Sizes, số đếm dropdown, SKU ở Finder, tab đếm, lọc Category, thumbnail, nút Create. Chưa làm: menu "…" theo dòng, chọn số dòng/trang, thanh thông báo ở S16; mockup S15/S17–S19 chưa so | `catalog-grid.tsx`, `product-finder.tsx`, `product-list.tsx`, hai `globals.css` |
| BUG-06 | BLOCKED | Chờ quyết định theo spec S03 hay theo thay đổi đã yêu cầu | `contact/page.tsx` |
| BUG-07 | PASS | 3 thẻ lĩnh vực là `<article>`, không phải link | `about/page.tsx` |
| BUG-08 | BLOCKED | Chờ quyết định bản MVP hay bản đầy đủ | `products/[id]/page.tsx` |
| BUG-09 | PASS | Cùng tên "Áo bảo hộ lao động · Demo 4" ở Catalog, chi tiết và công cụ thiết kế (Customer đăng nhập); ảnh studio của 20 SKU cũ được giữ | `catalog-presentation.ts` |
| BUG-10 | PASS (giao diện) / FAIL (API) | Catalog hiện code + request id; form Staff hiện lỗi theo trường và tự xóa. API vẫn trả `field_errors` rỗng với một số lỗi (SKU trùng, xung đột phiên bản) | `catalog-grid.tsx`, `product-editor.tsx`, `product-input.ts` |
| BUG-11 | PASS | 360px: không còn link dưới 24px ở Home, About, Contact, Catalog, chi tiết, footer; Staff các trang sản phẩm đạt | hai `globals.css` |
| BUG-12 | PASS | 360px: Staff Products, Orders, Design requests, Sales pipeline hiện đủ 4 link, trang hiện tại được đánh dấu, không cuộn ngang. Header mobile Storefront vừa khít ở 320–414px cả khi đã đăng nhập | `apps/staff/src/app/globals.css` |
| BUG-13 | PASS | Tiêu đề trang đúng như bảng mục 2 | các `page.tsx` |
| BUG-14 | PASS | README ghi chạy `npm run build` trước `npm test`; lỗi `ECONNRESET` đã tái hiện và biến mất sau build | `README.md` |
| BUG-15 | FAIL | Chưa xử lý: mục template trùng trong dropdown, 3 link trùng trên thẻ sản phẩm, mô tả demo, bậc giá "1–49" | — |
| BUG-16 | BLOCKED | `return_to` khi chưa đăng nhập luôn về `/admin/products` do lớp kiểm tra quyền; gần phần Auth nên không thuộc quyền sửa của Tester 1 — chuyển chủ dự án | `apps/staff/src/app/admin/products/layout.tsx` (không đổi) |

## 4. Dữ liệu lịch sử và luồng liên quan

| Hạng mục | Trạng thái | Kết quả thực tế | Bằng chứng |
|---|---|---|---|
| Bảo toàn dữ liệu sản phẩm | PASS | Tổng 54 sản phẩm, trạng thái 50 Published / 1 Draft / 1 Hidden / 2 Archived trước và sau mọi thử nghiệm; không đổi `data/`, schema hay migration; chỉ có các bản nháp test của tôi bị xóa | API `/api/admin/products`, `status_counts` |
| Bản nháp lịch sử mở lại | PASS | `DEMO-WORK-005` (Draft v1) mở đúng tên, SKU, danh mục; trang design-rules mở được | Edit page trên Staff |
| Staff ↔ Storefront | PASS (đọc) / BLOCKED (ghi) | Số sản phẩm Published khớp 50/50. Chưa Publish/Hide/Archive sản phẩm thật qua giao diện vì hộp `window.confirm` bị công cụ hủy và để tránh sửa dữ liệu dùng chung | So sánh API hai bên |
| Công cụ thiết kế (Tester 2) | PASS (điểm giao) | Customize chuyển đúng `/designs/new?product_id=…`, tên sản phẩm khớp; Guest được chuyển tới đăng nhập với `return_to` | Duyệt thật bằng Customer demo |
| Đơn hàng (Tester 3) | PASS (điểm giao) | `/admin/orders` vẫn mở; không đổi mã đơn/giá; sửa giá/phụ phí S18–S19 chưa chạy | Duyệt Staff |
| Phân quyền | PASS | Guest: API 401, trang chuyển hướng; Customer đăng nhập Staff bị từ chối; bộ lọc sai → 400/422 | API probes |
| Phiên đăng nhập | PASS | Hai tài khoản demo đã đăng xuất sau mỗi lượt | `/api/auth/logout` 200, session 401 |

## 5. Giới hạn và phần chưa kiểm chứng

- Hộp xác nhận Publish/Hide/Archive/Delete qua giao diện, upload ảnh, lưu quy tắc S19, trạng thái rỗng thật (cần DB không có sản phẩm), Sales thường và System Admin, hai tab sửa đồng thời qua giao diện: chưa chạy.
- Thumbnail Staff tải từng dòng qua API chi tiết vì vai trò đọc danh sách không có quyền đọc bảng ảnh; cách đúng là cấp quyền đó bằng migration do chủ dự án duyệt.
- Lần gọi API danh sách Staff đầu tiên sau khi bật server từng trả 503 một lần rồi bình thường; chưa tìm nguyên nhân (nghi do khởi động lạnh).
- So sánh mockup bằng mắt chỉ làm cho S14 và S16.
