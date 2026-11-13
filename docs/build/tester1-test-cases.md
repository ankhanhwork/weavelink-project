# WeaveLink — Test case cho Tester 1 (Giai đoạn A)

Phạm vi: Storefront (S01, S02, S03, S14, S15) và Staff CRM (S16, S17, S18, S19). Nguồn: `docs/spec/screens/S01–S03, S14–S19` và `docs/spec/specs/spec-MFG-04.md`. Phân công lấy từ `working-plan.md` §3.

Đây là danh sách kiểm thử dẫn xuất từ spec, không phải bằng chứng đã chạy. Chưa đối chiếu ảnh mockup trong `docs/spec/screens/img/`; các ca "so mockup" cần đối chiếu bằng mắt khi test. Kết quả chạy ghi vào `build-log.md`.

**Ký hiệu:** 🅰 = Đúng spec/mockup, 🅱 = Đồng bộ UI (desktop + mobile 360px), 🅲 = Hoạt động thực tế (dữ liệu DB thật, nút/link thật). Ưu tiên: **M** = Must, **S** = Should, **C** = Could.

## Quy tắc chung (áp dụng cho mọi màn hình)

| # | Tiêu chí | Tiêu chuẩn |
|---|---|---|
| G1 | Mỗi màn hình ở 360px, 768px và desktop: không cuộn ngang trang; bảng rộng cuộn ngang có nhãn | 🅱 |
| G2 | Tương phản chữ ≥ 4.5:1 (chữ lớn 3:1); vùng bấm ≥ 24px; focus nhìn thấy khi dùng phím Tab; heading đúng thứ tự | 🅱 |
| G3 | Có trạng thái Loading có nhãn khi đang tải; lỗi hiện code, message, field_errors và request_id | 🅰 |
| G4 | Lỗi hồi phục được thì giữ nguyên dữ liệu người dùng đã nhập | 🅰 |
| G5 | Giá và số lượng là số nguyên VND, không có số lẻ; giờ hiển thị theo Asia/Ho_Chi_Minh | 🅰🅲 |
| G6 | Không có nút hoặc link giả: mọi điều khiển đang hiển thị đều chạy được. Chưa phát hành thì phải ẩn, không để nút chết | 🅲 |
| G7 | Màu, font, nút và thẻ nhất quán giữa các trang. Storefront dùng navy/vàng, Staff dùng sidebar tối | 🅱 |

## Storefront

### S01 Trang chủ `/` (M)

| # | Test case | Tiêu chuẩn |
|---|---|---|
| S01-1 | Chỉ hiển thị sản phẩm Published, với tên, ảnh và giá an toàn công khai (số khớp DB) | 🅰🅲 |
| S01-2 | Bấm sản phẩm thì mở đúng S15 theo `product_id` | 🅲 |
| S01-3 | Nút "Bắt đầu thiết kế" dẫn tới S20. Guest bị chuyển đăng nhập (S05) rồi quay lại đúng route (`return_to`) | 🅰🅲 |
| S01-4 | Link About/Contact mở S02/S03 | 🅲 |
| S01-5 | Guest thấy Sign up/Sign in; người đã đăng nhập thấy menu tài khoản, không nhấp nháy "Sign in" khi chuyển trang | 🅰🅲 |
| S01-6 | Không còn sản phẩm Published thì hiện panel "catalog đang trống", giữ nguyên điều hướng | 🅰 |
| S01-7 | Không có contact cấu hình thì ẩn link liên hệ/mạng xã hội, không bịa giá trị | 🅰 |
| S01-8 | Nội dung quy trình khớp MFG-06: duyệt thiết kế số → mẫu vật lý → hợp đồng/cọc → sản xuất/giao → thanh toán phần còn lại. Không ngụ ý có hàng sẵn, không hứa ghép đơn | 🅰 |
| S01-9 | Ẩn mục "Design service" ở footer và header (S24 chưa phát hành trong MVP) | 🅰🅲 |
| S01-10 | Hero, thẻ sản phẩm, footer khớp mockup; header mobile 360px không bị cắt (gate còn mở trong log) | 🅰🅱 |
| S01-11 | Tắt DB hoặc API lỗi thì trang vẫn hiện điều hướng cùng thông báo lỗi chuẩn (503) | 🅰 |

