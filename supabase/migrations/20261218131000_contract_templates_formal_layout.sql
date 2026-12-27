-- MFG-09 FR-006, owner request 2026-12-18: the four Active templates read like a formal Vietnamese contract.
-- Text source: docs/build/contract-templates/. The PDF renderer adds the national heading, parties, goods table and signatures.
-- Published versions are immutable, so each template gets a new version; generated contracts keep theirs.
do $migration$
declare
  r record; tid uuid;
begin
  for r in select * from (values
    ('Hợp đồng đặt may tiêu chuẩn', 2, $body$- Căn cứ Bộ luật Dân sự số 91/2015/QH13 và các văn bản sửa đổi, bổ sung, hướng dẫn thi hành;
- Căn cứ Luật Thương mại số 36/2005/QH11 và các văn bản sửa đổi, bổ sung, hướng dẫn thi hành;
- Căn cứ Luật Giao dịch điện tử số 20/2023/QH15 và các văn bản sửa đổi, bổ sung, hướng dẫn thi hành;
- Căn cứ đơn đặt may số {{order.id}} của Bên A trên hệ thống WeaveLink;
- Căn cứ nhu cầu của Bên A và khả năng đáp ứng của Bên B.

ĐIỀU 1. ĐỐI TƯỢNG HỢP ĐỒNG
1.1. Bên A đặt và Bên B nhận may sản phẩm {{product.name}} theo đơn đặt may số {{order.id}}. Bên B chuẩn bị toàn bộ nguyên phụ liệu.
1.2. Thiết kế đã được Bên A duyệt: {{order.design_version_id}}. Yêu cầu thiết kế nguồn (nếu có): {{order.source_design_request_id}}.
1.3. Mẫu vật đã được Bên A duyệt: {{order.approved_sample_id}}. Nếu đơn không may mẫu vật, hai bên dùng thiết kế đã duyệt để đối chiếu.
1.4. Tên hàng, số lượng theo từng size, đơn giá và thành tiền được ghi trong bảng sau:

ĐIỀU 2. TÀI LIỆU CỦA HỢP ĐỒNG
2.1. Các tài liệu sau là bộ phận không tách rời của hợp đồng:
a) Đơn đặt may số {{order.id}};
b) Thiết kế đã duyệt và mẫu vật đã duyệt (nếu có) nêu tại Điều 1;
c) Bảng size của sản phẩm tại thời điểm đặt hàng;
d) Văn bản sửa đổi, bổ sung được hai bên đồng ý (nếu có).
2.2. Nếu các tài liệu có nội dung khác nhau, hai bên ưu tiên áp dụng văn bản sửa đổi, bổ sung mới nhất, sau đó đến hợp đồng này, rồi đến các tài liệu còn lại.

ĐIỀU 3. CHẤT LƯỢNG VÀ QUY CÁCH SẢN PHẨM
3.1. Hàng giao phải là hàng mới, đúng sản phẩm, chất liệu, màu sắc, thiết kế, số lượng và mẫu vật đã duyệt (nếu có).
3.2. Hình in, hình thêu và logo phải đúng nội dung, vị trí và kích thước thể hiện trên thiết kế đã duyệt.
3.3. Sai số kích thước áp dụng theo dung sai ghi trên bảng size của sản phẩm.
3.4. Mọi thay đổi về thiết kế, chất liệu, số lượng hoặc giá phải được Bên A duyệt lại trước khi sản xuất.

ĐIỀU 4. GIÁ TRỊ HỢP ĐỒNG
4.1. Tiền hàng: {{order.merchandise_vnd}}. Phí dịch vụ thiết kế: {{order.design_fee_vnd}}. Phí vận chuyển: {{order.shipping_vnd}}. Giảm giá: {{order.discount_vnd}}. Thuế: {{order.tax_vnd}}. Phí áo mẫu, nếu có, được ghi trong bảng tại Điều 1.
4.2. Tổng giá trị hợp đồng: {{order.total_vnd}}.
4.3. Giá trị này không thay đổi trong suốt thời gian thực hiện hợp đồng, trừ khi hai bên có thỏa thuận khác bằng văn bản. Bên B không tự thu thêm khoản nào ngoài hợp đồng.

ĐIỀU 5. THANH TOÁN
5.1. Lần 1: sau khi ký hợp đồng, Bên A tạm ứng {{order.deposit_percent}} tổng giá trị hợp đồng, tương đương {{order.deposit_due_vnd}}. Khoản này được trừ vào tổng giá trị hợp đồng.
5.2. Lần 2: Bên A thanh toán phần còn lại là {{order.balance_due_rule}}.
5.3. Bên A thanh toán bằng đồng Việt Nam qua phương thức hiển thị trên trang đơn hàng. Khoản thanh toán được ghi nhận khi hệ thống xác nhận giao dịch thành công.
5.4. Bên B cung cấp hóa đơn, chứng từ cho Bên A theo quy định pháp luật.
5.5. Quá hạn thanh toán, Bên B gửi thông báo nhắc và không tính thêm phí chậm trả.

