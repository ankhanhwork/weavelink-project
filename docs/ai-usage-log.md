# Nhật ký sử dụng AI — WeaveLink Final

**DBIZ 3 · Group B · Phạm vi Final · Đối chiếu đến `dev@093a1e72` (22/12/2026)**

Nhật ký ghi lại những lượt giao việc chính từ khi nhóm chuyển đặc tả thành hai website đến lúc kiểm thử và hoàn thiện bản demo. Các prompt được **tái dựng** từ nhiệm vụ, quyết định và kết quả trong hồ sơ dự án. Spec Midterm là đầu vào của các lượt build Final. Tên người chạy và review lấy từ checkpoint, báo cáo hoặc commit được dẫn. Khi hồ sơ chỉ ghi agent hoặc chưa ghi reviewer, mục tương ứng giữ nguyên mức độ xác nhận đó.

Nguồn đối chiếu gồm [PRD](prd.md), [roadmap R0–R10](build/development-plan.md#6-roadmap-theo-phụ-thuộc-và-bằng-chứng-hoàn-tất), [build log](build/build-log.md) và [báo cáo kiểm thử](testing/test_report.md).

 Phần mở rộng bên trong các prompt bổ sung đầu vào và bước kiểm tra để có thể dùng lại. Output bên dưới mỗi prompt vẫn phản ánh bằng chứng lịch sử của checkpoint, kể cả khi phạm vi prompt được làm rõ rộng hơn.

### Đầu vào để chạy lại các prompt

Dùng commit `dev@093a1e72` làm mốc đối chiếu giao diện và hành vi. Đọc [PRD](prd.md), [danh sách chức năng MFG-01–12](spec/docs/function-list.md), [bản đồ màn hình S01–S50](spec/docs/screen-list.md), [module specs](spec/specs/), [screen specs và mockup](spec/screens/) và [gói dữ liệu](../data/README.md). Đối chiếu các thay đổi Final trong [Development Plan](build/development-plan.md) và các checkpoint mới nhất trước khi áp dụng quy tắc cũ.

Để tái hiện đúng bản Final, dùng các migration, dữ liệu tổng hợp, lockfile, ảnh/font, bộ mẫu và model 3D có trong revision đã chốt. Khôi phục workflow từ [runbook n8n](../integrations/n8n/README.md), cấu hình riêng hai môi trường ứng dụng từ `.env.example` và dùng credential được cấp cho môi trường kiểm thử. Prompt mô tả công việc tái dựng. Chất lượng ảnh, số liệu và trạng thái tích hợp phải đối chiếu với các đầu vào và bằng chứng này.

## 1. Build lần đầu

Phần build đi theo R0–R9. R10 là mốc tích hợp và bàn giao, được ghi ở phần kiểm thử.

| Mốc | Phạm vi theo Development Plan | Mục chính |
| --- | --- | --- |
| R0 | Kiến trúc, phạm vi và roadmap chung | F-01A |
| R1 | Hai app, deployment, dữ liệu, phiên và outbox | F-01B–F-01F |
| R2 | MFG-01/02/03 và catalog public/admin của MFG-04 | F-02 |
| R3 | MFG-05 tự thiết kế, gallery và phiên bản | F-03 |
| R4 | MFG-06/07/09, luồng đơn tiêu chuẩn | F-04 |
| R5 | MFG-08 CRM và MFG-05 thiết kế dịch vụ | F-05 |
| R6 | MFG-06/07/09, hoàn thiện thương mại | F-10 |
| R7 | MFG-10 sản xuất và ghép đơn | F-11 |
| R8 | MFG-04 AI Catalog, MFG-05 preview/try-on và MFG-11 Analytics | F-12 và các đợt mở rộng ở phần 3 |
| R9 | MFG-12 vận hành, S49/S50 triển khai một phần | F-13 |
| R10 | Tích hợp, regression và bàn giao | F-19 ở phần 2 |

### F-01A · R0 · F01 — Chốt kiến trúc và roadmap

**Ngày:** 27/10/2026

**MFG:** Toàn hệ thống, kiến trúc cho MFG-01–12.

**Người chạy và review:** An Khánh (ak) chạy với Codex và duyệt stack, hai app và roadmap.

**Prompt tái dựng**

> Đọc PRD, Spec Document và mô hình dữ liệu. Đưa các module vào roadmap theo phụ thuộc, ghi rõ phạm vi và tiêu chí nghiệm thu. Lưu quyết định Next.js, Supabase, n8n, Vercel và hai deployment riêng. Cập nhật quy tắc repo, mẫu PR và checklist để mỗi thay đổi truy ngược được về đặc tả. Lập bảng FR/BR/SC → MFG → màn S01–S50 → vai trò → route/API → dữ liệu → test. Ghi phiên bản spec và quyết định Final áp dụng. Khi có quyết định mới, lưu thứ tự thay thế và bằng chứng để lần dựng lại chọn đúng hành vi.

**Output và kiểm tra:** Roadmap, quyết định kiến trúc và hướng dẫn review được hợp nhất. Diff triển khai khi đó còn chờ review.

[Build log, dòng 52](https://github.com/ankhanhwork/weavelink-project/blob/093a1e72/docs/build/build-log.md#L52) · [Build log, dòng 65](https://github.com/ankhanhwork/weavelink-project/blob/093a1e72/docs/build/build-log.md#L65) · [Build log, dòng 78](https://github.com/ankhanhwork/weavelink-project/blob/093a1e72/docs/build/build-log.md#L78)

### F-01B · R1 · F02 — Workspace, app roots và cấu hình build

**Ngày:** 27/10/2026

**MFG:** Nền workspace dùng chung cho MFG-01–12.

**Người chạy và review:** An Khánh chạy với Codex và duyệt việc tách hai app.

**Prompt tái dựng**

> Dựng apps/storefront và apps/staff bằng Next.js App Router và TypeScript. Tạo npm workspace và lockfile dùng chung, script và cấu hình riêng cho từng root. Thêm shell, metadata và CSS responsive tối thiểu cho mỗi app. Giữ chung package dùng cho domain và auth khi hai app dùng cùng nghiệp vụ. Dựng navigation, footer, layout public và shell Staff có menu theo vai trò. Dùng bộ asset, CSS và lockfile tại commit bàn giao để tái hiện giao diện.

**Output và kiểm tra:** Hai root và workspace độc lập về entry point. Typecheck và production build từng app đạt tại checkpoint.

[Build log, dòng 78](https://github.com/ankhanhwork/weavelink-project/blob/093a1e72/docs/build/build-log.md#L78)

### F-01C · R1 · F03 — Kiểm tra build và CI

**Ngày:** 27/10/2026

**MFG:** CI dùng chung cho MFG-01–12.

**Người chạy và review:** An Khánh chạy với Codex. Kết quả chạy local có trong log; review diff còn chờ tại checkpoint.

**Prompt tái dựng**

> Tạo CI cài dependency theo lockfile rồi chạy typecheck, build và smoke test. Khởi động bản build của mỗi app qua HTTP, xác nhận trả đúng HTML theo portal và đường dẫn chưa mở trả 404. Dùng clean checkout, npm ci, npm run typecheck, npm run build rồi npm test. Verify root lockfile, build độc lập hai root, các route lỗi và kiểm thử tích hợp không phụ thuộc context từ lần chạy trước.

**Output và kiểm tra:** Hai smoke test chạy local đạt 2/2. GitHub CI và chạy trên macOS/Linux chưa được xác minh ở mốc này.

[Build log, dòng 78](https://github.com/ankhanhwork/weavelink-project/blob/093a1e72/docs/build/build-log.md#L78)

### F-01D · R1 · F04 — Quickstart và hai deployment

**Ngày:** 27–31/10/2026

**MFG:** Deployment hai portal; MFG-01 ở ca đăng nhập.

**Người chạy và review:** An Khánh chạy với Codex, duyệt hai root/domain và tham gia xác minh triển khai.

**Prompt tái dựng**

> Viết quickstart cho clean clone và ghi Vercel Root Directory riêng. Kiểm tra từng Preview có đúng commit và biến môi trường theo scope. Xác nhận điều hướng và ảnh trên hai Preview, rồi thử đăng nhập demo với origin chính xác. Lấy danh sách biến từ .env.example và cấu hình theo từng môi trường. Đặt đúng origin và phạm vi Preview/Production cho mỗi app. Ghi commit, phiên bản migration và workflow theo deployment để có thể tái hiện hoặc rollback.

**Output và kiểm tra:** F04 ban đầu bàn giao hướng dẫn và cấu hình. Các checkpoint sau ghi hai Preview Ready, ảnh trang đầu tải được và đăng nhập Customer được khôi phục sau khi chỉnh origin.

[Build log, dòng 78](https://github.com/ankhanhwork/weavelink-project/blob/093a1e72/docs/build/build-log.md#L78) · [Build log, dòng 852](https://github.com/ankhanhwork/weavelink-project/blob/093a1e72/docs/build/build-log.md#L852) · [Build log, dòng 918](https://github.com/ankhanhwork/weavelink-project/blob/093a1e72/docs/build/build-log.md#L918)

### F-01E · R1 · Nền PostgreSQL, migration và dữ liệu demo

**Ngày:** 28/10/2026

**MFG:** MFG-01/02/03 và dữ liệu catalog MFG-04.

**Người chạy và review:** An Khánh chạy với Codex, xác nhận dự án Supabase và hỗ trợ kết nối lại.

**Prompt tái dựng**

> Xác minh kết nối chỉ đọc vào đúng dự án. Dùng mô hình dữ liệu đã duyệt để tạo bảng identity/session rồi bổ sung cấu trúc catalog, kiểu áo, vật liệu và tuỳ chọn. Nhập dữ liệu tổng hợp và xác nhận danh mục Published đọc được từ app. Đọc data/README.md, dùng seed tổng hợp đã duyệt. Áp migrations theo thứ tự vào môi trường cô lập, kiểm tra UUID, quan hệ FK, vòng tham chiếu, kiểu JSON/thời gian/VND và lượng dữ liệu nhập. Nối private Storage, quyền dữ liệu và audit theo từng vai trò. Giữ lịch sử và dữ liệu UAT đã phát sinh.

**Output và kiểm tra:** Có migration identity và catalog, dữ liệu demo và API/screens đọc catalog. Entry 14 ghi 29 test, typecheck và hai build đạt.

[Build log, dòng 157](https://github.com/ankhanhwork/weavelink-project/blob/093a1e72/docs/build/build-log.md#L157) · [Build log, dòng 175](https://github.com/ankhanhwork/weavelink-project/blob/093a1e72/docs/build/build-log.md#L175) · [Build log, dòng 307](https://github.com/ankhanhwork/weavelink-project/blob/093a1e72/docs/build/build-log.md#L307) · [Build log, dòng 325](https://github.com/ankhanhwork/weavelink-project/blob/093a1e72/docs/build/build-log.md#L325) · [Build log, dòng 349](https://github.com/ankhanhwork/weavelink-project/blob/093a1e72/docs/build/build-log.md#L349)

### F-01F · R1 · Phiên, quyền và outbox có retry

**Ngày:** 28–29/10/2026

**MFG:** MFG-01/02/03 và outbox vận hành MFG-12.

**Người chạy và review:** An Khánh chạy với Codex và duyệt giới hạn đăng ký được ghi trong log.

**Prompt tái dựng**

> Nối login, session và logout vào hai portal. Kiểm tra Customer và Staff vào đúng ứng dụng, từ chối phiên sai vai trò. Đưa yêu cầu xác minh vào outbox, thử gửi bằng simulator và kiểm tra retry. Khi nối n8n/Storage, kiểm tra job thử và ghi rõ phần nào dùng provider thật. Thử callback, session hết hạn, logout lặp, truy cập chéo portal và session sai vai trò. Với outbox kiểm tra tạo job, retry và chống trùng. Lưu kết quả theo simulator hay nhà cung cấp thật.

**Output và kiểm tra:** Có đăng nhập qua pooler và SQL checks cho đăng ký/worker. Đợt sau ghi kiểm tra Storage và n8n thật cho tác vụ đã chọn. Việc gửi email thật và chạy lịch n8n còn mở tại checkpoint outbox.

[Build log, dòng 203](https://github.com/ankhanhwork/weavelink-project/blob/093a1e72/docs/build/build-log.md#L203) · [Build log, dòng 259](https://github.com/ankhanhwork/weavelink-project/blob/093a1e72/docs/build/build-log.md#L259) · [Build log, dòng 281](https://github.com/ankhanhwork/weavelink-project/blob/093a1e72/docs/build/build-log.md#L281) · [Build log, dòng 349](https://github.com/ankhanhwork/weavelink-project/blob/093a1e72/docs/build/build-log.md#L349) · [Build log, dòng 727](https://github.com/ankhanhwork/weavelink-project/blob/093a1e72/docs/build/build-log.md#L727)

### F-02 · R2 · Từ spec Identity và Catalog đến hai portal

**Ngày:** 29/10–15/11/2026

**MFG:** MFG-01/02/03 và catalog MFG-04.

**Người chạy và review:** Ngọc Anh (Tester 1) và Claude Code kiểm tra đợt catalog theo kiểu áo. An Khánh và Claude Code phụ trách đợt chuyển Supabase Auth.

**Prompt tái dựng**

> Đọc MFG-01–04 và các màn S01–S19. Nối luồng đăng nhập, xác minh và khôi phục với Supabase Auth, kể cả người dùng cũ. Đưa catalog lên Storefront theo kiểu áo, có bộ lọc thủ công và ảnh theo kiểu. Kiểm tra luồng trên hai portal và ghi các trường hợp còn mở. Dựng S01–S19 và S48: Home, Contact, xác thực Customer/Staff, hồ sơ, đổi mật khẩu, thông báo và quản lý tài khoản Staff. Giữ quyết định Final về About. Bổ sung S14/S15 tìm kiếm, bộ lọc, chất liệu/màu/kỹ thuật in và giá theo lượng; S16–S19 quản lý danh mục, tạo/sửa/phát hành/lưu trữ sản phẩm và vùng in. Khi chỉnh catalog, kiểm tra thiết kế và đơn lịch sử giữ snapshot.

**Output và kiểm tra:** Có luồng Auth và catalog theo kiểu áo. Nhật ký ghi riêng việc liên kết tài khoản cũ và kiểm tra luồng catalog.

[Build log, dòng 3942](https://github.com/ankhanhwork/weavelink-project/blob/093a1e72/docs/build/build-log.md#L3942) · [Build log, dòng 3878](https://github.com/ankhanhwork/weavelink-project/blob/093a1e72/docs/build/build-log.md#L3878) · [Commit cfc4d8b5](https://github.com/ankhanhwork/weavelink-project/commit/cfc4d8b5)

### F-03 · R3 · Từ bản vẽ S20/S25 đến trình thiết kế

**Ngày:** 31/10/2026

**MFG:** MFG-05 tự thiết kế và gallery.

**Người chạy và review:** An Khánh chạy và đối chiếu kết quả cùng agent theo checkpoint. Reviewer độc lập chưa được ghi.

**Prompt tái dựng**

> Dùng mockup S20/S25 và quy tắc MFG-05 để dựng canvas theo mm. Cho khách đặt artwork, lưu phiên bản bất biến và mở lại thiết kế thuộc tài khoản. Kiểm tra chỉnh kích thước, zoom, upload và màn hình 360 px. Nối artwork với upload/read riêng tư, kiểm tra dữ liệu ảnh, số artwork, vùng in và các size đã chọn. Thử lịch sử, mở lại, khôi phục, sửa phiên bản và Save & order. Dùng thiết kế đã lưu để checkout lấy đúng phiên bản và báo trường hợp cấu hình catalog đã thay đổi. Nối remove-background, Mockups và Try-on theo các mục R8 và kiểm tra riêng Flat/3D.

**Output và kiểm tra:** Có editor, gallery và API. 77/77 test đạt. Kiểm tra trình duyệt dùng fixture tổng hợp. Nghiệm thu Storage và RLS của checkpoint này còn mở.

[Build log, dòng 930](https://github.com/ankhanhwork/weavelink-project/blob/093a1e72/docs/build/build-log.md#L930) · [Commit 29a7441e](https://github.com/ankhanhwork/weavelink-project/commit/29a7441e)

### F-04 · R4 · Nối thiết kế với đơn, hợp đồng và thanh toán

**Ngày:** 06–07/11/2026

**MFG:** MFG-06/07/09, luồng đơn tiêu chuẩn.

**Người chạy và review:** An Khánh chạy kiểm tra qua phiên Customer và Staff. Reviewer độc lập chưa được ghi.

**Prompt tái dựng**

> Từ MFG-06/07/09, nối bản thiết kế đã lưu với báo giá và vòng đời đơn. Đi hết luồng qua duyệt mẫu, PDF hợp đồng, thử cọc thất bại rồi thanh toán lại thành công, sản xuất, giao hàng và thanh toán phần còn lại. Đối chiếu lại trạng thái trên cơ sở dữ liệu. Dựng tạo đơn và summary S30/S33, My orders và chi tiết S34/S35, Staff Orders S36/S37, Customer/Staff contract S38/S39 và thanh toán S40. Giữ snapshot buyer, giá, phí, vùng in, artwork và hợp đồng. Thử luồng có mẫu, bỏ qua mẫu theo chính sách hiện hành, sửa mẫu, xác nhận hợp đồng, thất bại và retry cọc, giao hàng và tất toán. Dùng mô phỏng theo cấu hình Final và kiểm tra quyền đọc của Sales được phân công.

**Output và kiểm tra:** Đơn tổng hợp đi tới Completed trên Preview. Xác nhận giao dịch mô phỏng và sửa đường tải PDF riêng tư. Typecheck, 130/130 test và build cả hai app đạt sau sửa.

[Build log, dòng 1311](https://github.com/ankhanhwork/weavelink-project/blob/093a1e72/docs/build/build-log.md#L1311) · [Build log, dòng 1410](https://github.com/ankhanhwork/weavelink-project/blob/093a1e72/docs/build/build-log.md#L1410) · [Commit 3601bfc5](https://github.com/ankhanhwork/weavelink-project/commit/3601bfc5)

### F-05 · R5 · Nối yêu cầu thiết kế với CRM

**Ngày:** 08/11/2026

**MFG:** MFG-05/08, dịch vụ thiết kế và CRM.

**Người chạy và review:** An Khánh chạy với Codex và xác minh qua phiên Customer và Staff. Reviewer độc lập chưa được ghi.

**Prompt tái dựng**

> Từ MFG-05/08 và S24–S29, đưa yêu cầu vào CRM, phân công Sales và cho Staff chia sẻ phiên bản để khách phản hồi và duyệt. Bảo đảm phí đã chấp nhận chỉ được phân bổ một lần vào đơn đúng nguồn thiết kế. Dựng S24–S29 với danh sách, chi tiết, Kanban và Design Workspace theo vai trò. Giữ liên kết từ lead đến hồ sơ và đơn đầu tiên, bảo toàn phân công, phí và file thiết kế. Sau khi tái lập baseline, áp các quyết định Final về trao đổi qua điện thoại/Zalo, bản chốt và file in theo F-14/F-14A.

**Output và kiểm tra:** Có phân công, báo giá phí và luồng cộng tác. Preview có walkthrough phản hồi/chỉnh sửa và Customer duyệt V3. Đây là luồng ban đầu trước thay đổi dịch vụ thiết kế tháng 12.

[Build log, dòng 2735](https://github.com/ankhanhwork/weavelink-project/blob/093a1e72/docs/build/build-log.md#L2735) · [Build log, dòng 2833](https://github.com/ankhanhwork/weavelink-project/blob/093a1e72/docs/build/build-log.md#L2833) · [Build log, dòng 2843](https://github.com/ankhanhwork/weavelink-project/blob/093a1e72/docs/build/build-log.md#L2843) · [Commit 5a5a5d4a](https://github.com/ankhanhwork/weavelink-project/commit/5a5a5d4a)

### F-10 · R6 · Hoàn thiện nghiệp vụ thương mại

**Ngày:** 08–11/11/2026

**MFG:** MFG-06/07/09, nghiệp vụ thương mại đầy đủ.

**Người chạy và review:** Quốc Anh (Dev 1) triển khai và kiểm tra localhost. Checkpoint tích hợp trên dev ghi Codex kiểm tra lại.

**Prompt tái dựng**

> Đọc các quy tắc sau MVP của MFG-06/07/09. Bổ sung hủy và hoàn tiền trước sản xuất, tự xác nhận đã nhận hàng, trạng thái quá hạn, mẫu hợp đồng theo phiên bản, xác thực khi ký và đối soát. Kiểm tra đơn và hợp đồng cũ giữ dữ liệu đã lưu. Thêm S41/S42 cho giao dịch, hoàn tiền và đối soát; S43–S45 tạo, sửa, phát hành và lưu trữ mẫu hợp đồng theo phiên bản. Kiểm tra xác thực khi ký, hợp đồng ký rồi giữ nguyên, hẹn giờ chạy lặp không tạo trùng, hủy theo tiến độ và hoàn tiền một phần khi có phí áp dụng theo quyết định Final.

**Output và kiểm tra:** R6 có các checkpoint triển khai và test từng phần. Các khoản thanh toán và hoàn tiền thuộc phạm vi mô phỏng.

[Build log, dòng 3036](https://github.com/ankhanhwork/weavelink-project/blob/093a1e72/docs/build/build-log.md#L3036) · [Build log, dòng 3135](https://github.com/ankhanhwork/weavelink-project/blob/093a1e72/docs/build/build-log.md#L3135) · [Build log, dòng 3675](https://github.com/ankhanhwork/weavelink-project/blob/093a1e72/docs/build/build-log.md#L3675) · [Build log, dòng 3690](https://github.com/ankhanhwork/weavelink-project/blob/093a1e72/docs/build/build-log.md#L3690) · [Build log, dòng 3722](https://github.com/ankhanhwork/weavelink-project/blob/093a1e72/docs/build/build-log.md#L3722) · [Build log, dòng 3742](https://github.com/ankhanhwork/weavelink-project/blob/093a1e72/docs/build/build-log.md#L3742) · [Commit 0c156b00](https://github.com/ankhanhwork/weavelink-project/commit/0c156b00)

### F-11 · R7 · Lập kế hoạch sản xuất và ghép đơn

**Ngày:** 10/11/2026

**MFG:** MFG-10, S31/S32/S46 và tích hợp báo giá/hợp đồng.

**Người chạy và review:** Quốc Anh (Dev 1) chạy và kiểm tra trên nhánh sản xuất. Checkpoint sau pull ghi Codex kiểm tra lại trên dev.

**Prompt tái dựng**

> Từ MFG-10 và S31/S32/S46, hiện phương án ghép hoặc chờ linh hoạt theo điều kiện và công suất. Cho Sales Admin duyệt, khóa hoặc chọn sản xuất riêng. Kiểm thử khi có đợt mở phù hợp và khi hạn chờ sắp hết. Dựng S31/S32 phía Customer và S46 phía Staff. Đi qua đợt có sẵn, nhóm linh hoạt và sản xuất riêng; kiểm tra lịch làm việc, công suất, cọc, chiết khấu, snapshot điều khoản và hạn chờ. Áp phần Long/Hải Minh bổ sung ở F-11A/F-11B; scheduler chỉ nhắc hạn theo phạm vi đã duyệt.

**Output và kiểm tra:** Có thiết lập công suất, điều khoản khách, console S46 và nhắc hạn. Plan ghi cảnh báo cho kế hoạch đã duyệt có nguy cơ trễ là phần còn thiếu.

[Build log, dòng 3081](https://github.com/ankhanhwork/weavelink-project/blob/093a1e72/docs/build/build-log.md#L3081) · [Build log, dòng 3092](https://github.com/ankhanhwork/weavelink-project/blob/093a1e72/docs/build/build-log.md#L3092) · [Build log, dòng 3103](https://github.com/ankhanhwork/weavelink-project/blob/093a1e72/docs/build/build-log.md#L3103) · [Build log, dòng 3123](https://github.com/ankhanhwork/weavelink-project/blob/093a1e72/docs/build/build-log.md#L3123) · [Commit 08a4ff99](https://github.com/ankhanhwork/weavelink-project/commit/08a4ff99)

### F-12 · R8 · Analytics S47 từ mockup đến báo cáo có AI

**Ngày:** 15–27/11/2026

**MFG:** MFG-11, S47 và Analyze with AI.

**Người chạy và review:** Thành và Claude Code thực hiện đợt giao diện. Thành chạy đối chiếu báo cáo. An Khánh (chủ dự án) chốt hành vi nút Apply.

**Prompt tái dựng**

> Dựng S47 Overview và Journey theo mockup. Lưu bộ lọc và số liệu theo báo cáo, chỉ cập nhật khi Apply. Giới hạn Analyze with AI vào số liệu hợp lệ của bản báo cáo đang mở. Thử với Sales Admin trên localhost. Chạy thêm các lượt R8 ở F-12A/F-15/F-16: Finder/Compare/Advisory và FAQ từ dữ liệu catalog/policy, S21 xử lý nền, S22 Flat/Shaped/360° và S23 ảnh mẫu hoặc ảnh cá nhân theo consent, quota và cấu hình môi trường. Với S47, dùng chung report snapshot cho bộ lọc, biểu đồ, bảng, export và AI; đối chiếu tổng với truy vấn độc lập.

**Output và kiểm tra:** Giao diện và bộ lọc theo tab được kiểm tra. Luồng AI S47 được đối chiếu qua n8n trên localhost. Đối chiếu kỳ với đơn và giao dịch được ghi thành checkpoint riêng.

[Build log, dòng 3913](https://github.com/ankhanhwork/weavelink-project/blob/093a1e72/docs/build/build-log.md#L3913) · [Build log, dòng 4173](https://github.com/ankhanhwork/weavelink-project/blob/093a1e72/docs/build/build-log.md#L4173) · [Build log, dòng 4196](https://github.com/ankhanhwork/weavelink-project/blob/093a1e72/docs/build/build-log.md#L4196) · [Build log, dòng 4267](https://github.com/ankhanhwork/weavelink-project/blob/093a1e72/docs/build/build-log.md#L4267) · [Build log, dòng 4601](https://github.com/ankhanhwork/weavelink-project/blob/093a1e72/docs/build/build-log.md#L4601) · [Commit eb561a5f](https://github.com/ankhanhwork/weavelink-project/commit/eb561a5f)

### F-13 · R9 · Settings, audit log và giám sát

**Ngày:** 11/11–21/12/2026

**MFG:** MFG-12, S49/S50 và giám sát.

**Người chạy và review:** Thành (DEV2) làm S49/S50 và xác minh đợt settings. Thành và Claude chạy ca monitoring và chạy lại trên dev sau merge.

**Prompt tái dựng**

> Triển khai phần được duyệt của S49/S50, gồm phí vận chuyển và bộ lọc audit. Thêm health check, request ID và cảnh báo có thể diễn tập trên máy cục bộ. Kiểm tra lại sau merge. Nối S49 với cấu hình đã duyệt, phí vận chuyển và snapshot phí trên đơn mới; S50 với audit/filter có quyền System Admin. Kiểm tra log, request ID, health và cảnh báo bằng dữ liệu tổng hợp. Ghi giới hạn của backup/restore và các chức năng MFG-12 còn mở.

**Output và kiểm tra:** S49/S50 được triển khai một phần. Sáu ca monitoring đạt trên môi trường cô lập và khi chạy lại. MFG-12 và restore chưa được nghiệm thu toàn bộ.

[Build log, dòng 3665](https://github.com/ankhanhwork/weavelink-project/blob/093a1e72/docs/build/build-log.md#L3665) · [Build log, dòng 4196](https://github.com/ankhanhwork/weavelink-project/blob/093a1e72/docs/build/build-log.md#L4196) · [Build log, dòng 7274](https://github.com/ankhanhwork/weavelink-project/blob/093a1e72/docs/build/build-log.md#L7274) · [Build log, dòng 7286](https://github.com/ankhanhwork/weavelink-project/blob/093a1e72/docs/build/build-log.md#L7286) · [Commit 55b3f7ad](https://github.com/ankhanhwork/weavelink-project/commit/55b3f7ad)

## 2. Test rồi sửa

Các ca theo thứ tự mốc R chính từ R2 đến R10. Kiểm tra nền tảng R1 được ghi cùng F-01C–F-01F.

### F-06B · R2 · Long kiểm lại Catalog và Lighthouse

**Thời gian:** Tháng 12/2026

**MFG:** MFG-04, catalog.

**Người chạy và review:** Vũ Bảo Long chạy và sửa bản ghi kiểm tra theo commit. Review độc lập chưa được ghi.

**Prompt tái dựng**

> Rà S14 sau khi đổi giao diện. Chạy typecheck và build. Mở catalog trên localhost ở tiếng Anh và tiếng Việt, kiểm tra kích thước, thao tác bộ lọc và đường đến Contact. Ghi số đo Lighthouse đúng với lần chạy đã lưu.

**Output và kiểm tra:** Build log ghi ảnh kiểm tra UI và kết quả Lighthouse localhost. Commit đính chính kết quả cung cấp dấu vết của lần rà lại.

[Build log, dòng 6779](https://github.com/ankhanhwork/weavelink-project/blob/093a1e72/docs/build/build-log.md#L6779) · [Build log, dòng 6791](https://github.com/ankhanhwork/weavelink-project/blob/093a1e72/docs/build/build-log.md#L6791) · [Commit dc4a31de](https://github.com/ankhanhwork/weavelink-project/commit/dc4a31de)

### F-06 · R2–R5 · Phase A UAT theo vai trò

**Ngày:** 10–11/11/2026

**MFG:** MFG-01–09, theo các kịch bản Phase A.

**Người chạy và review:** Ngọc Anh (Tester 1) và Hải Minh (Tester 3) chạy và rà kết quả phần được giao với Claude Code. An Khánh (chủ dự án) review các thay đổi giao diện được ghi trong log.

**Prompt tái dựng**

> Chạy localhost bằng các vai trò trong kịch bản Phase A. So sánh màn hình và hành động với spec. Ghi bước tái hiện, kết quả mong đợi và thực tế. Sửa lỗi đã xác nhận rồi chạy lại đúng kịch bản bị lỗi.

**Output và kiểm tra:** Có các vòng UAT và nhánh sửa riêng. Tester 1 xử lý lỗi giao diện và trạng thái rỗng. Tester 3 rà luồng đơn và hợp đồng, rồi sửa các lỗi đã lưu.

[Build log, dòng 3620](https://github.com/ankhanhwork/weavelink-project/blob/093a1e72/docs/build/build-log.md#L3620) · [Build log, dòng 3642](https://github.com/ankhanhwork/weavelink-project/blob/093a1e72/docs/build/build-log.md#L3642) · [Build log, dòng 3781](https://github.com/ankhanhwork/weavelink-project/blob/093a1e72/docs/build/build-log.md#L3781) · [Build log, dòng 3811](https://github.com/ankhanhwork/weavelink-project/blob/093a1e72/docs/build/build-log.md#L3811) · [Commit 27927d57](https://github.com/ankhanhwork/weavelink-project/commit/27927d57)

### F-06A · R2–R5 · Hải Minh rà UI hai portal

**Ngày:** 18–19/11/2026

**MFG:** MFG-04/05/06/08, giao diện hai portal.

**Người chạy và review:** Nguyễn Hải Minh (hm) thực hiện và kiểm tra hai portal theo log. An Khánh cung cấp ảnh tham chiếu cho vòng desktop.

**Prompt tái dựng**

> Từ mockup, thống nhất shell EN/VN, trạng thái đơn và thành phần chung. Rà từng chặng S14/S15, S20, S30/S33/S40 và danh sách Staff. Kiểm tra bản tiếng Việt trên desktop và mobile, tương phản, nhãn thao tác và nút gọi thiết kế.

**Output và kiểm tra:** Có nền giao diện navy/gold/white, toggle EN/VN, trạng thái và bảng Staff dùng chung. Log ghi 340/340 test cho đợt dịch UI và còn giới hạn với chuỗi động.

[Build log, dòng 3954](https://github.com/ankhanhwork/weavelink-project/blob/093a1e72/docs/build/build-log.md#L3954) · [Build log, dòng 3986](https://github.com/ankhanhwork/weavelink-project/blob/093a1e72/docs/build/build-log.md#L3986) · [Build log, dòng 3993](https://github.com/ankhanhwork/weavelink-project/blob/093a1e72/docs/build/build-log.md#L3993) · [Build log, dòng 4029](https://github.com/ankhanhwork/weavelink-project/blob/093a1e72/docs/build/build-log.md#L4029) · [Commit bb5d2f1d](https://github.com/ankhanhwork/weavelink-project/commit/bb5d2f1d)

### F-07 · R4/R6/R8 · Integration và đối chiếu số liệu

**Ngày:** 15–17/12/2026

**MFG:** MFG-06/07/09 và đối chiếu S47 của MFG-11.

**Người chạy và review:** Quốc Anh chạy và rà kết quả QA. Thành thực hiện lượt kiểm tra chéo đơn, tiền và kỳ S47 được ghi riêng.

**Prompt tái dựng**

> Chạy bộ test hai app và các case integration trên localhost. Với S47, tính lại số từ truy vấn SQL độc lập rồi đối chiếu báo cáo đã lưu. Khi lỗi do môi trường, ghi nguyên nhân và kết quả chạy lại.

**Output và kiểm tra:** ST-INT-001 đối chiếu Overview với truy vấn độc lập và đạt. Báo cáo tích hợp cũng lưu lượt Thành đối chiếu đơn và tiền của Long.

[Build log, dòng 5730](https://github.com/ankhanhwork/weavelink-project/blob/093a1e72/docs/build/build-log.md#L5730) · [Build log, dòng 4601](https://github.com/ankhanhwork/weavelink-project/blob/093a1e72/docs/build/build-log.md#L4601) · [Commit 81708df4](https://github.com/ankhanhwork/weavelink-project/commit/81708df4)

### F-08 · R4–R7/R10 · Cycle 3, sửa lỗi và regression

**Ngày:** 17–19/12/2026

**MFG:** MFG-04/05/06/07/08/09 ở các ca sửa lỗi, MFG-10 thuộc phạm vi hồi quy.

**Người chạy và review:** Quốc Anh chạy và tổng hợp. Quyết định release thuộc lead theo báo cáo.

**Prompt tái dựng**

> Chạy hành trình đơn từ báo giá đến cọc, hoàn tất và hủy. Kiểm tra sửa mẫu, phí mẫu, báo giá bị thay thế và quyền Sales. Với lỗi đã tái hiện, sửa rồi chạy lại đúng case trước khi chạy regression.

**Output và kiểm tra:** Các sửa lỗi được ghi theo BUG-17–24. C3-13 đạt 32/32 trên dev b68bc51. Sau các PR tiếp theo, chỉ automated được lặp lại tại d09cd3c với 464/464. Release review yêu cầu lặp regression trên commit phát hành.

[Build log, dòng 6008](https://github.com/ankhanhwork/weavelink-project/blob/093a1e72/docs/build/build-log.md#L6008) · [Build log, dòng 6416](https://github.com/ankhanhwork/weavelink-project/blob/093a1e72/docs/build/build-log.md#L6416) · [Commit 8ee420fb](https://github.com/ankhanhwork/weavelink-project/commit/8ee420fb)

### F-09 · R8/R10 · Cycle 4 về giao diện, reliability và AI

**Ngày:** 21/12/2026

**MFG:** MFG-04/05/11 ở các ca AI và giao diện hai portal.

**Người chạy và review:** Quốc Anh chạy và rà kết quả. Lead giao phạm vi; các quyết định về lỗi nghiệp vụ và release còn chờ theo báo cáo.

**Prompt tái dựng**

> Rà bàn phím, khả năng đọc và trạng thái lỗi khi phiên hết hạn, gửi form thất bại hoặc AI offline. Chạy các ca Copilot ưu tiên sau khi kiểm tra hạn mức. Ghi riêng ca không chạy và lỗi cần người phụ trách quyết định.

**Output và kiểm tra:** 22 ca gồm 3 pass, 14 fail, 1 N/A, 4 chưa chạy. Mở 24 lỗi. Ba ca AI hoãn để tiết kiệm credit. Tại checkpoint này các lỗi mới còn mở.

[Build log, dòng 7156](https://github.com/ankhanhwork/weavelink-project/blob/093a1e72/docs/build/build-log.md#L7156) · [Build log, dòng 7250](https://github.com/ankhanhwork/weavelink-project/blob/093a1e72/docs/build/build-log.md#L7250) · [Build log, dòng 7266](https://github.com/ankhanhwork/weavelink-project/blob/093a1e72/docs/build/build-log.md#L7266) · [Commit 1fd6a87e](https://github.com/ankhanhwork/weavelink-project/commit/1fd6a87e)

### F-18 · R9 · Kiểm tra vận hành sau merge

**Ngày:** 21/12/2026

**MFG:** MFG-12 (monitoring và diễn tập lỗi).

**Người chạy và review:** Trần Ngọc Thành chạy monitoring với Claude và lặp lại trên dev sau PR #154. Hồ sơ chưa ghi reviewer độc lập.

**Prompt tái dựng**

> Chạy lại sáu ca monitoring trên commit dev đã merge. Đối chiếu health check, request ID, log và cảnh báo trong môi trường cô lập. Với website hosted, chỉ đọc trạng thái.

**Output và kiểm tra:** Sáu ca pass trước và sau merge. Có thêm kiểm tra hosted chỉ đọc. Backup/restore vẫn có điều kiện nghiệm thu riêng.

[Build log](https://github.com/ankhanhwork/weavelink-project/blob/093a1e72/docs/build/build-log.md#L7286) · [Commit chạy lại monitoring](https://github.com/ankhanhwork/weavelink-project/commit/721e71bd)

### F-19 · R10 · Rà điều kiện bàn giao

**Ngày:** 19–21/12/2026

**MFG:** Rà xuyên module, gồm thương mại MFG-06/07/09, AI MFG-04/05/11 và vận hành MFG-12.

**Người chạy và review:** Vũ Quốc Anh tổng hợp QA và đưa ra khuyến nghị. Quyết định phát hành thuộc An Khánh, chủ dự án.

**Prompt tái dựng**

> Đối chiếu kết quả automated, integration và E2E với đúng commit đã chạy. Ghi lỗi còn mở, ca chưa chạy và điều kiện demo. Nếu dev nhận thêm PR sau regression, ghi phần đã chạy lại và phần cần lặp trên commit phát hành.

**Output và kiểm tra:** Báo cáo khuyến nghị demo lớp có điều kiện và chưa phát hành cho người dùng thật. Regression 32/32 thuộc C3-13. Cycle 4 bổ sung lỗi còn mở và các ca AI hoãn.

[Build log](https://github.com/ankhanhwork/weavelink-project/blob/093a1e72/docs/build/build-log.md#L6534) · [Commit tổng hợp Cycle 4](https://github.com/ankhanhwork/weavelink-project/commit/1fd6a87e) · [Release review](testing/test_report.md#release-review)

## 3. Bổ sung và hoàn thiện tính năng

Các mục ghi các đợt mở rộng hoặc điều chỉnh sau khi luồng nền đã có trên website.

### F-12A · R2/R8 · Hải Minh cập nhật dữ liệu Catalog và Copilot

**Ngày:** 23/11/2026

**MFG:** MFG-04, catalog và Copilot.

**Người chạy và review:** Nguyễn Hải Minh chạy migration, kiểm tra hai lượt Copilot và review trên localhost theo log.

**Prompt tái dựng**

> Từ MFG-04 §5.6, tổ chức lại catalog theo nhóm và kiểu áo. Áp giá Dony theo bậc, màu theo vải và lý do chặn kỹ thuật in không phù hợp. Cập nhật prompt compare/advisory để tra đúng dữ liệu mới. Thử tìm polo, so sánh hai mẫu và tư vấn cho nhà hàng nóng.

**Output và kiểm tra:** Migration tạo phiên bản sản phẩm mới. Kiểm tra localhost ghi kết quả tìm kiếm, giá theo vải và chặn in không phù hợp. Typecheck và 346/346 test đạt tại checkpoint; còn chờ Dony xác nhận dữ liệu vải và phụ phí.

[Build log, dòng 4279](https://github.com/ankhanhwork/weavelink-project/blob/093a1e72/docs/build/build-log.md#L4279) · [Build log, dòng 4289](https://github.com/ankhanhwork/weavelink-project/blob/093a1e72/docs/build/build-log.md#L4289) · [Build log, dòng 4298](https://github.com/ankhanhwork/weavelink-project/blob/093a1e72/docs/build/build-log.md#L4298) · [Commit 609b5bb6](https://github.com/ankhanhwork/weavelink-project/commit/609b5bb6)

### F-14 · R5 · Sửa luồng dịch vụ thiết kế theo quyết định cuối

**Ngày:** 19–22/12/2026

**MFG:** MFG-05/08, thiết kế dịch vụ và MFG-06/07, file theo đơn và hủy.

**Người chạy và review:** Ngọc Anh thực hiện và kiểm tra theo log. An Khánh (chủ dự án) quyết định luồng trao đổi, phí và trường Print side.

**Prompt tái dựng**

> Cho Sales và khách thống nhất thiết kế qua điện thoại hoặc Zalo. Staff đăng file thiết kế cuối để khách xem trước khi đặt. Giữ file trên đơn cùng thông số đã chốt. Áp dụng quyết định mới nhất về hủy và Print side.

**Output và kiểm tra:** Luồng dịch vụ và file theo đơn được triển khai. Các checkpoint ghi thứ tự thay đổi quyết định, gồm giữ lại Print side ở Staff.

[Build log, dòng 6938](https://github.com/ankhanhwork/weavelink-project/blob/093a1e72/docs/build/build-log.md#L6938) · [Build log, dòng 6981](https://github.com/ankhanhwork/weavelink-project/blob/093a1e72/docs/build/build-log.md#L6981) · [Build log, dòng 7053](https://github.com/ankhanhwork/weavelink-project/blob/093a1e72/docs/build/build-log.md#L7053) · [Commit 3e61c923](https://github.com/ankhanhwork/weavelink-project/commit/3e61c923)

### F-14A · R5 · Hải Minh hoàn thiện hồ sơ Sales và báo giá

**Ngày:** 22/12/2026

**MFG:** MFG-08, Sales Pipeline và MFG-06, báo giá và MFG-05, file in.

**Người chạy và review:** Nguyễn Hải Minh đứng tên commit. Reviewer độc lập chưa được xác nhận trong bằng chứng được dẫn.

**Prompt tái dựng**

> Dựng màn hồ sơ riêng cho Pipeline, yêu cầu báo giá và lời mời khách từ lead. Giữ quyền xem theo phạm vi Sales. Khi khách đặt thiết kế, kiểm tra chất lượng file in và cho xem trạng thái trước khi gửi đơn.

**Output và kiểm tra:** Commit thêm case screens, quote requests, lead invites, kiểm tra file đặt hàng, migrations và ca SQL/đơn vị tương ứng. Sự hiện diện của test trong commit chưa xác nhận kết quả chạy độc lập.

[Commit ff97fccc](https://github.com/ankhanhwork/weavelink-project/commit/ff97fccc) · [Commit c153acbc](https://github.com/ankhanhwork/weavelink-project/commit/c153acbc) · [Build log](https://github.com/ankhanhwork/weavelink-project/blob/093a1e72/docs/build/build-log.md#L8002)

### F-11A · R7 · Long kiểm tra S31/S46 và sổ công suất

**Ngày:** 30/11/2026

**MFG:** MFG-10, đợt mở và sổ công suất.

**Người chạy và review:** Vũ Bảo Long và Claude Code chạy đợt merge review. Log ghi phần được An Khánh cherry-pick và phần Long dựng lại trên nhánh mới.

**Prompt tái dựng**

> So sánh điều kiện có đợt mở giữa S31 và S46. Khi duyệt kế hoạch riêng, ghi công suất vào sổ để các báo giá sau dùng cùng số liệu. Đối chiếu các SQL checks với bộ dữ liệu và quyền đang dùng.

**Output và kiểm tra:** Có sửa điều kiện đợt mở và ghi công suất cho kế hoạch riêng được duyệt. Checkpoint migration vẫn ghi một số ca SQL chưa chạy.

[Build log, dòng 5264](https://github.com/ankhanhwork/weavelink-project/blob/093a1e72/docs/build/build-log.md#L5264) · [Build log, dòng 5273](https://github.com/ankhanhwork/weavelink-project/blob/093a1e72/docs/build/build-log.md#L5273) · [Build log, dòng 5312](https://github.com/ankhanhwork/weavelink-project/blob/093a1e72/docs/build/build-log.md#L5312) · [Commit 2196fe18](https://github.com/ankhanhwork/weavelink-project/commit/2196fe18) · [Commit 41fdd283](https://github.com/ankhanhwork/weavelink-project/commit/41fdd283)

### F-11B · R6–R7 · Hải Minh hoàn thiện giao diện và chính sách ghép đơn

**Thời gian:** Tháng 12/2026

**MFG:** MFG-10 và báo giá MFG-06.

**Người chạy và review:** Nguyễn Hải Minh đứng tên commit triển khai. Hồ sơ commit xác nhận phần thay đổi, chưa xác nhận reviewer độc lập.

**Prompt tái dựng**

> Tách màn Production Planning thành tổng quan và chi tiết từng đợt. Hiển thị số Dony tiết kiệm và chiết khấu khách thành hai dòng. Áp dụng yêu cầu đồng ý điều khoản ghép đơn và trả thông báo khi báo giá theo đợt đã hết hiệu lực.

**Output và kiểm tra:** Git lưu màn điều hành mới, thông số kinh tế chỉnh được và sửa báo giá ghép đã cũ. Bằng chứng này xác nhận triển khai; kết quả release dùng báo cáo kiểm thử.

[Commit 9862bebd](https://github.com/ankhanhwork/weavelink-project/commit/9862bebd) · [Commit fbd8f56b](https://github.com/ankhanhwork/weavelink-project/commit/fbd8f56b) · [Commit fe8a4a24](https://github.com/ankhanhwork/weavelink-project/commit/fe8a4a24)

### F-15 · R8 · Chuyển workflow AI sang tài khoản bàn giao

**Ngày:** 20/12/2026

**MFG:** MFG-04/05/11, workflow AI.

**Người chạy và review:** Commit migration được ghi dưới tài khoản An Khánh. Runbook ghi kết quả theo môi trường, chưa nêu reviewer độc lập.

**Prompt tái dựng**

> Kiểm tra tài khoản n8n đích. Khôi phục workflow từ repo, cấu hình credential ở đích và chạy bộ kiểm tra tối thiểu. Ghi phiên bản của Dony AI, Try-on và Analytics theo môi trường.

**Output và kiểm tra:** Preview có bằng chứng Dony AI v2 và Analytics. Production ở commit được ghi chạy Copilot v1, personal-photo Try-on và Analytics. Segmentation dùng trên localhost, synthetic Try-on giữ inactive.

[Runbook chuyển n8n](../integrations/n8n/README.md#destination-drafts--20-december-2026) · [Commit migration](https://github.com/ankhanhwork/weavelink-project/commit/eaa0ad8d)

### F-16 · R3/R8 · Mockup 3D và PDF duyệt mẫu

**Ngày:** 21/12/2026

**MFG:** MFG-05, mockup 3D và PDF duyệt.

**Người chạy và review:** An Khánh chạy các đợt Claude/Codex. An Khánh (chủ dự án) tạo model polo trên Miora. Log ghi các kiểm tra localhost theo từng thay đổi.

**Prompt tái dựng**

> Đưa model polo vào Mockups, giữ cổ và bo tay chỉnh màu riêng. Căn vị trí artwork giữa Flat và 3D bằng mốc trên áo. Cho thử in tay áo polo, đánh dấu vùng cấm in và xuất PDF duyệt có góc nhìn và thông số artwork.

**Output và kiểm tra:** Có pilot polo và PDF duyệt. Vị trí in được căn theo mốc Flat/3D. Phạm vi áp dụng in tay và điều khoản thương mại của Miora/Hy3D còn mở.

[Build log, dòng 7790](https://github.com/ankhanhwork/weavelink-project/blob/093a1e72/docs/build/build-log.md#L7790) · [Commit 3D và PDF](https://github.com/ankhanhwork/weavelink-project/commit/a4212f09)

### F-16A · R2/R3/R8 · Long hoàn thiện Storefront từ trang chủ đến thư viện

**Thời gian:** Tháng 12/2026

**MFG:** MFG-04/05/07 và trang chủ Storefront.

**Người chạy và review:** Vũ Bảo Long đứng tên commit. Log ghi các lượt kiểm tra localhost, desktop/mobile và reduced motion cho đợt homepage.

**Prompt tái dựng**

> Dựng homepage theo mạch kể chuyện của Dony. Dùng engine xoay 360° chung cho hero và studio để khi đổi mẫu luôn có hình. Đưa phong cách catalog vào My designs/My orders, hiển thị tiến độ và bước tiếp theo trên thẻ đơn. Kiểm tra cả EN/VI và điện thoại màn hình nhỏ.

**Output và kiểm tra:** Có homepage, studio 360°, catalog đồng bộ và thẻ đơn có tiến độ. Log ghi typecheck, build và các lần đo Lighthouse với kết quả mobile dao động; một số kiểm tra thiết bị còn mở.

[Build log, dòng 6654](https://github.com/ankhanhwork/weavelink-project/blob/093a1e72/docs/build/build-log.md#L6654) · [Build log, dòng 6670](https://github.com/ankhanhwork/weavelink-project/blob/093a1e72/docs/build/build-log.md#L6670) · [Commit 64ccf558](https://github.com/ankhanhwork/weavelink-project/commit/64ccf558) · [Commit fb8456ad](https://github.com/ankhanhwork/weavelink-project/commit/fb8456ad) · [Commit e2273f4d](https://github.com/ankhanhwork/weavelink-project/commit/e2273f4d) · [Commit 6b33155f](https://github.com/ankhanhwork/weavelink-project/commit/6b33155f)

### F-17 · R8/R10 · Hoàn thiện vòng quay trang chủ và bàn giao

**Ngày:** 21–22/12/2026

**MFG:** MFG-04/05, trình bày sản phẩm và mockup 360°. R10 kiểm tra sau tích hợp.

**Người chạy và review:** Thành chạy và review với Claude. An Khánh (chủ dự án) duyệt chuyển động. Quốc Anh tổng hợp khuyến nghị release ở checkpoint QA riêng.

**Prompt tái dựng**

> So sánh hero với Make yours khi xoay áo. Đo thay đổi hình giữa hai frame và chạy thử khi CPU chậm. Giữ điều khiển bàn phím, reduced motion và fallback. Sau merge với bộ quay chung, chạy lại kiểm tra để biết bản tích hợp có giữ kết quả.

**Output và kiểm tra:** Bản tích hợp hero có 499/499 test, typecheck và build Storefront đạt. Safari và điện thoại còn chưa kiểm tra. Release review vẫn ghi demo lớp có điều kiện và chưa phát hành cho người dùng thật.

[Commit hero](https://github.com/ankhanhwork/weavelink-project/commit/79d31027) · [Release review](testing/test_report.md#release-review) · [Build log](https://github.com/ankhanhwork/weavelink-project/blob/093a1e72/docs/build/build-log.md#L7967)

### Đối chiếu màn hình trước khi bàn giao

Dùng bảng này sau khi chạy các lượt build và mở rộng. Với mỗi nhóm màn, lưu route đã mở, vai trò thử, dữ liệu tổng hợp, kết quả và commit. Nếu một màn đã đổi hoặc gộp trong Final, ghi màn thay thế và quyết định liên quan. Nếu còn gate, ghi trạng thái thực tế trong báo cáo kiểm thử.

| Màn theo spec | Phạm vi phải rà | Prompt |
| --- | --- | --- |
| S01–S03 | Home, Contact và quyết định Final về About | F-02, F-16A, F-17 |
| S04–S13, S48 | Tài khoản Customer/Staff, xác minh và khôi phục, hồ sơ, mật khẩu, thông báo, tài khoản Staff | F-01F, F-02 |
| S14–S19 | Catalog, sản phẩm, quy tắc in, tìm kiếm và tư vấn sản phẩm | F-02, F-06B, F-12A |
| S20–S23, S25 | Editor, remove-background, mockup/try-on và gallery | F-03, F-12, F-15, F-16 |
| S24, S26–S29 | Yêu cầu thiết kế, chi tiết, CRM và Design Workspace, bán hàng theo phân công | F-05, F-14, F-14A |
| S30, S33–S40 | Tạo đơn, summary, danh sách và chi tiết hai portal, hợp đồng và thanh toán | F-04, F-07, F-08 |
| S31–S32, S46 | Phương án sản xuất, điều khoản linh hoạt, sổ công suất và kế hoạch | F-11, F-11A, F-11B |
| S41–S45 | Giao dịch, đối soát và vòng đời mẫu hợp đồng | F-10 |
| S47 | Analytics Overview, Journey, export và AI theo bản báo cáo | F-07, F-12 |
| S49–S50 | Settings và audit log theo phạm vi đã triển khai | F-13, F-18 |

Lượt kiểm tra cuối theo F-19: chạy lại hai app từ clean checkout, mở các hành trình bằng Customer, Sales, Sales Admin và System Admin theo quyền, rồi đi hết một đơn tổng hợp từ chọn sản phẩm đến Completed. Thử thêm dịch vụ thiết kế qua Staff, một phương án ghép hoặc sản xuất riêng và truy vấn S47 trên cùng nhóm đơn. Dùng [test plan](testing/test_plan.md) và [system test report](testing/test_report.md) để ghi rõ kết quả, phiên bản và các gate còn mở. Kiểm tra email thật, thanh toán thật, quyền sử dụng asset 3D và backup/restore theo điều kiện đã ghi trong roadmap.
