# Kế hoạch thiết kế Front-end WeaveLink (Dony)

| Trường | Giá trị |
|---|---|
| Trạng thái | Đề xuất. Chờ nhóm duyệt; chưa thay đổi code |
| Phạm vi | Storefront (`apps/storefront`) và Staff CRM (`apps/staff`) |
| Nguồn nghiệp vụ | `docs/prd.md`, `docs/spec/screens/S01–S48`, mockup trong `docs/spec/screens/img/` |
| Tham chiếu ngoài | Coolmate (coolmate.me), Uniqlo (uniqlo.com/vn), Custom Ink (customink.com, Design Lab) |

> Đây là kế hoạch trình bày (UI/UX) và không thay đổi quy tắc nghiệp vụ. Mọi trạng thái, giá, quyền và gate vẫn theo spec. Các mẫu học từ website tham chiếu chỉ áp dụng khi không mâu thuẫn với spec. Ví dụ: không thêm giỏ hàng nhiều sản phẩm, không thêm chọn size trên S20 và không thêm voucher.

---

## 1. Hiểu hệ thống: WeaveLink khác một web bán lẻ ở đâu

WeaveLink là **B2B made-to-order (may theo đơn)**, không phải bán lẻ có sẵn hàng. Hệ quả cho UX:

| Bán lẻ (Coolmate/Uniqlo) | WeaveLink (Dony) | Hệ quả thiết kế |
|---|---|---|
| Thêm giỏ hàng, thanh toán 1 lần | Sản phẩm → **thiết kế** → báo giá → duyệt digital → duyệt mẫu thật → hợp đồng → cọc → sản xuất → nhận hàng → trả phần còn lại | Trục chính của UX là **tiến trình đơn hàng (stepper 10 bước)**, không phải giỏ hàng |
| Giá cố định | Giá theo **bậc số lượng**, phí in, phí ship, cọc/còn lại | Bảng giá theo bậc phải hiển thị **ngay từ trang sản phẩm**. Tổng tiền luôn hiện ở cột phải |
| Khách vãng lai | Doanh nghiệp, shop đặt lại, có Sales phụ trách | Hiển thị Sales phụ trách, “Cần hỗ trợ?”, lịch sử hoạt động, chứng từ |
| Đơn xong trong vài ngày | Đơn kéo dài nhiều tuần, nhiều lần khách phải hành động | Mỗi màn chi tiết đơn phải trả lời: **“Bây giờ tôi cần làm gì?”** (một hành động chính) |

**Hai portal, hai tính cách:**
- **Storefront** dành cho khách hàng: thoáng, ảnh lớn, tin cậy, hướng dẫn từng bước (học Uniqlo, Coolmate, Custom Ink).
- **Staff CRM** dành cho Sales, Sales Admin và System Admin: mật độ thông tin cao, sidebar tối, bảng và bộ lọc, tối ưu thao tác (theo mockup S37).

---

## 2. Hiện trạng và vấn đề cần xử lý trước

1. **Hai hệ màu đang tồn tại song song.** `apps/storefront/src/app/globals.css` vẫn giữ màu scaffold cũ (`#153b32` xanh rêu, nền kem `#f5f3ea`, Arial). Catalog và Design tool đã dùng navy/vàng theo mockup. Hậu quả là các trang chưa được “đồng bộ giao diện” (auth, orders, notifications…) trông như một website khác.
2. **Không có design token.** Màu được hard-code rải rác (`#10234a`, `#15345f`, `#075bbb`, `#f4b400`, `#e4a900`…), nên cùng một “navy” đang có nhiều mã khác nhau.
3. **CSS viết dồn một dòng rất dài theo từng trang** (`.design-page …`). Cách viết này khó review và dễ xung đột khi nhiều thành viên cùng sửa.
4. **Chưa có bộ component chung** (Button, Badge trạng thái, Stepper, Card tóm tắt tiền). Kế hoạch R0 đã dự trù `packages/ui` “khi thực sự tái sử dụng”, và đây chính là lúc cần.