ĐIỀU 6. THỜI HẠN SẢN XUẤT
6.1. Bên B chỉ bắt đầu sản xuất sau khi hợp đồng được ký và tiền tạm ứng được xác nhận.
6.2. Phương án tiêu chuẩn: Bên B hoàn thành sản xuất trong 7 ngày lịch kể từ ngày tiền tạm ứng được xác nhận.
6.3. Phương án linh hoạt: thời hạn được ghi trong phần Điều khoản sản xuất linh hoạt, ngay sau bảng hàng hóa tại Điều 1. Nếu không có phần này, đơn áp dụng phương án tiêu chuẩn.
6.4. Thời gian vận chuyển được tính riêng, không nằm trong thời hạn sản xuất.

ĐIỀU 7. ĐÓNG GÓI VÀ GIAO NHẬN
7.1. Bên B đóng gói hàng theo cách phù hợp để bảo vệ sản phẩm trong quá trình vận chuyển và để Bên A kiểm đếm được theo size.
7.2. Địa điểm giao hàng: {{shipping_address}}.
7.3. Bên B bàn giao hàng cho đơn vị vận chuyển và cập nhật thông tin vận chuyển trên trang đơn hàng.
7.4. Khi nhận hàng, Bên A kiểm tra số lượng và tình trạng bên ngoài, sau đó xác nhận đã nhận hàng trên hệ thống.
7.5. Bên B chịu rủi ro mất mát, hư hỏng cho đến khi hàng được giao cho Bên A tại địa điểm giao hàng.

ĐIỀU 8. NGHIỆM THU VÀ XỬ LÝ HÀNG LỖI
8.1. Căn cứ nghiệm thu là hợp đồng này, thiết kế đã duyệt, mẫu vật đã duyệt (nếu có) và bảng size của sản phẩm.
8.2. Bên A thông báo hàng thiếu, sai hoặc lỗi trong 7 ngày làm việc kể từ ngày nhận hàng, kèm hình ảnh và số lượng.
8.3. Nếu lỗi do Bên B, Bên B sửa, may lại hoặc giao bù và chịu mọi chi phí, gồm cả phí vận chuyển. Hai bên thống nhất thời gian hoàn thành bằng văn bản.

ĐIỀU 9. QUYỀN VÀ NGHĨA VỤ CỦA BÊN A
9.1. Cung cấp đầy đủ, chính xác thông tin về thiết kế, số lượng, size và địa chỉ giao hàng.
9.2. Thanh toán đủ và đúng hạn theo Điều 5.
9.3. Nhận hàng, kiểm tra và xác nhận đã nhận hàng theo Điều 7 và Điều 8.
9.4. Được theo dõi tiến độ đơn trên hệ thống và được từ chối phần hàng không đúng thỏa thuận.
9.5. Người xác nhận hợp đồng cam kết có quyền đại diện Bên A để giao kết hợp đồng này.

ĐIỀU 10. QUYỀN VÀ NGHĨA VỤ CỦA BÊN B
10.1. Sản xuất đúng thiết kế, chất lượng, số lượng và thời hạn đã thỏa thuận.
10.2. Cập nhật tiến độ đơn và trả lời yêu cầu của Bên A.
10.3. Chịu trách nhiệm về phần việc do bên khác thực hiện cho mình.
10.4. Được nhận đủ tiền theo Điều 5 và được yêu cầu Bên A cung cấp thông tin cần thiết để thực hiện đơn.

ĐIỀU 11. THIẾT KẾ, LOGO VÀ BẢO MẬT
11.1. Bên A bảo đảm có quyền sử dụng logo, hình ảnh và nội dung đã cung cấp.
11.2. Bên B chỉ dùng các nội dung này để thực hiện đơn và không cung cấp sản phẩm mang logo của Bên A cho người khác khi chưa được Bên A đồng ý.
11.3. Mỗi bên giữ bí mật thông tin nhận được từ bên kia, trừ khi pháp luật yêu cầu cung cấp. Nghĩa vụ này vẫn áp dụng sau khi hợp đồng kết thúc.

ĐIỀU 12. GIAO HÀNG CHẬM VÀ TRÁCH NHIỆM DO VI PHẠM
12.1. Khi có nguy cơ giao chậm, Bên B báo sớm cho Bên A, kèm lý do và thời gian dự kiến mới.
12.2. Bên A có thể gia hạn. Nếu hết thời gian gia hạn mà Bên B vẫn chưa hoàn thành, Bên A có quyền chấm dứt hợp đồng, nhận lại tiền đã trả cho phần hàng chưa giao và yêu cầu bồi thường thiệt hại.
12.3. Bên vi phạm hợp đồng chịu trách nhiệm và bồi thường thiệt hại cho bên kia theo quy định pháp luật.

