# Đồng bộ spec với website: file điều phối

Gửi Claude đúng tin nhắn sau, trong một phiên mở ở thư mục chính của repo:

```text
Chạy theo @docs/build/spec-sync-runner.md. Tôi cho phép bạn tự tạo session mới cho từng bước, sửa docs/spec/, docs/prd.md, data/ (trừ data/seed/), tạo nhánh, commit, push nhánh đó, mở PR vào dev và cài Chromium cho Playwright nếu thiếu. Giảng viên đã cho phép cập nhật spec theo website. Giữ mật khẩu tài khoản demo trong weavelink-guideline.md vì giảng viên cần để chấm bài.
```

## 1. Việc của phiên điều phối

Bạn là phiên điều phối. Không tự sửa spec; giao từng bước ở mục 3 cho một session mới.

1. Trước bước 0: nếu `git status` có thay đổi chưa commit ngoài file này, hỏi người dùng một lần rồi mới làm tiếp. Không bỏ thay đổi nào.
2. Mỗi bước gọi `start_session` với `initiation: "user_asked"`, `context: "fresh"`, `use_worktree: false`, `title: "Spec sync N: <tên bước>"`. Prompt gồm toàn bộ mục 2, rồi đến đoạn của bước đó ở mục 3.
3. Chạy tuần tự, mỗi lúc chỉ một session. Sau khi tạo thì kết thúc lượt và chờ báo cáo, không thăm dò.
4. Khi nhận báo cáo: kiểm tra `git log`, `git status`, mở vài file đã sửa và đối chiếu với code. Đạt "Xong khi" thì sang bước sau. Chưa đạt thì dùng `SendMessage` yêu cầu chính session đó sửa, tối đa 2 lần; vẫn chưa đạt thì dừng và báo người dùng.
5. Nếu không tạo được session dùng chung thư mục này, chạy từng bước bằng subagent (công cụ Agent), vẫn tuần tự. Không dùng worktree riêng.
6. Sau bước 8: ghi một mục vào `docs/build/build-log.md` theo AGENTS.md, commit, push nhánh, mở PR vào `dev`. Không merge. Báo người dùng link PR, mục "Cần hỏi" còn mở và ảnh chưa chụp được.

## 2. Quy tắc chung (chép vào đầu mọi prompt)

```text
Người dùng cho phép sửa docs/spec/, docs/prd.md và data/ (trừ data/seed/) để spec khớp website hiện tại; giảng viên đã đồng ý.
Nhánh làm việc: dev-long-spec-sync. Làm trong thư mục hiện tại, không tạo nhánh hay worktree khác (trừ bước 0 tạo nhánh này).
- Code hiện tại là chuẩn. Không bịa tính năng hay business rule. Không sửa code ứng dụng.
- Chỗ code có vẻ là lỗi chứ không phải chủ ý: ghi vào mục "Cần hỏi" trong docs/build/spec-sync.md, không đưa vào spec, rồi làm tiếp.
- Không dừng để hỏi và không gửi tin nhắn cho session khác. Việc cần người quyết định cũng ghi vào "Cần hỏi".
- Giữ nguyên ID (S, FR, BR, UC), văn phong tiếng Anh và cấu trúc file.
- Thanh toán là mô phỏng; email ghi đúng hiện trạng.
- Bỏ qua /mockup-3d vì là prototype.
- Không ghi mật khẩu, khoá hay dữ liệu cá nhân thật vào file nào. Ngoại lệ: weavelink-guideline.md được giữ mật khẩu tài khoản demo vì giảng viên cần để chấm bài; không xoá bảng đó.
- Đọc docs/build/spec-sync.md trước khi làm (nếu đã có). Xong thì đánh dấu bước trong file đó và commit đúng những file đã sửa.
- Làm xong hết trong lượt này, không để tác vụ chạy nền. Kết thúc bằng báo cáo: đã sửa gì, commit nào, còn gì chưa làm.
```

## 3. Các bước

### Bước 0: Chuẩn bị
Xong khi: có `docs/build/spec-sync.md` với danh sách chỗ lệch.

```text
git switch dev, git pull --ff-only, tạo nhánh dev-long-spec-sync.
Đối chiếu apps/, packages/, supabase/migrations/ với docs/spec/. Tạo docs/build/spec-sync.md gồm: trạng thái 9 bước (0 đến 8), danh sách chỗ lệch theo từng module và màn hình kèm file code làm bằng chứng, và mục "Cần hỏi". Chưa sửa spec.
```

