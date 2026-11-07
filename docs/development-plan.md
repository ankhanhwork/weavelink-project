# WeaveLink — Kế hoạch phát triển toàn hệ thống

Ngày: 2026-10-27. Trạng thái: stack, hai deployment và roadmap đã được chủ dự án duyệt; scaffold được cho phép. Các mốc tích hợp vẫn cần bằng chứng thực tế.

Storefront và Staff CRM là hai website có domain, application root và Vercel project riêng trong cùng repository. Chốt Next.js, React, TypeScript, HTML/CSS, npm workspaces, Supabase, n8n và Vercel. Supabase Auth còn cần chứng minh tương thích với spec.

## 1. Mục tiêu và căn cứ

Phát triển toàn bộ hành vi đã định nghĩa của MFG-01 đến MFG-11, qua hai giao diện Storefront và Staff CRM. Must/Should/Could/Won't tiếp tục là nhãn ưu tiên của bài nộp MVP. **MFG-12 (System Operations, S49/S50) nằm ngoài phạm vi triển khai theo quyết định của chủ dự án ngày 2026-11-05** (xem §50); spec MFG-12 vẫn giữ nguyên làm tài liệu tham chiếu.

Căn cứ đã rà soát: AGENTS.md; quy tắc workspace; constitution; PRD; chỉ mục chức năng/màn hình; phạm vi và bảng yêu cầu các MFG; cấu trúc 50 screen specs; kiến trúc; README/review/edge cases/traceability của data; plan cũ; helper Spec Kit và cấu hình repo. Chưa thực hiện kiểm chứng từng trường dữ liệu hoặc xem toàn bộ ảnh mockup. Việc đó thuộc bước chuẩn bị từng lát cắt, trước khi viết code.

Repo hiện chứa 12 MFG, 111 chức năng theo chỉ mục, 50 màn hình và seed cho 66 bảng logic. Đây là phạm vi để lập bảng bao phủ, không phải bằng chứng ứng dụng đã chạy. SQLite trong data/schema chỉ là công cụ kiểm chứng bộ dữ liệu.

Nguồn chuẩn:

- docs/spec/: hành vi, quyền, luồng, màn hình và business rules.
- docs/prd.md: ưu tiên và ngoại lệ riêng cho bản MVP.
- data/: mô hình và dữ liệu mẫu dẫn xuất từ yêu cầu.
- docs/development-plan.md và docs/build/build-log.md: quyết định, tasks và bằng chứng triển khai; tham chiếu nguồn chuẩn, không thay thế nguồn chuẩn. Không tạo root specs/.

Khi docs và data mâu thuẫn: ghi rõ hai vị trí, nêu tác động, đề xuất thay đổi và chờ quyết định về yêu cầu; không tự chọn một cách hiểu rồi viết code. Tài liệu được phép tiến hóa, nhưng quyền sửa một file cụ thể vẫn phải tuân theo AGENTS.md. Lời cho phép chung rằng tài liệu có thể thay đổi chưa phải chỉ thị sửa toàn bộ docs/spec và data.

## 2. Các quyết định cần xử lý trước khi scaffold

| Vấn đề đã có bằng chứng | Hướng đề xuất | Điều kiện hoàn tất |
|---|---|---|
| Quyết định Django/PostgreSQL/Render ngày 07/10 | Đã được chủ dự án thay bằng Next.js/TypeScript, Supabase, n8n và Vercel | AGENTS đã cập nhật; bản cũ giữ tại docs/build/stack-decision-2026-10-07.md và được đánh dấu đã thay thế |
| PRD và MFG-06 BR-019 có ngoại lệ MVP về hủy/hoàn tiền/timer/Overdue | Bản đầy đủ dùng quy tắc đầy đủ, các đơn/quote/contract cũ giữ snapshot; bài MVP được chứng minh bằng mốc phát hành và checklist riêng | Có ma trận chỉ rõ quy tắc nào áp dụng cho release nào; không tạo hai bộ codebase |
| Spec identity quy định cookie HttpOnly, idle 30 phút, absolute 24 giờ, token một lần và thu hồi session | Làm thử nghiệm auth trước; không coi mặc định Supabase Auth là tương đương | Test chứng minh MFG-01/02/03; ghi ánh xạ User/Session/OneTimeToken/StaffInvitation |
| MFG-12 yêu cầu continuous log archive, backup assets và payment journal ngoài snapshot | Khảo sát năng lực dịch vụ và diễn tập phục hồi sớm | Chọn giải pháp hỗ trợ đúng yêu cầu cùng chi phí; nếu không đáp ứng phải xin đổi yêu cầu trước, không đánh dấu hoàn thành |
| Provider/model AI và giới hạn runtime chưa được chọn | Chọn riêng cho catalog, image processing/try-on và analytical explanation | Có ngân sách, timeout, concurrency, giới hạn kết quả, chính sách dữ liệu và bộ ca đánh giá từ spec |

Không sửa constitution để bỏ test-first hoặc human review. Một agent triển khai được toàn hệ thống theo nhiều lát cắt; việc dùng một agent không thay thế kiểm thử tích hợp và kiểm tra của con người.

## 3. Kiến trúc đề xuất

Kiến trúc đã duyệt: monorepo chứa hai ứng dụng Next.js + TypeScript triển khai riêng trên Vercel, dùng chung Supabase PostgreSQL và Storage theo từng môi trường; n8n chạy riêng để điều phối tác vụ. Phiên bản scaffold: Node.js 24 LTS (đã kiểm tra 24.15.0), npm 11.12.1, Next.js 16.4.3, React/React DOM 19.3.1 và TypeScript 5.9.3. Khóa dependency trực tiếp và commit package-lock.json. Không thêm Supabase SDK trước lát cắt sử dụng nó. Next.js được Vercel hỗ trợ trực tiếp: https://vercel.com/docs/frameworks/full-stack/nextjs.

| Website | Vercel project đề xuất | Root Directory | Domain |
|---|---|---|---|
| Storefront | weavelink-storefront | apps/storefront | Domain khách hàng, chọn tên khi cấu hình |
| Staff CRM | weavelink-staff | apps/staff | Domain nhân viên riêng, chọn tên khi cấu hình |

Hai project kết nối cùng Git repository; mỗi project có env, preview, domain và deployment riêng. Vercel hỗ trợ nhập từng directory của monorepo thành project với Root Directory riêng: https://vercel.com/docs/monorepos. Hai subdomain hoặc hai domain gốc khác nhau đều đáp ứng việc tách website; tên cụ thể chưa được chọn.

Quyết định này thay thế Django/Render đã duyệt trước đây; không dựng thêm Django backend. Lịch sử được giữ trong docs/build/stack-decision-2026-10-07.md.

```text
Storefront domain                    Staff CRM domain
Vercel: apps/storefront               Vercel: apps/staff
Guest / Customer                     Sales / Sales Admin / System Admin
Own UI + server endpoints            Own UI + server endpoints
            \                         /
             Shared server-only domain packages
             Shared transactional database operations
                              |
                   Supabase PostgreSQL + Storage
                         |
                Durable outbox / job state
                         |
             n8n orchestration on a separate host
             SMTP / AI / exports / scheduled requests

VNPay IPN -> verified server handler -> durable payment journal
                                      -> transactional settlement
```

- Giữ pathname trong screen specs, phân bổ sang đúng origin: /catalog và /orders trên Storefront; /staff/login, /admin, /consultant và /system trên Staff CRM. Các trang chung dùng shell theo portal/context đã quy định. Nếu muốn rút /staff/login thành /login ở domain staff, phải cập nhật spec và link liên quan thành một thay đổi riêng.
- Mỗi app gọi server endpoints cùng origin của mình. Backend của hai app import cùng server-only domain code; không sao chép business rules và chưa cần thêm một API service deploy thứ ba. Packages dùng chung là mã nguồn được đóng gói vào hai deployment, không phải một dịch vụ backend đang chạy chung.
- Domain riêng giúp triển khai/UI độc lập nhưng không tự tạo ranh giới phân quyền. Đề xuất session cookie host-only và auth callback/recovery URL allowlist riêng mỗi portal; không truyền token qua URL hoặc mặc định chia sẻ cookie. Kiểm chứng idle/absolute expiry và thu hồi session trên cả hai origin. Không bổ sung SSO nếu chưa được yêu cầu.
- Dony là một nhà sản xuất; Business Buyer và Reseller Shop là khách hàng, không tạo kiến trúc multi-tenant.
- Backend kiểm tra Customer ownership, Sales assignment, Sales Admin operations và System Admin operations. System Admin không mặc nhiên có quyền tài chính hoặc sửa đơn.
- Quy tắc trạng thái/giá/duyệt nằm một nơi trong module nghiệp vụ. Giao diện chỉ yêu cầu hành động và hiển thị kết quả.
- Các giao dịch nhiều bảng phải atomic trong Postgres, gồm version checks, idempotency và outbox. Không ghép nhiều lệnh REST độc lập rồi coi là một transaction.
- Supabase Auth là ứng viên cần chứng minh, không phải lựa chọn mặc định đã duyệt. Nếu dùng, server quản lý session phù hợp spec và ánh xạ identity rõ ràng; không lưu thêm bản sao password hash. Không tự sửa baseline data để hợp thức hóa SDK.
- Chốt đường truy cập dữ liệu và quyền DB trước implementation. Bật RLS cho bảng được expose; test truy cập trực tiếp để tránh vượt backend. Với kết nối backend có quyền vượt RLS, phải kiểm tra quyền ngay tại thao tác nghiệp vụ và giới hạn credential. Không dùng service-role key trong browser.

## 4. Cấu trúc repo đích

Chỉ tạo thư mục khi có nội dung cần dùng; cây dưới đây là đích đề xuất sau khi duyệt stack.

```text
AGENTS.md                       # First read; short current rules
README.md                       # Project map and verified quickstart
docs/
  prd.md                        # Course MVP priorities
  spec/                         # Existing requirement baseline and mockups
  env/                          # Existing environment evidence
  build/                        # Existing build log and course evidence
  development-plan.md           # Stack, roadmap, decisions and active tasks
  runbooks/                     # Deploy, restore, integrations, team testing
  ai-use-log.md
data/                           # Existing model, SQLite checks, seed package
apps/
  storefront/
    src/app/                    # Customer routes, layout and server endpoints
  staff/
    src/app/                    # Staff routes, layout and server endpoints
packages/
  domain/                       # Server-only business code shared by both apps
    identity/                   # MFG-01/02/03
    catalog/                    # MFG-04
    design/                     # MFG-05
    orders/                     # MFG-06/07; shared state transitions
    sales/                      # MFG-08
    contracts/                  # MFG-09
    production/                 # MFG-10
    analytics/                  # MFG-11
    operations/                 # MFG-12
  ui/                           # Shared visual primitives, when actually reused
  infrastructure/               # Server-only DB/auth/storage/provider connections
supabase/
  migrations/                   # One authoritative runtime migration history
  tests/                        # Database constraints, RLS, transactions
integrations/n8n/               # Sanitized workflow exports and setup notes
tests/                          # Cross-module integration and browser journeys
tools/                          # Reuse existing helpers; seed import if needed
.github/                        # PR template and CI
.agents/                        # Shared workspace rules and skills
.specify/                       # Retained reference tooling; generators retired
.env.example                    # Variable names/placeholders only
package.json                    # Workspace scripts and shared package declarations
package-lock.json               # One npm workspace lockfile
```

Không sao chép data/schema SQLite thành runtime schema. SQL triển khai là sự hiện thực hóa có migration của mô hình data, không phải nguồn yêu cầu thứ ba. Không dùng đồng thời nhiều migration engine để sửa cùng bảng.

Tạo workspace tối thiểu cho hai app và packages thực sự cần dùng; chưa cần Turborepo/Nx hoặc microservices. Giữ module nghiệp vụ dưới packages/domain theo cây trên. Package domain/infrastructure phải chặn import từ client bundle; dữ liệu trả cho UI dùng contract không chứa secret. Các module nhỏ không cần đủ bộ service/repository/controller nếu chưa có nhu cầu thực tế.

## 5. Dọn repo theo thay đổi có kiểm soát

1. Giữ nguyên docs/spec và data trong đợt dọn đầu; đường dẫn hiện tại được tham chiếu chéo và dùng bởi checker.
2. Chuyển roadmap vào docs/development-plan.md; chuyển plan cũ vào docs/build/stack-decision-2026-10-07.md, giữ lịch sử và đánh dấu đã thay thế. Bỏ root specs/ sau khi chuyển nội dung; giữ docs/spec/specs/ là nguồn baseline.
3. tools/start_feature.py được ngừng sử dụng, không tạo snapshot hay root specs/ nữa. Cập nhật PR template và alpha checklist theo workflow đọc trực tiếp nguồn chuẩn.
4. Tasks và quyết định của lát cắt nằm trong tài liệu này, dùng source references và git diff để kiểm tra thay đổi docs/data; không duy trì thêm bản spec sao chép. .specify và skills cũ được giữ tham khảo, không chạy generator tạo file theo cấu trúc đã bỏ.
5. .claude là integration đã đăng ký; chỉ gỡ khi nhóm xác nhận bỏ Claude. Nếu gỡ, kiểm tra cả .specify integration manifests và quy trình gọi skill trước.
6. Không di chuyển mockup, đổi tên seed CSV hoặc sửa import paths chỉ để cây thư mục đẹp hơn.
7. Đợt này chỉ chuyển hai file dưới root specs/ tới docs và bỏ các thư mục rỗng tương ứng theo yêu cầu đã duyệt. Mọi đợt xóa khác tiếp tục tuân theo AGENTS.md; không xóa công cụ hoặc baseline tiện tay.
8. Sau tái cấu trúc, kiểm tra link, helper, source hashes và CI trên Windows/macOS. Giữ bằng chứng môn học trong docs/build thay vì lập nhiều log mới trùng nhau.

## Tiêu chuẩn bắt buộc cho mỗi đầu ra — cập nhật theo yêu cầu chủ dự án

Mỗi màn hình hoặc chức năng chỉ được đánh dấu **hoàn thành** khi đồng thời đạt ba điều kiện:

1. **Đúng spec và screen:** đối chiếu yêu cầu bằng chữ, quyền, trạng thái, hành vi và mockup tương ứng trong `docs/spec/`; yêu cầu bằng chữ ưu tiên nếu hình minh họa khác. Kiểm tra responsive từ 360px và desktop. Ghi rõ phần còn thiếu; không gắn Done khi còn acceptance scenario chưa đạt.
2. **Đồng bộ giao diện:** áp dụng nhận diện chung, màu, typography, thành phần và trạng thái nhất quán giữa các trang liên quan; Staff và Storefront giữ bố cục phù hợp từng portal. So sánh trực quan với mockup và các trang đã hoàn thiện; không đưa dữ liệu ví dụ trong mockup thành dữ liệu thật.
3. **Tính năng hoạt động thực tế:** mọi điều khiển và luồng được phát hành phải có hành vi đúng, nối dữ liệu thật và kiểm tra quyền/lỗi; không đưa nút hoặc đường dẫn giả. Kiểm thử tự động phù hợp, kiểm tra trực quan, kiểm thử tích hợp dịch vụ liên quan và ghi rõ giới hạn nếu provider chưa sẵn sàng.

### Cách triển khai và bàn giao

- Làm từng luồng xuyên suốt từ dữ liệu, quyền, API đến hai giao diện cần thiết; sau mỗi lát cắt ghi nguồn, checklist ba điều kiện, kiểm thử và trạng thái vào build log.
- Màn hình chưa đủ ba điều kiện được ghi là **đang phát triển**, kể cả khi một phần đã được đưa lên Preview. Nêu rõ hành vi chưa triển khai và giữ các đường dẫn chưa phát hành không hoạt động theo PRD.
- Mỗi MFG có thể giao một thành viên kiểm thử ngay khi có bản đủ luồng; ghi lỗi và sửa trước khi đánh dấu MFG hoàn thành. MVP chỉ là thứ tự ưu tiên; toàn bộ phạm vi đã xác định vẫn phải được xây dựng.
- Ưu tiên hiện tại: hoàn thiện S16–S19 (tạo/sửa, quản lý quy tắc và vòng đời sản phẩm với kiểm tra quyền, trạng thái, an toàn ảnh, idempotency và dữ liệu lịch sử), sau đó MFG-01/02/03 và các luồng tiếp theo trong roadmap. S08 còn thiếu khôi phục mật khẩu; S14 còn thiếu Product Finder và AI.

## 6. Roadmap theo phụ thuộc và bằng chứng hoàn tất

| Mốc | Phạm vi | Bằng chứng để chuyển mốc |
|---|---|---|
| R0 — Chuẩn hóa quyết định | Cập nhật quy tắc và quyết định stack/scope; lập coverage ledger; đánh giá auth và backup | Không còn xung đột về stack/release; có phương án MFG-12 khả thi, đầu vào dịch vụ và danh sách câu hỏi có owner |
| R1 — Nền tảng chạy thật | Scaffold theo technical plan bên dưới; workspace hai app; hai Vercel projects/root directories/domains; migrations; importer; quyền; audit/outbox; kết nối Supabase và n8n | Clean clone chạy được cả hai app; hai staging origins deploy được; shared packages build được từ từng root khi được thêm; đọc DB, xử lý một job thử có retry; test callback/session và quyền âm trên hai portal |
| R2 — Identity và catalog | MFG-01/02/03; MFG-04 public + admin và rules; S01–S19, S48 | Customer đăng ký/khôi phục; staff được mời/thu hồi; catalog admin thay đổi dữ liệu có hiệu lực đúng, dữ liệu lịch sử giữ nguyên |
| R3 — Self-design | MFG-05 self-design, gallery và versions; kiểm chứng canvas/calibration/assets | S20 -> S25 -> checkout dùng đúng immutable design version; kiểm tra kích thước, giới hạn upload, quyền và responsive |
| R4 — Luồng đơn tiêu chuẩn | MFG-06/07/09 core: quote, approval, sample/revision, contract, deposit, production, delivery, balance | Luồng hai portal từ chọn sản phẩm đến Completed chạy VNPay sandbox; test lặp IPN, sai tiền, sai quyền, stale version và gates |
| R5 — CRM và thiết kế dịch vụ | MFG-08 và phần collaboration MFG-05; S24–S29 | Assignment, assessment/fee acceptance, versions/feedback và scope CRM thông nhau; phí chỉ phân bổ một lần đúng lineage |
| R6 — Hoàn thiện thương mại | MFG-06/07/09 phần đầy đủ: refund, late settlement, timers, Overdue, template admin và signing challenge | Hủy/hoàn tiền trước sản xuất; retry có kiểm soát; timer không chạy hai lần; hợp đồng cũ không đổi theo template/config mới |
| R7 — Sản xuất và ghép đơn | MFG-10, S31/S32/S46; tích hợp S19 và quote/contract | Chạy existing-run, flexible group và individual fallback; test lịch làm việc/capacity/discount; scheduler không tự approve/start |
| R8 — AI, preview nâng cao và analytics | Catalog AI; S21–S23; MFG-11 toàn bộ | Mockups đủ góc theo spec; provider thật qua ca đánh giá; charts/export/AI cùng metric snapshot; không rò dữ liệu ảnh hay prompt |
| R9 — Operations đầy đủ | **Không thực hiện** (MFG-12 S49/S50 bị loại khỏi phạm vi, xem §50) | Không áp dụng; R10 không yêu cầu bằng chứng MFG-12 |
| R10 — Bản tích hợp để bàn giao | Chạy lại coverage, regression, deployment/runbooks | Tất cả yêu cầu trong phạm vi có test/evidence; không có mục blocked bị gắn Done; staging cố định để 6 người UAT |

Thứ tự là khung phụ thuộc; mỗi mốc chia thành nhiều user stories nhỏ. Trong R4 xây một đường xuyên suốt trước, rồi bổ sung nhánh lỗi/revision. Không viết toàn frontend trước rồi mới nối backend.

Thu thập analytics evidence đúng quy định ngay từ R1–R4; R8 là thời điểm hoàn thiện dashboard, không phải lúc mới bắt đầu ghi journey/order correlation. Outbox/audit cần dùng từ đầu; giao diện quản trị chúng có thể đến R9.

Ưu tiên VNPay sandbox sớm: xác minh IPN công khai, chữ ký, amount/reference, query/refund capability và credential trước khi đầu tư toàn bộ checkout. Test mock không thay thế bằng chứng provider thật. Không đặt deadline bằng số ngày khi chưa biết tốc độ thực tế; đo R1 và một lát cắt R4 rồi ước lượng lại.

## 7. Workflow của agent và nhóm

Mỗi lượt làm việc:

1. Đọc AGENTS.md đầu tiên, kiểm tra git status và nhiệm vụ hiện tại. Khi bắt đầu task mới: cập nhật main và tạo nhánh theo quy ước; không chuyển nhánh làm mất công việc đang dở.
2. Đọc module spec, linked screens, data model và quyết định liên quan. Ghi rõ FR/BR, scenario, caller, bảng và file cần chạm. Không đọc lại toàn repo mỗi lượt.
3. Nếu nguồn thay đổi, kiểm tra diff/hash của cả docs lẫn data. Giải quyết drift trước khi tiếp tục.
4. Ghi source references, plan và tasks nhỏ cho lát cắt trong tài liệu này; áp dụng bước research/contract/test-first hữu ích của Spec Kit, không chạy generator sinh root specs/ hoặc các file kế hoạch trùng nhau.
5. Viết test cho từng BR/acceptance scenario của lát cắt và quan sát fail trước khi implement theo constitution. Chỉ phần giao diện thuần hiển thị mới kiểm tra hình ảnh thay vì test lặp implementation.
6. Implement từ DB/transaction và quyền đến shared server-only domain operation, endpoints và hai portal có liên quan, outbox/integrations. Đổi shared package thì build/test cả hai app; sửa riêng UI một app thì kiểm tra app đó cùng các luồng giao nhau bị tác động.
7. Cập nhật coverage, tasks và docs/build/build-log.md; báo changed files và lý do. Có screenshot/log/test evidence đủ để reviewer tái hiện; lỗi provider chưa chạy phải ghi chưa xác minh.
8. Một thành viên khác review trước merge. Không push/merge tự động. Sau mỗi mốc cập nhật cả hai staging deployments cần thiết, ghi commit/version của từng app và chạy lại smoke test xuyên module/origin.

Coverage từng lát cắt ghi ngay trong tài liệu này, tham chiếu data/07-end-to-end-traceability.md thay vì tạo bộ yêu cầu mới. Mỗi dòng gồm module-qualified FR/BR/scenario, source path/revision, screens, entities, runtime operation, test/evidence, release, trạng thái và QA owner. Phân biệt Planned, Built, Automated-tested, Provider-verified, UAT-passed; seed coverage không có nghĩa là feature hoàn thành.

Chỉ một lát cắt implementation đang hoạt động cho agent chính. Có thể đổi chat để giữ context gọn: chat mới đọc AGENTS, roadmap, active slice và build log trước. Tính nhất quán đến từ contract/test/decisions, không phụ thuộc agent nhớ toàn bộ hội thoại.

## 8. Supabase, n8n, Vercel trước bàn giao

Thiết lập local development + staging ngay R1: mỗi môi trường có hai app origins, dùng chung backend data của môi trường đó. Production cấu hình riêng và chỉ mở sau acceptance. Preview của nhánh không được trỏ vào DB production hoặc dùng webhook thanh toán thật; ghép đúng hai preview deployments khi kiểm tra luồng liên portal.

### Supabase

- Migrations tạo cấu trúc theo data; importer giữ UUID/relations, xử lý FK cycles và kiểu JSON/time/VND rõ ràng. Khóa chạy seed nhầm môi trường; không dùng seed reset cho dữ liệu UAT đã phát sinh.
- Synthetic password/token/asset references trong CSV không phải tài khoản hay file hoạt động. Chuẩn bị tài khoản test qua đường tạo identity được chọn, fixture asset thật tổng hợp và manifest mapping; giữ data baseline không đổi nếu chưa được yêu cầu sửa.
- Kiểm tra constraints/RLS/ownership/assignment trực tiếp ở DB/API, bao gồm ID đoán được và session bị thu hồi. Chính sách Storage theo owner và loại tài liệu; download riêng tư được tái kiểm tra quyền.
- Kiểm tra auth policy bằng thử nghiệm, nhất là HttpOnly so với SDK browser; tài liệu Supabase nói HttpOnly không phù hợp với mô hình browser client thông thường. Không đổi yêu cầu cookie ngầm để dùng ví dụ SDK: https://supabase.com/docs/guides/auth/server-side/advanced-guide.