ĐIỀU 13. HỦY ĐƠN VÀ CHẤM DỨT HỢP ĐỒNG
13.1. Bên A được hủy đơn trước khi đơn chuyển sang sản xuất. Bên B hoàn 100% số tiền đã thanh toán về phương thức thanh toán ban đầu và không trừ phí hủy.
13.2. Khi đơn đã vào sản xuất, Bên A không thể hủy chỉ vì thay đổi nhu cầu. Quyền của Bên A khi Bên B vi phạm hợp đồng không bị ảnh hưởng.
13.3. Nếu Bên B không thể thực hiện đơn do lỗi của mình, Bên B hoàn lại tiền đã nhận cho phần chưa thực hiện và bồi thường thiệt hại theo pháp luật.
13.4. Hợp đồng cũng chấm dứt khi hai bên thỏa thuận bằng văn bản hoặc trong các trường hợp khác theo quy định pháp luật.

ĐIỀU 14. SỰ KIỆN BẤT KHẢ KHÁNG
14.1. Sự kiện bất khả kháng là sự kiện khách quan, không lường trước được và không thể khắc phục dù đã áp dụng mọi biện pháp cần thiết, ví dụ thiên tai, hỏa hoạn, dịch bệnh, chiến tranh hoặc quyết định của cơ quan nhà nước.
14.2. Bên gặp sự kiện này phải báo sớm cho bên kia và áp dụng biện pháp hợp lý để hạn chế thiệt hại.
14.3. Hai bên thống nhất lại thời gian thực hiện hoặc chấm dứt hợp đồng và hoàn lại tiền cho phần chưa thực hiện.

ĐIỀU 15. THÔNG BÁO, SỬA ĐỔI VÀ CHUYỂN GIAO
15.1. Thông báo giữa hai bên được gửi qua hệ thống WeaveLink hoặc theo địa chỉ, điện thoại ghi ở phần đầu hợp đồng. Bên thay đổi thông tin liên hệ phải báo cho bên kia.
15.2. Sửa đổi, bổ sung hợp đồng sau khi ký phải được hai bên đồng ý bằng văn bản.
15.3. Không bên nào được chuyển giao quyền, nghĩa vụ theo hợp đồng cho bên thứ ba khi chưa được bên kia đồng ý bằng văn bản.

ĐIỀU 16. LUẬT ÁP DỤNG VÀ GIẢI QUYẾT TRANH CHẤP
16.1. Hợp đồng áp dụng pháp luật Việt Nam.
16.2. Hai bên ưu tiên giải quyết tranh chấp bằng thương lượng. Nếu không đạt thỏa thuận, mỗi bên có quyền đưa vụ việc ra Tòa án có thẩm quyền tại Việt Nam.

