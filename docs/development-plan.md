# WeaveLink — Kế hoạch phát triển toàn hệ thống

Ngày: 2026-10-27. Trạng thái: stack, hai deployment và roadmap đã được chủ dự án duyệt; scaffold được cho phép. Các mốc tích hợp vẫn cần bằng chứng thực tế.

Storefront và Staff CRM là hai website có domain, application root và Vercel project riêng trong cùng repository. Chốt Next.js, React, TypeScript, HTML/CSS, npm workspaces, Supabase, n8n và Vercel. Supabase Auth còn cần chứng minh tương thích với spec.

## 1. Mục tiêu và căn cứ

Phát triển toàn bộ hành vi đã định nghĩa của MFG-01 đến MFG-12, qua hai giao diện Storefront và Staff CRM. Must/Should/Could/Won't tiếp tục là nhãn ưu tiên của bài nộp MVP; không dùng Won't của MVP để loại MFG-12 khỏi sản phẩm đầy đủ.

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
| R9 — Operations đầy đủ | MFG-12 S49/S50 trên nền backup đã kiểm chứng | Cấu hình atomic, redacted logs; diễn tập DB + assets + log replay + external payment journal; chứng minh không settle/refund hai lần |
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
- Upload asset lớn đi qua cơ chế upload được cấp quyền tới Storage/quarantine, rồi kiểm tra MIME/size/scan/finalization trước khi dùng. Không gửi tất cả ảnh qua Function; Vercel hiện giới hạn payload Function 4.5 MB: https://vercel.com/docs/functions/limitations.
- Không chạy vòng lặp worker sống mãi trong request; jobs có checkpoint/retry và endpoint trả job ID.
- Khi release: CI -> migration review/backup -> migration tương thích -> deploy từng app -> smoke test hai portal/provider -> ghi commit/version của cả hai. Hai deployments không atomic: schema/contracts phải tương thích với phiên bản đang chạy của app còn lại; migration chạy một lần qua luồng riêng, không từ build của từng app. Rollback ứng dụng không mặc nhiên rollback DB; chuẩn bị cách phục hồi migration trước khi chạy.
- Không có secret trong repo hay tin nhắn: local .env, env của hosting và credential store n8n. .env.example chỉ ghi tên và giá trị giả.

### Điều kiện MFG-12

Supabase database backups không chứa các object Storage, nên phải có phương án bảo vệ assets riêng. PITR và các gói dịch vụ cần kiểm tra thực tế trước khi cam kết ngân sách: https://supabase.com/docs/guides/platform/backups.

R0/R1 phải thử khả năng phục hồi tới watermark, kiểm tra thiếu/corrupt log, bảo vệ journal khỏi snapshot restore và đối soát lại payment events. Nếu dịch vụ hiện chọn không cho đáp ứng contract, trình phương án hạ tầng bổ sung hoặc thay đổi spec cụ thể để người dùng duyệt. Không thay yêu cầu bằng một nút backup giả, không tuyên bố toàn hệ thống hoàn thành khi phần này còn chặn.

## 9. Phân công 6 người kiểm thử và sửa

Đây là phân nhóm đề xuất, chưa gán tên; MFG-05/06/10 nặng hơn các MFG khác nên cân bằng bằng test cases, không chỉ đếm hai MFG/người.

| Người | QA chính | Điểm giao với module khác |
|---|---|---|
| 1 — chủ dự án/integration owner | MFG-01, MFG-02 | Hai portal, recovery/session, quyền toàn hệ thống |
| 2 | MFG-03, MFG-12 | Staff lifecycle, cấu hình, logs, restore với người 1 |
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
- Generated three fictional garment illustrations for the Published seed product versions under apps/storefront/demo-assets. Images were copied into the workspace; PNG signature, dimensions, 10 MiB limit and decoder integrity were checked. They are demo images, not verified real product photographs. They have not been uploaded, connected to asset metadata or independently malware-scanned; any eventual UI must label them as illustrations.
- Added tools/check_catalog_seed.py: reads, validates and converts the source CSVs into SQL ending in ROLLBACK, not an importer. It checks selected required Published fields, asset metadata, sizes, colours, materials, images and 1–10 nonoverlapping price tiers starting at 1. Run generated SQL as administrator against an empty test/development catalog. The test shows three visible Published products, six visible image metadata references, six materials and nine tiers; all test data rolls back. Asset metadata marked Safe in the seed is synthetic and is not evidence of uploaded or scanned image bytes.

### Evidence and remaining work

catalog_options.sql and catalog-query.test.mjs were written red first, then pass. Tests verify hidden/current version boundaries, safe metadata joins, nonnegative tier prices, restricted role, paginated totals, rejected unknown categories, malformed/missing detail and integer VND. The full npm suite passed 22/22 after build; typecheck and builds passed; catalog foundation/options and identity SQL suites passed; Security Advisor reports no findings. A real restricted Node connection queried the empty development catalog successfully. Mocked query tests do not demonstrate populated real application HTTP behavior.

No product or asset seed rows were committed, and /catalog remains 404. Connect the generated images to a secure delivery mechanism, verify the required scanning process, implement the seed importer, product publication completeness/lifecycle, version immutability, tier overlap/max-count enforcement at mutation time, full filter/search, APIs and UI before releasing catalog. Product metadata contains potentially incomplete Drafts; no untrusted code has write access. Avoid marking demo assets Safe without validating actual bytes and the chosen scanning process. Return to email and recovery later.


## 19. Demo catalog, registration delivery foundation and deployment handoff — 2026-10-28

This section supersedes the status statements in sections 16–18. The owner approved 10 registration requests per IP per hour and asked to push the current work to GitHub branch `dev` for self-managed Vercel deployment.

- Development database: eleven migrations applied; six synthetic products including three Published. Three generated illustrations were validated and scanned, are labelled demo, and are served from the storefront project through a restricted image route. Published catalog list/detail routes and screens work locally against the development database. Staff catalog administration, lifecycle enforcement, full search and filters, and Storage remain incomplete.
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
