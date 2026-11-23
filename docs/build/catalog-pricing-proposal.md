# Đề xuất bảng giá theo bậc cho toàn bộ catalog

Trạng thái: **đề xuất, chờ duyệt**. Chưa áp dụng vào `data/` hay cơ sở dữ liệu.
Nguồn: bảng báo giá Dony (dongphuc.dony.vn/bang-bao-gia, "giá tham khảo 2025"), đọc ngày 23/11/2026.
Phạm vi: 62 sản phẩm đang Published trên localhost, cùng các danh mục con mới (thể thao, mũ nón, tạp dề) khi có sản phẩm.

## 1. Quy tắc dựng giá (giữ đúng MFG-04)

Giá khách thấy = **giá gốc theo bậc số lượng + phụ phí chất liệu + phụ phí in/thêu**. Không thêm luật tính giá mới.

1. **Giá gốc mỗi bậc** = mức **thấp** trong khoảng giá Dony công bố cho loại hàng đó.
2. **Phụ phí chất liệu** là số cố định cho mỗi cái, theo 3 hạng:
   - Phổ thông: 0.
   - Cao cấp: độ chênh **nhỏ nhất** giữa giá cao và giá thấp ở các bậc, làm tròn xuống 5.000 đ.
   - Tiêu chuẩn: một nửa phụ phí Cao cấp, làm tròn xuống 5.000 đ.

   Vì lấy độ chênh nhỏ nhất nên giá trên web **không bao giờ vượt** mức cao Dony công bố ở bất kỳ bậc nào.
3. **MOQ** = số lượng đầu của bậc thấp nhất Dony công bố.
4. **Bậc cuối** dừng ở 499 cái (mũ nón: 999). **Số lượng tối đa mỗi đơn** bằng mức này. Từ 500 cái trở lên (mũ nón từ 1.000), web hiện "Liên hệ báo giá" vì Dony không niêm yết giá.
5. Màu không làm đổi giá (MFG-04). Phụ phí in/thêu giữ theo dữ liệu phương pháp in hiện có.
6. Dòng ghi chú bắt buộc dưới mỗi bảng giá:
   > Giá tham khảo theo bảng giá Dony 2025, chưa gồm in/thêu. Giá thay đổi theo chất liệu, kỹ thuật và số lượng. Dony gửi báo giá chính thức sau khi xác nhận.

## 2. Hạng chất liệu

| Chất liệu (dữ liệu hiện tại) | Hạng | Áp dụng cho |
|---|---|---|
| Polyester chống nhăn | Phổ thông | Áo, khoác |
| 65/35 cotton-polyester | Tiêu chuẩn | Áo, khoác, bảo hộ |
| 100% cotton | Cao cấp | Áo, khoác, bảo hộ |
| Vải kaki bảo hộ | Phổ thông | Bảo hộ |
| Vải phản quang | Cao cấp | Bảo hộ |

Bảng trên chỉ để gán giá cho 5 chất liệu đang có trong dữ liệu. Thư viện đầy đủ theo dony.vn nằm ở mục 7; khi áp dụng mục 7, vải phản quang chuyển thành tùy chọn bổ sung của sản phẩm bảo hộ.

Khi thêm chất liệu mới theo thư viện Dony (CVC, TC, cá sấu, thun lạnh, kate, bamboo, pangrim, vải dù…), Sales Admin gán hạng cho chất liệu đó; phụ phí tự lấy theo bảng ở mục 3.

## 3. Bảng giá theo loại hàng

Đơn vị: đồng/cái. Cột "Dony công bố" để đối chiếu, không hiển thị cho khách.

### 3.1 Áo thun và Polo (CAT01)
Nguồn: bảng "Áo thun đồng phục". Dony không có bảng polo riêng; polo là "áo thun cổ trụ" nên dùng chung.
MOQ 50 · tối đa 499/đơn · phụ phí: Tiêu chuẩn +15.000 · Cao cấp +30.000

| Số lượng | Phổ thông | Tiêu chuẩn | Cao cấp | Dony công bố |
|---|---|---|---|---|
| 50–99 | 100.000 | 115.000 | 130.000 | 100.000–140.000 |
| 100–299 | 90.000 | 105.000 | 120.000 | 90.000–120.000 |
| 300–499 | 65.000 | 80.000 | 95.000 | 65.000–100.000 |
| 500+ | Liên hệ | Liên hệ | Liên hệ | Liên hệ |