ĐIỀU 17. ĐIỀU KHOẢN CHUNG
17.1. Hợp đồng có hiệu lực khi Bên A xác nhận đồng ý trên hệ thống và kết thúc khi hai bên hoàn thành việc giao hàng, thanh toán và xử lý hàng lỗi.
17.2. Việc xác nhận trên hệ thống không phải chữ ký số được chứng thực.
17.3. Nếu một điều khoản bị vô hiệu, các điều khoản còn lại vẫn có hiệu lực, trừ khi pháp luật quy định khác.
17.4. Hợp đồng được lập dưới dạng điện tử. Mỗi bên được xem, tải và giữ 01 bản có nội dung và giá trị như nhau.
17.5. Hai bên đã đọc, hiểu rõ và tự nguyện đồng ý với toàn bộ nội dung hợp đồng.$body$),
    ('Điều khoản đặt may cho khách cá nhân', 2, $body$- Căn cứ Bộ luật Dân sự số 91/2015/QH13 và các văn bản sửa đổi, bổ sung, hướng dẫn thi hành;
- Căn cứ Luật Bảo vệ quyền lợi người tiêu dùng số 19/2023/QH15 và các văn bản sửa đổi, bổ sung, hướng dẫn thi hành;
- Căn cứ Luật Giao dịch điện tử số 20/2023/QH15 và các văn bản sửa đổi, bổ sung, hướng dẫn thi hành;
- Căn cứ Luật Bảo vệ dữ liệu cá nhân số 91/2025/QH15 và các văn bản sửa đổi, bổ sung, hướng dẫn thi hành;
- Căn cứ đơn đặt may số {{order.id}} của Bên A trên hệ thống WeaveLink.

ĐIỀU 1. ĐỐI TƯỢNG HỢP ĐỒNG
1.1. Bên B may riêng cho Bên A sản phẩm {{product.name}} theo đơn đặt may số {{order.id}}. Sản phẩm được sản xuất tại Việt Nam. Bên B chuẩn bị toàn bộ nguyên phụ liệu.
1.2. Thiết kế đã được Bên A duyệt: {{order.design_version_id}}.
1.3. Mẫu vật đã được Bên A duyệt: {{order.approved_sample_id}}. Nếu Bên A chọn không may mẫu vật, hai bên dùng thiết kế đã duyệt để đối chiếu.
1.4. Tên hàng, số lượng theo từng size, đơn giá và thành tiền được ghi trong bảng sau:

ĐIỀU 2. CHẤT LƯỢNG SẢN PHẨM
2.1. Hàng giao phải là hàng mới, đúng chất liệu, màu sắc, thiết kế, số lượng và mẫu vật đã duyệt (nếu có).
2.2. Sai số kích thước áp dụng theo dung sai ghi trên bảng size của sản phẩm.
2.3. Mọi thay đổi về thiết kế, chất liệu, số lượng hoặc giá phải được Bên A duyệt lại trước khi sản xuất.

ĐIỀU 3. GIÁ TRỊ HỢP ĐỒNG
3.1. Tiền hàng: {{order.merchandise_vnd}}. Phí dịch vụ thiết kế: {{order.design_fee_vnd}}. Phí vận chuyển: {{order.shipping_vnd}}. Giảm giá: {{order.discount_vnd}}. Thuế: {{order.tax_vnd}}. Phí áo mẫu, nếu có, được ghi trong bảng tại Điều 1.
3.2. Tổng số tiền Bên A phải trả: {{order.total_vnd}}. Bên B không tự tăng giá hoặc thu thêm khoản nào sau khi Bên A xác nhận hợp đồng.

ĐIỀU 4. THANH TOÁN
4.1. Lần 1: sau khi xác nhận hợp đồng, Bên A tạm ứng {{order.deposit_percent}} tổng giá trị hợp đồng, tương đương {{order.deposit_due_vnd}}. Khoản này được trừ vào tổng số tiền phải trả.
4.2. Lần 2: Bên A thanh toán phần còn lại là {{order.balance_due_rule}}.
4.3. Bên A thanh toán bằng đồng Việt Nam qua phương thức hiển thị trên trang đơn hàng. Bên B cung cấp hóa đơn, chứng từ theo quy định pháp luật.
4.4. Quá hạn thanh toán, Bên B gửi thông báo nhắc và không tính thêm phí chậm trả.

ĐIỀU 5. SẢN XUẤT, ĐÓNG GÓI VÀ GIAO HÀNG
5.1. Bên B bắt đầu sản xuất sau khi Bên A xác nhận hợp đồng và tiền tạm ứng được xác nhận.
5.2. Phương án tiêu chuẩn: Bên B hoàn thành sản xuất trong 7 ngày lịch kể từ ngày tiền tạm ứng được xác nhận. Phương án linh hoạt: thời hạn được ghi trong phần Điều khoản sản xuất linh hoạt, ngay sau bảng hàng hóa tại Điều 1. Nếu không có phần này, đơn áp dụng phương án tiêu chuẩn. Thời gian vận chuyển được tính riêng.
5.3. Bên B đóng gói hàng theo cách phù hợp để bảo vệ sản phẩm trong quá trình vận chuyển.
5.4. Địa điểm giao hàng: {{shipping_address}}. Bên A nên kiểm tra số lượng và tình trạng hàng khi nhận.
5.5. Bên B chịu rủi ro mất mát, hư hỏng cho đến khi hàng được giao cho Bên A.
5.6. Nếu có nguy cơ giao chậm, Bên B báo sớm kèm thời gian dự kiến mới. Bên A có thể gia hạn. Nếu hết thời gian gia hạn mà Bên B vẫn chưa hoàn thành, Bên A có quyền chấm dứt hợp đồng, nhận lại tiền đã trả cho phần hàng chưa giao và yêu cầu bồi thường thiệt hại.

ĐIỀU 6. HÀNG LỖI VÀ ĐỔI TRẢ
6.1. Bên A nên báo hàng thiếu, sai hoặc lỗi trong 7 ngày làm việc kể từ ngày nhận hàng, kèm hình ảnh, để Bên B xử lý nhanh. Báo sau thời gian này không làm mất quyền của Bên A theo pháp luật.
6.2. Nếu lỗi do Bên B, Bên B sửa, may lại hoặc giao bù và chịu toàn bộ chi phí, gồm cả phí vận chuyển.
6.3. Do hàng được may riêng, Bên B không nhận đổi trả chỉ vì Bên A đổi ý sau khi sản xuất.

ĐIỀU 7. QUYỀN VÀ NGHĨA VỤ CỦA CÁC BÊN
7.1. Bên A cung cấp đúng thông tin về thiết kế, số lượng, size và địa chỉ giao hàng, thanh toán đúng hạn và nhận hàng theo thỏa thuận.
7.2. Bên A được cung cấp thông tin đầy đủ về sản phẩm và giá, theo dõi tiến độ đơn và từ chối phần hàng không đúng thỏa thuận.
7.3. Bên B sản xuất đúng thỏa thuận, cập nhật tiến độ, trả lời yêu cầu của Bên A và chịu trách nhiệm về phần việc do bên khác thực hiện cho mình.
7.4. Bên vi phạm hợp đồng chịu trách nhiệm và bồi thường thiệt hại theo quy định pháp luật.

ĐIỀU 8. HỦY ĐƠN VÀ CHẤM DỨT HỢP ĐỒNG
8.1. Bên A được hủy đơn trước khi đơn chuyển sang sản xuất. Bên B hoàn 100% số tiền đã thanh toán về phương thức thanh toán ban đầu và không trừ phí hủy.
8.2. Khi đơn đã vào sản xuất, Bên A không thể hủy chỉ vì đổi ý. Quyền chấm dứt hợp đồng, hoàn tiền và bồi thường theo pháp luật vẫn được giữ nguyên.
8.3. Nếu Bên B cung cấp thông tin bắt buộc không chính xác hoặc không đầy đủ, Bên A có quyền chấm dứt hợp đồng trong 30 ngày kể từ ngày giao kết mà không mất phí, trừ phần hàng đã sử dụng. Bên B hoàn tiền trong 30 ngày kể từ ngày Bên A thông báo chấm dứt.
8.4. Nếu Bên B không thể thực hiện đơn do lỗi của mình, Bên B hoàn lại tiền đã nhận cho phần chưa thực hiện và bồi thường thiệt hại theo pháp luật.

ĐIỀU 9. THIẾT KẾ VÀ DỮ LIỆU CÁ NHÂN
9.1. Bên A bảo đảm có quyền sử dụng hình ảnh và nội dung đã cung cấp để in hoặc thêu.
9.2. Bên B chỉ dùng thiết kế và dữ liệu cá nhân của Bên A để thực hiện đơn và các nghĩa vụ theo pháp luật.
9.3. Bên B bảo vệ dữ liệu cá nhân của Bên A. Bên A có quyền yêu cầu xem, sửa hoặc xóa dữ liệu theo quy định pháp luật.

ĐIỀU 10. SỰ KIỆN BẤT KHẢ KHÁNG
10.1. Sự kiện bất khả kháng là sự kiện khách quan, không lường trước được và không thể khắc phục dù đã áp dụng mọi biện pháp cần thiết.
10.2. Nếu sự kiện này làm chậm đơn, Bên B báo sớm để hai bên thống nhất thời gian mới hoặc chấm dứt hợp đồng. Khi chấm dứt, Bên B hoàn lại tiền cho phần chưa thực hiện.

ĐIỀU 11. KHIẾU NẠI VÀ GIẢI QUYẾT TRANH CHẤP
11.1. Bên A gửi khiếu nại qua điện thoại, địa chỉ của Bên B ghi ở phần đầu hợp đồng hoặc trang Liên hệ. Bên B tiếp nhận và tiến hành thương lượng trong 7 ngày làm việc.
11.2. Bên A có quyền chọn thương lượng, hòa giải, trọng tài hoặc Tòa án theo pháp luật Việt Nam.
11.3. Điều khoản có nhiều cách hiểu được giải thích theo hướng có lợi cho Bên A.

ĐIỀU 12. ĐIỀU KHOẢN CHUNG
12.1. Bên A được đọc toàn bộ hợp đồng, hỏi lại Bên B và tải bản PDF trước khi xác nhận.
12.2. Hợp đồng có hiệu lực khi Bên A xác nhận đồng ý trên hệ thống và kết thúc khi hai bên hoàn thành việc giao hàng, thanh toán và xử lý hàng lỗi. Việc xác nhận này không phải chữ ký số được chứng thực.
12.3. Bên B không đơn phương thay đổi hợp đồng sau khi Bên A xác nhận. Sửa đổi, bổ sung phải được hai bên đồng ý bằng văn bản.
12.4. Hợp đồng được lập dưới dạng điện tử. Mỗi bên được xem, tải và giữ 01 bản có nội dung và giá trị như nhau. Nếu Bên A mất bản hợp đồng, Bên B cung cấp bản sao trong 7 ngày làm việc kể từ khi nhận yêu cầu.$body$),
    ('Standard garment order contract (English)', 1, $body$- Pursuant to the Civil Code No. 91/2015/QH13 of Vietnam and the documents amending, supplementing and guiding it;
- Pursuant to the Commercial Law No. 36/2005/QH11 of Vietnam and the documents amending, supplementing and guiding it;
- Pursuant to the Law on Electronic Transactions No. 20/2023/QH15 of Vietnam and the documents amending, supplementing and guiding it;
- Pursuant to Party A's garment order No. {{order.id}} in the WeaveLink system;
- Based on Party A's needs and Party B's capacity.

ARTICLE 1. SUBJECT OF THE CONTRACT
1.1. Party A orders and Party B agrees to make {{product.name}} under garment order No. {{order.id}}. Party B supplies all materials and trims.
1.2. Design approved by Party A: {{order.design_version_id}}. Source design request, if any: {{order.source_design_request_id}}.
1.3. Physical sample approved by Party A: {{order.approved_sample_id}}. If the order has no physical sample, the approved design is the reference.
1.4. The product, quantity by size, unit price and amount are listed in the following table:

ARTICLE 2. CONTRACT DOCUMENTS
2.1. The following documents are an integral part of this contract:
a) Garment order No. {{order.id}};
b) The approved design and approved sample (if any) stated in Article 1;
c) The product size chart at the time of the order;
d) Amendments agreed by both parties (if any).
2.2. If these documents differ, the latest amendment prevails, then this contract, then the other documents.

