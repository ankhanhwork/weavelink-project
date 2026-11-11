# Test case R6-1 — Hủy đơn và hoàn tiền (Storefront + Staff)

Phạm vi: R6-1 trên nhánh `dev-qa-r6-commerce` — hủy đơn trước sản xuất, hoàn tiền mô phỏng, tiền cọc đến muộn và giao diện S35/S37 theo mockup.
Nguồn yêu cầu: MFG-06 BR-006/BR-008/BR-013, MFG-07 US-2, MFG-09 US-2.3; màn hình S35, S37 (và S34, S36, S40 là trang đích).
Thanh toán và hoàn tiền **là mô phỏng**: không có ngân hàng hay VNPay nào được gọi.

## 0. Chuẩn bị

1. Chạy hai app trên máy: `npm run dev:storefront` (http://localhost:3000) và `npm run dev:staff` (http://localhost:3001).
2. Tài khoản demo (mật khẩu trong `.env`, khóa `DEMO_CUSTOMER_PASSWORD` / `DEMO_STAFF_PASSWORD`):
   - Khách: `demo.user07@example.invalid` — đăng nhập tại http://localhost:3000/login
   - Sales Admin: `demo.user01@example.invalid` — đăng nhập tại http://localhost:3001/staff/login
3. Tạo đơn mẫu (mỗi lần chạy tạo **2 đơn mới**: một đơn `Confirmed` đã đặt cọc và một đơn `AwaitingDeposit` đang có lượt đặt cọc chưa thanh toán):
   ```bash
   R6_SIGNER_NAME="Bùi Nhật Khang" node tools/check_r6_cancellation_local.mjs --prepare
   ```
   Lệnh in ra hai mã đơn (UUID). Trong tài liệu này gọi là **Đơn A** (Confirmed) và **Đơn B** (AwaitingDeposit). Mở chi tiết bằng:
   - Khách: `http://localhost:3000/orders/<mã đơn>`
   - Staff: `http://localhost:3001/admin/orders/<mã đơn>`
4. Các test làm thay đổi đơn (hủy, sản xuất…) sẽ dùng hết đơn đó. Chạy lại lệnh ở bước 3 khi cần đơn mới.
5. Ghi kết quả mỗi test: **Pass / Fail**, kèm ảnh chụp và mã đơn nếu Fail.

---

## A. Storefront — trang khách (S35, S34, S40)

### SF-01 — Trang chi tiết đơn hiển thị đúng bố cục mockup
**Reproduce**
1. Đăng nhập tài khoản khách.
2. Mở chi tiết **Đơn A**.

**Expected**
- Breadcrumb `Home / My orders / Order #SO-…`.
- Tiêu đề `Order #SO-…` kèm nhãn trạng thái `Confirmed`; dòng dưới ghi ngày đặt, mã/ tên sản phẩm và số lượng (`10 pcs`).
- Thanh tiến trình có 11 bước (có bước "Sample preparing"); 6 bước đầu có dấu ✓, bước 7 "Confirmed" được tô nổi bật.
- Khung xanh "Deposit received".
- Cột trái: "Sample shipment details", "Order details", "Contract" (nhãn `Signed`, nút "Download contract PDF"), "Activity".
- Cột phải: "Order summary" (Order total 1.780.000 VND), "Payment schedule" (Deposit 890.000 VND · Paid; Balance 890.000 VND), "Payments & refunds" (Deposit `Succeeded`), "Cancel order", "Need help?".

### SF-02 — Khung hủy báo trước số tiền sẽ được hoàn
**Reproduce**
1. Mở chi tiết **Đơn A** (đã đặt cọc).
2. Bấm "Cancel order" ở cột phải để mở khung.

**Expected**
- Khung hiện câu: "Your captured payment of 890.000 VND will be refunded in full to the original method. No cancellation fee is deducted. (Classroom simulation)".
- Có ô "Cancellation reason" và nút "Confirm cancellation".

### SF-03 — Không thể hủy khi chưa nhập lý do
**Reproduce**
1. Mở khung "Cancel order" của **Đơn A**.
2. Để trống ô lý do → quan sát nút.
3. Nhập toàn khoảng trắng (vài dấu cách) → quan sát nút.
4. Nhập lý do thật, ví dụ `Đổi kế hoạch mua hàng` → quan sát nút.

**Expected**
- Bước 2 và 3: nút "Confirm cancellation" bị mờ, không bấm được.
- Bước 4: nút bấm được.
- Ô lý do không cho nhập quá 500 ký tự.

### SF-04 — Khách hủy đơn đã đặt cọc (Confirmed)
**Reproduce**
1. Mở khung "Cancel order" của **Đơn A**, nhập lý do `Đổi kế hoạch mua hàng`.
2. Bấm "Confirm cancellation".
3. Trên trang "My orders", mở lại **Đơn A**.

**Expected**
- Sau bước 2, trang tự chuyển về "My orders" (`/orders`); Đơn A có trạng thái `Cancelled`.
- Ở chi tiết: nhãn `Cancelled`; khung đỏ nhạt "Order cancelled" ghi ngày hủy và đúng lý do đã nhập.
- Thanh tiến trình dừng ở bước "Confirmed" với màu đỏ.
- Thẻ Contract có nhãn `Voided`, vẫn tải được PDF.
- "Payments & refunds" có thêm dòng "Refund (simulated)" `Pending` 890.000 VND.
- "Activity" có thêm "Order Cancelled" và "Refund Requested".
- Không còn khung "Cancel order".

### SF-05 — Đơn chưa đặt cọc: hủy không cần hoàn tiền
**Reproduce**
1. Mở chi tiết **Đơn B** (AwaitingDeposit).
2. Quan sát khung xanh ở đầu trang.
3. Mở khung "Cancel order".

**Expected**
- Khung xanh "Pay your deposit" có nút "Continue deposit payment · 890.000 VND".
- Khung hủy ghi: "No payment has been captured, so no refund is needed."

### SF-06 — Tiền cọc đến muộn sau khi đơn đã bị hủy
**Reproduce**
1. Làm **ST-03** trước (Sales Admin hủy **Đơn B**).
2. Với tài khoản khách, mở `http://localhost:3000/orders/<Đơn B>/payment?purpose=DEPOSIT`.
3. Bấm "Simulate success".
4. Xem trang chi tiết **Đơn B**.

**Expected**
- Đơn vẫn `Cancelled`, không bị mở lại.
- "Payments & refunds": Deposit `Succeeded` 890.000 VND và "Refund (simulated)" `Pending` 890.000 VND.
- "Activity" có lần lượt: "Demo Payment Succeeded", "Late Deposit Received", "Refund Requested".

### SF-07 — Kết quả hoàn tiền phía Staff hiện đúng cho khách
**Reproduce**
1. Làm **ST-04** và **ST-05** trên đơn đã hủy ở SF-04.
2. Khách tải lại chi tiết đơn đó.

**Expected**
- "Payments & refunds" có 2 dòng hoàn tiền: `Failed` (kèm lý do thất bại) và `Succeeded`, đều 890.000 VND.

### SF-08 — Không còn nút hủy khi đã sản xuất hoặc đã hoàn tất
**Reproduce**
1. Tạo đơn mới (bước 0.3). Staff bấm "Start production" trên **Đơn A** mới (xem ST-06).
2. Khách mở chi tiết đơn đó.
3. Khách mở đơn `SO-2026-0001` (Completed) từ "My orders".

**Expected**
- Bước 2: khung xanh "Your order is in production"; **không** có khung "Cancel order".
- Bước 3: khung "Order completed"; **không** có khung "Cancel order".

### SF-09 — Hủy trên dữ liệu cũ bị chặn
**Reproduce**
1. Mở chi tiết một **Đơn A** mới ở 2 tab trình duyệt (tab 1 và tab 2).
2. Tab 1: hủy đơn với một lý do bất kỳ.
3. Tab 2 (chưa tải lại): mở khung "Cancel order", nhập lý do, bấm "Confirm cancellation".

**Expected**
- Tab 2 hiện thông báo lỗi màu đỏ, bắt đầu bằng `VERSION_CONFLICT` hoặc `CANCEL_NOT_ALLOWED`.
- Đơn chỉ bị hủy một lần: chỉ có một dòng hoàn tiền và một sự kiện "Order Cancelled".

### SF-10 — Thông báo cho khách
**Reproduce**
1. Sau SF-04, bấm biểu tượng chuông ở góc trên.

**Expected**
- Có thông báo tiếng Việt: "Đơn hàng đã được hủy." và "Yêu cầu hoàn tiền mô phỏng đã được tạo.".
- Sau ST-05 có thêm "Hoàn tiền mô phỏng đã thành công.".

### SF-11 — Hiển thị trên điện thoại
**Reproduce**
1. Mở chi tiết bất kỳ đơn nào ở độ rộng 375px (DevTools → chế độ điện thoại).
2. Cuộn hết trang theo chiều dọc, rồi thử kéo ngang.

**Expected**
- Không có thanh cuộn ngang cho cả trang; mã SHA-256 tự xuống dòng.
- Hai cột xếp thành một cột; thanh tiến trình cuộn ngang trong khung của nó.
- Các nút đủ lớn để bấm, chữ không bị che.

---

## B. Staff — trang Sales Admin (S37, S36)

### ST-01 — Trang chi tiết đơn hiển thị đúng bố cục mockup
**Reproduce**
1. Đăng nhập Sales Admin.
2. Mở chi tiết **Đơn A**.

**Expected**
- Tiêu đề `Order #SO-…` kèm nhãn `Confirmed`; dòng dưới ghi tên người mua, thời điểm tạo, `version`.
- Nút "Cancel order" ở góc trên bên phải.
- Thanh tiến trình: 6 bước ✓, bước 7 "Deposit verified" tô vàng.
- Thẻ "Items": tên sản phẩm, SKU, phiên bản thiết kế, size `S 10`; các dòng Subtotal, Design fee, Discount, Shipping, Tax (demo), Total 1.780.000 ₫.
- Thẻ "Update fulfillment": `Confirmed → InProduction` và nút "Start production".
- Cột phải: CUSTOMER, CONTRACT (`Signed`, nút "Open contract PDF"), PAYMENT (Deposit `Succeeded` 890.000 ₫; Balance `Locked` 890.000 ₫), ACTIVITY (tên sự kiện dễ đọc, không có chuỗi JSON).

### ST-02 — Nút hủy mở bảng xác nhận, không hủy ngay
**Reproduce**
1. Trên chi tiết **Đơn A**, bấm "Cancel order" ở góc trên.
2. Quan sát nút "Confirm cancellation" khi ô lý do còn trống.
3. Bấm "Keep order".

**Expected**
- Bước 1: hiện khung "Cancel this order?" với câu "Captured payments will be refunded in full (simulated) without a cancellation fee." Đơn **chưa** bị hủy.
- Bước 2: "Confirm cancellation" bị mờ.
- Bước 3: khung đóng lại, đơn vẫn `Confirmed`.

### ST-03 — Sales Admin hủy đơn chưa đặt cọc
**Reproduce**
1. Mở chi tiết **Đơn B**, bấm "Cancel order".
2. Nhập lý do `Đơn tạo trùng`, bấm "Confirm cancellation".
3. Mở lại **Đơn B** từ danh sách.

**Expected**
- Khung xác nhận ghi "No payment has been captured; no refund is needed."
- Sau bước 2, trang về danh sách đơn (`/admin/orders`); Đơn B hiện `Cancelled`.
- Chi tiết có khung đỏ "Cancelled … from AwaitingDeposit · Reason: Đơn tạo trùng".
- Không còn nút "Cancel order". Thẻ Contract `Voided`. Chưa có dòng hoàn tiền (cho tới khi làm SF-06).

### ST-04 — Ghi nhận hoàn tiền thất bại phải có lý do
**Reproduce**
1. Mở chi tiết đơn vừa hủy ở SF-04 (có refund `Pending`).
2. Ở thẻ PAYMENT → "Refunds (simulated, no bank contacted)", để trống "Failure reason" và quan sát nút "Record refund failure".
3. Nhập `Ngân hàng mô phỏng từ chối`, bấm "Record refund failure".

**Expected**
- Bước 2: "Record refund failure" bị mờ.
- Bước 3: dòng hoàn tiền chuyển `Failed` và hiện lý do; xuất hiện nút "Retry failed refund"; Activity có "Refund Failed".

### ST-05 — Thử lại hoàn tiền rồi ghi nhận thành công
**Reproduce**
1. Tiếp ST-04, bấm "Retry failed refund".
2. Bấm "Record refund success" ở dòng `Pending` mới.

**Expected**
- Bước 1: có thêm một dòng `Pending` 890.000 ₫; nút "Retry failed refund" biến mất (không tạo được yêu cầu trùng).
- Bước 2: dòng đó chuyển `Succeeded`; không còn nút ghi kết quả; Activity có "Refund Requested" rồi "Refund Succeeded".

### ST-06 — Không hủy được khi đã bắt đầu sản xuất
**Reproduce**
1. Mở chi tiết một **Đơn A** mới, bấm "Start production".
2. Quan sát nút ở góc trên.

**Expected**
- Đơn chuyển `InProduction`; "Update fulfillment" hiện `InProduction → Shipped`.
- Nút góc trên đổi thành "Cancel order · not available" và bị mờ.

### ST-07 — Form giao hàng chỉ mở khi đủ thông tin bắt buộc
**Reproduce**
1. Tiếp ST-06 (đơn đang `InProduction`).
2. Để trống "Carrier" và "Tracking number", quan sát nút "Mark as shipped".
3. Nhập Carrier `Synthetic Carrier`, Tracking number `TEST-001`; có thể chọn ngày ở 2 ô "Estimated delivery" (không bắt buộc). Bấm "Mark as shipped".

**Expected**
- Bước 2: "Mark as shipped" bị mờ.
- Bước 3: đơn chuyển `Shipped`; dòng "Goods shipment" hiện carrier/tracking và "Estimated by Dony" nếu đã chọn ngày.

### ST-08 — Hai thao tác cùng lúc: chỉ một thao tác thành công
**Reproduce**
1. Mở chi tiết một **Đơn A** mới ở 2 tab Staff.
2. Tab 1: bấm "Start production".
3. Tab 2 (chưa tải lại): bấm "Cancel order", nhập lý do, bấm "Confirm cancellation".

**Expected**
- Tab 2 báo lỗi `VERSION_CONFLICT: Reload the current order before continuing.`
- Đơn vẫn `InProduction`, không có sự kiện "Order Cancelled".

### ST-09 — Thông báo cho Sales Admin
**Reproduce**
1. Sau SF-04 / ST-03 / SF-06, bấm "Notifications" trên thanh trên cùng.

**Expected**
- Có thông báo "Đơn hàng cần theo dõi" với nội dung tương ứng: "Đơn hàng đã được hủy.", "Yêu cầu hoàn tiền mô phỏng đã được tạo.", "Đã nhận tiền đặt cọc sau khi đơn bị hủy; khoản này sẽ được hoàn lại.", "Hoàn tiền mô phỏng đã thành công.".

### ST-10 — Tài khoản Sales thường chỉ được xem (nếu có tài khoản Sales được gán khách demo)
**Reproduce**
1. Đăng nhập bằng tài khoản vai trò Sales (không phải Sales Admin) đang được gán khách demo.
2. Mở chi tiết một đơn của khách đó.

**Expected**
- Không có nút "Cancel order", không có nút ghi kết quả hoàn tiền.
- "Update fulfillment" ghi "Read-only: Sales Admin performs fulfillment updates."
- Nếu không có tài khoản Sales phù hợp: ghi **Not run**, không ghi Pass.

### ST-11 — Hiển thị trên điện thoại và tablet
**Reproduce**
1. Mở chi tiết một đơn ở 375px, rồi ở 768px.

**Expected**
- Không có thanh cuộn ngang cho cả trang.
- 375px: thanh tiến trình chia 2 cột; các thẻ xếp một cột.
- 768px: các thẻ xếp một cột, đọc được đầy đủ.

---

## C. Liên thông hai portal

### X-01 — Số tiền và trạng thái khớp giữa Storefront và Staff
**Reproduce**
1. Sau SF-04 → ST-04 → ST-05, mở cùng một đơn ở cả hai trang.

**Expected**
- Cả hai trang: `Cancelled`, cùng lý do hủy, hợp đồng `Voided`, deposit 890.000, hai dòng hoàn tiền `Failed` + `Succeeded` cùng số tiền.
- Tổng tiền đã hoàn thành công không vượt quá số tiền đã thu (890.000).

### X-02 — Sau khi hủy, không thể tiếp tục quy trình
**Reproduce**
1. Trên một đơn đã hủy, Staff tìm các nút sản xuất/giao hàng; khách tìm nút thanh toán hoặc ký hợp đồng.

**Expected**
- Staff: "Update fulfillment" ghi "No staff fulfillment step in Cancelled."
- Khách: không có nút thanh toán, ký hợp đồng hay hủy (trừ trường hợp SF-06, nơi lượt đặt cọc đang dở vẫn có thể mô phỏng để kiểm tra tiền đến muộn).

---

## D. Kết quả chạy test — 10/11/2026 08:28 (giờ Việt Nam)

- Người chạy: AI coding agent (Claude), thao tác thật trên trình duyệt tại localhost; Storefront :3000, Staff :3001; nhánh `dev-qa-r6-commerce` (commit `3e8d976` + bản sửa ngày dự kiến bên dưới).
- Tài khoản: khách `demo.user07`, Sales Admin `demo.user01`.
- Đơn dùng để test: `SO-2026-0007` (Đơn A, Confirmed), `SO-2026-0008` (Đơn B, AwaitingDeposit), `SO-2026-0009` (Đơn A mới: sản xuất, giao hàng), `SO-2026-0010` (Đơn B mới: hủy ở tab cũ), `SO-2026-0001` (Completed).
- Đối chiếu database (Supabase dev) sau khi chạy: 0007 Cancelled từ Confirmed, hoàn `Failed` + `Succeeded` 890.000 (đã hoàn 890.000 / đã thu 890.000); 0008 Cancelled từ AwaitingDeposit, cọc muộn 890.000, hoàn `Pending`; 0009 Shipped, 0 sự kiện hủy, ngày dự kiến lưu 2026-11-12..2026-11-14; 0010 Cancelled, đúng 1 sự kiện hủy với lý do của tab 1.

**Tổng: 23 Pass · 0 Fail còn tồn · 1 Not run.** ST-07 phát hiện 1 lỗi hiển thị, đã sửa và chạy lại đạt.

| Mã | Tiêu đề | Kết quả | Đơn | Ghi chú thực tế |
|---|---|---|---|---|
| SF-01 | Bố cục S35 theo mockup | ✅ Pass | 0007 | Đủ breadcrumb, nhãn `Confirmed`, 11 bước (6 ✓, bước 7 đang chọn), khung "Deposit received", các thẻ hai cột; Order total 1.780.000, Deposit 890.000 · Paid. |
| SF-02 | Khung hủy báo trước số tiền hoàn | ✅ Pass | 0007 | Đúng câu "Your captured payment of 890.000 VND will be refunded in full…". |
| SF-03 | Không hủy khi chưa có lý do | ✅ Pass | 0007 | Trống và toàn khoảng trắng: nút mờ; có lý do: nút bấm được; ô giới hạn 500 ký tự. |
| SF-04 | Khách hủy đơn Confirmed | ✅ Pass | 0007 | Về `/orders`, dòng 0007 `Cancelled`; khung đỏ có ngày và lý do; bước 7 màu đỏ; hợp đồng `Voided` (PDF vẫn tải: API trả chuyển hướng tới link ký); refund `Pending` 890.000; Activity thêm "Order Cancelled", "Refund Requested"; không còn khung hủy. |
| SF-05 | Đơn chưa cọc: hủy không hoàn | ✅ Pass | 0008 | Khung "Pay your deposit" · "Continue deposit payment · 890.000 VND"; khung hủy ghi "No payment has been captured…". |
| SF-06 | Tiền cọc đến muộn sau khi hủy | ✅ Pass | 0008 | Sau "Simulate success": vẫn `Cancelled`; Deposit `Succeeded` + Refund `Pending` 890.000; Activity: Demo Payment Succeeded → Late Deposit Received → Refund Requested. |
| SF-07 | Kết quả hoàn tiền hiện cho khách | ✅ Pass | 0007 | Hai dòng: `Failed` (kèm "Ngân hàng mô phỏng từ chối") và `Succeeded`, 890.000 mỗi dòng. |
| SF-08 | Không hủy khi đã sản xuất/hoàn tất | ✅ Pass | 0009, 0001 | 0009: "Your order is in production", không có khung hủy. 0001: "Order completed", không có khung hủy. |
| SF-09 | Hủy trên dữ liệu cũ bị chặn | ✅ Pass | 0010 | Tab 2 báo `VERSION_CONFLICT: Reload the current order before cancelling.`; DB chỉ 1 sự kiện hủy. |
| SF-10 | Thông báo cho khách | ✅ Pass | — | Có đủ: "Đơn hàng đã được hủy.", "Yêu cầu hoàn tiền mô phỏng đã được tạo.", "Hoàn tiền mô phỏng chưa thành công; Dony sẽ xử lý lại.", "Hoàn tiền mô phỏng đã thành công.", "Đã nhận tiền đặt cọc sau khi đơn bị hủy…". |
| SF-11 | Hiển thị điện thoại | ✅ Pass | 0007 | 375px: không cuộn ngang trang, 1 cột, thanh bước cuộn trong khung. Link chữ "Home", "My orders", "Contact us →" cao dưới 24px (link chữ trong dòng, được miễn). |
| ST-01 | Bố cục S37 theo mockup | ✅ Pass | 0007 | Nhãn `Confirmed`, "· version 8", nút "Cancel order"; 6 ✓, bước 7 "Deposit verified"; Items có size `S 10` và 6 dòng giá (Total 1.780.000 ₫); `Confirmed → InProduction` + "Start production"; Contract `Signed` + "Open contract PDF"; Deposit `Succeeded`, Balance `Locked`; Activity không có JSON. |
| ST-02 | Nút hủy mở bảng xác nhận | ✅ Pass | 0007 | Hiện "Cancel this order?", nút xác nhận mờ khi trống; "Keep order" đóng khung, đơn vẫn `Confirmed`. |
| ST-03 | Sales Admin hủy đơn chưa cọc | ✅ Pass | 0008 | Câu "No payment has been captured; no refund is needed."; về `/admin/orders`, `Cancelled`; khung "Cancelled … from AwaitingDeposit · Reason: Đơn tạo trùng"; không còn nút hủy; Contract `Voided`; chưa có refund. Lưu ý: request hủy mất hơn 6 giây mới chuyển trang. |
| ST-04 | Ghi hoàn tiền thất bại cần lý do | ✅ Pass | 0007 | Trống lý do: "Record refund failure" mờ; sau khi ghi: `Failed` kèm lý do, hiện "Retry failed refund", Activity "Refund Failed". |
| ST-05 | Thử lại rồi ghi thành công | ✅ Pass | 0007 | Thêm 1 dòng `Pending`, nút thử lại biến mất; ghi thành công → `Succeeded`, hết nút ghi; Activity "Refund Requested" → "Refund Succeeded". |
| ST-06 | Không hủy khi đã sản xuất | ✅ Pass | 0009 | Sau "Start production": `InProduction`, `InProduction → Shipped`, nút "Cancel order · not available" bị mờ. |
| ST-07 | Form giao hàng cần đủ thông tin | ✅ Pass (sau khi sửa) | 0009 | Thiếu carrier/tracking: nút mờ; đủ: `Shipped`. **Lỗi tìm thấy:** ngày dự kiến 12–14/11 hiện thành `2026-11-11T17:00:00.000Z – 2026-11-13T17:00:00.000Z` (sai 1 ngày, dạng thô) ở cả S35 và S37. Đã sửa hiển thị theo giờ Việt Nam; chạy lại: "12/11/2026 – 14/11/2026" ở cả hai trang. |
| ST-08 | Hai thao tác cùng lúc | ✅ Pass | 0009 | Tab 2 báo `VERSION_CONFLICT: Reload the current order before continuing.`; đơn vẫn `InProduction`, DB 0 sự kiện hủy. |
| ST-09 | Thông báo cho Sales Admin | ✅ Pass | — | Tiêu đề "Đơn hàng cần theo dõi"; có đủ 4 nội dung hủy, yêu cầu hoàn, cọc muộn, hoàn thành công. |
| ST-10 | Sales thường chỉ được xem | ⏸ Not run | — | Tài khoản Sales được gán khách demo là `demo.user02`, nhưng mật khẩu không có trong `.env` và chủ dự án chỉ cho phép dùng 2 tài khoản demo. Cần chủ dự án cấp quyền để chạy. |
| ST-11 | Hiển thị điện thoại và tablet | ✅ Pass | 0009 | 375px và 768px: không cuộn ngang; 375px thanh bước 2 cột; các thẻ 1 cột. |
| X-01 | Số liệu khớp giữa hai portal | ✅ Pass | 0007 | Cả hai: `Cancelled`, cùng lý do, `Voided`, deposit 890.000, refund `Failed` + `Succeeded`; đã hoàn 890.000 = đã thu 890.000. |
| X-02 | Sau khi hủy không thể tiếp tục | ✅ Pass | 0008 | Staff: "No staff fulfillment step in Cancelled."; khách: không có nút ký, hủy hay thanh toán ở khung chính, chỉ còn link lượt cọc đang dở (dùng cho SF-06). |

### Quan sát ngoài phạm vi R6-1 (chưa sửa, bàn giao Tester 3)
1. S35 ở trạng thái `Shipped` hiện nút "Confirm delivery received" cả khi Dony chưa ghi bằng chứng giao hàng; bấm sẽ bị server từ chối (`RECEIPT_NOT_AVAILABLE`). Hành vi có từ R4.
2. S34 bỏ qua tham số `?status=` trên URL (vẫn liệt kê mọi đơn); bộ lọc chỉ hoạt động qua ô chọn trên trang.
3. Một số thao tác Staff mất hơn 6 giây trên database dev dùng chung trước khi trang chuyển.
4. "Payment schedule" của đơn đã hủy vẫn ghi "Due 7 calendar days…" cho phần balance.