### 3.2 Áo sơ mi (CAT02)
MOQ 30 · tối đa 499/đơn · phụ phí: Tiêu chuẩn +30.000 · Cao cấp +60.000

| Số lượng | Phổ thông | Tiêu chuẩn | Cao cấp | Dony công bố |
|---|---|---|---|---|
| 30–49 | 220.000 | 250.000 | 280.000 | 220.000–320.000 |
| 50–99 | 170.000 | 200.000 | 230.000 | 170.000–240.000 |
| 100–299 | 150.000 | 180.000 | 210.000 | 150.000–220.000 |
| 300–499 | 130.000 | 160.000 | 190.000 | 130.000–190.000 |
| 500+ | Liên hệ | Liên hệ | Liên hệ | Liên hệ |

### 3.3 Áo khoác (CAT03)
MOQ 50 · tối đa 499/đơn · phụ phí: Tiêu chuẩn +25.000 · Cao cấp +50.000

| Số lượng | Phổ thông | Tiêu chuẩn | Cao cấp | Dony công bố |
|---|---|---|---|---|
| 50–99 | 190.000 | 215.000 | 240.000 | 190.000–260.000 |
| 100–299 | 170.000 | 195.000 | 220.000 | 170.000–230.000 |
| 300–499 | 150.000 | 175.000 | 200.000 | 150.000–200.000 |
| 500+ | Liên hệ | Liên hệ | Liên hệ | Liên hệ |

### 3.4 Áo và gile bảo hộ (CAT06)
Nguồn: bảng "Áo bảo hộ lao động nhân viên".
MOQ 50 · tối đa 499/đơn · phụ phí: Tiêu chuẩn +30.000 · Cao cấp +60.000

| Số lượng | Phổ thông | Tiêu chuẩn | Cao cấp | Dony công bố |
|---|---|---|---|---|
| 50–99 | 170.000 | 200.000 | 230.000 | 170.000–240.000 |
| 100–299 | 155.000 | 185.000 | 215.000 | 155.000–220.000 |
| 300–499 | 145.000 | 175.000 | 205.000 | 145.000–205.000 |
| 500+ | Liên hệ | Liên hệ | Liên hệ | Liên hệ |

### 3.5 Bộ quần áo bảo hộ (CAT06)
Nguồn: bảng "Đồ bảo hộ lao động (bộ)". Giá tính theo bộ.
MOQ 50 · tối đa 499/đơn · phụ phí: Tiêu chuẩn +50.000 · Cao cấp +100.000

| Số lượng | Phổ thông | Tiêu chuẩn | Cao cấp | Dony công bố |
|---|---|---|---|---|
| 50–99 | 290.000 | 340.000 | 390.000 | 290.000–420.000 |
| 100–299 | 260.000 | 310.000 | 360.000 | 260.000–360.000 |
| 300–499 | 240.000 | 290.000 | 340.000 | 240.000–340.000 |
| 500+ | Liên hệ | Liên hệ | Liên hệ | Liên hệ |

### 3.6 Quần bảo hộ (CAT06) — cần Dony xác nhận
Dony không có bảng quần bảo hộ riêng. Tạm dùng bảng "Quần tây / váy / đầm", là bảng quần duy nhất được công bố.
MOQ 50 · tối đa 499/đơn · phụ phí: Tiêu chuẩn +65.000 · Cao cấp +130.000

| Số lượng | Phổ thông | Tiêu chuẩn | Cao cấp | Dony công bố |
|---|---|---|---|---|
| 50–99 | 140.000 | 205.000 | 270.000 | 140.000–300.000 |
| 100–299 | 130.000 | 195.000 | 260.000 | 130.000–260.000 |
| 300–499 | 110.000 | 175.000 | 240.000 | 110.000–240.000 |
| 500+ | Liên hệ | Liên hệ | Liên hệ | Liên hệ |

### 3.7 Mũ nón (CAT08)
MOQ 500 · tối đa 999/đơn · phụ phí: Tiêu chuẩn +10.000 · Cao cấp +20.000