### n8n

- Nơi điều phối: gửi outbox/email, yêu cầu xử lý reconciliation, scheduled delivery/Overdue checks, notification merge, export và một số provider jobs theo contract đã duyệt.
- Backend/DB quyết định giá, quyền và state transition. n8n gọi endpoint nội bộ có quyền hẹp; không được gửi status tùy ý hoặc tự chấp thuận sản xuất.
- Lập bảng owner cho webhook/job endpoints ở R1. Đề xuất VNPay IPN/browser return thuộc server Storefront; các endpoint điều phối nội bộ của n8n thuộc server Staff CRM, có xác thực riêng. Chỉ đăng ký một đầu nhận chính cho từng loại sự kiện; shared domain và idempotency DB bảo vệ retry. Không đăng ký cùng một lịch xử lý ở cả hai app.
- Job claim có lease, retry/backoff và correlation/idempotency key; sau crash được tiếp tục. Lưu trạng thái job nghiệp vụ trong DB để xem được cả khi workflow thất bại. Nếu n8n chết, settlement đã commit và outbox không mất.
- Không đưa credential vào workflow JSON. Không lưu ảnh try-on, prompt, token hoặc thông tin riêng trong execution logs; cấu hình lưu/pruning theo từng loại workflow, kể cả lỗi. Hướng dẫn: https://docs.n8n.io/hosting/scaling/execution-data/.
- Export dài chạy qua job/polling. Try-on là luồng xử lý transient riêng; chỉ dùng n8n nếu chứng minh được không lưu binary/history trái spec. Nếu không, gọi provider qua adapter phù hợp.
- Backup worker cần năng lực độc lập đã xác minh; n8n chỉ lên lịch/theo dõi, không biến một file dump thành bằng chứng continuous log recovery.

### Vercel và release

- Deploy sớm hai Vercel projects từ apps/storefront và apps/staff; cấu hình workspace để từng project build được packages ngoài application root. Chọn vùng gần DB, kết nối/pool phù hợp serverless, env riêng và callback URLs đúng.
- CI build từng app và các dependencies khai báo của nó. Shared domain/infrastructure thay đổi thì test/build cả hai app; chưa thêm build orchestration tool khi workspace scripts đã đủ.
- Upload asset lớn đi qua cơ chế upload được cấp quyền tới Storage, rồi kiểm tra MIME/size/finalization trước khi dùng. Không gửi tất cả ảnh qua Function; Vercel hiện giới hạn payload Function 4.5 MB: https://vercel.com/docs/functions/limitations.
- Không chạy vòng lặp worker sống mãi trong request; jobs có checkpoint/retry và endpoint trả job ID.
- Khi release: CI -> migration review/backup -> migration tương thích -> deploy từng app -> smoke test hai portal/provider -> ghi commit/version của cả hai. Hai deployments không atomic: schema/contracts phải tương thích với phiên bản đang chạy của app còn lại; migration chạy một lần qua luồng riêng, không từ build của từng app. Rollback ứng dụng không mặc nhiên rollback DB; chuẩn bị cách phục hồi migration trước khi chạy.
- Không có secret trong repo hay tin nhắn: local .env, env của hosting và credential store n8n. .env.example chỉ ghi tên và giá trị giả.

### Điều kiện MFG-12 (không còn áp dụng — MFG-12 đã bị loại khỏi phạm vi, xem §50; nội dung dưới đây giữ làm lý do)

Supabase database backups không chứa các object Storage, nên phải có phương án bảo vệ assets riêng. PITR và các gói dịch vụ cần kiểm tra thực tế trước khi cam kết ngân sách: https://supabase.com/docs/guides/platform/backups.

R0/R1 phải thử khả năng phục hồi tới watermark, kiểm tra thiếu/corrupt log, bảo vệ journal khỏi snapshot restore và đối soát lại payment events. Nếu dịch vụ hiện chọn không cho đáp ứng contract, trình phương án hạ tầng bổ sung hoặc thay đổi spec cụ thể để người dùng duyệt. Không thay yêu cầu bằng một nút backup giả, không tuyên bố toàn hệ thống hoàn thành khi phần này còn chặn.

## 9. Phân công 6 người kiểm thử và sửa

Đây là phân nhóm đề xuất, chưa gán tên; MFG-05/06/10 nặng hơn các MFG khác nên cân bằng bằng test cases, không chỉ đếm hai MFG/người.

| Người | QA chính | Điểm giao với module khác |
|---|---|---|
| 1 — chủ dự án/integration owner | MFG-01, MFG-02 | Hai portal, recovery/session, quyền toàn hệ thống |
| 2 | MFG-03 (MFG-12 đã loại, xem §50) | Staff lifecycle, thu hồi quyền với người 1 |
| 3 | MFG-04, MFG-11 | Catalog/pricing rules, analytics evidence và đối chiếu số liệu |
| 4 | MFG-05 | Canvas, assets, design service, version/feedback, UI trên hai portal |
| 5 | MFG-06, MFG-09 | Quote/contract/deposit/balance/refund và concurrent callback |
| 6 | MFG-07, MFG-08, MFG-10 | Assignment, order lifecycle, production/capacity; người 1 hỗ trợ regression |

Mỗi người nhận: tài khoản theo role, cả hai staging URLs và version tương ứng, dữ liệu/tình huống xác định, FR/BR + screen list, lệnh chạy/test, video/ảnh luồng chuẩn, known issues và mẫu báo lỗi. Chia sẻ secret bằng cơ chế cấp quyền riêng ngoài repo.

Có một người nhận chính và một người kiểm tra chéo cho mỗi luồng xuyên module. Người 4 + 6 kiểm tra thiết kế dịch vụ/CRM; người 5 + 6 kiểm tra approval/contract/payment/production; người 3 + 5 đối chiếu analytics với tiền; người 1 + 2 kiểm tra thu hồi quyền và restore.

Nhóm có thể làm quen tài liệu/test case từ R0; quyền sửa code chính thức sau R10 theo dự định của chủ dự án. Không chờ tới cuối mới phát hiện khó dùng: chủ dự án nghiệm thu UI ngắn ở từng mốc.

Lỗi ghi source FR/BR hoặc màn hình, role, fixture ID, bước tái hiện, expected/actual, ảnh/log đã bỏ dữ liệu nhạy cảm và severity. Mỗi lỗi một issue/nhánh; đổi giao diện không được thay nghiệp vụ ngầm. Shared code, migration và layout chung do integration owner điều phối; không sửa DB trực tiếp ngoài migration. Các fix ảnh hưởng module khác phải chạy lại luồng giao nhau và được reviewer kiểm tra.

## 10. Hoàn tất và bước kế tiếp

Hoàn tất toàn hệ thống khi coverage không thiếu chức năng đã định nghĩa, tất cả BR/scenario trong scope có bằng chứng, hai portal hoạt động theo quyền, provider integration đã kiểm chứng, R10 pass và nhóm đã UAT. Không lấy số màn hình render được làm tiêu chí hoàn thành.

Thứ tự: technical plan và scaffold R1 -> kiểm chứng Supabase/auth/backup -> migrations/importer -> từng lát cắt theo roadmap. Những câu hỏi về ngân sách hạ tầng, AI và provider credentials phải giải quyết trước phần việc phụ thuộc; không chặn scaffold độc lập.

## 11. Technical plan — scaffold hai app

### Research và lựa chọn

- Dùng npm workspaces và một lockfile: đủ cho hai app, chưa cần build orchestrator. Hai app khai báo cùng phiên bản framework, dev port 3000 và 3001; start scripts nhận port từ CLI để phù hợp hosting.
- App Router, server-rendered TSX và CSS thuần; không thêm UI framework, fonts tải từ mạng, SDK chưa dùng, auth giả hay dữ liệu nghiệp vụ giả.
- Next.js 16.4.3 và các package versions đã được đọc từ npm registry; chọn TypeScript 5.9.3 thay vì tự động lấy major mới nhất. Tài liệu cài đặt: https://nextjs.org/docs/app/getting-started/installation.
- Node.js 24.x là runtime chung với Vercel. Root scripts chạy typecheck/build cả hai workspace; CI dùng npm ci, build, rồi HTTP smoke tests trên production output.

### Dữ liệu và contract

Scaffold không đọc/ghi entity, không thay schema hoặc seed. Mỗi app chỉ có GET / trả HTML giới thiệu portal đang được xây dựng; không phải implementation hoàn chỉnh của S01/S08 và không công bố chức năng đăng nhập hay staff data. Các route nghiệp vụ chưa xây dựng trả 404, không có link giả tới chúng.

Supabase/Auth runtime, n8n jobs, VNPay, storage và domain names chưa cấu hình. MCP Supabase đã xác minh truy cập đọc thành công ngày 2026-10-28 (chi tiết mục 12); n8n đọc được, chưa thử ghi. Không báo R1 hoàn thành cho đến khi các bằng chứng tích hợp ở bảng roadmap có đủ.

### Constitution check trước và sau thiết kế

- Nguồn chuẩn: giữ nguyên docs/prd.md, docs/spec/ và data/; placeholder không thêm yêu cầu sản phẩm.
- Test-first: chưa triển khai BR hoặc acceptance scenario nghiệp vụ; smoke tests kiểm chứng hai app, portal isolation và 404. Lát cắt nghiệp vụ tiếp theo phải tuân theo test-first của constitution.
- Thin slices: chỉ scaffold, chưa claim feature hoàn thành. Quickstart và commands trong README là hướng dẫn chạy duy nhất được dùng cho scaffold; không sinh quickstart.md riêng theo lựa chọn gộp tài liệu của chủ dự án.
- Synthetic/no secrets: không thêm dữ liệu người dùng, credential hoặc SDK cấu hình giả.
- Human review: giữ nhánh hiện tại để tiếp tục công việc chưa commit; không push hoặc merge. Constitution không sửa.

### Tasks và kiểm chứng

| Task | Nội dung | Trạng thái |
|---|---|---|
| F01 | Chuyển kế hoạch vào docs, ghi stack duyệt và cập nhật quy tắc/PR/checklist | Done locally; pending review |
| F02 | Hai Next.js app roots, npm workspace/lockfile, CSS và placeholder độc lập | Done locally; pending review |
| F03 | Typecheck, production build, HTTP smoke tests và CI | Local checks passed; CI configured, not yet run on GitHub |
| F04 | README quickstart, Vercel root settings, limitations và build log | Done; actual Vercel deployment pending |

Kết quả local: npm install thành công với 0 vulnerabilities theo npm audit tại thời điểm cài; npm run typecheck pass cho hai app; npm run build pass cho hai app; npm test có 2 pass, 0 fail. HTTP tests cần quyền localhost ngoài sandbox của agent; lần chạy không bị sandbox chặn đã pass. Đã kiểm tra link tài liệu, lockfile/workspace consistency, helper retired, không còn root specs/ và không có diff trong docs/spec hoặc data. Chưa kiểm thử trên macOS/Linux hoặc chạy CI trên GitHub; không có bằng chứng deploy/provider integration.

Phần tiếp theo của R1 chưa làm: auth feasibility, runtime DB/importer, outbox, provider credentials và deploy staging. Packages domain/infrastructure/UI và thư mục integration chỉ tạo khi có implementation thực sự dùng chung.

## 12. Supabase/auth preflight — 2026-10-28

### Kết quả đã kiểm tra

