# Hướng dẫn sử dụng WeaveLink

**Nhóm B · DBIZ3 · Hướng dẫn chấm bài Final**

WeaveLink hỗ trợ đặt may theo yêu cầu tại Dony. Khách chọn mẫu áo, vật liệu và hình in trên Storefront. Nhân viên tiếp nhận yêu cầu, báo giá, theo dõi sản xuất và quản lý hồ sơ trên Staff CRM.

- [Storefront](https://weavelink-storefront.vercel.app/) · [Đăng nhập Customer](https://weavelink-storefront.vercel.app/login)
- [Staff CRM](https://weavelink-staff.vercel.app/) · [Đăng nhập Staff](https://weavelink-staff.vercel.app/staff/login)
- [Video demo](video.md) · [Cài đặt và hồ sơ nộp bài](../README.md)

## Tài khoản demo

Dùng các tài khoản dưới đây để chấm bài. Mỗi vai trò nên mở trong một hồ sơ trình duyệt riêng hoặc đăng xuất trước khi đổi tài khoản. Dùng dữ liệu và ảnh tổng hợp khi tạo hồ sơ mới.

| Website | Vai trò | Email | Mật khẩu |
| --- | --- | --- | --- |
| Storefront | Customer | customer@dony.com | Weavelink123 |
| Staff CRM | Sales | sales@dony.com | Weavelink123 |
| Staff CRM | Sales Admin | sales-admin@dony.com | Weavelink123 |
| Staff CRM | System Admin | system-admin@dony.com | Weavelink123 |

## Storefront · Customer

1. **Chọn sản phẩm.** Mở [Catalog](https://weavelink-storefront.vercel.app/catalog), lọc theo kiểu áo hoặc nhu cầu in, rồi mở chi tiết để xem chất liệu, màu, kích cỡ, phương pháp in và giá theo số lượng. Có thể dùng Dony AI để tìm hoặc so sánh lựa chọn khi dịch vụ đang bật.
2. **Tự thiết kế.** Chọn **Customize**, thêm logo hoặc chữ, chọn mặt in và chỉnh vị trí trong vùng cho phép. Kiểm tra phần hình bị che khi kéo qua vùng cấm in. Dùng **Mockups** để xem Flat/3D theo mẫu áo. Các công cụ xử lý ảnh, xuất PDF duyệt và thử áo phụ thuộc mẫu và cấu hình của bản đang chạy. Bấm **Save**, rồi mở lại từ [My designs](https://weavelink-storefront.vercel.app/designs) hoặc dùng **Save & order**.
3. **Hoặc yêu cầu Dony thiết kế.** Tạo yêu cầu, điền thông tin liên hệ và mô tả nhu cầu. Trao đổi với Sales qua điện thoại hoặc Zalo theo thông tin đã cung cấp. Mở lại yêu cầu để kiểm tra phí nếu có và xem thiết kế cuối do Staff đăng trước khi đặt hàng.
4. **Tạo đơn hoặc xin báo giá.** Chọn số lượng theo size, điền thông tin người mua và giao hàng, rồi kiểm tra giá, phí và file in tại trang tổng kết. Nếu số lượng cần báo giá riêng, gửi yêu cầu và theo dõi tại [My Quote Requests](https://weavelink-storefront.vercel.app/quote-requests). Với đơn có phương án ghép, đọc điều kiện đang hiển thị trước khi chọn.
5. **Xử lý bước chờ.** Trong [My orders](https://weavelink-storefront.vercel.app/orders), mở đúng mã đơn và làm theo hành động đang hiện. Khi đơn cần mẫu, theo dõi thông báo giao mẫu và xác nhận khi phù hợp. Nếu mẫu chưa đạt, liên hệ Dony để trao đổi. Khi hợp đồng sẵn sàng, dùng nút xem hoặc tải PDF, kiểm tra thông tin rồi ký theo các bước trên màn hình. Dùng nút mô phỏng để thử cọc hoặc thanh toán số dư. Sau khi nhận hàng, cập nhật xác nhận theo luồng hiển thị.
6. **Theo dõi và đặt lại.** Xem tiến độ, thông báo và giao dịch gắn với đơn. Nếu chọn hủy, đọc phí và các bước xác nhận đang hiển thị. Từ đơn đã hoàn tất hoặc My designs, dùng chức năng đặt lại khi thiết kế còn đủ điều kiện.

**Catalog: lọc và chọn mẫu áo**

![Trang Catalog với bộ lọc và danh sách mẫu áo](spec/screens/img/S14-01-product-catalog.png)

**Công cụ thiết kế: đặt logo, đo vị trí, vùng cấm in màu đỏ**

![Công cụ thiết kế với logo mẫu trên áo polo](spec/screens/img/S20-01-design-tool.png)

**Chi tiết đơn: tiến độ, giao hàng và lịch thanh toán**

![Trang chi tiết đơn hàng demo đã hoàn tất](images/guide/order-detail.jpg)

## Staff CRM

| Vai trò | Thao tác đề xuất |
| --- | --- |
| **Sales** | Mở **Sales Pipeline** và chọn hồ sơ đã được phân công. Xem thông tin khách, yêu cầu thiết kế, báo giá, đơn và lịch sử hoạt động trong trang hồ sơ. Cập nhật những mục vai trò được phép. Dùng **Design Workspace** để chuẩn bị file và bàn giao thiết kế đã thống nhất. |
| **Sales Admin** | Mở **Sales Pipeline** ở dạng Board hoặc List. Phân công lead, mở trang hồ sơ và kiểm tra các tab Design service, Quotation, Order, Contract and payment và Production and delivery. Tạo báo giá, xử lý mẫu và hợp đồng, kiểm tra thanh toán và cập nhật tiến độ theo quyền. Xem **Production Planning** để theo dõi đợt sản xuất, **Products** để quản lý danh mục và **Analytics** để xem Overview, Journey, xuất báo cáo hoặc mở trợ lý phân tích. |
| **System Admin** | Dùng **Staff Accounts** để quản lý tài khoản nhân viên, **Customer Accounts** để tra cứu tài khoản khách, **Configuration** để xem cấu hình được triển khai và **System Logs** để lọc nhật ký theo quyền. |

**Production Planning: các đợt sản xuất theo trạng thái**

![Bảng đợt sản xuất của Sales Admin](images/guide/production-planning.png)

**Analytics: doanh thu, tiền thu và đơn trong kỳ**

![Trang Analytics Overview của Sales Admin](spec/screens/img/S47-01-analytics.png)

## Kịch bản chấm nhanh

1. **Customer:** chọn một sản phẩm, tạo thiết kế với logo tổng hợp, xem mockup, lưu và tạo đơn hoặc gửi yêu cầu báo giá.
2. **Sales Admin:** tìm đúng hồ sơ trên Pipeline, phân công Sales và mở các tab liên quan. **Sales:** mở lại hồ sơ bằng tài khoản được phân công và kiểm tra phạm vi truy cập.
3. **Customer và Sales Admin:** dùng một đơn demo đã ở bước phù hợp để minh họa xác nhận mẫu, xem hợp đồng, mô phỏng thanh toán và cập nhật giao hàng. Một số bước chỉ xuất hiện sau khi trạng thái trước đã hoàn tất.
4. **Sales Admin:** mở Analytics, chọn kỳ và bấm **Apply**. Dùng bộ dữ liệu demo để đối chiếu chỉ số với hồ sơ đơn. Dùng trợ lý phân tích nếu cấu hình và hạn mức cho phép.

Bản môn học dùng thanh toán mô phỏng. Thông báo trong ứng dụng theo trạng thái đơn. Email xác thực, xác nhận đặt đơn và xác nhận giao hàng phụ thuộc cấu hình của môi trường. Các tính năng AI phụ thuộc workflow đang bật và hạn mức chung. [Báo cáo kiểm thử](testing/test_report.md) ghi kết quả, môi trường và các ca còn mở.