ARTICLE 3. QUALITY AND SPECIFICATIONS
3.1. Delivered goods must be new and match the product, material, color, design, quantity and approved sample (if any).
3.2. Prints, embroidery and logos must match the content, position and size shown in the approved design.
3.3. Size variation follows the tolerance stated in the product size chart.
3.4. Any change to design, material, quantity or price needs Party A's approval again before production.

ARTICLE 4. CONTRACT VALUE
4.1. Merchandise: {{order.merchandise_vnd}}. Design service fee: {{order.design_fee_vnd}}. Shipping: {{order.shipping_vnd}}. Discount: {{order.discount_vnd}}. Tax: {{order.tax_vnd}}. Any sample fee is listed in the table in Article 1.
4.2. Total contract value: {{order.total_vnd}}.
4.3. This value stays fixed while the contract is performed, unless the parties agree otherwise in writing. Party B may not add charges outside this contract.

ARTICLE 5. PAYMENT
5.1. First payment: after signing, Party A pays an advance of {{order.deposit_percent}} of the total contract value, equal to {{order.deposit_due_vnd}}. The advance is deducted from the total contract value.
5.2. Second payment: Party A pays the balance of {{order.balance_due_rule}}.
5.3. Party A pays in Vietnamese dong using the payment method shown on the order page. A payment is recorded when the system confirms the transaction.
5.4. Party B provides invoices and supporting documents to Party A as required by law.
5.5. If payment is overdue, Party B sends a reminder and charges no late fee.

