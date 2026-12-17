-- MFG-09 FR-006: full B2B and B2C clauses (version 2) plus Vietnamese–English templates.
-- Sources of the text: docs/build/contract-templates/. Earlier versions and generated contracts are unchanged.
-- A bilingual body holds both languages, so the limit rises from 8000 to 16000 characters.
alter table app_private.contract_template_versions drop constraint contract_template_versions_body_check;
alter table app_private.contract_template_versions add constraint contract_template_versions_body_check check (char_length(body) between 1 and 16000);

do $migration$
declare
  b2b uuid; b2c uuid;
  b2b_bi uuid := md5('contract-template:business:vi-en')::uuid;
  b2c_bi uuid := md5('contract-template:individual:vi-en')::uuid;
  part_a text := '

PHẦN A. BẢN TIẾNG VIỆT

';
  part_b text := '

PART B. ENGLISH VERSION

';
  b2b_vi text := $body$Căn cứ Bộ luật Dân sự số 91/2015/QH13 và Luật Thương mại số 36/2005/QH11, hai bên thỏa thuận đặt may theo đơn {{order.id}}.

ĐIỀU 1. CÁC BÊN
1.1. Bên A (bên đặt may): {{buyer.legal_name}}, mã số thuế {{buyer.tax_id}}. Người xác nhận hợp đồng: {{customer.full_name}}. Địa chỉ và điện thoại được ghi tại phần Các bên và giao hàng.
1.2. Bên B (bên nhận may): DONY Garment Manufacturing Co., Ltd. Địa chỉ: C2/1F Quách Điêu, Vĩnh Lộc A, Bình Chánh, TP. Hồ Chí Minh. Điện thoại: 090 189 3234.
1.3. Người xác nhận cam kết có quyền đại diện Bên A để giao kết hợp đồng này.

ĐIỀU 2. SẢN PHẨM
2.1. Bên B may cho Bên A sản phẩm {{product.name}}. Số lượng từng size được ghi tại phần Sản phẩm và giá trị.
2.2. Thiết kế đã duyệt: {{order.design_version_id}}. Yêu cầu thiết kế nguồn (nếu có): {{order.source_design_request_id}}.
2.3. Mẫu vật đã duyệt: {{order.approved_sample_id}}. Nếu đơn không làm mẫu vật, hai bên dùng thiết kế đã duyệt để đối chiếu.
2.4. Bên B chuẩn bị nguyên phụ liệu.

ĐIỀU 3. CHẤT LƯỢNG
3.1. Hàng giao phải là hàng mới, đúng sản phẩm, chất liệu, thiết kế, số lượng và mẫu vật đã duyệt (nếu có).
3.2. Sai số kích thước áp dụng theo dung sai ghi trên bảng size của sản phẩm.
3.3. Mọi thay đổi về thiết kế, chất liệu, số lượng hoặc giá phải được Bên A duyệt lại trước khi sản xuất.

ĐIỀU 4. GIÁ TRỊ HỢP ĐỒNG
4.1. Tiền hàng: {{order.merchandise_vnd}}. Phí dịch vụ thiết kế: {{order.design_fee_vnd}}. Vận chuyển: {{order.shipping_vnd}}. Giảm giá: {{order.discount_vnd}}. Thuế: {{order.tax_vnd}}. Phí áo mẫu, nếu có, được ghi tại phần Sản phẩm và giá trị.
4.2. Tổng giá trị hợp đồng: {{order.total_vnd}}. Bên B không tự thu thêm khoản nào ngoài hợp đồng.

ĐIỀU 5. THANH TOÁN
5.1. Sau khi ký hợp đồng, Bên A tạm ứng {{order.deposit_percent}}, tương đương {{order.deposit_due_vnd}}. Khoản này được trừ vào tổng giá trị hợp đồng.
5.2. Phần còn lại: {{order.balance_due_rule}}.
5.3. Bên A thanh toán bằng đồng Việt Nam qua phương thức hiển thị trên trang đơn hàng.
5.4. Quá hạn thanh toán, Bên B gửi thông báo nhắc và không tính thêm phí chậm trả.

