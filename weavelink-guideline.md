# Hướng dẫn sử dụng WeaveLink

WeaveLink có hai website. Khách hàng dùng Storefront để chọn sản phẩm, thiết kế và theo dõi đơn. Nhân viên dùng Staff CRM để xử lý yêu cầu, vận hành đơn và quản trị theo vai trò.

## Tài khoản demo

| Website | Vai trò | Email | Mật khẩu |
| --- | --- | --- | --- |
| Storefront | Customer | customer@dony.com | Weavelink123 |
| Staff CRM | Sales | sales@dony.com | Weavelink123 |
| Staff CRM | Sales Admin | sales-admin@dony.com | Weavelink123 |
| Staff CRM | System Admin | system-admin@dony.com | Weavelink123 |

Dùng cửa sổ riêng hoặc đăng xuất qua menu tài khoản trước khi chuyển vai trò. Dùng dữ liệu giả lập khi nhập thông tin khách hàng, giao hàng hoặc tải ảnh thiết kế. Giữ file này trong nhóm thực hiện demo vì có thông tin đăng nhập.

## Chuẩn bị trước khi demo

- Mở một hồ sơ trình duyệt cho Customer và hồ sơ khác cho Staff. Nếu một người trình diễn cả ba vai trò Staff, đăng xuất từ menu ảnh đại diện trước khi chuyển vai trò, hoặc dùng ba hồ sơ trình duyệt riêng.
- Chuẩn bị một logo mẫu, thông tin giao hàng giả lập và tên dễ tìm, ví dụ “Áo polo demo Group B”. Ghi lại tên thiết kế, tên yêu cầu và mã đơn khi chúng xuất hiện.
- Các nút dưới đây dùng tên tiếng Anh trên giao diện. Thao tác được hiển thị tùy vai trò, người được phân công và trạng thái hiện tại của bản ghi.

## Storefront