| Số lượng | Phổ thông | Tiêu chuẩn | Cao cấp | Dony công bố |
|---|---|---|---|---|
| 500–799 | 25.000 | 35.000 | 45.000 | 25.000–50.000 |
| 800–999 | 20.000 | 30.000 | 40.000 | 20.000–40.000 |
| 1.000+ | Liên hệ | Liên hệ | Liên hệ | Liên hệ |

### 3.8 Chưa có giá Dony: đồ thể thao, tạp dề
Dony không công bố bảng giá cho hai loại này. Đề xuất: sản phẩm thuộc hai loại này giữ trạng thái **Draft** cho tới khi Dony cung cấp giá. Không tự đặt giá.

## 4. Gán bảng giá cho 62 sản phẩm đang Published

| Nhóm sản phẩm hiện có | Số SP | Bảng giá |
|---|---|---|
| Áo thun (category Thun) | 14 | 3.1 |
| Polo | 12 | 3.1 |
| Sơ mi | 13 | 3.2 |
| Áo khoác đồng phục · Demo 1–8 | 8 | 3.3 |
| Áo bảo hộ lao động · Demo 1–8 | 8 | 3.4 |
| Quần bảo hộ lao động · Demo 1–7 | 7 | 3.6 |
| **Tổng** | **62** | |

Cách lưu theo mô hình MFG-04 hiện tại:
- `volume_pricing_tiers` của mỗi phiên bản sản phẩm = cột **Phổ thông** của bảng tương ứng.
- `product_materials.option_surcharge_vnd` = phụ phí theo hạng của chất liệu đó.
- `min_order_quantity` và `max_units_per_order` theo bảng.
- Sản phẩm chỉ có chất liệu Tiêu chuẩn hoặc Cao cấp vẫn lưu giá gốc Phổ thông. Thẻ catalog hiện "Từ …" = giá gốc bậc cao nhất (rẻ nhất) + phụ phí của chất liệu rẻ nhất mà sản phẩm có.

Ví dụ: polo chỉ có 100% cotton → thẻ hiện "Từ 95.000 đ/áo" (65.000 + 30.000). Bấm vào trang sản phẩm hiện đủ 3 bậc 130.000 / 120.000 / 95.000.

## 5. Thay đổi so với dữ liệu hiện tại

| | Hiện tại | Sau khi áp dụng |
|---|---|---|
| MOQ | 10–20 | 30 (sơ mi), 50 (áo, khoác, bảo hộ), 500 (mũ nón) |
| Tối đa mỗi đơn | 10.000 | 499 (mũ nón 999) |
| Bậc giá | 1–49 / 50–199 / 200–10.000 | Theo bậc Dony |
| Giá các bản Demo 1–8 | Lệch nhau 5.000 đ, không có lý do | Bằng nhau theo bảng; khác nhau chỉ do chất liệu |
| Phụ phí chất liệu | Cố định theo chất liệu (0 / 20.000 / 40.000 / 50.000) | Theo hạng và loại hàng |

Ảnh hưởng cần kiểm tra khi áp dụng:
- Đơn, báo giá và hợp đồng đã tạo giữ nguyên giá cũ (snapshot theo MFG-04).
- Dữ liệu demo và test đang đặt 10–49 cái sẽ bị chặn vì dưới MOQ mới; cần cập nhật test.
- Số lượng tối đa giảm từ 10.000 xuống 499: đơn lớn hơn phải đi qua Liên hệ báo giá. Cần đối chiếu với quy tắc gộp đơn MFG-10 (ngưỡng đơn nhỏ phải nằm giữa MOQ và mức tối đa).

## 6. Quyết định (owner duyệt 23/11/2026)

1. Polo dùng chung bảng áo thun: **đồng ý**.
2. Quần bảo hộ dùng tạm bảng quần tây: **đồng ý**, ghi chú cần Dony xác nhận.
3. Đồ thể thao và tạp dề để Draft khi chưa có giá: **đồng ý**.
4. Số lượng tối đa mỗi đơn 499 (mũ nón 999): **đồng ý**.

## 7. Thư viện chất liệu theo dony.vn