ĐIỀU 6. SẢN XUẤT VÀ GIAO HÀNG
6.1. Bên B chỉ bắt đầu sản xuất sau khi hợp đồng được ký và tiền tạm ứng được xác nhận.
6.2. Phương án tiêu chuẩn: sản xuất trong 7 ngày lịch kể từ khi tiền tạm ứng được xác nhận. Phương án linh hoạt: áp dụng thời hạn tại phần Điều khoản sản xuất. Thời gian vận chuyển được tính riêng.
6.3. Địa chỉ giao hàng: {{shipping_address}}.
6.4. Bên A kiểm tra số lượng và tình trạng hàng khi nhận, rồi xác nhận đã nhận hàng trên hệ thống.
6.5. Bên B chịu rủi ro mất mát, hư hỏng cho đến khi giao hàng cho Bên A.

ĐIỀU 7. GIAO HÀNG CHẬM
7.1. Khi có nguy cơ chậm, Bên B báo sớm cho Bên A, kèm lý do và thời gian dự kiến mới.
7.2. Bên A có thể gia hạn. Nếu hết thời gian gia hạn mà Bên B vẫn chưa hoàn thành, Bên A có quyền chấm dứt hợp đồng, nhận lại tiền đã trả cho phần hàng chưa giao và yêu cầu bồi thường thiệt hại.

ĐIỀU 8. XỬ LÝ HÀNG LỖI
8.1. Bên A thông báo hàng thiếu, sai hoặc lỗi trong 7 ngày làm việc kể từ khi nhận hàng, kèm ảnh và số lượng.
8.2. Nếu lỗi do Bên B, Bên B sửa, may lại hoặc giao bù và chịu chi phí, gồm cả phí vận chuyển. Hai bên thống nhất thời gian hoàn thành bằng văn bản.

ĐIỀU 9. THIẾT KẾ, LOGO VÀ BẢO MẬT
9.1. Bên A bảo đảm có quyền sử dụng logo, hình ảnh và nội dung đã cung cấp.
9.2. Bên B chỉ dùng các nội dung này để thực hiện đơn hàng và không cung cấp sản phẩm mang logo của Bên A cho người khác khi chưa được Bên A đồng ý.
9.3. Mỗi bên giữ bí mật thông tin nhận được từ bên kia, trừ khi pháp luật yêu cầu cung cấp.

ĐIỀU 10. HỦY ĐƠN VÀ CHẤM DỨT
10.1. Bên A được hủy đơn trước khi đơn chuyển sang sản xuất. Bên B hoàn 100% số tiền đã thanh toán về phương thức thanh toán ban đầu và không trừ phí hủy.
10.2. Khi đơn đã vào sản xuất, Bên A không thể hủy chỉ vì thay đổi nhu cầu. Quyền của Bên A khi Bên B vi phạm hợp đồng không bị ảnh hưởng.
10.3. Nếu Bên B không thể thực hiện đơn do lỗi của mình, Bên B hoàn lại tiền đã nhận cho phần chưa thực hiện và bồi thường thiệt hại theo pháp luật.

ĐIỀU 11. VI PHẠM VÀ BẤT KHẢ KHÁNG
11.1. Bên vi phạm chịu trách nhiệm và bồi thường thiệt hại theo quy định pháp luật.
11.2. Sự kiện bất khả kháng là sự kiện khách quan, không lường trước được và không thể khắc phục dù đã áp dụng mọi biện pháp cần thiết.
11.3. Bên gặp sự kiện này phải báo sớm cho bên kia. Hai bên thống nhất lại thời gian thực hiện hoặc chấm dứt hợp đồng và hoàn lại tiền cho phần chưa thực hiện.

ĐIỀU 12. GIẢI QUYẾT TRANH CHẤP
Hợp đồng áp dụng pháp luật Việt Nam. Hai bên ưu tiên thương lượng. Nếu không đạt thỏa thuận, mỗi bên có quyền đưa vụ việc ra Tòa án có thẩm quyền tại Việt Nam.

