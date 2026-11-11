# WeaveLink — Phân công tiếp nối sau R5

Ngày lập: 08/11/2026. Người bàn giao: chủ dự án đã triển khai đến R5. Nhóm tiếp nối gồm Dev 1, Dev 2, Tester 1, Tester 2, Tester 3; chủ dự án phụ trách tài khoản và đợt chuyển sang Supabase Auth.

Đây là kế hoạch phân công theo yêu cầu chủ dự án, không phải xác nhận hoàn thành hoặc nguồn yêu cầu nghiệp vụ mới. Yêu cầu lấy từ `../prd.md` và `../spec/`; roadmap, quyết định và trạng thái hiện hành lấy từ `development-plan.md`; bằng chứng thực hiện ghi vào `build-log.md`. Không tạo build log riêng cho từng người. Khi triển khai, đưa đầu việc đang hoạt động vào development plan; không sao chép lịch sử thực thi vào file này.

## 1. Trình tự và nguyên tắc bàn giao

| Giai đoạn | Công việc | Điều kiện chuyển bước |
|---|---|---|
| A — Làm song song | Dev 1 triển khai R6 rồi R7; Dev 2 triển khai R8; ba Tester kiểm thử và sửa R1–R5 theo nhóm trang | Các phần đã tích hợp về `dev`, có bằng chứng tự kiểm tra và kiểm tra chéo ban đầu; lỗi chặn luồng được xử lý; phần chưa làm/đang chặn được liệt kê rõ |
| B — Chuyển hệ thống tài khoản | Chủ dự án cùng AI chuyển đăng nhập sang Supabase Auth trên nền code đã ổn định từ A | Hai portal đăng nhập và phân quyền đúng; quan hệ dữ liệu cũ giữ nguyên; có phương án quay lại và bằng chứng kiểm tra auth |
| C — Nghiệm thu sau tích hợp | Ba Tester kiểm thử sâu R6–R8; Dev 1 và Dev 2 sửa lỗi phần mình; cả nhóm kiểm tra chéo R1–R5 sau đổi auth | Luồng liên module chạy đúng trên cùng phiên bản; lỗi quan trọng được người khác kiểm tra lại; các gate còn mở không bị ghi Done |
| D — Tổng duyệt và bàn giao R10 | Sáu người chạy các hành trình thực tế, đối chiếu yêu cầu và bằng chứng | Chủ dự án chấp nhận phạm vi đã kiểm chứng và phần còn tồn; chỉ triển khai/mở Vercel khi chủ dự án yêu cầu |

R5 đã có code và một số bằng chứng, nhưng không có nghĩa toàn bộ R1–R5 đã nghiệm thu. Gate R3 về segmentation, ảnh cá nhân, Storage và các điểm giao diện còn mở phải được phân loại khi nhận việc. Không đợi đến C mới test code mới: mỗi Dev vẫn tự kiểm tra từng phần ngay ở A; C là vòng kiểm tra độc lập trên bản tích hợp sau đổi auth.

Không ấn định số ngày khi chưa rõ khối lượng còn thiếu. Mỗi người nhận một luồng nhỏ, hoàn thành và bàn giao rồi mới nhận luồng tiếp theo. Dev 1 có phạm vi lớn nên tách R6 và R7 thành các đợt, không giữ một nhánh cho cả hai mốc.

## 2. Cách phối hợp giữa thành viên và AI

- Thành viên đọc yêu cầu nghiệp vụ, giao mục tiêu, chạy thử như người dùng, xác nhận kết quả và đưa quyết định nghiệp vụ khi cần. Không yêu cầu thành viên tự thiết kế kỹ thuật hoặc viết code.
- AI đọc tài liệu/code liên quan, xác định phần thiếu, tự chọn giải pháp kỹ thuật phù hợp, viết/sửa code và test, mở localhost kiểm tra, ghi bằng chứng và báo các file đã thay đổi. Không chỉ dừng ở đề xuất cách sửa.
- AI hỏi khi nghiệp vụ mâu thuẫn/thiếu quy tắc thiết yếu, thiếu quyền/kết nối bắt buộc hoặc cần duyệt chi phí/provider. Khi hỏi phải giải thích tác động bằng ngôn ngữ nghiệp vụ; tiếp tục phần độc lập nếu có.
- Người làm không tự nghiệm thu cuối cùng phần mình vừa sửa: một người khác tái hiện ca lỗi và xác nhận kết quả.
- Chủ dự án quyết định nghiệp vụ, phạm vi, ngân sách/provider, thay đổi tài khoản và phê duyệt bàn giao. Chủ dự án là đầu mối tích hợp; AI hỗ trợ review và xử lý xung đột, không để mọi thành viên tự thay đổi file dùng chung.