→ **Ưu tiên số 1 là chuẩn hóa nền tảng (token và component), chưa thêm tính năng mới.**

---

## 3. Bài học từ 3 website tham chiếu

### 3.1 Uniqlo: rõ ràng, tin cậy, thông tin sản phẩm minh bạch
- Lưới sản phẩm sạch, ảnh nền xám nhạt đồng nhất, **swatch màu ngay trên card**.
- Trang chi tiết có **thông tin chất liệu và hướng dẫn chọn size** đầy đủ và đặt trong accordion để không rối.
- Bộ lọc gọn. Trên mobile, bộ lọc mở dạng **bottom sheet**.
- Typography in hoa đậm cho tiêu đề và nhiều khoảng trắng. Mockup Dony đã đi theo hướng này.
- **Áp dụng:** S14 Catalog, S15 Product Detail, Home S01.

### 3.2 Coolmate: thân thiện với người Việt và tối ưu mobile
- **Mobile-first**: bottom nav, nút hành động chính dính (sticky) cuối màn hình.
- Định dạng **giá VND rõ ràng** (`1.650.000₫`). Ngôn ngữ gần gũi, có cam kết dịch vụ (đổi trả, giao nhanh) ngay dưới nút mua.
- Có “Coolmate Uniform” và đồng phục doanh nghiệp, là tệp khách giống Dony.
- **Áp dụng:** định dạng tiền, khối “cam kết” (chất lượng, mẫu thật trước sản xuất, hợp đồng rõ ràng) trên S15/S33, thanh hành động sticky trên mobile.

### 3.3 Custom Ink Design Lab: chuẩn mực cho công cụ tự thiết kế
- Bố cục **3 vùng**: công cụ bên trái, canvas lớn ở giữa, sản phẩm và giá ở thanh dưới hoặc phải. S20 đã có cấu trúc này.
- **Giá cập nhật realtime** theo số lượng ngay trong design lab (“Get price”) và hiện rõ **bậc giảm giá theo số lượng**.
- **Lưu thiết kế / chia sẻ** để người khác duyệt trước khi đặt. Điều này phù hợp B2B: người thiết kế thường không phải người ký hợp đồng.
- Kiểm tra chất lượng ảnh upload (cảnh báo độ phân giải thấp), đường viền vùng in rõ ràng, và nút đặt nhanh vị trí (ngực trái/giữa). S20 đã có shortcuts.
- Hướng dẫn số lượng tối thiểu và thời gian sản xuất được nói rõ từ trước.
- **Áp dụng:** S20 Design Tool, S22 Mockups, S25 Gallery, S30 Create Order.

---

## 4. Định hướng thị giác (Design Direction)

Giữ nhận diện đã có trong mockup: **Navy và vàng Dony, công nghiệp, đáng tin, rõ ràng.**

### 4.1 Design tokens (đặt một chỗ, dùng chung cho cả hai app)

```css
:root {
  /* Brand */
  --color-navy-900: #10234a;   /* chữ chính, header, footer */
  --color-navy-700: #15345f;   /* nút chính (primary) */
  --color-blue-600: #075bbb;   /* link, trạng thái đang chọn */
  --color-gold-500: #f4b400;   /* CTA thương mại (Customize, Browse, Approve) */
  --color-gold-600: #e4a900;   /* hover CTA */
  /* Neutral */
  --color-bg: #ffffff;
  --color-surface: #f4f6f9;    /* nền section, nền ảnh sản phẩm */
  --color-border: #dce1e9;
  --color-text-muted: #5b6a82; /* phải đạt tương phản ≥ 4.5:1 trên nền trắng */
  /* Semantic */
  --color-success: #1f7a4d;  --color-success-bg: #e6f4ec;
  --color-warning: #8a5a00;  --color-warning-bg: #fff2d4;
  --color-danger:  #b42318;  --color-danger-bg:  #fdecea;
  --color-info:    #075bbb;  --color-info-bg:    #e8f0fc;
  /* Shape & space */
  --radius-sm: 4px; --radius-md: 8px;
  --space-1: 4px; --space-2: 8px; --space-3: 12px; --space-4: 16px;
  --space-6: 24px; --space-8: 32px; --space-12: 48px;
  --shadow-card: 0 1px 2px rgb(16 35 74 / .06);
  /* Type */
  --font-sans: "Be Vietnam Pro", "Inter", system-ui, sans-serif;
}
```