ĐIỀU 13. HIỆU LỰC
13.1. Hợp đồng có hiệu lực khi Bên A xác nhận đồng ý trên hệ thống và kết thúc khi hai bên hoàn thành việc giao hàng, thanh toán và xử lý hàng lỗi.
13.2. Việc xác nhận trên hệ thống không phải chữ ký số được chứng thực. Hai bên được xem và tải bản hợp đồng đã xác nhận.
13.3. Sửa đổi sau khi ký phải được hai bên đồng ý bằng văn bản.$body$;
  b2c_vi text := $body$Căn cứ Bộ luật Dân sự số 91/2015/QH13 và Luật Bảo vệ quyền lợi người tiêu dùng số 19/2023/QH15, hai bên thỏa thuận đặt may theo đơn {{order.id}}.

ĐIỀU 1. CÁC BÊN
1.1. Khách hàng: {{buyer.legal_name}}. Người xác nhận: {{customer.full_name}}. Địa chỉ và điện thoại được ghi tại phần Các bên và giao hàng.
1.2. Bên nhận may: DONY Garment Manufacturing Co., Ltd. (gọi là Dony). Địa chỉ: C2/1F Quách Điêu, Vĩnh Lộc A, Bình Chánh, TP. Hồ Chí Minh. Điện thoại: 090 189 3234.

ĐIỀU 2. SẢN PHẨM
2.1. Dony may riêng cho khách sản phẩm {{product.name}} theo thiết kế {{order.design_version_id}}, sản xuất tại Việt Nam. Số lượng từng size được ghi tại phần Sản phẩm và giá trị.
2.2. Mẫu vật đã duyệt: {{order.approved_sample_id}}. Nếu khách chọn không làm mẫu vật, hai bên dùng thiết kế đã duyệt để đối chiếu.
2.3. Hàng giao phải mới, đúng chất liệu, thiết kế, số lượng và mẫu vật đã duyệt (nếu có). Sai số kích thước áp dụng theo dung sai ghi trên bảng size của sản phẩm.

ĐIỀU 3. GIÁ
3.1. Tiền hàng: {{order.merchandise_vnd}}. Phí dịch vụ thiết kế: {{order.design_fee_vnd}}. Vận chuyển: {{order.shipping_vnd}}. Giảm giá: {{order.discount_vnd}}. Thuế: {{order.tax_vnd}}. Phí áo mẫu, nếu có, được ghi tại phần Sản phẩm và giá trị.
3.2. Tổng số tiền khách trả: {{order.total_vnd}}. Dony không tự tăng giá hoặc thu thêm khoản nào sau khi khách xác nhận.

ĐIỀU 4. THANH TOÁN
4.1. Sau khi xác nhận điều khoản, khách tạm ứng {{order.deposit_percent}}, tương đương {{order.deposit_due_vnd}}. Khoản này được trừ vào tổng số tiền phải trả.
4.2. Phần còn lại: {{order.balance_due_rule}}.
4.3. Khách thanh toán bằng đồng Việt Nam qua phương thức hiển thị trên trang đơn hàng.
4.4. Quá hạn thanh toán, Dony gửi thông báo nhắc và không tính thêm phí chậm trả.

ĐIỀU 5. SẢN XUẤT VÀ GIAO HÀNG
5.1. Dony bắt đầu sản xuất sau khi khách xác nhận điều khoản và tiền tạm ứng được xác nhận.
5.2. Phương án tiêu chuẩn: sản xuất trong 7 ngày lịch kể từ khi tiền tạm ứng được xác nhận. Phương án linh hoạt: áp dụng thời hạn tại phần Điều khoản sản xuất. Thời gian vận chuyển được tính riêng.
5.3. Địa chỉ giao hàng: {{shipping_address}}. Khách nên kiểm tra số lượng và tình trạng hàng khi nhận.
5.4. Dony chịu rủi ro mất mát, hư hỏng cho đến khi giao hàng cho khách.
5.5. Nếu có nguy cơ giao chậm, Dony báo sớm kèm thời gian dự kiến mới. Khách có thể gia hạn. Nếu hết thời gian gia hạn mà Dony vẫn chưa hoàn thành, khách có quyền chấm dứt đơn, nhận lại tiền đã trả cho phần hàng chưa giao và yêu cầu bồi thường thiệt hại.

