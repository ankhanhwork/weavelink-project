# Đồng bộ spec với website: danh sách lệch

Nhánh `dev-long-spec-sync`, tạo từ `dev` tại `b2da9ff5` (2026-12-22). Quy trình ở [spec-sync-runner.md](spec-sync-runner.md).
Mốc đối chiếu (Spec-Baseline): `4a17a2ec` "Merge pull request #222 from ankhanhwork/dev-qa-uat-fixes", 2026-12-22 (đợt 3, mục 10; mốc trước: `1ae5be3d`, PR #204). Spec khớp code tại mốc này; các commit `dev` sau mốc chưa được đối chiếu. Lần cập nhật sau: tìm commit gần nhất trên `dev` có dòng `Spec-Baseline`, chỉ đọc các commit từ mốc đó đến mới nhất và chỉ sửa phần spec bị ảnh hưởng.
Nguyên tắc: code hiện tại là chuẩn. Chỗ code có vẻ là lỗi thì ghi ở mục "Cần hỏi", không đưa vào spec. Bỏ qua `/mockup-3d` (prototype).

## 1. Trạng thái các bước

| Bước | Nội dung | Trạng thái | Commit / ghi chú |
|---|---|---|---|
| 0 | Chuẩn bị: tạo nhánh, lập danh sách lệch | Xong | Commit `docs: add spec-sync mismatch list` |
| 1 | Spec MFG-01 đến MFG-12 | Xong (2026-12-22) | Mỗi module một commit `docs: sync spec MFG-0X with the website` (MFG-05 thêm `docs: keep idempotency keys in spec MFG-05`); FR/BR đổi ghi ở mục 6; câu hỏi mới C-10 đến C-14 |
| 2 | Screen spec S01–S50, thêm S51+ | Xong (2026-12-22) | Commit `17f92dee` (S01–S15), `bacf3eab` (S16–S19, S52–S53), `563793a5` (S20–S26, S29, S57), `41c09730` (S27–S28, S54–S56), `ff09f8b2` (S30–S37), `5d2c3406` (S38–S42), `d60259ac` (S43–S46), `3b8b27cf` (S47–S50, S51), `ce2cd835` (dọn S25, thêm checklist). Kết quả ở mục 4.4; câu hỏi mới C-15 |
| 3 | Ảnh màn hình | Xong (2026-12-22) | Commit `a1ccdc8f`; danh sách ảnh chưa chụp ở mục 7; câu hỏi mới C-16 |
| 4 | screen-list và function-list | Xong (2026-12-22) | Commit `docs: sync screen-list and function-list (spec-sync step 4)`. Kết quả ở mục 4.5; câu hỏi mới C-17 |
| 5 | Architecture, README spec, PRD | Xong (2026-12-22) | Commit `docs: sync architecture, spec README and PRD (spec-sync step 5)`. Kết quả ở mục 4.6; câu hỏi mới C-18 |
| 6 | ERD và data model | Xong (2026-12-22) | Commit `docs: sync ERD and data model with migrations (spec-sync step 6)`. Kết quả ở mục 4.7; câu hỏi mới C-19, C-20, C-21 |
| 7 | Development plan | Xong (2026-12-22) | Commit `docs: rebuild development plan tasks and traceability (spec-sync step 7)`. Kết quả ở mục 4.8; câu hỏi mới C-22 đến C-25 |
| 8 | Kiểm tra chéo | Xong (2026-12-22) | Commit `docs: cross-check spec, data and plan (spec-sync step 8)`. Kết quả ở mục 4.9; câu hỏi mới C-26 |
| Đợt 2 | Đối chiếu `b2da9ff5..1ae5be3d` và câu trả lời C-xx của chủ dự án | Xong (2026-12-22) | Nhánh `dev-long-spec-sync-2`. Kết quả ở mục 9; câu hỏi mới C-27 đến C-41 |
| Đợt 3 | Đối chiếu `1ae5be3d..4a17a2ec` | Xong (2026-12-22) | Nhánh `dev-ak-spec-sync-3`. Kết quả ở mục 10; đóng C-27; câu hỏi mới C-42 |

## 2. Ghi chú chung cho các bước sau

- Nhiều spec đã được nối thêm mục "Owner decision 2026-12-xx … where this section differs from the text below, this section applies" (MFG-05, MFG-06, MFG-10, S24–S30, S35, S37, S31, S32, S46). Phần thân bên dưới vẫn giữ quy tắc cũ. Bước 1 và 2 cần đưa nội dung các mục đó vào đúng bảng FR/BR/field/action rồi bỏ phần thân đã lỗi thời, giữ nguyên ID.
- Thanh toán trong code là mô phỏng nội bộ (`simulate-payment`, nhãn "classroom simulation"), không gọi VNPay. Bằng chứng: `apps/storefront/src/app/orders/[id]/payment/payment.tsx`, `apps/storefront/src/lib/orders.ts`.
- Email hiện trạng: Supabase Auth gửi email xác minh đăng ký, gửi lại xác minh, khôi phục mật khẩu, đổi email và lời mời nhân viên (`packages/auth/src/supabase-auth.ts`, `packages/auth/src/verification-http.ts`, `packages/auth/src/verification-worker.ts`). Thông báo nghiệp vụ (đơn, thiết kế, hợp đồng) chỉ có trong hộp thông báo trong app; không có email nghiệp vụ. Spec còn mô tả "durable email outbox" cho mọi email (MFG-01 §Depends on, FR-005…).
- Reseller Shop đã bỏ cho yêu cầu, đơn và phân loại mới từ 2026-12-17; thay bằng Individual (B2C). Bản ghi cũ giữ nhãn. MFG-06 đã ghi; README, PRD, context, S02, S04, S24, S27, S28, S30, S43, S48, MFG-01/02/03/04/05/07/08/09 vẫn nói Reseller Shop / B2B2C. Bằng chứng: `supabase/migrations/20261216093401_b2c_individual_buyer.sql`, `apps/staff/src/app/admin/pipeline/cases.tsx` (dòng 22–23).
- MFG-10 v5.1 (Batch) đã viết lại spec module, nhưng S01, S31, S32, S46, S49, function-list (F-SYS-006) và architecture vẫn còn chính sách "merge/flexible 5% tối đa 250.000 VND" của v4.2.

## 3. Chỗ lệch theo module

### MFG-01 Identity & Access
- Trang `/verify-email` (nhập mã 6 số hoặc mở link) và `/auth/callback` (nhận phiên Supabase) có trong code, chưa có trong spec/screen-list. Bằng chứng: `apps/storefront/src/app/verify-email/page.tsx`, `apps/storefront/src/app/auth/callback/page.tsx`.
- Nhận lời mời nhân viên là trang riêng `/staff/invitation` (link email hoặc mã 6 số), đã chạy. S08 ghi route `/staff/login` và nói nhận lời mời "không thuộc MVP UI". Bằng chứng: `apps/staff/src/app/staff/invitation/page.tsx`, `accept.tsx`, `apps/staff/src/lib/staff-accounts.ts:128`.
- Email do Supabase Auth gửi (xem mục 2), không qua outbox riêng như FR mô tả.
- Staff portal không có trang chủ: `/` chuyển theo vai trò (Sales → `/consultant/pipeline`, Sales Admin → `/admin/pipeline`, System Admin → `/system/staff`, chưa đăng nhập → `/staff/login`). Bằng chứng: `apps/staff/src/app/page.tsx`, `packages/auth/src/security.ts:5`.
- S13: có ở cả hai app (`/notifications` storefront và staff); mở thông báo khi bấm, gộp cập nhật của staff theo đơn (spec S13 đã sửa một phần ở `5e23b632`); "quieter notifications" (`770cb34f`) chưa có trong spec. Bằng chứng: `apps/*/src/app/notifications/`, `apps/*/src/app/api/notifications/[id]/open/route.ts`.

### MFG-02 Profile & Settings
- Staff cũng có `/profile` và `/profile/change-password` trong staff portal (migration `20261125054954_mfg02_staff_profile.sql`). S11/S12 chỉ ghi actor Member trên storefront. Bằng chứng: `apps/staff/src/app/profile/page.tsx`, `apps/staff/src/app/profile/change-password/page.tsx`.

### MFG-03 Dony Staff Accounts
- Thêm nhân viên là trang riêng `/system/staff/new` ("Add employee"); S48 mô tả như action trong S48. Bằng chứng: `apps/staff/src/app/system/staff/new/page.tsx`, `apps/staff/src/app/system/staff/accounts.tsx:86`.
- Màn hình mới "Customer accounts" `/system/customers` cho System Admin: tìm theo tên/email, lọc trạng thái, chỉ đọc. Chưa có spec; MFG-03 ghi "Business Buyers không quản lý ở đây". Bằng chứng: `apps/staff/src/app/system/customers/page.tsx`, `apps/staff/src/lib/customer-accounts.ts`, `apps/staff/src/lib/staff-menu.ts:18`.

### MFG-04 Product Catalog
- Trang chủ S01 viết lại thành trang kể chuyện tiếng Việt/Anh ("One Thread": chương ghim theo cuộn, áo 360°/3D, studio, băng chuyền tác phẩm, đánh giá, ảnh từ garment.dony.vn). S01 còn quảng cáo điều khoản flexible 5%/250.000 VND (đã bỏ ở v5.0). Bằng chứng: `apps/storefront/src/app/page.tsx`, `apps/storefront/src/app/home/*`, `docs/build/homepage-storytelling/`.
- S02 About Dony đã bị chủ dự án bỏ (2026-12-20): `/about` chuyển về `/`, menu không còn About. Bằng chứng: `apps/storefront/src/app/about/page.tsx`, `apps/storefront/src/app/store-navigation.tsx:8`. Xem "Cần hỏi" C-01.
- S03 Contact: có bản đồ Google Maps ghim theo place id của Dony (chủ dự án 2026-12-21), nút gọi và Zalo, email, mạng xã hội, mục "cần chuẩn bị gì". S03-003 cấm ghim vị trí chính xác; spec chưa có Zalo/email/mạng xã hội. Liên hệ trên trang Contact và Home lấy từ `apps/storefront/src/app/home/content.ts` (cố định trong code); footer lấy từ cấu hình (`apps/storefront/src/lib/company-contacts.ts`). Bằng chứng: `apps/storefront/src/app/contact/page.tsx:8-9,86-89`. Xem C-07.
- S14/S15 giao diện "showroom": giá treo áo với linh vật, công tắc màu chung White/Navy/Black, bộ lọc trong panel gập được, ô danh mục không đếm số, sân khấu 360° 24 ảnh ở trang chi tiết, số lượng gõ hoặc kéo theo bậc giá; SKU và size chỉ ở trang chi tiết. Bằng chứng: `apps/storefront/src/app/catalog/clothes-rack.tsx`, `catalog-grid.tsx`, `apps/storefront/src/app/products/[id]/turntable.tsx`, `material-pricing.tsx`.
- Dony AI: phải đăng nhập cho mọi thao tác chat, kể cả so sánh; chat thống nhất (so sánh, hỏi sản phẩm, chính sách); lịch sử theo tài khoản, nhiều cuộc hội thoại; gửi 5 lượt gần nhất làm ngữ cảnh; câu hỏi gợi ý. S14/S15/MFG-04 FR-018..025 còn cho Guest xem so sánh. Bằng chứng: `apps/storefront/src/app/catalog/copilot.tsx:256,328`, `apps/storefront/src/app/api/catalog/copilot/route.ts`, migrations `20261216090127_catalog_account_conversations.sql`, `20261216091907_catalog_chat_threads.sql`.
- Quản lý danh mục: trang `/admin/products/categories` (Sales Admin), chưa có screen spec. Bằng chứng: `apps/staff/src/app/admin/products/categories/`, `apps/staff/src/app/api/admin/categories/route.ts`, migration `20261209084049_mfg04_category_admin.sql`.
- Sales có danh sách sản phẩm chỉ đọc `/consultant/products` (tên, SKU, danh mục, tối thiểu, giá từ). S16 chỉ cho Sales Admin. Bằng chứng: `apps/staff/src/app/consultant/products/page.tsx`.
- S19: chỉ soạn vùng cấm in (no-print zones); vùng in lấy từ ảnh/khung đã hiệu chỉnh, có phiên bản print zones. S19 còn mô tả "bounded 2D print area" do Sales Admin sửa. Bằng chứng: `apps/staff/src/app/admin/products/[id]/design-rules/page.tsx`, `apps/staff/src/app/admin/products/print-shapes.tsx`, `packages/domain/design/no-print.ts`, migration `20261219234000_catalog_print_zones.sql`.
- Giá: MOQ 10, tối đa 499, 500+ hỏi báo giá; bậc 10–49/50–99/100–299/300–499 = 100/95/90/85%; giá vốn tuỳ chọn chặn bậc dưới 30% biên. MFG-04 đã sửa ở `7e7b3f33`; cần kiểm lại S15/S16/S17/S18 và function-list. Bằng chứng: `supabase/migrations/20261216120000_moq10_max499_price_tiers.sql`, `20261216160000_tier_ratios_unit_cost.sql`.

### MFG-05 Product Design
- S20: thước kẻ với tâm ngắm, Quick placement (giữ kích thước, có Centre chest), khoá từng artwork (Mockups mặc định khoá), công cụ chữ (lưu thành ảnh, tính vào giới hạn 5 artwork, mở lại không sửa chữ được), panel đóng/đổi cỡ, nút Place. Save giữ người dùng ở editor (S20 action 5 ghi "route to customer designs"); Save & order mở trang đặt hàng. Bằng chứng: `apps/storefront/src/app/designs/new/workspace.tsx`, `text-tool.tsx`, `info.tsx`.
- S20/S22 tay áo polo (thử nghiệm chỉ cho `polo`): tab Left sleeve / Right sleeve, màu cổ và bo tay chọn từ màu vải, cảnh báo dưới 150 dpi; lưu trong cấu hình thiết kế, không vào `design_placements`, nên giá và kiểm tra đơn bỏ qua. Bằng chứng: `apps/storefront/src/app/designs/new/workspace.tsx`, `model-view.tsx`, `docs/build/development-plan.md` mục "Polo sleeves". Xem C-08.
- S22 Mockups: mô hình 3D thật (three.js) cho polo, áo thun cổ tròn, sơ mi ngắn tay, áo thể thao; xoay 360°, Shaped views, "Download approval PDF" 2 trang. Các kiểu khác dùng ảnh. S22 còn mô tả 6 góc ảnh 2D và "front/back first". Bằng chứng: `apps/storefront/src/app/designs/new/model-view.tsx`, `spin-view.tsx`, `photo-preview.tsx`.
- Vùng cấm in được kiểm ở Design, Save và đặt hàng cho thiết kế mới; ảnh chụp đã duyệt giữ hình học cũ. Bằng chứng: `packages/domain/design/no-print.ts`, `apps/storefront/src/lib/orders.ts`.
- S23: ảnh thử đồ cá nhân giữ suốt phiên làm việc, có nhãn "Earlier design"; có nút tải ảnh xem trước thử đồ; có chụp camera. S23 element 7 ghi "never save/download". Bằng chứng: `apps/storefront/src/app/designs/new/personal-tryon.tsx`.
- S25 My designs: bộ lọc Product và Status (Ready to order, Product updated, Not available to order); ghi chú "Product updated · contact Dony" cho thiết kế Dony làm khi sản phẩm đổi; chế độ lưới/bảng; header band. S25 chỉ có "Product updated · open to re-save". Bằng chứng: `apps/storefront/src/app/designs/gallery.tsx:40-60`.
- Dịch vụ thiết kế offline (chủ dự án 2026-12-20) đã ghi bằng mục nối thêm; cần đưa vào thân MFG-05 (FR-005/006/010/011/013/017/018/021, BR-003) và S24/S26/S29. Bằng chứng: `apps/storefront/src/app/design-requests/`, `apps/staff/src/app/consultant/design-workspace/`, migration `20261219090000_design_service_offline_and_order_files.sql`.
- Email liên hệ bắt buộc trên yêu cầu thiết kế mới, dùng cho thẻ pipeline và điền sẵn form đặt hàng. Bằng chứng: migration `20261221150000_design_request_contact_email.sql`, `apps/storefront/src/app/design-requests/new/request-form.tsx`, `packages/domain/design/request.ts`.
- Đánh giá yêu cầu: Sales owner của lead đánh giá bằng dropdown Simple/Complex, Sales Admin cũng được; chỉ hiện từ Design & Spec. "Add final design" chỉ khi request Assigned/InProgress và lead ở Assigned, Contacted hoặc Design & Spec; server chặn. Spec (S27 D-03, MFG-05) ghi Sales Admin đánh giá. Bằng chứng: migrations `20261221190000_design_work_stage_rule.sql`, `20261222090000_design_flow_gates.sql`, `apps/staff/src/app/admin/pipeline/lead-requests.tsx`.
- Trang `/admin/design-requests` (Admin triage) vẫn tồn tại, mở từ case page bằng link "Review design request". Chưa có screen spec. Bằng chứng: `apps/staff/src/app/admin/design-requests/page.tsx`, `apps/staff/src/app/admin/pipeline/cases.tsx:439`. Xem C-05.

### MFG-06 Order & Payment
- Thanh toán mô phỏng, có thêm mục đích `SERVICE_FEE` (trả phí khi huỷ). MFG-06 FR-005, bảng trạng thái và S40/S41/S42 mô tả VNPay hosted và thông báo ký số. Bằng chứng: `apps/storefront/src/app/orders/[id]/payment/payment.tsx:6`.
- Điểm bắt đầu đặt hàng: My orders, "Order this design again" trên đơn đã xong, "Order your saved design" ở trang sản phẩm; My orders hiện lý do không đặt lại được (Available/Resave/ContactDony/Discontinued). Bằng chứng: `apps/storefront/src/app/orders/reorder.tsx` (cả "Order this design again"), `orders.tsx:50`, `apps/storefront/src/app/products/[id]/saved-design-link.tsx`.
- Form đặt hàng điền sẵn người mua và giao hàng từ đơn gần nhất; ô số lượng theo size là một control. S30 đã có phần buyer contact/citizen ID; cần kiểm phần prefill. Bằng chứng: `apps/storefront/src/app/orders/new/form.tsx`.
- Đơn giữ file thiết kế riêng (front/back/logo) và lựa chọn in sửa được; đã có mục nối thêm ở S30/S35/S37, chưa vào thân MFG-06. Bằng chứng: migration `20261219090000_design_service_offline_and_order_files.sql` (bảng `order_design_files`).
- Huỷ đơn: yêu cầu huỷ có duyệt, phí dịch vụ và chi phí mẫu, hoàn một phần khi giữ phí, "Pay and cancel" sau khi làm thiết kế/mẫu. MFG-06/07 đã sửa một phần (`f00226cb`); S35/S37 chưa nói tới cancellation request. Bằng chứng: `apps/storefront/src/app/cancel-request.tsx`, `apps/storefront/src/app/api/cancellations/route.ts`, `apps/staff/src/app/customer-cancelled.tsx`, `apps/staff/src/app/api/admin/cancellations/route.ts`, migrations `20261218140000_cancellation_requests.sql`, `20261219090100_cancellation_requests.sql`, `20261218150000_partial_refund_retained_fees.sql`, `20261220090000_cancel_pay_and_cancel.sql`.
- Mẫu: miễn phí từ 50 áo cho mọi loại người mua (đã sửa `cf09e957`); cảnh báo khi mẫu đã giao không được phản hồi, Dony huỷ và tính phí; tính phí thiết kế và mẫu khi khách quyết định không đặt. Bằng chứng: migrations `20261218110000_sample_response_timer.sql`, `20261218130000_sample_overdue_warning.sql`, `20261218120000_service_fee_on_decline.sql`.
- Đơn đầu tiên không có lead mở sẽ tạo Lead In. Bằng chứng: migration `20261221170000_order_creates_lead.sql`.

### MFG-07 Order Management
- S36 `/admin/orders` và S37 `/admin/orders/{id}` không còn là trang riêng: chuyển hướng vào Sales Pipeline (List view với bộ lọc đơn; `?order=` mở case page). Menu staff không có mục Orders. Bằng chứng: `apps/staff/src/app/admin/orders/page.tsx`, `apps/staff/src/app/admin/orders/[id]/page.tsx`, `apps/staff/src/lib/staff-menu.ts:7`. Xem C-04.
- S34 My orders là thẻ có thanh tiến độ và bước tiếp theo ("ai làm tiếp"), header band, bộ lọc. S34 mô tả danh sách/bảng. Bằng chứng: `apps/storefront/src/app/orders/orders.tsx:14,38`.
- Sales Admin xem được yêu cầu huỷ của khách (`38a99d21`). Bằng chứng: `apps/staff/src/app/customer-cancelled.tsx`.

### MFG-08 Sales
- Stage thực tế: Lead In → (Assigned) → Contacted → Design & Spec Alignment → Proposal / Quotation → Sample & Contract → Closed Won / Closed Lost. Không còn Qualified. Board gộp Assigned vào Lead In (viền đỏ = chưa có Sales). Proposal trở đi theo trạng thái đơn. MFG-08 và S28 còn Qualified, chưa có Sample & Contract; S27 đã sửa một phần (`54dc8efa`) nhưng còn cột Assigned và đánh giá chỉ Sales Admin. Bằng chứng: `apps/staff/src/app/admin/pipeline/cases.tsx:18-29`, `apps/staff/src/lib/pipeline-move.ts`.
- Tab: All customers, B2B – Business Buyer, B2C – Individual Buyer, Unclassified (Admin). Spec: B2B / B2B2C. Bằng chứng: `cases.tsx:23`.
- Một thẻ cho mỗi lead; thẻ đơn; kéo thả mở hộp thoại theo từng cổng (Contacted cần liên hệ; Design & Spec cần product interest, quantity, requested deadline, design route); thẻ đơn không kéo tay; từ chối kéo hiện hộp thoại lý do; mỗi cột cuộn riêng; bấm hàng trong bảng mở case. Bằng chứng: `apps/staff/src/lib/pipeline-move.ts`, `apps/staff/src/lib/pipeline-card.ts`, `apps/staff/src/app/admin/pipeline/cases.tsx`, migrations `20261221090000_pipeline_customer_cards.sql`, `20261213110000_sales_case_merge_status.sql`.
- Case page riêng `/admin/pipeline/case/{id}` và `/consultant/pipeline/case/{id}` (tab Design / Order / Internal, hồ sơ Customer và Lead, trường theo stage) thay panel bên. Bằng chứng: `apps/staff/src/app/admin/pipeline/case/[id]/page.tsx`, `apps/staff/src/app/consultant/pipeline/case/[id]/page.tsx`.
- Popup Assign mới (tìm theo tên/email, số lead đang mở), "+ Add lead" liệt kê khách chưa có lead mở, tự làm mới 15 giây khi trang hiện, dừng sau 5 phút không thao tác. Bằng chứng: migration `20261221180000_sales_list_email.sql`, `20261221151000_pipeline_workspace_customers.sql`, commit `8c6dd614`.
- Hồ sơ khách hàng CRM: `/admin/customers`, `/admin/customers/{id}`, `/consultant/customers`, `/consultant/customers/{id}`. Chưa có spec. Bằng chứng: `apps/staff/src/app/customer-directory.tsx`, `customer-profile.tsx`, `customer-designs.tsx`, migration `20261212120000_staff_customer_directory.sql`.

### MFG-09 Contract Management
- S38 không có route `/contracts/{id}`; hợp đồng của khách hiển thị và ký trong trang đơn `/orders/{id}` (mã ký 10 phút sau khi nhập lại mật khẩu, tải PDF). Bằng chứng: `apps/storefront/src/app/orders/[id]/detail.tsx:26`, `apps/storefront/src/app/api/orders/[id]/contracts/[contractId]/pdf/route.ts`, `apps/storefront/src/lib/orders.ts:203`.
- Mẫu hợp đồng theo ngôn ngữ (vi/en), song ngữ, xem trước PDF thật, khôi phục phiên bản, bố cục hợp đồng Việt Nam chuẩn; địa chỉ tỉnh/phường/đường. Bằng chứng: `apps/staff/src/app/admin/contracts/templates/editor.tsx`, `apps/staff/src/lib/contract-templates.ts`, `apps/staff/src/lib/contract-pdf.ts`, migrations `20261217120000_contract_templates_v2_bilingual.sql`, `20261217160000_contract_template_language.sql`, `20261218131000_contract_templates_formal_layout.sql`.
- Sales được xem S43 và mẫu ở chế độ chỉ đọc: `/consultant/contracts`, `/consultant/contracts/templates/{id}` (chủ dự án 2026-12-12). S43–S45 chỉ ghi Sales Admin. Bằng chứng: `apps/staff/src/app/consultant/contracts/page.tsx`, `apps/staff/src/lib/contract-templates.ts:13`, migration `20261217100000_sales_read_active_contract_templates.sql`.

### MFG-10 Batch (v5.1)
- S31 `/orders/merge?design_id=&quote_id=` vẫn dùng: là bước chọn "Order alone" hoặc "Join a batch" cho báo giá đủ điều kiện, bắt buộc đồng ý Batch policy (`batch-2026-12-20`) mới được tham gia. S31 spec ghi "Retired by v5.0". Bằng chứng: `apps/storefront/src/app/orders/new/form.tsx:28`, `apps/storefront/src/app/orders/merge/choice.tsx:7-8,48`, `packages/domain/production/batch-policy.ts`.
- S32 route thật là `/orders/merge/terms`, không phải `/merge-terms`; trang vẫn hiện điều khoản v4.2 và không còn link nào trỏ tới. Xem C-02.
- S46 route thật là `/admin/production-planning` (spec `/admin/merge-batches`); tên menu "Production Planning"; trang đã thiết kế lại thành batch console với tổng quan, thẻ số liệu, cài đặt batch và kinh tế sửa được. Phần thân S46 vẫn là v4. Bằng chứng: `apps/staff/src/app/admin/production-planning/page.tsx`, `planning.tsx`, `apps/staff/src/app/api/admin/batch-settings/route.ts`, `apps/staff/src/app/api/admin/batches/`.
- Khách xem trạng thái batch và công tắc "order alone" trên S35. Bằng chứng: `apps/storefront/src/app/orders/[id]/batch-panel.tsx`, `apps/storefront/src/app/api/orders/[id]/batch/route.ts`.

### MFG-11 Data Analytics
- S47 có ba route: `/admin/analytics` (Overview), `/admin/analytics/journey` (Journey & conversion), `/admin/analytics/intents` (chế độ intent). Spec chỉ ghi `/admin/analytics`. Bằng chứng: `apps/staff/src/app/admin/analytics/`.
- Bộ lọc phân khúc có Individual buyers và vẫn giữ Reseller shops (dữ liệu cũ). Bằng chứng: `apps/staff/src/app/admin/analytics/overview.tsx:18,94`.
- Link "fallback S36" và link đơn trỏ `/admin/orders/{id}` nay chuyển hướng vào pipeline.

### MFG-12 System Operations
- S49 còn nhắc giá trị chính sách merge/flexible v4 (3 chỗ) và function-list F-SYS-006 ghi "MFG-10 v4 final demo policy merge policy values"; cài đặt batch nằm ở S46 (`batch-settings`). Bằng chứng: `apps/staff/src/app/system/configuration/configuration.tsx`, `apps/staff/src/app/api/admin/batch-settings/route.ts`.
- Có health route và request ID trong lỗi API, log JSON (monitoring). Không phải tính năng người dùng; chỉ ghi nếu spec NFR cần. Bằng chứng: `apps/*/src/app/api/health/`, `monitoring/`.

## 4. Chỗ lệch theo màn hình

### 4.1 Route trong spec khác code

| Screen | Route trong spec | Route trong code | Bằng chứng |
|---|---|---|---|
| S02 | `/about` | Chuyển về `/` (trang đã bỏ) | `apps/storefront/src/app/about/page.tsx` |
| S08 (lời mời) | `/staff/login` | `/staff/invitation` | `apps/staff/src/app/staff/invitation/page.tsx` |
| S32 | `/merge-terms` | `/orders/merge/terms` | `apps/storefront/src/app/orders/merge/terms/page.tsx` |
| S36 | `/admin/orders` | Chuyển sang pipeline List view | `apps/staff/src/app/admin/orders/page.tsx` |
| S37 | `/admin/orders/{order_id}` | Chuyển sang pipeline `?order=` (case page) | `apps/staff/src/app/admin/orders/[id]/page.tsx` |
| S38 | `/contracts/{contract_id}` | Trong `/orders/{order_id}` | `apps/storefront/src/app/orders/[id]/detail.tsx` |
| S46 | `/admin/merge-batches` | `/admin/production-planning` | `apps/staff/src/app/admin/production-planning/page.tsx` |
| S47 | `/admin/analytics` | thêm `/journey`, `/intents` | `apps/staff/src/app/admin/analytics/*/page.tsx` |

S20, S24, S25, S26, S29, S30, S31, S33, S34, S35, S40, S41, S42, S43, S44, S45, S48, S49, S50 có route khớp.

### 4.2 Trang chính thức chưa có screen spec (ứng viên S51+)

| Route | Vai trò | Nội dung | Bằng chứng |
|---|---|---|---|
| `/verify-email` | Guest | Xác minh email bằng link hoặc mã 6 số | `apps/storefront/src/app/verify-email/` |
| `/staff/invitation` | Nhân viên được mời | Nhận lời mời, đặt mật khẩu (hoặc tách khỏi S08) | `apps/staff/src/app/staff/invitation/` |
| `/system/staff/new` | System Admin | Add employee (hoặc gộp vào S48) | `apps/staff/src/app/system/staff/new/` |
| `/system/customers` | System Admin | Customer accounts, chỉ đọc | `apps/staff/src/app/system/customers/page.tsx` |
| `/admin/customers`, `/admin/customers/{id}` | Sales Admin | Danh bạ và hồ sơ khách hàng CRM | `apps/staff/src/app/admin/customers/` |
| `/consultant/customers`, `/consultant/customers/{id}` | Sales | Như trên, phạm vi Sales | `apps/staff/src/app/consultant/customers/` |
| `/admin/pipeline/case/{id}`, `/consultant/pipeline/case/{id}` | Sales Admin / Sales | Case page của lead hoặc đơn | `apps/staff/src/app/admin/pipeline/case/` |
| `/admin/products/categories` | Sales Admin | Quản lý danh mục | `apps/staff/src/app/admin/products/categories/` |
| `/consultant/products` | Sales | Danh sách sản phẩm chỉ đọc | `apps/staff/src/app/consultant/products/page.tsx` |
| `/consultant/contracts`, `/consultant/contracts/templates/{id}` | Sales | S43/S45 chỉ đọc (có thể ghi vào S43–S45 thay vì màn hình mới) | `apps/staff/src/app/consultant/contracts/` |
| `/admin/design-requests` | Sales Admin | Admin triage yêu cầu thiết kế (xem C-05) | `apps/staff/src/app/admin/design-requests/` |
| Staff `/profile`, `/profile/change-password`, `/notifications` | Staff | Có thể ghi vào S11/S12/S13 thay vì màn hình mới | `apps/staff/src/app/profile/`, `notifications/` |

Không cần spec: `/auth/callback` (trang kỹ thuật nhận phiên), staff `/` (chuyển hướng), `/mockup-3d` (prototype).

### 4.3 Màn hình có nội dung lệch (route khớp)

- S01: trang kể chuyện mới; bỏ quảng cáo flexible 5%.
- S03: bản đồ ghim, Zalo, email, mạng xã hội, các bước chuẩn bị (xem MFG-04).
- S04: Reseller Shop trong nội dung.
- S13: hai portal, mở khi bấm, gộp theo đơn.
- S14/S15: showroom, Dony AI bắt buộc đăng nhập, lịch sử hội thoại.
- S16–S19: danh mục, giá bậc mới, vùng cấm in.
- S20–S23, S25: xem MFG-05.
- S24, S26, S29: dịch vụ thiết kế offline, email liên hệ, quy tắc "Add final design" theo stage.
- S27, S28: stage, tab, thẻ, kéo thả, case page, popup Assign, Add lead, tự làm mới.
- S30, S33: prefill, đơn giữ file và lựa chọn in, chuyển tới S31 khi đủ điều kiện batch.
- S31: đang dùng cho Batch v5.1 (spec ghi đã bỏ).
- S34, S35: thẻ có tiến độ, đặt lại, yêu cầu huỷ, Pay and cancel, batch panel, hợp đồng trong trang đơn.
- S40–S42: thanh toán mô phỏng, `SERVICE_FEE`.
- S43–S45: mẫu theo ngôn ngữ, PDF thật, khôi phục phiên bản, Sales chỉ đọc.
- S46: batch console.
- S47: route con, phân khúc Individual.
- S48: Add employee là trang riêng; nhiều vai trò một tài khoản (spec đã có role set).
- S49: bỏ tham chiếu chính sách merge v4.
- Ảnh `docs/spec/screens/img/` đều là ảnh cũ (64 file); S02-01 không còn trang để chụp.

### 4.4 Kết quả bước 2 (2026-12-22)

- Màn hình mới: S51 Customer accounts `/system/customers`; S52 Product Categories `/admin/products/categories`; S53 Sales Product List `/consultant/products`; S54 Sales Pipeline Case Page `/admin/pipeline/case/{id}`, `/consultant/pipeline/case/{id}`; S55 Customer Directory `/admin/customers`, `/consultant/customers`; S56 Customer Profile `{…}/customers/{id}`; S57 Design Request Triage `/admin/design-requests` (C-05). Bảng màn hình trong MFG-03, 04, 05, 08 đã trỏ tới các file này.
- Gộp vào spec cũ thay vì tạo mới: `/verify-email`, `/auth/callback` → S04; `/staff/invitation` → S08; `/system/staff/new` → S48; staff `/profile`, `/profile/change-password`, `/notifications` → S11/S12/S13; `/consultant/contracts`, `/consultant/contracts/templates/{id}` → S43/S45 (Sales chỉ đọc).
- Route đã kiểm tra: S32 là `/orders/merge/terms` (không phải `/merge-terms`), trang vẫn tồn tại nhưng không còn link tới (C-02). S38 không có trang `/contracts/{id}`; hợp đồng là mục `#contract` trong `/orders/{id}` (S35), PDF ở `/api/orders/{id}/contracts/{contract_id}/pdf`.
- Không xoá màn hình nào. S02 ghi đã bỏ (C-01); S36/S37 ghi là route chuyển hướng vào Sales Pipeline (C-04); S32 ghi trang sót (C-02). S31 dùng lại làm bước Order alone / Join a batch; S46 đổi thành Production Planning `/admin/production-planning`.
- Mọi trang trong `apps/storefront/src/app` và `apps/staff/src/app` (trừ `/mockup-3d`, staff `/` chuyển hướng theo vai trò) đều có screen spec.
- Mục "Owner decision …" cũ đã gộp vào thân spec rồi xoá. Màn hình mới chưa có ảnh (để bước 3).
- Chưa sửa `docs/spec/docs/screen-list.md` (bước 4).

### 4.5 Kết quả bước 4 (2026-12-22)

- `docs/spec/docs/screen-list.md`: 57 màn hình S01–S57, route và nhãn MVP lấy từ trường Route/Priority của screen spec bước 2. Theo nhãn: Must 22, Should 16, Could 17, Won't 2. 54 màn hình có trang, mục, chế độ hoặc hộp thoại trên web; S02 đã bỏ, S36/S37 chỉ chuyển hướng. Thêm mục "Totals" cuối file.
- `docs/spec/docs/function-list.md`: viết lại mọi dòng theo FR và bảng Input/Output của spec MFG bước 1 (thanh toán mô phỏng, thông báo chỉ trong app, Supabase Auth gửi email, pipeline mới, Batch v5.2). Tổng 120 mã chức năng (trước là 111): thêm 9 mã DBIZ3 `F-ACC-009`, `F-PROD-015..017`, `F-DES-022`, `F-PAY-007`, `F-PAY-008`, `F-SALES-009`, `F-SALES-010`; 6 mã giữ dòng nhưng ghi Retired (`F-DES-017`, `018`, `021`, `F-SYS-003..005`); còn 114 mã đang dùng. Bảng tổng ở cuối file.
- Mã mới được ghi vào cột "DBIZ2 Subfunction ID" của FR tương ứng và bảng truy vết trong MFG-03, 04, 05, 06, 08. MFG-10 không có cột này: thêm dòng "FR to function" ở mục 11 (F-MER-001..007 giữ ID, đổi nội dung sang Batch).
- Use case cho mã mới: dùng use case có sẵn gần nhất (F-PROD-015 → UC-G05, F-PROD-016 → UC-C23, F-PROD-017 → UC-G01, F-DES-022 → UC-C01, F-PAY-007 → UC-C07, F-PAY-008 → UC-S04, F-SALES-009 → UC-S02, F-SALES-010 → UC-S01). `F-ACC-009` (Customer accounts) chưa có use case phù hợp, ghi "—". Priority High/Medium/Low của mã mới do bước 4 xếp (chỉ là mức quan trọng trong module, không phải quyết định phát hành).

Việc cho bước sau (chưa sửa ở bước 4):

- Bước 5: `architecture/use-case.md` chưa có 9 mã mới và chưa ghi 6 mã retired; cần quyết định có tạo use case cho Customer accounts (`F-ACC-009`) không. PRD còn số cũ: S31 là Could (C-8) trong khi screen spec là Should; SH-1 cho Guest xem so sánh; SH-5 "front/back views first"; M-10 VNPay; C-8 còn S32 và "Order merge"; M-2 "no invitation acceptance". `docs/build/development-plan.md` dòng 115 còn "111 chức năng, 50 màn hình" (bước 7).
- Bước 8: S40, S41, S42 ghi "Belongs to module MFG-07" (đổi ở `5d2c3406`) nhưng MFG-06 mục 7 và FR-004/005 sở hữu thanh toán; screen-list ghi MFG-06. Bảng màn hình MFG-04 ghi S03 là Must, screen spec S03 và screen-list ghi Should. MFG-05 dùng `UC-C02` cho "Design product" (mục 4.2, 11) trong khi function-list và use-case.md dùng `UC-C01`. MFG-03 FR-004 vẫn còn chữ "outbox event" dù mục 6 ghi đã bỏ outbox; function-list ghi theo bảng Input/Output (không outbox).

### 4.6 Kết quả bước 5 (2026-12-22)

- `architecture/use-case.md`: thêm 9 mã DBIZ3 vào use case như bước 4 đã gán; ghi 6 mã retired; thêm **UC-S12 View customer accounts** cho `F-ACC-009` (MFG-03, System Admin); UC-S10 Backup & restore ghi Retired. Đổi tên (giữ ID, ghi "formerly"): UC-C03, UC-S03 (thiết kế offline), UC-C06, UC-C16, UC-C17, UC-C18 (Batch). UC-G04 actor chính là Member (Dony AI cần đăng nhập). Thêm bảng tổng: 53 use case (52 đang dùng, 1 retired). `function-list.md` đổi cột Use Case ID/Function name cho khớp (F-ACC-009 → UC-S12); MFG-03 mục truy vết ghi UC-S12.
- `context.md`, `system-configuration.md`: vẽ lại theo hiện trạng: hai app Next.js trên Vercel, Supabase PostgreSQL/Auth/Storage, pg_cron (order timer 5 phút), bốn workflow n8n (Dony AI, tách nền, thử đồ, Analytics Explainer) gọi OpenAI và Pinecone; thanh toán mô phỏng, không VNPay; chỉ Supabase Auth gửi email; Business Buyer và Individual, bỏ Reseller Shop cho bản ghi mới; không có sao lưu/khôi phục.
- `usage-flow.md`: luồng mới (dịch vụ thiết kế offline qua lead, S31 Order alone/Join a batch, mẫu bắt buộc từ 50 áo, ký hợp đồng có mật khẩu và mã 10 phút, thanh toán mô phỏng, xác nhận nhận hàng tự động 3 ngày, huỷ và yêu cầu huỷ, batch); thao tác đơn của staff ở S54.
- `sequence.md`: viết lại SD-02, SD-03, SD-05A, SD-05B, SD-05C (đăng thiết kế cuối, thay cho vòng duyệt phiên bản đã retired), SD-07 đến SD-12, SD-14 (bỏ backup/restore); thêm SD-04A Dony AI; SD-13A ghi I-01 đã giải quyết. 23 khối Mermaid đều parse và render được bằng mermaid 11 (Chromium của Playwright).
- `docs/spec/README.md`, `docs/prd.md`: thêm vấn đề, người dùng mục tiêu, giá trị cốt lõi, phạm vi MVP. Số liệu: 12 module, 53 use case (52 đang dùng), 120 mã chức năng (114 đang dùng), 57 màn hình (54 có trên web); theo nhãn Must 22, Should 16, Could 17, Won't 2, khớp `screen-list.md`. PRD: M-1..M-11 viết lại theo web (thanh toán mô phỏng, ký có mật khẩu và mã, thông báo chỉ trong app, S36/S37 chuyển hướng vào S54); mục 2.1 ghi MFG-06 BR-019 đã retired; SH-1 (Dony AI cần đăng nhập), SH-5 (3D/ảnh), SH-10 (S02 đã bỏ); thêm SH-12 (S31); C-6 giữ ID, ghi đã chuyển vào M-7; C-8 thành Production Planning; mục 5 ghi S49/S50 đã có trên web; thêm mục 7 "Label changes after approval". Bảng baseline 1.2 giữ nguyên làm lịch sử.
- Mỗi mã chức năng đang dùng đều nằm trong ít nhất một dòng PRD.

Việc cho bước sau (chưa sửa ở bước 5):

- Bước 8: `F-CONTR-005` vẫn nằm trong cả UC-C10 và UC-C14 (có từ trước). Các mục cũ ở bước 4.5 (S40–S42 ghi MFG-07, S03 Must/Should, MFG-05 dùng UC-C02 cho "Design product", MFG-03 FR-004 còn "outbox event") vẫn còn.

### 4.7 Kết quả bước 6 (2026-12-22)

- Nguồn: chạy lại 183 file `supabase/migrations/*.sql` theo thứ tự (bộ phân tích pglast), lấy bảng, cột, CHECK, unique, khoá ngoại của schema `app_private`. Kết quả 102 bảng: 74 nghiệp vụ, 12 legacy (bảng sản xuất v4.2 và vòng duyệt thiết kế đã retired, giữ cho bản ghi cũ), 16 kỹ thuật (giới hạn đăng nhập/đăng ký/xác minh, idempotency, outbox, session, token, AI budget/lease, bộ đếm số đơn).
- `data/03-erd.mmd`: vẽ lại chỉ với 74 bảng nghiệp vụ (tên bảng thật, viết hoa), 122 quan hệ, mỗi quan hệ có chú thích cột, migration và mục spec; đầu file liệt kê 16 bảng kỹ thuật và 12 bảng legacy được lược; cột "ai làm" (decided_by, actor…) và link file phụ không vẽ. Bản nhúng trong `04-data-model.md` giống hệt. Cả hai parse và render được bằng mermaid 11.17.2 (Chromium của Playwright).
- `04-data-model.md`: catalogue 102 bảng theo tên thật, có thuộc tính, value set từ CHECK, khoá, quy tắc chính và migration; kiểu dữ liệu lấy từ migration; mục xung đột ghi các quyết định 2026-11 đã bị code thay (có bảng huỷ đơn, size quantity và signature evidence là JSON, bỏ order quote cycle); natural key theo unique trong migration; ownership 12 module; mục kiểm tra số lượng.
- `data-model-MFG-01..12.md`: sinh lại từ migration: bảng sở hữu (loại, entity spec), kiểu từng cột, migration tạo/sửa, mọi khoá ngoại vào/ra module, bảng seed tương ứng (hoặc "None yet (C-19)").
- `01-entity-dictionary.md`: cột Aliases ghi bảng lưu entity; thêm PrintShape, ProductVariantImage, SubcategoryModelImage, FinalDesignFile, DesignServiceCancellation, OrderDesignFiles, CancellationRequest, SalesCaseFirstOrder, SigningChallenge, Batch, BatchRegistration, BatchJoinBlock, BatchSettings, ProductionHoliday; ghi legacy/retired/không có bảng (SearchSynonymSet trong repo, AnalyticsEvent, Backup, RestoreJournal, size quantity, quote cycle, signature evidence).
- `02-crud-matrix.md`: thêm F-ACC-009, F-PROD-015..017, F-DES-022, F-PAY-007/008, F-SALES-009/010; F-MER-001..007 theo Batch; F-DES-017/018/021 và F-SYS-003..005 ghi retired; cập nhật coverage và anomalies.
- `06-edge-case-register.md`: thêm mục ràng buộc trong database và mục giá trị seed không còn khớp migration.
- `07-end-to-end-traceability.md`: tên bảng thật; thêm dòng MFG-03 FR-009, MFG-04 FR-026–028, MFG-05 FR-022, MFG-06 FR-007–008, MFG-08 FR-009–010; MFG-10 theo Batch; TR-03 ghi legacy. `check_end_to_end_traceability.py` PASS (trước bước 6 lỗi thiếu MFG-03 FR-009).
- `check_data_package.py` FAIL: "logical catalogue count is 102, expected 75". Seed (`data/seed/`), schema SQLite (`data/schema/`) và checker vẫn theo mô hình 75 bảng 2026-11; bước này không được sửa `data/seed/` (C-19).
- Không sửa: `data/README.md`, `data/05-review.md`, `data/schema/`, `data/tools/`, `data/seed/`.
- Database thật (Supabase `weavelink-database`) lệch với migration trong repo: có migration chỉ ở remote (ví dụ `add_lead_form`, `batch_hidden_products`, `catalog_english_content`, `design_service_cancellations`, `design_service_pay_and_cancel`, `dony_quote_requests`, `expand_catalog_colours`, `lead_account_invite`, `pipeline_card_contact`, `sample_dispatch_grant`, `staff_design_options_print_rules` và khoảng 10 cái khác) và có migration chỉ ở repo (`both_sides_on_final_design`, `cancel_pay_and_cancel`, `catalog_print_zones`, `order_contract_design_fee`, `publish_both_print_sides`, `restore_design_print_side`, một bản `cancellation_requests`). Data model theo migration trong repo (C-21).

### 4.8 Kết quả bước 7 (2026-12-22)

- `docs/build/development-plan.md`: thêm §0.1–§0.6 ở đầu file, phần cũ giữ làm lịch sử (§0.1–§0.6 áp dụng khi khác). §0.1 bảng đối chiếu Spec Kit: constitution → `.specify/memory/constitution.md`, spec → `docs/spec/` + `docs/prd.md`, data model → `data/`, plan và tasks → file này, test case → `docs/testing/`, bằng chứng → build log. §0.2 kiểm tra constitution với cách nhóm làm. §0.3 kiến trúc hiện tại (Next.js 16.4.6, `packages/auth`, `packages/domain`, Supabase, pg_cron, n8n `group-b-final`, thanh toán mô phỏng, chỉ Supabase Auth gửi email, không backup). §0.4 danh sách 63 task (55 task theo module: 21 Done, 33 Done có việc còn mở, 1 Not started; 8 task chung) có trạng thái và bằng chứng code/build log; 2 dòng Retired (MFG-05 FR-017/018/021, MFG-12 FR-003–005). §0.5 bảng truy vết module → FR → task → test case phủ đủ FR của 12 module (FR theo spec bước 1). Sửa dòng "111 chức năng, 50 màn hình, 66 bảng" thành số hiện tại; thêm ghi chú ở §3 và §6 trỏ về §0.3/§0.4.
- Trạng thái chỉ ghi "Done" khi có code và test chạy được hoặc mục build log. Không task nào ghi Done chỉ dựa vào spec. Một task "Not started" theo module: T10-5 (hạn T − 5/T − 1, hiệu lực mẫu 30 ngày, ngày giao trong hợp đồng; C-11, C-12).
- Bằng chứng test mới: chạy `node --conditions=react-server --test` trên 92 file `tests/*.test.mjs` (trừ `scaffold`, cần build mới) tại `23d0da84`: 496/496 pass. Lần chạy đủ gần nhất trong build log: `npm test` 498/498 (2026-12-21). Không chạy build, không gọi dịch vụ ngoài.
- Không sửa constitution (sửa phải qua PR có hai người duyệt); chỗ lệch ghi ở C-22, C-23. Không sửa `docs/build/build-log.md` (phiên điều phối ghi sau bước 8), `tools/aut_cases.mjs`, `docs/testing/`, AGENTS.md.

### 4.9 Kết quả bước 8 (2026-12-22)

Kiểm tra bằng script (không sửa code ứng dụng) trên `docs/spec/`, `docs/prd.md`, `data/*.md`, `data/03-erd.mmd`, `docs/build/development-plan.md`, `README.md`, `weavelink-guideline.md`:

- Link và ảnh: mọi link tương đối, anchor và ảnh trong 102 file đều mở được; 71 ảnh trong `docs/spec/screens/img/` đều được dùng, đều là PNG hợp lệ. Chỉ `S02-01` và `S31-01` không phải 1440 × 900 (ảnh cũ, xem mục 7).
- ID: không trùng screen, function, use case, FR/BR, SD; mọi `F-…`, `S..`, `UC-…`, `SD-…`, `MFG-xx FR/BR/SC-…` được nhắc tới đều tồn tại (F-DA-005 cố ý không cấp). Mỗi mã chức năng nằm đúng use case của dòng function-list; mỗi FR của 12 module có trong `data/07-end-to-end-traceability.md` và bảng §0.5 của development plan; mỗi FR trong mục "Linked requirements" của screen spec có trong module tương ứng.
- Số liệu khớp ở PRD, README spec, screen-list, use-case, function-list, data và development plan: 12 module, 53 use case (52 đang dùng), 120 mã chức năng (114 đang dùng), 57 màn hình (54 có trên web; Must 22, Should 16, Could 17, Won't 2, đếm lại từ trường Priority), 102 bảng (74 trong ERD, 122 quan hệ, 183 migration). Nhãn FR trong spec khớp mục M/SH/C/Won't của PRD; nhãn màn hình trong PRD khớp screen spec.
- Route: mọi route trong screen-list, screen spec, spec MFG, architecture, function-list và PRD đều có trang hoặc API trong `apps/*/src/app`; route cũ (`/merge-terms`, `/admin/merge-batches`, `/contracts/{id}`) chỉ còn trong câu ghi "không dùng".

Đã sửa:

- S40, S41, S42: module là MFG-06 (trước ghi MFG-07); mục Linked requirements trỏ MFG-06 FR-004, FR-005, FR-007. S42: quy tắc hoàn tiền theo code (tiền hoàn của DEPOSIT trừ phí giữ lại khi duyệt huỷ, MFG-06 BR-013), chữ "No partial refunds" trên trang ghi là chỗ lệch (C-26).
- MFG-04 bảng màn hình: S03 là Should (khớp screen spec, screen-list, PRD SH-10); S02 ghi "Should — removed 2026-12-20" như screen-list.
- MFG-05: "Design product" dùng `UC-C01` (mục 2, tiêu đề SD-05A, mục 11); `UC-C03` đổi tên theo use-case.md ("View designs and design requests") ở MFG-05 và `sequence.md`.
- MFG-03 FR-004: bỏ "outbox event"; ghi Supabase Auth gửi email lời mời (FR-003), khớp function-list.
- `use-case.md`: `F-CONTR-005` chỉ thuộc UC-C10 (bỏ khỏi UC-C14 và UC-C13), sửa câu ghi chú cuối.
- Dòng truy vết "Screens": MFG-03 thêm S51; MFG-06 bỏ S32 (đã bỏ khỏi bảng màn hình ở bước 1); MFG-08 thêm S54, S55, S56.
- S14: trường Mockup image liệt kê đủ 5 ảnh đã nhúng.
- `data/07-end-to-end-traceability.md`: dòng MFG-10 theo FR thật (FR-004–005, FR-007–008 → S46; FR-006 → batch panel S35, không gửi thông báo); trước đó FR-008 không có dòng nào và FR-006/FR-007 bị đảo. Checker không bắt được vì MFG-10 không có cột mã chức năng. `check_end_to_end_traceability.py` PASS.
- `data/README.md`: mô tả ERD (74 bảng nghiệp vụ, 122 quan hệ), data model (102 bảng theo migration) và seed (vẫn 75 bảng, C-19).
- `docs/build/development-plan.md`: sửa anchor hỏng tới `integrations/n8n/README.md` (mục đã đổi tên "Source account restored on 6 December 2026"); §0.5 thêm dòng T10-5 (MFG-10 BR-012) để mọi task theo module có dòng truy vết.

Còn lại (không sửa, đã có trong "Cần hỏi" hoặc là lịch sử):

- Screen spec nhắc module khác ở trường "Belongs to module" để chỉ dữ liệu nhúng (S27/S28 ↔ MFG-06, S35 ↔ MFG-09, S36/S37 ↔ MFG-08, S54 ↔ MFG-05/06/07) mà bảng màn hình của module đó không có dòng riêng; đây là mô tả nhúng, không phải chủ sở hữu.
- Số cũ chỉ còn trong phần lịch sử: `data/05-review.md` (74/75 bảng của 2026-11), development plan mục 1 và R5 ("50 screen specs"), PRD 1.2 (VNPay trong baseline đã duyệt), `function-list.md` ("trước là 111").
- `node tools/aut_cases.mjs --check` vẫn lỗi 6 file test chưa gán case (C-24); `check_data_package.py` vẫn lỗi số bảng (C-19).
- Ảnh S02-01, S31-01 vẫn là ảnh cũ (mục 7).

## 5. Tài liệu tổng hợp và dữ liệu

- `docs/spec/docs/screen-list.md`: route S32, S36, S37, S38, S46 sai; S02 còn Should; S31/S32 ghi Could theo v4; thiếu các trang ở 4.2.
- `docs/spec/docs/function-list.md`: F-SYS-006 còn chính sách merge v4; thiếu chức năng cho danh mục, customer CRM, case page, Customer accounts, cancellation request, batch policy.
- `docs/spec/README.md`, `docs/prd.md`, `docs/spec/docs/architecture/context.md`: còn VNPay như cổng thật (README 4, PRD 3, context 1), About Dony (PRD 2, README 2), Reseller Shop (README 4, PRD 1, context 2); chưa có Individual (B2C).
- `data/` (đã xử lý ở bước 6, xem 4.7; seed còn C-19): chưa có các bảng `batch_registrations`, `batch_settings`, `batches`, `cancellation_requests`, `catalog_account_conversations`, `design_service_cancellations`, `design_version_mockups`, `order_design_files`, `production_holidays`, `sales_case_first_orders`; chưa có `design_requests.contact_email`, `catalog_print_zones`. Data cập nhật lần cuối ở `7e7b3f33` (2026-12-18).

## 6. FR/BR đã thêm, đổi, bỏ

### MFG-01 (v1.1)
- Đổi: FR-003 (Supabase Auth gửi email xác minh; nhận link ở `/auth/callback` hoặc mã ở `/verify-email`), FR-004 (nhận lời mời ở `/staff/invitation`), FR-005 (403 `EMAIL_NOT_VERIFIED` khi đúng mật khẩu nhưng chưa xác minh; chuyển nhân viên về trang theo vai trò), FR-009 (yêu cầu khôi phục gắn portal, Supabase gửi email; bỏ "retry 1/5/30 phút"), FR-012 (20 dòng/trang cố định, lọc All/Unread, ẩn sự kiện do chính người đọc gây ra, gộp theo đơn cho staff, bấm là đánh dấu đã đọc), FR-013 (thêm "mark all read"), BR-005 (token do Supabase Auth phát).
- Thêm: BR-009 (giới hạn: đăng nhập 5 lần/15 phút theo tài khoản và IP; đăng ký 10/IP/giờ; gửi lại xác minh và khôi phục 3/email và IP/giờ), BR-010 (ẩn và gộp thông báo). US-1.5, US-1.6, US-2.6, US-2.7, US-6.4, US-6.5; SC-004, SC-005.
- Bỏ: "durable email outbox" và email thứ cấp cho thông báo (không có email nghiệp vụ); "MVP không có giao diện mời nhân viên"; Reseller Shop trong phạm vi (thay bằng Individual buyer).

### MFG-02 (v1.1)
- Đổi: FR-001 (trả full_name, email, pending_email, role, roles, version), FR-002 (email chỉ đọc ở storefront), FR-003 (đổi tên cả hai portal; đổi email chỉ portal staff, 202, 409 `EMAIL_IN_USE`/`VERSION_CONFLICT`), FR-005 (sai mật khẩu hiện tại 403 `REAUTHENTICATION_FAILED`; mật khẩu mới trùng mật khẩu cũ 422), BR-003 (chỉ nhân viên), BR-004 (Supabase Auth gửi email xác nhận; bỏ "notify old/new" do hệ thống gửi).
- Thêm: US-3.4 (khách không đổi email), SC-004. Phạm vi: S11/S12 đã phát hành ở cả hai portal.
- Bỏ: "ẩn route profile đến khi phát hành"; Buyer Organization / Reseller Shop trên profile. Xem C-09.

### MFG-03 (v1.3)
- Thêm: FR-009 (DBIZ3 extension, danh sách Customer accounts chỉ đọc `/system/customers`), US-1.5 (gửi lại lời mời), US-2.5 (có việc đang mở thì không tạm ngưng được), US-5, SC-004, SC-005.
- Đổi: FR-001 (20 dòng/trang trên S48, page_size 10/20/50, lọc mặc định ẩn Deleted), FR-003 (Supabase Auth gửi email; trạng thái Delivered/Failed/Pending), FR-004 (trang riêng "Add employee" `/system/staff/new`, 1–3 vai trò, Idempotency-Key bắt buộc), FR-007 (xác nhận bằng cách gõ lại work email), BR-002 (Invited chỉ thành Active khi nhận lời mời), BR-005 (áp dụng cho cả tạm ngưng), BR-007 (Individual buyer; Reseller Shop chỉ còn bản ghi cũ).
- Bỏ: "MVP chưa có giao diện quản lý nhân viên/nhận lời mời; tài khoản dựng sẵn"; email outbox.

### MFG-04 (v1.5)
- Thêm: FR-026 (lịch sử Dony AI theo tài khoản, nhiều cuộc hội thoại, câu hỏi gợi ý), FR-027 (quản lý danh mục `/admin/products/categories`), FR-028 (Sales xem danh sách sản phẩm chỉ đọc `/consultant/products`); BR-018 (giá vốn tuỳ chọn, mọi bậc giữ biên 30%), BR-019 (Dony AI chỉ cho khách đã đăng nhập), BR-020 (mã danh mục cố định, không xoá); US-11, US-12; tiêu chí chấp nhận cho US-1 (showroom, lọc tại chỗ, 360° 24 ảnh, >499 liên hệ báo giá); SC-008; entity CatalogCategory.
- Đổi: FR-001 (Home kể chuyện, Contact chỉ đọc có bản đồ/Zalo/email/mạng xã hội, `/about` chuyển về `/`; bộ lọc và sort thật), FR-018 (chỉ khách đăng nhập, theo compare group), FR-020 (mọi thao tác chat cần đăng nhập, 401), BR-002 (MOQ 10..capacity), BR-007 (S19 = bề mặt áo đã hiệu chỉnh + vùng cấm in; bỏ "3D excluded"); US-9/US-10 (chat thống nhất, chính sách qua workflow hoặc câu trả lời cố định); §5.5 (hội thoại lưu theo tài khoản thay cho TTL 30 phút; ngân sách và tối đa 2 lời gọi AI đồng thời); mục "Deferred merge product policy" thành "Production fields used by MFG-10 Batch"; ChatSession/ChatMessage theo bảng `catalog_account_conversations`; câu hỏi mở #2, #3 đã giải quyết (index trong ứng dụng, synonym trong repo).
- Bỏ: Guest xem kết quả so sánh không cần đăng nhập; S02 About trong điều hướng (ghi là đã bỏ, xem C-01).

### MFG-05 (v1.6)
- Gộp mục "Owner decision 2026-12-20" vào thân rồi xoá mục đó; viết lại §5.4 thành "Final design publication and imports".
- Đổi: FR-005/FR-006 (loại người mua BusinessBuyer/Individual, SĐT/Zalo bắt buộc, email liên hệ bắt buộc, công ty, số lượng, giờ liên hệ), FR-007 (Sales owner của lead hoặc Sales Admin đánh giá, từ Design & Spec; đánh giá lại khi phí chưa được chấp nhận), FR-008/FR-011 (thông báo trong app, không outbox email), FR-010 (đăng thiết kế cuối: file, lựa chọn in, chỉ khi request Assigned/InProgress và lead ở Assigned/Contacted/Design & Spec), FR-013 (huỷ chưa phân công: miễn phí; đã phân công: lý do + phí đã chấp nhận ghi là đã trả mô phỏng), FR-015 (3D cho 4 kiểu, 360°, 4 Shaped views, PDF duyệt), FR-016 (chụp camera, giữ nhiều ảnh khi trang mở, nhãn "Earlier design", tải về), BR-001, BR-002, BR-003, BR-005, BR-012; US-1 (tiêu chí S20: chữ thành ảnh, vùng cấm in, Quick placement, khoá, cảnh báo <150 dpi, Save giữ ở editor, Save & order), US-3 (bộ lọc Product/Status, lưới/bảng, các nhãn "Product updated"), US-4, US-5 (đăng thiết kế cuối), US-7, US-8.
- Thêm: FR-022 (DBIZ3 extension, chặn vùng cấm in ở Design/Save/đặt hàng), BR-013 (vùng cấm in), BR-014 (cổng stage cho đăng thiết kế và đánh giá), BR-015 (tự thiết kế phải lưu lại khi đổi phiên bản sản phẩm; thiết kế của Dony vẫn đặt được); entity FinalDesignFile, DesignServiceCancellation; SC-007, SC-008; ghi chú pilot tay áo polo (C-08) và trang `/admin/design-requests` (C-05).
- Bỏ (giữ ID, đánh dấu Retired): FR-017, FR-018, FR-021 (vòng duyệt/feedback/trả lời trong web); "3D excluded"; Reseller Shop/B2B2C thay bằng Individual.

### MFG-06 (v2.2)
- Gộp ba mục "Owner decisions 2026-12-16/17/18" vào FR/BR rồi xoá các mục đó. Bỏ VNPay: thanh toán mô phỏng ("Simulate success/failure"), hoàn tiền do Sales Admin ghi kết quả mô phỏng; thông báo chỉ trong app.
- Đổi: FR-001 (điểm đặt hàng, đặt lại, lý do không đặt lại được, điền sẵn từ đơn gần nhất), FR-002 (báo giá 30 phút có phí mẫu, không còn giảm giá merge), FR-003 (file thiết kế riêng của đơn, tạo Lead In, ghi nhận mẫu đã giao), FR-004 (thêm mục đích SERVICE_FEE, kết quả mô phỏng), FR-005 (đối soát thủ công, yêu cầu và ghi kết quả hoàn tiền), FR-006; BR-001 (bỏ qua mẫu → PendingContract), BR-002 (mẫu bắt buộc miễn phí từ 50 áo), BR-005, BR-006, BR-007 (Sales Admin xác nhận thay khách), BR-008, BR-009 (DEPOSIT, BALANCE, SERVICE_FEE), BR-010, BR-012 (phí ship lấy từ cấu hình MFG-12, mặc định 30000; thêm sample_fee), BR-013 (huỷ trực tiếp, yêu cầu huỷ, phí dịch vụ, giữ phí khỏi tiền hoàn), BR-014, BR-015 (phí mẫu 2 × giá bậc 10–49 + phụ phí; lần sửa đầu miễn phí), BR-016; bảng chuyển trạng thái; US-1..US-4 viết lại có mã lỗi; US-5 thành "Cancel an order", thêm US-6 (đối soát và hoàn tiền); entity Quote, BuyerOrganization, Order, PaymentTransaction; S31/S34–S37/S40–S42.
- Thêm: FR-007 (huỷ và yêu cầu huỷ), FR-008 (bộ hẹn giờ đơn 5 phút), BR-020 (hạn phản hồi mẫu, chỉ cảnh báo), BR-021 (loại người mua, liên hệ, người ký, CCCD 4 số cuối), BR-022 (file thiết kế của đơn), BR-023 (đơn tạo lead); entity OrderRefund, CancellationRequest, OrderDesignFiles, OrderBuyerId; SC-005..SC-007; câu hỏi mở #3 (C-10).
- Bỏ (giữ ID, ghi Retired): BR-011 (merge v4, thay bằng Batch v5.1), BR-019 (quy tắc rút gọn MVP; luật đầy đủ đã chạy). Bỏ S32 khỏi bảng màn hình (xem C-02), Reseller Shop cho đơn mới.

### MFG-07 (v2.2)
- Bỏ phần rút gọn MVP (MFG-06 BR-019): huỷ được tới `Confirmed`, hoàn tiền mô phỏng, tự xác nhận nhận hàng 3 ngày, cảnh báo quá hạn. Thông báo chỉ trong app (bỏ outbox/email). Staff xem và thao tác đơn trong Sales Pipeline (List view và case page tab Order); `/admin/orders` và `/admin/orders/{id}` chuyển hướng.
- Đổi: FR-001 (thẻ đơn có thanh 6 bước và bước tiếp theo, tìm theo một phần mã đơn hoặc tên sản phẩm, 20/trang, lỗi 422 `INVALID_FILTER`), FR-003 (huỷ trực tiếp hoặc qua yêu cầu huỷ, Sales Admin duyệt/từ chối, huỷ có tính phí dịch vụ), FR-004, FR-005 (Sales Pipeline, Sales chỉ đọc), FR-006 (mọi thao tác chỉ Sales Admin, gồm ghi mẫu đã giao, bằng chứng giao hàng, xác nhận thay khách, đính kèm bản vẽ kỹ thuật), FR-007; BR-001, BR-002 (theo Batch v5.1), BR-003 (hoàn tiền mô phỏng, ghi kết quả), BR-004 (403 cho Sales); US-1 (thẻ, trạng thái rỗng, bộ lọc), US-2 (8 tiêu chí theo luồng yêu cầu huỷ), US-3 (nhãn nút trên case page, bản vẽ kỹ thuật); entity Order, Notification; màn hình S34–S37.
- Thêm: SC-004 (mọi nhánh huỷ), SC-005 (Sales không thao tác được); câu hỏi mở #2 (C-04) và #3 (C-10).
- Bỏ: quyền thao tác của Sales "ngoài MVP"; lọc mã đơn khớp chính xác; quy tắc flexible/merge v4 trong BR-002.

### MFG-08 (v1.4)
- Pipeline mới: Lead In → Assigned → Contacted → Design & Spec Alignment → Proposal / Quotation → Sample & Contract → Closed Won / Closed Lost; bỏ Qualified (giữ trong lịch sử). Từ Proposal trở đi lead đi theo trạng thái đơn. Module đã có trên web (không còn "chưa xây"); thông báo trong app.
- Đổi: FR-001 (Board/List, tab All customers / B2B – Business Buyer / B2C – Individual Buyer / Unclassified, một thẻ mỗi lead và mỗi đơn, đánh dấu đơn chưa có Sales sau 24 giờ), FR-003 (+ Add lead, phân loại khi còn ở Lead In), FR-004, FR-005, FR-008 (sửa hồ sơ lead và design route, danh sách mã lỗi); BR-001 (khách tự khai loại khách trên yêu cầu thiết kế/đơn; Unclassified không giao được), BR-006, BR-007, BR-009 (bảng stage theo trạng thái đơn), BR-010 (danh sách lý do lost, chặn khi còn đơn đang chạy, reopen tới Contacted/Design & Spec/Proposal); bảng cổng 5.3 (Contacted không còn cổng; Design & Spec → Proposal cần product interest, số lượng, hạn, design route và ReadyForQuotation; summary không bắt buộc — quyết định 2026-12-22); US-1 (popup Assign, Add lead, phân loại), US-2 (8 tiêu chí kéo thả, cổng, lost, reopen, tự làm mới 15 giây/dừng sau 5 phút); entity Consultation; mục 12 (enum stage, customer_model).
- Thêm: FR-009 (case page), FR-010 (hồ sơ khách hàng CRM chỉ đọc), BR-012 (đơn hoặc yêu cầu đầu tiên tạo Lead In), US-4, US-5, SC-006; câu hỏi mở #7 (C-03); hai dòng màn hình chưa có screen spec.
- Bỏ: stage Qualified và cổng của nó; B2B2C/Reseller Shop cho lead mới; câu "MVP seed assignment, chưa có S27/S28"; ghép lead tiềm năng bằng email (Add lead chỉ chọn khách đã đăng ký).

### MFG-09 (v2.2)
- Gộp mục "Owner decisions 2026-12-18: Party A details" vào BR-006 rồi xoá mục đó. Bỏ phần rút gọn MVP (mẫu cố định, ký không cần mật khẩu): web đã có chọn mẫu theo ngôn ngữ, quản lý mẫu, tạo lại, ký bằng nhập lại mật khẩu + mã 10 phút. Ghi rõ nơi làm việc: tạo hợp đồng trên case page (tab Order), khách ký trong mục Contract của `/orders/{id}` (không có `/contracts/{id}`), Sales xem chỉ đọc ở `/consultant/contracts`.
- Đổi: FR-001 (mẫu Active theo ngôn ngữ; đơn bỏ qua mẫu cũng tạo được hợp đồng), FR-002 (xem trước PDF thật với dữ liệu mẫu SO-MAU-0001 hoặc một đơn), FR-003 (thêm sample_fee, liên hệ người mua, chức vụ người ký, CCCD), FR-005/FR-009 (thông báo trong app), FR-006 (save/restore/publish/archive, một ngôn ngữ, Sales chỉ đọc, mã lỗi), FR-007, FR-008 (mã ký 10 phút, dùng một lần); BR-001 (trạng thái Ready/Signed/Superseded/Voided; mẫu Draft/Active/Archived), BR-005; đoạn quy tắc số tiền (bỏ điều khoản flexible v4, hợp đồng batch ghi ngày giao chính thức); US-1..US-3 (thông báo thiếu mẫu, `SAMPLE_NOT_APPROVED`, các mã lỗi ký, tải PDF); entity ContractTemplate, Contract, SignatureEvidence; màn hình S38/S39/S43–S45 có route thật.
- Thêm: BR-006 (thông tin Bên A), BR-007 (mẫu theo ngôn ngữ và loại khách, cọc 50%), entity SigningChallenge, actor Sales (đọc), SC-004; câu hỏi mở #2 (xem xét pháp lý việc thu CCCD).
- Bỏ: trạng thái hợp đồng Draft; email/outbox; điều khoản flexible v4 trong hợp đồng mới.

### MFG-10 (v5.2)
- Đối chiếu Batch v5.1 với `packages/domain/production/batch*.ts`. S31 `/orders/merge` vẫn dùng làm bước "Order alone hoặc Join a batch" (bắt buộc đồng ý Batch policy `batch-2026-12-20`); S32 vẫn retired (C-02); S46 là `/admin/production-planning`, S49 gộp vào Settings của S46.
- Đổi: FR-001 (đồng ý chính sách, 422 `POLICY_NOT_ACCEPTED`), FR-006 (trang đơn hiện Shortfall/Cancelled và nút "Order alone instead" trước khi có hợp đồng; không gửi thông báo); BR-012, BR-014 (đăng ký còn Reserved khi đóng chuyển sang batch kế tiếp cùng key và target), BR-015 (huỷ sau xác nhận theo MFG-06 BR-013, không còn "không hoàn cọc"); US-1 (S31, ngày cần hàng, mã lỗi), US-2.4 (mẫu quá hạn chỉ cảnh báo), US-3 (`BATCH_NOT_CLOSED`, `BATCH_NOT_CONFIRMABLE`, `BATCH_NOT_CONFIRMED`, đơn chưa ký hết hạn và bị huỷ khi xác nhận), US-4 (thông báo chữ trên trang đơn, gia hạn một lần, `BATCH_JOIN_BLOCKED`); entity Batch (thêm Shortfall, bỏ InProduction), BatchRegistration (Expired thay Rolled), BatchJoinBlock; bảng màn hình; 5.1 thêm Join a batch / Order alone / Batch actions.
- Ghi "chưa làm": hạn đăng ký có mẫu T − 5, hạn sửa mẫu T − 1, hiệu lực mẫu 30 ngày, xử lý thiếu sau ký tự động, trả chênh lệch sau ký, ngày giao chính thức trong hợp đồng (C-11, C-12).
- Thêm: SC-006; câu hỏi mở #2 (C-11), #3 (C-12).
- Bỏ: entity BatchShortfallChoice (không có lựa chọn wait/cancel trên web; "wait" là không làm gì).
- MFG-09: sửa lại câu đã ghi ở v2.2 — hợp đồng batch mang giá batch, chưa in ngày giao chính thức.

### MFG-11 (v1.6)
- Bỏ câu "chưa có collector, database, AI tích hợp": Analytics đã chạy trên web. Ghi route thật của S47: `/admin/analytics` (Overview), `/admin/analytics/journey` (Journey & conversion, đơn vị order), `/admin/analytics/intents` (cùng tab, đơn vị journey); link đơn mở case page Sales Pipeline.
- Đổi: I-01 và câu hỏi mở #1 thành Resolved (AI qua n8n "Analytics Explainer" gọi OpenAI chat model, timeout 18 giây, tối đa 3 yêu cầu đồng thời mỗi instance, không lưu hội thoại); actor AI adapter; bộ lọc phân khúc (`BusinessBuyer`, `Individual`, `ResellerShop` cũ; 422 `INVALID_BUYER_TYPE`); BR-001 ghi cash chưa tính SERVICE_FEE; template Design service ghi "built"; mốc chung ghi trường hợp bỏ qua mẫu; giả định về dữ liệu và provider; bảng màn hình S47/S37.
- Thêm: câu hỏi mở #3 (SERVICE_FEE trong cash), #4 (đơn bỏ qua mẫu trong phễu, C-13).
- Bỏ: "service branch chờ kích hoạt" (dịch vụ thiết kế đã chạy); chỉ còn batch/merge là chưa có phân tích.

### MFG-12 (v1.4)
- Đối chiếu S49 `/system/configuration`, S50 `/system/logs`, `apps/staff/src/lib/system-ops.ts`, migration `system_config_save`/`audit_search`.
- Bỏ (Retired 2026-12-22): FR-003, FR-004, FR-005 và BR-002, BR-003, BR-004 (sao lưu, khôi phục, đối soát sự kiện nhà cung cấp thanh toán): web không có, S49 chỉ báo "Backups and restore are not available" vì gói Supabase không có point-in-time recovery. US-2 đổi thành Retired với một tiêu chí kiểm thử. Entity Backup, Restore journal retired; bỏ actor Trusted scheduler.
- Đổi: FR-001 (khoảng ngày ≤366 ngày, sự kiện 365 ngày gần nhất, page_size mặc định 25, 422 `INVALID_FILTER`), FR-002 (ô tìm `q`), FR-006 (bỏ giá trị merge v4 khỏi yêu cầu, hiện trạng thái reference), FR-007 (bắt buộc mật khẩu hiện tại, 401 `AUTHENTICATION_FAILED`, 409 `VERSION_CONFLICT`, shipping_vnd chỉ áp dụng báo giá mới), FR-008 (thông báo in-app cho Sales Admin và System Admin, không email); BR-001 (chỉ ghi hành động tài khoản nhân viên và lưu cấu hình), BR-005 (reference phải là biến môi trường có thật), BR-006 (ghi chữ cố định v4.2 trên S49 là chỗ lệch, C-14); US-1, US-3 viết lại với mã lỗi; SC-001, SC-003 có bước kiểm thử cụ thể; giả định thêm health endpoint.
- Thêm: entity Notification `SystemConfigActivated`; câu hỏi mở #3 (C-14), #4 (SMTP/VNPay reference không dùng).

## 7. Ảnh chưa chụp được

Bước 3 (2026-12-22) chụp lại 69 ảnh ở 1440 × 900 bằng Playwright trên hai app chạy localhost, dữ liệu demo giả: 62 ảnh thay ảnh cũ cùng tên, 7 ảnh mới (S51-01 đến S57-01). Mục "Mockup" của 55 screen spec đã trỏ tới ảnh mới.

Chưa chụp được (giữ ảnh cũ):

| Ảnh | Lý do |
|---|---|
| `S02-01-about-dony.png` | Trang đã bỏ: `/about` chuyển về `/` (C-01). |
| `S31-01-production-option.png` | Không tài khoản demo nào có báo giá đang mở đủ điều kiện vào batch; trang chuyển về tóm tắt đơn. Tạo báo giá mới là tạo dữ liệu nên không làm. |

Giới hạn của ảnh đã chụp:

- Ảnh chỉ để xem; không gửi email, không gọi AI (địa chỉ AI trỏ tới địa chỉ chết), mọi request ghi dữ liệu bị chặn trừ đăng nhập và "preview" mẫu hợp đồng (chỉ render).
- Tên, email và số điện thoại trông như thật trong cơ sở dữ liệu dùng chung được che trên màn hình trước khi chụp (thay bằng "Staff Member A", `member@example.invalid`, `0900000000`); dữ liệu không đổi. Xem C-16.
- S25-02 dùng List view dạng bảng và S34 lọc "In production" để tránh ảnh người thật do người kiểm thử tải lên; S26 dùng một yêu cầu thiết kế giả.
- S45-01: khung xem trước PDF trống vì Chromium headless không hiện PDF trong iframe.
- S33-01 chụp từ một báo giá đã hết hạn ngay sau đó; S21-01 dùng thiết kế theo quy tắc sản phẩm cũ (thấy banner phía sau hộp thoại).
- S36-01, S37-01 là trang đích sau chuyển hướng (Sales Pipeline List view và case page S54); S38-01 là mục `#contract` của S35.
- S14-03 là lời mời đăng nhập khi khách mở Dony AI; S15-02 là Dony AI trên trang sản phẩm.
- S47-01: mở trang Analytics (GET) tạo bản chụp báo cáo phía server, như mọi lần xem.
- Route `view=table` của Sales Pipeline thật ra là `view=list`; S27, S28 đã sửa.

## 8. Cần hỏi

| ID | Câu hỏi | Bằng chứng | Trạng thái |
|---|---|---|---|
| C-01 | S02 About Dony đã bỏ khỏi website (`/about` chuyển về `/`). Giữ file S02 với trạng thái "Removed 2026-12-20" hay xoá khỏi screen-list? Quy tắc hiện tại: không xoá màn hình. | `apps/storefront/src/app/about/page.tsx` | Đã trả lời 2026-12-22 (chủ dự án): đã xoá S02 khỏi screen-list, MFG-04 và PRD SH-10. File S02 giữ lại làm lịch sử, ngoài danh mục; còn 58 màn hình. |
| C-02 | `/orders/merge/terms` (S32) không còn link nào trỏ tới và vẫn hiện điều khoản merge v4.2 (5%, tối đa 250.000 VND, chờ 7 ngày làm việc), trong khi Batch policy v5.1 nằm trong S31. Có vẻ là trang sót. Gỡ trang hay giữ cho đơn v4.2? | `apps/storefront/src/app/orders/merge/terms/page.tsx` | Đã trả lời 2026-12-22: trang cũ đã gỡ, `/orders/merge/terms` chuyển về `/orders`. S32 ghi "Removed". |
| C-03 | Ô gợi ý ở case page vẫn ghi "Classify this lead as Business Buyer or Reseller Shop" dù Reseller Shop đã bỏ; checklist của lead Individual dùng checklist Business Buyer và hiện nhãn "Business Buyer". Có vẻ là lỗi chữ. | `apps/staff/src/app/admin/pipeline/lead-requests.tsx:71`, `apps/staff/src/app/admin/pipeline/lead-designs.tsx:30,61` | Đã trả lời 2026-12-22 (chủ dự án): đã xoá Reseller Shop khỏi spec, PRD, bộ lọc, gợi ý và thông báo lỗi trên website. Chỉ giữ nhãn cho bản ghi cũ trong database. |
| C-04 | S36/S37 không còn trang riêng; danh sách và chi tiết đơn cho staff nằm trong Sales Pipeline (List view và case page). Ghi S36/S37 thành "gộp vào S27/S28" hay giữ hai màn hình với route chuyển hướng? | `apps/staff/src/app/admin/orders/page.tsx`, `[id]/page.tsx` | Đã trả lời 2026-12-22: S36/S37 ghi gộp vào S27/S28 (case page S54). |
| C-05 | `/admin/design-requests` (Admin triage) còn link từ case page, nhưng luồng mới cho Sales owner đánh giá trên case page. Đây còn là màn hình chính thức không? | `apps/staff/src/app/admin/design-requests/page.tsx`, `apps/staff/src/app/admin/pipeline/cases.tsx:439` | Đã trả lời 2026-12-22 (chủ dự án): đã bỏ trang; link cũ chuyển về case page. Việc đánh giá, từ chối và xác nhận huỷ nằm ở S54. |
| C-06 | Hai quyết định chủ dự án đang chờ từ QA Cycle 4: BUG-30 (liên hệ ghi tối thiểu 30 áo, hệ thống là 10) và BUG-44 (huỷ đơn miễn phí từ yêu cầu thiết kế). Spec ghi theo code cho đến khi có quyết định. | `docs/build/development-plan.md` mục "QA Cycle 4" | Đã trả lời 2026-12-22: BUG-30 tối thiểu 10 (web đã sửa; còn sót chữ "30 pieces" ở Home, xem C-34). BUG-44: khách đã đồng ý phí thiết kế thì không huỷ miễn phí. Spec đã ghi. |
| C-07 | Trang Contact và Home lấy số điện thoại, email từ `home/content.ts` (cố định trong code), footer lấy từ cấu hình hệ thống. S03-002 yêu cầu "configured contacts". Chấp nhận nội dung cố định hay coi là lỗi? Ngoài ra `contact/contact-form.tsx` không được dùng. | `apps/storefront/src/app/home/content.ts`, `apps/storefront/src/lib/company-contacts.ts`, `apps/storefront/src/app/contact/contact-form.tsx` | Đã trả lời 2026-12-22 (chủ dự án): số điện thoại, email, địa chỉ lấy từ cấu hình S49 (thêm "Public email"); đã xoá form liên hệ không dùng. Cần chạy migration `20261222252000` trên database trước khi deploy. |
| C-08 | In tay áo polo, màu cổ/bo tay và mô hình 3D Miora/Hy3D là thử nghiệm: Dony chưa xác nhận vùng in tay áo, màu phối và phương pháp in; chưa xác nhận điều khoản thương mại Miora/Hy3D. Spec ghi là pilot không ảnh hưởng giá/kiểm tra đơn. Cần chủ dự án xác nhận trước khi ghi thành quy tắc chính thức. | `docs/build/development-plan.md` mục "Polo sleeves", "Crew-neck tee 3D" | Đã trả lời 2026-12-22 (chủ dự án): Dony đã xác nhận in tay áo, màu cổ/bo tay, mô hình 3D và in sát gấu áo; spec ghi là tính năng chính thức. Điều khoản thương mại Miora/Hy3D chưa được nhắc tới, vẫn mở ở MFG-05. |
| C-09 | Khách hàng (storefront) không đổi được email: API chỉ cho `action=email` ở portal staff, trigger đổi email chỉ áp dụng cho tài khoản nhân viên (chú thích code: "Customer email change stays off until … also covers customer identities"). Spec MFG-02 ghi đúng hiện trạng. Có cần mở đổi email cho khách không? | `packages/auth/src/profile.ts:17,55`, `supabase/migrations/20261125054954_mfg02_staff_profile.sql` | Đã trả lời 2026-12-22 (chủ dự án): không mở đổi email cho khách; khách liên hệ Dony. |
| C-10 | Khách hàng không huỷ được đơn đến từ yêu cầu thiết kế, hoặc đơn đã bắt đầu làm mẫu: nút "Send cancellation request" trên trang đơn trả 409 `CANCEL_REQUEST_REQUIRED` ("Use Cancel request on this page") nhưng trang đơn không có nút Cancel request; `/api/cancellations` chỉ nhận `request_id` của yêu cầu thiết kế, không nhận đơn. Vì vậy luồng yêu cầu huỷ có duyệt (MFG-06 BR-013) không dùng được cho các đơn này. Spec ghi theo luồng yêu cầu huỷ trong `cancellation-requests.ts`. | `apps/storefront/src/lib/orders.ts` (action `cancel`, `cancellationSubject(null, …)`), `apps/storefront/src/app/orders/[id]/detail.tsx`, migration `20261219090100_cancellation_requests.sql` (`cancellation_required`) | Đã trả lời 2026-12-22: khách bấm huỷ và trả phí, Sales Admin xác nhận đã nhận tiền thì đơn mới huỷ; không có phí thì huỷ ngay; đơn thường theo luồng duyệt cũ. Spec ghi theo code (MFG-06, S35, S54, S57); điểm lệch ở C-30 đến C-32. |
| C-11 | Chính sách Batch (`batch-2026-12-20`) và spec MFG-10 hứa "hợp đồng ghi ngày giao chính thức" sau khi batch đóng, nhưng code không tính ngày này sau khi đóng, trang đơn không hiện, và bộ tạo hợp đồng không in ngày giao. Spec ghi là chưa làm. | `packages/domain/production/batch-policy.ts:40`, `packages/domain/production/batch-store.ts` (`orderBatch`), `apps/staff/src/lib/contract-terms.ts` | Đã trả lời 2026-12-22: sau khi batch đóng, trang đơn và hợp đồng ghi ngày giao chính thức. Spec đã ghi (MFG-10, S35, S38); điểm lệch ở C-29. |
| C-12 | Chính sách Batch hiển thị cho khách còn ghi "không trả lời mẫu trong 1 ngày làm việc thì đơn tự đóng, giữ phí mẫu, mẫu có hiệu lực 30 ngày" và "đăng ký có mẫu đóng trước T − 5 ngày làm việc (T − 6 ngoài thành phố)", "chỉ cho sửa mẫu nếu xong trước T − 1". Code thực tế chỉ gửi cảnh báo (quyết định 2026-12-18), không kiểm tra hạn T − 5 / T − 1 và không có hiệu lực 30 ngày. Cần sửa lời chính sách hay làm thêm quy tắc? | `packages/domain/production/batch-policy.ts:31-35`, `packages/domain/production/batch-store.ts` (`registerBatch`), migration `20261218130000_sample_overdue_warning.sql` | Đã trả lời 2026-12-22: không trả lời mẫu thì cảnh báo, staff có thể đóng đơn và giữ phí mẫu; không tự đóng. Spec đã ghi. Còn lệch: lời chính sách vẫn có hạn đăng ký có mẫu và hạn sửa mẫu (C-27), thông báo SampleDelivered vẫn ghi "tự đóng" (C-28). |
| C-13 | Phễu đơn hàng của Analytics (S47) bỏ qua trường hợp đơn không làm mẫu (sample Skipped): chuỗi mốc yêu cầu sự kiện `SampleApproved`, nên đơn bỏ qua mẫu không bao giờ tới "Physical sample approved" và các bước sau bị tính là thiếu dữ liệu (coverage gap). Ngoài ra tiền thu (cash) chưa tính `SERVICE_FEE`. Spec MFG-11 ghi hai điểm này là câu hỏi mở. | `packages/domain/analytics/order-approval.ts:16-24`, `apps/staff/src/lib/analytics.ts` | Đã trả lời 2026-12-22: đơn bỏ qua mẫu tính tiếp trong phễu, tiền thu gồm SERVICE_FEE. Spec MFG-11/S47 đã ghi; còn chữ giới hạn trên S47 chưa sửa (C-35). |
| C-14 | S49 (System configuration) mục "Fixed policies (read-only)" vẫn hiện chính sách flexible-order v4.2 đã bỏ: ưu đãi 5% tối đa 250.000 VND và "7 ngày chờ + 8–14 ngày sản xuất". Batch v5 (MFG-10) không còn các giá trị này. Ngoài ra S49 vẫn cho sửa SMTP/VNPay reference dù không gửi email nghiệp vụ và thanh toán là mô phỏng. Spec MFG-12 ghi đúng hiện trạng và để câu hỏi mở. | `apps/staff/src/lib/system-ops.ts:12-19`, `packages/domain/production/planning.ts` (`POLICY_VERSION`) | Đã trả lời 2026-12-22 (chủ dự án): đã ẩn và bỏ SMTP/VNPay reference khỏi S49 và API. |
| C-15 | Bộ lọc Purpose ở `/admin/payments` (S41) chỉ có DEPOSIT và BALANCE, trong khi API nhận cả SERVICE_FEE và khách trả phí dịch vụ qua S40. Có vẻ là thiếu lựa chọn trong menu. | `apps/staff/src/app/admin/payments/payments.tsx:26`, `apps/staff/src/lib/payments.ts:22` | Đã trả lời 2026-12-22: đã thêm SERVICE_FEE vào bộ lọc. Spec S41 đã ghi. |
| C-16 | Cơ sở dữ liệu dùng chung có tài khoản mang tên, email, số điện thoại trông như thật và ảnh người thật do người kiểm thử tải lên (yêu cầu thiết kế, ảnh thử đồ). Ảnh bước 3 đã che trên màn hình. Có cần dọn hoặc thay bằng dữ liệu giả không? | Bảng `users`, `design_requests` và ảnh trong storage (Supabase) | Đã trả lời 2026-12-22 (chủ dự án): đây là dữ liệu giả, giữ nguyên. |
| C-17 | Chính sách Batch hiển thị cho khách ghi "nếu batch thiếu khi tới ngày đóng, chúng tôi sẽ thông báo cho bạn", nhưng code không tạo thông báo nào cho sự kiện batch (Shortfall, Cancelled); khách chỉ thấy chữ trên trang đơn. Spec MFG-10 (US-4.1) và function-list (F-MER-007) ghi đúng hiện trạng "không gửi thông báo". Sửa lời chính sách hay làm thêm thông báo? | `packages/domain/production/batch-policy.ts:44`, `packages/domain/production/batch-store.ts` | Đã trả lời 2026-12-22: đã thêm thông báo cho khách khi batch thiếu hoặc bị huỷ (migration `20261222241000`). Spec MFG-10, S13, S35 đã ghi. |
| C-18 | Nhãn phát hành trong spec đã khác PRD được duyệt 2026-09-30: S31 (chọn batch) Could → Should; huỷ đầy đủ, hoàn tiền, xác nhận nhận hàng tự động, nhắc quá hạn (MFG-06 FR-007/FR-008, trước là C-6 Could) → Must vì BR-019 đã retired; các màn hình/chức năng DBIZ3 mới có nhãn do bước 1–4 đặt. PRD mục 7 ghi theo spec hiện tại. Chủ dự án xác nhận các nhãn này hay giữ nhãn cũ? Ngoài ra M-8 (Must) chạy trên case page S54 có nhãn Could. | `docs/prd.md` mục 7, `docs/spec/screens/S31-production-option.md`, `docs/spec/specs/spec-MFG-06.md` FR-007/FR-008 | Đã trả lời 2026-12-22: giữ nhãn mới. PRD đã ghi. |
| C-19 | Seed `data/seed/` (75 file CSV), schema SQLite `data/schema/` và `data/tools/check_data_package.py` vẫn theo mô hình 75 bảng 2026-11; data model nay theo migration (102 bảng). Checker báo lỗi số lượng. Seed còn giá trị cũ: lời mời staff 48 giờ (DB 24 giờ), template `Published` (DB `Active`), contract `Draft`, payment `Expired`, lead `B2B`/`B2B2C`/`LeadIn`; có file cho bảng đã bỏ (backups, restore_journals, analytics_events, search_synonym_sets, signature_evidence…); không có seed cho batches, cancellation_requests, order_design_files và các bảng mới khác. Bước 6 không được sửa `data/seed/`. Sinh lại seed, schema và checker theo migration, hay giữ seed 2026-11 làm bằng chứng nộp bài giữa kỳ? | `data/06-edge-case-register.md` mục "Seed values that no longer match the migrations"; `uv run data/tools/check_data_package.py` | Đã trả lời 2026-12-22 (chủ dự án): đã sinh lại seed, schema và bộ kiểm tra theo 107 bảng (`check_data_package.py` đạt; schema và 86 file CSV nạp thử được vào Postgres tạm). Gói cũ nằm ở `data/archive/2026-11/`. |
| C-20 | Ba cột trỏ tới bảng khác nhưng không có khoá ngoại: `batches.material_profile_id` (→ `material_profiles`), `batches.confirmed_by_user_id` và `batch_settings.updated_by_user_id` (→ `users`). Các bảng cùng loại (`production_capacity_profiles.material_profile_id`) có khoá ngoại. Có vẻ là sót trong migration. Data model chỉ ghi khoá ngoại có thật. | `supabase/migrations/20261218090000_batch_production.sql`, `20261219100000_batch_settings.sql`; `data/data-model-MFG-10.md` mục 4 | Đã trả lời 2026-12-22: đã thêm đủ 3 khoá ngoại (migration `20261222242000`). Data model đã ghi. |
| C-21 | Database thật và `supabase/migrations/` lệch nhau: khoảng 20 migration chỉ có ở remote (ví dụ `add_lead_form`, `dony_quote_requests`, `lead_account_invite`, `design_service_pay_and_cancel`) và 7 migration chỉ có ở repo (ví dụ `catalog_print_zones`, `cancel_pay_and_cancel`, `publish_both_print_sides`). Data model theo repo. Cần đưa migration remote về repo (hoặc ngược lại) để spec, data model và website dùng cùng một schema. | Supabase `list_migrations` so với `supabase/migrations/` (2026-12-22); mục 4.7 | Đã trả lời 2026-12-22 (chủ dự án): lấy repo làm chuẩn, chỉnh lịch sử trên database cho khớp, sao lưu trước. Đã làm 2026-12-22: lịch sử trên database khớp 209 file của repo; bổ sung file `20261107013300`; hai file trùng số đổi thành `20261216041910` và `20261218131000`; đã chạy `20261222252000` và `20261222253000`. |
| C-22 | Constitution còn `Ratified: TODO(RATIFICATION_DATE)` (Sync Impact Report cũng ghi "confirm the original ratification date"); chỉ có `Last Amended: 2026-10-07`. Ngày nhóm thông qua constitution lần đầu là ngày nào? Bước 7 không sửa constitution vì sửa phải qua PR có hai người duyệt. | `.specify/memory/constitution.md` dòng cuối | Đã trả lời 2026-12-22 (chủ dự án): 2026-10-27, lần build đầu tiên trong `docs/ai-usage-log.md` (F-01A). |
| C-23 | Constitution lệch cách nhóm làm hiện tại: (1) nguyên tắc III đòi chạy từ clean clone theo `quickstart.md` nhưng repo không có file này (lệnh ở AGENTS.md §3, README); ưu tiên P1/P2/P3 trong khi nhóm dùng Must/Should/Could/Won't; (2) nguyên tắc IV "chỉ dùng seed trong data/" trong khi web chạy trên cơ sở dữ liệu lớp với dữ liệu demo chủ dự án duyệt (2026-12-16) và có dữ liệu trông như thật (C-16); (3) nguyên tắc V "never pushes" trong khi AGENTS.md rule 5 cho push nhánh được yêu cầu; (4) nguyên tắc I chưa nói tới việc đồng bộ spec theo website như đợt này; (5) "plan.md" nay là `docs/build/development-plan.md`. Sửa constitution (bump version) hay giữ nguyên và ghi ngoại lệ trong development plan §0.2? | `.specify/memory/constitution.md`; `docs/build/development-plan.md` §0.2; AGENTS.md §3, rule 5 | Đã trả lời 2026-12-22 (chủ dự án): đã sửa constitution thành v2.0.0. PR cần hai người duyệt. |
| C-24 | Bộ ánh xạ test chưa theo kịp code: `node tools/aut_cases.mjs --check` báo lỗi vì 6 file test chưa thuộc case nào (`batch-policy`, `cancellation-refund`, `design-model-3d`, `design-sleeve-pilot`, `sequential-queries`, `showroom-assets`); ST-AUT-005 chỉ kiểm quy tắc ghép đơn v4.2 đã thay bằng Batch v5 (`production-planning.test.mjs`); SYS-E2E-002 kiểm vòng duyệt/sửa thiết kế đã retired (MFG-05 FR-017/018/021) thay vì đăng thiết kế cuối; chưa có test tự động cho MFG-03 FR-009 (Customer accounts), MFG-04 FR-028 (Sales product list, chỉ có test menu), MFG-09 FR-007 (thay hợp đồng chưa ký) và MFG-10 FR-006 (batch panel). Người kiểm thử cập nhật `tools/aut_cases.mjs`, case register và thêm test? | `tools/aut_cases.mjs`; `tests/production-planning.test.mjs`; `tests/e2e/sys-e2e-002.e2e.mjs`; `docs/build/development-plan.md` §0.5 | Đã trả lời 2026-12-22 (chủ dự án): đã gửi được email đặt hàng/giao hàng khi thử thật; `order-emails` đã thuộc SYS-AUT-005, `--check` đạt. Đã thêm test cho MFG-03 FR-009 (`customer-accounts`), MFG-04 FR-028 (`staff-catalog`), MFG-09 FR-007 (`contract-regeneration`), MFG-10 FR-006 (`batch-panel`). SYS-E2E-002 đã viết lại theo luồng đăng thiết kế cuối, chưa chạy. |
| C-25 | AGENTS.md §1 "Current step: R4 … R3 acceptance gates and R5–R8 remain open" đã cũ (R5–R8 đã có code, xem development plan §0.4); §4 rule 1 và §5 ghi `docs/spec/`, `docs/prd.md`, `data/` là read-only cho agent, trong khi đợt đồng bộ này sửa các file đó theo lời cho phép riêng. AGENTS.md thuộc Group B nên bước 7 không sửa. Cập nhật AGENTS.md sau khi merge đợt đồng bộ? | `AGENTS.md` §1, §4, §5 | Đã trả lời 2026-12-22 (chủ dự án): đã cập nhật AGENTS.md §1, §4, §5. |
| C-26 | Trang chi tiết giao dịch S42 (`/admin/payments/{id}`) ghi "Refunds use the full captured amount. No partial refunds.", nhưng khi huỷ đơn có giữ phí, số tiền hoàn của DEPOSIT đã trừ phần phí giữ lại (`retained_from_deposit_vnd`), nên có thể hoàn một phần. Có vẻ là chữ trên trang chưa sửa theo luồng huỷ mới. Spec S42 ghi theo code. | `apps/staff/src/app/admin/payments/[id]/payment.tsx:43`, `apps/staff/src/lib/payments.ts:45`, `packages/domain/orders/payments.ts:27-29`, migration `20261218150000_partial_refund_retained_fees.sql` | Đã trả lời 2026-12-22: số tiền hoàn là tiền đã thu trừ phí huỷ giữ lại từ cọc. Spec S42 đã ghi; nút vẫn ghi "full refund" (C-33). |
| C-27 | Chủ dự án nói đã bỏ hạn đăng ký có mẫu và hạn sửa mẫu khỏi chính sách, nhưng chính sách `batch-2026-12-22` vẫn ghi "Registering with a sample closes 5 working days before the closing date…" và "A revision is offered only if it can finish at least 1 working day before the closing date". Spec ghi theo code. Sửa lời chính sách? | `packages/domain/production/batch-policy.ts:32,34` | Đã đóng 2026-12-22 (đợt 3): chính sách `batch-2026-12-22.1` đã bỏ cả hai hạn. Spec MFG-10, S31 đã ghi. |
| C-28 | Thông báo `SampleDelivered` vẫn ghi "…nếu không đơn sẽ tự đóng", trái với C-12 (không tự đóng). | `packages/domain/orders/events.ts:4` | Đã trả lời 2026-12-22 (chủ dự án): thông báo ghi "Dony sẽ nhắc và có thể đóng đơn", cả tiếng Việt và tiếng Anh. Đã sửa. |
| C-29 | Ngày giao chính thức chỉ tính hàng Ready của thành viên batch; hàng của đơn được thêm vào lượt may (Extra orders) trước khi đóng có thể thêm ngày may mà ngày chính thức không tính. | `packages/domain/production/batch-store.ts` (`officialDelivery`); MFG-10 OQ 5 | Đã trả lời 2026-12-22 (chủ dự án): tính cả đơn thêm vào lượt may; hợp đồng đã ký giữ ngày cũ. Đã sửa code, MFG-10 v5.5. |
| C-30 | Phí khách trả khi huỷ (pay-then-confirm) chỉ lưu trên yêu cầu huỷ, không phải giao dịch SERVICE_FEE, nên không hiện ở S41/S42 và tổng thanh toán. Có cần hiện không? | migration `20261222240000_cancel_pay_then_confirm.sql`; MFG-06 §10 | Đã trả lời 2026-12-22 (chủ dự án): có. Phí huỷ của đơn là một giao dịch SERVICE_FEE, hiện ở S41/S42 và tổng; phí cũ được bổ sung bằng migration `20261222253000`. Phí của yêu cầu thiết kế chưa có đơn vẫn chỉ nằm trên yêu cầu huỷ. |
| C-31 | C-10 nói đơn thường theo luồng duyệt cũ, nhưng code áp dụng pay-then-confirm cho mọi đơn có bản ghi mẫu (kể cả mẫu miễn phí bắt buộc từ 50 áo), và luồng này không tính chi phí mẫu miễn phí đã làm như luồng cũ (BR-013). Có đúng ý không? | `apps/storefront/src/lib/orders.ts`, `apps/storefront/src/app/cancel-request.tsx` | Đã trả lời 2026-12-22 (chủ dự án): giữ trả phí rồi xác nhận, nhưng tính thêm chi phí mẫu miễn phí đã gửi; không có phí thì huỷ ngay. Đã sửa. |
| C-32 | Yêu cầu huỷ đã trả phí chỉ có thể xác nhận: không từ chối, không hoàn phí, khách không rút được; đơn bị giữ đến khi Sales Admin xác nhận. | `apps/staff/src/app/api/admin/cancellations/route.ts`, `apps/staff/src/app/customer-cancelled.tsx` | Đã trả lời 2026-12-22 (chủ dự án): giữ nguyên như hiện tại, đúng nghiệp vụ. Không sửa code; MFG-06 BR-013 đã ghi. |
| C-33 | Sau khi sửa lời C-26, nút trên S42 vẫn ghi "Request full refund" / "Retry full refund". | `apps/staff/src/app/admin/payments/[id]/payment.tsx:46` | Đã trả lời 2026-12-22 (chủ dự án): đổi thành "Request refund" / "Retry refund". Đã sửa. |
| C-34 | Đoạn "Make yours" trên Home vẫn ghi "from 30 pieces" (EN và VI), các chỗ khác đã là 10 (C-06). | `apps/storefront/src/app/home/copy.ts:45` | Đã sửa 2026-12-22: website ghi 10. |
| C-35 | Chữ giới hạn trên S47 vẫn ghi tiền thu chỉ gồm deposit/balance, trong khi C-13 đã tính SERVICE_FEE. | `apps/staff/src/lib/analytics.ts` | Đã sửa 2026-12-22: chữ giới hạn trên S47 có phí huỷ (SERVICE_FEE). |
| C-36 | Huỷ yêu cầu thiết kế chỉ báo cho Sales Admin, không báo cho Sales owner của lead (spec cũ ghi cả hai). Spec ghi theo code. Có đúng ý không? | `packages/domain/design/request.ts`, `apps/storefront/src/lib/design-requests.ts` | Đã trả lời 2026-12-22 (chủ dự án): báo cả Sales owner của lead. Đã sửa. |
| C-37 | Code ghi hai "owner decision 2026-12-22" chưa có trong câu trả lời: logo dưới 150 dpi ở kích thước in thì không đặt đơn được (`LOW_RESOLUTION_LOGO`), và Sales owner của lead được đặt ngày giao cam kết. Spec ghi theo code. Chủ dự án xác nhận? | `packages/domain/design/print-quality.ts:1`; MFG-05, MFG-06 BR-025 | Đã trả lời 2026-12-22 (chủ dự án): cả hai quy tắc là chính thức. MFG-05, MFG-06 đã ghi. |
| C-38 | Case page: Admin Review không còn trên giao diện nhưng lệnh `review` / `review_decide` và dữ liệu vẫn còn; "Ordering for" và "Link a customer design" không sửa được nữa (API còn); bộ lọc Status của S27 vẫn dùng tên chặng cũ và thông báo từ chối thẻ đơn còn nhắc "design approval". Bỏ hẳn hay làm lại? | `apps/staff/src/app/admin/pipeline/cases.tsx`, `pipeline.tsx`; MFG-08 §10 #8, S27 §9 | Đã trả lời 2026-12-22 (chủ dự án): làm theo đề xuất: bỏ lệnh `review`, `review_decide`, `link_design`; bộ lọc Status dùng tên chặng của bảng. Dữ liệu review cũ vẫn lưu. |
| C-39 | Add lead liên kết tài khoản Customer theo email gõ tay mà không kiểm tra email đã xác minh, trong khi MFG-08 §12 yêu cầu "verified email and explicit audited Sales Admin confirmation". | migration `20261222160000_lead_account_invite.sql`; MFG-08 §10 #9 | Đã trả lời 2026-12-22 (chủ dự án): không cần kiểm tra email; hệ thống gửi email, khách tự vào kích hoạt. Tài khoản đã có sẵn chỉ được liên kết, không nhận email. |
| C-40 | Quote request và giá đề xuất: spec MFG-08 khai báo QuoteRequest/QuoteRequestPrice, data model xếp hai bảng vào MFG-06 (khách tạo qua quyền orders). Module nào sở hữu? | `data/data-model-MFG-06.md`, `docs/spec/specs/spec-MFG-08.md` §6 | Đã trả lời 2026-12-22 (chủ dự án): MFG-06 sở hữu; MFG-08 chỉ dùng. Đã sửa spec và data. |
| C-41 | Migration: `vector_logo` (20261222102034) chỉ có trên database thật, không có file trong repo; repo đánh số lại migration đã chạy ở remote (ví dụ `quote_history` repo `20261222180000`, remote `20261222090315`; sáu migration chủ dự án liệt kê cũng mang số khác ở remote). Số nào là chuẩn, và đưa `vector_logo` vào repo? | Supabase `list_migrations` so với `supabase/migrations/` (2026-12-22) | Đã trả lời 2026-12-22 (chủ dự án): như C-21. Đã làm 2026-12-22 cùng C-21; `vector_logo` đã có file trong repo. |
| C-42 | Khách không còn form yêu cầu sửa mẫu trên website (gỡ 2026-12-20). Theo BUG-61, nhóm đã chốt: khách không hài lòng với mẫu thì trao đổi với Dony bên ngoài website; spec và PRD đã ghi theo. Nhưng website còn lệch: (1) chính sách Batch vẫn ghi "approve the sample or ask for a revision"; (2) trang đơn của staff và thông báo SampleDelivered vẫn nói khách có thể yêu cầu chỉnh sửa; (3) trang đơn của khách chỉ gợi ý huỷ, không nói liên hệ Dony; (4) lệnh `request-sample-revision` vẫn còn trên server; (5) chưa rõ staff làm mẫu lại cho khách bằng cách nào trong hệ thống. Chủ dự án xác nhận quyết định này, và có sửa chữ, gỡ lệnh hay thêm cách làm mẫu lại không? | `docs/testing/test_evidence/storefront/bug_report.md` BUG-61; `packages/domain/production/batch-policy.ts:33`; `apps/staff/src/app/admin/orders/[id]/detail.tsx:42`; `packages/domain/orders/events.ts:4`; `apps/storefront/src/app/orders/[id]/detail.tsx:57`; `apps/storefront/src/lib/orders.ts` | Đã trả lời 2026-12-22 (chủ dự án): xác nhận quyết định BUG-61. Đã sửa chữ ở ba nơi, trang đơn của khách có "Contact Dony", Sales Admin có nút "Make a new sample" (không tính thêm phí), đã gỡ lệnh `request-sample-revision`. |

## 9. Đợt đồng bộ 2 (2026-12-22)

Nhánh `dev-long-spec-sync-2` từ `dev` `1ae5be3d`. Chỉ đọc các commit `b2da9ff5..1ae5be3d` (33 commit trên first-parent, PR #176–#204, 20 migration mới) và câu trả lời C-xx của chủ dự án. Spec Analytics (MFG-11, S47) đã được nhóm cập nhật trong `c249206f`, `97ef5c19`; đợt này chỉ thêm C-13.

- Module spec: MFG-01 v1.2 (`/activate`), MFG-04 v1.6 (nội dung tiếng Anh, vùng in tới gấu, Sales xem sản phẩm), MFG-05 v1.7 (huỷ yêu cầu thiết kế có phí, file check 150 dpi, mô hình 3D), MFG-06/07/09 v2.3 (huỷ trả phí rồi xác nhận, quote request, kiểm tra mã số thuế, nút xem/tải hợp đồng, ngày giao chính thức), MFG-08 v1.5 (bảng 7 cột, "Contract & deposit" thay "Closing", Add lead, quote history, bỏ checklist trước Quotation), MFG-10 v5.3 (Extra orders, ship together, thông báo batch, ngày giao chính thức), MFG-11 v1.8 (C-13), MFG-12 v1.5 (C-14).
- Screen spec: S32 Removed; S36/S37 gộp vào S27/S28/S54; S27, S28, S54 viết lại mục 3–8 theo Sales Pipeline mới; S46 thêm trang batch; thêm S58 (My quote requests) và S59 (Account activation). Danh sách đủ ở screen-list và function-list.
- Data model: 107 bảng (trước 103), ERD 79 bảng nghiệp vụ và 133 quan hệ; bảng mới `product_english_copy`, `quote_requests`, `quote_request_prices`, `batch_ship_together`; ba khoá ngoại batch (C-20).
- Ảnh màn hình chưa chụp lại (ảnh cũ, lệch giao diện mới): S01, S03, S17, S18, S20, S27, S28, S29, S30, S31, S32, S33, S34, S35, S36, S37, S38, S41, S46, S49, S53, S54; có thể S22, S26. S58, S59 chưa có ảnh.
- Câu hỏi mới: C-27 đến C-41.
- Báo cáo chi tiết của từng nhóm việc nằm ngoài repo (ghi chú phiên), tóm tắt ở trên.

## 10. Đợt đồng bộ 3 (2026-12-22)

Nhánh `dev-ak-spec-sync-3` từ `dev` `4a17a2ec`. Đọc các thay đổi `1ae5be3d..4a17a2ec` (đến PR #222) trong `apps/`, `packages/`, `supabase/`, `integrations/`. Logo vector, cắt/xoá ảnh, xoá nền bằng mô tả (PR của `97ab2e36`) và email đặt hàng/giao hàng (PR #213) đã được nhóm ghi vào spec từ trước; đợt này ghi phần còn thiếu.

- Mẫu vật: website không có form yêu cầu sửa mẫu (BUG-61). MFG-06 v2.4 (US-2.6, BR-015, BR-020, bảng trạng thái, sơ đồ), PRD M-7 và mục 6, usage-flow, README spec, function-list F-PAY-003, S30, S35.
- Ảnh tay áo trên đơn: MFG-06 BR-022, MFG-05, S20, S30, S33, S35, S54; data model `order_design_files.left_asset_id`, `right_asset_id`.
- Chính sách Batch `batch-2026-12-22.1` (bỏ hạn đăng ký có mẫu và hạn sửa mẫu): MFG-10 v5.4, S31, function-list, screen-list.
- Sửa lỗi UAT và staff: S13 (thông báo mẫu đã gửi, ngôn ngữ thông báo), S15 và S20 (giữ vải, màu đã chọn), S24 (đánh dấu mọi trường sai), S29, S30 (quay lại từ báo giá), S33 và S35 (thứ tự size), S54 (thanh chặng theo đơn, cảnh báo sửa chưa lưu), S59 (giữ link khi tải lại).
- S20: hai quy tắc cùng mang số SR-006; quy tắc về viền áo đổi thành SR-008.
- Số liệu tại đợt 3 không đổi (mục 11 sau đó giảm còn 58 màn hình): 59 màn hình, 125 mã chức năng, 107 bảng, 133 quan hệ. Migration: 206.
- Ảnh màn hình không chụp lại. Ngoài danh sách ở mục 9, ảnh S24, S35 và S54 có thể lệch thêm.

## 11. Áp dụng câu trả lời của chủ dự án (2026-12-22)

Nhánh `dev-ak-spec-sync-3`. Áp dụng C-01, 03, 05, 07, 08, 09, 14, 16, 19, 22, 23, 24, 25, 38, 39 và hai chỗ sửa chữ C-34, C-35 vào code, spec và data. C-21, C-41 đã thực hiện trên database cùng ngày.

Lượt 2 cùng ngày (order, thanh toán, batch): áp dụng C-28, 29, 30, 31, 33, 36, 37, 40, 42; C-32 giữ nguyên code theo chủ dự án. Migration mới `20261222253000_order_owner_answers.sql` đã chạy trên database chung. Không còn câu hỏi nào ở mục 8 chờ trả lời; còn lại là lần chạy SYS-E2E-002, SYS-INT-002, SYS-INT-003 mới (C-24).
