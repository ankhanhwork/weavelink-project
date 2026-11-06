# Cấu hình tích hợp MFG-04 trên development

Thực hiện theo thứ tự dưới đây. Không thay thế toàn bộ `.env` hiện có; chỉ thêm hoặc sửa đúng các dòng tích hợp. Không gửi giá trị bí mật vào chat hoặc commit chúng. Chưa cần chỉnh Vercel trong bước cấu hình local này.

## 1. Supabase Storage

1. Mở https://supabase.com/dashboard/project/teuzimpjbapkmovepmlc và kiểm tra đây là development.
2. Vào **Settings → API Keys**. Trong **Secret keys**, tạo một key riêng, ví dụ `weavelink-storage-dev`, hoặc dùng key backend hiện có do bạn quản lý. Dùng loại `sb_secret_...`, không dùng publishable/anon key hoặc mật khẩu Database.
3. Dán vào `.env` ở root repository:

```dotenv
SUPABASE_STORAGE_URL=https://teuzimpjbapkmovepmlc.supabase.co
SUPABASE_STORAGE_SECRET=DAN_SECRET_KEY_SUPABASE_VAO_DAY
```

4. Vào **Storage → product-images**. Bucket đã được migration tạo: Private, tối đa 10 MiB, PNG/JPEG/WebP. Giữ Private; không tạo lại bucket hay mở quyền public/browser. Nếu không thấy bucket, báo lại thay vì tự đổi project hoặc tạo policy mới.

Secret key chỉ được backend sử dụng, có quyền cao và bỏ qua RLS. Không đặt tên biến với tiền tố `NEXT_PUBLIC_`. Mã Storage hỗ trợ key mới qua header `apikey`; JWT `service_role` cũ vẫn được hỗ trợ để tương thích.

Nguồn: https://supabase.com/docs/guides/getting-started/api-keys và https://supabase.com/docs/guides/storage/buckets/fundamentals.

## 2. n8n: tạo bí mật và gắn Header Auth

Trạng thái chuyển tài khoản: đã hoàn tất ngày 03/11/2026, kiểm tra bàn giao ngày 05/11. Workflow bên dưới đã publish; hai lượt so sánh/tư vấn qua Preview đều đạt. Secret mới đã đồng bộ giữa `.env`, n8n và Vercel; không tạo lại secret nếu chỉ muốn sử dụng cấu hình hiện có. Hạn mức vận hành đã khôi phục về `5` sau hai lượt thử, còn ba lượt tại thời điểm nghiệm thu nếu chưa phát sinh yêu cầu khác. Số này là budget backend, không phải số dư credits n8n. Các bước dưới đây dành cho cấu hình lại hoặc chuyển tài khoản lần tiếp theo.

1. Mở PowerShell trên máy của bạn. Chạy lệnh này để tạo một secret ngẫu nhiên vào clipboard, không in ra terminal:

```powershell
node -e "process.stdout.write(require('node:crypto').randomBytes(32).toString('hex'))" | Set-Clipboard
```

2. Dán secret đó vào `.env` sau `MFG04_AI_SECRET=`. Giữ clipboard để dán cùng giá trị vào n8n.
3. Mở workflow https://group-b-1.app.n8n.cloud/workflow/H87g3ZAgJleI7mCd.
4. Mở node **Catalogue webhook**. Giữ HTTP Method `POST`, Authentication `Header Auth`. Ở mục credential, chọn **Create new credential**:
   - Tên credential để dễ nhận biết: `WeaveLink backend header`.
   - Header **Name**: `X-WeaveLink-Secret`.
   - Header **Value**: dán đúng secret vừa tạo.
5. Save credential, xác nhận credential này đã được chọn ở node, rồi lưu workflow. Không chọn Authentication `None`.
6. Node **Catalogue model** trên tài khoản mới đã được tự gắn Gateway và chạy đạt hai lượt so sánh/tư vấn qua Preview ngày 03/11. Lượt thử 69 là bằng chứng riêng của tài khoản cũ. Không cần tự dán OpenAI API key để lặp lại cấu hình này. Nếu giao diện báo thiếu quyền/credits, báo lại nguyên thông báo, không gửi khóa.
7. Sau khi credential đã gắn, bấm **Publish** để đăng ký Production webhook. Việc publish không tự gửi một câu hỏi thử. Không cần bấm Execute/Listen repeatedly.
8. Thêm/sửa các dòng sau trong `.env`:

```dotenv
MFG04_AI_URL=https://group-b-1.app.n8n.cloud/webhook/weavelink-mfg04-copilot-v1
MFG04_AI_SECRET=DAN_CUNG_SECRET_DA_LUU_TRONG_HEADER_AUTH
MFG04_AI_REQUEST_BUDGET=5
```

Dùng `/webhook/`, không dùng `/webhook-test/`. Khi chuyển tài khoản, đã tạm giới hạn budget 2 cho đúng hai lượt kiểm chứng, rồi khôi phục hạn mức vận hành cũ là 5. Không đặt 1000 để thử. Ba lượt MCP 67–69 là lịch sử của tài khoản cũ; hai lượt qua ứng dụng trên tài khoản mới nằm trong bộ đếm backend. Tất cả workflow trên tài khoản vẫn chia sẻ hạn mức trial n8n.

Workflow mới đã publish với Header Auth; cấu hình đã tắt lưu payload và execution progress. Hai lượt AI qua Preview đã đạt trên tài khoản mới. Bản JSON/SDK trong `integrations/n8n/` giữ logic đã được kiểm chứng và bản JSON portable vẫn inactive, không chứa credential. Khi chuyển tài khoản sau trial phải import JSON và tạo/gắn lại credential.

Nguồn Header Auth: https://docs.n8n.io/integrations/builtin/credentials/webhook/.

## 3. Báo lại để tiếp tục nghiệm thu

Kiểm tra bạn đã điền đủ 5 dòng: 2 Storage và 3 AI (gồm budget). Chỉ cần báo “đã cấu hình Storage và n8n”, không gửi nội dung `.env` hoặc ảnh chụp Secret keys.

Sau đó Codex sẽ khởi động lại hai app kiểm thử 3100/3101 để nhận cấu hình mới, kiểm tra quyền, thử upload ảnh hợp lệ/chặn ảnh lỗi và một lượt AI qua ứng dụng.

Upload dùng PNG/JPEG/WebP, tối đa 10 MiB mỗi ảnh và năm ảnh mỗi yêu cầu. Backend kiểm tra dữ liệu ảnh thực tế trước khi cho phép chọn ảnh trong Catalog; bucket vẫn riêng tư.


## 4. Cấu hình Vercel Preview để nghiệm thu

`.env` trên máy không tự chuyển lên Vercel. Trong mỗi project, mở **Settings → Environment Variables → Add Environment Variable**, chọn **Preview** (có thể giới hạn nhánh `dev`). Không dùng tiền tố `NEXT_PUBLIC_` cho khóa phía server.

| Project | Biến | Giá trị |
|---|---|---|
| Cả Storefront và Staff | `SUPABASE_STORAGE_URL` | URL Supabase development đang dùng trong `.env` |
| Cả Storefront và Staff | `SUPABASE_STORAGE_SECRET` | Secret Storage phía server trong `.env`; giữ ở loại Secret |
| Storefront | `MFG04_AI_URL` | Production webhook của workflow n8n trong mục 2 |
| Storefront | `MFG04_AI_SECRET` | Cùng secret ngẫu nhiên đã lưu trong Header Auth n8n; giữ ở loại Secret |
| Storefront | `MFG04_AI_REQUEST_BUDGET` | `5` là hạn mức vận hành cũ đã khôi phục sau hai lượt thử; bài đo Finder không gọi AI |

`MFG04_AI_SECRET` là **giá trị bí mật**, khác với tên header `x-weavelink-secret`. Tạo chuỗi ngẫu nhiên theo mục 2 và cập nhật cùng giá trị ở `.env`, Header Auth n8n và Vercel. Không cần Execute workflow khi đổi cấu hình; giữ bản JSON local.

Dùng các alias nhánh cố định để kiểm tra đăng nhập và thao tác ghi. Cả hai project cần cấu hình origin Preview nhất quán (không có dấu `/` cuối):