ĐIỀU 6. HÀNG LỖI, ĐỔI TRẢ
6.1. Khách nên báo hàng thiếu, sai hoặc lỗi trong 7 ngày làm việc kể từ khi nhận hàng, kèm ảnh, để Dony xử lý nhanh. Báo sau thời gian này không làm mất quyền của khách theo pháp luật.
6.2. Nếu lỗi do Dony, Dony sửa, may lại hoặc giao bù và chịu toàn bộ chi phí, gồm cả phí vận chuyển.
6.3. Do hàng được may riêng, Dony không nhận đổi trả chỉ vì khách đổi ý sau khi sản xuất.

ĐIỀU 7. HỦY ĐƠN VÀ CHẤM DỨT
7.1. Khách được hủy đơn trước khi đơn chuyển sang sản xuất. Dony hoàn 100% số tiền đã thanh toán về phương thức thanh toán ban đầu và không trừ phí hủy.
7.2. Khi đơn đã vào sản xuất, khách không thể hủy chỉ vì đổi ý. Quyền chấm dứt hợp đồng, hoàn tiền và bồi thường theo pháp luật vẫn được giữ nguyên.
7.3. Nếu Dony cung cấp thông tin bắt buộc không chính xác hoặc không đầy đủ, khách có quyền chấm dứt trong 30 ngày kể từ ngày giao kết mà không mất phí, trừ phần hàng đã sử dụng. Dony hoàn tiền trong 30 ngày kể từ ngày khách thông báo chấm dứt.
7.4. Nếu Dony không thể thực hiện đơn do lỗi của mình, Dony hoàn lại tiền đã nhận cho phần chưa thực hiện và bồi thường thiệt hại theo pháp luật.

ĐIỀU 8. THIẾT KẾ VÀ THÔNG TIN CÁ NHÂN
8.1. Khách bảo đảm có quyền sử dụng hình ảnh và nội dung đã cung cấp để in hoặc thêu.
8.2. Dony chỉ dùng thiết kế và thông tin cá nhân của khách để thực hiện đơn hàng và các nghĩa vụ theo pháp luật.
8.3. Dony bảo vệ thông tin cá nhân của khách. Khách có quyền yêu cầu xem, sửa hoặc xóa thông tin theo quy định pháp luật.

ĐIỀU 9. SỰ KIỆN BẤT KHẢ KHÁNG
9.1. Sự kiện bất khả kháng là sự kiện khách quan, không lường trước được và không thể khắc phục dù đã áp dụng mọi biện pháp cần thiết.
9.2. Nếu sự kiện này làm chậm đơn, Dony báo sớm để hai bên thống nhất thời gian mới hoặc chấm dứt đơn. Khi chấm dứt, Dony hoàn lại tiền cho phần chưa thực hiện.

ĐIỀU 10. KHIẾU NẠI VÀ TRANH CHẤP
10.1. Khách gửi khiếu nại qua điện thoại, địa chỉ tại Điều 1 hoặc trang Liên hệ. Dony tiếp nhận và tiến hành thương lượng trong 7 ngày làm việc.
10.2. Khách có quyền chọn thương lượng, hòa giải, trọng tài hoặc Tòa án theo pháp luật Việt Nam. Điều khoản có nhiều cách hiểu được giải thích theo hướng có lợi cho khách.

ĐIỀU 11. HIỆU LỰC
11.1. Khách được đọc toàn bộ điều khoản, hỏi lại Dony và tải bản PDF trước khi xác nhận.
11.2. Điều khoản có hiệu lực khi khách xác nhận đồng ý trên hệ thống và kết thúc khi hai bên hoàn thành việc giao hàng, thanh toán và xử lý hàng lỗi. Việc xác nhận này không phải chữ ký số được chứng thực.
11.3. Dony không đơn phương thay đổi điều khoản sau khi khách xác nhận. Nếu khách mất bản hợp đồng, Dony cung cấp bản sao trong 7 ngày làm việc kể từ khi nhận yêu cầu.$body$;
  b2b_en text := $body$Under the Civil Code No. 91/2015/QH13 and the Commercial Law No. 36/2005/QH11 of Vietnam, the parties agree on made-to-order garments under order {{order.id}}.