Dữ liệu hiện tại chỉ có 5 chất liệu. Các trang sản phẩm của Dony (đọc ngày 23/11/2026) liệt kê khoảng 35 loại vải. Hạng giá dưới đây là **đề xuất**: Sales Admin gán và Dony xác nhận trước khi Published. Một chất liệu có thể dùng cho nhiều dòng hàng.

| Dòng hàng | Phổ thông | Tiêu chuẩn | Cao cấp | Nguồn |
|---|---|---|---|---|
| Áo thun | Polyester, thun trơn, vải mè | Cá mập (sharkskin), rayon, CVC 65/35 | Cotton 100%, cá sấu cotton | /ao-thun-dong-phuc |
| Polo | Vải tổng hợp (poly) | Cá sấu CVC, Aircool | Cá sấu Lacoste USA, cotton piquecool | /ao-polo-dong-phuc |
| Sơ mi | Vải thô, kaki | Poplin, dobby, kate | Cotton, linen, bamboo, modal | /ao-so-mi-dong-phuc |
| Áo khoác | Polyester, dù, micro | Dù caro, kaki 65/35, tricot | Nỉ, kaki | /ao-khoac-dong-phuc |
| Bảo hộ | Poly, kaki si, vải xi | Kaki 65/35, kaki Liên Doanh, kaki thun, kate Oxford, jean | Kaki Thành Công, kaki cotton, pangrim Hàn Quốc, cotton | /dong-phuc-bao-ho-lao-dong |

Không đưa vào catalog đồng phục: voan, ren (sơ mi thời trang); vải phản quang được tách ra thành **tùy chọn bổ sung "dải phản quang"** của sản phẩm bảo hộ, không còn là một chất liệu thân áo.

Mỗi chất liệu cần các trường sau (thay cho `material_profiles` hiện tại):

| Trường | Ví dụ | Dùng cho |
|---|---|---|
| Mã, tên hiển thị, họ vải | `CS-LAC-USA`, "Cá sấu Lacoste USA", họ "Cá sấu" | Lọc, tìm kiếm, nhóm hiển thị |
| Thành phần theo % | cotton 100 / polyester 0 / spandex 0 / khác 0 | **Quy tắc in** (mục 8), AI |
| Kiểu dệt | dệt kim pique / dệt thoi / nỉ / dù | Quy tắc thêu, AI |
| GSM | 220 | Trang sản phẩm, AI |
| Hạng giá | Cao cấp | Phụ phí (mục 1) |
| Điểm 1–5: thoáng khí, bền giặt, chống nhăn, chống mài mòn, co giãn, giữ form | 5 / 4 / 2 / 3 / 3 / 4 | Bảng so sánh, Copilot |
| Ưu điểm, nhược điểm (danh sách) | "Thấm hút tốt" / "Dễ nhăn" | Copilot |
| Ngành, mùa phù hợp (danh sách chuẩn) | nhà hàng, văn phòng / nóng | Copilot chọn ứng viên |
| Ảnh mẫu vải, trạng thái | active / needs_confirmation | Trang sản phẩm |

## 8. Phương pháp in/thêu theo chất liệu

### 8.1 Dữ liệu Dony công bố (trang /ao-polo-dong-phuc)

| Phương pháp | Số lượng phù hợp | Số màu | Chất liệu phù hợp | Dùng cho |
|---|---|---|---|---|
| In DTG | Từ 1 áo | Không giới hạn, in được chuyển màu | Cotton từ khoảng 80% | Hình minh họa, ảnh |
| In lụa | Từ khoảng 50–100 áo | 1–4 màu phẳng | Cotton, CVC, poly, TC | Logo, slogan số lượng lớn |
| In decal ép nhiệt | Khoảng 1–50 áo | 1–2 màu | Hầu hết chất liệu | Tên, số áo, logo nhỏ |
| In chuyển nhiệt | Từ 1 áo | Không giới hạn | Polyester từ 65%, **nền sáng** | Áo sự kiện, thể thao |
| Thêu máy | Từ khoảng 10–20 áo | Tối đa 12–15 màu chỉ | Cá sấu cotton, CVC, poly | Logo văn phòng, khách sạn |

