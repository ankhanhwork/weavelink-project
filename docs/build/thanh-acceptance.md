# Nghiệm thu tích hợp của Thành · 21/11/2026

Nhánh `dev-thanh-analytics-acceptance`, nền `dev@cb0f4cd`. Kết quả mới dùng localhost và project lớp học đã xác minh. “Đã đạt” áp dụng cho đúng ca ghi trong dòng. Mốc của thành viên khác là bằng chứng lịch sử. Cần có người kiểm tra chéo và kết quả trên bản tích hợp trước khi ký nghiệm thu cả nhóm.

## Tình huống của Thành

| Ca | Trạng thái | Bằng chứng và phần còn mở |
| --- | --- | --- |
| S47 · đơn hoàn tất tháng 11 | Đã đạt | PostgreSQL chạy biểu thức của ứng dụng với hai đơn synthetic. Đơn tạo 30/10 hoàn tất đúng 00:00 ngày 01/11 GMT+7 có trong bảng hoàn tất. Đơn tạo 02/11 hoàn tất đúng 00:00 ngày 01/12 chỉ có trong tập đơn tạo tháng 11. |
| S47 · đối chiếu tiền và đơn | Đã đạt | Localhost Sales Admin, 59 đơn tạo, 30 đơn hủy trong tập đơn tạo, 1 khách có đơn đầu tiên, doanh thu 8.170.000, thực thu 47.030.000, phí thiết kế 0 VND. Test BR-001 dùng hợp đồng 2.000 có 300 phí thiết kế và giữ doanh thu ở 2.000. |
| S47 → S37 → S47 | Đã đạt | Edge 1440 và 360px. Chọn bước thứ hai, mở một đơn rồi Back. URL giữ nguyên mã báo cáo và bước, nút tương ứng vẫn được chọn. Chiều rộng tài liệu bằng chiều rộng viewport ở cả hai tab. |
| S47 · hàng chờ | Đã đạt | 59 đơn, 57 đủ điều kiện, 2 thiếu bằng chứng ở chế độ as-of. Test phân biệt sự kiện gửi mẫu, chuẩn bị mẫu và hợp đồng sẵn sàng ký. Thiếu sự kiện hoặc lịch sử vòng sửa thể hiện rõ trên bảng. |
| S47 · chuyển tab | Đã đạt | Edge localhost với dữ liệu mô phỏng. Overview và Journey chọn hai sản phẩm và hai ngày bắt đầu khác nhau. Chuyển qua lại nhiều lần khôi phục bộ lọc đã Apply và lựa chọn đang chỉnh của từng tab. |
| S47 · CSV/XLSX, AI trả lời ngoài kỳ và quyền tải | Đã đạt | Trên cùng result_id, đối chiếu tổng CSV doanh thu, số dòng XLSX đơn tạo, mã báo cáo và watermark trong sheet Context. Câu hỏi ngoài kỳ trả đúng mã và cutoff tại ứng dụng, 0 lần gọi model. Worker localhost trả file sau khi đưa vào hàng đợi. Link tải trả 401 khi không có phiên và khi dùng lại cookie đã đăng xuất. Test tự động bao phủ tài khoản đổi vai trò (403), phiên khác, link sửa hạn và file hết hạn (410), report hết hạn và nguồn bị thiếu. |
| S47 · thời gian chờ hợp đồng và nhận hàng tự động | Đã đạt | Test có mẫu duyệt ngày 3, hợp đồng tạo ngày 5 và tạo lại ngày 8. Báo cáo ngày 10 vẫn ghi 7 ngày trong PendingContract. Nếu chỉ có sự kiện tạo hợp đồng, biết bên cần ký nhưng thời gian vào trạng thái vẫn chưa xác định. Sự kiện ReceiptAutoConfirmed của scheduler được tính vào mốc nhận hàng và có thể mở kỳ chờ thanh toán số dư. |
| S47 · hoàn tiền ngoài kỳ | Đã đạt | Ca hồi quy BR-001 đối chiếu biên cuối kỳ loại trừ, thời điểm chốt và khoản thanh toán trùng. Những khoản hoàn này không làm mất số liệu kỳ đang xem. |
| S47 · cách áp dụng bộ lọc | Đã đạt | Chỉnh từng bộ lọc chờ Apply. Trên Edge localhost với dữ liệu mô phỏng, Clear filters gửi ngay một yêu cầu theo kỳ mặc định 30 ngày trên Overview và Journey. Lỗi 503 giữ bản báo cáo đang xem; bấm Clear filters lần nữa thành công tạo bản mới. |
| S47 · AI nhà cung cấp | Đã đạt | Một câu hỏi doanh thu qua Staff localhost và workflow MFG-11 đã publish trả answered, đúng result_id và trích đúng doanh thu 8.170.000 VND. Chủ dự án xác nhận còn đủ hạn mức, chi phí thực tế chưa biết. |
| S47 · xử lý export ngoài localhost | Chưa kiểm chứng | Next.js chạy tác vụ bằng after() sau POST. Cần xác nhận job hoàn tất và được xử lý lại sau gián đoạn trên môi trường triển khai dự kiến. Chưa mở Preview. |
| S49/S50 · lưu cấu hình và audit | Chưa kiểm chứng | Theo yêu cầu của chủ dự án, bỏ qua đăng nhập và lưu bằng System Admin trong đợt này. Mốc 11/11 có lưu theo version, sai mật khẩu 401, stale version 409, giá trị điện thoại ở Storefront và audit theo tên khóa. Còn xác nhận lại cả địa chỉ, phí gợi ý và audit trên bản hiện tại. |
| S50 · bộ lọc nhật ký theo đối tượng và tổ chức | Chưa kiểm chứng | Đã thêm trường UUID trên S50, kiểm tra tham số tại API và lọc chính xác tại DB trước đếm/phân trang. Log cũ chỉ có tên tổ chức thiếu bằng chứng ID. Test HTTP đạt; chưa đăng nhập System Admin để nghiệm thu giao diện. |
| S49 · phí vận chuyển chỉnh được | Chưa kiểm chứng | Migration trên project lớp học giữ mức đang dùng 30.000 VND. Giao dịch SQL thử mức 0 đã rollback; số tiền đơn cũ giữ nguyên. Customer demo tạo báo giá rồi đặt đơn qua localhost, phí 30.000 VND và tổng tiền khớp. Long còn đối chiếu độc lập ca thay giá qua S49 giữa hai đơn; đơn đã có báo giá giữ phí trên báo giá. |
| S49 · email thông báo sản xuất | Đang chờ quyết định | S49 đã quy định địa chỉ Dony tùy chọn và mặc định gửi cho Sales Admin đang hoạt động. Chủ dự án còn hoãn gửi email. Khi kích hoạt, Thành phụ trách cấu hình, Long cung cấp sự kiện sản xuất, Khánh đối chiếu việc gửi thông báo. |
| S49 · tham chiếu thông tin kết nối | Chưa kiểm chứng | Đã thêm tham chiếu môi trường theo từng provider, có thể thay hoặc gỡ sau xác thực lại. Giao diện đọc trạng thái đã gắn, audit ghi tên khóa. Ca SQL rollback xác nhận tên tham chiếu không lọt vào dữ liệu trả về. Chưa thử lưu bằng System Admin; gửi email tiếp tục hoãn và thanh toán vẫn mô phỏng. |
| Full-system · backup/restore | Đang chờ quyết định | Chủ dự án chọn ngân sách cho lưu log liên tục, bản sao tệp và môi trường phục hồi cô lập. Kế hoạch hiện ghi thiếu PITR. Quyền MCP hiện tại xác nhận project nhưng chưa cho biết chính sách backup đang trả phí. Truy vấn pg_cron không thấy job đang bật có tên chứa backup/restore. Chưa xác minh được lịch của nhà cung cấp. |

