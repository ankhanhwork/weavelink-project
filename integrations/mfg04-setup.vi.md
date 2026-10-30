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

1. Mở PowerShell trên máy của bạn. Chạy lệnh này để tạo một secret ngẫu nhiên vào clipboard, không in ra terminal:

```powershell
node -e "process.stdout.write(require('node:crypto').randomBytes(32).toString('hex'))" | Set-Clipboard
```

2. Dán secret đó vào `.env` sau `MFG04_AI_SECRET=`. Giữ clipboard để dán cùng giá trị vào n8n.
3. Mở workflow https://group-2-new.app.n8n.cloud/workflow/2T2wMpJK4Oshx7ks.
4. Mở node **Catalogue webhook**. Giữ HTTP Method `POST`, Authentication `Header Auth`. Ở mục credential, chọn **Create new credential**:
   - Tên credential để dễ nhận biết: `WeaveLink backend header`.
   - Header **Name**: `X-WeaveLink-Secret`.
   - Header **Value**: dán đúng secret vừa tạo.
5. Save credential, xác nhận credential này đã được chọn ở node, rồi lưu workflow. Không chọn Authentication `None`.
6. Node **Catalogue model** đã chạy được bằng Gateway của tài khoản trong lượt thử 69. Không cần tự dán OpenAI API key để lặp lại cấu hình này. Nếu giao diện báo thiếu quyền/credits, báo lại nguyên thông báo, không gửi khóa.
7. Sau khi credential đã gắn, bấm **Publish** để đăng ký Production webhook. Việc publish không tự gửi một câu hỏi thử. Không cần bấm Execute/Listen repeatedly.
8. Thêm/sửa các dòng sau trong `.env`:

```dotenv
MFG04_AI_URL=https://group-2-new.app.n8n.cloud/webhook/weavelink-mfg04-copilot-v1
MFG04_AI_SECRET=DAN_CUNG_SECRET_DA_LUU_TRONG_HEADER_AUTH
MFG04_AI_REQUEST_BUDGET=5
```

Dùng `/webhook/`, không dùng `/webhook-test/`. Budget 5 chỉ dành cho vài lượt kiểm chứng qua ứng dụng; không đặt 1000 để thử. Ba lượt MCP 67–69 đã được gửi trong đợt này, nằm ngoài bộ đếm backend. Tất cả workflow trên tài khoản vẫn chia sẻ hạn mức trial n8n.

Workflow đang tắt lưu payload tự động. Lượt thử 69 đã qua sau khi sửa prompt; bản JSON/SDK trong `integrations/n8n/` đã được cập nhật. Khi chuyển tài khoản sau trial phải import JSON và tạo/gắn lại credential.

Nguồn Header Auth: https://docs.n8n.io/integrations/builtin/credentials/webhook/.

## 3. Báo lại để tiếp tục nghiệm thu

Kiểm tra bạn đã điền đủ 5 dòng: 2 Storage và 3 AI (gồm budget). Chỉ cần báo “đã cấu hình Storage và n8n”, không gửi nội dung `.env` hoặc ảnh chụp Secret keys.

Sau đó Codex sẽ khởi động lại hai app kiểm thử 3100/3101 để nhận cấu hình mới, kiểm tra quyền, thử upload ảnh hợp lệ/chặn ảnh lỗi và một lượt AI qua ứng dụng.

Upload dùng PNG/JPEG/WebP, tối đa 10 MiB mỗi ảnh và năm ảnh mỗi yêu cầu. Backend kiểm tra dữ liệu ảnh thực tế trước khi cho phép chọn ảnh trong Catalog; bucket vẫn riêng tư.