### Bước 1: Spec MFG
Xong khi: 12 file khớp web, tiêu chí chấp nhận kiểm thử được.

```text
Sửa docs/spec/specs/spec-MFG-01.md đến spec-MFG-12.md, lần lượt từng module, kiểm tra lại với code trước khi sửa. Cập nhật luồng, functional requirement, business rule, entity và tiêu chí chấp nhận (phải kiểm thử được). Ghi FR/BR đã thêm, đổi, bỏ vào spec-sync.md. Commit sau mỗi module.
```

### Bước 2: Screen spec
Xong khi: mọi trang chính thức có spec đúng.

```text
Sửa docs/spec/screens/S*.md khớp UI hiện tại và spec MFG vừa sửa: route, trường, nút, trạng thái, validation, quyền. Tạo spec từ S51 trở đi cho trang chính thức chưa có, theo mẫu file cũ. Kiểm tra route của S32 và S38. Không xoá màn hình nào; màn hình không còn tồn tại thì ghi vào "Cần hỏi". Chưa thay ảnh.
```

### Bước 3: Ảnh màn hình
Xong khi: ảnh mới thay ảnh cũ, có danh sách ảnh chưa chụp được.

```text
Chụp lại toàn bộ ảnh trong docs/spec/screens/img/. Chạy hai app localhost bằng preview_start (storefront, staff trong .claude/launch.json), viết script Playwright trong thư mục tạm để chụp, viewport 1440x900. Được cài Chromium cho Playwright nếu thiếu. Lấy tài khoản demo từ .env và weavelink-guideline.md.
Chỉ dùng dữ liệu giả. Không gửi email, không gọi AI tốn phí, không tạo, sửa, xoá dữ liệu nếu đã có bản ghi đúng trạng thái; chưa có thì để ảnh đó vào danh sách chưa chụp được.
Giữ tên file cũ, thêm ảnh cho màn hình mới và gắn link trong file .md. Mở từng ảnh để chắc không phải trang lỗi, trống hay đang tải. Tắt server đã bật.
```

### Bước 4: Screen-list và function-list
Xong khi: ID, route, tổng số khớp bước 1 và 2.

```text
Cập nhật docs/spec/docs/screen-list.md và function-list.md theo spec MFG và screen spec đã sửa. Đủ mọi màn hình, đúng route, đúng nhãn MVP, tính lại tổng số chức năng.
```

### Bước 5: Architecture, README spec, PRD
Xong khi: sơ đồ đúng cú pháp, số liệu khớp.

```text
Cập nhật docs/spec/docs/architecture/ (context, system-configuration, use-case, usage-flow, sequence), docs/spec/README.md và docs/prd.md. Sơ đồ Mermaid đúng cú pháp. PRD và README nêu rõ vấn đề, người dùng mục tiêu, giá trị cốt lõi, phạm vi MVP. Số module, use case, chức năng, màn hình khớp nhau.
```

### Bước 6: ERD và data model
Xong khi: khớp migrations.

```text
Đối chiếu supabase/migrations/ rồi cập nhật data/03-erd.mmd, 01-entity-dictionary.md, 02-crud-matrix.md, 04-data-model.md, 06-edge-case-register.md, 07-end-to-end-traceability.md và data-model-MFG-*.md. ERD chỉ cần bảng nghiệp vụ, ghi rõ bảng kỹ thuật được lược. Kiểm tra cú pháp Mermaid.
```

### Bước 7: Development plan
Xong khi: truy vết được module → FR → task → test case.

```text
Nhóm dùng development plan thay cho Spec Kit spec/plan/tasks. Sửa docs/build/development-plan.md: đầu file có bảng đối chiếu (constitution → .specify/memory/constitution.md, spec → docs/spec/, plan và tasks → file này), kiến trúc hiện tại, danh sách task có trạng thái, bảng truy vết module → FR → task → test case. Chỉ ghi "xong" khi có bằng chứng trong code hoặc build log. Kiểm tra constitution khớp cách nhóm làm; ngày còn TODO thì ghi vào "Cần hỏi".
```

### Bước 8: Kiểm tra chéo
Xong khi: không còn mâu thuẫn, link hay ảnh hỏng.

```text
Kiểm tra chéo spec, screen spec, function-list, screen-list, architecture, PRD, data và development plan: ID trùng hoặc thiếu, số liệu lệch, route sai, link và ảnh hỏng. Sửa hết, ghi phần còn lại vào spec-sync.md rồi commit. Chưa push.
```