### S02 Giới thiệu Dony `/about` (S)

| # | Test case | Tiêu chuẩn |
|---|---|---|
| S02-1 | Header 4 link (Home/Products/About/Contact) trỏ đúng S01/S14/S02/S03; link hiện tại được đánh dấu | 🅰🅲 |
| S02-2 | Hero "Made to order. Made with care." và ảnh minh họa (không trình bày là ảnh xưởng thật) | 🅰 |
| S02-3 | Có đủ 3 số liệu: tối đa 30.000 sản phẩm/tháng, đơn từ 30 sản phẩm, hơn 10 năm kinh nghiệm | 🅰 |
| S02-4 | Đủ lĩnh vực: đồng phục/bảo hộ, thời trang, xuất khẩu. Đủ dịch vụ: thiết kế, may, in, thêu | 🅰 |
| S02-5 | Không có logo khách hàng, testimonial, chứng nhận, giải thưởng, cam kết giao hàng hay tuyên bố bền vững | 🅰 |
| S02-6 | Không có chữ marketing thừa từ mockup | 🅰 |
| S02-7 | Footer lặp lại link About/Contact; ảnh lỗi thì điều hướng vẫn còn cùng thông báo lỗi chung | 🅰🅱 |
| S02-8 | Số liệu có ghi nguồn, và vẫn khớp nguồn tại thời điểm test (spec yêu cầu xác nhận còn đúng) | 🅰 |

### S03 Liên hệ `/contact` (S)

| # | Test case | Tiêu chuẩn |
|---|---|---|
| S03-1 | Tiêu đề "Let's talk about your next order" | 🅰 |
| S03-2 | SĐT `090 189 3234` là link `tel:` và bấm được trên mobile | 🅰🅲 |
| S03-3 | Địa chỉ xưởng đúng (C2/1F Quách Điêu, Vĩnh Lộc A, Bình Chánh, TP.HCM) | 🅰 |
| S03-4 | Link website `dongphuc.dony.vn` mở đúng trang ngoài | 🅰🅲 ⚠ |
| S03-5 | Mỗi chi tiết liên hệ chưa cấu hình thì bị ẩn, không có giá trị thay thế | 🅰 |
| S03-6 | **Không** có form liên hệ, không có ghim bản đồ chính xác, không hứa thời gian phản hồi | 🅰 |
| S03-7 | Nút CTA trên trang (hiện là "Request Design Service" → Catalog) có hoạt động thật. Cần đối chiếu với spec: S24 chưa phát hành trong MVP và spec không nêu CTA này | 🅰🅲 ⚠ |
| S03-8 | Link accessible name rõ (điện thoại, website); không tràn ngang ở 360px | 🅱 |

⚠ Build log (08/11) cho thấy dự án đã bỏ link website và đổi CTA khỏi spec S03. Cần chủ dự án xác nhận spec hay bản đã sửa là đúng (S03-4, S03-7).

### S14 Catalog `/catalog` (M; AI/Finder là S)

