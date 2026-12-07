# Đua Xe Từ Vựng 🏎️

Trò chơi từ vựng chia **hai đội** cho lớp học: nhìn hình, chọn từ tiếng Anh đúng.
Trả lời đúng thì xe tăng tốc — đội về đích trước (hoặc nhanh hơn khi bằng điểm) sẽ thắng.
Có nhạc nền, tiếng hiệu ứng và **pháo hoa mừng đội thắng**.

App web tĩnh, không cần cài đặt, không cần tài khoản. Dữ liệu lưu trong trình duyệt.

## Cách chạy

**Cách tốt nhất (ảnh tải đầy đủ):** chạy một máy chủ tĩnh ngay trong thư mục này.

```bash
# cần có Python
python -m http.server 5500
# rồi mở http://localhost:5500
```

Hoặc dùng extension **Live Server** trong VS Code: chuột phải `index.html` → *Open with Live Server*.

> Mở trực tiếp `index.html` (file://) vẫn chơi được, nhưng phần **tự tìm ảnh từ web** có thể bị trình duyệt chặn. Khi đó câu hỏi sẽ hiện **nghĩa tiếng Việt** thay cho hình. Chạy qua máy chủ (hoặc deploy) là ảnh hiện bình thường.

## Đưa lên mạng (Vercel)

Web tĩnh nên deploy rất đơn giản. Ba cách, từ nhanh nhất:

**A. Netlify Drop — nhanh nhất, không cần tài khoản, ~30 giây**
1. Mở https://app.netlify.com/drop
2. Kéo cả thư mục `D:\WebDayHoc` thả vào trang đó.
3. Nhận ngay một link dạng `https://ten-ngau-nhien.netlify.app` → gửi cho người yêu test.

**B. Vercel (có sẵn tài khoản của bạn)**
1. Cài một lần: `npm i -g vercel`
2. Trong thư mục này chạy `vercel` → đăng nhập → Enter các câu hỏi mặc định.
3. Vercel in ra link để chia sẻ. Lần sau sửa xong chạy `vercel --prod` để cập nhật.

**C. GitHub Pages** — đẩy thư mục lên repo GitHub → Settings → Pages → chọn nhánh `main` → Save.

> Deploy rồi thì ảnh (Wikipedia/Openverse) hiện đầy đủ, không còn bị chặn như mở bằng file://.

## Dùng thế nào

- **Trang chủ:** chọn một bộ từ rồi bấm **▶ Chơi**, hoặc **＋ Tạo bộ từ mới**.
- **Soạn bộ từ:** gõ *từ tiếng Anh* + *nghĩa tiếng Việt* → **Thêm từ**. Hình được **gợi ý tự động**; bấm vào ô hình để **chọn hình khác** (tìm theo từ khoá tiếng Anh).
- **Trong game:** bấm **⚙️ Cấu hình** để đổi số lượt, lần lượt / đồng thời, kéo co / đua xe, nhạc, âm lượng…
- Có thể trả lời bằng chuột hoặc phím **A B C** / **1 2 3**.

## Ảnh ở đâu ra? (ưu tiên ảnh hoạt hình)

Thứ tự tìm, lấy ảnh **hoạt hình/minh hoạ** trước, ảnh thật chỉ là phương án cuối:
1. **Pixabay** (illustration) — ảnh hoạt hình đẹp nhất, cần **khoá miễn phí** (xem bên dưới).
2. **Openverse** (illustration) — ảnh minh hoạ, không cần khoá.
3. **Wikipedia / Wikimedia** — ảnh thật, chỉ dùng khi không có ảnh hoạt hình.

Không có ảnh hợp thì cô tự chọn ảnh khác, hoặc để trống (game sẽ hỏi bằng nghĩa tiếng Việt).

### Bật ảnh hoạt hình đẹp (Pixabay) — miễn phí, ~30 giây
1. Đăng ký ở https://pixabay.com/accounts/register/
2. Mở https://pixabay.com/api/docs/ — khoá API hiện ở gần đầu trang.
3. Mở `js/images.js`, dán khoá vào dòng `const PIXABAY_KEY = '';` (giữa hai dấu nháy), lưu lại.

Để trống vẫn chạy (dùng Openverse + Wikipedia).

## Cấu trúc

```
index.html      khung trang
css/style.css   giao diện (phong cách hoạt hình cho trẻ)
js/store.js     lưu bộ từ + cấu hình (localStorage) + bộ từ mẫu
js/images.js    tìm ảnh hoạt hình (Pixabay/Openverse) + Wikipedia
js/audio.js     nhạc nền + tiếng hiệu ứng (Web Audio, tự tạo)
js/fx.js        pháo hoa / kim tuyến (canvas)
js/editor.js    thư viện bộ từ + trình soạn từ
js/game.js      trò chơi đua xe hai đội
js/app.js       helper dùng chung + điều hướng
```
