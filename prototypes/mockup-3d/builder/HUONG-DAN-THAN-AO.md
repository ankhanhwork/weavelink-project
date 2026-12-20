# Hướng dẫn: dựng thân áo 3D cho ảnh xoay 360°

Tài liệu cho người làm tiếp phần 3D. Có thể làm tay theo các bước dưới, hoặc gửi file này cho Claude/Codex và nói "làm theo HUONG-DAN-THAN-AO.md cho mẫu …".

## Việc này để làm gì

Trên trang Design, ở chế độ Mockups có ảnh xoay 360° của áo thật. Logo khách đặt sẽ được vẽ lên ảnh đó.

- **Cách cũ:** coi thân áo là một ống tròn, nên khi xoay nghiêng logo trượt ra ngoài áo.
- **Cách mới:** máy đọc viền áo trong cả 72 ảnh rồi gọt ra hình dáng thật của thân áo ở từng độ cao, lưu vào `section.json`. Mẫu nào có file này thì logo bám đúng vào áo khi xoay.

Áo phông cổ tròn (`tee-spin-v1`) đã có `section.json`. Mỗi mẫu còn lại chỉ cần tạo một file `section.json`, không phải sửa code.

## Phân công

| Người 1 (áo tay ngắn, dễ) | Người 2 (áo tay dài, áo khoác, mẫu đặc biệt) |
|---|---|
| `polo-spin-v1`: Polo | `shirt-office-spin-v1`: Sơ mi công sở (dùng chung cho sơ mi tay dài) |
| `polo-band-spin-v1`: Polo cổ trụ | `jacket-single-spin-v1`: Áo khoác |
| `shirt-short-spin-v1`: Sơ mi tay ngắn | `jacket-windbreaker-spin-v1`: Áo gió |
| `sport-top-spin-v1`: Áo thể thao | `ppe-top-spin-v1`: Áo bảo hộ |
| `ppe-vest-spin-v1`: Áo gile bảo hộ | `cap-baseball-spin-v1`: Mũ lưỡi trai |
| `apron-spin-v1`: Tạp dề | |

- **Người 1** có nhiều mẫu hơn, nhưng các mẫu đều giống áo phông nên thường chạy một lần là xong. Riêng tạp dề không có tay áo, nên phải tự nhập dòng nách (xem bước 3).
- **Người 2** có ít mẫu hơn nhưng khó hơn:
  - Tay áo dài buông sát thân nên máy dễ nhận nhầm dòng nách.
  - Mũ lưỡi trai không phải thân áo: lần chạy thử ra độ lệch âm (−49,7 px), tức là không dùng được. Hãy giữ cách cũ cho mũ, trừ khi tìm được cách khác.

Mỗi người làm trên nhánh riêng tạo từ `dev`, ví dụ `dev-<tên viết tắt>-3d-section-1` và `dev-<tên viết tắt>-3d-section-2`. Hai người không đụng vào file của nhau.

## Cần có