**Quy tắc màu nút** (hiện đang lẫn lộn, cần thống nhất):
| Loại | Màu | Dùng khi |
|---|---|---|
| CTA thương mại | Vàng nền và chữ navy | Hành động đưa khách tiến lên trong hành trình mua (Customize, Approve sample, Pay deposit) |
| Primary | Navy | Lưu và xác nhận trong form/công cụ (Save design, Mark as shipped) |
| Secondary | Viền navy, nền trắng | Lựa chọn thay thế (Request revision, Back) |
| Destructive | Đỏ viền | Hủy đơn (luôn có hộp xác nhận) |

Mỗi khu vực chỉ có **tối đa 1 nút vàng**.

### 4.2 Typography
- Font: **Be Vietnam Pro** (Google Fonts). Font này hiển thị dấu tiếng Việt chuẩn và hợp với phong cách in hoa đậm của mockup. Dùng `next/font` để tự host, tránh nhảy layout.
- Thang chữ: 12 / 14 / 16 (body) / 20 / 24 / 32 / 48. Tiêu đề trang in hoa, đậm 800, `letter-spacing: -0.02em`. Kicker 12px in hoa màu vàng đậm, kèm vạch vàng 40×3px phía trên (đã có trong mockup và nên giữ làm dấu hiệu nhận diện).
- Số tiền dùng `font-variant-numeric: tabular-nums` để các cột căn thẳng.

### 4.3 Lưới và breakpoint
- Container tối đa 1216px (76rem), gutter 24px trên desktop và 16px trên mobile.
- Breakpoints: `≤600` mobile, `≤1000` tablet, `>1000` desktop (giữ như CSS hiện có).
- Không cuộn ngang trên mobile, trừ khi người dùng chủ động cuộn bảng hoặc stepper.

---

## 5. Thư viện component (`packages/ui`)

Xây theo thứ tự ưu tiên. Mỗi component có đủ các trạng thái: default, hover, focus, disabled, loading và error.

| # | Component | Dùng ở | Ghi chú UX |
|---|---|---|---|
| 1 | `Button` (cta/primary/secondary/ghost/danger) | Mọi nơi | Cao tối thiểu 44px, có trạng thái loading (spinner và khóa double-click) |
| 2 | `StatusBadge` | S34–S37, S41 | Map **mỗi trạng thái đơn → 1 màu và 1 nhãn tiếng dễ hiểu** (vd. `AwaitingDeposit` → “Chờ đặt cọc”). Không hiển thị mã kỹ thuật thô cho khách |
| 3 | `OrderStepper` | S35, S37 | 10 bước theo PRD. Trên mobile hiển thị “Bước 5/10 · Chờ đặt cọc” kèm thanh tiến trình, bấm để mở danh sách đầy đủ |
| 4 | `NextActionCard` | S35, S37 | Một khối nổi bật trả lời “Việc tiếp theo”, có tối đa 1 CTA chính và 1 phụ (đúng mockup S35) |
| 5 | `MoneySummary` | S30, S33, S35, S37, S40 | Bảng tiền, dòng tổng nổi bật, định dạng `1.680.000 ₫`. Cọc và phần còn lại hiển thị kèm hạn |
| 6 | `PriceTierTable` | S15, S30 | Bảng bậc giá theo số lượng, tô sáng bậc hiện tại (học Custom Ink) |
| 7 | `ProductCard` | S01, S14 | Ảnh 1.2:1 nền xám, mã và loại, 3 dòng fact, nút Customize |
| 8 | `Alert` / `InlineError` | Mọi form | Hiển thị theo error envelope của spec (message, field_errors, request_id ở dạng thu gọn) |
| 9 | `EmptyState`, `Skeleton` | Danh sách | Thay chữ “Loading…” bằng skeleton đúng hình dạng nội dung |
| 10 | `Dialog` / `ConfirmDialog` | Hủy đơn, bỏ thay đổi, S21 | Có focus trap, Esc để đóng, nhắc rõ hậu quả |
| 11 | `DataTable` (Staff) | S36, S41, S16 | Sort, filter, header dính, số liệu căn phải, chuyển sang dạng card trên mobile |
| 12 | `ActivityTimeline` | S37, S35 | Lịch sử ai làm gì, lúc nào (minh bạch, tạo tin cậy cho B2B) |
| 13 | `AppShell` Storefront / Staff | Layout | Header, breadcrumb, footer; sidebar navy cho Staff |