### Điều kiện đóng backup/restore

Theo MFG-12 BR-002–004, chạy lúc 02:00 giờ Việt Nam, giữ 7 bản ngày và 4 bản tuần, mã hóa DB và tệp kèm manifest, checksum, schema và chuỗi log. Bản backup DB của Supabase chỉ chứa metadata Storage. [Supabase Database Backups](https://supabase.com/docs/guides/platform/backups)

Diễn tập trên đích cô lập bằng dữ liệu synthetic. Ghi watermark và số lượng, tổng tiền, checksum tệp trước phục hồi. Xác thực lại, tạo bản trước bảo trì, lấy một khóa duy nhất và chứng minh lần phục hồi đồng thời bị từ chối. Giữ payment journal ngoài snapshot, đưa callback phát sinh vào hàng đợi, replay đến watermark đã commit và xử lý lặp một lần theo mã sự kiện. Đối chiếu DB, tệp, thanh toán, audit, thu hồi session và làm mới báo cáo trước khi mở ghi. Ca log bị đứt hoặc tệp hỏng phải giữ hệ thống ở trạng thái an toàn. Cần lưu biên bản kết quả và người đối chiếu. Chưa diễn tập.

## Theo từng màn hình

Mỗi dòng đánh giá việc nghiệm thu trên phiên bản tích hợp hiện tại. Vai trò lấy từ screen spec. Cột bàn giao dùng phân công mới của nhóm. Dấu — là màn hình chưa được giao trong bảng mới. Hồ sơ lịch sử gồm [kế hoạch kiểm thử trước đây](working-plan.md), [nghiệm thu Tester 1](tester1-acceptance.md) và [build log của các thành viên](build-log.md). Bằng chứng cũ không thay cho kiểm tra lại khi giao diện đã đổi.

| Screen | Bàn giao hiện tại | Vai trò trong spec | Trạng thái | Desktop / 360px và tình huống cần đối chiếu |
| --- | --- | --- | --- | --- |
| [S01](../spec/screens/S01-home-page.md) | — | Guest and all authenticated roles | Chưa kiểm chứng | Nội dung Home và điều hướng Catalog. Cần xác nhận lại hai kích thước. |
| [S02](../spec/screens/S02-about-dony.md) | — | Guest and authenticated users | Chưa kiểm chứng | Thông tin doanh nghiệp. Cần xác nhận lại hai kích thước. |
| [S03](../spec/screens/S03-contact.md) | — | Guest and authenticated users | Chưa kiểm chứng | Liên hệ và đường dẫn yêu cầu thiết kế. Cần xác nhận lại hai kích thước. |
| [S04](../spec/screens/S04-customer-sign-up.md) | — | Guest | Chưa kiểm chứng | Đăng ký và xác minh. Cần xác nhận lại hai kích thước. |
| [S05](../spec/screens/S05-customer-login.md) | — | Guest / Customer | Chưa kiểm chứng | Đăng nhập Customer và quay về trang trước. Cần xác nhận lại hai kích thước. |
| [S06](../spec/screens/S06-customer-forgot-password.md) | — | Guest | Chưa kiểm chứng | Yêu cầu khôi phục. Cần xác nhận lại hai kích thước. |
| [S07](../spec/screens/S07-customer-reset-password.md) | — | Guest with single-use token | Chưa kiểm chứng | Mã khôi phục hết hạn và dùng lại. Cần xác nhận lại hai kích thước. |
| [S08](../spec/screens/S08-staff-login.md) | Khánh | Invited Dony employee / active StaffAccount | Chưa kiểm chứng | Đăng nhập đúng miền và vai trò Staff. Cần xác nhận lại hai kích thước. |
| [S09](../spec/screens/S09-staff-forgot-password.md) | Khánh | Guest / Dony employee | Chưa kiểm chứng | Khôi phục Staff. Cần xác nhận lại hai kích thước. |
| [S10](../spec/screens/S10-staff-reset-password.md) | Khánh | Dony employee with single-use staff token | Chưa kiểm chứng | Đặt lại mật khẩu Staff. Cần xác nhận lại hai kích thước. |
| [S11](../spec/screens/S11-profile.md) | Khánh | Member | Chưa kiểm chứng | Quyền chủ sở hữu hồ sơ. Cần xác nhận lại hai kích thước. |
| [S12](../spec/screens/S12-change-password.md) | Khánh | Member | Chưa kiểm chứng | Đổi mật khẩu và thu hồi phiên. Cần xác nhận lại hai kích thước. |
| [S13](../spec/screens/S13-notifications.md) | Khánh | Authenticated user | Chưa kiểm chứng | Thông báo chỉ cho đúng người nhận. Cần xác nhận lại hai kích thước. |
| [S14](../spec/screens/S14-product-catalog.md) | — | Guest/Member | Chưa kiểm chứng | Áp dụng bộ lọc và mở đúng mẫu. Cần xác nhận lại hai kích thước. |
| [S15](../spec/screens/S15-product-detail.md) | — | Guest and authenticated user | Chưa kiểm chứng | Chuyển vật liệu sang thiết kế. Cần xác nhận lại hai kích thước. |
| [S16](../spec/screens/S16-admin-products.md) | Khánh | Sales Admin | Chưa kiểm chứng | Danh sách sản phẩm và bộ lọc. Cần xác nhận lại hai kích thước. |
| [S17](../spec/screens/S17-product-create.md) | Khánh | Sales Admin | Chưa kiểm chứng | Lưu sản phẩm hợp lệ. Cần xác nhận lại hai kích thước. |
| [S18](../spec/screens/S18-product-edit.md) | Khánh | Sales Admin | Chưa kiểm chứng | Sửa với version cũ. Cần xác nhận lại hai kích thước. |
| [S19](../spec/screens/S19-product-design-rules.md) | Khánh | Sales Admin | Chưa kiểm chứng | Lưu quy tắc và vùng in. Cần xác nhận lại hai kích thước. |
| [S20](../spec/screens/S20-design-tool.md) | — | Customer owner | Chưa kiểm chứng | Lưu và mở lại đúng phiên bản. Cần xác nhận lại hai kích thước. |
| [S21](../spec/screens/S21-remove-background.md) | — | Customer owner | Chưa kiểm chứng | Tách nền và kiểm tra quyền ảnh. Cần xác nhận lại hai kích thước. |
| [S22](../spec/screens/S22-product-mockups.md) | — | Customer owner | Chưa kiểm chứng | Kiểm tra góc mockup. Cần xác nhận lại hai kích thước. |
| [S23](../spec/screens/S23-virtual-try-on.md) | — | Customer owner | Chưa kiểm chứng | Consent và quota try-on. Cần xác nhận lại hai kích thước. |
| [S24](../spec/screens/S24-design-service-request.md) | Quốc Anh (phần nối) | Customer owner | Chưa kiểm chứng | Gửi yêu cầu dịch vụ. Cần xác nhận lại hai kích thước. |
| [S25](../spec/screens/S25-design-gallery.md) | — | Customer owner | Chưa kiểm chứng | Thư viện và quyền bản thiết kế. Cần xác nhận lại hai kích thước. |
| [S26](../spec/screens/S26-design-request-detail.md) | Quốc Anh (phần nối) | Customer owner | Chưa kiểm chứng | Phản hồi, duyệt và phí thiết kế. Cần xác nhận lại hai kích thước. |
| [S27](../spec/screens/S27-admin-sales-pipeline.md) | Quốc Anh | Sales Admin | Chưa kiểm chứng | Pipeline của Sales Admin. Cần xác nhận lại hai kích thước. |
| [S28](../spec/screens/S28-sales-pipeline.md) | Quốc Anh | Sales | Chưa kiểm chứng | Sales chỉ xem việc được giao. Cần xác nhận lại hai kích thước. |
| [S29](../spec/screens/S29-staff-design-workspace.md) | Quốc Anh | Lead owner (Sales) / Sales Admin | Chưa kiểm chứng | Chia sẻ phiên bản với Customer. Cần xác nhận lại hai kích thước. |
| [S30](../spec/screens/S30-create-order.md) | — | Customer owner | Chưa kiểm chứng | Tạo đơn từ đúng phiên bản. Cần xác nhận lại hai kích thước. |
| [S31](../spec/screens/S31-production-option.md) | — | Customer owner | Chưa kiểm chứng | Chọn phương án sản xuất. Cần xác nhận lại hai kích thước. |
| [S32](../spec/screens/S32-production-terms.md) | — | Guest/Customer | Chưa kiểm chứng | Điều khoản báo giá đã chốt. Cần xác nhận lại hai kích thước. |
| [S33](../spec/screens/S33-order-summary.md) | — | Customer owner | Chưa kiểm chứng | Tóm tắt và phí chỉ tính một lần. Cần xác nhận lại hai kích thước. |
| [S34](../spec/screens/S34-customer-orders.md) | — | Customer owner | Chưa kiểm chứng | Danh sách và bộ lọc trạng thái. Cần xác nhận lại hai kích thước. |
| [S35](../spec/screens/S35-customer-order-detail.md) | — | Customer owner | Chưa kiểm chứng | Duyệt mẫu và sửa mẫu. Cần xác nhận lại hai kích thước. |
| [S36](../spec/screens/S36-staff-orders.md) | Long | Sales Admin / Assigned Sales | Chưa kiểm chứng | Bộ lọc đơn của Staff. Cần xác nhận lại hai kích thước. |
| [S37](../spec/screens/S37-staff-order-detail.md) | Long | Sales Admin / Assigned Sales | Chưa kiểm chứng | Mở đúng đơn từ dashboard. Cần xác nhận lại hai kích thước. |
| [S38](../spec/screens/S38-customer-contract.md) | — | Customer owner | Chưa kiểm chứng | Ký đúng bản hợp đồng. Cần xác nhận lại hai kích thước. |
| [S39](../spec/screens/S39-admin-contract.md) | Long | Sales Admin | Chưa kiểm chứng | Thay bản hợp đồng chưa ký. Cần xác nhận lại hai kích thước. |
| [S40](../spec/screens/S40-order-payment.md) | — | Customer owner | Chưa kiểm chứng | Đặt cọc và thanh toán còn lại. Cần xác nhận lại hai kích thước. |
| [S41](../spec/screens/S41-payment-transactions.md) | Long | Sales Admin | Chưa kiểm chứng | Đối chiếu danh sách giao dịch. Cần xác nhận lại hai kích thước. |
| [S42](../spec/screens/S42-payment-transaction-detail.md) | Long | Sales Admin | Chưa kiểm chứng | Chi tiết giao dịch và hoàn tiền. Cần xác nhận lại hai kích thước. |
| [S43](../spec/screens/S43-contract-templates.md) | Long | Sales Admin | Chưa kiểm chứng | Tìm bản mẫu hợp đồng. Cần xác nhận lại hai kích thước. |
| [S44](../spec/screens/S44-contract-template-create.md) | Long | Sales Admin | Chưa kiểm chứng | Tạo mẫu. Cần xác nhận lại hai kích thước. |
| [S45](../spec/screens/S45-contract-template-edit.md) | Long | Sales Admin | Chưa kiểm chứng | Sửa mẫu đã có version. Cần xác nhận lại hai kích thước. |
| [S46](../spec/screens/S46-production-planning.md) | Long | Sales Admin | Chưa kiểm chứng | Công suất và quyền bắt đầu sản xuất. Cần xác nhận lại hai kích thước. |
| [S47](../spec/screens/S47-analytics.md) | Thành | Sales Admin | Đã đạt | Bảng hoàn tất và khôi phục bước Journey. 1440 và 360px đạt cho luồng Overview/Journey. |
| [S48](../spec/screens/S48-staff-accounts.md) | Khánh | System Admin | Chưa kiểm chứng | Quản trị tài khoản và thu hồi phiên. Bỏ qua System Admin theo yêu cầu. |
| [S49](../spec/screens/S49-system-configuration.md) | Thành | System Admin | Chưa kiểm chứng | Cấu hình thực dùng và xác thực lại. Bỏ qua System Admin theo yêu cầu. |
| [S50](../spec/screens/S50-system-logs.md) | Thành | System Admin | Chưa kiểm chứng | Lọc audit và mở đúng đối tượng. Bỏ qua System Admin theo yêu cầu. |


## Bằng chứng nhóm cần bổ sung để ký chung

Ngày 21/11, kiểm tra UX trên Edge localhost ở 1440×900 và 360×900. Với Sales Admin, cả Overview và Journey vừa chiều rộng trang. Escape đóng bảng AI và trả focus về nút mở ở cả hai kích thước. Trên điện thoại, focus nằm trong bảng AI khi bảng mở. Với dữ liệu mô phỏng, ở cả hai kích thước đã thao tác checkbox cấu hình, thử lại sau lỗi tải nhật ký và mở chi tiết sự kiện. Quyền và luồng lưu bằng phiên System Admin thực tế vẫn chưa kiểm chứng trong đợt này.

| Hành trình liên quan đến Thành | Bàn giao cần có | Trạng thái |
| --- | --- | --- |
| Lead → yêu cầu thiết kế → phiên bản duyệt và phí | Quốc Anh cung cấp mã yêu cầu/phiên bản synthetic; Long xác nhận phí trên hợp đồng; Thành đối chiếu phần phí trong doanh thu S47. | Chưa kiểm chứng |
| Duyệt mẫu → hợp đồng → thanh toán → hoàn tất hoặc hoàn tiền | Long cung cấp mã đơn, mốc tạo/hoàn tất và các giao dịch được chấp nhận; Thành đối chiếu cùng kỳ, cùng đơn và cùng mã báo cáo. | Chưa kiểm chứng |
| Staff → công việc theo quyền → báo cáo hoặc cấu hình | Khánh bàn giao vai trò và điều hướng S08–S13/S48; Thành đối chiếu phiên, quyền xem và quyền tải S47. Ca trực tiếp System Admin tiếp tục được bỏ qua. | Chưa kiểm chứng |
| Tổng hợp ký nghiệm thu | Thành ghép bằng chứng của Quốc Anh, Long và Khánh với kết quả S47/S49/S50 trên cùng bản tích hợp, ghi riêng desktop và 360px. | Chưa kiểm chứng |

Bằng chứng bàn giao cần ghi screen, tình huống, commit, vai trò, dữ liệu synthetic, kỳ vọng, thực tế, kích thước desktop/360px và người kiểm tra chéo. Khi có sai khác, ghi mã lỗi và kết quả chạy lại trước khi đổi trạng thái.

## Thành kiểm tra chéo đơn và tiền của Long · 27/11/2026

Nền `dev@a090093`, nhánh `dev-thanh-order-crosscheck`, gồm bản sửa cột chiết khấu. Thành dùng Customer của đơn và Sales Admin trên hai app localhost. Các dòng dưới đây bổ sung cho ma trận ngày 21/11.

| Ngày Việt Nam | Đơn hoàn tất | Doanh thu VND | Thực thu ròng VND | Mã Overview đã đối chiếu |
| --- | --- | ---: | ---: | --- |
| 09/11/2026 | 0 | 0 | 0 | `2e79ca1c-013f-4709-a031-6c930f9042e1` |
| 10/11/2026 | SO-2026-0022, SO-2026-0029 | 3.560.000 | 40.640.000 | `4e39c067-bc3f-4dfb-854f-d10daf6bdaec` |
| 11/11/2026 | SO-2026-0053 | 2.830.000 | 4.610.000 | `186033ec-fbf7-4706-80f3-0a6c6e51f390` |

Mỗi báo cáo lấy từ 00:00 đến trước 00:00 hôm sau (UTC+7). Tổng hợp đồng trong bảng hoàn tất và tổng giao dịch theo ngày quyết toán đã đối chiếu riêng với PostgreSQL. Tiền cọc của đơn đang xử lý có thể vào thực thu trước ngày ghi nhận doanh thu.

| Phạm vi | Kết quả kiểm tra |
| --- | --- |
| S36/S37/S39/S41/S42 | Tìm đúng SO-2026-0022. Customer và Sales Admin cùng thấy Completed, hợp đồng đã ký 1.780.000 VND. Chi tiết ba lần thử khớp danh sách giao dịch. Cọc lỗi 890.000, cọc thành công 890.000 và số dư thành công 890.000 cho thực thu 1.780.000 VND. |
| Đơn Complex SO-2026-0034 | Yêu cầu `3bb209ca-bd1c-4f94-9abf-8400d42139a0` và hợp đồng `ac4a12b5-7e9e-40d8-98a1-8192a686ecfc` cùng có phí 300.000 VND. Đơn thật của bộ dữ liệu lớp ở AwaitingDeposit, đã duyệt mẫu, đã ký, tổng 2.080.000 VND. Trong giao dịch thử dùng handler Customer/Sales Admin, cọc lỗi rồi thử lại thành công làm thực thu tăng 1.040.000 VND, doanh thu tăng 0. Sau sản xuất, giao hàng, xác nhận nhận và thanh toán số dư, doanh thu và thực thu mỗi chỉ số tăng tổng cộng 2.080.000 VND, trong đó phí thiết kế ghi nhận 300.000 VND. Sau rollback đã truy vấn lại thấy AwaitingDeposit và 0 lần thanh toán. |
| S43–S46 | Handler Sales Admin tạo mẫu nháp v1, lưu v2, tìm lại v2 và trả 409 khi lưu từ phiên bản cũ. Dữ liệu thử đã rollback. S46 trả InProduction và ưu đãi 250.000 VND cho SO-2026-0012. |
| S47 và file xuất | Đã sửa cột discount từng ghi 0 cho đơn ghép. Báo cáo 10/11 khớp đơn gốc 44/44 dòng, gồm 8 đơn có chiết khấu. CSV `c45f1f3a-3d01-40e0-97c8-ab9b9e7d5eaa` có 44 dòng. SO-2026-0012 có tiền hàng 15.500.000, trừ 250.000, cộng vận chuyển 30.000, tổng 15.280.000 VND. Bấm Apply để tạo bản có cột đã sửa khi xem lại kỳ cũ. |
| Giao diện và lỗi | Edge localhost ở 1440px và 360px mở từ bảng hoàn tất S47 sang đúng SO-2026-0022 tại S37. Overview vừa chiều rộng ở cả hai. API báo cáo khi chưa đăng nhập trả 401, bộ lọc trạng thái sai ở S36 và kỳ đảo ngày ở S47 trả 422. |

Phần tiền và kỳ báo cáo của Thành đã đối chiếu trên nền này. Vẫn cần bàn giao request/phiên bản của Quốc Anh, xác nhận của Long về đổi phí S49 giữa hai đơn và ca công suất chung S19 → S46 với Khánh. Khánh còn đối chiếu điều hướng theo quyền. Các điều kiện restore cô lập, worker trên môi trường triển khai và email sản xuất ở phần vận hành vẫn mở.