## 3. Giai đoạn A — Phát triển và sửa song song

### Dev 1 — R6, sau đó R7

**R6 — Hoàn thiện thương mại, MFG-06/07/09:** rà code hiện có trước khi bổ sung; làm hủy/hoàn tiền, thanh toán muộn, timers, Overdue, quản trị mẫu hợp đồng và signing challenge theo spec. Kiểm tra xử lý lặp, lỗi giữa chừng, thời điểm biên và hợp đồng cũ giữ nguyên khi cấu hình/mẫu mới thay đổi.

**R7 — Sản xuất và ghép đơn, MFG-10:** các trang S31/S32/S46 và điểm tích hợp S19, báo giá, hợp đồng. Làm ghép vào đợt có sẵn, nhóm linh hoạt và phương án sản xuất riêng; kiểm tra lịch làm việc, công suất, chiết khấu và thay đổi đồng thời. Scheduler không tự duyệt hoặc bắt đầu sản xuất ngoài quyền đã quy định.

**Phụ thuộc:** thống nhất với Tester 3 trước khi sửa logic đơn hàng/giá/phí dùng chung. Bàn giao R6 đủ ổn định trước khi thay đổi phần R7 phụ thuộc. Giữ trạng thái đơn và dữ liệu tài chính để Dev 2 đối chiếu analytics; không sửa báo cáo thay Dev 2.

**Bàn giao:** từng luồng có tham chiếu spec, dữ liệu synthetic, hướng dẫn chạy, kết quả test và giới hạn. Người kiểm tra nghiệp vụ độc lập chính: Tester 3 cho R6, Tester 1 cho R7.

### Dev 2 — R8

Phụ trách Catalog AI, preview nâng cao S21–S23 và MFG-11 analytics. Rà phần đã tồn tại, tái sử dụng rồi hoàn thiện; không viết lại toàn bộ.

1. Rà nguồn sự kiện và định nghĩa số liệu từ luồng hiện có; làm dashboard/biểu đồ/xuất báo cáo trên dữ liệu có thể đối chiếu. Đồng bộ định nghĩa trạng thái/tiền với Dev 1 và Tester 3.
2. Hoàn thiện Catalog AI, segmentation, mockup/try-on theo spec và quyết định provider được duyệt. Nhận các gate AI còn mở từ R3; Tester 2 giữ phần thiết kế thông thường.
3. Kiểm tra quyền ảnh, consent, quota, concurrency, retention và lỗi/timeout theo yêu cầu. Giữ Try-on inactive đến khi đủ điều kiện; không dùng ảnh cá nhân thật để thử.
4. Chứng minh biểu đồ, file xuất và AI giải thích dùng cùng metric snapshot; có bộ ca đánh giá provider thật khi được phép, ghi rõ phần chỉ chạy giả lập.

**Phụ thuộc:** chưa có provider/ngân sách thì tiếp tục phần local/analytics độc lập và báo blocker; không tự mua dịch vụ. Chỉ một người sở hữu thay đổi workflow AI tại một thời điểm.

**Bàn giao:** hướng dẫn từng trang, ca đánh giá, cách đối chiếu số liệu, kết quả và chi phí/lượt chạy biết được. Tester 2 kiểm tra preview; Tester 3 đối chiếu tài chính/analytics; Tester 1 kiểm tra Catalog AI.

### Tester 1 — Trang giới thiệu và sản phẩm