ARTICLE 1. PARTIES
1.1. Party A (the Buyer): {{buyer.legal_name}}, tax ID {{buyer.tax_id}}. Person confirming the contract: {{customer.full_name}}. Address and phone number are listed in the section "Các bên và giao hàng" (Parties and delivery).
1.2. Party B (the Manufacturer): DONY Garment Manufacturing Co., Ltd. Address: C2/1F Quach Dieu, Vinh Loc A, Binh Chanh, Ho Chi Minh City, Vietnam. Phone: +84 90 189 3234.
1.3. The person confirming the contract warrants that they are authorized to bind Party A.

ARTICLE 2. PRODUCTS
2.1. Party B makes {{product.name}} for Party A. Quantities by size are listed in the section "Sản phẩm và giá trị" (Products and value).
2.2. Approved design: {{order.design_version_id}}. Source design request, if any: {{order.source_design_request_id}}.
2.3. Approved physical sample: {{order.approved_sample_id}}. If the order has no physical sample, the approved design is the reference.
2.4. Party B supplies the materials and trims.

ARTICLE 3. QUALITY
3.1. Delivered goods must be new and match the product, material, design, quantity and approved sample (if any).
3.2. Size variation follows the tolerance stated in the product size chart.
3.3. Any change to design, material, quantity or price needs Party A's approval again before production.

ARTICLE 4. CONTRACT VALUE
4.1. Merchandise: {{order.merchandise_vnd}}. Design service fee: {{order.design_fee_vnd}}. Shipping: {{order.shipping_vnd}}. Discount: {{order.discount_vnd}}. Tax: {{order.tax_vnd}}. Any sample fee is listed in the section "Sản phẩm và giá trị" (Products and value).
4.2. Total contract value: {{order.total_vnd}}. Party B may not add charges outside this contract.

ARTICLE 5. PAYMENT
5.1. After signing, Party A pays an advance of {{order.deposit_percent}}, equal to {{order.deposit_due_vnd}}. The advance is deducted from the total contract value.
5.2. The balance is due 7 calendar days after Party A confirms receipt, or after the system confirms receipt automatically 3 days after Dony verifies delivery. The amount is listed in the section "Thanh toán và xác nhận" (Payment and confirmation).
5.3. Party A pays in Vietnamese dong using the payment method shown on the order page.
5.4. If payment is overdue, Party B sends a reminder and charges no late fee.

ARTICLE 6. PRODUCTION AND DELIVERY
6.1. Party B starts production only after the contract is signed and the advance is verified.
6.2. Standard option: production within 7 calendar days after the advance is verified. Flexible option: the periods in the section "Điều khoản sản xuất" (Production terms) apply. Shipping time is separate.
6.3. Delivery address: {{shipping_address}}.
6.4. Party A checks the quantity and condition of the goods on delivery, then confirms receipt in the system.
6.5. Party B bears the risk of loss or damage until the goods are delivered to Party A.

ARTICLE 7. LATE DELIVERY
7.1. If a delay is likely, Party B promptly tells Party A the reason and the new expected date.
7.2. Party A may grant more time. If Party B still has not finished by the end of that extension, Party A may terminate the contract, recover payments for undelivered goods and claim damages.

ARTICLE 8. DEFECTIVE GOODS
8.1. Party A reports missing, incorrect or defective goods within 7 working days after receipt, with photos and quantities.
8.2. If Party B is at fault, Party B repairs, remakes or replaces the goods at its own cost, including shipping. The parties agree on the completion time in writing.

ARTICLE 9. DESIGNS, LOGOS AND CONFIDENTIALITY
9.1. Party A warrants that it has the right to use the logos, images and content it provides.
9.2. Party B uses this content only to fulfill the order and may not supply products bearing Party A's logo to others without Party A's consent.
9.3. Each party keeps the other party's information confidential, unless the law requires disclosure.

ARTICLE 10. CANCELLATION AND TERMINATION
10.1. Party A may cancel before the order enters production. Party B refunds 100% of the amount paid to the original payment method, with no cancellation fee.
10.2. Once production has started, Party A may not cancel only because its needs have changed. Party A's rights if Party B breaches the contract are not affected.
10.3. If Party B cannot fulfill the order through its own fault, Party B refunds payments for the unperformed part and compensates damage under the law.

ARTICLE 11. BREACH AND FORCE MAJEURE
11.1. The party in breach is liable and compensates damage under the law.
11.2. Force majeure is an objective event that could not be foreseen and cannot be remedied even though all necessary measures have been taken.
11.3. The affected party promptly notifies the other. The parties agree on a new schedule, or terminate the contract with a refund for the unperformed part.

