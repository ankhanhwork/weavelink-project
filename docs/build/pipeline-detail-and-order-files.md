# Màn chi tiết pipeline và file thiết kế của đơn (bản nháp chờ duyệt, 2026-12-21)

## A. Nguyên tắc chung cho mọi màn chi tiết

- Khối cố định phía trên đổi theo giai đoạn (hiện giai đoạn nào cũng cùng 8 ô). Chỉ giữ thứ Sales cần để hành động ngay.
- Mỗi màn có đúng một "việc tiếp theo", ghi rõ đến lượt Dony hay khách, và hạn (nếu có).
- Thông tin khách (công ty, chức vụ, mã số thuế, địa chỉ, nguồn) nằm trong tab Chi tiết.
- Cột phải luôn là hoạt động.

Ký hiệu: **[có]** dữ liệu đã có, chỉ cần hiển thị · **[DB]** cần thêm cột hoặc bảng · **[chốt]** cần nhóm quyết định.

## B. Thay đổi từng màn

### 1. Lead
- Khối cố định: người liên hệ, SĐT, email, nguồn [có], nhu cầu, số lượng, ngày cần [có], thời gian chờ từ lúc tạo hoặc từ lần liên hệ cuối [có], tài khoản đã kích hoạt chưa [có].
- Thêm: ngày hẹn liên hệ lại [DB]; hạn phải liên hệ lần đầu (ví dụ 24 giờ) [chốt].
- Bỏ: mọi ô về đơn hàng.

### 2. Thiết kế
- Khối cố định: sản phẩm, độ phức tạp, phí thiết kế và khách đã chấp nhận chưa, người thiết kế, hạn cam kết, quá hạn hay không [có].
- Thêm: phiên bản đang chờ khách, số lần sửa [có, tính từ phiên bản và phản hồi].
- Số lần sửa miễn phí tối đa [chốt].

### 3. Báo giá
- Khối cố định: số lượng theo size, chất liệu, màu, kiểu in [có], tổng tiền, hiệu lực đến [có].
- Tab Báo giá: đơn giá, tiền hàng, vận chuyển, thuế, phí thiết kế, lịch sử các lần báo giá [có]. Hiện trang chỉ xem được yêu cầu báo giá số lượng lớn.
- Cảnh báo sắp hết hạn [có].

### 4. Chốt đơn
- Khối cố định: số đơn, tổng tiền, % cọc và số tiền cọc, đã thu bao nhiêu, mẫu (trạng thái, phí), hợp đồng (phiên bản, đã ký chưa), ngày cần hàng [có].
- Tab Đơn hàng: người mua, mã số thuế, địa chỉ giao, file thiết kế (trước, sau, logo, bản vẽ) [có].
- Cảnh báo thiếu bản vẽ kỹ thuật [có]; có chặn bắt đầu sản xuất hay không [chốt].

### 5. Sản xuất và giao hàng
- Khối cố định: ngày bắt đầu, dự kiến giao, trễ hay không, đơn vị vận chuyển, mã vận đơn, còn phải thu và hạn thu [có].
- Thêm: đợt gộp sản xuất [có]; phần trăm tiến độ [DB].
- Bỏ: thông tin báo giá.

### 6. Hoàn thành
- Khối cố định: tổng đã thu, hoàn tiền, ngày khách nhận [có], nút đặt lại đơn cho khách.
- Thêm: ngày hẹn chăm sóc mua lại [DB]; đánh giá của khách [DB].

### 7. Không thành
- Khối cố định: lý do, ghi chú, giai đoạn bị mất, ngày mất, người đóng [có], giá trị mất, hoàn tiền hoặc phí hủy [có].
- Thêm: ngày nên liên hệ lại [DB].

## C. Rà luồng "Make Order chụp ảnh thiết kế"

### Đã có sẵn (quyết định ngày 2026-12-19)
- Đơn giữ bản riêng: ảnh mặt trước, mặt sau, logo, ảnh kèm, chất liệu/màu/kiểu in và bản vẽ kỹ thuật (bảng `order_design_files`).
- Ảnh được chụp ở màn đặt đơn. Sửa thiết kế trong My Design không đổi đơn.
- Khách xem ở chi tiết đơn (mục "Design files"). Staff tải bản vẽ lên ở màn đơn.

### Cần sửa hoặc chốt
1. **Logo tay áo có thể không vào đơn.** Theo code trên `dev` (PR #168), hình tay áo lưu ở `sleeve_placements`, còn file logo của đơn chỉ lấy từ hình mặt trước và sau. Ảnh chụp cũng chỉ có trước và sau. Đây là lỗi in cần kiểm chứng và sửa trước tiên.
2. **Lý do "2D không đặt được logo tay áo" đã cũ một phần:** `dev` đã có 3D đặt hình lên tay áo. Đề xuất: đơn lưu thêm ảnh tay trái, tay phải khi có in tay (vẫn chỉ là ảnh, không lưu file 3D). [chốt]
3. **Đồng phục nam/nữ trong cùng một đơn chưa làm được.** Một đơn chỉ gắn một thiết kế. Nhân bản thiết kế sẽ ra hai đơn, hai hợp đồng, hai lần cọc. Muốn chung một đơn thì đơn phải có nhiều dòng sản phẩm, là thay đổi lớn. [chốt]
4. **Chưa có nút nhân bản thiết kế** trong My Design.
5. **Khách được thay file ở màn đặt đơn** (tải ảnh khác lên thay). Ghi chú của nhóm nói đầu vào chỉ là ảnh đã chụp và logo. Giữ hay bỏ quyền thay? [chốt]
6. **"Mã ảnh"**: hệ thống đã có mã nội bộ cho mỗi file, chưa có mã dễ đọc (ví dụ `SO-2026-0126-F`). Đề xuất hiện mã này trên màn đơn và tên file tải về.
7. **"3 trường"** là chưa đủ cho xưởng: vẫn cần chất liệu, màu, kiểu in, size và số lượng (hệ thống đang có).

### Việc dev đề xuất, theo thứ tự
1. Gộp `dev` mới nhất vào nhánh (cần commit phần đang làm trước).
2. Sửa mục 1.
3. Màn My Order: hiện ảnh trước, sau, logo ngay ở danh sách và chi tiết, kèm mã ảnh.
4. Nút nhân bản thiết kế.