| Website | Trang phụ trách | Kiểm thử và sửa |
|---|---|---|
| Storefront | Trang chủ, Giới thiệu Dony, Liên hệ, Catalog, Chi tiết sản phẩm | So mockup; navigation; link/CTA; ảnh/tên/giá; tìm kiếm/lọc/sắp xếp theo yêu cầu; trạng thái rỗng/lỗi; desktop/mobile, đặc biệt header mobile còn gate |
| Staff | Danh sách sản phẩm, Tạo/Sửa sản phẩm, Cấu hình/quy tắc sản phẩm | Dữ liệu hợp lệ/không hợp lệ; ảnh; trạng thái/vòng đời sản phẩm; thay đổi bên Staff hiển thị đúng bên Storefront; bảo toàn dữ liệu lịch sử |

R1: kiểm tra AI có thể khởi chạy hai app từ hướng dẫn repo trên máy thành viên; ghi lỗi cài đặt/chạy local và nhờ AI sửa đúng phạm vi. Không nhận viết lại hạ tầng hoặc phần tài khoản.

Điểm bàn giao: sản phẩm hợp lệ sang workspace thiết kế của Tester 2; cấu hình sản phẩm sang giá/đơn của Tester 3. Chỉ sửa giao diện chung sau khi báo phạm vi cho người còn lại.

### Tester 2 — Thiết kế và CRM

| Website | Trang phụ trách | Kiểm thử và sửa |
|---|---|---|
| Storefront | Workspace tự thiết kế, Thư viện/Thiết kế của tôi, Gửi yêu cầu thiết kế, Chi tiết thiết kế dịch vụ/phản hồi | Upload và giới hạn; chỉnh sửa; lưu/mở lại; phiên bản; yêu cầu dịch vụ; chấp nhận phí; nhận bản chia sẻ; phản hồi/yêu cầu sửa/duyệt |
| Staff | Danh sách yêu cầu thiết kế, Pipeline Board/List, Workspace thiết kế S29 | Phân công; đánh giá; nguồn thiết kế; chỉnh sửa kỹ thuật; chia sẻ; trả lời; phiên bản và trạng thái đồng bộ với Customer |

Chịu trách nhiệm thiết kế thông thường và CRM, không sửa phần provider AI do Dev 2 sở hữu. Chuyển cho Dev 2 các gate segmentation/try-on/ảnh cá nhân; chốt một người sở hữu Storage lifecycle nếu thay đổi này dùng chung hai phần.

Điểm bàn giao: thiết kế đã duyệt sang checkout đúng immutable version và đúng nguồn phí. Cùng Tester 3 chạy ít nhất một luồng thiết kế dịch vụ đến tạo đơn. Kiểm tra notification liên quan xuất hiện đúng nội dung/trạng thái; lỗi cơ chế tài khoản chuyển chủ dự án.

### Tester 3 — Đơn hàng và hợp đồng

| Website | Trang phụ trách | Kiểm thử và sửa |
|---|---|---|
| Storefront | Checkout, Danh sách đơn hàng, Chi tiết đơn hàng, các bước báo giá/hợp đồng/thanh toán hiện có | Đúng sản phẩm/phiên bản; số lượng; giá/phí; duyệt báo giá; mẫu/chỉnh sửa; ký; đặt cọc; theo dõi giao hàng và số dư |
| Staff | Danh sách đơn hàng, Chi tiết/Xử lý đơn, Xem/Tải PDF hợp đồng | Luồng trạng thái; điều kiện cho phép thao tác; giá trị hợp đồng; dữ liệu PDF; cập nhật giao hàng/thanh toán mô phỏng; thao tác lặp và phiên bản cũ |

Sửa lỗi hành vi R4/R5 hiện có; Dev 1 làm hành vi mới R6/R7. Nếu cùng chạm một hàm/bảng, thống nhất người sửa trước và tích hợp phần đó trước khi tiếp tục. Không tự nhân đôi business rules giữa hai app.

Điểm bàn giao: cùng Tester 2 kiểm tra phí thiết kế chỉ phân bổ một lần đúng nguồn; cùng Tester 1 kiểm tra thay đổi catalog không làm thay đổi đơn/hợp đồng cũ. Ghi trạng thái/giá trị kỳ vọng của bộ đơn synthetic để dùng lại ở C.

### Điều kiện kết thúc A