---

## 6. Kế hoạch theo từng hành trình (ưu tiên Must → Should → Could)

### 6.1 Khám phá sản phẩm: S01, S14, S15 (học Uniqlo và Coolmate)
- **S01 Home:** giữ bố cục mockup (hero, sản phẩm nổi bật, **“6 bước từ ý tưởng đến đồng phục”**, danh mục theo ngành, CTA navy). Khối 6 bước là điểm UX quan trọng nhất cho B2B vì nó đặt kỳ vọng về quy trình dài ngay từ đầu.
- **S14 Catalog:** bộ lọc trái trên desktop, nút “Lọc (2)” mở bottom sheet trên mobile. Hiển thị chip các bộ lọc đang áp dụng và nút xóa từng chip. Giữ filter trên URL để Back không mất lựa chọn (spec yêu cầu).
- **S15 Product Detail:** gallery ảnh bên trái, thông tin bên phải theo thứ tự **Tên → Giá “từ …₫/sp” → Bảng bậc giá → Màu/Chất liệu/Kiểu in → CTA “Bắt đầu thiết kế” → Khối cam kết (Duyệt mẫu thật trước sản xuất · Hợp đồng rõ ràng · Thanh toán 2 đợt)**. Phần chi tiết chất liệu, bảng size và quy định in đặt trong accordion. Trên mobile, CTA dính đáy màn hình.

### 6.2 Tự thiết kế: S20–S23, S25 (học Custom Ink)
- Giữ bố cục 3 cột của mockup; trên mobile chuyển thành **canvas ở trên, tab công cụ ở dưới** (Tùy chọn · Ảnh · Vị trí).
- Cải tiến theo Custom Ink, vẫn trong phạm vi spec:
  - Vùng in luôn có viền nét đứt và nhãn kích thước. Khi artwork vượt vùng in: **viền đỏ, thông báo inline và khóa nút Lưu** (spec yêu cầu khóa).
  - Chỉ báo **“Bản nháp · chưa lưu”** luôn hiển thị; chặn rời trang khi có thay đổi (spec mục 8).
  - Upload: kéo thả, thanh tiến trình, kiểm tra loại/dung lượng phía client trước, hiển thị “1/5 ảnh”.
  - Ô số X/Y/W/H (mm) đồng bộ hai chiều với thao tác kéo thả.
  - **Thanh hành động dưới cố định:** Lưu thiết kế (primary) → Tiếp tục đặt hàng (CTA vàng, chỉ bật khi đã lưu, kèm tooltip giải thích lý do bị khóa).
  - Không thêm chọn size hoặc tính giá theo số lượng trên S20 vì spec giao việc đó cho S30.
- **S25 Gallery:** lưới thumbnail kèm phiên bản, ngày lưu và nút “Đặt hàng từ thiết kế này”.

### 6.3 Đặt hàng và báo giá: S30, S33
- **S30:** nhập size × số lượng dạng **lưới size** (S | M | L | XL, mỗi ô một input số, tổng tự cộng), kiểu nhập nhanh của Custom Ink. Cột phải là `MoneySummary` cập nhật realtime và tô sáng bậc giá đạt được, kèm gợi ý “Thêm 10 sp để đạt giá …₫”. Gợi ý này chỉ dùng dữ liệu bậc giá có sẵn, không tạo khuyến mãi mới.
- **S33 Order Summary:** trang xác nhận rõ ràng, gồm ảnh thiết kế, bảng size, tiền, **lịch thanh toán 2 đợt** và các bước tiếp theo.

