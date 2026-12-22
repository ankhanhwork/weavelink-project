# Sales Pipeline: phần còn thiếu so với dev (bản chờ duyệt)

Ngày 21/12/2026 · đối chiếu với `dev` tại `5b99cde5` (PR 167) · nhánh `dev-nhm-sales-pipeline` · **Chưa triển khai.**

Đối chiếu dựa trên code và migration. Giao diện chưa được xem trên localhost vì cần đăng nhập.

## 1. Đã có trên dev, không làm lại

- Cột: Lead In (gồm cả Assigned), Contacted, Design & Spec, Proposal / Quotation, Sample & Contract, Closed Won, Closed Lost.
- Đăng ký tài khoản không tạo lead. Sales Admin thêm lead tay cho khách đã có tài khoản.
- Khách chưa có đơn: một thẻ cho mỗi lead. Lead đã có đơn thì không còn thẻ lead riêng.
- Thẻ chưa có Sales có viền đỏ, có nút Assign; đơn chưa giao quá 1 ngày được xếp lên đầu cột.
- Khách đã có Sales thì đơn mới hiện đúng người phụ trách.
- Sample & Contract chạy theo trạng thái đơn, không kéo tay.
- Kéo thả thẻ lead có form kiểm tra điều kiện từng bước.
- Sales phụ trách đánh giá Đơn giản / Phức tạp (Sales Admin cũng đánh giá được).
- Lọc theo người phụ trách, trạng thái; nhãn thiết kế và trễ hạn trên thẻ.

## 2. Còn thiếu so với các điểm đã bàn

| # | Việc | Hiện tại trên dev | Cần database |
|---|---|---|---|
| G1 | Mọi đơn đi qua **Báo giá**: thẻ xuất hiện khi khách lấy giá; nhãn Đã báo giá / Hết hạn; một thẻ cho mỗi khách + mẫu | Chỉ có thẻ khi đã đặt đơn | Có |
| G2 | **Yêu cầu báo giá** cho đơn vượt số lượng; Sales Admin định giá | Vẫn là link "Contact Dony for a quote" | Có |
| G3 | **Cột phụ đóng mở** theo trạng thái; Hoàn tất thu gọn riêng | Chỉ có nút "+N more" | Không |
| G4 | Thẻ ghi **việc tiếp theo và đến lượt ai**, số ngày đã chờ | Có trạng thái đơn; số ngày chỉ hiện ở Lead In chưa giao | Không (có thể thêm trường ngày) |
| G5 | Thẻ chưa giao: **viền nét đứt**; thẻ lọc **"N đơn chưa giao Sales"** | Viền đỏ liền, không có bộ lọc đếm | Không |
| G6 | **Đơn ghép:** số áo sẵn sàng / mục tiêu, ngày đóng, nhãn "Chờ đủ mẻ" | Chỉ hiện "Merging / Merged" | Có |
| G7 | Đơn **hủy sau cọc vào Lost** | Vẫn ở Closed Won | Có |
| G8 | Bộ lọc **Việc của Dony** | Chưa có | Không |

## 3. Lỗi logic còn lại (suy từ code, chưa tái hiện)

| # | Lỗi | Hậu quả |
|---|---|---|
| L1 | Nhận cọc của một đơn thì mọi lead đang mở của khách đó bị đóng Won, dù đơn không liên quan | Đơn đặt lại có thể đóng nhầm cơ hội đang tư vấn |
| L2 | Đơn đầu bị hủy trước cọc: lead vẫn mở nhưng bị ẩn khỏi bảng vì đã có đơn | Sales không thấy lead; Admin không thêm lại được (báo trùng) |
| L3 | Một lead gom mọi yêu cầu vào một thẻ (dữ liệu demo có thẻ 34–49 yêu cầu) | Không biết từng nhu cầu đang ở đâu |

L3 là lựa chọn thiết kế của PR 167 ("một thẻ mỗi lead"), trái với đề xuất "một thẻ mỗi nhu cầu". Cần thống nhất với Ngọc Anh trước khi đổi.

## 4. Thứ tự đề xuất

1. **Sửa lỗi:** L2, L1.
2. **Giao diện, không đổi database:** G4, G5, G8, G3.
3. **Báo giá:** G1, rồi G2.
4. **Còn lại:** G6, G7.

Mọi thay đổi database sẽ hỏi trước khi áp dụng lên database chung.

## 5. Cần thống nhất

| # | Câu hỏi | Đề xuất |
|---|---|---|
| C1 | Một thẻ mỗi nhu cầu hay mỗi lead? | Mỗi nhu cầu |
| C2 | Báo giá không đặt bao lâu thì vào Lost? | 14 ngày |
| C3 | Ai định giá đơn vượt số lượng, hiệu lực bao lâu? | Sales Admin, 7 ngày |
| C4 | Đơn hủy sau cọc vào Lost? (spec đang giữ Won) | Có, như bạn đã yêu cầu |

## 6. Đã chốt (21/12/2026)

- Giá tự động trên web giữ hiệu lực 30 phút theo spec; hết hạn thì tính lại khi khách đặt.
- Báo giá do Dony gửi (đơn vượt số lượng) hiệu lực **7 ngày**. Câu C3 chỉ còn chờ xác nhận người định giá (đề xuất Sales Admin).
- Trên pipeline: khách đã xem giá tự động ghi "Đã xem giá, chờ đặt"; "Hết hạn" chỉ dùng cho báo giá Dony.