| # | Test case | Tiêu chuẩn |
|---|---|---|
| S14-1 | Chỉ hiển thị sản phẩm Published. Chuyển 1 sản phẩm sang Draft/Hidden/Archived thì biến mất ngay, kể cả khi tìm đúng SKU | 🅰🅲 |
| S14-2 | Phân trang: `page` ≥ 1, `page_size` 1..100 (mặc định 20). Giá trị sai thì bị từ chối | 🅰🅲 |
| S14-3 | Sắp xếp chỉ theo `name`, `unit_price_vnd`, `created_at`. Giá trị lạ thì lỗi, không âm thầm bỏ qua | 🅰🅲 |
| S14-4 | Bộ lọc category/size/color: giá trị đúng thì lọc đúng; giá trị lạ trả 422 và **không** mở rộng về "tất cả" | 🅰🅲 |
| S14-5 | Tìm kiếm `q`: 100 ký tự thì được, 101 ký tự thì 422 và giữ nguyên chuỗi nhập | 🅰🅲 |
| S14-6 | Chuyển trang/lọc/sắp xếp thì trạng thái giữ trong URL; nút Back về S14 giữ nguyên bộ lọc | 🅰🅲 |
| S14-7 | Không có kết quả thì hiện "No matching products" cùng nút xóa bộ lọc (giữ ô tìm kiếm) | 🅰🅲 |
| S14-8 | Bấm sản phẩm thì mở S15; sản phẩm vừa bị ẩn thì S15 trả không tìm thấy | 🅲 |
| S14-9 | Giá, tên và ảnh khớp DB. Catalog hiện giới hạn 20 sản phẩm có ảnh và dùng tên/ảnh trình bày riêng, cần xác nhận có đúng spec hay là quyết định của dự án | 🅰🅲 ⚠ |
| S14-10 | Ẩn nút "Request design service" ở header và "Need help choosing?" (MVP) | 🅰🅲 |
| S14-11 | **Product Finder (S):** ô tìm kiếm rỗng và đang focus thì hiện tối đa 4 sản phẩm nổi bật, số Published, từ khóa phổ biến, tìm kiếm gần đây | 🅰🅲 |
| S14-12 | Finder gõ từ khóa: debounce 250 ms, tối đa 10 gợi ý (hiện 4 dòng), tổng số kết quả tính **trước** khi cắt 10, có chip thuộc tính | 🅰🅲 |
| S14-13 | Bộ ca từ khóa (SC-004): không dấu (`trang`↔`trắng`), viết tắt (`somi`, `bh`, `pq`, `mu`), viết liền (`aothun`), sai 1 ký tự (`polp`→`polo`), màu + loại (`polo den`), SKU. Sản phẩm đúng phải nằm trong 5 gợi ý đầu | 🅰🅲 |
| S14-14 | Luật AND: `polo den` không trả sản phẩm thiếu một trong hai. Từ đã có trong catalog thì không bị sửa lỗi chính tả. SKU khớp đầy đủ xếp đầu | 🅰🅲 |
| S14-15 | Không khớp thì hiện thông báo rõ; từ khóa gợi ý ghi nhãn là "gợi ý", không phải kết quả khớp | 🅰 |
| S14-16 | Bàn phím: ↑↓ di chuyển, Enter mở sản phẩm (hoặc chạy tìm kiếm đầy đủ), Esc đóng, nút xóa; combobox có nhãn và thông báo trạng thái | 🅰🅱 |
| S14-17 | Phản hồi trễ của truy vấn cũ không ghi đè kết quả mới; chọn gợi ý thì kiểm tra lại trạng thái Published | 🅰🅲 |
| S14-18 | Panel gợi ý 4 dòng vừa 360px, không tràn ngang | 🅱 |
| S14-19 | **AI Compare (S, thuộc R8 – Dev 2 sửa, Tester 1 test sau):** chọn 2–4 sản phẩm cùng `branch`; khác branch hoặc sản phẩm thứ 5 bị vô hiệu | 🅰🅲 |
| S14-20 | Guest xem được so sánh nhưng muốn hỏi thì phải đăng nhập, rồi quay lại đúng ngữ cảnh. Thiếu dữ liệu thì hiện đúng câu "Chưa đủ dữ liệu, Dony sẽ liên hệ trực tiếp.". AI lỗi thì catalog vẫn dùng được | 🅰🅲 |
| S14-21 | Layout lưới 1 cột, 2 cột, nhiều cột theo bề rộng; ảnh tải xong; không giật layout | 🅱 |

### S15 Chi tiết sản phẩm `/products/{id}` (M)