```dotenv
STOREFRONT_ORIGIN=https://weavelink-storefront-git-dev-ankhanh2305-2316s-projects.vercel.app
STAFF_ORIGIN=https://weavelink-staff-git-dev-ankhanh2305-2316s-projects.vercel.app
```

Giữ nguyên origin của Production. Các URL deployment riêng lẻ thay đổi sau mỗi lần build; origin không khớp sẽ bị CSRF chặn. Khi đã đổi biến Preview, **Redeploy nhánh dev** ở cả hai project rồi mở alias tương ứng để kiểm tra. Không cần seed lại dữ liệu.

### Quyền cho bài đo Finder tự động

Đăng nhập Vercel bằng trình duyệt cho phép kiểm tra UI, nhưng script tải độc lập vẫn nhận 302 nếu Deployment Protection đang bật. Nếu dùng cơ chế **Protection Bypass for Automation** do chủ project cấu hình, lưu token của project Storefront vào `.env` đã git-ignore dưới tên `MFG04_STAGING_BYPASS_SECRET`; không gửi token trong chat hoặc URL. Token này có thể mở bảo vệ trên các deployment của project đến khi bị thu hồi, nên chỉ cấp cho công cụ kiểm thử đã được cho phép và thu hồi khi không dùng nữa.

Đặt `MFG04_STAGING_ORIGIN` bằng origin HTTPS Storefront cần đo, rồi chạy:

```powershell
node --env-file=.env tools/check_finder_staging.mjs
```

Runner chỉ đọc Catalog, dùng header `x-vercel-protection-bypass` nếu có token, không gửi cookie trình duyệt, không theo redirect đăng nhập, kiểm tra đúng response Finder và ít nhất 50 Published trước khi phát 1000 request ở concurrency 20. Nó không tạo token, tắt bảo vệ hoặc gọi AI. Kiểm thử trong `tests/finder-staging.test.mjs` dùng transport giả trong bộ nhớ; kết quả đó không thay thế số đo staging.

Nguồn: [Vercel Protection Bypass for Automation](https://vercel.com/docs/deployment-protection/methods-to-bypass-deployment-protection/protection-bypass-automation).


### Cách bấm từng bước để lấy mã đo tải

Địa chỉ Storefront cần đo là `https://weavelink-storefront-git-dev-ankhanh2305-2316s-projects.vercel.app` (trang khách hàng, không phải Staff hoặc trang quản lý Vercel).

1. Mở [đúng trang Deployment Protection của Storefront](https://vercel.com/ankhanh2305-2316s-projects/weavelink-storefront/settings/deployment-protection#protection-bypass-for-automation). Nếu đi từ dashboard: chọn **weavelink-storefront → Settings → Deployment Protection**.
2. Cuộn đến **Protection Bypass for Automation**. Bấm **Add Secret** trong chính mục này. Chủ tài khoản tự hoàn tất thao tác tạo mã; Codex không tạo hoặc xem mã thay người dùng trong bước hướng dẫn.
3. Khi Vercel hiện mã dài, dùng nút Copy của mã đó. Nếu yêu cầu xác thực email, nhập mã email ngay trong Vercel.
4. Trong VS Code, mở file **`.env` ở thư mục gốc `weavelink-project`** (cùng cấp với `package.json`). Tìm hoặc thêm hai dòng sau:

```dotenv
MFG04_STAGING_ORIGIN=https://weavelink-storefront-git-dev-ankhanh2305-2316s-projects.vercel.app
MFG04_STAGING_BYPASS_SECRET=
```

5. Đặt con trỏ ngay sau dấu `=` của dòng thứ hai và dán mã vừa Copy. Nếu đã có dòng này, thay giá trị cũ, không thêm một dòng trùng tên. Bấm **Ctrl+S**.
6. Báo **“đã lưu mã đo tải”**. Codex sẽ chạy bài đo; người dùng không phải mở terminal hay chạy lệnh. Hai dòng này dùng cho công cụ trên máy, nên chỉ cần lưu trong `.env` local.

Mã này cấp quyền truy cập các deployment của project cho công cụ có mã, đến khi bị thu hồi. Không gửi mã vào chat hoặc đưa vào repository. Bài đo chỉ đọc Catalog; không gọi n8n/AI.
