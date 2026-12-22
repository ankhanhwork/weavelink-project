# BUG-49 · Khôi phục tách nền AI trên Storefront

An Khánh ơi, nhờ bạn kiểm tra **weavelink-storefront → Production**. Hôm 22/12/2026 lúc 12:41:53 giờ Việt Nam, `POST /api/designs/segment` trả 503. Ngày 20/12 nhóm ghi nhận chỉ localhost có cấu hình tách nền. Workflow n8n đã bật. Chưa có bằng chứng về cấu hình Vercel tại thời điểm lỗi.

## 1. Kiểm tra trước khi thay đổi

Mở Vercel, chọn đúng team và dự án **weavelink-storefront**. Ghi lại commit và mã bản triển khai đang phục vụ Production. Vào **Settings → Environment Variables**, lọc **Production**, tìm `MFG05_SEGMENT_`. Kiểm tra cả biến dùng chung với Preview. Chỉ bổ sung hoặc sửa giá trị còn thiếu hay đã xác định sai cho Production. Giữ nguyên Staff, Preview, chat và thử đồ.

| Tên biến | Giá trị cần kiểm tra |
|---|---|
| `MFG05_SEGMENT_URL` | `https://group-b-final.app.n8n.cloud/webhook/weavelink-mfg05-segmentation-v1` |
| `MFG05_SEGMENT_SECRET` | Chọn **Secret** hoặc **Sensitive**. Dùng đúng giá trị `MFG05_SEGMENT_SECRET` trong bản `.env` nội bộ đã chuyển sang `group-b-final`, hoặc lấy từ người giữ khóa Header Auth của nhóm. |
| `MFG05_SEGMENT_REQUEST_BUDGET` | Số nguyên 1–1000, lớn hơn số lượt đã dùng và nằm trong hạn mức nhóm duyệt. Localhost đang đặt `50`. Chỉ dùng `50` nếu nhóm duyệt cùng mức cho Production. |

Đây là trần số lượt cộng dồn cho cùng URL trong database dùng chung. Khi kiểm tra ngày 22/12 đã dùng 1 lượt. Đặt `1` lúc đó sẽ trả 429. Mỗi lần đã cấp lượt có thể tiêu hao hạn mức dù xử lý thất bại. Kiểm tra số lượt mới nhất trước khi đặt trần.

Đối chiếu [workflow tách nền](https://group-b-final.app.n8n.cloud/workflow/C5NtkjNSMha0XE8W) nếu nhóm đổi tài khoản n8n. Workflow này dùng cùng Header Auth với chat và thử đồ tại thời điểm kiểm tra. Giữ riêng tên biến cho từng tính năng. Không nhập tên biến khác thay cho giá trị khóa, không gửi khóa, file `.env` hoặc ảnh lộ giá trị qua chat.

## 2. Áp dụng trên đúng phiên bản

- Nếu có thay đổi, lưu lại, vào **Deployments**, chọn bản Production đang phục vụ người dùng, bấm **… → Redeploy** với cấu hình mới. Đối chiếu đúng commit ban đầu trên `main`, đợi **Ready** và kiểm tra tên miền Production trỏ tới bản mới. Không cần merge code hay publish lại workflow.
- Nếu cả ba biến đã đúng và đã có hiệu lực trên bản hiện tại, giữ nguyên chúng. Dùng thông báo lỗi bên dưới để khoanh vùng. Nếu có sự cố sau cập nhật, chuyển lại bản Production trước đó và kiểm tra lại cấu hình trước lần triển khai tiếp theo.

## 3. Thử một lần và gửi kết quả cho Thanh

Kiểm tra thời hạn trial, số lượt chạy n8n còn lại và Gateway credits trước khi thử. Ảnh ngày 22/12 cho thấy 1,44 USD, chưa xác nhận hai mục còn lại. Dùng một logo thử nghiệm không chứa dữ liệu cá nhân.

1. Đăng nhập Customer, vào Design, thêm và chọn logo. Mở **Remove artwork background**, chọn **Subject segmentation (AI)** rồi bấm **Remove background** một lần.
2. Mong đợi `POST /api/designs/segment` trả **200** kiểu `image/png`. Ảnh xem trước phải có nền trong suốt trên ô caro. Kiểm tra cạnh logo rồi bấm **Cancel** để giữ nguyên bản nháp. Chưa cần lưu thiết kế.
3. Gửi Thanh giờ thử kèm múi giờ, commit, ảnh kết quả và dòng log đã che thông tin riêng tư. Ghi rõ tên biến nào thiếu hoặc sai, không gửi giá trị. Nếu lỗi, gửi nguyên văn thông báo và dừng để tránh tốn lượt.

| Dấu hiệu | Việc cần kiểm tra |
|---|---|
| 503 · “Subject segmentation is unavailable. Use Solid background instead.” | Bản đang chạy thiếu URL hoặc khóa. Kiểm tra phạm vi Production và bản redeploy. Nhánh này dừng trước khi gọi n8n. |
| 429 · “Subject segmentation allowance is used up or busy.” | Kiểm tra trần lượt, số lượt đã dùng và số tác vụ đồng thời. Không tự tăng ngân sách. |
| 503 · “Subject segmentation failed. Your draft is unchanged…” | Kiểm tra URL, xác thực, phản hồi n8n, credit và log ứng dụng cùng thời điểm. Chỉ mã 503 chưa xác định được nguyên nhân. |

Trong khi chờ, **Solid background** xử lý nền đơn sắc trong trình duyệt. Kết quả này không xác nhận AI hoạt động.

Tham khảo [cấu hình biến trên Vercel](https://vercel.com/docs/environment-variables/managing-environment-variables), [kiểu Secret](https://vercel.com/docs/environment-variables/sensitive-environment-variables) và [quản lý bản triển khai](https://vercel.com/docs/deployments/managing-deployments).