- Repository đã cài (`npm ci`) và chạy được `npm run dev:storefront` (trang ở http://localhost:3000).
- `uv` (https://docs.astral.sh/uv/). Lệnh `uv run` tự cài numpy và pillow.
- Ảnh của từng mẫu đã có sẵn trong repo, tại `apps/storefront/public/design-templates/<mẫu>/white/`: `00.webp`…`71.webp`, `m00.png`…`m71.png` và `frames.json`.

## Các bước cho một mẫu

Các lệnh chạy trong Git Bash, từ thư mục gốc repo. Thay `polo-spin-v1` bằng mẫu bạn đang làm.

### 1. Chạy thử, tạo trang xem riêng

```bash
cd prototypes/mockup-3d/builder
MSYS_NO_PATHCONV=1 uv run hybrid.py \
  --photos /design-templates/polo-spin-v1 \
  --frames ../../../apps/storefront/public/design-templates/polo-spin-v1/white \
  --out ../../../apps/storefront/public/mockup-3d/polo-hybrid.html
```

`MSYS_NO_PATHCONV=1` là bắt buộc: thiếu nó, Git Bash sẽ đổi `/design-templates/...` thành đường dẫn ổ đĩa và trang sẽ không có ảnh.

Mỗi lần chạy mất khoảng 1–3 phút. Máy in ra 4 dòng, ví dụ:

```
armpit row 320 (outline split); check it, or pass --armpit-y
axis 359.9 px (from the outlines)
camera distance 4000 px, outline gap 5.2 px
scale=1.666 mm/px  page=0.4 MB
```

### 2. Đọc con số "outline gap"

"Outline gap" là độ lệch trung bình giữa thân áo dựng ra và viền áo thật trong ảnh, cộng cả hai mép.

| outline gap | Ý nghĩa | Làm gì |
|---|---|---|
| 0 đến 6 px | Tốt (áo phông đạt 3,2) | Sang bước 4 |
| 6 đến 15 px | Tạm, có thể sai dòng nách | Làm bước 3 rồi chạy lại |
| trên 15 px hoặc số âm | Không dùng được | Làm bước 3. Vẫn hỏng thì dừng, ghi lại và giữ cách cũ cho mẫu đó |

Kết quả chạy thử lần đầu (chưa chỉnh dòng nách):

| Mẫu | Dòng nách máy tìm | Outline gap | Đánh giá |
|---|---|---|---|
| Polo | 320 | 5,2 px | Tốt |
| Sơ mi công sở | 359 | 13,8 px | Cần chỉnh |
| Áo khoác | 478 | 17,0 px | Sai dòng nách |
| Tạp dề | 335 | 36,1 px | Sai dòng nách |
| Mũ lưỡi trai | (không có) | −49,7 px | Không dùng được |

### 3. Chỉnh dòng nách (nếu cần)

Máy tự tìm dòng nách là dòng ảnh đầu tiên (đếm từ trên xuống, 0–719) mà viền áo ở ảnh chính diện tách thành ba phần: tay | thân | tay. Với áo tay dài hoặc áo không tay, máy có thể đoán sai.

Cách tìm tay:
1. Chạy `uv run measure.py ../../../apps/storefront/public/design-templates/<mẫu>/white`. Lệnh này in độ rộng viền áo theo từng dòng y.
2. Tìm dòng y nơi tay áo bắt đầu tách khỏi thân ở cột "front". Hoặc mở `m00.png` bằng phần mềm xem ảnh có toạ độ và đọc y tại nách.
3. Với tạp dề (không có tay), lấy dòng ngang ngực, khoảng 1/3 chiều cao từ mép trên.

Chạy lại bước 1 và thêm `--armpit-y <số>`, ví dụ `--armpit-y 345`. Thử vài số quanh đó và giữ số cho outline gap nhỏ nhất.

### 4. Xem bằng mắt

Mở `http://localhost:3000/mockup-3d/polo-hybrid.html` (nhấn Ctrl+F5 để tải bản mới).

1. Kéo nền để xoay áo. Kiểm tra logo ở mặt trước, góc nghiêng 45° hai bên, góc ngang 90° và mặt sau.
2. Logo phải nằm trên vải ở mọi góc. Ở góc ngang nó bị nén sát mép là đúng, nhưng không được lơ lửng ngoài áo.
3. Bấm Left chest / Right chest / Centre và xoay lại để kiểm tra.

Nếu logo vẫn lệch, quay lại bước 3. Trang `*-hybrid.html` chỉ để thử; Git không lưu trang này.

### 5. Xuất file cho trang Design

Chạy lại đúng lệnh đã cho kết quả tốt, thêm `--section-out`:

```bash
MSYS_NO_PATHCONV=1 uv run hybrid.py \
  --photos /design-templates/polo-spin-v1 \
  --frames ../../../apps/storefront/public/design-templates/polo-spin-v1/white \
  --out ../../../apps/storefront/public/mockup-3d/polo-hybrid.html \
  --section-out ../../../apps/storefront/public/design-templates/polo-spin-v1/section.json
```

File `section.json` nặng khoảng 350 KB và nằm cạnh thư mục `white/`. Trang Design tự dùng file này cho mọi màu (trắng, đen, navy) của mẫu.

### 6. Kiểm tra trên trang Design

1. Vào http://localhost:3000/catalog và mở sản phẩm thuộc mẫu đó. Bấm thiết kế.
2. Tải một logo lên ở chế độ Design, rồi chuyển sang **Mockups** và bấm **Spin view**.
3. Xoay áo: logo phải bám vào áo như ở bước 4.
4. Thử kéo logo trên ảnh và các nút ở bảng bên phải.

### 7. Lưu lại

- Chỉ commit file `apps/storefront/public/design-templates/<mẫu>/section.json`. Ghi `--armpit-y` đã dùng vào tin nhắn commit, ví dụ `feat: fitted 360° section for polo (armpit 320, gap 5.2 px)`.
- Không commit `public/mockup-3d/*.html`. Git đã bỏ qua thư mục này.
- Ghi một mục vào `docs/build/build-log.md`: mẫu nào đã xong, outline gap bao nhiêu, mẫu nào giữ cách cũ và vì sao.
- Chạy `npm test` trước khi đẩy lên.

## Khi gặp lỗi

| Hiện tượng | Cách xử lý |
|---|---|
| `no row below … is visible in all 72 photos` | Dòng nách quá thấp. Truyền `--armpit-y` nhỏ hơn |
| Trang `*-hybrid.html` không có ảnh áo | Quên `MSYS_NO_PATHCONV=1`, hoặc chưa chạy `npm run dev:storefront` |
| Logo lơ lửng ngoài áo ở góc ngang | Dòng nách sai. Làm lại bước 3 |
| Logo đúng ở trang thử nhưng sai ở trang Design | Kiểm tra `section.json` nằm đúng thư mục `<mẫu>-spin-v1/` (không nằm trong `white/`), rồi nhấn Ctrl+F5 |
| Mẫu không ổn sau nhiều lần thử | Không commit `section.json`. Trang Design sẽ tự dùng cách cũ cho mẫu đó |

## Cách hoạt động (cho người lập trình)

`hybrid.py` đọc viền áo trong 72 ảnh mask, cách nhau 5°. Ở mỗi dòng ảnh, nó gọt mặt cắt thân áo: 180 hướng, giữ điểm nằm trong viền của mọi ảnh. Máy ảnh được tính có phối cảnh, khoảng cách D được chọn để mặt cắt lấp đầy viền nhất.

Các dòng phía trên nách bị giới hạn bởi dòng thân ngay dưới nách, để tay áo không làm thân rộng ra. Khi không truyền `--mesh` và `--params`, trục xoay và tỉ lệ mm được lấy từ ảnh và `frames.json`. Trên áo phông, cách này cho mặt cắt lệch trung bình 0,36 px so với bản dựng từ mesh.

Trang Design dùng `sectionStrips` trong `packages/domain/design/spin.js`. `apps/storefront/src/app/designs/new/spin-view.tsx` tải `section.json` nếu mẫu có file này; nếu không có, trang dùng cách cũ.