Project được chủ dự án xác nhận ngày 2026-10-28: **weavelink-database**, reference **teuzimpjbapkmovepmlc**, [dashboard](https://supabase.com/dashboard/project/teuzimpjbapkmovepmlc). Đã kiểm tra project_ref trong cấu hình MCP khớp chính xác. Không cần tạo project mới.

- MCP đã nạp tool và gọi thành công get_project_url, list_tables, list_migrations, get_advisors và execute_sql. Project URL trả về https://teuzimpjbapkmovepmlc.supabase.co, khớp project chủ dự án xác nhận.
- Truy vấn chỉ đọc xác nhận database postgres, connection role postgres, server version 17.11. Kiểm tra lúc 2026-10-28 04:46 UTC (11:46 Asia/Ho_Chi_Minh).
- Schema public chưa có bảng; migration history rỗng. Các bảng hiện có chỉ thuộc schema hệ thống auth (27), realtime (3), storage (8) và vault (1). Đây là kiểm tra metadata; không đọc nội dung bảng hệ thống hoặc dữ liệu người dùng.
- Security Advisor trả danh sách cảnh báo rỗng. Chưa có schema nghiệp vụ nên kết quả này không chứng minh RLS/quyền của ứng dụng đã được kiểm thử.
- has_database_privilege CREATE và has_schema_privilege public CREATE đều true; transaction_read_only=off. Đây là kiểm tra quyền được khai báo, chưa chạy DDL hoặc thử ghi; quyền thực tế qua apply_migration sẽ được xác minh với migration đã có test.
- Docker CLI có trên máy nhưng Docker Desktop Linux engine chưa chạy; chưa có môi trường Supabase/Postgres local hoạt động để thay thế kiểm chứng. Chưa khởi động/cấu hình thêm dịch vụ local.
- Không có runtime Supabase connection được xác minh cho hai app. Không tái sử dụng kết nối DB từ cấu hình Django cũ khi chưa xác nhận đích.
- Lỗi OAuth mặc định trước đây đã được khắc phục bằng DCR và nạp lại client; tool hiện hoạt động. Không lưu URL OAuth tạm thời, token hoặc credential trong repository. Hiện không cần thêm hành động của người dùng để kiểm tra MCP.

### Đối chiếu auth với nguồn chuẩn

Nguồn đọc: docs/spec/specs/spec-MFG-01.md §3, §5.1, BR-001..008; data/data-model-MFG-01.md; data/04-data-model.md (User/Session/OneTimeToken/StaffAccount); data/schema/schema-MFG-01.sql và schema-MFG-03.sql. SQLite chỉ dùng để đối chiếu, không phải SQL runtime được áp dụng nguyên xi.

| Contract nguồn chuẩn | Điều phải kiểm chứng trước khi chốt implementation |
|---|---|
| User có normalized email, password_hash, verified_at, active và customer_capability | Chọn identity authority duy nhất; không duy trì hai nơi kiểm tra mật khẩu. Nếu dùng Supabase Auth phải quyết định mapping rõ ràng với model hiện tại trước migration. |
| Session có token_hash, idle_expires_at, absolute_expires_at, revoked_at | Cookie opaque host-only, Secure/HttpOnly/SameSite=Lax; server kiểm tra expiry và trạng thái hiện tại ở mỗi request được bảo vệ. Không dựa vào JWT chưa hết hạn để kết luận session chưa bị thu hồi. |
| BR-004: idle 30 phút, absolute 24 giờ | Supabase Auth mặc định không tương đương. Tài liệu hiện tại ghi timeout controls thuộc Pro trở lên và kiểm tra khi refresh, có thể kéo dài thêm thời hạn JWT. Cần app-side enforcement nếu chọn tích hợp này. |
| BR-005/007: token hash, purpose, portal, expiry, single-use và resend replacement | Kiểm tra atomic consume và concurrent winner; reset phải đổi mật khẩu và thu hồi mọi session đúng contract, không ghép nhiều lời gọi dịch vụ rồi coi là một transaction. |
| BR-002 và StaffAccount.role/status | Quyền đến từ active staff record ở server. Không dùng client role hoặc user-editable metadata; Customer không có quyền CRM qua public registration. |
| Recovery/login generic responses và rate limits | Test phân biệt 401/429 theo cửa sổ được quy định; không trả thông tin account tồn tại hay verified state. |

Tài liệu kiểm chứng: [Supabase sessions](https://supabase.com/docs/guides/auth/sessions), [SSR auth considerations](https://supabase.com/docs/guides/auth/server-side/advanced-guide), [Supabase MCP setup](https://supabase.com/docs/guides/ai-tools/mcp), [Codex MCP/OAuth](https://learn.chatgpt.com/docs/extend/mcp). Browser SDK cần refresh-token access; không dùng mặc định browser storage để thay yêu cầu HttpOnly của spec.

### Tasks tiếp theo, theo thứ tự đã được duyệt

| Task | Nội dung | Trạng thái |
|---|---|---|
| F05 | Xác minh MCP, đúng development project, DB hiện tại và quyền thao tác | Read-only checks passed; project matched, public/migrations empty, CREATE privileges reported; actual DDL not yet exercised |
| F06 | Thử nghiệm auth/session, mapping identity và transaction boundary | Login verified; registration/verification backend and private outbox tested with rollback; public routes/UI, Resend delivery, request idempotency and recovery remain pending |
| F07 | Lập và kiểm thử migrations/importer cho identity và catalog | Identity/session, login limits, verification-token and outbox migrations applied/tested; catalog and importer still pending |
| F08 | Lát cắt catalog Storefront/Staff theo source FR/BR, test-first | Started: product/version/variant metadata schema, Published-only read policy and internal list/detail queries; asset delivery, seed import, API and UI pending |
| F09 | Hai Vercel staging deployments và callback origins | Pending app configuration and deploy access |

Tiếp theo: hoàn tất quyết định identity/session mapping và kiểm thử contract, rồi viết test/migration cho foundation identity/catalog trên development project đã xác nhận. Không cần tạo project hoặc nhánh DB trả phí chỉ để kiểm tra kết nối. n8n hiện có các workflow khác nên chưa sửa hoặc chạy workflow nào trong bước này.

## 13. Identity/session database foundation — 2026-10-28

### Quyết định và phạm vi

Identity authority là mô hình first-party của ứng dụng trên Supabase PostgreSQL; không tạo thêm identity trùng trong Supabase Auth. Đây là hiện thực hóa User/StaffAccount/Session đã có trong data/04-data-model.md, không sửa baseline. Giữ một password_hash và một nguồn trạng thái nhân viên; password hashing/verification sẽ được triển khai ở server trong lát cắt login. Không dùng Supabase browser JWT làm session ứng dụng.

Lát cắt hiện tại chỉ triển khai persistence và session operations, không đánh dấu toàn bộ MFG-01/MFG-03 hoặc F06 hoàn thành. Database project đã được xác nhận là môi trường phát triển; không có bảng ứng dụng trước thay đổi này. Giữ nhánh hiện tại vì có scaffold và tài liệu chưa commit, không switch/pull để tránh xáo trộn công việc đang dở.

### Mapping và contract backend

- Tạo app_private.users, app_private.staff_accounts và app_private.sessions, giữ các tên cột từ model. UUID, timestamps có timezone, normalized email unique, full_name giới hạn 1..100, role/status allowlist và version dương. FK không cascade xóa lịch sử.
- app_private không được expose qua Data API; schema/table/function access bị thu hồi khỏi PUBLIC, anon, authenticated và service_role. Bật RLS cả ba bảng. Không tạo endpoint công khai để nhận user_id rồi cấp session.
- weavelink_auth là role NOLOGIN, không BYPASSRLS, chỉ dành cho backend. Có SELECT identity/staff, SELECT/INSERT/UPDATE sessions. Chỉ UPDATE(user_id) trên users để lấy row lock; trigger cấm đổi user_id. Không có quyền sửa password/status/role hay DELETE; policy riêng cho từng thao tác được cấp.
- Các hàm đều SECURITY INVOKER với search_path rỗng và tên bảng có schema đầy đủ. Không tạo public SECURITY DEFINER RPC để bỏ qua quyền.
- issue_session(user_id, sha256_hex, Customer|Staff) chỉ được backend gọi SAU KHI kiểm chứng mật khẩu và rate limit. Hàm tự kiểm tra active/closed, verified Customer hoặc active StaffAccount; tạo TTL idle 30 phút/absolute 24 giờ. Retry cùng hash cho cùng identity trả session cũ còn hiệu lực, không hồi sinh token hết hạn/đã revoke. Client không được cung cấp role.
- resolve_session(sha256_hex, portal) là thao tác có ghi: từ chối unknown/expired/revoked/inactive/closed; lấy capability từ identity/staff hiện tại; gia hạn idle nhưng không vượt absolute. Không gọi nó như phép đọc thuần hoặc cache kết quả auth. Role/status changes và account closure/deactivation thu hồi session qua trigger.
- revoke_session(sha256_hex, portal) lặp lại an toàn, không thay revoked_at đã có. Backend hash raw token trước khi gọi DB; persisted token_hash có dạng portal:sha256_hex, nên token Customer không dùng được ở Staff kể cả identity có cả hai capabilities. Không lưu raw token.
- Backend role chưa có runtime LOGIN credential và hai app chưa kết nối DB. Khi thêm connection, dùng một login quyền hẹp được cấp role này, không dùng postgres/service-role key cho browser. Cookie HttpOnly/Secure/SameSite=Lax, CSRF, password policy/hashing và HTTP flow phải có test ở lát cắt tiếp theo; chưa được chứng minh bởi SQL tests này.

### Migration và kiểm chứng

Đã thêm Supabase CLI 2.122.0 làm dev dependency để tạo migration bằng CLI. Khi áp dụng qua MCP, server gán migration version; filename local đã được đồng bộ đúng version trả về, không sửa SQL đã áp dụng:

| Migration | Kết quả |
|---|---|
| 20261028045834_identity_session_foundation.sql | Applied: ba bảng, backend role, policies, functions và triggers |
| 20261028045954_identity_backend_role_access.sql | Applied: cho postgres chuyển sang role quyền hẹp để quản trị/kiểm chứng; không cấp membership cho browser roles |

supabase/tests/identity_session.sql đã được viết và chạy trước migration: fail với Identity migration is missing. Sau migration, test fixture expiry được sửa để giữ đúng giới hạn 24h khi mô phỏng ngày tạo cũ; kiểm thử bằng role backend phát hiện thiếu membership của postgres, được sửa bằng migration thứ hai. Bản test hiện tại pass trên PostgreSQL thật cho normalized/duplicate email, unverified user, portal isolation (cả dual-capability identity), idempotent issue/revoke, idle/absolute expiry và renewal cap, closed/inactive user, ba staff roles, suspension/reactivation, role change, immutable user ID và quyền browser/backend.

Toàn bộ fixture là synthetic và nằm trong transaction ROLLBACK. Sau test: users=0, staff_accounts=0, sessions=0. Security Advisor không có cảnh báo. Typecheck/build hai app pass; hai HTTP scaffold tests pass. Chưa kiểm thử concurrency qua nhiều connection đồng thời, chưa import seed, chưa có login UI hoặc provider calls. Nguồn docs/spec và data giữ nguyên.

Chạy lại test SQL qua MCP hoặc SQL Editor bằng toàn bộ file, không bỏ BEGIN/ROLLBACK. Lệnh CLI tương ứng (đã kiểm tra tham số qua --help; cần xác thực CLI riêng với quyền database_read/database_write):

```sh
npm exec -- supabase db query --linked --project-ref teuzimpjbapkmovepmlc --file supabase/tests/identity_session.sql
```

Kiểm thử SQL không nằm trong npm test và chưa chạy trên GitHub CI. npm test hiện chỉ kiểm tra hai production web scaffold. Không chạy test bằng credential runtime quyền hẹp vì phần setup fixture cần quyền quản trị.

## 14. Shared login/session HTTP slice — 2026-10-28

### Code và ranh giới bảo mật

- packages/auth là workspace dùng chung cho hai app. Server modules có guard server-only; client components không import password/DB helpers. Không thêm third-party identity provider.
- Scrypt dùng Node crypto với N=32768, r=8, p=3, salt ngẫu nhiên 16 bytes và output 64 bytes; cấu hình nằm trong các lựa chọn tối thiểu của [OWASP](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html). Password không trim; hash helper kiểm tra 12..128 Unicode code points. Unknown/legacy synthetic hash vẫn chạy cùng KDF trước khi trả false. Password không đi vào SQL, response hoặc logs.
- Browser nhận token ngẫu nhiên 32 bytes qua cookie __Host-weavelink_customer hoặc __Host-weavelink_staff, host-only/Path=/, HttpOnly, Secure, SameSite=Lax, Max-Age=86400. DB chỉ nhận SHA-256; absolute/idle expiry và revocation vẫn do DB kiểm tra. Duplicate/malformed session cookies bị từ chối.
- POST login/logout kiểm tra Origin chính xác từ STOREFRONT_ORIGIN/STAFF_ORIGIN, không lấy authority từ Host hoặc client role. Bounded JSON reader giới hạn thực tế 4096 bytes; invalid input trả 422, origin bị cấm trả 403. Response auth có Cache-Control no-store và request ID khi lỗi.
- GET /api/auth/session trả user_id/capability đã được server xác minh, không trả password hash/token. POST /api/auth/login chỉ cấp cookie sau khi transaction commit; unknown/bad-password/unverified/ineligible accounts trả cùng 401. POST /api/auth/logout revoke trước khi clear cookie; lỗi DB trả 503, không báo đã revoke thành công.
- Customer /login và Staff /staff/login có form riêng với labels/autocomplete/error announcements. Header mỗi portal có account-menu/sign-out action. Không thêm store navigation/registration/social login vào Staff.
- Redirect chỉ nhận các pathname allowlisted theo portal; không nhận URL ngoài, backslash hoặc query tùy ý. SystemAdmin dùng public Storefront root theo S08, từ origin cấu hình ở server chứ không từ client. Các destination /catalog và /admin/orders vẫn 404 đến khi owning slices được triển khai.

### DB transport và rate limit

- Driver pg 8.23.1 dùng pool nhỏ, TLS có verify certificate, query parameters và transaction có SET LOCAL ROLE weavelink_auth. Chỉ chấp nhận DATABASE_URL có username weavelink_web hoặc dạng pooler weavelink_web.project_ref; không dùng credential postgres. Lỗi được che khỏi HTTP response, không log connection string.
- Migration 20261028060522_login_request_limits.sql đã áp dụng. login_limits là technical backing store cho MFG-01 FR-005/US-2, không phải business entity mới: chỉ hash account/IP, window start và counter. RLS/privileges theo backend role; anonymous/browser roles không được truy cập.
- reserve_login_attempt khóa hai bucket theo thứ tự cố định và reserve trước KDF, ngăn nhiều worker vượt giới hạn. Năm lần không thành công trong 15 phút được xử lý; lần tiếp theo 429. Success release reservation của request đó, không xóa các failures trước. Account/IP buckets dùng chung giữa hai deployments.
- IP chỉ lấy từ x-vercel-forwarded-for khi VERCEL=1 theo [header contract của Vercel](https://vercel.com/docs/headers/request-headers); ngoài Vercel dùng bucket loopback chung để chạy local, không tin IP header tự gửi. Hosting khác/proxy khác cần review trước sử dụng thật.
- Shortcut đã ghi trong code: các key hash hết hạn vẫn lưu cho tới khi thêm scheduled cleanup với worker. SQL window logic vẫn reset đúng 15 phút; không có raw email/IP trong limiter table.
- Đã tạo role weavelink_web NOLOGIN, kế thừa role auth quyền hẹp. Chưa đặt password/kích hoạt LOGIN hoặc tạo tài khoản demo. Không có credential mới trong migration/repo.

### Cấu hình và phần cần người dùng

Hai app load root .env khi chạy local qua next.config.mjs; các biến môi trường do hosting/test cung cấp được ưu tiên. .env.example chỉ có tên biến và origin local. Local .env đã được bổ sung hai origin không nhạy cảm nếu chưa có, không sửa/in credential cũ. Vercel cần set origin đúng cho từng deployment/môi trường.

DATABASE_URL chưa tồn tại; cấu hình DB cũ không trỏ tới project đã xác nhận nên không dùng lại. DNS lookup cho db.teuzimpjbapkmovepmlc.supabase.co trả ENOTFOUND trên máy. Đã hỏi chủ dự án Host, Port và Database từ Connect → Session pooler, không hỏi password trong chat. Chờ thông tin này để cấu hình credential runtime quyền hẹp và kiểm chứng TLS/connection thật. Không dùng test double làm runtime fallback.

### Bằng chứng và phần chưa hoàn tất

- Security unit tests và SQL login-limit tests được viết trước, chạy red (module/migration missing), rồi pass sau implementation. HTTP contract regressions được mở rộng sau khi viết endpoints; không ghi nhận chúng là bằng chứng test-first trước implementation.
- npm run typecheck pass cho hai app và package auth. npm run build pass cho cả hai app; trên Windows sandbox phải chạy build ngoài sandbox để Turbopack tạo junction của pg. npm test: 10 pass, 0 fail.
- Bốn security tests kiểm tra hash/password/cookie/CSRF/redirect; bốn HTTP contract tests dùng mocked pg transport kiểm tra happy path, generic failures, rate denial, staff role, rollback/no cookie và logout; hai production-server tests kiểm tra hai form, portal routes, CSRF, 401/422/503 và clear-cookie logout khi không có session. Production tests cố tình xóa DATABASE_URL khỏi môi trường, không kết nối DB thật.
- SQL login_limits test pass trên Supabase với ROLLBACK: attempt 1–5, denial thứ sáu, account/IP isolation, success release và window expiry. Identity/session SQL suite tiếp tục được giữ độc lập. Security Advisor không có cảnh báo. Chưa có bằng chứng thực tế Node pg → Supabase hoặc browser login thành công.
- S05/S08 chưa được đánh dấu hoàn thành: registration, recovery/reset, resend verification và invitation entry vẫn chưa release nên chưa hiển thị link/control. Cần hoàn thiện các owning flows/outbox trước khi nghiệm thu toàn màn hình. Không có người dùng thử hoặc token thật được commit.

Thứ tự tiếp theo: nhận pooler metadata → cấu hình/kiểm chứng restricted runtime login → provision synthetic demo identities từ data (không sửa data) → test sign-in/session/logout thật trên hai portal → registration/verification/recovery/outbox → catalog slice. Giữ tasks F06/F07 ở trạng thái chưa hoàn tất cho đến khi đủ bằng chứng.


## 15. Verified runtime pooler and real HTTP authentication — 2026-10-28

- Owner supplied Session pooler metadata: aws-0-ap-southeast-1.pooler.supabase.com:5432, database postgres. DNS resolves to IPv4 and TCP succeeds. The direct db host has only an AAAA record; this machine has no IPv6 route (WinError 10051), explaining the earlier failure.
- Operationally activated the already-migrated weavelink_web login without adding privileges or changing migration history. Generated a 256-bit random runtime password locally, stored it only in ignored .env, and supplied a SCRAM-SHA-256 verifier to the administrative connection. No postgres password was requested or used by the apps. Pooled username is weavelink_web.teuzimpjbapkmovepmlc. New environments must provision their own credential; migrations intentionally contain none.
- First Node connection rejected the certificate with SELF_SIGNED_CERT_IN_CHAIN. Added the public Supabase Root 2021 CA to the shared pg configuration; rejectUnauthorized remains true, so certificate chain and hostname checks stay enabled. Public source: https://supabase-downloads.s3-ap-southeast-1.amazonaws.com/prod/ssl/prod-ca-2021.crt. SHA-256: 807025ad50d4ed219d2c9c7d299c004f824eb00cf7f65afef607d07b72e6cafa. Checked CA flag, self-signature, fingerprint and validity (expires April 2031); review the bundle when Supabase rotates its CA. No download is required at runtime.
- Verified actual Node socket authorized=true and TLSv1.3; database reports session_user=weavelink_web and current_user=weavelink_auth inside the shared transaction. pg_stat_ssl describes the pooler-to-database leg, so its missing row was not used as client TLS evidence. This check does not establish encryption on that internal leg or change project SSL enforcement settings.
- Provisioned only two existing synthetic seed User records: demo.user07@example.invalid (Customer) and demo.user01@example.invalid (SalesAdmin), plus the latter's existing StaffAccount. IDs, profile fields, capabilities, roles and timestamps are preserved; only the nonfunctional synthetic password placeholders were replaced with runtime scrypt hashes in the database. Generated passwords live only in local .env as DEMO_CUSTOMER_PASSWORD and DEMO_STAFF_PASSWORD. No data/ files changed; this is not a full seed import.
- Added explicit npm run test:auth:live for running local apps. It sends no credentials to non-loopback origins, keeps raw cookies in memory, checks successful login/session capability on both portals, rejects replay under the other portal cookie, verifies revoked tokens return 401, and repeats logout safely. Finally it revokes any issued session. The check writes development sessions/limiter records, so it is separate from npm test and CI; it requires provisioned synthetic accounts and running apps.
- Regression assertions for CA presence and rejectUnauthorized=true were added to the mocked DB transport tests and observed failing before the TLS fix; all four then passed. npm run typecheck, npm run build and npm test passed (10 tests). Real production HTTP checks passed for Customer and SalesAdmin; both rollback-only SQL suites passed again. Security Advisor returned no findings. Database after checks: users=2, staff_accounts=1, active_sessions=0; revoked sessions and hashed limiter rows remain intentionally.

F06/F07 remain incomplete: browser cookie handling, concurrent real login requests, Sales/SystemAdmin real sign-in, registration/verification/resend/recovery, durable outbox and full seed/catalog import are not verified or implemented by this slice. The next slice is registration/verification and outbox, followed by recovery/reset, then catalog. Separate Vercel deployments still need staging configuration and verification.


## 16. Customer verification and outbox foundation — 2026-10-28

### Source and owner decisions

MFG-01 US-1/US-2, FR-002/003, BR-001/002/003/005/006 and S04/S05 govern this slice; data/04-data-model.md defines OneTimeToken and OutboxEvent. The owner resolved the otherwise unspecified resend limit as three requests per account and per IP in one hour, and selected Resend for email delivery. The limit applies independently to either bucket; all accepted resend requests count, whether or not an account exists. No registration-rate policy was invented. The owner has not yet supplied a verified sending domain or Resend credential; n8n MCP lists no email provider credential. No existing n8n workflow was changed.

### Implemented and verified

- Applied migrations 20261028071308_verification_outbox_foundation, 20261028071514_customer_verification_operations and 20261028074856_verification_portal_constraint. New private RLS tables hold canonical one-time-token/outbox fields and technical hashed resend-limit buckets. Browser roles and service_role have no access. Backend has scoped inserts/updates, cannot modify password hashes or staff, and cannot update outbox delivery state. No new security-definer functions were introduced.
- register_customer creates one pending Customer, token hash and verification outbox event in one transaction; duplicate normalized email does nothing. queue_email_verification locks the user before replacing the prior unconsumed token, and stores only the token UUID in its event payload. confirm_email_verification checks Customer purpose/portal, expiry and consumption under the same lock order, consumes once, and bumps the user version. User-provided staff role has no authority.
- Verification token material is generated with HMAC-SHA-256 over a random UUID and purpose/portal using a 256-bit local AUTH_TOKEN_DERIVATION_KEY. Only SHA-256(token) is persisted in one_time_tokens; outbox holds only token_id. A later delivery worker can reconstruct the token after commit without storing plaintext token in the database. The random key is held only in ignored .env. Keep the same key available to the worker until queued events are handled; rotating it makes unsent links unreconstructable and needs a resend/recovery procedure.
- Shared server handlers validate name/email/password/confirmation, normalize email, derive/hash tokens, enforce exact Origin, bounded JSON and generic success/error shapes. Resend applies the owner-approved account/IP limit. These handlers are deliberately not exported as app routes yet, and no registration screen is released: an outbox without a delivery worker cannot deliver verification.
- SQL tests verification_outbox.sql and customer_verification.sql were written and observed red before migrations, then passed. An additional test exposed PostgreSQL CHECK accepting NULL portal; the separate third migration fixed it and the test passed. Coverage includes private privileges/RLS, no staff escalation, duplicate registration, secret-free events, atomic rollback, 24-hour expiry, resend replacement, replay, deduplication and account/IP limits. Existing SQL suites still pass; Security Advisor lints empty.
- Registration HTTP contract tests and validation/token tests were written and observed red before implementation, then passed. npm run typecheck, npm run build and npm test pass (16 tests). A real restricted pooler transaction exercised registration, event contents and verification/replay, then rolled back. Existing real Customer and SalesAdmin login checks still pass. Final DB counts: two existing synthetic users, one staff account, zero one-time tokens, zero outbox events and zero active sessions.

### Release work remaining

Implement a durable worker with retry/backoff, concurrency-safe claiming and stale-token checks; configure least-privilege Resend credentials and verified sender; ensure verification links use a safe URL and don't log secrets. Implement request-level idempotency for resend and its UI retries. Build S04, resend action on S05, and verification screen/routes; verify real HTTP/browser behavior, delivery failures/retries and concurrent token use before release. The present handler methods are not proof of complete registration or email delivery. Registration request rate limiting remains unspecified in the baseline and requires clarification before it is added; the approved 3/hour policy above is for resend only. Then implement recovery/reset/outbox and catalog.


## 17. Catalog foundation; email temporarily deferred — 2026-10-28

Owner chose to defer Resend setup and email-related work and proceed with other modules. The previous registration/verification code remains unreleased; this is a sequencing change, not a reduction of the full-system scope. Return to Resend, worker/UI and recovery after catalog work.

Sources: MFG-04 US-1, FR-001/002, BR-001/002/006/009; S14/S15; data/04-data-model.md catalog entities. Applied 20261028075613_catalog_identity_foundation.sql to the development project. It creates private products and product_versions with canonical fields, unique SKU and product/version identity, numeric bounds, and a separate NOLOGIN weavelink_catalog role. Its RLS read policies permit only Published products and their current version. Authenticated/anon/service_role have no direct access; weavelink_catalog has SELECT only. The catalog role is granted to the existing restricted runtime principal and postgres for tests, but no app endpoint uses it yet.

The catalog SQL test was written and failed before migration, then passed: duplicate SKU, negative price, exclusion of Draft/Hidden and noncurrent versions, and immediate hiding through the separate read role. Fixtures rolled back; live product and version tables remain empty. Security Advisor reports no warnings. Pagination/category/sort input validation and tests were written red first, then passed: page>=1, default page size 20, maximum 100, explicit sort allowlist, supplied category validated against caller's allowlist, invalid/duplicate/unknown input rejected. This is an internal helper; no catalog HTTP endpoint or screen has been released.

Typecheck and both builds passed; npm test passed 18/18 after rerunning sequentially. The first concurrent build/test run caused a production test ECONNRESET when build replaced its output; do not run those checks at the same time. Existing tests otherwise remain unchanged. Current baseline specs and data are untouched.

Remaining F08: complete sizes/colors/materials/options/pricing/images and safe asset retrieval, publication completeness/terminal lifecycle and immutable version enforcement, canonical seed import, catalog list/detail endpoints, accessibility and both UI screens, plus concurrency/integration tests. Seed image references are synthetic storage keys, not image files; do not expose them as real images without a safe asset source. Public catalog remains 404 and no seed product has been inserted. Search/AI and staff administration remain separate full-system slices.


## 18. Catalog options and seed compatibility — 2026-10-28

### Sources and user direction

MFG-04 FR-001/002 and BR-002/003/004/008/009; S14/S15; data/04-data-model.md and synthetic seed CSVs. The owner elected to use clearly labelled synthetic illustration images while the project lacks real product files. Email/Resend continues to be deferred.

### Implemented

- Applied 20261028080332_catalog_options.sql: private assets, material profiles, print methods, sizes, colours, materials, tiers, product options, print areas and image associations, with foreign keys, nonnegative prices, unique option labels and FK indexes. The catalog read role can only see options for a currently Published version; asset metadata additionally requires Dony ownership, Safe scan status, supported image MIME, max size and a visible association. Browser API roles have no direct table access. Images in the current-version association still require an explicit join to the RLS-protected assets table before use.
- Added a repeatable-read catalog connection using the same restricted runtime pool and TLS configuration, setting the catalog role only for the catalog transaction. Internal list query validates supplied page/sort/category, counts separately so an empty page retains the correct total, parameterizes filters and uses deterministic ordering. Internal detail query requires a UUID, current Published status, RLS-filtered options and safe asset joins; prices are converted to safe nonnegative integer VND. These functions are not public routes yet. Category validation currently derives choices from visible products; decide how to support an approved category that temporarily has no Published products before release.
- Generated three fictional garment illustrations for the Published seed product versions under apps/storefront/demo-assets. Images were copied into the workspace; PNG signature, dimensions, 10 MiB limit and decoder integrity were checked. They are demo images, not verified real product photographs. They have not been uploaded or connected to asset metadata; any eventual UI must label them as illustrations.
- Added tools/check_catalog_seed.py: reads, validates and converts the source CSVs into SQL ending in ROLLBACK, not an importer. It checks selected required Published fields, asset metadata, sizes, colours, materials, images and 1–10 nonoverlapping price tiers starting at 1. Run generated SQL as administrator against an empty test/development catalog. The test shows three visible Published products, six visible image metadata references, six materials and nine tiers; all test data rolls back. Asset metadata marked Safe in the seed is synthetic and is not evidence of uploaded image bytes.

### Evidence and remaining work

catalog_options.sql and catalog-query.test.mjs were written red first, then pass. Tests verify hidden/current version boundaries, safe metadata joins, nonnegative tier prices, restricted role, paginated totals, rejected unknown categories, malformed/missing detail and integer VND. The full npm suite passed 22/22 after build; typecheck and builds passed; catalog foundation/options and identity SQL suites passed; Security Advisor reports no findings. A real restricted Node connection queried the empty development catalog successfully. Mocked query tests do not demonstrate populated real application HTTP behavior.

No product or asset seed rows were committed, and /catalog remains 404. Connect the generated images to a secure delivery mechanism, implement the seed importer, product publication completeness/lifecycle, version immutability, tier overlap/max-count enforcement at mutation time, full filter/search, APIs and UI before releasing catalog. Product metadata contains potentially incomplete Drafts; no untrusted code has write access. Avoid marking demo assets Safe without validating actual image bytes. Return to email and recovery later.


## 19. Demo catalog, registration delivery foundation and deployment handoff — 2026-10-28

This section supersedes the status statements in sections 16–18. The owner approved 10 registration requests per IP per hour and asked to push the current work to GitHub branch `dev` for self-managed Vercel deployment.

- Development database: eleven migrations applied; six synthetic products including three Published. Three generated illustrations were validated, are labelled demo, and are served from the storefront project through a restricted image route. Published catalog list/detail routes and screens work locally against the development database. Staff catalog administration, lifecycle enforcement, full search and filters, and Storage remain incomplete.
- Registration and verification screens/routes are present. The worker claims outbox entries with leases, retries delivery and uses Resend idempotency; SQL and mocked worker tests pass. Resend's simulator accepted a test request. No n8n schedule invokes the worker yet, and the test sender cannot deliver to arbitrary users; a verified sender domain is required. Therefore registration is not ready for a real-user release. Recovery and staff account management remain incomplete.
- Both Vercel projects were created with separate app roots; preview builds succeeded. The Staff preview has no database credential. Protected preview runtime checks were not completed. The owner will connect the `dev` branch, configure environment variables and deploy. Use `npm ci --prefix ../.. --include=dev` if overriding installation. Never commit environment secrets.
- Verification: `npm run typecheck`, both production builds, and 29 npm tests passed. SQL worker and registration limit tests passed against the development database. Local catalog HTTP and browser checks succeeded; remote deployment and actual end-user email delivery were not verified.

Next: configure a verified Resend sender and an authenticated n8n schedule, test end-to-end delivery and recovery, then continue staff catalog management and remaining modules.


## 20. S14 catalog visual alignment — 2026-10-28

Sources: S14 written requirements and S14-01 mockup, with MVP priorities from the PRD. The owner requested a visual foundation close to the screens before team testing. Updated the storefront header and catalog to the reference's navy/yellow palette, breadcrumb, filter panel and product grid while retaining real Published data, demo labels, category/sort, pagination and detail navigation. Unsupported search, size/colour filters and AI actions are not presented as functional; these remain required future work. Tested typecheck, both builds, 29 npm tests, and the local desktop browser with three Published demo products. Responsive CSS was added but narrow viewport has not been visually verified.


## 21. S15 product detail visual alignment — 2026-10-28

Sources: S15 written specification and S15-01 reference; PRD release priorities. Align detail page with the storefront palette and S15 structure using current Published product data. Preserve the validated back-to-catalog context, safe demo image, price and existing options; present quantity tiers in an accessible table. The design workspace, AI comparison and other unreleased actions remain pending.


## 22. Catalog basic search and filters — 2026-10-28

Sources: MFG-04 F-PROD-003, BR-009/010 and S14/S15, with MVP priority from docs/prd.md. Added bounded literal case-insensitive basic name/SKU/category search plus allowlisted category, size and color constraints applied to both counts and paginated Published results. Controls retain query/filter state through detail and back. The allowlists currently come from visible published data; a valid option with no visible products is therefore rejected. Product Finder F-PROD-012 is not enabled: diacritic folding, token matching, synonyms, ranking, suggestions and performance verification remain open, as do price/material filters, AI and staff catalog management. The basic search does not claim those advanced semantics.

Evidence: tests written for invalid input and SQL parameterization, typecheck, builds and 31 npm tests passed; local development Supabase HTTP checks covered all three published products, combined search/size/color, no result and invalid values. Local browser confirmed the matching product and filter context.


## 23. Staff catalog read slice — pending access approval

Sources: MFG-04 F-PROD-004 and S16, PRD release priority. Prepared a SalesAdmin-only, server-checked read endpoint and a read-only S16 screen with search, status, pagination and current-version data; no create/edit/publish/archive actions are claimed. The development database migration to allow the restricted runtime to assume a read-only role was rejected by automatic approval review because the exact privilege change and recipients were not explicitly approved. The proposed SQL and risk are recorded in docs/build/catalog-admin-access-proposal.md. Do not deploy this slice or bypass the rejection; request explicit approval, then independently verify SQL grants/RLS and real Staff sessions before release.


## 24. Staff catalog read approved and verified — 2026-10-28

The owner explicitly approved role and grants proposed in section 23. Applied `20261028094904_catalog_admin_read` to the development Supabase project. Rollback-only tests verified Draft visibility for the read-only admin role, exclusion from the public catalog role, current-version filtering and absence of writes; security advisor reported no findings. An actual local SalesAdmin sign-in read six products, including Draft, while an unauthenticated request returned 401; the synthetic demo account already existed and its password remains in ignored local `.env`. The S16 list is read-only: creation, editing, publication and archival remain separate work. Cross-portal and live Vercel runtime verification remain open.


## 25. Staff product list navigation — 2026-10-28

The Staff home checks its server-side session before displaying the product management link; it is shown only to SalesAdmin. The S08 default role landing remains unchanged because the specification directs Sales and Sales Admin to S36. Staff catalog creation, editing and publication remain unimplemented.


## 26. Staff S08/S16 visual alignment and acceptance gate — 2026-10-28

The owner requires each finished output to meet all three criteria in the acceptance gate above. S08/S16 visual alignment is in progress: internal Dony staff branding, responsive login card, staff catalog sidebar, status tabs and real capacity/MOQ fields. The current S16 search, status filter, pagination and protected read endpoint are operational. S16 create/edit/publish/archive/design rules and S08 password recovery are not implemented, so neither screen is accepted as complete under the new gate. Unsupported controls and routes are not presented as working.

Verification: typecheck and both builds succeeded; 34 automated tests passed. Local browser visually reviewed S08. A real local SalesAdmin session against Supabase confirmed the S16 page, six products, Draft filtering and name/SKU search. Staff S16 visual review at 360px and authenticated remote runtime checks remain open.


## 27. S16 layout refinement — 2026-10-28

Owner reviewed the live interface and requested improvements. Compared S16 with its reference: removed duplicate header/side branding on desktop, separated account bar from navigation, made the sidebar continuous and removed duplicate status dropdown while preserving working status tabs and search. Added clearer product identity rows and responsive compact navigation. Existing read-only scope remains; S16 create/edit/publish/archive and other unsupported controls are not complete. Both builds, 34 npm tests and live local SalesAdmin combined search/status checks passed.


## 28. MFG-04 completion plan and handoff — 2026-10-28

### Objective and source authority

Complete all MFG-04 requirements, not only MVP: `docs/spec/specs/spec-MFG-04.md` US-1–US-10, F-PROD-001–014 / FR-001–025, BR-001–017, SC-001–007, linked S01–S03 and S14–S19 screens and images, `docs/prd.md`, and the relevant models/seed under `data/`. Written rules override illustrative mockup data. Review current code and migrations before changing them; approved baseline files under `docs/spec/` and `data/` are not to be edited absent an exact current user request. Cross-module references (MFG-05/06/10/11) are contracts, not permission to claim those modules complete. No root `specs/` folder.

### Active implementation evidence (continuation)

- Owner explicitly approved `20261028154530_catalog_management.sql` after automatic review blocked the exact privilege configuration. Applied to the confirmed development project; rollback SQL verifies immutable snapshots, invalid transitions, incomplete publication rejection and role isolation. Existing six products and snapshots retained. Staff backend and S17–S19 are being connected; not yet accepted under the three-condition gate.
- Search plan: request-local in-application index over a single repeatable-read snapshot of current Published rows; no asynchronous cache or stale eligibility window. Server-owned repository configuration versions synonyms and static popularity. No query/view telemetry. Measure SC-006 separately; local algorithm tests cannot prove staging p95.
- AI workflow draft created through connected n8n MCP: `2T2wMpJK4Oshx7ks`, https://group-2-new.app.n8n.cloud/workflow/2T2wMpJK4Oshx7ks. SDK/node configuration validated. Uses Gateway credits, existing-instance model `gpt-5.4-mini`, 14-second provider timeout, zero retries, no database tools. Workflow timeout 15 seconds; success/error/manual prompt retention disabled. Local portable JSON and SDK source in `integrations/n8n/`. No workflow execution or provider test authorized or performed. Inbound header credential and backend runtime configuration still required; draft is inactive.

### Current state (verify again before implementation)

Historical starting state below; section 29 supersedes it with implementation and verification evidence.

- Branch `dev` at handoff; two Next.js apps are deployed separately to Vercel Preview, with a shared Supabase development database. User confirmed Staff sign-in works. Production and Preview may currently share development data; avoid deleting or replacing existing real records. `.env` is ignored and contains the local synthetic demo credentials. Never print or commit secrets.
- Storefront S14/S15: Published-only read, safe demo illustrations, category/size/color, simple literal search, pagination and detail. Basic search is not Product Finder; allowlists currently depend on visible products. Some UI and spec functionality, responsive and integration evidence remain incomplete.
- Staff S16: SalesAdmin session-gated read-only product list/search/status/page with database role `weavelink_catalog_admin`; approved migration `20261028094904_catalog_admin_read` is applied. S17–S19, CRUD, publication rules and mutations are not implemented.
- Actual demo illustration bytes are locally packaged, not a full upload/Storage workflow. Existing accepted snapshots and identity data must be preserved. S01–S03 and linked design/order flows need a fresh gap assessment; don't assume existing placeholder routes satisfy requirements.
- Most recent full check for the S16 layout passed both production builds, 34 npm tests and a local real Staff combined filter/search request. S16 mobile and authenticated Vercel visual inspection are still outstanding. Confirm the exact current status and deployment before reporting a later run.

### Dependency-ordered implementation slices

1. **Coverage and technical decisions.** Produce a compact FR/BR/screen/evidence checklist in this plan, identify exact gaps and dependencies, inspect DB/RLS, existing contracts and seed. Choose and record the physical search approach, versioned synonym/popularity storage, validated image storage and AI integration contract using existing spec and available infrastructure. Ask only genuinely blocking product/provider questions; do not silently invent requirements.
2. **Staff catalog writes, S16–S19.** Implement authenticated SalesAdmin creation and editing, idempotency/unique SKU, integer VND and tier/option/capacity validation, optimistic expected-version conflict and immutable versions/snapshots. Implement lifecycle transitions and publication checks from BR-003–006, including confirmation, safe archive, allowed hard delete and prevention of historical data loss. Recheck live session/authorization at the server, use least privilege, concurrency-safe transactions, migrations and rollback-only database tests. Do not introduce buttons pointing to unimplemented routes.
3. **Assets and public catalog.** Implement the specified safe image upload/validation, private Storage integration and appropriate read delivery, no unchecked file marked safe. Complete S14/S15 filter/price-range behavior and S01–S03 as required by MFG-04; cross-check persisted product state, nonpublic 404, prices/tiers and context restoration. Keep sample illustrations clearly identified and only use real configured contacts.
4. **Product Finder F-PROD-012.** Implement sections 5.3–5.4: diacritic normalization, all-token AND, partial/joined words, one-edit threshold and known-word exception, versioned one-level synonyms/popularity, ranking and hard filters. Implement featured/suggestions, no-match/alternatives, keyboard behavior, 250 ms debounce, stale-response protection, 4/10 limits and matching full-result rules. Maintain current Published/version visibility; test full keyword suite and invalid inputs, then measure SC-006 on documented staging data/load.
5. **AI Compare/advisory F-PROD-013/014.** Implement S14/S15 same-branch selection and pinned anchor, revalidate Published status server-side, guest view and login-gated follow-ups, safe context return, 4/8 candidate limits, five-exchange window, print/material grounding, fixed fallback, failures/retries and no invented product claims. Verify actual provider/n8n workflow and credentials when available; if access or provider choice is missing, build/test the independent contracts and report precisely what is blocked, never claim mocks prove real delivery.
6. **Full verification and handoff.** Check all FR/BR/scenarios against code/evidence, test unauthorized/other portal, visibility/lifecycle, stale versions, idempotency and concurrency, data/Storage boundaries, retry/error states and provider failures. Run typecheck, sequential production builds and tests; run DB SQL/security advisors, real integration tests using disposable fixtures with rollback/cleanup consistent with project rules. Visually inspect S01–S03/S14–S19 at desktop and 360px against mockups, including keyboard/focus. Validate both Vercel Preview roots/domains, origins and cross-portal flows. Record results and remaining gaps; do not mark complete until all three owner acceptance conditions and SC-001–007 are evidenced.

### Operating instructions for the next chat

Read AGENTS.md first, then this section, the acceptance gate above, PRD, MFG-04 spec and relevant screens/data. Use the ponytail skill; use the Supabase/Postgres skills for every relevant database task. Existing `apps/storefront/AGENTS.md` is generated and untracked: read applicable nested instructions and preserve the file; do not add or remove unrelated files. Work in the existing `dev` checkout unless needed otherwise, preserve local changes, and update this plan/build log per slice. Do not commit credentials or deploy unverified functionality. The owner previously authorized using `dev` for Vercel previews; any approval system or specific credential/database permission still applies. If an automatic approval review rejects an operation, do not circumvent it; complete independent work, explain the reason and obtain the required explicit approval. Report actual completion versus incomplete provider/test evidence; no assumptions that one prompt guarantees a single uninterrupted run.

## 29. MFG-04 implementation and acceptance audit — 2026-10-29

**Overall: implementation progressed across every planned slice; full MFG-04 acceptance is still open.** A passing unit test is not service delivery or visual acceptance. No screen is declared fully complete while any of the owner's three gates is unverified. Continue on `dev`; preserve existing snapshots and the generated untracked Storefront AGENTS file. Entry 24 in the build log records tests, migration decisions and every changed file.

### Implemented slices and design decisions

- Staff S16–S19 now use real SalesAdmin-authorized APIs: Draft create/edit, SKU uniqueness, idempotent retry, expected-version conflict, publish/hide/republish/archive, confirmed never-published Draft deletion, immutable version snapshots, price tiers, supported variants, print rules and capacity. S19 selects configured calibrated front/back 2D templates and validates the entire print rectangle against the selected surface; it does not assume every garment is 300×400 mm. The owner accepted this recommended approach. Twelve canonical template records were imported without editing `data/` or old product versions.
- Upload implements signed private Storage transfers, full Sharp decoding/MIME checks, 10 MiB/five-file limits, and Safe metadata only after image validation. Private image delivery rechecks current product eligibility. Existing accepted packaged illustrations stay labelled demo images. Real Storage delivery is pending configuration and integration checks.
- Public S01–S03/S14/S15 include Home/About/Contact, current Published product data, category/size/colour/material/price filters, sorting, tiers and variants. About's factory graphic is illustrative. Official company background/contact sources are linked in those pages; operational rules come from the spec. Design/customization entry routes belonging to MFG-05 are not exposed as working actions.
- Finder uses a request-local index built from one repeatable-read snapshot, current versions and eligibility. It applies hard constraints before ranking/counts/caps; no stale cache window. Versioned server-owned synonyms and static popularity are in `search-config.ts` (`2026-10-28.1`); no runtime search analytics. UI includes 250 ms debounce, stale response suppression, recent local searches, keyboard navigation, attributed match highlighting, featured 4/results 10 and honest no-match handling.
- Copilot includes same-branch 2–4 selection, S15 pinned anchor, safe login return context, advisory candidate extraction (default 4/cap 8), server-side Published rechecks, technical answers from saved product/material/print facts, fixed missing-data fallback and bounded session context. Five exchanges expire logically after 30 minutes; logout clears them. PostgreSQL cleanup runs every minute for expired text/leases. The operational AI budget defaults to zero, never exceeds 1000 attempted calls per endpoint and allows two concurrent calls. No n8n execution was requested or performed by this agent.
- n8n draft `2T2wMpJK4Oshx7ks` was created using connected MCP, validated without execution and remains inactive. Local portable JSON/SDK backup and setup instructions live under `integrations/n8n/`. Model output references are validated; semantic truth of generated prose still requires provider evaluation.

### Requirement-by-requirement evidence

Evidence labels: **Unit** = final 55-test suite; **SQL** = eight rollback SQL suites; **Live** = real development DB rollback/concurrency scripts; **HTTP** = production-build local apps against real development data; **UI** = browser observation. These labels cover the stated part only, not the three-gate acceptance of an entire feature.

| Requirement | Implementation / observed evidence | Remaining acceptance work |
|---|---|---|
| FR-001 | Current Published grid, pagination, allowlisted sort, S01–S03 navigation; Unit, SQL, HTTP, desktop/360px S14 UI | Full page/device review and updated Preview deployment |
| FR-002 | Canonical UUID/detail, options and Safe imagery; nonpublic 404; Unit, SQL, Live, HTTP, desktop S15 UI | Full mobile detail and cloud-image review; MFG-05 entry dependency |
| FR-003 | Bounded keyword/material/price/category/size/colour filters; invalid 422; Unit, HTTP | Staging load evidence |
| FR-004 | Staff page/API real session and SalesAdmin checks; Unit, SQL, HTTP | 360px Staff visual review |
| FR-005 | S17 real form, configured choices and upload constraints; Unit, HTTP route | 360px visual and live upload checks |
| FR-006 | Atomic validated Draft, retry ledger and unique SKU; Unit, SQL, Live, HTTP | Authenticated form interaction |
| FR-007 | Authorized current edit model; Unit, HTTP | 360px S18 visual review |
| FR-008 | Atomic immutable version append, stale 409; Unit, SQL, Live, HTTP | MFG-06 checkout lazy quote invalidation integration |
| FR-009 | Explicit archive confirmation UI/server contract; Unit, Live | Authenticated confirmation/impact visual review |
| FR-010 | Terminal soft archive; confirmed never-published Draft deletion and retry; SQL, Live, concurrency | Downstream order/history integration when those modules exist |
| FR-011 | Explicit valid states; immediate public visibility; SQL, Live | Authenticated lifecycle UI walkthrough |
| FR-012 | Weighted normalization/partial/joined/single-edit matcher; Unit keyword suite | Full catalogue-scale agreed keyword verification |
| FR-013 | Featured at most four, stored attributes/static popularity; Unit, desktop UI | Broader dataset |
| FR-014 | At most ten ranked suggestions plus uncapped total; Unit, desktop UI | Load and response-to-panel measurements |
| FR-015 | Stored/synonym-derived reasons/highlights; Unit; `somi trang` UI highlights Sơ mi/White | Broader multilingual catalogue review |
| FR-016 | One allowlisted category scope, invalid 422 without broadening; Unit, HTTP | Staging verification |
| FR-017 | Current version/visibility in request-local snapshot; Live publish/hide/republish/archive Finder checks | Staging concurrency/load |
| FR-018 | Selection, facts table, n8n comparison contract and verdict path; Unit; S14/S15 selection UI | Real generated comparison/pros-cons/verdict, provider setup and explicit trial request |
| FR-019 | Cross-branch checkbox disabled; backend revalidation; Unit | Real two-branch browser dataset |
| FR-020 | Guest read-only comparison; questions require Customer; safe context return; Unit, Live, HTTP | Generated guest output and full login-return browser path |
| FR-021 | Advisory without selection; intent candidates 4/default, 8/max; Unit/API guards | Real provider advisory output and semantic evaluation |
| FR-022 | Deterministic selected-material technical facts; Unit, real DB follow-ups | Complete UI/provider-linked walkthrough |
| FR-023 | Saved print compatibility/multicolour/detail facts and supported replacements; Unit, Live | Missing compatibility data returns fallback; broader approved facts/provider evaluation |
| FR-024 | Saved MOQ/per-order ceiling for quantities, timing fallback; Unit | Real advisory feasibility walkthrough; no scheduling claim |
| FR-025 | Allowlisted facts, strict response/evidence schema, current-version recheck, exact fallback; Unit | Generated prose semantic grounding evaluation; references alone are insufficient |
| BR-001 | Single Dony catalogue, UUID route, unique SKU; SQL, Live | No separate reseller catalogue introduced |
| BR-002 | Integer VND, MOQ 10..capacity, capacity <=10000; Unit, SQL | Form walkthrough |
| BR-003 | App and deferred DB publication completeness guard; SQL, Live | Real Safe upload/publish |
| BR-004 | Actual decoding, MIME, 10 MiB and max five; Unit, SQL | Storage end-to-end test |
| BR-005 | Explicit lifecycle/terminal archive/allowed Draft deletion; SQL, Live | Authenticated visual confirmation |
| BR-006 | Versioned immutable product/rule snapshots; SQL, Live | Actual unsubmitted quote invalidation/submitted order snapshot integration in MFG-06 |
| BR-007 | S19 supported rules, surcharges, capacity and calibrated SVG 2D surface preview; Unit, SQL, HTTP | Authenticated desktop/360px S19 visual interaction |
| BR-008 | Validated nonoverlapping aggregate-quantity tiers and per-garment surcharge model; Unit, SQL | Actual mixed-size quote calculation/checkout integration in MFG-05/06 |
| BR-009 | Current Published eligibility; Unit, SQL, Live | Staging load |
| BR-010 | Hard constraints before ranking/counts/limits; Unit, HTTP | Staging dataset |
| BR-011 | Versioned server-owned synonym config and keyword regression suite | Run suite on every future synonym edit |
| BR-012 | Current `product_version` accompanies results; no persistent stale index | Staging load |
| BR-013 | Finder wording comes from stored data/config only; Unit, UI | Broader keyword review |
| BR-014 | Copilot only reads current Published products; Unit, Live | Provider-linked visibility race evaluation |
| BR-015 | Same-branch max-four validation; Unit | Two-branch UI dataset |
| BR-016 | Colour variants stay on one Product; no colour surcharge; schema/model/Unit | Full quote integration |
| BR-017 | Latest five exchanges/session, TTL/logout, SQL; real context write/logout Live | Generated multi-turn conversation after explicit trial request |
| SC-001 | Published-only reads and empty/error states; Unit, SQL, Live, HTTP | Complete public UI/device review |
| SC-002 | Retry/concurrent identical create and stale edit, lifecycle/version/capacity tests; Unit, SQL, Live | Authenticated UI walkthrough |
| SC-003 | Role isolation and fail-closed asset validation; Unit, SQL, HTTP; F-PROD-001–014 mapped above | Actual Storage delivery and full UI gates |
| SC-004 | Nine controlled keyword cases pass first place on five synthetic test products; real `somi trang` HTTP/UI works | Agreed full dataset first-five report; unit fixture results are not catalogue-scale evidence |
| SC-005 | Hidden/Draft/Archived suppressed, invalid filters rejected; Unit, SQL, Live | Full-SKU security/load checks on staged catalogue |
| SC-006 | Read-only 1000-request/20-concurrency runner prepared in `tools/check_finder_staging.mjs` | Not run: 50 Published staging fixtures, approved deployment/origin, end-to-end p95 <500 ms, response-to-panel p95 and controlled zero-result share |
| SC-007 | Scope/auth/evidence/fallback/context contracts tested independently; no workflow executions | n8n credential/activation, explicit owner test request and full provider/browser evaluation |

### Three-gate screen status

| Screens | Written/mockup coverage | Desktop/mobile consistency | Actual connections | Acceptance |
|---|---|---|---|---|
| S01–S03 | Public pages implemented with real company sources and no contact form | Desktop About inspected; full phone/page review still open | Home real DB; About/Contact read-only | Open |
| S14 Finder/catalog | Filters, suggestions, reasons, selection implemented | Desktop query/keyboard and actual Chrome Responsive 360px catalogue/selection inspected; toolbar wrap issue fixed | Real DB + HTTP verified | Open: staging/complete visual evidence |
| S15 detail | Current detail/tiers/options, pinned compare implemented | Desktop detail/pinning observed; full phone review open | Real DB verified; MFG-05 routes unavailable | Open |
| S16–S19 | Real list/editor/lifecycle/rules/templates implemented | Owner signed in; desktop S17/S18 screenshots and S19 calibrated model observed; full S19 preview/phone review open | API/DB/HTTP verified; upload configuration pending | Open |
| Compare/advisory overlays | Selection, table, chat guards, evidence/fallback contract implemented | Selection observed desktop/360px; generated-output layouts not verified | n8n draft exists, real execution deliberately withheld | Open |

### Remaining work, in dependency order

1. Owner configures ignored backend secrets and n8n Header Auth outside chat as agreed. See `integrations/n8n/README.md`. Restart apps after configuration. Keep budget zero and workflow inactive until the owner explicitly requests an AI trial. Then evaluate one bounded end-to-end comparison/advisory run before any broader testing; do not spend trial executions automatically.
2. Verify Storage transfers and real image publication/delivery. Preserve existing Safe snapshots; validate replacement image bytes before marking them Safe. Expand the public catalogue to the specified 20–25 products/two branches with approved synthetic content and safe assets; current preserved development data is six products/three Published, not that target.
3. Finish S16–S19 360px and full S19 preview visual checks; the owner has signed in and desktop S17/S18 screenshots plus the S19 calibrated model were reviewed. Finish remaining public pages/detail and keyboard/focus/error states. No full screen acceptance is inferred from HTTP HTML.
4. Integrate actual MFG-05 S20/S24 design entry and MFG-06 mixed-size quote/lazy version revalidation/submitted snapshots when those services exist; conditional MFG-10 production-flexibility settings remain a cross-module dependency. Do not add dead action links.
5. Prepare/review the concrete diff before any owner-approved push/deployment. Verify both Vercel roots/origins, populate an isolated 50-Published staging test dataset without replacing accepted development records, run SC-006 and real panel latency/zero-result-share checks. No staging benchmark or updated deployment has been claimed.

The full fresh empty-catalog seed import was not executed against the populated development database. The importer emits canonical explicit columns/templates and only reuses exact previously accepted validated Git-HEAD demo bytes as Safe; SQL rollback tests verify the admin-only bootstrap mechanism. A dedicated empty environment is still required to verify the complete bootstrap without risking accepted data.

## 30. Owner-authorized AI trial and service setup — 2026-10-29

The owner explicitly authorized trial executions while requesting completion of MFG-04, then requested detailed configuration guidance. This supersedes the earlier restriction on executing tests, but does not remove the 1000-account-execution constraint or authorize repeated unnecessary trials.

- Three direct MCP manual requests were sent to the existing workflow: 67 (output not retained, outcome unverified), 68 (model completed but exact evidence-key validation rejected `facts.tiers`/similar paths), 69 (success in approximately 8.3 seconds after prompt correction). The failed output also introduced an unsupported style/formality inference and made the last finite quantity tier appear unlimited; the prompt now explicitly prohibits both. The successful response used exact fact keys, finite bounds, MOQ/capacity and actual price differences. This sample is not proof of universal semantic correctness or authenticated application delivery.
- Portable JSON and SDK prompts are synchronized; SDK validation passed for all six nodes. Payload retention was temporarily enabled for synthetic-only inspection and restored to disabled after the trial. Workflow remains inactive pending Header Auth credential; no credential is available in the instance yet. Backend AI URL/secret, Storage URL/secret are still absent; AI budget is zero.
- Updated shared Storage transport to send new `sb_secret_...` keys through `apikey` without treating them as JWT Bearer tokens; legacy JWT compatibility is retained. Focused five checks passed (Storage and Copilot contract); workspace typecheck passed. No full suite/load repetition or further n8n trial was performed.
- Step-by-step owner instructions, including exact development URLs, Header Auth and bounded budget: `integrations/mfg04-setup.vi.md`. The owner asked to configure secrets outside chat; do not print/read them into evidence. Next: receive configuration-ready notice, build/restart test apps with new code/settings, then verify authenticated webhook and real image upload with minimal calls. All section 29 dataset, responsive, staging and cross-module acceptance gaps remain open until separately evidenced.

## 31. Connected services, expanded demo catalogue and current acceptance — 2026-10-29

This section supersedes earlier absent-credential, inactive-workflow and three-Published-product status. The owner configured the four Storage/AI provider values outside chat and set a five-attempt backend AI budget. Both review apps were restarted with these settings. No secret value was printed or added to tracked files.

### Completed integration evidence

- **Private images / FR-005, BR-003/004, SC-003:** Actual signed upload to the development `product-images` bucket, full image decoding/finalization, Draft creation, publication and Storefront delivery passed. Returned bytes matched the uploaded bytes; the unauthenticated public bucket path did not return the object. Hiding the product immediately returned 404 for both product and its image. The new integration-proof product `d2c93fec-4942-47f2-a5cf-6c513c4e9945` was archived afterward; its asset `cf3c092d-287f-4830-928a-726cc80126f2` remains linked to its audit snapshots. No original product was changed.
- **Connected AI / FR-018–025, SC-007:** Workflow `2T2wMpJK4Oshx7ks` is now published with Header Auth. One real comparison and one real Member advisory passed through application APIs and the authenticated production webhook. Advisory returned four supplied candidates. Guest advisory was denied with 401; a Member technical follow-up used saved per-material breathability values without a model call. A further explicit browser Generate action displayed a real comparison table/verdict at 360px, with tier prices/MOQ and guest login gating. This continuation used three application provider requests; with the three earlier direct MCP manual requests, six MFG-04 requests have been sent by the agent in total. No load test calls the AI endpoint.
- **Demo catalogue scale:** `tools/prepare_catalog_demo.mjs --apply` added 47 clearly synthetic Published products and six small code-generated 2D illustrations using the real Staff/Storage APIs. There are now **50 Published products across `Đồng phục` and `Đồ bảo hộ lao động`**. Uniform categories remain Thun/Polo/Sơ mi/Khoác; no gloves or masks were introduced. Material identities and technical profiles come from the configured canonical data; new prices/quantities are explicitly fictional classroom values. Existing calibrated templates are copied where configured; fixtures without a configured print template expose no print rules, so missing print evidence must use the fixed fallback. The reserved `DEMO-MFG04-` SKU namespace identifies these synthetic illustration fixtures in public image labels.
- **Preservation:** A real restricted-connection read confirmed all six original SKUs retain version 1, exactly one original snapshot each, and their original statuses (three Published, one Draft, one Hidden, one Archived). `DEMO-TEE-001` and all accepted original bytes/snapshots remain unchanged. `docs/spec/` and `data/` are unchanged.
- **Finder / SC-004/005:** The real 50-product HTTP suite passed all nine controlled inputs: `ao so mi`, `so mi`, `somi trang`, `aothun`, `polp`, `polo den`, full canonical tee SKU, `kaki`, `bh`. Expected original garment bases appear first for the first seven inputs; the workwear inputs return the protective branch in the first five. Controlled zero-result share is **0/9**. Full-SKU searches for the original Draft/Hidden/Archived return no products or suggestions; invalid scope is 422 and category/material hard constraints remain applied. The real suite caught the missing generic `ao` prefix for the stored name `Sơ mi công sở`; server-owned synonym release `2026-10-29.1` resolves this while preserving all-token AND. The regression test uses the actual stored name.
- **Public mobile:** S01–S03, S14 and S15 were inspected at actual `window.innerWidth === 360` without horizontal document overflow. S15 pinning and cross-branch disabled choices were observed; the real Copilot table has a labelled horizontal scroll region. The IAB viewport API dimensions require zoom calibration on this host; actual CSS width was measured instead of inferred from the requested override. Evidence: `docs/build/evidence/mfg04-catalog-360.jpg`.
- **Checks:** Eight targeted catalogue/search checks passed, followed by the three search checks after the discovered synonym fix. The final Storefront production rebuild passed; Staff's existing current production build served the real upload/create/publish paths. No full-suite repetition was needed for the data addition. Scripts make their own assertions and require explicit opt-in for provider requests or demo writes.

### Remaining gates

1. Authenticated S16–S19 responsive walkthrough completed on 2026-10-30 (details below). S19 still needs visual alignment with its mockup: the current calibrated surface/rectangle preview does not include the garment outline. Keep visual acceptance open until this is resolved; geometry responsiveness alone does not close it.
2. Deploy/review the current code and provider configuration on both Vercel Preview projects, then run SC-006's 1000 Finder requests at 20 concurrency and response-to-panel latency measurement against a documented staging origin. No Vercel CLI/link is configured in either local app and no current Preview URL is recorded; no push/deployment has been performed. The 50-product data prerequisite is now available, and the controlled zero-result share has been measured, but staging p95 is still unverified.
3. Verify the linked MFG-05 S20/S24 design entry, MFG-06 aggregate quote calculation/version revalidation/submitted snapshots and conditional MFG-10 settings when those modules are implemented. Their absence still prevents claiming full-system MFG-04 integration acceptance. Keep actions honest and do not add dead routes.

MFG-04's service configuration and actual image/AI delivery gates are now evidenced. Full acceptance remains open only for the gates explicitly listed above and any defects they uncover.


## 32. Authenticated Staff responsive review — 2026-10-30

- Used the owner's authenticated browser session. S16, S17, S18 and S19 loaded actual development data at measured CSS viewport width 360; the original tee remained Published, version 1. No product was saved or lifecycle changed, and no AI call was made.
- Found and fixed two intrinsic minimum-width issues in the shared Staff CSS: the main grid child expanded around S16's wide table, and long calibrated-template choices expanded S17–S19 labels. Set `min-width: 0` on those two existing selectors. After the fix, document width was 337 (excluding scrollbar) within the 360 viewport; S16's labelled table alone scrolls (304px client / 956px content).
- S17 fields, configured choices, publication actions and Cancel were inspected; S18 loaded original content/current version and publication checklist. S19 loaded eight original calibrated areas; changing the first width from 300 to 250 updated both its accessible label and SVG rectangle while retaining the 300×400 surface. Cancel restored `/admin/products?q=DEMO-TEE-001` without saving.
- Staff production build passed. The initial sandbox build could not create a dependency junction; the same build passed with the required filesystem access. No business logic or database change needed additional regression runs.
- Saved actual browser evidence: `docs/build/evidence/mfg04-staff-{list,create,edit,rules}-360.jpg`. The rules capture uses document coordinates because viewport screenshots on this host are blank after scrolling.
- **Visual gate remains open:** compared `S19-01-product-design-rules.png`; the current preview shows calibrated physical bounds but lacks the garment outline/composed preview in the mockup. Do not call S19 fully accepted. Staging performance/deployment and cross-module gates in section 31 remain unchanged.


## 33. S19 template imagery and calibrated preview — 2026-10-30

- Closed the specific missing-garment preview issue from section 32: each print-area card now shows the selected template's actual `base_asset_id` image, Front/Back and size, area dimensions/origin, and a dashed rectangle on its configured physical surface. The image and physical diagram are adjacent on desktop and stacked on phones. There is no invented mapping of millimetres onto pixels: the existing canonical templates provide surface dimensions but no pixel-to-garment projection. MFG-05's full design composition remains outside this module's scope.
- The existing SalesAdmin-only choices query now returns the stored template asset UUID. Existing authenticated image delivery provides its bytes; no extra permission, public bucket, migration, accepted image replacement or new product version was needed. Missing selected surfaces show a prompt instead of assuming a 300×400mm fallback.
- Six targeted product administration/input tests passed, including the new base-asset/dimensions contract check. Staff production build passed. A real development API read verified guest denial, both selected Front/Back PNG bytes, positive saved dimensions and the original tee still at version 1. The first image probe exposed a local launch-directory error; restarting from `apps/staff` restored the existing packaged demo path, and the recheck passed.
- Real authenticated desktop and measured 360px browser review confirmed all eight template images loaded. At 360px, the preview stacks to one column and document width is 337px within a 360px viewport. Unsaved first-area width 300→250 changed its label and SVG rectangle to 250 while the surface remained 300×400. Restored input and Cancel returned to the originating filtered list, with Published/version 1 unchanged. No Save or AI request occurred.
- Evidence: `docs/build/evidence/mfg04-template-desktop.jpg` and `docs/build/evidence/mfg04-template-360.jpg`. These supersede the older bare-rectangle preview evidence. The described responsive/template-image gap is resolved; full module/system acceptance still requires the remaining staging and linked-module evidence in section 31.
- **Deployment gate:** asked for the two current Vercel Preview URLs and explained Project → Deployments → Ready Preview → Visit. No local Vercel project link is present. The connected GitHub commit-status lookup returned 404, so it supplied no verified deployment origin. No push, deployment, load test, secret change or provider call was attempted.


## 34. Supplied Vercel Preview origins and access preflight — 2026-10-30

- Owner supplied Storefront: https://weavelink-storefront-1dgp9yxyt-ankhanh2305-2316s-projects.vercel.app and Staff: https://weavelink-staff-9qkiw0yon-ankhanh2305-2316s-projects.vercel.app. These are candidate staging origins; their deployed source revision/configuration is not yet verified.
- Read-only requests without credentials returned HTTP 302 from Storefront `/api/catalog?q=ao+so+mi` and Staff `/staff/login`, both redirecting to `https://vercel.com`. This is Deployment Protection, not an application 200/401 or evidence of a catalogue defect. The 1000-request load runner was not started; measuring the authentication redirect would not establish Finder performance.
- Automatic browser approval initially denied the redirect into the private Vercel origin. Owner then explicitly approved read-only access using their Vercel session; opening the supplied Storefront URL succeeded in reaching Vercel Login. This browser has no signed-in Vercel session, so the owner was asked to complete login directly. No credentials, cookies or redirect nonce were stored in the repository; no protection/permission/configuration changes or deployment were made.
- Pending: authenticated browser access to both applications, verify the current deployed MFG-04 revision and provider configuration, then the applicable staging UI/performance checks. A browser session alone does not authorize exporting its authentication cookies into a load tool; any required automated access must use an approved Vercel mechanism separately.


## 35. Authenticated Preview inspection and approved source handoff — 2026-10-30

- Owner completed Vercel Login. Both supplied Preview origins now open through the browser's Vercel session. Storefront API reports 50 Published products, but its response has only the older list/filter fields (no suggestions); the page has a basic searchbox and lacks the current Finder/Copilot controls. Real `ao so mi` returns zero matches. Staff `/api/admin/products/config` renders 404 rather than the current implementation's protected endpoint. These deployments do not contain the current MFG-04 work; do not use them for SC-006 acceptance.
- Evidence: `docs/build/evidence/mfg04-preview-old-search.jpg`. This confirms deployment freshness is the next issue, not a need to recreate demo data or repeat AI calls.
- Owner explicitly approved committing the prepared MFG-04 change set and pushing the existing `dev` branch to `origin` to obtain fresh Vercel builds. Preserve unrelated `apps/storefront/AGENTS.md`; exclude ignored secrets and leave baseline spec/data untouched. One final `npm test` passed **58/58**, including both production-app smoke checks. No extra provider execution.
- Pending after push: confirm Vercel build status/new URLs and deployed origins/provider configuration, then check current Staff/Storefront behavior and staging Finder performance. No performance claim is made from the old deployment.


## 36. Pushed source, Ready Previews and runtime configuration gaps — 2026-10-30

- Owner-approved commit `fb967d17765e51837e3cb36bbda15e4d63fdc171` (`feat: implement MFG-04 catalog management and copilot`) was pushed to `origin/dev`. It contains 99 scoped files (the original 98-file candidate plus the stale-Preview screenshot), 3022 additions / 200 removals. Unrelated `apps/storefront/AGENTS.md` remains untracked and preserved; ignored `.env` and baseline `docs/spec/`/`data/` were not committed.
- A known-secret-value check found only one coincidence: the local AI credential value equals the public protocol header name already present in source/setup docs. No `.env` value was copied into source. Owner was told to replace this credential with a random value consistently in local/server configuration and n8n Header Auth before broader use; no value or credential was written to this log.
- GitHub CLI status and Vercel deployment overview confirm both projects Ready in Preview on that exact commit: Storefront `https://weavelink-storefront-17hqpb0dl-ankhanh2305-2316s-projects.vercel.app` (deployment `H1FKCpdkcJwssSNuwBodzkTXHWtS`, 36s); Staff `https://weavelink-staff-3wf1ptaz7-ankhanh2305-2316s-projects.vercel.app` (deployment `4HKj3KAFEL9PeDEFVZPGXtmuCjyR`, 26s). Fixed branch aliases are recorded in the setup guide.
- Actual staging UI: Finder has nine `ao so mi` suggestions with canonical `DEMO-SHIRT-003` first; full result navigation preserves keyword/relevance. Detail shows stored MOQ/capacity/options and three finite price tiers. Guest advisory displays a safe sign-in link preserving the detail/search context; no provider execution. Staff config endpoint now returns `AUTHENTICATION_REQUIRED` to a Guest instead of the old deployment's 404.
- **Runtime configuration remains incomplete:** read-only Vercel variable-name/environment inspection shows Storage URL/secret absent from both projects and n8n URL/secret/budget absent from Storefront. Browser observed many Storage-backed images failing while accepted packaged images load. Storefront's derivation key is Production-only; Staff has its derivation key in Preview/Production. Did not reveal any secret or change settings. An attempted reveal of a non-secret origin config required email verification and was cancelled without requesting/sending a code. Current origin values remain unverified.
- Asked the owner to configure provider values outside chat, rotate the AI credential, and sign in to the new Staff Preview. `integrations/mfg04-setup.vi.md` now gives exact Preview scopes, fixed origin aliases and redeploy steps. No data reseed is needed.
- The load runner now optionally accepts an owner-provided Vercel automation credential from ignored environment as an HTTP header, rejects authentication redirects/non-JSON/old Finder responses before load, and still performs only catalogue reads. Two focused in-memory tests passed (including 1000 fake reads plus preflight); **no real staging load was run**, no bypass credential was created or copied, and no browser cookie was exported. The previous 58-test run predates these two added focused tests.
- Evidence: `docs/build/evidence/mfg04-preview-current-finder.jpg`. Remaining: configured/redeployed services/origins, authenticated Staff staging review, explicit automated access for protected staging, actual SC-006/panel timing and future MFG-05/06/10 linked acceptance. Keep module acceptance open.


## 37. Provider settings saved to Production only — 2026-10-31

- Owner reported provider setup done. Read-only Vercel inspection confirmed all five provider entries on Storefront and two Storage entries on Staff now exist, but all are scoped **Production only**. No new deployment after the previous Ready builds was listed; the fixed dev alias still had 19 failed Storage-backed images out of 20 on its first catalogue page. This is not evidence of an invalid key: Preview has not received the entries.
- Opened Edit on Storefront `MFG04_AI_URL` and prepared the Preview checkbox while retaining Production; did not Save. The existing write-only value need not be revealed or re-entered to edit its environment scope. Requested explicit approval to add Preview for those seven provider entries across the two projects and redeploy, because Preview backends would receive service credentials. No settings mutation, key reveal, model execution or catalogue change has occurred at this checkpoint.
- Review screenshot is stored outside the repository under the private visualization workspace because the Vercel account UI contains account identifiers. No account screenshot or private credential is being added to repository evidence.


## 38. Approved Preview scopes saved; Vercel step-up blocks redeploy — 2026-10-31

- Owner explicitly approved extending Preview scope for the seven existing provider entries and redeploying both Preview apps. Saved Storefront AI URL/secret/budget plus Storage URL/secret, and Staff Storage URL/secret. Verified stored rows show **Production and Preview**; retained Production, did not edit/reveal any value and did not add Development scope. Newly updated rows can leave the visible list after reordering, so name filtering was used to verify the actual stored rows.
- Opened Redeploy on the two previously Ready `fb967d17` deployments. Both confirmation dialogs selected **Preview**, the same `dev` source and the fixed branch aliases. Submitting encountered Vercel **Reauthenticate** requiring an email code; no new build is confirmed. No production promotion or setting change outside the approved seven entries.
- Asked owner to complete step-up verification directly in the browser, without sending OTP in chat. Existing approval remains valid; resume the same redeploy after verification. Private account screenshots stay outside the repository.
- Still pending after that step: confirm both new builds Ready, verify actual Storage bytes/images, Staff login/rules on Preview, approved protected benchmark access, actual SC-006/panel timing and cross-module evidence. No additional AI request, database write or load request was made.


## 39. Preview configuration applied and Storage delivery verified — 2026-10-31

- Owner completed Vercel step-up verification. Resumed the already-approved redeploys without changing source or promoting Production. Both builds are Ready on `fb967d17`: Storefront deployment `AVMyEKzA8ra2B8H4ctjX1HPBZXC4`, immutable URL `https://weavelink-storefront-qwqttjkvw-ankhanh2305-2316s-projects.vercel.app`; Staff deployment `9Hxg8Pmk546mE8To1NSs79pKK9Hk`, immutable URL `https://weavelink-staff-2g4a764t6-ankhanh2305-2316s-projects.vercel.app`. Fixed dev aliases now point to these builds.
- Actual Storefront dev-alias Catalog page loaded all **20/20 images**, zero failed/pending, compared with 19 failed on the prior first page. This verifies that the updated Preview Storage configuration is effective for real private-image delivery. No image/data/snapshot mutation or n8n request was made.
- Saved public synthetic screenshot `docs/build/evidence/mfg04-preview-storage-ready.jpg`. Asked owner to log in to the Staff **dev alias** for authenticated staging S16–S19/upload review; the alias currently redirects a Guest to login correctly. Vercel login is distinct from the app session.
- Presence-only local check confirms no staging automation credential/origin is configured for the independent load runner. Do not export browser cookies, disable Deployment Protection or claim SC-006 from UI smoke tests. Actual protected-load/panel timing and service AI trial on this cloud configuration remain unverified; the current authorized scope explicitly avoids further AI calls.


## 40. Beginner automation-access handoff and current Staff session — 2026-10-31

- Owner reported Staff login and requested explicit click-by-click instructions for the load credential/origin. Located the actual Storefront Settings → Deployment Protection → Protection Bypass for Automation section, confirmed **Add Secret** is the current control and that no existing automation secret is listed. Opened/scrolled the page for owner handoff; did not click Add Secret, create credentials, reveal values or change deployment protection.
- Setup guide now provides the exact dev Storefront origin, direct settings link, local `.env` location, two lines to configure, Ctrl+S and the simple completion message. The owner need not run any command.
- Staff initially displayed the 54-product list. A fresh search navigation required login, and the live `/api/auth/session` returned `AUTHENTICATION_REQUIRED`; thus a live authenticated S17–S19/upload walkthrough is still unverified. Restored the Staff login route and retained the tab. Do not treat the initial rendered list as proof of a live mutation session. No original product was modified.


## 41. First real load failure and serverless connection fix — 2026-10-31

- Owner saved the staging automation credential in ignored `.env`. Presence-only validation confirmed the exact Storefront dev origin and credential; no value was printed. The current authenticated JSON/50-product preflight passed. First 1000×20 attempt stopped on HTTP 503 while workers were running; it did not complete 1000 successful reads and has no accepted p95. The original fail-fast runner did not retain an attempted count, so no exact count is claimed.
- A real read-only runtime DB probe failed with `(EMAXCONNSESSION) max clients reached in session mode ... pool_size: 15`. Local/runtime pooler configuration uses session port 5432. A separate one-query probe against the same project's transaction endpoint 6543 succeeded with the restricted `weavelink_auth` role. No schema/permission/data changes or administrator credentials were needed.
- Shared connection setup now routes Vercel-only Supabase shared-pooler session URLs to transaction port 6543, preserving hostname, credentials, validated TLS and transaction-local roles. Non-Vercel endpoints, explicit transaction mode and other hosts are unchanged. Existing calls use awaited transactions and no named prepared statements. Regression covers these boundaries and certificate enforcement.
- Actual staging request header showed processing in `iad1`, while the development DB region is `ap-southeast-1`. Added one-region Vercel configuration `sin1` under each app's configured project root, colocating server functions with the database instead of the US default. No access/protection settings change.
- Improved runner to stop scheduling new work after the first failure, await in-flight workers and emit a safe partial report with status counts/attempts; failures never produce an acceptance p95. It still has no retries or AI path. New failure-report test plus shared-connection test bring the full suite to **62/62 passed**; both production builds passed. Real load retry waits until the corrected source is deployed.
- Sources: Supabase Connecting to Postgres (shared pooler transaction mode for serverless, port 6543) and Vercel project-configuration regions reference. No cache of product eligibility was introduced.


## 42. Corrected staging API load and controlled discovery passed — 2026-10-31

- Fix commit `199e8c4d62799544cfacabe99e6da096eefba3dd` pushed to existing `dev`; both Vercel checks report success (Storefront deployment `2Pn1x4gRVU9Gih9Wuta4Gb8X1deF`, Staff `8NJLe3w9NxHQiAoJXjfG6o2Jd3jh`). Preflight on the fixed Storefront alias confirms 50 Published products, synonym version `2026-10-29.1` and compute header `hkg1::sin1` rather than the prior `iad1` region.
- The single post-fix full load run **passed: 1000 attempted / 1000 successful HTTP 200, concurrency 20, no failure, p95 end-to-end 245.2015ms < 500ms**. No retry loop/model request, baseline data change, connection-limit increase, visibility cache or relaxed threshold. Earlier failed attempt remains recorded in section 41.
- Actual transaction-pooler role-isolation SELECTs passed: public catalogue role sees exactly 50 Published rows, then the auth role is restored for the next transaction. This verifies transaction-local permissions survive the transport change without exposing other lifecycle states.
- Reused the controlled discovery checker on the explicitly configured HTTPS staging origin with the same owner-provided automation header. Nine keyword cases passed, controlled zero-result share 0/9, hidden/Draft/Archived full SKUs suppressed, invalid scope 422 and hard filters retained. This is a small correctness pass, not another load test. Zero n8n executions.
- Durable reports: `docs/build/evidence/mfg04-finder-staging-20261031.json` and `docs/build/evidence/mfg04-discovery-staging-20261031.json`. They contain synthetic public SKUs and aggregate timing only; no token/cookie/raw connection URL.
- SC-004/005 controlled staged checks and the SC-006 **API end-to-end** target are evidenced. SC-006 response-to-panel p95 remains unmeasured; authenticated Staff staging mutation/upload walkthrough, cloud AI verification under the current credential and future cross-module gates remain open. Do not mark the whole module complete from this API benchmark.


## 43. Customer Preview origin correction — 2026-10-31

- Owner requested a new synthetic Customer demo. Created and activated exactly one new identity through the existing restricted registration/confirmation functions; stored only the normal password hash. No existing identity, accepted product snapshot or repository credential changed.
- Preview login returned HTTP 403 `ORIGIN_DENIED` for the fixed Storefront dev alias before password validation. Shared auth intentionally checks the configured exact `STOREFRONT_ORIGIN`; keep that protection intact and correct Preview configuration rather than accepting arbitrary request hosts.
- Opened the Preview-only Config variable in Vercel. Vercel requires email step-up verification before its value can be edited/revealed. No configuration was saved and no deployment was triggered. Owner handoff pending; then set the fixed dev alias, redeploy Storefront Preview and verify Customer login/session/logout plus foreign-origin rejection. No AI execution.

- Owner completed Vercel email step-up. Confirmed Preview Config held a stale staging origin, corrected only `STOREFRONT_ORIGIN` to `https://weavelink-storefront-git-dev-ankhanh2305-2316s-projects.vercel.app`, then redeployed the existing dev source `199e8c4` as Preview deployment `ECQ5ZmMpXyZ9UAHaherk3ucRqwCv` (Ready). Production configuration, auth origin-validation code and credentials unchanged.
- Real Preview checks passed: Customer login HTTP 200, session capability Customer, foreign origin rejected HTTP 403, logout HTTP 200 and revoked session HTTP 401. No load run or AI execution.

- Browser login submit proceeded to the requested Catalog URL, but the in-app browser then reported `ERR_NAME_NOT_RESOLVED`; browser Catalog/session rendering was not verified. Independent HTTPS login/session/logout checks above passed. No browser security warning bypass attempted.

## 44. R3 / MFG-05 first implementation slice — 2026-10-31

**Status: in development; no MFG-05 screen or R3 milestone is accepted yet. R2/MFG-04 remain open under their existing gates.** Continue on `dev` per the current owner instruction, preserving the uncommitted section 42–43/log/discovery changes and untracked Storefront AGENTS/evidence. No switch/pull/reset, commit, push, deployment, baseline spec/data modification or Finder load rerun.

### Source audit and dependency order

Read AGENTS, ponytail, Supabase/Postgres guidance, PRD, the acceptance gate/roadmap and sections 28–43, build log, MFG-05 v1.4, S15/S20–S26/S29/S30 and relevant S27/S28 collaboration rules, the MFG-05/canonical data models, seed print options/areas/templates and runtime catalog/auth/Storage code. Compared S20-01, S21-01 and S25-01 mockups visually. Written rules override obsolete mockup size/order/service controls.

Before this slice the runtime contained Published product/version/option reads, safe product-image delivery, Staff rule authoring and twelve dimensioned Front/Back templates. There was no design workspace, owned design storage/gallery, version persistence, design-image bucket, removal/review or service collaboration implementation. A real restricted-login preflight confirms `designs` and `weavelink_design` are still absent in the development database.

Dependencies: Published Catalog → current product options/areas → physical draft/artwork → immutable save/history → owned gallery → S30. Then calibrated garment composition/S22, subject removal/S21, synthetic/consent-gated S23, and S24/S26/S29 with MFG-08 orchestration. MVP prioritizes this sequence; it does not remove FR-005–021.

### Code now prepared

- Shared `packages/domain/design` contract: strict allowlisted configuration, up to five distinct assets, finite millimetres, entire rectangle bounds, method/material/side compatibility, wearer-relative shortcuts and per-selected-size S30 validation. No size/quantity/photo/rotation/text layer enters a design configuration. Methods resolve through actual ProductOption → PrintMethod links, including the canonical seed's PrintSide rows; missing compatibility is not guessed.
- Storefront S15 links into the authenticated S20 route with safe discovery return context. S20 has product options, Front/Back preservation, numeric placement, pointer drag/resize, view-only zoom, upload list, unsaved warning, rule reload, immutable save and history restore. Its physical diagram is explicitly labelled **not a garment appearance preview**. S22 availability explains the six missing calibrated views. There is no fake S30/service/AI action.
- Customer API: first-party session/Origin checks, transaction-local owner context and dedicated backend role; product row lock and current Published version validation; strict asset ownership/Safe MIME/bounds; advisory retry lock + persisted request/result; expected design version lock; append-only version/placement content; historical reads and owned filtered/paginated Saved gallery. Assisted imports/lineage are rejected by this self-design mutation rather than silently reclassified.
- Private design-image pipeline: signed bounded uploads, owner-bound expiring tickets, actual Sharp decode/MIME/animation/16M-pixel/10MiB checks before any Safe metadata, authenticated no-store image reads. Ticket validation/scanning and Safe metadata insertion run inside the same database transaction as immutable design save; there is no independently committing finish endpoint. Stale rules are checked before scanning; any later failure rolls back metadata and design together. The browser uploads new/processed artwork only after explicit Save. Personal try-on images/results have no field or endpoint here. Sharp reuses the exact version already installed/locked for Staff; no new library was introduced.
- S21 solid removal: border-connected fill, tolerance 5–100/default 35, before/after checkerboard, Apply/Cancel/Escape and session Restore original. Coordinates and selected artwork ID stay in the draft; apply changes pixels and draft revision. Original/processed distinction is recorded by processing_method; full persistent original-asset lineage and subject segmentation remain to verify/finish. No provider call occurs.
- Additive migration `20261031080509_design_self_save.sql`: private designs/versions/placements/retry ledger, owner RLS, narrowly granted backend role, immutable content/current-version checks and private bucket. This file has **not been applied**. The nullable service provenance column intentionally has no FK until the real request table exists; the self-save role cannot populate it.

### Three-condition gate and actual evidence

| Condition | Evidence | Still required |
|---|---|---|
| Written spec + mockup | S20/S25 reference comparison, model/HTTP/image tests; full FR matrix below | Real garment projection, complete S20/S25 scenarios and remaining service/AI screens |
| Consistent desktop + phone UI | Synthetic local production-build browser: wearer-left 190/80/70/70 mm; zoom 100→200% unchanged; removal Apply/Restore unchanged; actual viewport 360 / document 345, no horizontal page overflow | Actual Supabase-backed UI, complete keyboard/drag/history/gallery walkthrough and final visual approval |
| Real services + appropriate tests | Actual read-only DB preflight: schema_ready=false / role_ready=false; local tests and builds recorded in build log | Apply migration, SQL/RLS/rollback/race checks, actual private Storage scan/read/save/reopen and staging journeys |

Browser fixture evidence uses `tests/fixtures/design-preview.mjs`, a preload for a loopback-only Next process with fake pg transport, synthetic identities and no actual DB/Storage/AI credentials. It is **layout/interaction evidence only**, never a persistence or authorization acceptance result. `mfg05-solid-review-fixture-desktop.jpg` shows the actual local solid-removal result on an existing synthetic demonstration image.

Final build screenshots: `mfg05-workspace-fixture-desktop.jpg` (actual viewport 1280 / document 1265), `mfg05-workspace-fixture-360.jpg` and `mfg05-gallery-fixture-360.jpg` (actual viewport 360 / document 345). Browser overrides were restored afterward. Final regression: **77 passed, 0 failed**, including the atomic artwork-metadata/design-save failure case and both production smoke checks. Both app production builds passed; no SQL/Storage/AI acceptance is implied.

### Requirement-by-requirement audit

“Prepared/tested” below means local implementation evidence, **not Done under all three gates**.

| MFG-05 requirement | Current evidence | Missing verification / dependency |
|---|---|---|
| FR-001 / F-DES-001 | Published locked workspace contract; S15 → Customer S20; model/API tests | Real rule reads after migration; calibrated garment canvas |
| FR-002 / F-DES-002 | Strict options, owned Safe assets, physical bounds, per-size validator, nonpersistent physical layout | Fully scanned/current appearance preview and preview UUID; real assets/calibration |
| FR-003 / F-DES-003 | Transactional immutable save, retry ledger, product/design locks, history restore; HTTP tests | DB application, retry/race/rollback/save-reopen with Storage; assisted copies not implemented |
| FR-004 / F-DES-004 | Owned Saved gallery, product filter/pages and self-version reads; empty/foreign-ID tests | Real gallery previews/UI; Requested/S26 service subset |
| FR-005 / F-DES-005 | S24 input contract retained in spec; no fake fee/payment form | Implement S24 after verified self-design foundation |
| FR-006 / F-DES-006 | Required standalone Submitted/no-payment contract identified | Request tables/API, attachment scans, idempotency and S26 navigation |
| FR-007 / F-DES-007 | UnderReview → Simple/Complex/reject, expected-version contract identified | S27 classification/assessment, atomic MFG-08 assignment |
| FR-008 / F-DES-008 | Committed event/recipient deduplication dependency identified | Request transactions + authoritative in-app notifications/outbox |
| FR-009 / F-DES-009 | Admin versus assigned Sales boundary identified | MFG-08 linkage/classification/current assignment and staff queue |
| FR-010 / F-DES-010 | Immutable content foundation; self-save cannot impersonate assisted work | S29 private drafts/share, separate review state, provenance and atomic request/CRM projections |
| FR-011 / F-DES-011 | S26/S29 audience/event contract identified | Committed sharing/feedback/reply/approval notification delivery |
| FR-012 / F-DES-012 | Exact fee/proposal/expected-version/no-payment contract identified | S26 acceptance transaction, consent evidence and MFG-08 assignment hook |
| FR-013 / F-DES-013 | Eligible unassigned states and assignment race identified | Owned cancel/replay with request lock and notifications |
| FR-014 / F-DES-014 | Solid algorithm tests + browser review/apply/restore; no automatic persistence | Subject segmentation/provider, full original lineage, cancel/stale and real processed-save/reopen proof |
| FR-015 / F-DES-015 | Same draft and explicit six-view unavailability; no image-generation call | Per-product pixel projection/grid, perspective, masks/occlusion/shading and supported colour/material views |
| FR-016 / F-DES-016 | Photo/result fields rejected; no AI endpoint/provider execution | Synthetic person presets, S23 consent/revision/session lifecycle, quotas/concurrency and connected n8n workflow JSON |
| FR-017 / F-DES-017 | Version-bound owner feedback/one-decision contract identified | S26 feedback, safe attachments, append-only evidence and staff notice |
| FR-018 / F-DES-018 | Exact-current-version owner approval contract identified | Approved/Delivered transaction across design/request; stale/competing decisions |
| FR-019 / F-DES-019 | Assisted imports cannot enter the self-save branch | Classified linked Customer/MFG-08 scope, unchanged import and source evidence in S29 |
| FR-020 / F-DES-020 | Source confirmation kept distinct from approval in the dependency contract | S26/S29 exact-file CustomerProvidedConfirmation and eligibility transaction |
| FR-021 / F-DES-021 | Public version-bound replies kept distinct from internal notes in contract | Assigned staff/Admin reply API/UI, safe attachments and owner notification |

| Business rule | Evidence / remaining scope |
|---|---|
| BR-001 | Self Saved append-only versions prepared; assisted status/current/shared/fee lineage remains unbuilt |
| BR-002 | Full request state machine is retained; no request states/API released |
| BR-003 | Assignment/cancel must lock the same request; commitment remains Admin-only; awaits MFG-08 |
| BR-004 | No standalone design payment or invented submission fee; assessment/first-order allocation awaits MFG-08/06/09 |
| BR-005 | Five/10MiB/MIME/decode/ownership checks tested locally; actual private Storage and service attachments unverified |
| BR-006 | No CRM or order status mutations introduced; cross-module lifecycle still to build |
| BR-007 | Current proposal acceptance/idempotency evidence is specified but not implemented |
| BR-008 | Published materials/method compatibility and size-free configuration prepared/tested; real reads pending |
| BR-009 | 70mm/90mm/aspect/bounds tests and local wearer-left/zoom check; calibrated garment placement still missing |
| BR-010 | Explicit-save-only browser uploads, processing_method and immutable version code; full original lineage/live persistence not verified; personal photos absent |
| BR-011 | No client/provider secret or AI endpoint added; owner authorization/quota/concurrency for AI still required |
| BR-012 | No try-on generation exists; consent/stale job/cancel/provider-billing behavior remains unimplemented |

| Success criterion | Status |
|---|---|
| SC-001 | Local contract/API tests; real save/orderable snapshot not verified |
| SC-002 | Service assessment/acceptance/cancellation/fee/assignment not implemented |
| SC-003 | Self-design negative/retry tests; real DB/RLS/concurrent delivery and full function coverage not verified |
| SC-004 | Solid interior-colour/input immutability tests and local apply/restore; subject/save-reopen incomplete |
| SC-005 | Blocked by missing calibrated image surfaces; dimension-only templates do not prove garment composition |
| SC-006 | Strict save payload excludes photos/results; full S23 consent/storage/log/session/provider evaluation remains unbuilt |

### Concrete blockers and next executable checks

1. **Database administration:** CLI Management API preflight returned AccessTokenRequiredError; Supabase MCP is not exposed in this turn's tools. Owner replied that they will reconnect MCP. Restricted runtime TCP/TLS preflight works and confirms the migration is absent. Do not broaden the runtime login or use a postgres URL in app configuration. Once connected, review/apply the additive migration on confirmed project `teuzimpjbapkmovepmlc`, run `supabase/tests/design_self_save.sql`, advisors and `tools/check_design_live.mjs` with an ignored synthetic `MFG05_TEST_CUSTOMER_EMAIL` plus existing demo password. The runner rolls back, including session mutations, and does not call AI/load or claim Storage/concurrency coverage.
2. **Calibration:** existing canonical grids contain width_mm/height_mm only, with empty masks. Do not reuse a different product's offsets or label the physical rectangle as a garment preview. Prepare/verify per-product synthetic image projection and support/mask/shading assets in a separate runtime slice, preserving accepted product versions. No permission to edit `data/` or `docs/spec/` is inferred.
3. **n8n/AI:** n8n MCP is also absent from this tool inventory. No workflow was executed or invented/exported as if connected. Subject removal/try-on need the actual connected workflow, local sanitized JSON, provider/retention disclosure and quotas before any separately authorized AI execution.
4. **Checkout contract:** S30 receives exact design_id/design_version_id/product_version_id, resolves the Customer itself, locks/rechecks current Saved/Delivered eligibility, current Published rules and all selected sizes via the shared validator, and persists the exact immutable version in quote/order. Old orders never follow current_version. No S30 route/action is exposed here; MFG-06/09 fee/snapshot work remains a real dependency.
5. **Collaboration contract:** MFG-08 must provide verified linked Customer, classified customer_model/design_source and current Sales owner; approval/fee acceptance/lead assignment/reassignment must update eligible request assignment atomically under the same request lock as cancellation. S26/S29 must use exact immutable version decisions, separate CustomerProvidedConfirmation/CustomerApproval, append-only replies and committed deduplicated notification projections. These contracts are documented dependencies, not implemented integrations.

Private Storage staging objects can remain after a cancelled/failed explicit save even though the database transaction leaves no Safe asset/design rows. They are never exposed by owner image reads without committed Safe metadata. Real signed-upload immutability and a scoped staging-object cleanup policy still require service verification; no object deletion/cleanup job was silently added.

Next: close self-design SQL/Storage/visual gates first; then implement the independent request/notification foundation and remaining service collaboration with actual assignment boundaries. Continue all FR-005–021 after MVP priorities; do not mark R2, MFG-04, MFG-05 or R3 complete from this first slice.

## 45. R3 cloud verification and standalone requests — 2026-10-31

**R3 / MFG-05 remain in development.** This entry supersedes section 44's connection/deployment blockers, not its unimplemented requirements. Owner authorized scoped R3/CI commits and pushes on existing `dev`, then approved Vercel team access. Preserve unrelated MFG-04 changes and mixed plan/log edits outside these commits. After the owner's online-only instruction, no local app server, npm test/build, ML runtime or Finder load measurement was started. Verification uses GitHub Actions, Vercel Preview and Supabase MCP. Production was not promoted.

### Applied changes and genuine service evidence

- `29a7441e`: immutable self-design/Storage/UI plus `dev` CI trigger. GitHub run [41187623366](https://github.com/ankhanhwork/weavelink-project/actions/runs/41187623366) passed typecheck, both builds and **79 tests**. `55862c24`: owner-policy scalar initplans and asset-owner index; its cloud CI also passed.
- Applied additive `design_self_save`, `design_owner_policy_initplans` and `design_request_submission` on confirmed development Supabase `teuzimpjbapkmovepmlc`. Both rollback SQL suites ran successfully on the actual database. No baseline files or accepted catalog snapshots were rewritten. Product/version counts remain **54 / 104**; `design-images` is private.
- Normal Customer login on the stable Vercel dev Preview succeeded. Actual journey: canonical Published polo → Customize → owner workspace → synthetic PNG upload → wearer-left placement **190/80/70/70 mm** → immutable save → gallery → reopen. Second save retained the processed PNG's distinct original asset, scan status Safe, User ownership and identical coordinates. SQL confirms Original v1 remains unchanged and SolidBackgroundRemoval v2 retains its original. This is real DB/Storage evidence, not the older fixture screenshots.
- Actual restored workspace measured viewport/document **360/345 px**, with desktop and phone screenshots under `docs/build/evidence/mfg05-preview-restored-v2-*`. It remains an explicitly labelled physical editing surface, not the missing calibrated garment preview.
- `ab63db2e`: standalone S24 submission, S26 request mode, Requested gallery, eligible owner cancellation, durable Admin notices and read-only Admin triage. Remote run [41189414744](https://github.com/ankhanhwork/weavelink-project/actions/runs/41189414744) passed typecheck, both builds and **85 tests, 0 failures**. Both exact-commit Vercel projects reached Ready.
- Real Preview submission/cancellation created an explicitly synthetic request, then Cancelled v2; SQL confirms null fee, no assignee, exactly two lifecycle events and two Admin notices. Original requirements remain unchanged. The date picker revealed a visible-value/submitted-state mismatch; `4f20bae3` reads the native form date before disabling controls. Its CI caught a missing form-event generic, corrected by `e3d6517a`. Final corrected Preview date/reference and responsive checks are recorded below once verified; do not use the first null-date request as date-validation evidence.
- Supabase security advisor reports **zero lints** after the request migration. Earlier performance advice still reports owner initplan notices despite an actual EXPLAIN showing a once-per-statement InitPlan and customer index scan. Do not claim a clean performance-advisor result or drop fresh indexes merely because new tables are small.

### Request boundaries and unfinished integration

S24 derives ownership from the Customer session, rechecks the current Published product, validates 20–5000 trimmed Unicode characters, at most five owned checked images and an optional Vietnam-calendar deadline at least three days ahead. Reference metadata, immutable original request, lifecycle outbox, per-recipient Admin notices and retry result commit together. No fee, payment, assignment or Design is created. A reference is never silently promoted to V1.

S26 request mode reads only the owner and permits confirmed cancellation of unassigned Submitted/UnderReview/FeeProposed/Approved. It locks the request used by future assignment, checks expected_version and records one committed event; identical retries and already-Cancelled requests return the result. Assigned, InProgress, Delivered and Rejected cannot cancel. The SQL suite also verifies cancelled-row lock visibility, snapshot/reference immutability, foreign-customer invisibility, Admin-only triage/notice reads and no public Data API grants.

Read-only `/admin/design-requests` is a real SalesAdmin queue with committed-notice counts. **It is not complete S27 or S13.** Missing MFG-08 Customer linkage/classification/current Sales ownership blocks assessment, fees, assignment and staff work. No guessed customer model, Sales assignee or approval bypass was added. Notification email delivery and a full S13 inbox/read-state remain unbuilt; persisted in-app evidence survives email outage.

### Connected n8n preparation, no AI execution

Connected MCP confirmed Gateway coverage for OpenAI image edits. Created and validated inactive [MFG-05 synthetic evaluation draft](https://group-2-new.app.n8n.cloud/workflow/Khw3r9WwLchgG7wQ), with portable credential-free JSON and SDK in `integrations/n8n/`. The provider step takes the synthetic person first and exact garment composite second, high input fidelity, medium quality, one PNG and no automatic retries. Success/error/manual payload retention and execution-progress saving are disabled, timeout 120 seconds, workflow callers disabled. **No AI execution occurred.** Gateway coverage does not expose free balance or expiry and is not proof of unlimited/free execution.

This draft is not connected to an app button or public webhook and rejects personal-photo use. Before S23: verify binary persistence/retention and allowance; prepare deterministic synthetic person presets and calibrated garment composites; implement authenticated quotas/concurrency, unchecked per-photo consent, stale design/photo/session invalidation, disposal and provider disclosure; then obtain the separately requested execution authorization. Generic generative image editing is not evidence of subject segmentation.

### Updated requirement audit

“Verified slice” means only the bounded behavior named here; no row claims full module completion.

| Requirement | Current evidence / status | Remaining gate or dependency |
|---|---|---|
| FR-001 | Real Published Catalog → owner workspace | Calibrated front/back garment canvas and appearance preview |
| FR-002 | Real options, Safe private upload and mm geometry; 85-test suite | Full preview/render and all interactive scenarios |
| FR-003 | Real v1/v2 save/reopen; original lineage; SQL immutable/RLS/rollback | Concurrent service/save races, assisted copy flow and checkout snapshot consumer |
| FR-004 | Real Saved gallery; Requested requests and separate detail implemented | Requested responsive proof, shared/previously assisted designs and preview thumbnails |
| FR-005 | S24 form/no-payment boundary implemented, cloud deployed | Corrected date/reference desktop/phone verification pending below |
| FR-006 | Actual standalone Submitted, durable Admin notice, S26 navigation | Corrected date/reference verification; missing classification goes to triage |
| FR-007 | Dependency contract retained | S27 assessment after MFG-08 verified classification |
| FR-008 | Submission/cancellation notices commit atomically; real events/rows | Assessment/acceptance events, complete S13 inbox and secondary email delivery |
| FR-009 | SalesAdmin-only real triage read; Sales denied in tests | MFG-08 current owner/classification and staff work queue |
| FR-010 | Immutable self-version foundation and source guards | S29 Draft/share, service lineage/projection transactions |
| FR-011 | No fake delivery/feedback notifications | Sharing/feedback/replies/approval and complete recipient projections |
| FR-012 | No premature fee/payment/acceptance control | Exact assessed proposal acceptance and atomic MFG-08 assignment |
| FR-013 | Actual Submitted → Cancelled; lock/version/replay/RLS tests | Real future assignment race and other eligible assessed states |
| FR-014 | Actual processed PNG save/reopen with original FK, unchanged mm | Subject segmentation, stale processing/cancel coverage and full acceptance |
| FR-015 | Explicit missing-view availability only | Genuine six-view assets/grid/perspective/masks/fabric shading |
| FR-016 | Connected inactive synthetic evaluation draft + portable JSON | Complete S23 app/presets/consent/retention/quotas, separately authorized evaluation |
| FR-017 | Exact-version feedback contract retained | S26 feedback and safe append-only attachments |
| FR-018 | Exact-current owner approval contract retained | Atomic approval/Delivered and competing decisions |
| FR-019 | Self-save rejects assisted/import provenance | Classified MFG-08 Customer linkage and unchanged source import |
| FR-020 | Confirmation remains separate from approval in contract | Actual source-confirmation evidence and eligibility transaction |
| FR-021 | Public replies remain separate from CRM notes in contract | Assigned staff/Admin append-only replies, attachments and notice |

BR-001/005/008/009/010 gain real self-save/Storage/geometry evidence; BR-002/003 gain submitted/cancelled request behavior only. BR-004/006/007 still depend on assessed service/CRM/order integration. BR-011/012 have no executed AI, quota or session-lifecycle acceptance. SC-001/003/004 remain partial despite these verified foundations; SC-002 needs complete service collaboration, SC-005 needs real calibration, SC-006 needs the complete S23 implementation and provider evaluation. Section 44 retains the individual baseline BR/SC mapping.

**Next:** complete corrected S24 date/reference and 360px/S26/Requested/Admin Preview checks, then retain an explicit unverified/dependency list. Remaining full R3 work is not waived by MVP priority. MFG-06/09 exact-version quote/order/fee allocation and MFG-08 verified ownership/classification are genuine module dependencies; no fake checkout, fee acceptance, assessment or delivery actions should appear.

### Final cloud walkthrough for this slice

- Corrected native date handling (`ecb9490d`) passed remote [41190039155](https://github.com/ankhanhwork/weavelink-project/actions/runs/41190039155). A two-day deadline returned `INVALID_DEADLINE` with requirements/date intact. A three-day deadline remained **2026-11-03 after choosing a reference**, and actual S26/SQL confirm that exact date, one checked private reference, fee null, no assignee and one committed Admin notice for synthetic request `70f6fc46-57a7-4437-bcd3-52f44b6702cd`. The earlier synthetic request remains Cancelled; no test records were deleted.
- Actual S24 form, S26 request detail and Requested gallery were inspected at 360px (document 345px, no horizontal page overflow); S24 desktop follows the source form/instructions split. Original reference image loads through the private owned-image route. S26 returns to Requested and preserves validated originating filters. New screenshots have `mfg05-preview-request-*` / `mfg05-preview-requested-gallery-*` names.
- After owner Staff sign-in, real SalesAdmin home → request triage returned the Submitted and Cancelled requests with correct deadlines and committed notice counts 1/2. Triage measured desktop **1280/1265** and phone **360/345**; screenshots record both. No customer name, email or CRM note is returned by this queue. This verifies the limited read-only triage, not assessment or complete S13.
- `974aad4c` fixes the actual Staff login route and allowlisted request return path. Exact-commit remote [41190419265](https://github.com/ankhanhwork/weavelink-project/actions/runs/41190419265) passed typecheck, both builds and **85 tests, 0 failures**; Storefront and Staff Vercel deployments Ready. `e357cc87` subsequently preserves Requested status filters in S26 return links and displays API field errors; final CI/deployment evidence is recorded in the build log.
- Final actual data counts after rollback checks and bounded browser journeys: **54 products / 104 product versions / 1 synthetic design / 2 immutable versions / 2 synthetic requests / 3 Admin notifications**. Design bucket remains private. No quote, order, payment, AI execution or Finder load run was created.

| Three-condition gate | Verified for this slice | Still open for full MFG-05 |
|---|---|---|
| Written spec and screen comparison | Source/read/model checks plus actual S24/S26 request-mode/S25 flows and S20 physical edits | S20 garment appearance, S21 subject mode, S22/S23, assessed service/collaboration/notifications |
| Desktop and phone usability | Actual private-data workspaces, submission/detail/gallery and Admin triage; documented 360px/desktop dimensions | Drag/history/keyboard completeness, missing screens and final owner visual acceptance |
| Real functions/services and suitable checks | Three applied cloud migrations, both rollback SQL suites, actual Storage save/reopen and request/reference/cancel/notices, cloud CI | Real concurrency/delivery lifecycle, signed-upload overwrite rejection, AI/provider evaluation and missing-module integrations |

FR-005/006 now have actual date/reference and responsive evidence for the standalone unclassified submission slice. FR-004 gains actual Requested-request navigation; FR-009 gains authorized Admin read UI; FR-013 gains actual owner cancellation. Their remaining assisted-design, classification, assessment and assignment conditions remain open as listed above. **R3, MFG-05, R2 and MFG-04 are not marked complete.**

Final exact code `e357cc87e8d74b6a1e44f9cb86371667e81b7a3d`: [CI 41190638246](https://github.com/ankhanhwork/weavelink-project/actions/runs/41190638246) passed typecheck, both builds and **85/85 tests**; both Vercel projects Ready. Actual filtered Requested → S26 → Back preserved Submitted status, product and page. Sanitized detailed evidence: `docs/build/evidence/mfg05-cloud-20261031.json`. Documentation/evidence remain local outside the scoped code commits to preserve the pre-existing mixed changes.

## 46. R3 independent S13 notification inbox — 2026-10-31

The final section-45 audit identified another independent executable slice: persisted notices needed an actual inbox rather than only Admin triage counts. Sources: MFG-05 FR-008/011 and S13 written rules/mockup; canonical `notifications`/`outbox_events` in `data/schema/schema-MFG-01.sql`. No baseline file changed.

- `6a807cf3f1309061a23b139c97ba5f077bca310c` adds shared recipient-only backend/UI, `/notifications` and list/mark/open routes in both apps, and authenticated shell navigation with validated originating context.
- All/Unread, bounded 20-row pagination, unread count and explicit mark-read use real persisted rows. Mark-read preserves the first `read_at`; it never approves a design, accepts a fee or changes a request. Opening uses a backend 303 only after current session, recipient and request ownership/SalesAdmin checks. Unknown or revoked targets have no link and return 404 on a stale open. No stored arbitrary URL is exposed to the client.
- Applied additive `design_notification_inbox` on the same confirmed development project. Real rollback SQL verifies recipient isolation, stable read timestamp, immutable notice content through column grants, Customer/foreign/changed-role target boundaries and no public grants. Security advisor still has zero lints.
- Exact-commit [CI 41191540488](https://github.com/ankhanhwork/weavelink-project/actions/runs/41191540488): typecheck, both builds and **97 tests / 97 pass / 0 fail**. Exact-commit Storefront `dpl_57nRYNt3cFws1UcK1d8b5QtkRuDp` and Staff `dpl_98SYBSeg45fUZ2fnHTxpgqHUmcEM` reached Ready.
- This implements inbox/read/open for currently emitted standalone request notices. Future shared-version/fee/CRM/order targets and event producers remain dependencies, and secondary email delivery remains unbuilt. No fake notification examples, automatic email send, AI execution, local feature/test/build or Finder load rerun.

Browser acceptance is recorded in build-log entry 43 after the real recipient read/mark/open and phone/desktop checks. This supersedes section 45's missing-inbox item only. Full R3 still requires calibrated garment previews, subject segmentation, complete S23, assessment/assignment and staff collaboration/approval plus the recorded MFG-08/06/09 contracts.

## 47. n8n account migration — 2026-11-03; handover verified 2026-11-05

Owner approved migrating the existing workflows and replacing integration URLs after the former account's trial expired. Sources: MFG-04 comparison/advisory contract, MFG-05 synthetic-only draft boundaries, sections 8/31/44 and the credential-free JSON/SDK under `integrations/n8n/`. This changes provider location, not product requirements.

- Restored and validated Catalogue Copilot (six nodes) as [H87g3ZAgJleI7mCd](https://group-b-1.app.n8n.cloud/workflow/H87g3ZAgJleI7mCd); the owner saved `WeaveLink backend header`, then the workflow was published. Gateway credits were automatically assigned; model `gpt-5.4-mini`, prompt, contract v1 and no-retry behavior were preserved. Success/error/manual payload retention and execution-progress saving are disabled; workflow timeout 15 seconds, model timeout 14 seconds.
- Restored and validated synthetic Try-on (four nodes) as [fDPZ0Vw7dzRLqciy](https://group-b-1.app.n8n.cloud/workflow/fDPZ0Vw7dzRLqciy). It remains inactive, has no application webhook, permits no workflow callers and was not executed. Image model `gpt-image-1`, timeout 120 seconds and disabled payload/progress retention were preserved. Gateway coverage is available; account credit balance/expiry remain unknown.
- Changed ignored local `.env` and the existing Storefront Vercel Preview/Production variables to `https://group-b-1.app.n8n.cloud/webhook/weavelink-mfg04-copilot-v1`, with a fresh random 256-bit secret shared with n8n. Secrets were not added to tracked artifacts. Header Auth rejects both missing and wrong secrets with 403. Email remains a backend Resend worker; no email workflow, schedule or Staff configuration was added.
- Exactly two provider requests were made through the Storefront Preview: Guest comparison returned 200 with two products/16 evidence references; authenticated synthetic Member advisory returned 200 with four candidates/16 evidence references. Guest advisory returned 401, and the synthetic Member logged out with 200. No retries, image generation or load tests occurred. These responses passed backend validation; they are bounded integration evidence, not exhaustive semantic evaluation.
- Migration checks temporarily used budget 2; the original operating budget 5 was restored afterward in local and Vercel configuration. The endpoint-specific counter consumed two attempts during these checks; three remained at that point unless subsequent traffic consumes them. This is not an n8n account balance or a daily reset.
- Final Preview redeploy [dpl_EGDabz6qjGz3AcGd85vxTJ2VQDPn](https://weavelink-storefront-5e8dacwss-ankhanh2305-2316s-projects.vercel.app) reached Ready on unchanged `dev` commit `fae4a851c046cedd810adbd770791ab4ead27063`; the stable dev alias remains the application entry point. Production variables were updated, but its prior deployment `dpl_7TMpu5peidBCAcx5YBUshXDaiN2q` was already Error on old scaffold commit `2ab3c4ba`. No new Production release was made as part of an integration migration.
- Nine focused Copilot contract/HTTP/budget tests passed. Portable-backup assertions verified inactive exports, omitted credential references, disabled retention/progress, authenticated Copilot and caller-disabled Try-on. Script syntax and diff whitespace checks passed. Existing mixed local edits were preserved; no commit/push, baseline spec/data changes or database migration was performed.

Remaining: a separately scoped Production release/fix, normal credit monitoring and the existing full MFG-04/MFG-05 acceptance gates. This migration does not complete those modules.

### 47.1 Owner-requested integration retest and reusable runbook — 2026-11-05

The owner requested fresh functional checks and a step-by-step Markdown procedure for the next account change. Read-only n8n checks confirmed Copilot active with assigned Header Auth and disabled execution-data/progress saving; Try-on remains inactive with caller policy none and no application webhook. No workflow configuration was changed.

- Preview catalog 200; webhook missing/wrong secret 403/403; Guest question/advisory 401; duplicate compare selection 422.
- Exactly two new application/provider attempts, zero retry: Guest comparison 200 with two products/18 evidence references; Member advisory 200 with four candidates/10 evidence references. Synthetic Member login/logout 200; selected-material technical follow-up returned the saved Cotton High / cotton-polyester Medium values without invoking the model.
- Nine focused contract/HTTP/budget tests passed again. No browser UI walkthrough, Production test, image generation, storage fixture or load test was run. Budget remains 5; this chat has now consumed four attempts at the new endpoint, leaving at most one unless other traffic consumed it. Provider credit balance/expiry remain unknown.
- Added `integrations/n8n/account-migration.vi.md` with verified current results, backup/import, model and retention settings, Header Auth rotation, local/Vercel scopes and redeploy, inactive Try-on transfer, optional Codex MCP login, bounded acceptance and error/rollback instructions. Linked it from the integration README. Official n8n import/webhook/credential/MCP and Vercel environment-variable documentation was checked; Codex command syntax was checked against installed CLI help.

### 47.2 Codex execution runbook and mandatory portable backups — 2026-11-05

At the owner's request, rewrote the migration document for a future Codex session after destination MCP connection. The runbook requires fresh inventory/target verification, checkpoint reuse, credential/configuration handoff, authorized execution limits, local/Vercel cutover, readback and portable JSON synchronization. Historical IDs, statuses and allowance are explicitly reference evidence, not current configuration or reusable authorization. `AGENTS.md` now requires a sanitized inactive local JSON after every workflow creation/modification, preservation of graph/execution settings and alignment with existing SDK source where applicable; it links the runbook for discovery. Documentation/rule changes only; no workflow, credential, hosting setting or AI execution changed.


## 48. R3 calibrated polo handoff and remaining acceptance — 2026-11-05

**R3/MFG-05 remain in development; R2/MFG-04 are not marked complete.** The owner located the approved prototype on `ankhanh/polo-design-demo`. Read its handoff and named web sources through Git, without switching the current `dev` checkout or running the prototype. Source commit: `754e79637a5b972967268fd0e0919226a80d3e07`. No prototype server, rembg runtime, environment file or provider call was used.

### Implemented independent slices

- Imported the exact synthetic polo/person sheets and authored geometry, including both five-by-five angle grids, occlusion and alpha-safe single-assignment rasterization with fabric light. Tests pin the original Git blob hashes. Removed unused prototype sample-artwork/placement/session-server paths; the existing domain placement and immutable-save rules remain authoritative.
- Versioned preview mapping is restricted to polo product `35f37346-e794-57d5-b077-84d35fa8d11f`, product version `e76dfcaf-a753-5422-85e4-b542208bb11f`, matching Front/Back 300 × 400 mm templates and zero-origin print areas. No product/template rows or accepted catalogue snapshots were rewritten. White/Navy/Black photographic recipes support 100% cotton; blend and other products/versions explicitly report unsupported appearance rather than borrow this geometry.
- S20 now places its existing millimetre SVG controls over the calibrated front/back photograph. Pointer movement scales through the photographic viewBox, independent of stored physical coordinates and zoom. S22 has six actual current-draft canvases/thumbnails. S23 has three labelled deterministic synthetic presets; personal-photo editing remains unavailable, with no fake Generate/upload control.
- S22/S23 route modes survive authentication and share the current draft. Entering a preview re-reads the authenticated current Published rules, validates compatibility/bounds and produces a session-only preview UUID; stale versions require explicit rule review. This UUID carries no save/order authority. Unsaved artwork is decoded and MIME-checked in the browser; the existing backend full scan/ownership check still occurs on explicit Save. No client preview is represented as a server scan certificate.
- Public template reads are deduplicated, lazily load people only for S23, and time out with explicit retry. Private image reads and rule revalidation are bounded; decoded private artwork remains scoped to the mounted workspace/preview and is closed on disposal. Angle/preset changes do not call AI. Cancelled S21 reads/late PNG output cannot re-enter a closed review.
- S25 uses owned placements and exact product versions for genuine photographic cards. Status controls use the shared allowlist and preserve product/status/page on detail/back. Requested history remains separate from self-created Saved lineage; missing assisted designs are not fabricated.

### Actual evidence and three simultaneous gates

- Prior prototype-integration commit `694dd36f` passed [CI 41944580738](https://github.com/ankhanhwork/weavelink-project/actions/runs/41944580738): both app typechecks/builds, **115/115 tests**. Loading-test commit `b8f4ac84` passed [CI 41945688432](https://github.com/ankhanhwork/weavelink-project/actions/runs/41945688432), **117/117 tests**. Final exact-commit checks are recorded below after readback; these historical passes do not certify a later commit automatically.
- Real Vercel walkthrough reopened synthetic v2 with its original blend, processed/original lineage and **190/80/70/70 mm**, reported unsupported blend appearance, changed only the draft to cotton, displayed six views and all three presets, then explicitly saved **new immutable v3**. Supabase readback confirms v1/v2 are unchanged; v3 reuses the same original/processed artwork and physical coordinates with cotton. Products/product versions remain **54/104**. This was a design save, not an order or manufacture request.
- Compared S20/S22/S23 written inventories and PNGs. Desktop retains the three-column editor and a two-column thumbnail/large-preview layout; at actual viewport/document **360/345 px**, mockups and presets stack with horizontally scrollable choices and reachable controls. Evidence lives under `docs/build/evidence/mfg05-calibrated-*`. Full hardware/device performance and exhaustive keyboard/drag combinations are not claimed.
- Customer S13 empty inbox, persisted zero unread and Close → Requested origin were checked online. Earlier Staff recipient read/mark/open evidence remains in entry 43; it was not replaced with fabricated notifications.
- A real image-read timeout preserved the draft and exposed explicit Retry. The renderer was changed to fetch public templates/private artwork concurrently and retain decoded artwork across preview-mode revalidation. Final recovery/UUID/colour/filter checks are recorded below, rather than assuming that CI proves browser behavior.

| Gate | Evidence for this slice | Limits for the full module |
|---|---|---|
| Written spec and screen/mockup | Approved source grids reused verbatim; S20 physical editor, S22 six views, S23 preset subset and S25 real thumbnails | S21 subject mode, S23 personal AI and assisted S26/S29 remain open |
| Desktop and phone | Real desktop/360px Preview canvases, controls and gallery; exact snapshot dimensions preserved | Browser viewport emulation is not physical-device performance or exhaustive accessibility acceptance |
| Real functions/services and suitable tests | Actual private images, authenticated Published reads, immutable v3 save, SQL preservation readback, cloud builds/tests | No AI inference, provider-retention certification or missing CRM/order integration is implied |

### Final requirement audit for the current implementation

“Verified subset” names completed behavior only; it does not mark the entire requirement Done.

| Requirement | Implemented/evidence | Unverified or external dependency |
|---|---|---|
| FR-001 | Published Catalog → authenticated owner workspace; actual calibrated polo Front/Back | Other product photographic resources must be authored/versioned; no offset reuse |
| FR-002 | Actual options/MIME decoding/mm compatibility; fresh server rule read; ephemeral preview UUID; deterministic current-draft appearance | Backend full scanning remains on explicit save; exhaustive stale/race scenarios and all product template combinations not certified |
| FR-003 | Real immutable v1/v2/v3, history, original lineage, replay/locking/RLS/rollback checks; signed-upload overwrite rejection verified directly on cloud Storage (§51) | Fresh authenticated Preview upload/sign/read and staging expiry cleanup remain unverified; assisted copy/import provenance and MFG-06 snapshot consumer |
| FR-004 | Real Saved thumbnail, Requested request history, bounded filters/pages and context navigation | Assisted/imported Saved/ProofDelivered/Delivered items depend on their producers; optional sort variants not specified by S25 |
| FR-005 | Real S24 Published request form and validation, desktop/phone evidence | Full classified service lifecycle |
| FR-006 | Real standalone Submitted, safe references, exact date/no fee/no assignee, durable notices | MFG-08 classification/linkage before assessment |
| FR-007 | Exact assessment/rejection/fee/version contract retained in §44 | MFG-08 verified Customer linkage/classification/current owner and S27 assessment transaction |
| FR-008 | Submission/cancellation events and recipient-deduplicated durable inbox | Assessment/acceptance producers and secondary email delivery |
| FR-009 | SalesAdmin-only actual triage read, negative-role tests and earlier real Staff UI | Assigned Sales queue and current CRM assignment |
| FR-010 | Immutable self-design foundation; self-save cannot forge assisted provenance | S29 private Draft/share and atomic CRM/request projections |
| FR-011 | Real recipient-owned S13 read/open reauthorization for existing request events | Share/feedback/reply/approval producers and recipient projections |
| FR-012 | No premature payment/fee acceptance button; exact immutable proposal contract | Assessed proposal and atomic MFG-08 assignment hook |
| FR-013 | Actual owner Submitted cancellation, replay/stale/assignment guards | Live race with future assignment and other assessed states |
| FR-014 | Actual solid removal/review/apply/restore/save/reopen with unchanged geometry; closed-review disposal | A connected subject-segmentation service; no local ML fallback was run |
| FR-015 | Six genuine supported views, unchanged approved grids, perspective/masks/fabric light, alpha/geometry tests | Unsupported fabric/product resources explicitly unavailable; no new grid approval asserted |
| FR-016 | Three actual deterministic presets; inactive credential-free n8n draft retained | Personal upload/consent/job/quota integration, retention, credit allowance and separately authorized synthetic AI evaluation |
| FR-017 | Exact-version feedback/attachment contract retained | Shared assisted version and real feedback producer/UI |
| FR-018 | Exact-current owner approval/Delivered contract retained | Shared version decisions and competing transition transaction |
| FR-019 | Self-save rejects imported/assisted source impersonation | MFG-08 audited verified linkage and unchanged Customer import flow |
| FR-020 | Source confirmation remains distinct from approval in contract | Real import/evidence eligibility and transaction |
| FR-021 | Public replies remain separate from CRM private notes in contract | Assigned staff/Admin append-only version replies and notices |

BR-001: self-created immutable snapshots verified; assisted review/order eligibility remain dependencies. BR-002: Submitted/Cancelled only verified. BR-003: cancellation guards tested; real CRM assignment/commitment remains. BR-004: null pre-assessment fee verified; assessed/allocated fee remains. BR-005: current private image validation/limits verified. BR-006: no order state mutated; actual CRM orchestration remains. BR-007: exact-fee acceptance remains unbuilt. BR-008: Published options/no design size and template-version guards verified. BR-009: existing wearer-relative shortcut and physical bounds retained. BR-010: real original/processed lineage and save-only persistence verified; personal AI absent. BR-011/012: no credential exposure or AI execution in this slice; personal-job authorization/quotas/concurrency/consent/retention are not accepted merely because the inactive workflow exists.

SC-001 has real self-design/save evidence but still needs the order consumer. SC-003 has current ownership/idempotency checks but still needs actual assignment/concurrent delivery and full FR coverage. SC-002 awaits service collaboration. SC-004 has solid-mode evidence and still needs subject segmentation. SC-005 has real six-angle calibrated-polo evidence within the supported resource mapping. SC-006 has preset evidence only; personal AI is not complete.

### Concrete remaining dependencies; no fake connected flow

1. **MFG-08 / S27–S29:** provide an audited verified Customer link, classified customer_model/design_source, and current Sales owner. Assessment, fee acceptance/assignment/reassignment and cancellation must take the same request lock and recheck expected versions; update request/CRM/committed notifications atomically. No guessed name/phone match, default buyer class or fake assigned consultant was introduced.
2. **MFG-06/09 / S30:** consume exact design_id/design_version_id/product_version_id, derive ownership on the server, recheck Saved/Delivered/source-confirmation eligibility and every chosen size, persist an immutable order snapshot and lineage fee allocation. Existing §44 contract remains; no checkout button or orderability claim was added.
3. **S21 subject segmentation:** needs a suitable connected online service, actual alpha/detail evidence and safe transient handling. Generic generative image editing is not a segmentation certificate; no rembg/ML feature was started locally.
4. **S23 personal AI:** current n8n gateway reports credit availability and image-edit coverage, not balance/expiry or managed binary-retention guarantees. Draft `fDPZ0Vw7dzRLqciy` remains inactive, synthetic-only, caller-disabled and without a public webhook. Do not execute it without the owner's separate request. Finish authenticated quotas/concurrency, per-photo consent, stale/cancel disposal and retention disclosure before accepting personal inputs. No workflow was changed, so this slice requires no new portable export.
5. **Email:** owner-deferred secondary delivery remains separate from authoritative durable in-app notices.

No local app/test/build/AI feature or Finder load rerun was performed in this continuation. Scope-only code commits were pushed to authorized `dev`; the pre-existing mixed docs, rules, MFG-04 integration edits and unrelated evidence remain outside those commits. Documentation/evidence were updated in place without changing baseline `docs/spec/` or `data/`.

### Cloud/browser readback and final memory bound for §48

- Notification-context verification code: **985b715377bae2e5e5f33eaabde5fee1fad31a08** (superseded only by the preview-memory fix below). [CI 41948782237](https://github.com/ankhanhwork/weavelink-project/actions/runs/41948782237) passed typecheck, both builds and **117/117 tests, zero failures**. Storefront `dpl_GnLAeFL6FJbt4pRgPN2iUgY2JTG1` and Staff `dpl_4Sr3hDTyxm8pG3UccSAvqJTbJoU5` are Ready on this exact SHA. No Production promotion.
- Actual preview UUIDs were present after fresh rule validation; a new mode received a new UUID while angle changes kept the current draft/revision. Navy + Centre produced **115/165/70/70 mm**, revision 2, and rendered in both angled views. Back views contained no front artwork. Black was checked in the physical editor. These were disposable unsaved edits; cloud v3 remains White/cotton at **190/80/70/70 mm**.
- S21 Process → Cancel retained the same four physical values and revision; no Apply/save occurred. A subsequent native `window.confirm` during restoring the disposable test draft blocked that tab's browser-control APIs. No successful restoration is claimed for that attempt; verification continued in a fresh tab, whose real Saved gallery still showed unchanged v3. This is a browser-tool limitation, not evidence that a save/restore committed.
- In the fresh final Preview, Requested → Status Cancelled returned exactly one real historical request. The Saved edit link retained its Saved status context. Found and fixed an AccountMenu stale-origin bug: opening Notifications after a `history.replaceState` filter/mode change now recomputes the native link at activation, retaining current filters rather than the mount-time URL. Actual destination and Close link both preserve **Requested + Cancelled + page 1**.
- Phone checks recorded both **360/345** (classic scrollbar) and **360/360** (overlay scrollbar) viewport/document widths; the document never exceeded its client width. The six-thumbnail strip intentionally scrolls horizontally inside its own 294px region. This does not claim physical-device performance or complete keyboard/drag coverage.
- Transient image/rule read timeouts were actually observed; an explicit retry recovered the current Navy/revision-2 preview without losing draft geometry. Bounded diagnostic reads found an idle runtime database connection in one sample and no console events in the retained ten-minute Vercel window; they do not prove a latency cause or clean production performance. No global pool/accepted Finder path was changed and no load test was rerun.

The full FR/BR/SC audit above remains the completion boundary. In particular, **S21 subject segmentation, S23 personal AI, assessed/assigned collaboration, imported-source confirmation and actual order/fee consumption are not marked complete**.

- **Final code after memory bound:** `205c6c853f4606e6bc787fb17f67b2eb59a45c98`, [CI 41949624100](https://github.com/ankhanhwork/weavelink-project/actions/runs/41949624100): typecheck, both builds and **118/118 tests, zero failures**. Storefront `dpl_3QUaKLsGWTZa4UwWnR9RsBXTjeD4` and Staff `dpl_6ctnPWFQHU8BzMy7zEjUeMT2H3zV` are Ready on this exact SHA. Preview artwork bitmaps are capped at 512px on their longest edge; full-resolution intermediates close even if resize fails, while original upload/save files remain unchanged. Gallery cards defer private reads until near the viewport. No new library, thumbnail service, bucket or image persistence was introduced.
- Real final inbox completed with zero notifications; Close returned to the exact Requested/Cancelled/page-1 URL. The actual S26 Cancelled detail retained the same return target and Back navigated to that filtered gallery. No further save/request mutation occurred. Final SQL counts remain **54 products / 104 product versions / 3 synthetic design versions / 2 requests**.
- Existing Storage follow-up remains explicitly unverified: rejection of a second PUT using a still-valid signed upload URL and the owner's staging-cleanup policy. Database snapshot immutability/RLS tests do not by themselves certify object-store overwrite semantics. No cleanup/delete job or new production integration was added to conceal this gap.

## 49. R3 continuation: assessment boundary and conditional AI authorization — 2026-11-05

Owner requested full R3 completion and separately authorized at most one synthetic-only Try-on evaluation, conditional on verified sufficient free credit, with no purchase or personal images. Authorization is not permission to ignore the free-credit condition. MCP readback confirms draft fDPZ0Vw7dzRLqciy inactive, caller-disabled, timeout 120 seconds and disabled execution/progress retention. Gateway coverage is available but provides no balance/expiry. The current n8n web UI requires sign-in; owner is logging in. No AI evaluation has run and the one permitted attempt remains unused. No workflow was changed.

Read-only Supabase inventory confirms no consultations, assignments, classified-lead or organization tables in app_private; only the existing design tables are present. MFG-08 canonical schema and S27/S29 require verified Customer linkage/classification/current owner before assisted work. No default classification or synthetic assignment was invented.

Commit 6f45351db37ea8a9553296bfc1b45dfd907f854d prepares the shared assessment input boundary: separate review/reject/assess inputs, current positive version, trimmed Unicode rationale/rejection limits, Simple fee exactly zero, Complex integer fee 1..9999999999 VND, and rejection of client authority/assignment fields. This is an integration contract, not an exposed assessment API or completed service flow. No DB mutation or UI action was added. Cloud CI 41950866027 passed typecheck, both builds and 120/120 tests. No local app/test/build ran. Continue CRM prerequisite and transaction implementation, Storage verification and AI-credit readback; R3 remains open.

## 50. Quyết định phạm vi: loại MFG-12 khỏi triển khai — 2026-11-05

Chủ dự án quyết định **không triển khai MFG-12 (System Operations: S49 cấu hình/backup/restore, S50 log viewer)**.

- Lý do: MFG-12 là Won't của MVP (`docs/prd.md`: một admin login và cấu hình `.env` là đủ ở giai đoạn đầu). Dự án dùng Supabase gói miễn phí, không có PITR hay lưu trữ transaction log liên tục, nên FR-005 và BR-003 (restore tới watermark qua chuỗi log liên tục) không thể đáp ứng, và §8 cấm nút backup giả.
- Ảnh hưởng: R9 không thực hiện; R10 và coverage ledger đánh dấu F-SYS-001–008 là **Out of scope (owner decision)**, không phải Done. Không tạo S49/S50, bảng `SystemConfig`/`Backup`/restore journal, hay nút backup/restore.
- Giữ nguyên: `docs/spec/specs/spec-MFG-12.md`, `docs/prd.md` và `data/` không bị sửa. Audit/outbox nền dùng từ R1 vẫn tiếp tục như hạ tầng nội bộ cho các module khác; cấu hình tiếp tục qua biến môi trường (`.env`, Vercel env).
- Mở lại khi: nâng gói Supabase hỗ trợ PITR hoặc chủ dự án yêu cầu sửa FR-005 bằng thay đổi spec cụ thể.

## 50. R3 synthetic Try-on test — 05/11/2026

Gateway UI showed $1.96 trial credit and required a paid upgrade for top-up/auto-top-up. Replaced retired GPT Image 1 with Gateway-listed GPT Image 2.5 Sunburst in the inactive synthetic workflow and synchronized local JSON and SDK. One authorized n8n test used a male synthetic preset and Navy polo front canvas from the real Preview. Only the trigger was pinned. n8n returned success (execution 6). Disabled payload saving prevented output readback, and the displayed credit stayed $1.96. The result supports workflow test completion. Visual fidelity, provider usage attribution, managed binary retention and the personal-photo app flow remain unverified. The authorized one-attempt allowance is consumed. R3 remains open.

## 51. R3 cloud Storage write-once check — 05/11/2026

- On the project's private `design-images` bucket, used the same signing request as the deployed MFG-05 handler for a fresh synthetic JPEG. Sign and first PUT returned 200. A second PUT with changed bytes of the same size and `x-upsert: true` returned 400. Authenticated Storage read returned 200 and SHA-256 still matched the original. Public object read returned 400.
- Supabase SQL confirmed the staging object `8c14ae76-9ec3-49f3-b5b3-2c7768643c68.jpg` exists, has no registered asset, and the design version count remains three. The synthetic staging object remains private. This test did not verify staging expiry or cleanup.
- The demo login on Storefront Preview returned 401. The direct Storage probe covers the write-once boundary. A fresh authenticated Preview sign/upload/read remains unverified in this pass.
- Supabase still lacks `app_private.consultations` and `app_private.customer_assignments`. Keep the §48/§49 contracts for CRM and order checkout. The n8n Gateway currently covers image edit but lists no dedicated subject-segmentation operation. [Hugging Face documents a mask API](https://huggingface.co/docs/inference-providers/tasks/image-segmentation) and [limited trial credit](https://huggingface.co/docs/inference-providers/pricing). Eligibility, image handling and suitable output have not been verified on a connected account. The one authorized Try-on remains recorded in §50.
- Files changed: `docs/development-plan.md` updates the FR-003 evidence and gates. `docs/build/build-log.md` records the cloud probe. No source, schema or workflow changes in this check.

## 52. R3 synthetic Try-on visual readback — 05/11/2026

- The owner authorized another n8n run. The signed-in Gateway UI showed USD 1.93 in trial credit with 12 days left and paid upgrade required for top-up and auto-top-up.
- Ran the inactive draft `fDPZ0Vw7dzRLqciy` once, pinning only the synthetic input. Execution 7 returned one PNG (1024 × 1536, 1,940,523 bytes) in approximately 16 seconds. Compared it against the two existing Preview fixtures. The output shows the navy polo, recognizable pose and face, and the small shirt graphic on the left chest. The crop, garment shading and exact artwork size/detail differ. This is visual evidence for the synthetic evaluation only.
- Temporarily retained the synthetic execution to read the result. Restored and verified the original inactive graph and settings, including disabled execution payload saving and caller policy `none`. Execution 7 may remain in n8n history. The portable JSON and SDK still match the restored configuration. The refreshed trial balance showed USD 1.91. No credit was purchased.
- FR-016/SC-006 remain partial. S23 still needs authenticated consent, quotas and concurrency, stale result handling, session disposal and provider retention verification before accepting personal photos. S21 segmentation and the §48 CRM/checkout dependencies remain separate.

## 53. R3 n8n input rejection checks — 05/11/2026

- Ran three authorized negative cases against the inactive synthetic Try-on workflow with only the trigger pinned. Execution 8 rejected missing `owner_authorized`. Execution 9 rejected `synthetic_only: false`. Execution 10 rejected invalid PNG bytes. Each stopped at the input validation node, before the provider node. No real image was submitted in these cases.
- Together with execution 7 (§52), this verifies the synthetic workflow's success and input rejection paths. The test flag is not the S23 customer consent flow. Personal-photo handling, S21 segmentation, CRM and checkout remain subject to the gates in §48 and §52.

## 54. R3 S21 original artwork restore fix — 05/11/2026

- Commit `557c9136` restores the original artwork state as a unit. Processed Blob and upload state cannot leak into the restored original. Replacing or restoring a processed image also revokes the superseded object URL while preserving the current draft's original.
- [GitHub Actions 41976178612](https://github.com/ankhanhwork/weavelink-project/actions/runs/41976178612) passed typecheck, build and tests. Vercel confirmed the dev alias serves that commit. On authenticated Preview, reopened the existing synthetic v3, ran solid removal, applied the result and restored the original. The draft kept geometry 190/80/70/70 mm, used a private artwork reference again and remained unsaved. No new version was written. The failed-save staging ticket scenario and phone-width interaction were not repeated on this commit.
- The approved prototype branch uses loopback rembg for subject segmentation. The connected n8n image-edit test does not provide a detail-preserving segmentation mask. S21 segmentation still requires a suitable online service. S23 personal processing and CRM/checkout keep their existing §48/§52 acceptance gates.

## 55. R3 S21 saved artwork links — 05/11/2026

- Commit `49e7757b` validates the S21 query and preserves it through login. The workspace opens the review only after an authenticated design read returns a matching placement. Invalid or unrelated assets cannot start a review. Apply and Cancel remove the modal query.
- [GitHub Actions 41978431808](https://github.com/ankhanhwork/weavelink-project/actions/runs/41978431808) passed typecheck, build and tests. Vercel confirmed the dev alias serves this commit. The authenticated browser timed out navigating the new URL. A direct HTTP request reached Vercel protection and the connector fetch was rejected because it may create a temporary access link. The owned and unrelated artwork deep links still need interactive verification. Phone verification was waived by the owner.
- This slice covers saved artwork links. In-memory uploads cannot be reconstructed from a URL. Subject segmentation, personal Try-on, CRM and checkout keep the earlier acceptance gates.

## 56. R3 S21 sign-in return and desktop deep-link verification — 05/11/2026

- Commit `cc0ec4e7` allows the S21 modal parameters through the Customer return-path filter only as a valid pair for a saved design in design mode. Added positive and negative cases for malformed, missing, duplicated and wrong-mode parameters. [GitHub Actions 41979376370](https://github.com/ankhanhwork/weavelink-project/actions/runs/41979376370) passed.
- Vercel dev alias resolved to the new commit. In an authenticated desktop browser, the owned v3 artwork link opened the S21 modal. Cancel closed it, removed the modal query and left version 3 unchanged. An unrelated UUID showed the safe artwork-not-found message and did not open a modal. The login return-path contract was checked in CI. A full sign-out/sign-in round trip was not repeated. The owner waived phone testing.
- S21 subject segmentation can use an authenticated HTTP Request node in n8n. The connected Gateway has no dedicated segmentation operation. The owner reported the remove.bg shutdown notice on 06/11/2026; do not start a new remove.bg integration. A replacement provider and alpha/detail evidence are still required before enabling Subject mode.

## 57. R3 handoff before other roadmap releases — 06/11/2026

R3 is **not complete**. Merge the already-pushed R3 commits from `dev` into `main` when ready, then create later release branches from the updated `main`. Do not mark MFG-04 or R2 complete as a result of starting R3.

Remaining MFG-05 gates:

- **S21 subject segmentation:** paused pending a replacement provider. On 06/11/2026 the owner reported the remove.bg notice that its standalone service is scheduled to end on 01/12/2026 at 09:00 CET. Do not create a new remove.bg integration. Choose a supported provider, verify API access/data retention/free quota, then test alpha and artwork detail using synthetic input before enabling the mode. Solid-background removal, review/apply/cancel/restore, and saved-artwork deep links are implemented and verified.
- **S23 personal-photo AI:** the synthetic n8n draft has success and rejection-path evidence, but personal photo consent, authenticated quotas/concurrency, stale-result cancellation/disposal and provider retention are not implemented or accepted. Keep the workflow inactive and personal inputs unavailable until those controls and disclosures are verified.
- **MFG-08 collaboration:** assessment input contract exists; CRM consultation/classification/current-assignment modules are absent from the live database. Implement and verify the shared request lock, assessment/fee acceptance/assignment, consultant versions, customer feedback/approval and replies with the owning MFG-08 module. Do not invent assignment or fake the staff flow.
- **MFG-06/09 order handoff:** preserve the exact design/version/print-area contract. Verify actual size eligibility, immutable order snapshot and design-service lineage fee through the owning checkout module. No order or fee is claimed complete here.
- **Storage lifecycle:** write-once upload behavior is verified. Authenticated application sign/upload/read and the owner-approved policy for unregistered staging object expiry/cleanup remain unverified.
- **Email:** secondary email delivery remains owner-deferred; durable in-app notifications are the current verified channel.

Last R3 commit on `dev`: `cc0ec4e755fc3b45a59b98588df67bfe1e98166d`. The code commits are already pushed. This handoff adds no implementation or schema. Existing source-of-truth spec and data files remain unchanged.

## 58. R4–R8 implementation preflight — 2026-11-06

The owner requested R4–R8 in one session. The source audit confirms these are not ready to mark complete: R3 remains open; no runtime order/payment, CRM, contract, production-planning or analytics service is present; and the §57 handoff identifies missing live MFG-08 tables and exact MFG-06/09 checkout handoff. The owning module specifications and S30–S47 screen mockups remain authoritative; no requirement or mockup was changed.

- Implemented a **local MFG-06/07 domain foundation only** in `packages/domain/orders/model.ts`: canonical MVP states, successive transition/evidence gates, BR-019 cancellation eligibility and integer-VND deposit/balance calculations. This module is not wired to persistence, an API, either portal or a payment provider; do not count it as an order flow or R4 acceptance.
- Local verification: `npm test` passed 124/124 tests; `npm run typecheck` passed for both applications and shared auth package; `npm run build` completed for Staff and Storefront. No staging/browser/UAT acceptance was performed.
- This task made **zero n8n executions**. The requested ceiling of 30 is not evidence of remaining provider credits; existing §47–§53 records describe prior account usage and the Try-on flow is still inactive. Do not execute either workflow as a substitute for an R4–R8 backend.
- R4 remains blocked on a reviewed Postgres migration/roles/policies and runtime operations, S30–S40 customer/staff flows, fixed-template PDF storage/signature evidence, and configured VNPay sandbox IPN/reconciliation. R5 requires verified MFG-08 classification, ownership and assignment tables before assessment/fee acceptance or staff design collaboration is enabled. R6 full refunds, timers, Overdue and signing challenge remain distinct from MVP BR-019. R7 remains dependent on reviewed MFG-10 calendar/capacity and human approval gates. R8 remains dependent on approved S21 segmentation, S23 personal-photo retention/consent controls, analytics source events/aggregates and a selected AI provider; no mock data may be presented as live metrics.
- The checkout was already on `dev` with unrelated staged/uncommitted work. It was preserved; no branch switch, commit, push, cloud migration, deploy, credential change or provider run was made. Continue after the owner integrates the dirty work and establishes the required release branch from updated `main`.

This is a preflight and isolated domain slice, **not completion of R4, R5, R6, R7 or R8**. Next implementation must continue in dependency order with database contract/migration and idempotent MFG-06 operations before storefront/staff screens or provider verification.

## 59. R4–R8 implementation continuation — 2026-11-06 (checkpoint superseded by §60)

At this checkpoint the owner had clarified that payment is a visibly simulated, in-app classroom interface; no VNPay credentials or live provider calls are wanted. The local order implementation was not yet connected or applied. The later Supabase MCP verification and R4 progress in §60 supersede those connection and migration statements. Approved specs were not edited.

- The classroom payment remains internal simulation only and cannot contact a bank/VNPay. The order API now uses owner-scoped reads, server-derived quote snapshots, idempotency and explicit workflow gates; see §60 for what is verified and what is still incomplete.
- MFG-09 fixed-template PDF/private storage, sample-revision history, notifications and several S30–S40 requirements remain open. R4 is not accepted. R5–R8 are outside this follow-up and are not implemented or accepted.
- The then-current local checks were typecheck, 124/124 tests and both builds; no external browser/UAT/deploy or n8n workflow execution was part of that checkpoint. §60 records the newer verification.

## 60. R4 order-flow implementation status — 2026-11-07

Supabase project `weavelink-database` is connected and the four MFG-06 migrations are present in its migration history: `20261107005429`, `20261107005935`, `20261107010437` and `20261107010958`. The matching local filenames preserve this applied history. Live inspection confirmed the order, quote, contract, payment and event tables exist, RLS is enabled on these tables, and they currently contain no orders. A rollback-only `weavelink_orders` role insert/query check passed earlier in this session; this is database-contract evidence, not authenticated browser acceptance.

- Customer flow now covers S30 create/quote, S33 quote review, S34 order list, S35 order detail, digital approval, MVP cancellation, sample approval, contract acknowledgement and internal simulated deposit/balance. Both quote and submission revalidate selected sizes against immutable design geometry. Digital and sample approval reject stale design/product versions. Payment is a classroom simulation and never calls VNPay.
- Staff flow covers the S36 order list and S37 order detail, with Sales Admin-only sample start/dispatch, production start, goods shipment, delivery evidence, receipt confirmation on behalf of the Customer and demo-contract generation. The storefront and staff server routes enforce their respective sessions/role and execute against the restricted order role.
- R4 remains **open** against the approved Must requirements. Sample revision/new immutable design and quote cycle is not implemented. Contract is currently inline text: private PDF rendering/storage and expiring authorized downloads are not implemented. Order/contract notifications and S13 projections are not emitted. Delivery estimates, balance due date, zero-balance auto-completion, receipt evidence/receipt artifact, and several list filters/visual details remain incomplete. No browser/UAT has verified the supplied S30–S37 mockups end to end.
- Supabase security advisor currently reports a critical RLS-disabled table, `app_private.order_number_counters`. MCP explicitly requires the owner to choose the policy and says not to apply remediation automatically. Suggested enablement is `ALTER TABLE "app_private"."order_number_counters" ENABLE ROW LEVEL SECURITY;`; decide/add the needed policy before production. The MFG-06 runtime relies on this private table for serialized order numbering.
- R5–R8 remain outside this R4 continuation and are not claimed implemented. No n8n workflow execution was needed or made; no deploy, commit or push was made. Existing uncommitted workspace changes were preserved.

Verification in this continuation: final `npm run typecheck` passed for all workspaces; `npm test` passed 125/125; both apps passed production builds after adding S37 and geometry/snapshot validation; `git diff --check` passed. No browser/UAT acceptance is inferred. The final status is recorded in build-log entry 60.

## 61. R4 order flow completion pass — 2026-11-07

R4 is implemented through the classroom order lifecycle with the approved no-provider payment simulation. The final schema migration `20261107020938_mfg06_r4_completion` is applied to Supabase project `teuzimpjbapkmovepmlc`; the local migration filename matches the applied version. Cloud verification confirms the new sample/order/quote/contract columns and RLS policies, a private `contracts` Storage bucket limited to 10 MiB `application/pdf`, Security advisor with no lint findings, and zero order rows after verification. The migration did not seed or create test orders.

- Customer S30/S33/S34/S35 now includes server-priced checkout, geometry checks, idempotent submission, order detail/timeline, digital and physical sample approval, sample-revision reason/history, immutable buyer/delivery/quantity snapshots for revision quotes, pre-deposit cancellation, contract review/sign acknowledgement and simulated deposit/balance. Revision quoting requires a changed saved design and revalidates the current design/product/price before consumption.
- Staff S36/S37 now records sample cycles, shipping/tracking and optional date estimates, production/shipment, delivery evidence and receipt on behalf. Receipt sets the seven-calendar-day balance deadline; the zero-balance path records receipt and completes. Staff contract generation requires the currently approved sample and writes a Vietnamese fixed-template PDF to private Storage, with SHA-256 evidence and owner-authorized five-minute downloads.
- Order lifecycle events create outbox records and in-app notices. S13 target opening rechecks Customer ownership or active Sales Admin capability. Order data and sample rows remain RLS protected.
- Classroom payment is intentionally simulated per the owner’s instruction; no VNPay credential or n8n execution was used. This satisfies the course demo flow but does not verify the broader PRD’s live VNPay/IPN provider behavior.
- R4 still needs authenticated browser/UAT against the supplied S30–S40 screenshots and an owner acceptance pass. Sales read-only access for assigned orders is not enabled: the current checkout has no verified MFG-08 assignment relation, so exposing all orders to Sales would be unsafe. The PRD’s assigned-Sales behavior remains pending that upstream CRM dependency.

Verification: `npm run typecheck` passed; `npm test` passed 130/130; Storefront and Staff production builds passed; `git diff --check` passed. Supabase migration history reports version `20261107020938`; the Storage environment variable names are present locally (values were not printed). Performance advisor still reports informational/unindexed foreign-key and existing RLS-initplan findings; no destructive remediation was applied.

| Changed file | Reason |
|---|---|
| `supabase/migrations/20261107020938_mfg06_r4_completion.sql` | Add sample-revision history, delivery/contract snapshots, private PDF bucket and scoped policies; applied to the connected Supabase project. |
| `apps/storefront/src/lib/orders.ts`, `apps/storefront/src/app/orders/`, `apps/storefront/src/app/api/orders/` | Complete revision quote, order approval, signing, receipt/deadline and private contract-download paths. |
| `apps/staff/src/lib/order-operations.ts`, `apps/staff/src/lib/contract-pdf.ts`, `apps/staff/src/app/admin/orders/`, `apps/staff/src/app/api/admin/orders/` | Add sample cycle/fulfillment handling, fixed-template PDF generation and staff-authorized contract download. |
| `packages/auth/src/storage.ts`, `packages/auth/src/notifications.ts`, `packages/domain/orders/events.ts` | Reuse private Storage safely and deliver/re-authorize order notifications. |
| `tests/contract-pdf.test.mjs`, `tests/storage.test.mjs`, `tests/notifications.test.mjs` | Verify PDF output, private signed download behavior and order target ownership. |
| `apps/staff/package.json`, `package-lock.json`, `apps/staff/next.config.mjs` | Pin PDF/font dependencies and include server-side font assets in the Staff build output. |
| `docs/development-plan.md`, `docs/build/build-log.md` | Record cloud migration, verification, owner-selected simulated payment, and remaining acceptance gates. |

S40 payment is a dedicated `/orders/{id}/payment` route with order snapshot, deposit/balance due amount, attempt history, and local success/failure controls. S35 now routes pending attempts back to that screen. Final verification after this UI correction: `npm run typecheck` passed, `npm test` passed 130/130, `npm run build` passed for Staff and Storefront, and `git diff --check` passed.

## Active deployment entry points — 2026-11-07

- Storefront production: https://weavelink-storefront.vercel.app/
- Storefront deployment URL supplied by owner (revision not yet verified): https://weavelink-storefront-ldp4bor0o-ankhanh2305-2316s-projects.vercel.app/
- Staff production: https://weavelink-staff.vercel.app/
- Staff deployment URL supplied by owner (revision not yet verified): https://weavelink-staff-bkcg8lhjq-ankhanh2305-2316s-projects.vercel.app/

## R4 checkout placement follow-up — 2026-11-07

The owner confirmed the design is saved. Inspection showed its `configuration_json` contains option selections while the two artwork placements are stored in `app_private.design_placements`, as intended by the normalized model. Quote creation and final order submission incorrectly expected placements inside the JSON; they now load the exact current design-version placements and use those rows for physical fit validation and print-side surcharges. Validation passed: typecheck, all 130 tests, both production builds and diff check. Browser UAT must be repeated on the deployment built from this fix.

A second authenticated Preview attempt on the saved design reached quote calculation and exposed an option-schema mismatch: the saved print-method value is an ID, and `product_options` links support using `print_method_id`; print methods are not surcharge rows. Quote creation and final submission now validate the method linkage and sum material plus selected side surcharges only. Local validation passed: typecheck, 130 tests, both production builds and diff check.

Authenticated Preview UAT successfully quoted the saved v4 design (10 size-M pieces; merchandise 1,750,000 VND; shipping 30,000 VND; total 1,780,000 VND). Final submission then returned `ORDER_UNAVAILABLE`. Supabase Postgres logs identified a missing closing parenthesis in two JSON aggregation expressions in the submission query; both were fixed. Typecheck, all 130 tests, both app builds and diff check pass after the correction. Retry final order submission on the deployment built from this change.

The retry showed the SQL was now parsing but selected `p.name`, which is not a `products` column. Supabase logs identified the hint to use `pv.name`; corrected the source query. No order row was created on the failed request. Typecheck, 130 tests, both builds and diff check pass; final Preview retry remains.

Supabase logs then showed `permission denied for table designs` on `FOR SHARE` in final order revalidation. Live grant inspection confirmed the `weavelink_orders` role has SELECT only, intentionally preserving immutable design/catalog data. Removed the row lock instead of granting writes; stale snapshots remain blocked at digital approval. Typecheck, all 130 tests, both builds and diff check passed; deployment retry is next.

Supabase Postgres logs from the last retry showed the final insert had an ambiguous parameter type (`integer` versus `bigint`) for merchandise subtotal plus shipping. Cast both operands of the total expression to bigint. The quote stayed unconsumed and no order was created by the failed request. Typecheck, 130 tests, both builds and diff check pass; deploy and retry the same quote.

The next Preview retry reached order event recording but notification fan-out failed because a UUID outbox event ID was inferred as text across a `UNION`. Both branches now cast the event ID to UUID, preventing the notification trigger from rolling back order creation. Typecheck, all 130 tests, and both builds pass. Authenticated Preview UAT then created `SO-2026-0001` (1,780,000 VND, `AwaitingDigitalApproval`); Supabase confirms the order row and consumed quote. R4 customer quote-to-order submission now passes in the `dev` Preview. Subsequent Sales/Admin lifecycle stages remain separate acceptance work.

## 62. R4 authenticated Preview UAT — 2026-11-07

Authenticated Customer and Staff UAT completed on the `dev` Preview against `SO-2026-0001`. The order reached `Completed` after customer digital/sample approval, staff sample dispatch and contract generation, customer demo-contract acknowledgement, a failed deposit attempt followed by a successful retry, staff production/shipment and synthetic delivery evidence, customer receipt confirmation, and successful balance simulation. Supabase independently confirms total 1,780,000 VND, deposit and balance 890,000 VND each, one sample cycle, one contract and payment attempts Failed/Succeeded/Succeeded. No real payment provider was contacted.

UAT exposed two runtime gaps and both were corrected: payment attempts lacked a narrowly scoped RLS UPDATE policy to settle their owner's attempt; the private contract GET route rejected navigation without an `Origin` header. The RLS policy is applied and captured in `supabase/migrations/20261107124318_payment_attempt_owner_settlement.sql`. The download route still requires an active Customer session and verifies the contract belongs to the requested order and customer; it no longer requires `Origin` for this read-only GET.

Local checks after the download fix: typecheck passed, tests 130/130 passed, Staff and Storefront production builds passed, and `git diff --check` passed. The migration is applied in the connected Supabase project. Core customer/staff lifecycle UAT passes, including a successful authorized redirect to the expiring private PDF URL on the corrected Preview. Assigned-Sales CRM behavior and live VNPay/IPN are outside this verified slice; payment is intentionally simulated as directed.

## 63. Assigned Sales order access — 2026-11-07

Added the minimal active customer-assignment relation required for MFG-07, with one existing synthetic demo assignment. Sales can read orders and related lifecycle/payment/sample/contract metadata only for actively assigned customers; Sales Admin retains the existing operational scope. Sales order actions and contract PDF download remain denied. The migrations `20261107125950_mfg07_assigned_sales_order_scope` and `20261107131113_mfg07_sales_order_event_write_guard` are applied to the connected Supabase project and are present locally.

Verification: live RLS query as Sales returned one assigned order and zero unrelated-customer orders; a live write check confirmed Sales cannot add order events or update orders. Security Advisor returned no findings. Automated checks passed (132/132 tests, typecheck and both production builds). Authenticated Preview UAT on deployment commit `853bef0d` verified the seeded Sales user can sign in, sees `SO-2026-0001`, and opens its detail page; no action or PDF-download control is exposed in the UI. A direct API action denial is covered by the automated test. Demo payment remains synthetic; live VNPay/IPN and unassigned Sales views were not exercised.

| Changed file | Reason |
|---|---|
| `supabase/migrations/20261107125950_mfg07_assigned_sales_order_scope.sql`, `supabase/migrations/20261107131113_mfg07_sales_order_event_write_guard.sql` | Add and constrain active assignment-based Sales visibility and event writes. |
| `apps/staff/src/lib/order-operations.ts`, `apps/staff/src/app/admin/orders/` | Scope order reads by role and hide Sales operation/contract download controls. |
| `tests/staff-order-scope.test.mjs` | Check assigned Sales read scope and denied mutation. |
| `docs/development-plan.md`, `docs/build/build-log.md` | Record migration, live checks, Preview UAT and remaining limits. |
