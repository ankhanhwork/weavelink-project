# WeaveLink — Kịch bản demo (≈ 15 phút)

- Storefront (khách hàng): https://weavelink-storefront.vercel.app/
- Staff CRM (nhân viên): https://weavelink-staff.vercel.app/
- Dữ liệu: hoàn toàn synthetic. Thanh toán được **mô phỏng nội bộ** (không gọi ngân hàng/VNPay).
- Tài khoản demo (mật khẩu nằm trong `.env`, khóa `DEMO_CUSTOMER_PASSWORD` / `DEMO_STAFF_PASSWORD`; không đọc to, không chiếu lên màn hình):
  - Customer: `demo.user07@example.invalid`
  - Staff (Sales Admin): `demo.user01@example.invalid`

## 0. Chuẩn bị trước giờ demo (5 phút)

1. Mở **hai cửa sổ trình duyệt riêng** (hoặc 1 thường + 1 ẩn danh): A = Storefront, B = Staff. Đăng nhập sẵn cả hai, rồi đăng xuất Storefront để mở đầu bằng trạng thái khách vãng lai.
2. Mở thử trang Catalog và `/admin/orders` để "làm nóng" server, tránh 503 khi đang trình bày.
3. Chuẩn bị sẵn 1 đơn đã ở trạng thái **chờ cọc** (dự phòng nếu mạng chậm) và 1 đơn đã **Completed** để mở PDF hợp đồng.
4. Đóng mọi tab Vercel dashboard; chỉ giữ hai tab demo.

## 1. Mở đầu (1 phút)

> "WeaveLink là nền tảng đặt may đồng phục/áo theo thiết kế cho doanh nghiệp, gồm hai website độc lập: Storefront cho khách hàng và Staff CRM cho đội bán hàng, thiết kế, vận hành."

Nêu 3 thông điệp: (1) khách tự thiết kế và đặt hàng online; (2) nhân viên làm việc cùng một dữ liệu theo phân quyền; (3) toàn bộ vòng đời đơn – hợp đồng – sản xuất được theo dõi.

## 2. Storefront — khách vãng lai (2 phút)

| Bước | Thao tác | Điểm nhấn |
|---|---|---|
| 2.1 | Trang chủ → cuộn nhanh các khối | Giao diện navy/vàng, 4 mục điều hướng |
| 2.2 | **Catalog**: lọc theo danh mục, dùng ô tìm kiếm (gợi ý khi gõ) | 20 sản phẩm có ảnh riêng, tên mô tả tiếng Việt |
| 2.3 | Mở một **chi tiết sản phẩm** | Thông tin quy cách, giá, nút thiết kế/đặt |
| 2.4 | **About Dony** và **Contact** | Nút "Request Design Service" |

## 3. Khách hàng — yêu cầu thiết kế và duyệt thiết kế (3 phút)

1. Đăng nhập Customer (`/login`). Chỉ vào avatar + chuông thông báo (popover, không rời trang).
2. **Tạo yêu cầu thiết kế**: `Design requests → New` → điền mô tả, số lượng, đính kèm ảnh/ý tưởng → gửi.
3. Chuyển sang **cửa sổ B (Staff)**:
   - Đăng nhập Staff (`/staff/login`).
   - `Admin → Design requests`: thấy yêu cầu vừa gửi → phân công cho Consultant.
   - `Consultant → Design workspace`: mở thiết kế → chỉnh kỹ thuật → **Share** cho khách.
   - `Pipeline` (Board/List): chỉ thẻ lead di chuyển giữa các cột.
4. Quay lại **cửa sổ A**: chuông có thông báo mới → `Designs → [thiết kế]` (S26) → xem phiên bản → **Request revision** (ghi nhận xét) hoặc **Approve**.
5. Nhấn mạnh: mỗi phiên bản là snapshot, nhận xét và phản hồi hai chiều giữa khách và nhân viên.

## 4. Đặt hàng, hợp đồng, thanh toán (4 phút) — trọng tâm

**Phía khách (A)**

1. `Orders → New`: chọn sản phẩm/thiết kế đã duyệt, nhập số lượng theo size, loại khách (cá nhân/doanh nghiệp) → báo giá. Chỉ ra thông báo lỗi theo từng trường nếu bỏ trống một ô.
2. Xem **Order summary** → gửi đơn. Đơn vào `Orders` với trạng thái dễ hiểu; thử lọc theo trạng thái và tìm theo mã đơn.
3. (Tùy chọn, 30 giây) Giới thiệu **đơn linh hoạt / ghép đơn** (`Orders → Merge`, điều khoản): chờ gom đơn để được chiết khấu, đổi lại thời gian chờ + sản xuất dài hơn.