ARTICLE 12. DISPUTES
Vietnamese law governs this contract. The parties first try to negotiate. If they cannot agree, either party may bring the matter to a competent court in Vietnam.

ARTICLE 13. EFFECT
13.1. The contract takes effect when Party A confirms acceptance in the system and ends when delivery, payment and the handling of defective goods are complete.
13.2. Confirmation in the system is not a certified digital signature. Both parties can view and download the confirmed contract.
13.3. Changes after signing need both parties' written agreement.$body$;
  b2c_en text := $body$Under the Civil Code No. 91/2015/QH13 and the Law on Protection of Consumer Rights No. 19/2023/QH15 of Vietnam, the parties agree on made-to-order garments under order {{order.id}}.

ARTICLE 1. PARTIES
1.1. Customer: {{buyer.legal_name}}. Person confirming: {{customer.full_name}}. Address and phone number are listed in the section "Các bên và giao hàng" (Parties and delivery).
1.2. Manufacturer: DONY Garment Manufacturing Co., Ltd. ("Dony"). Address: C2/1F Quach Dieu, Vinh Loc A, Binh Chanh, Ho Chi Minh City, Vietnam. Phone: +84 90 189 3234.

ARTICLE 2. PRODUCTS
2.1. Dony custom-makes {{product.name}} for the Customer using design {{order.design_version_id}}. The goods are made in Vietnam. Quantities by size are listed in the section "Sản phẩm và giá trị" (Products and value).
2.2. Approved physical sample: {{order.approved_sample_id}}. If the Customer chose no physical sample, the approved design is the reference.
2.3. Delivered goods must be new and match the material, design, quantity and approved sample (if any). Size variation follows the tolerance stated in the product size chart.

ARTICLE 3. PRICE
3.1. Merchandise: {{order.merchandise_vnd}}. Design service fee: {{order.design_fee_vnd}}. Shipping: {{order.shipping_vnd}}. Discount: {{order.discount_vnd}}. Tax: {{order.tax_vnd}}. Any sample fee is listed in the section "Sản phẩm và giá trị" (Products and value).
3.2. Total payable by the Customer: {{order.total_vnd}}. Dony may not raise the price or add charges after the Customer confirms.

ARTICLE 4. PAYMENT
4.1. After confirming these terms, the Customer pays an advance of {{order.deposit_percent}}, equal to {{order.deposit_due_vnd}}. The advance is deducted from the total payable.
4.2. The balance is due 7 calendar days after the Customer confirms receipt, or after the system confirms receipt automatically 3 days after Dony verifies delivery. The amount is listed in the section "Thanh toán và xác nhận" (Payment and confirmation).
4.3. The Customer pays in Vietnamese dong using the payment method shown on the order page.
4.4. If payment is overdue, Dony sends a reminder and charges no late fee.

ARTICLE 5. PRODUCTION AND DELIVERY
5.1. Dony starts production after the Customer confirms these terms and the advance is verified.
5.2. Standard option: production within 7 calendar days after the advance is verified. Flexible option: the periods in the section "Điều khoản sản xuất" (Production terms) apply. Shipping time is separate.
5.3. Delivery address: {{shipping_address}}. The Customer should check the quantity and condition of the goods on delivery.
5.4. Dony bears the risk of loss or damage until the goods are delivered to the Customer.
5.5. If a delay is likely, Dony promptly gives the new expected date. The Customer may grant more time. If Dony still has not finished by the end of that extension, the Customer may terminate the order, recover payments for undelivered goods and claim damages.

ARTICLE 6. DEFECTS, EXCHANGES AND RETURNS
6.1. The Customer should report missing, incorrect or defective goods within 7 working days after receipt, with photos, so Dony can act quickly. Reporting later does not remove the Customer's legal rights.
6.2. If Dony is at fault, Dony repairs, remakes or replaces the goods and pays all costs, including shipping.
6.3. Because the goods are custom-made, Dony does not accept exchanges or returns only because the Customer changes their mind after production.