| # | Test case | Tiêu chuẩn |
|---|---|---|
| S15-1 | Hiện tên, SKU, category, giá (số nguyên VND), kích cỡ/màu/chất liệu/công suất, ảnh, khớp DB | 🅰🅲 |
| S15-2 | Chỉ hiển thị tùy chọn đang được hỗ trợ; mô tả là "cơ sở may theo đơn", không phải hàng tồn kho | 🅰 |
| S15-3 | ID là Draft/Hidden/Archived/không tồn tại/không phải UUID thì trả 404, hiện trạng thái an toàn cùng link về catalog, **không** hiện nút đặt hàng và không lộ dữ liệu | 🅰🅲 |
| S15-4 | "Customize": Customer vào S20 gắn đúng `product_version` hiện tại; Guest/không phải Customer vào S05 với `return_to` an toàn | 🅰🅲 |
| S15-5 | "Back to results" về S14 giữ nguyên bộ lọc | 🅲 |
| S15-6 | Ẩn nút "Request design service" (MVP) | 🅰🅲 |
| S15-7 | Đổi màu không làm đổi giá (BR-016). Sản phẩm vừa chuyển Hidden thì không còn bắt đầu thiết kế/đặt hàng được | 🅰🅲 |
| S15-8 | **AI Compare (S):** ghim sản phẩm hiện tại, thêm 1–3 sản phẩm cùng branch, khác branch/thứ 5 bị chặn; guest chỉ xem; giữ 5 lượt hỏi đáp gần nhất | 🅰🅲 |
| S15-9 | Layout ảnh và thông tin xếp 1 cột ở 360px; nút CTA dễ bấm | 🅱 |

## Staff CRM (role Sales Admin)

### S16 Danh sách sản phẩm `/admin/products` (S)

| # | Test case | Tiêu chuẩn |
|---|---|---|
| S16-1 | **Quyền:** Sales Admin vào được; Sales thường, Customer, Guest, System Admin bị 401/403, không lộ dữ liệu. Thử cả bằng URL trực tiếp và gọi API | 🅰🅲 |
| S16-2 | Không có ô chọn công ty/tenant; phạm vi Dony lấy từ session | 🅰 |
| S16-3 | Mỗi dòng có UUID, SKU, tên, trạng thái, giá VND nguyên, `updated_at`, `version`, khớp DB | 🅰🅲 |
| S16-4 | Tìm `q` (trim), lọc trạng thái Draft/Published/Hidden/Archived; `page_size` 1..100; sort/filter lạ thì bị từ chối | 🅰🅲 |
| S16-5 | Không có kết quả thì thông báo rỗng, giữ nguyên bộ lọc | 🅰 |
| S16-6 | Nút "Create product" dẫn tới S17; "Edit content" tới S18; "Edit design rules" tới S19 đúng sản phẩm | 🅲 |
| S16-7 | Chuyển trạng thái hợp lệ: Draft→Published, Published↔Hidden, →Archived. Có hộp xác nhận, và khi hoàn tất danh sách làm mới | 🅰🅲 |
| S16-8 | Chuyển trạng thái **không** hợp lệ (ví dụ Archived→Published, Draft→Hidden) bị từ chối; Archived là trạng thái cuối | 🅰🅲 |
| S16-9 | Publish thất bại nếu thiếu tên/SKU/bảng giá bậc/category/ảnh an toàn/size/màu/chất liệu/công suất | 🅰🅲 |
| S16-10 | Archive sản phẩm đã dùng thì soft-archive (giữ tham chiếu lịch sử); hard-delete chỉ cho Draft chưa từng Published sau khi xác nhận | 🅰🅲 |
| S16-11 | Lặp thao tác (bấm 2 lần, gửi lại cùng idempotency key) cho cùng kết quả, không tạo bản ghi hai lần; phiên bản cũ thì 409 | 🅰🅲 |
| S16-12 | Thay đổi trên Staff hiện đúng trên Storefront: Publish thì xuất hiện ở S14/S01; Hidden/Archive thì biến mất ngay (kể cả tìm kiếm) | 🅲 |
| S16-13 | Bảng ở 360px cuộn ngang có nhãn; nút hành động bấm được; sidebar Staff gọn trên mobile | 🅱 |