### 6.4 Theo dõi đơn: S34, S35, S38, S40 (trọng tâm B2B)
- **S34:** danh sách dạng card trên mobile và dạng bảng trên desktop. Mỗi đơn có badge trạng thái và dòng **“Cần bạn: Duyệt mẫu”** nổi bật; tab lọc “Cần xử lý / Đang sản xuất / Hoàn tất”.
- **S35:** đúng mockup, gồm stepper, `NextActionCard`, chi tiết vận chuyển, chi tiết đơn, tiền và “Cần hỗ trợ?”. Tùy từng trạng thái, khối NextAction đổi nội dung: Duyệt thiết kế → Duyệt mẫu → Ký hợp đồng → Đặt cọc → Xác nhận đã nhận → Thanh toán phần còn lại.
- **S38 Hợp đồng:** khung đọc dạng tài liệu, mục lục; checkbox đồng ý và ô gõ tên đúng theo spec; nút ký chỉ bật khi hợp lệ.
- **S40 Thanh toán:** hiển thị số tiền lớn, nêu rõ là đợt cọc hay phần còn lại. Màn hình kết quả **chỉ đọc** (spec: IPN mới là nguồn sự thật), có trạng thái “Đang xác nhận thanh toán…” và hướng dẫn khi chậm.

### 6.5 Staff CRM: S36, S37, S39, S41, S46, S47
- AppShell có **sidebar navy cố định** theo mockup S37, nhóm menu theo vai trò; Sales chỉ thấy mục được phép, không hiện link bị khóa.
- **S36:** `DataTable` có filter theo trạng thái, khách và Sales, giữ filter qua URL; badge đếm “Cần xử lý”.
- **S37:** stepper ngang, cột trái (Items/Money và **Update fulfillment chỉ cho phép bước kế tiếp**), cột phải (Customer, Contract, Payment, Activity). Với vai trò Sales (chỉ đọc), ẩn khối thao tác và hiện ghi chú “Chỉ xem”.
- Tối ưu thao tác: phím tắt `/` để tìm kiếm, nút hành động có xác nhận và toast kết quả.

### 6.6 Tài khoản và thông báo: S04–S13
- Form auth một cột (≤440px) có nhãn trên input, hiện/ẩn mật khẩu, kiểm tra yêu cầu mật khẩu realtime và lỗi gắn đúng ô.
- S13: chuông có chấm đỏ đếm số chưa đọc; panel thả xuống trên desktop và trang riêng trên mobile; mỗi thông báo dẫn thẳng tới hành động cần làm.

---

## 7. Checklist tiêu chuẩn UX/UI cho e-commerce B2B (Definition of Done cho mỗi màn)

**Rõ ràng và tin cậy**
- [ ] Mỗi màn có 1 hành động chính rõ ràng; breadcrumb và tiêu đề đúng ngữ cảnh.
- [ ] Giá, phí và tổng luôn minh bạch, định dạng VND thống nhất; không có phí “bất ngờ” ở bước cuối.
- [ ] Trạng thái đơn hiển thị bằng ngôn ngữ người dùng, kèm bước tiếp theo và người chịu trách nhiệm.
- [ ] Có thông tin liên hệ/hỗ trợ ở các bước quan trọng (thanh toán, hợp đồng, duyệt mẫu).

**Phản hồi và trạng thái**
- [ ] Đủ 5 trạng thái: loading (skeleton), empty, error (giữ dữ liệu đã nhập), success (toast/xác nhận), conflict (409 → hướng dẫn tải lại).
- [ ] Nút gửi có trạng thái loading và chống bấm 2 lần (khớp với idempotency của spec).
- [ ] Hành động không hoàn tác được (hủy đơn, ký hợp đồng, thanh toán) phải có hộp xác nhận nêu hậu quả.