- [ ] Năm người bàn giao theo phạm vi; ghi rõ trang chưa có hoặc nghiệp vụ còn thiếu thay vì chỉ test trang hiện hữu.
- [ ] R6–R8 đã tự kiểm thử; R1–R5 đã được rà theo tài liệu, lỗi chặn luồng đã sửa và được người khác kiểm tra lại.
- [ ] Các phần đã tích hợp vào `dev` theo quy trình được cho phép; không còn nhánh phụ thuộc chưa tích hợp trước khi đổi auth.
- [ ] AI chạy test, typecheck và build phù hợp trên bản tích hợp; có smoke test hai app. Số test pass cũ trong log không thay kết quả mới.
- [ ] Chủ dự án nhận danh sách tài khoản/role, dữ liệu liên kết, điểm tích hợp auth và các gate còn mở. Nếu gate thiết yếu còn chặn thì chưa coi A hoàn thành; muốn đổi phạm vi phải được quyết định rõ.

## 4. Giai đoạn B — Chủ dự án chuyển sang Supabase Auth

Chỉ bắt đầu sau khi A đạt điều kiện và chủ dự án xác nhận nhận bàn giao. Đây là lát cắt riêng, không phải cho phép năm thành viên tự đổi auth trong A.

AI hỗ trợ chủ dự án rà toàn bộ caller của cơ chế identity/session hiện có, lập ánh xạ với Supabase Auth và kiểm tra theo spec. Không mặc định session/cookie mặc định của provider đã đáp ứng yêu cầu. Lập phương án chuyển đổi và quay lại trước khi áp dụng; giữ nguyên liên kết Customer/Staff với thiết kế, đơn hàng, assignment và audit, không tạo hai danh tính mất liên kết cho một người.

Trong lúc chuyển đổi, tạm ngừng tích hợp thay đổi auth/quyền/RLS hoặc schema phụ thuộc; thành viên vẫn chuẩn bị ca test C và sửa phần độc lập sau khi thống nhất phạm vi. Chủ dự án/AI là đầu mối duy nhất thay đổi auth. Không triển khai lên Production tự động.

| Người | Việc hỗ trợ sau khi chủ dự án có bản auth kiểm thử được |
|---|---|
| Chủ dự án | Nghiệm thu đăng nhập/đăng xuất, phiên hết hạn/thu hồi, role/assignment, truy cập trái quyền, callback hai portal và phương án quay lại; các luồng đăng ký/mời/khôi phục theo phạm vi đã được xác nhận |
| Tester 1 | Đăng nhập mới rồi kiểm tra catalog công khai và quản trị sản phẩm; người không có quyền không vào được phần quản trị |
| Tester 2 | Kiểm tra thiết kế/ảnh/CRM cũ vẫn thuộc đúng người; Customer và Sales chỉ thấy nội dung được phép |
| Tester 3 | Kiểm tra đơn/hợp đồng cũ, thông tin tài chính và quyền hành động vẫn đúng sau đổi tài khoản |
| Dev 1 | Rà tác vụ nền, hợp đồng và sản xuất không phụ thuộc nhầm cookie người dùng hoặc bị mất quyền |
| Dev 2 | Rà quyền ảnh, AI, analytics/export; không mất liên kết dữ liệu hoặc làm lộ dữ liệu sau đổi identity |

Chỉ sang C khi auth smoke test hai portal đạt và không có lỗi mất liên kết dữ liệu hoặc vượt quyền. Email hiện đang hoãn: việc chuyển Auth không tự kích hoạt email thật hoặc bỏ yêu cầu xác minh/khôi phục; chủ dự án phải chốt rõ phạm vi phần này trước khi AI thực hiện phần phụ thuộc.

## 5. Giai đoạn C — Test sâu R6–R8 và kiểm tra chéo

Tất cả dùng cùng phiên bản tích hợp sau đổi auth, có dữ liệu synthetic riêng cho mỗi người. Người test chính có thể nhờ AI sửa lỗi nhưng phải báo người sở hữu module; không để hai AI sửa cùng phần đồng thời. Dev sở hữu module chịu trách nhiệm hoàn tất fix phức tạp; người phát hiện hoặc reviewer độc lập chạy lại ca lỗi sau fix.

### Phân công nghiệm thu R6–R8

