# Mẫu email kích hoạt tài khoản khách (Supabase Auth)

`customer-activation.html` là email khách nhận khi Sales Admin bấm **+ Add lead** với email chưa có tài khoản. Supabase gửi email này, nên mẫu phải được dán vào trang quản trị Supabase; sửa file ở đây không tự đổi email đang gửi.

Supabase dùng chung một mẫu cho lời mời nhân viên và lời mời khách. Dòng đầu của file (`{{ if or ... }}`) nhận ra khách qua link `/activate`; người khác vẫn nhận mẫu nhân viên cũ.

## Cách cài (Supabase → Authentication → Email Templates)

Làm với **Invite user**, rồi lặp lại với **Magic link or OTP** (dùng khi gửi lại cho email đã có tài khoản đăng nhập):

1. Sao lưu nội dung đang có.
2. **Body**: dán toàn bộ `customer-activation.html`, xuống dòng thêm `{{ else }}`, dán nội dung cũ, cuối cùng thêm `{{ end }}`.
3. **Subject**: `{{ if or (eq .RedirectTo "https://weavelink-storefront.vercel.app/activate") (eq .RedirectTo "http://localhost:3000/activate") }}Dony – Kích hoạt tài khoản của anh/chị{{ else }}TIÊU ĐỀ CŨ{{ end }}`
4. Lưu, rồi mời thử một email khách và một email nhân viên.

Ảnh lấy từ `https://weavelink-storefront.vercel.app/email/`, nên chỉ hiện sau khi bản Storefront có thư mục `public/email` được đưa lên website. `https://weavelink-storefront.vercel.app/activate` phải có trong **URL Configuration → Redirect URLs**. Nếu đổi tên miền, sửa cả file này.