ARTICLE 6. PRODUCTION TIME
6.1. Party B starts production only after the contract is signed and the advance is verified.
6.2. Standard option: Party B completes production within 7 calendar days after the advance is verified.
6.3. Flexible option: the periods are stated in the section Flexible production terms, directly after the goods table in Article 1. If that section is absent, the standard option applies.
6.4. Shipping time is separate and not part of the production time.

ARTICLE 7. PACKAGING AND DELIVERY
7.1. Party B packs the goods in a way that protects them in transit and lets Party A count them by size.
7.2. Place of delivery: {{shipping_address}}.
7.3. Party B hands the goods to the carrier and posts the shipping information on the order page.
7.4. On delivery, Party A checks the quantity and outer condition of the goods, then confirms receipt in the system.
7.5. Party B bears the risk of loss or damage until the goods are delivered to Party A at the place of delivery.

ARTICLE 8. ACCEPTANCE AND DEFECTIVE GOODS
8.1. Goods are accepted against this contract, the approved design, the approved sample (if any) and the product size chart.
8.2. Party A reports missing, incorrect or defective goods within 7 working days after receipt, with photos and quantities.
8.3. If Party B is at fault, Party B repairs, remakes or replaces the goods at its own cost, including shipping. The parties agree on the completion time in writing.

ARTICLE 9. RIGHTS AND OBLIGATIONS OF PARTY A
9.1. Provide complete and accurate information on the design, quantities, sizes and delivery address.
9.2. Pay in full and on time under Article 5.
9.3. Receive and check the goods and confirm receipt under Articles 7 and 8.
9.4. Follow the order's progress in the system and refuse goods that do not match the agreement.
9.5. The person confirming the contract warrants that they are authorized to bind Party A.

ARTICLE 10. RIGHTS AND OBLIGATIONS OF PARTY B
10.1. Produce the goods to the agreed design, quality, quantity and schedule.
10.2. Update the order's progress and answer Party A's requests.
10.3. Be responsible for work others do on its behalf.
10.4. Receive full payment under Article 5 and ask Party A for the information needed to perform the order.

ARTICLE 11. DESIGNS, LOGOS AND CONFIDENTIALITY
11.1. Party A warrants that it has the right to use the logos, images and content it provides.
11.2. Party B uses this content only to fulfill the order and may not supply products bearing Party A's logo to others without Party A's consent.
11.3. Each party keeps the other party's information confidential, unless the law requires disclosure. This obligation continues after the contract ends.