| Phần | Người test chính | Người sửa chính | Người kiểm tra chéo | Ca bắt buộc |
|---|---|---|---|---|
| R6 — Hoàn thiện thương mại | Tester 3 | Dev 1 | Tester 2 | Hủy/hoàn tiền theo trạng thái; thanh toán muộn; timer/Overdue đúng mốc và không chạy lặp; hợp đồng cũ giữ nguyên; challenge đúng/hết hạn/dùng lại theo spec; phí dịch vụ sau hủy không bị tính sai |
| R7 — Sản xuất/ghép đơn | Tester 1 | Dev 1 | Tester 3 | Đợt có sẵn; nhóm linh hoạt; sản xuất riêng; thiếu công suất/lịch không hợp lệ; chiết khấu; giao nhau với báo giá/hợp đồng; scheduler không tự approve/start |
| R8 — Catalog AI | Tester 1 | Dev 2 | Tester 2 | Kết quả theo bộ ca từ spec; không có kết quả; lỗi/timeout/provider; link đúng sản phẩm; dữ liệu gửi AI đúng phạm vi |
| R8 — Ảnh, mockup, try-on | Tester 2 | Dev 2 | Tester 1 | Đủ góc theo spec; upload sai; quyền ảnh; consent/quota/concurrency/retention; lỗi provider; lưu và mở lại đúng phiên bản |
| R8 — Analytics/export/AI giải thích | Tester 3 | Dev 2 | Dev 1 | Bộ lọc/thời gian theo spec; đối chiếu với bộ đơn và refund; chart/file xuất/AI dùng cùng snapshot; đúng quyền; dữ liệu rỗng và lỗi |

### Đổi người kiểm tra R1–R5 sau auth

| Phần đã sửa trong A | Người kiểm tra độc lập ở C | Người nhận lại lỗi |
|---|---|---|
| Trang giới thiệu, Catalog và quản trị sản phẩm của Tester 1 | Tester 2 | Tester 1 |
| Self-design, thiết kế dịch vụ và CRM của Tester 2 | Tester 3 | Tester 2 |
| Checkout, đơn hàng và hợp đồng của Tester 3 | Tester 1 | Tester 3 |
| Quyền và liên kết dữ liệu xuyên module | Dev 1 kiểm tra Catalog/thiết kế; Dev 2 kiểm tra đơn hàng/CRM | Chủ dự án xử lý lỗi auth; module owner xử lý lỗi nghiệp vụ |

Ưu tiên chạy sau đổi auth: đăng nhập → mở dữ liệu cũ → thao tác hợp lệ → thử sai quyền bằng URL/API → đăng xuất/thu hồi → xác nhận không tiếp tục đọc/ghi được. AI thực hiện kiểm tra kỹ thuật, thành viên xác nhận kết quả nghiệp vụ.

## 6. Giai đoạn D — Tổng duyệt R10

| Hành trình | Người thao tác chính | Người đối chiếu độc lập |
|---|---|---|
| Catalog → tự thiết kế → checkout → hợp đồng → thanh toán mô phỏng → sản xuất → hoàn tất | Tester 1 | Tester 3 |
| Yêu cầu thiết kế → CRM → chỉnh sửa/phản hồi → duyệt → đưa phí và phiên bản vào đơn | Tester 2 | Chủ dự án |
| Hủy/hoàn tiền, thanh toán muộn, Overdue và ghép đơn/công suất | Tester 3 | Dev 1 đối chiếu dữ liệu; chủ dự án xác nhận nghiệp vụ |
| AI/preview → sử dụng kết quả; dashboard → export → giải thích số liệu | Dev 2 hướng dẫn, Tester 2 thao tác | Tester 1 kiểm tra ảnh/catalog; Tester 3 kiểm tra số liệu |

Không nghiệm thu chỉ vì trang mở được. Phải có luồng chuẩn, ngoại lệ, quyền âm, dữ liệu cũ và desktop/mobile phù hợp. Chủ dự án cùng AI rà độ bao phủ yêu cầu trong phạm vi, hướng dẫn chạy hai app, cấu hình không chứa secret, danh sách giới hạn và bằng chứng để người khác tái hiện.

## 7. Quy tắc làm song song và báo cáo