**Phía nhân viên (B)**

4. `Admin → Orders`: lọc, phân trang, mở đơn vừa tạo.
5. **Tạo hợp đồng** → xuất **PDF** (ngày lập theo giờ Việt Nam). Nêu rõ: tạo lại hợp đồng khi chưa ký sẽ chuyển bản cũ sang *Superseded* và có bước xác nhận.

**Phía khách (A)**

6. Mở đơn → xem hợp đồng → **Ký** (hệ thống ràng buộc đúng phiên bản/hash đã xem; nếu nhân viên vừa thay hợp đồng, trang tự tải lại bản mới).
7. `Payment`: thanh toán **đặt cọc** (mô phỏng) → trạng thái đơn chuyển *Confirmed*.

**Phía nhân viên (B)**

8. Tải lại đơn: cọc đã ghi nhận. Chuyển tiếp sản xuất; ở bước giao hàng, ghi **bằng chứng giao hàng** (chỉ ghi một lần).
9. Khách (A) thanh toán **số dư** → đơn hoàn tất.

**Hủy đơn (nếu còn thời gian, 1 phút)**: với một đơn chưa vào sản xuất, khách bấm **Cancel** → bắt buộc lý do (1–500 ký tự) và xác nhận → hoàn 100% khoản đã thu (mô phỏng); đơn đã `InProduction` trả lỗi 409.

## 5. Lập kế hoạch sản xuất (2 phút)

1. Staff → **Production planning** (S46).
2. Giải thích: đợt sản xuất mở, nhóm đơn linh hoạt, sổ công suất theo loại may + chất liệu.
3. Thao tác mẫu: chọn nhóm đơn linh hoạt → duyệt/thêm vào đợt → bắt đầu.
4. Nhấn mạnh: cảnh báo trước hạn chờ (1–6 ngày làm việc, cấu hình ở S19/S46) gửi Sales Admin qua thông báo; hệ thống không tự duyệt hay tự bắt đầu.
5. (Tùy chọn) `Admin → Products`: S16–S19 tạo/sửa sản phẩm, quy tắc thiết kế, ngưỡng đơn nhỏ.

## 6. Kết (1 phút)

Tóm tắt giá trị: một dòng chảy thống nhất **thiết kế → báo giá → hợp đồng → thanh toán → sản xuất**, phân quyền theo vai trò, có lịch sử và snapshot để truy vết.

Nói rõ trạng thái hiện tại (trung thực với hội đồng):
- Thanh toán mô phỏng; email thông báo/khôi phục mật khẩu chưa triển khai (owner hoãn).
- Try-on AI (MFG-05) và phân tích AI (R8) chưa nghiệm thu, đang tắt.
- MFG-12 (System Operations) nằm ngoài phạm vi theo quyết định ngày 05/11/2026.
- Một số hạng mục R6 còn lại: hẹn giờ tự xác nhận nhận hàng/Overdue, mẫu hợp đồng, ký có xác thực lại mật khẩu, màn hình giao dịch.
- Đơn có phí thiết kế có thể dừng ở bước hợp đồng cho đến khi migration `20261110170000` được áp dụng — **không dùng đơn có phí thiết kế trong demo**.

## 7. Câu hỏi thường gặp & xử lý sự cố

| Tình huống | Xử lý |
|---|---|
| Staff báo 503 / tải chậm | Tải lại sau vài giây; chuyển sang đơn dự phòng đã chuẩn bị |
| Phiên đăng nhập hết hạn | Đăng nhập lại; phiên idle 30 phút, tối đa 24 giờ theo spec |
| Hỏi "Có thanh toán thật không?" | Không, mô phỏng nội bộ; tích hợp cổng thanh toán là bước sau |
| Hỏi "Dữ liệu thật?" | Hoàn toàn synthetic, không có dữ liệu cá nhân thật |
| Hỏi "Staff thường có sửa được đơn không?" | Sales được phân công chỉ đọc, ghi bị chặn; chỉ Sales Admin thao tác |

## 8. Sau demo

Đăng xuất cả hai tài khoản (xác nhận thu hồi session). Các đơn tạo khi demo là dữ liệu synthetic trong database dùng chung; ghi lại mã đơn đã tạo vào build log nếu cần dọn.