### S17 Tạo sản phẩm `/admin/products/new` (S)

| # | Test case | Tiêu chuẩn |
|---|---|---|
| S17-1 | Form trống ban đầu, có đánh dấu trường bắt buộc, không có giá trị mẫu bịa | 🅰 |
| S17-2 | `name`: 1..120 ký tự sau trim; rỗng/toàn khoảng trắng/121 ký tự bị lỗi theo trường | 🅰🅲 |
| S17-3 | `sku` duy nhất toàn catalog Dony: SKU trùng thì lỗi 409 và **không** lưu dở dang | 🅰🅲 |
| S17-4 | `category` chỉ chọn trong danh sách cho phép | 🅰🅲 |
| S17-5 | `unit_price_vnd`: số nguyên ≥ 0; số âm, số thập phân, chữ bị từ chối | 🅰🅲 |
| S17-6 | Size/màu/chất liệu: từ danh sách cấu hình, bắt buộc ít nhất 1 mỗi loại **để Publish** (Draft thì được thiếu) | 🅰🅲 |
| S17-7 | `max_units_per_order` 1..10000 (0 và 10001 bị lỗi); MOQ ≤ công suất; bảng giá bậc 1..10 bậc, bậc đầu từ SL 1, các mốc tăng dần | 🅰🅲 |
| S17-8 | Ảnh: PNG/JPEG/WebP, ≤ 10 MiB mỗi ảnh, tối đa 5 ảnh. Sai định dạng, đuôi giả (MIME thật khác), 10 MiB + 1 byte, 6 ảnh thì bị từ chối trước khi lưu tham chiếu | 🅰🅲 |
| S17-9 | "Save draft" tạo Draft rồi chuyển sang S18; "Save and publish" yêu cầu đủ trường và ảnh rồi về S16 với trạng thái Published | 🅰🅲 |
| S17-10 | "Cancel" hủy form và về S16, không tạo bản ghi | 🅲 |
| S17-11 | Lỗi thì giữ nguyên dữ liệu đã nhập; nút gửi bị khóa khi đang xử lý (chống bấm đúp); gửi lại cùng idempotency key không tạo bản trùng | 🅰🅲 |
| S17-12 | Sản phẩm vừa Publish xuất hiện trên Storefront với đúng tên, giá, ảnh | 🅲 |
| S17-13 | Form dùng 1 cột ở 360px; thông báo lỗi gắn với đúng trường | 🅱 |

### S18 Sửa sản phẩm `/admin/products/{id}/edit` (S)

| # | Test case | Tiêu chuẩn |
|---|---|---|
| S18-1 | Form nạp đúng dữ liệu hiện tại và `expected_version`; ID không tồn tại/không phải của Dony thì 404 | 🅰🅲 |
| S18-2 | Lưu với version đúng thì dữ liệu cập nhật và version tăng 1; về S16 | 🅰🅲 |
| S18-3 | Lưu với version cũ (mở 2 tab, sửa ở tab 1 rồi lưu ở tab 2) thì 409, hiện thông báo xung đột, tải lại dữ liệu mới, **không** ghi đè | 🅰🅲 |
| S18-4 | Ràng buộc giống S17 (tên, SKU duy nhất — được giữ SKU của chính nó, giá, công suất 1..10000) | 🅰🅲 |
| S18-5 | Đổi quy tắc thì báo hệ quả: báo giá chưa nộp bị vô hiệu để duyệt lại. Đơn/hợp đồng đã nộp hoặc đã ký **giữ nguyên snapshot** (đổi giá/tên rồi mở lại đơn cũ phải thấy giá cũ) | 🅰🅲 |
| S18-6 | "Edit design rules" tới S19; "Cancel" về S16 và bỏ thay đổi | 🅲 |
| S18-7 | Sản phẩm Archived không sửa được (hoặc bị chặn rõ ràng) | 🅰🅲 |
| S18-8 | Quản lý ảnh khi sửa: thêm/xóa ảnh, ràng buộc như S17; Published thì không được xóa hết ảnh | 🅰🅲 |
| S18-9 | Sửa tên/giá ở Staff thì Storefront cập nhật đúng (S14, S15, tìm kiếm — chỉ mục tìm kiếm phải làm mới khi version tăng) | 🅲 |
| S18-10 | Layout 360px; chặn nhấn đúp khi lưu | 🅱🅲 |

