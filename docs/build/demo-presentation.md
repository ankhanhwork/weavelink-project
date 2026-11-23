# WeaveLink — Luồng demo và lời thuyết trình

Bổ sung cho `docs/build/demo-script.md` (các bước thao tác chi tiết). File này gồm: (A) luồng demo tổng thể, (B) lời thuyết trình theo từng cảnh, (C) phân vai người trình bày.

- Storefront: https://weavelink-storefront.vercel.app/
- Staff CRM: https://weavelink-staff.vercel.app/
- Thời lượng: khoảng 15 phút. Dữ liệu hoàn toàn synthetic; thanh toán là mô phỏng nội bộ.

## A. Luồng demo tổng thể

```mermaid
flowchart LR
  A[Khách vãng lai<br/>Catalog / Sản phẩm] --> B[Khách đăng nhập<br/>Yêu cầu thiết kế]
  B --> C[Staff: phân công<br/>Consultant chỉnh & chia sẻ]
  C --> D[Khách: duyệt / yêu cầu sửa]
  D --> E[Khách: tạo đơn<br/>báo giá & gửi đơn]
  E --> F[Staff: tạo hợp đồng PDF]
  F --> G[Khách: ký hợp đồng]
  G --> H[Khách: đặt cọc mô phỏng]
  H --> I[Staff: lập kế hoạch sản xuất<br/>& giao hàng]
  I --> J[Khách: thanh toán số dư<br/>Hoàn tất]
```

| Cảnh | Ai thao tác | Màn hình | Thời lượng | Kết quả cần thấy |
|---|---|---|---|---|
| 1 | Người dẫn | Slide/Trang chủ | 1' | Giới thiệu bài toán |
| 2 | Khách vãng lai | Catalog, chi tiết sản phẩm | 2' | Tìm kiếm, ảnh sản phẩm |
| 3 | Khách + Staff | Design request, Design workspace, S26 | 3' | Thiết kế được duyệt |
| 4 | Khách + Staff | Orders, hợp đồng, Payment | 4' | Đơn được xác nhận sau cọc |
| 5 | Staff | Production planning | 2' | Đơn nằm trong đợt sản xuất |
| 6 | Người dẫn | — | 1' | Tóm tắt và giới hạn |
| Dự phòng | — | Q&A | 2' | — |

## B. Lời thuyết trình (đọc theo từng cảnh)

### Cảnh 1 — Mở đầu (1 phút)

> Xin chào thầy cô và các bạn. Nhóm B xin trình bày WeaveLink, nền tảng đặt may đồng phục và áo theo thiết kế cho doanh nghiệp.
> Vấn đề của ngành may đo hiện nay là quy trình rời rạc: trao đổi thiết kế qua tin nhắn, báo giá thủ công, hợp đồng và thanh toán nằm ở nhiều nơi, rất khó theo dõi.
> WeaveLink gom tất cả vào một dòng chảy duy nhất, gồm hai website: Storefront dành cho khách hàng và Staff CRM dành cho đội bán hàng, thiết kế và vận hành. Hai website dùng chung một cơ sở dữ liệu nhưng phân quyền riêng.
> Hôm nay nhóm sẽ đi theo hành trình thật của một đơn hàng: từ chọn sản phẩm, thiết kế, ký hợp đồng, thanh toán đến sản xuất.

### Cảnh 2 — Storefront cho khách vãng lai (2 phút)

> Đây là Storefront. Một khách chưa đăng nhập vẫn xem được Catalog.
> *(Mở Catalog, gõ vào ô tìm kiếm)* Hệ thống gợi ý ngay khi gõ. Catalog có 20 sản phẩm, mỗi sản phẩm có ảnh và mô tả riêng.
> *(Mở một sản phẩm)* Trang chi tiết cho khách biết quy cách và giá, và từ đây khách có thể bắt đầu yêu cầu thiết kế.
> *(Mở About Dony / Contact, ngắn)* Khách cũng có thể liên hệ trực tiếp bằng nút Request Design Service.

### Cảnh 3 — Yêu cầu thiết kế và duyệt (3 phút)

> Bây giờ tôi đăng nhập bằng tài khoản khách hàng. *(Đăng nhập; chỉ vào chuông thông báo)* Khách có trung tâm thông báo ngay trên thanh điều hướng.
> *(Design requests → New, điền và gửi)* Khách mô tả nhu cầu, số lượng và đính kèm ý tưởng, rồi gửi yêu cầu.
> *(Chuyển sang cửa sổ Staff)* Ở phía nhân viên, yêu cầu xuất hiện ngay trong danh sách. Quản lý phân công cho một Consultant.
> *(Design workspace)* Consultant mở không gian thiết kế, chỉnh các thông số kỹ thuật và chia sẻ bản thiết kế cho khách. Ở màn Pipeline, mỗi khách tiềm năng là một thẻ đi qua các giai đoạn.
> *(Quay lại khách)* Khách nhận thông báo, mở bản thiết kế. Mỗi lần chia sẻ là một phiên bản riêng; khách có thể yêu cầu chỉnh sửa kèm nhận xét, hoặc duyệt. Nhờ vậy mọi trao đổi đều có lịch sử, không bị thất lạc như qua tin nhắn.

### Cảnh 4 — Đơn hàng, hợp đồng, thanh toán (4 phút) — trọng tâm