ARTICLE 12. LATE DELIVERY AND LIABILITY FOR BREACH
12.1. If a delay is likely, Party B promptly tells Party A the reason and the new expected date.
12.2. Party A may grant more time. If Party B still has not finished by the end of that extension, Party A may terminate the contract, recover payments for undelivered goods and claim damages.
12.3. The party in breach is liable and compensates the other party's damage under the law.

ARTICLE 13. CANCELLATION AND TERMINATION
13.1. Party A may cancel before the order enters production. Party B refunds 100% of the amount paid to the original payment method, with no cancellation fee.
13.2. Once production has started, Party A may not cancel only because its needs have changed. Party A's rights if Party B breaches the contract are not affected.
13.3. If Party B cannot fulfill the order through its own fault, Party B refunds payments for the unperformed part and compensates damage under the law.
13.4. The contract also ends when the parties agree in writing or in other cases provided by law.

ARTICLE 14. FORCE MAJEURE
14.1. Force majeure is an objective event that could not be foreseen and cannot be remedied even though all necessary measures have been taken, such as natural disasters, fire, epidemics, war or decisions of state authorities.
14.2. The affected party promptly notifies the other and takes reasonable steps to limit the damage.
14.3. The parties agree on a new schedule, or terminate the contract with a refund for the unperformed part.

ARTICLE 15. NOTICES, AMENDMENTS AND ASSIGNMENT
15.1. Notices are sent through the WeaveLink system or to the address and phone number at the start of this contract. A party that changes its contact details tells the other party.
15.2. Changes after signing need both parties' written agreement.
15.3. Neither party may transfer its rights or obligations under this contract to a third party without the other party's written consent.

ARTICLE 16. GOVERNING LAW AND DISPUTES
16.1. Vietnamese law governs this contract.
16.2. The parties first try to settle disputes by negotiation. If they cannot agree, either party may bring the matter to a competent court in Vietnam.