**Accessibility (WCAG 2.2 AA)**
- [ ] Tương phản chữ ≥ 4.5:1. Lưu ý chữ trắng trên nền vàng không đạt, nên luôn dùng chữ navy trên vàng.
- [ ] Vùng chạm ≥ 44×44px; focus ring nhìn thấy được (đã có `:focus-visible`).
- [ ] Mọi input có `<label>`; lỗi liên kết bằng `aria-describedby`; trạng thái không chỉ truyền đạt bằng màu.
- [ ] Dùng được hoàn toàn bằng bàn phím, kể cả canvas S20 (phím mũi tên dịch artwork 1mm, Shift để dịch 10mm).
- [ ] Ảnh có `alt`; thông báo động dùng `aria-live`.

**Responsive và hiệu năng**
- [ ] Kiểm tra ở 375px, 768px và 1280px; không cuộn ngang.
- [ ] Ảnh dùng `next/image`, đúng kích thước, lazy-load; LCP < 2.5s, CLS < 0.1 trên trang catalog.
- [ ] CTA chính dính đáy trên mobile ở S15, S20, S30, S35 và S40.

**Nhất quán**
- [ ] Chỉ dùng token, không dùng mã màu cứng; chỉ dùng component trong `packages/ui`.
- [ ] Ngôn ngữ giao diện thống nhất: chọn một ngôn ngữ chính (xem mục 9).

---

## 8. Lộ trình triển khai đề xuất

| Giai đoạn | Nội dung | Kết quả kiểm chứng |
|---|---|---|
| **D1. Nền tảng** | Tạo token, font Be Vietnam Pro, reset CSS; thay toàn bộ màu cũ (`#153b32`, nền kem) ở cả hai app; tách CSS dài một dòng thành file theo khu vực | Mọi trang hiện có dùng navy/vàng; typecheck và build pass; ảnh chụp trước/sau |
| **D2. Component lõi** | StatusBadge, OrderStepper, MoneySummary, NextActionCard (xong, `packages/auth/src`); Button, Alert, Skeleton, Dialog chưa làm | Áp dụng cho trang danh sách và chi tiết đơn của cả hai app |
| **D3. Hành trình mua** | S01, S14, S15 (accordion, bảng bậc giá, sticky CTA mobile) | Kiểm tra trên localhost ở 3 kích thước màn hình |
| **D4. Design tool** | S20 responsive mobile, kiểm tra phím, tooltip nút khóa, chặn rời trang | Luồng thiết kế → lưu → đặt hàng chạy được trên mobile |
| **D5. Đặt hàng và theo dõi** | S30 lưới size, S33, OrderStepper và NextActionCard cho mọi trạng thái, S38, S40 | Chạy trọn luồng Must trong PRD §6 và chụp từng bước |
| **D6. Staff CRM** | DataTable, S36/S37/S39/S41 đồng bộ sidebar; chế độ chỉ đọc cho Sales | Kiểm tra quyền hiển thị theo 3 vai trò seed |
| **D7. Should/Could** | AI Compare/Advisory, Mockups, Try-on, Analytics, Pipeline theo cùng hệ thống | Theo nhãn ưu tiên PRD |

Mỗi giai đoạn làm trên một nhánh riêng `dev-<initials>-ui-<phần>` tách từ `dev`, kiểm tra trên localhost và ghi kết quả vào `build-log.md` theo quy định AGENTS.md.

---

## 9. Các quyết định cần nhóm chốt

1. **Ngôn ngữ giao diện:** mockup và code hiện dùng **tiếng Anh**. Khách B2B Việt Nam thường quen tiếng Việt hơn.
   - Phương án A: giữ tiếng Anh như mockup đã duyệt (ít việc nhất).
   - Phương án B: chuyển sang tiếng Việt (tốt cho khách thật, nhưng phải thống nhất lại nhãn trạng thái).
2. **Font:** đề xuất Be Vietnam Pro thay Arial. Cần nhóm đồng ý vì thay đổi này ảnh hưởng toàn bộ giao diện.
3. **Mức đầu tư cho mobile ở Staff CRM:** đề xuất chỉ cần “dùng được” (desktop-first), còn Storefront phải mobile-first.