Dữ liệu hiện tại chỉ có 2 phương pháp ("Direct print", "Embroidery") với cờ đúng/sai, và tương thích chất liệu lưu bằng danh sách tên vải trong JSON.

### 8.2 Cách đưa vào hệ thống: quy tắc + ngoại lệ

Không gán tay từng cặp phương pháp – vải (35 vải × 5 phương pháp). Dùng **quy tắc theo thành phần vải**, rồi cho Sales Admin ghi đè từng trường hợp.

**Bảng `print_methods`** (mở rộng):

| Trường | DTG | In lụa | Decal | Chuyển nhiệt | Thêu |
|---|---|---|---|---|---|
| Cotton tối thiểu % | 80 | — | — | — | — |
| Polyester tối thiểu % | — | — | — | 65 | — |
| Chỉ nền sáng | không | không | không | **có** | không |
| Số lượng khuyến nghị từ / đến | 1 / — | 50 / — | 1 / 50 | 1 / — | 10 / — |
| Số màu tối đa | không giới hạn | 4 | 2 | không giới hạn | 15 màu chỉ |
| In chuyển màu (gradient) | có | không | không | có | không |
| Kiểu dệt không hỗ trợ | — | — | — | — | (Dony xác nhận, ví dụ dù mỏng) |

**Bảng `material_print_overrides`** (mới): chất liệu, phương pháp, kết quả (cho phép / không cho phép), lý do. Dùng cho trường hợp quy tắc không đúng thực tế, ví dụ một loại dù không thêu được.

**Bảng `product_print_methods`** (thay `product_options` loại in): sản phẩm, phương pháp, vị trí logo được phép, kích thước tối đa, phụ phí. Sản phẩm chỉ bật những phương pháp xưởng nhận cho kiểu áo đó.

**Màu vải** (bảng màu theo chất liệu đã chốt) thêm cờ **nền sáng / nền tối** để kiểm tra in chuyển nhiệt.

### 8.3 Hệ thống kiểm tra như thế nào

Một phương pháp chỉ hiện cho khách khi **cả 4 điều kiện** đúng:
1. Sản phẩm có bật phương pháp đó.
2. Chất liệu đang chọn đạt quy tắc thành phần, và không bị ghi đè "không cho phép".
3. Màu đang chọn hợp lệ (in chuyển nhiệt chỉ với màu nền sáng).
4. Thiết kế không vượt số màu tối đa hoặc cần chuyển màu mà phương pháp không hỗ trợ.

Số lượng ngoài khoảng khuyến nghị **không chặn đơn**, chỉ hiện cảnh báo, ví dụ "In lụa thường áp dụng từ 50 áo; đơn 20 áo nên dùng decal". Lý do: Dony ghi "khoảng", không phải giới hạn cứng.

Thứ tự trên trang tạo đơn: **chất liệu → màu → phương pháp in → vị trí logo**. Khi khách đổi chất liệu hoặc màu, phương pháp không còn hợp lệ sẽ bị bỏ chọn kèm thông báo lý do. Máy chủ kiểm tra lại cả 4 điều kiện khi tạo báo giá; giao diện khóa thôi là chưa đủ.

### 8.4 AI Copilot dùng như thế nào

- Copilot nhận đủ thành phần vải, quy tắc in và kết quả kiểm tra 4 điều kiện của từng sản phẩm đang so sánh.
- Câu "logo 6 màu có chuyển màu, in trên áo cotton được không" được trả lời từ dữ liệu: DTG được (cotton ≥ 80%, chuyển màu), in lụa không (tối đa 4 màu), thêu không (không chuyển màu).
- Phần trả lời mẫu có sẵn cho câu hỏi về in hiện đang dò từ khóa (`in`, `thêu`) và bắt nhầm câu tiếng Anh có chữ "in". Phần này sẽ đổi sang dùng quy tắc ở mục 8.3.

### 8.5 Việc cần Dony xác nhận

- Danh sách vải thực tế còn nhận may, thành phần % và GSM của từng loại.
- Hạng giá của từng loại vải.
- Có nhận DTF không (file thiết kế catalog có nhắc, trang Dony không có).
- Các trường hợp quy tắc sai thực tế (đưa vào bảng ngoại lệ).
- Phụ phí in/thêu theo phương pháp và kích thước.