1. Trước mỗi task: đọc AGENTS, development plan và log mới nhất; kiểm tra trạng thái Git. Trước implementation phải pull `dev` bằng `git pull --ff-only` rồi tạo nhánh `dev-<viết tắt>-<công việc>`. Thiếu tên thì hỏi một lần; không bỏ qua nhánh hoặc làm mất thay đổi đang dở. Mỗi thành viên dùng checkout riêng, không chuyển nhánh trên thư mục người khác đang làm.
2. Chia task/PR theo luồng nhỏ; không ôm toàn bộ R6–R7 hoặc toàn bộ R8 vào một lần bàn giao. Các bước commit/push/merge thực hiện theo quyền được cấp, không suy ra quyền từ kế hoạch này.
3. Trước khi sửa file dùng chung (auth, domain đơn hàng, layout/CSS toàn app, package/config, migration, workflow), báo file/phạm vi và chốt một người sửa. Schema/migration dùng chung do chủ dự án điều phối thứ tự áp dụng; không chạy migration thử lên DB dùng chung mà chưa phối hợp. Không chỉnh dữ liệu trực tiếp để che lỗi code.
4. Mỗi lỗi có: trang/role, nguồn FR/BR hoặc screen, phiên bản code, dữ liệu synthetic, bước tái hiện, expected/actual, ảnh/log đã bỏ dữ liệu nhạy cảm, mức ảnh hưởng và người xử lý. Ưu tiên vượt quyền/mất dữ liệu/sai tiền, rồi chặn luồng, cuối cùng lỗi trình bày. Lỗi nghiệp vụ chưa rõ phải hỏi, không tự đổi yêu cầu để test pass.
5. Người nhận lỗi dùng AI sửa và kiểm tra tại localhost. AI chạy test phù hợp; trước bàn giao mốc tích hợp chạy `npm test`, `npm run typecheck`, `npm run build` và `git diff --check`. Test tự động không thay kiểm tra luồng trực quan và ngược lại. Ghi rõ lệnh nào chưa chạy.
6. Một reviewer khác kiểm tra trước merge. Sau khi tích hợp, AI chạy smoke test phần giao nhau trên bản `dev` mới; người làm tiếp cập nhật code trước task phụ thuộc. Không cần chờ tất cả xong mới tích hợp.
7. Mỗi mốc quan trọng append vào `build-log.md`: ngày giờ, thành viên, nhánh/phiên bản, việc làm, file đổi/lý do, checks, bằng chứng, sử dụng dịch vụ và phần còn lại. Chủ dự án điều phối cập nhật tóm tắt/next steps trong development plan, tránh nhiều người ghi đè cùng đoạn.
8. Báo cuối lượt bằng ngôn ngữ dễ hiểu: đã làm gì; đã thử luồng nào; còn lỗi/gate gì; ai cần nhận tiếp. Không ghi Done nếu chỉ có UI, mock hoặc test chưa chạy.

## 8. Giới hạn và quyết định hiện hành

- Thanh toán đang mô phỏng nội bộ. R6 không tự cho phép kết nối ngân hàng/VNPay thật. Ca provider thật ghi chưa kiểm chứng nếu chưa được cho phép; không dùng kết quả mô phỏng để tuyên bố provider đã đạt.
- Supabase/n8n phải kiểm tra kết nối và đúng môi trường trước thao tác theo AGENTS. Trước test n8n xác minh ngân sách còn lại; nếu không biết thì ghi unknown và xử lý điều kiện thiếu trước khi test. Workflow sửa xong phải đồng bộ portable backup dưới `integrations/n8n/`.
- Localhost là nơi test mặc định. Không tự mở Vercel, deploy hoặc tác động Production; bằng chứng Preview lịch sử không bắt buộc chạy lại trên Vercel nếu chủ dự án chưa yêu cầu.
- Không sửa `docs/spec/` hoặc `data/` khi chưa có yêu cầu cụ thể. MFG-12/R9 đã loại khỏi phạm vi; không tự thêm lại.
- Phân công hiện tại cho phép các thành viên tiếp tục code bằng AI và sửa lỗi ngay từ A, thay cho định hướng cũ trong plan rằng chỉ sửa code sau R10. Đây là thay đổi cách tổ chức công việc, không thay yêu cầu sản phẩm; khi bắt đầu thực thi, đồng bộ quyết định này vào development plan.
- File phân công này được tạo local theo yêu cầu; không commit/push trong lượt tạo file. Chưa triển khai R6–R8 hoặc chuyển Auth chỉ vì đã lập kế hoạch.