ARTICLE 17. GENERAL PROVISIONS
17.1. The contract takes effect when Party A confirms acceptance in the system and ends when delivery, payment and the handling of defective goods are complete.
17.2. Confirmation in the system is not a certified digital signature.
17.3. If one provision is invalid, the others remain in effect, unless the law provides otherwise.
17.4. This contract is made in electronic form. Each party may view, download and keep 01 copy with the same content and validity.
17.5. Both parties have read, understood and voluntarily agreed to the whole contract.$body$),
    ('Garment order terms for individual customers (English)', 1, $body$- Pursuant to the Civil Code No. 91/2015/QH13 of Vietnam and the documents amending, supplementing and guiding it;
- Pursuant to the Law on Protection of Consumer Rights No. 19/2023/QH15 of Vietnam and the documents amending, supplementing and guiding it;
- Pursuant to the Law on Electronic Transactions No. 20/2023/QH15 of Vietnam and the documents amending, supplementing and guiding it;
- Pursuant to the Law on Personal Data Protection No. 91/2025/QH15 of Vietnam and the documents amending, supplementing and guiding it;
- Pursuant to Party A's garment order No. {{order.id}} in the WeaveLink system.

ARTICLE 1. SUBJECT OF THE CONTRACT
1.1. Party B custom-makes {{product.name}} for Party A under garment order No. {{order.id}}. The goods are made in Vietnam. Party B supplies all materials and trims.
1.2. Design approved by Party A: {{order.design_version_id}}.
1.3. Physical sample approved by Party A: {{order.approved_sample_id}}. If Party A chose no physical sample, the approved design is the reference.
1.4. The product, quantity by size, unit price and amount are listed in the following table:

ARTICLE 2. PRODUCT QUALITY
2.1. Delivered goods must be new and match the material, color, design, quantity and approved sample (if any).
2.2. Size variation follows the tolerance stated in the product size chart.
2.3. Any change to design, material, quantity or price needs Party A's approval again before production.

ARTICLE 3. CONTRACT VALUE
3.1. Merchandise: {{order.merchandise_vnd}}. Design service fee: {{order.design_fee_vnd}}. Shipping: {{order.shipping_vnd}}. Discount: {{order.discount_vnd}}. Tax: {{order.tax_vnd}}. Any sample fee is listed in the table in Article 1.
3.2. Total payable by Party A: {{order.total_vnd}}. Party B may not raise the price or add charges after Party A confirms the contract.

ARTICLE 4. PAYMENT
4.1. First payment: after confirming the contract, Party A pays an advance of {{order.deposit_percent}} of the total contract value, equal to {{order.deposit_due_vnd}}. The advance is deducted from the total payable.
4.2. Second payment: Party A pays the balance of {{order.balance_due_rule}}.
4.3. Party A pays in Vietnamese dong using the payment method shown on the order page. Party B provides invoices and supporting documents as required by law.
4.4. If payment is overdue, Party B sends a reminder and charges no late fee.

ARTICLE 5. PRODUCTION, PACKAGING AND DELIVERY
5.1. Party B starts production after Party A confirms the contract and the advance is verified.
5.2. Standard option: Party B completes production within 7 calendar days after the advance is verified. Flexible option: the periods are stated in the section Flexible production terms, directly after the goods table in Article 1. If that section is absent, the standard option applies. Shipping time is separate.
5.3. Party B packs the goods in a way that protects them in transit.
5.4. Place of delivery: {{shipping_address}}. Party A should check the quantity and condition of the goods on delivery.
5.5. Party B bears the risk of loss or damage until the goods are delivered to Party A.
5.6. If a delay is likely, Party B promptly gives the new expected date. Party A may grant more time. If Party B still has not finished by the end of that extension, Party A may terminate the contract, recover payments for undelivered goods and claim damages.

ARTICLE 6. DEFECTS, EXCHANGES AND RETURNS
6.1. Party A should report missing, incorrect or defective goods within 7 working days after receipt, with photos, so Party B can act quickly. Reporting later does not remove Party A's legal rights.
6.2. If Party B is at fault, Party B repairs, remakes or replaces the goods and pays all costs, including shipping.
6.3. Because the goods are custom-made, Party B does not accept exchanges or returns only because Party A changes their mind after production.

ARTICLE 7. RIGHTS AND OBLIGATIONS OF THE PARTIES
7.1. Party A provides accurate information on the design, quantities, sizes and delivery address, pays on time and receives the goods as agreed.
7.2. Party A is entitled to complete information on the product and price, may follow the order's progress and may refuse goods that do not match the agreement.
7.3. Party B produces the goods as agreed, updates the progress, answers Party A's requests and is responsible for work others do on its behalf.
7.4. The party in breach is liable and compensates damage under the law.

ARTICLE 8. CANCELLATION AND TERMINATION
8.1. Party A may cancel before the order enters production. Party B refunds 100% of the amount paid to the original payment method, with no cancellation fee.
8.2. Once production has started, Party A may not cancel only because they change their mind. All legal rights to terminate, receive a refund and claim damages remain.
8.3. If Party B gives inaccurate or incomplete mandatory information, Party A may terminate within 30 days after the contract is made, free of charge except for goods already used. Party B refunds Party A within 30 days after the termination notice.
8.4. If Party B cannot fulfill the order through its own fault, Party B refunds payments for the unperformed part and compensates damage under the law.

ARTICLE 9. DESIGNS AND PERSONAL DATA
9.1. Party A warrants that they have the right to use the images and content provided for printing or embroidery.
9.2. Party B uses Party A's designs and personal data only to fulfill the order and its legal obligations.
9.3. Party B protects Party A's personal data. Party A may ask to view, correct or delete it as the law provides.

ARTICLE 10. FORCE MAJEURE
10.1. Force majeure is an objective event that could not be foreseen and cannot be remedied even though all necessary measures have been taken.
10.2. If such an event delays the order, Party B promptly notifies Party A so the parties can agree on a new date or terminate the contract. On termination, Party B refunds payments for the unperformed part.

ARTICLE 11. COMPLAINTS AND DISPUTES
11.1. Party A may send complaints by phone, to Party B's address at the start of this contract or through the Contact page. Party B receives the complaint and starts negotiation within 7 working days.
11.2. Party A may choose negotiation, mediation, arbitration or court under Vietnamese law.
11.3. A term with more than one meaning is interpreted in Party A's favor.

ARTICLE 12. GENERAL PROVISIONS
12.1. Party A may read the whole contract, ask Party B questions and download the PDF before confirming.
12.2. The contract takes effect when Party A confirms acceptance in the system and ends when delivery, payment and the handling of defective goods are complete. This confirmation is not a certified digital signature.
12.3. Party B may not change the contract unilaterally after Party A confirms. Changes need both parties' written agreement.
12.4. This contract is made in electronic form. Each party may view, download and keep 01 copy with the same content and validity. If Party A loses their copy, Party B provides another within 7 working days after the request.$body$)
  ) as t(name, from_version, body) loop
    -- Stops if someone edited the template meanwhile, instead of publishing over their text.
    select template_id into strict tid from app_private.contract_templates where name = r.name and status = 'Active' and latest_version = r.from_version and active_version = r.from_version for update;
    insert into app_private.contract_template_versions (template_id, version, name, body) values (tid, r.from_version + 1, r.name, r.body);
    update app_private.contract_templates set latest_version = r.from_version + 1, active_version = r.from_version + 1, version = version + 1, published_at = now(), updated_at = now() where template_id = tid;
  end loop;
end
$migration$;