ARTICLE 7. CANCELLATION AND TERMINATION
7.1. The Customer may cancel before the order enters production. Dony refunds 100% of the amount paid to the original payment method, with no cancellation fee.
7.2. Once production has started, the Customer may not cancel only because they change their mind. All legal rights to terminate, receive a refund and claim damages remain.
7.3. If Dony gives inaccurate or incomplete mandatory information, the Customer may terminate within 30 days after the contract is made, free of charge except for goods already used. Dony refunds the Customer within 30 days after the termination notice.
7.4. If Dony cannot fulfill the order through its own fault, Dony refunds payments for the unperformed part and compensates damage under the law.

ARTICLE 8. DESIGNS AND PERSONAL DATA
8.1. The Customer warrants that they have the right to use the images and content provided for printing or embroidery.
8.2. Dony uses the Customer's designs and personal data only to fulfill the order and its legal obligations.
8.3. Dony protects the Customer's personal data. The Customer may ask to view, correct or delete it as the law provides.

ARTICLE 9. FORCE MAJEURE
9.1. Force majeure is an objective event that could not be foreseen and cannot be remedied even though all necessary measures have been taken.
9.2. If such an event delays the order, Dony promptly notifies the Customer so the parties can agree on a new date or terminate the order. On termination, Dony refunds payments for the unperformed part.

ARTICLE 10. COMPLAINTS AND DISPUTES
10.1. The Customer may send complaints by phone, to the address in Article 1 or through the Contact page. Dony receives the complaint and starts negotiation within 7 working days.
10.2. The Customer may choose negotiation, mediation, arbitration or court under Vietnamese law. A term with more than one meaning is interpreted in the Customer's favor.

ARTICLE 11. EFFECT
11.1. The Customer may read all terms, ask Dony questions and download the PDF before confirming.
11.2. These terms take effect when the Customer confirms acceptance in the system and end when delivery, payment and the handling of defective goods are complete. This confirmation is not a certified digital signature.
11.3. Dony may not change the terms unilaterally after the Customer confirms. If the Customer loses their copy, Dony provides another within 7 working days after the request.$body$;
begin
  select template_id into strict b2b from app_private.contract_templates where name='Hợp đồng đặt may tiêu chuẩn' and status='Active' and latest_version=1 for update;
  select template_id into strict b2c from app_private.contract_templates where name='Điều khoản đặt may cho khách cá nhân' and status='Active' and latest_version=1 for update;

  insert into app_private.contract_template_versions(template_id,version,name,body) values
  (b2b,2,'Hợp đồng đặt may tiêu chuẩn',b2b_vi),
  (b2c,2,'Điều khoản đặt may cho khách cá nhân',b2c_vi);
  -- Staff preselects the newest matching template, so the Vietnamese ones are published last and stay the default.
  update app_private.contract_templates set latest_version=2,active_version=2,version=version+1,published_at=now(),updated_at=now() where template_id in (b2b,b2c);

  insert into app_private.contract_templates(template_id,name,status,latest_version,active_version,version,published_at) values
  (b2b_bi,'Hợp đồng đặt may tiêu chuẩn (song ngữ Việt – Anh)','Active',1,1,1,now()-interval '1 minute'),
  (b2c_bi,'Điều khoản đặt may cho khách cá nhân (song ngữ Việt – Anh)','Active',1,1,1,now()-interval '1 minute');
  insert into app_private.contract_template_versions(template_id,version,name,body) values
  (b2b_bi,1,'Hợp đồng đặt may tiêu chuẩn (song ngữ Việt – Anh)','Hợp đồng được lập bằng tiếng Việt và tiếng Anh. Nếu hai bản khác nhau, bản tiếng Việt được ưu tiên áp dụng.
This contract is made in Vietnamese and English. If the two versions differ, the Vietnamese version prevails.'||part_a||b2b_vi||part_b||b2b_en),
  (b2c_bi,1,'Điều khoản đặt may cho khách cá nhân (song ngữ Việt – Anh)','Điều khoản được lập bằng tiếng Việt và tiếng Anh. Nếu hai bản khác nhau, bản có lợi hơn cho khách hàng được áp dụng.
These terms are made in Vietnamese and English. If the two versions differ, the version more favorable to the Customer applies.'||part_a||b2c_vi||part_b||b2c_en);
end $migration$;