### S19 Quy tắc thiết kế `/admin/products/{id}/design-rules` (C)

| # | Test case | Tiêu chuẩn |
|---|---|---|
| S19-1 | Nạp đúng size/màu/chất liệu/phương pháp in, vùng in 2D và phụ phí hiện tại + `expected_version` | 🅰🅲 |
| S19-2 | Danh sách tùy chọn không rỗng, từ danh sách cho phép; tùy chọn lạ bị từ chối | 🅰🅲 |
| S19-3 | `print_area`: tọa độ 2D trong giới hạn; kích thước ≤ 0 hoặc ngoài vùng bị từ chối | 🅰🅲 |
| S19-4 | `option_surcharge_vnd` nguyên ≥ 0 cho từng tùy chọn; âm hoặc thập phân bị từ chối | 🅰🅲 |
| S19-5 | Lưu hợp lệ thì version tăng, báo giá cũ phải duyệt lại, về S16; lưu với version cũ thì 409 | 🅰🅲 |
| S19-6 | Báo giá đã chấp nhận/đơn đã nộp **không đổi** theo quy tắc mới | 🅰🅲 |
| S19-7 | Phụ phí thực sự đi vào giá: phụ phí × số lượng (mỗi sản phẩm) cộng vào tạm tính | 🅰🅲 |
| S19-8 | Chỉ 2D, không có 3D; "Cancel" bỏ thay đổi | 🅰 |
| S19-9 | **Sau MFG-10 (R7):** các trường `merge_enabled`, `small_order_max_quantity`, loại sản xuất/chất liệu, hồ sơ công suất ngày. Hiện chưa thuộc R1–R5; chỉ ghi nhận "chưa có" thay vì test | 🅰 |
| S19-10 | Mobile 360px; trường nhiều lựa chọn dùng được trên màn hình cảm ứng | 🅱 |

## Ca xuyên màn hình (bàn giao cho Tester 2/3)

| # | Test case |
|---|---|
| X1 | Tạo sản phẩm ở S17 → Publish → xuất hiện ở S14/S15/S01 đúng dữ liệu → Customize vào S20 gắn đúng phiên bản (sang Tester 2) |
| X2 | Sửa giá/quy tắc ở S18/S19 → tạo báo giá/đơn mới dùng giá mới; đơn/hợp đồng cũ vẫn giữ giá cũ (cùng Tester 3) |
| X3 | Hidden/Archive → sản phẩm biến khỏi Storefront ngay, kể cả tìm theo SKU; URL S15 trực tiếp trả 404; giỏ/thiết kế đang dở không còn đặt hàng được |
| X4 | Phân quyền âm: Guest, Customer, Sales, System Admin truy cập `/admin/products*` bằng URL và API đều bị chặn, không lộ dữ liệu |
| X5 | Hai Sales Admin sửa cùng sản phẩm đồng thời thì 409, không mất dữ liệu |

## Điểm cần chủ dự án quyết định trước khi test

1. **Catalog cắt còn 20 sản phẩm có ảnh** và dùng tên/ảnh trình bày riêng (`catalog-presentation.ts`) thay cho tên trong DB. Spec không nêu việc này; cần xác nhận đây là quyết định dự án.
2. **Trang Contact:** đã bỏ link website và đổi nút CTA, lệch spec S03.
3. **AI Compare, Product Finder:** các ca S14-19/20 và S15-8 thuộc R8 (Dev 2 sửa). Tester 1 chỉ test chính thức ở Giai đoạn C; bây giờ chỉ ghi nhận hiện trạng.
4. **S19-9** thuộc R7, chưa tới lượt.