[Đăng nhập Storefront](https://weavelink-storefront.vercel.app/login)

### 1. Tìm sản phẩm và kiểm tra điều kiện đặt hàng

1. Đăng nhập bằng tài khoản **Customer**, rồi mở [Catalog](https://weavelink-storefront.vercel.app/catalog).
2. Tìm theo tên hoặc lọc theo nhóm sản phẩm. Chọn một mẫu như áo polo hoặc áo thun để xem trang chi tiết.
3. Xem hình ảnh, chất liệu, màu, bảng cỡ, số lượng đặt tối thiểu và các bậc giá. Khi tính ngân sách, dùng mức giá ứng với số lượng và chất liệu dự kiến. Đối chiếu tổng tiền cuối ở bước báo giá vì có thể có phí in, dịch vụ thiết kế, giao hàng hoặc chiết khấu.

### 2. Tự thiết kế và xem lại bản đã lưu

1. Từ trang sản phẩm, mở công cụ thiết kế. Chọn chất liệu và màu, tải logo hoặc hình in, rồi chọn mặt cần đặt hình.
2. Kéo và chỉnh kích thước hình trong vùng in. Mở **Mockups** để kiểm tra bố cục và độ dễ đọc của logo trên sản phẩm. Một số mẫu và màu có thêm góc xem 360°.
3. Đặt tên dễ nhận biết và lưu. Mở [My designs](https://weavelink-storefront.vercel.app/designs) để tìm thiết kế trong **Saved**. Mở chi tiết để xem hoặc tiếp tục chỉnh. Khi làm lại thiết kế cho đơn mới, kiểm tra phiên bản đang được chọn.

### 3. Gửi yêu cầu hỗ trợ thiết kế

1. Trên trang sản phẩm, bấm **Request design service**. Chọn loại hỗ trợ được cung cấp cho tài khoản và mô tả mục đích, màu sắc, logo, vị trí in và các yêu cầu cần trao đổi.
2. Đính kèm ảnh tham khảo nếu có, kiểm tra nội dung rồi gửi. Ghi lại tên yêu cầu để Sales Admin tìm thấy trên Staff.
3. Vào **My designs → Requested**, mở yêu cầu và xem trạng thái, phản hồi hoặc bản thiết kế được gửi lại. Khi có bản để duyệt, kiểm tra đúng phiên bản trước khi phản hồi.

### 4. Đặt hàng và xử lý các bước chờ Customer

1. Vào **My designs**, mở thiết kế đủ điều kiện và chọn thao tác đặt hàng. Nhập số lượng theo từng cỡ và kiểm tra tổng số lượng đạt mức tối thiểu.
2. Điền thông tin bên mua, người nhận và địa chỉ giao hàng. Chọn phương án sản xuất được cung cấp. Nếu có phương án linh hoạt, đọc điều khoản về chiết khấu và thời gian chờ trước khi chọn.
3. Ở **Order Summary**, đối chiếu phiên bản thiết kế, số lượng, địa chỉ, phí và tổng tiền. Bấm **Submit order**, rồi ghi lại mã đơn trên trang chi tiết.
4. Vào [My orders](https://weavelink-storefront.vercel.app/orders) và tìm theo mã đơn. Khi Staff gửi bản thiết kế số hoặc cập nhật vòng mẫu vật lý, mở đúng bản đang chờ để duyệt hoặc gửi phản hồi theo tùy chọn trên màn hình.
5. Khi hợp đồng được phát hành, đọc hợp đồng và kiểm tra thông tin bên mua, số tiền và điều khoản trước khi ký. Khi đơn chờ đặt cọc, mở màn hình **Payment**, đối chiếu khoản đến hạn và dùng thao tác mô phỏng. Màn hình có thể cung cấp **Simulate success** sau khi tạo giao dịch demo.
6. Theo dõi trạng thái sản xuất và giao hàng trong chi tiết đơn. Khi có thao tác **Confirm delivery**, kiểm tra thông tin giao hàng trước khi xác nhận. Nếu đơn còn số dư, mở màn hình thanh toán phần còn lại và xem lại trạng thái giao dịch sau khi mô phỏng. Luồng thanh toán dùng dữ liệu bài môn học.

## Staff CRM

[Đăng nhập Staff CRM](https://weavelink-staff.vercel.app/staff/login)

### Sales

1. Vào **My sales pipeline**, tìm cơ hội đã được giao và mở chi tiết. Kiểm tra tên tổ chức, yêu cầu và các thiết kế liên quan trước khi cập nhật.
2. Vào **Design workspace** để tìm bản thiết kế đang xử lý. Mở đúng bản ghi, thực hiện công việc được giao và kiểm tra phiên bản trước khi gửi qua bước tiếp theo nếu có.
3. Vào **Orders**, tìm mã đơn để xem tiến độ, thông tin đơn và thao tác được phép. Nếu không thấy bản ghi, kiểm tra bộ lọc và nhờ Sales Admin đối chiếu người phụ trách.

### Sales Admin

| Menu | Cách thao tác |
| --- | --- |
| **Sales pipeline** | Tìm và mở cơ hội, xem thông tin khách hàng và các bản ghi liên quan, rồi phân công khi có thao tác tương ứng. |
| **Design requests** | Tìm yêu cầu theo tên hoặc trạng thái. Mở chi tiết, kiểm tra brief và ảnh tham khảo, rồi xử lý hoặc phân công theo thao tác đang có. |
| **Orders** | Tìm theo mã đơn, kiểm tra thiết kế, mẫu, giao hàng và trạng thái. Chỉ thực hiện bước mà đơn đang chờ. Mở khu vực lập kế hoạch sản xuất từ **Orders** để xem các đơn cần lập kế hoạch và thông tin tiến độ. |
| **Contracts** | Mở hợp đồng liên quan và đối chiếu mã đơn, nội dung, tổng tiền và trạng thái. Kiểm tra bản hợp đồng trước khi phát hành nếu thao tác khả dụng. |
| **Payments** | Tìm giao dịch liên quan đến mã đơn. Đối chiếu loại khoản thu, số tiền, kết quả và lần thử giao dịch với màn hình khách hàng. |
| **Products** | Lọc theo trạng thái, mở sản phẩm và xem chất liệu, màu, cỡ, bậc giá và hình ảnh. Khi demo xuất bản, dùng sản phẩm mẫu và kiểm tra catalog sau khi xuất bản. |
| **Analytics** | Chọn **Overview** để xem số liệu tổng hợp hoặc **Journey** để xem các giai đoạn và thời gian chờ. Chọn khoảng ngày và bộ lọc rồi bấm **Apply**. Dùng **Clear filters** để đặt lại bộ lọc của tab đang mở. |

### System Admin

1. Vào **Staff accounts**. Tìm theo tên hoặc email, lọc theo vai trò và trạng thái. Mở bản ghi để kiểm tra các vai trò đang được cấp. **Add employee** mở biểu mẫu mời nhân viên. Khi chỉ trình diễn giao diện, xem và thoát biểu mẫu trước bước gửi lời mời.
2. Vào **Customer accounts**. Tìm theo email và lọc theo trạng thái để xem danh sách tài khoản khách hàng và mốc đăng ký, xác minh nếu có.
3. Vào **Configuration** để xem các mục cấu hình như phí giao hàng và thông tin tích hợp khả dụng. Với demo chỉ đọc, giữ nguyên cấu hình.
4. Vào **System logs**, chọn khoảng ngày rồi lọc theo mức độ, hành động hoặc kết quả. Khi cần tra cứu một bản ghi cụ thể, dùng **Target ID** hoặc **Buyer org ID** nếu có mã phù hợp.

## Kịch bản trình diễn giữa hai website

| Bước | Ai thao tác | Thao tác và kết quả cần thấy |
| --- | --- | --- |
| 1 | Customer | Chọn sản phẩm, tạo thiết kế và kiểm tra bản đã lưu trong **My designs → Saved**. |
| 2 | Customer | Gửi một yêu cầu hỗ trợ thiết kế và ghi tên yêu cầu. Tìm lại trong **My designs → Requested**. |
| 3 | Sales Admin | Mở **Design requests**, tìm đúng yêu cầu và kiểm tra nội dung từ Customer. Nếu có thao tác phân công, giao cho Sales và đối chiếu người phụ trách. |
| 4 | Sales | Mở cơ hội hoặc thiết kế được giao từ **My sales pipeline** hoặc **Design workspace**. Nếu đã có phản hồi cho Customer, mở lại yêu cầu ở Storefront để đối chiếu. |
| 5 | Customer | Từ thiết kế đã đủ điều kiện, tạo đơn, kiểm tra báo giá và ghi mã đơn vừa tạo. |
| 6 | Sales Admin | Mở **Orders**, tìm cùng mã đơn và đối chiếu thiết kế, số lượng, tổng tiền và trạng thái với Customer. |
| 7 | Customer và Sales Admin | Để trình diễn hợp đồng hoặc thanh toán trong thời gian ngắn, chọn sẵn một đơn demo đã ở đúng trạng thái. Sau khi mô phỏng thanh toán, đối chiếu kết quả giữa **My orders** và **Payments**. |
| 8 | System Admin | Mở **Staff accounts**, tìm các tài khoản Staff demo và đối chiếu vai trò. Mở **System logs** để trình diễn bộ lọc theo ngày và hành động. |

## Khi cần kiểm tra lại

| Tình huống | Cách kiểm tra |
| --- | --- |
| Đăng nhập xong thấy sai menu | Kiểm tra đúng website và email đang dùng. Đăng xuất rồi đăng nhập lại hoặc chuyển sang hồ sơ trình duyệt của vai trò cần dùng. |
| Không tìm thấy đơn, cơ hội hoặc yêu cầu | Xóa bộ lọc, tìm bằng mã hoặc tên đầy đủ. Với Sales, kiểm tra bản ghi đã được giao cho tài khoản đang đăng nhập. |
| Chưa thấy nút duyệt, ký hoặc thanh toán | Mở chi tiết, đọc trạng thái và kiểm tra bước đang chờ Customer hay Staff. Làm mới trang sau khi bên kia hoàn thành bước của họ. |
| Báo giá không còn hiệu lực | Quay lại thông tin đơn, kiểm tra cấu hình và số lượng rồi lấy báo giá mới trước khi gửi. |
| Báo cáo không có số liệu | Kiểm tra khoảng ngày và bộ lọc, rồi bấm **Apply**. Nếu cần về mặc định, bấm **Clear filters**. |