> Sau khi thiết kế được duyệt, khách tạo đơn hàng. *(Orders → New)* Khách chọn thiết kế, nhập số lượng theo từng size và loại khách hàng, hệ thống tính báo giá. Nếu thiếu thông tin, lỗi được chỉ rõ ngay tại từng ô.
> *(Gửi đơn)* Đơn được gửi, khách theo dõi trong danh sách, có lọc theo trạng thái và tìm theo mã đơn.
> *(Chuyển sang Staff → Orders)* Nhân viên Sales Admin thấy đơn mới, mở ra và tạo hợp đồng. *(Xuất PDF)* Hợp đồng được xuất dưới dạng PDF. Nếu nhân viên tạo lại hợp đồng khi khách chưa ký, bản cũ được đánh dấu thay thế và hệ thống có bước xác nhận để tránh nhầm.
> *(Quay lại khách → mở đơn → Ký)* Khách xem hợp đồng và ký. Hệ thống gắn chữ ký với đúng phiên bản khách đã xem; nếu nhân viên vừa thay đổi hợp đồng, khách sẽ được tải lại bản mới trước khi ký.
> *(Payment)* Khách đặt cọc. Lưu ý: thanh toán hiện được mô phỏng nội bộ, chưa kết nối ngân hàng. Sau khi cọc thành công, đơn chuyển sang trạng thái đã xác nhận.
> *(Staff)* Nhân viên theo dõi, chuyển đơn vào sản xuất; khi giao hàng, nhân viên ghi bằng chứng giao hàng, và hệ thống chỉ cho ghi một lần để tránh sai lệch. Cuối cùng khách thanh toán số dư và đơn hoàn tất.
> *(Nếu còn thời gian: hủy đơn)* Với đơn chưa vào sản xuất, khách có thể hủy; hệ thống bắt buộc lý do và xác nhận, rồi hoàn lại toàn bộ khoản đã thu. Đơn đã vào sản xuất thì không hủy được.

### Cảnh 5 — Lập kế hoạch sản xuất (2 phút)

> Phía vận hành dùng màn Production planning. Doanh nghiệp có thể bật chế độ ghép đơn: các đơn nhỏ cùng loại may và chất liệu được gom vào cùng một đợt để tiết kiệm chi phí, khách chấp nhận chờ lâu hơn và được chiết khấu.
> *(Mở S46)* Ở đây có các đợt sản xuất đang mở, nhóm đơn linh hoạt và sổ công suất theo ngày. Nhân viên duyệt đơn vào đợt, rồi bắt đầu sản xuất.
> Hệ thống còn gửi cảnh báo cho Sales Admin trước khi đơn linh hoạt hết hạn chờ, nhưng không tự động duyệt thay con người.

### Cảnh 6 — Tóm tắt và giới hạn (1 phút)

> Tóm lại, WeaveLink nối liền thiết kế, báo giá, hợp đồng, thanh toán và sản xuất trong một hệ thống, phân quyền theo vai trò, có lịch sử và phiên bản để truy vết.
> Để trung thực, nhóm xin nêu những phần chưa hoàn thiện: thanh toán đang mô phỏng; email thông báo chưa triển khai; tính năng thử đồ bằng AI và phân tích AI chưa nghiệm thu; một số hạng mục như mẫu hợp đồng, ký xác thực lại mật khẩu và màn hình giao dịch sẽ là bước tiếp theo.
> Xin cảm ơn thầy cô và các bạn đã lắng nghe. Nhóm sẵn sàng nhận câu hỏi.

## C. Phân vai (nhóm 3 người, có thể điều chỉnh)

| Người | Nhiệm vụ |
|---|---|
| Người 1 – dẫn chương trình | Cảnh 1, 2, 6; điều phối thời gian và Q&A |
| Người 2 – thao tác khách | Đăng nhập Customer, thao tác ở Storefront (cảnh 2–4) |
| Người 3 – thao tác nhân viên | Đăng nhập Staff, thao tác ở Staff CRM (cảnh 3–5) |

Quy tắc: người đang nói không thao tác; người thao tác nói tên màn hình đang mở; mỗi lần chuyển cửa sổ khách ↔ nhân viên phải nói rõ "đang chuyển sang góc nhìn nhân viên/khách hàng".

## D. Câu hỏi dự kiến

| Câu hỏi | Trả lời ngắn |
|---|---|
| Thanh toán có thật không? | Chưa. Mô phỏng nội bộ; kết nối cổng thanh toán là bước sau. |
| Dữ liệu có thật không? | Không, toàn bộ là dữ liệu tổng hợp. |
| Vì sao tách hai website? | Khác đối tượng, quyền và tên miền; triển khai độc lập nhưng dùng chung dữ liệu. |
| Nhân viên Sales thường làm được gì? | Sales được phân công chỉ xem; thao tác ghi do Sales Admin. |
| Ghép đơn giúp gì? | Gom đơn nhỏ vào cùng đợt sản xuất để giảm chi phí; khách đổi thời gian chờ lấy chiết khấu. |

## E. Lưu ý kỹ thuật khi demo

- Không dùng đơn có phí thiết kế (migration `20261110170000` chưa áp dụng).
- Không đọc hoặc chiếu mật khẩu (nằm trong `.env`).
- Sau demo: đăng xuất cả hai tài khoản.
