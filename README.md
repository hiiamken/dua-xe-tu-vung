# Game Tiếng Anh 🎮

Web trò chơi học tiếng Anh cho lớp học, chiếu lên một màn hình chung. Hiện có:

- **Đua xe:** hai đội nhìn hình, chọn từ đúng để xe về đích trước.
- **Chuyền ớt:** nói đúng từ thì chuyền ớt, ai đang giữ lúc ớt nổ là thua. Đấu cặp, chia đội hoặc cả lớp.
- **Đập từ:** máy đọc một từ tiếng Anh, hai em thi đập vào đúng hình trên bảng.
- **Chạy đập số:** cô viết 1, 2, 3 lên bảng, tivi hiện hình có đánh số và đọc một từ, hai em bốc thăm được thi chạy lên đập đúng số. Mở đầu là một lượt cô làm mẫu, chưa tính điểm (phim hướng dẫn vẫn xem được ở trang cài đặt). Từ vòng hai có bất ngờ: nhảy như thỏ, đi như chim cánh cụt… lên bảng, và một vòng vàng được 2 sao. Em nào chạy trước đèn xanh, cô bấm **Too early!** (phím E). Hết các cặp là màn nhà vô địch. Tắt phần bất ngờ ở ô **Surprises**.
- **What is missing?:** nhớ các hình, một hình biến mất, ai nói đúng từ còn thiếu trước thì được điểm.

**Học từ (flashcard):** bấm vào một bộ từ để xem từng thẻ gồm từ, hình lớn, nghĩa và phát âm.

**Mười trò nhìn tivi:** Hình bí ẩn, Phóng to, Nhanh như chớp, Xếp chữ, Nghe giơ ngón tay, Đúng hay sai?, Cờ ca-rô, Ô quà may mắn, Quay lưng đoán từ, Bong bóng chữ. Hai đội, các em không chạm màn hình, cô bấm bàn phím.

Cô soạn **bộ từ** và nhập **danh sách lớp** một lần, dùng lại cho mọi buổi.
Web tĩnh, không cần build.

**Thêm trò chơi mới:** viết `js/<ten>.js`, thêm đường dẫn trong `js/app.js` và một mục trong `js/games.js`. Trang chủ, trang đăng nhập và nút Chơi ở bộ từ tự hiện trò mới.

## Cách chạy

**Cách tốt nhất (ảnh tải đầy đủ):** chạy một máy chủ tĩnh ngay trong thư mục này.

```bash
# cần có Python
python -m http.server 5500
# rồi mở http://localhost:5500
```

Hoặc dùng extension **Live Server** trong VS Code: chuột phải `index.html` → *Open with Live Server*.

> Mở trực tiếp `index.html` (file://) vẫn chơi được, nhưng phần **tự tìm ảnh từ web** có thể bị trình duyệt chặn. Khi đó câu hỏi sẽ hiện **nghĩa tiếng Việt** thay cho hình. Chạy qua máy chủ (hoặc deploy) là ảnh hiện bình thường.

## Đưa lên mạng (Vercel, auto-deploy từ GitHub)

Repo: https://github.com/hiiamken/dua-xe-tu-vung — web tĩnh, không cần build.

Nối repo vào Vercel một lần:
1. Vào https://vercel.com → **Add New… → Project**.
2. **Import Git Repository** → chọn `hiiamken/dua-xe-tu-vung` (lần đầu bấm **Install/Authorize** cho Vercel truy cập GitHub).
3. Framework Preset: **Other**; Build Command, Output Directory: **để trống**. Bấm **Deploy**.
4. Có link `https://thuthaoenglish.vercel.app` (đổi tên ở Project → Settings → Domains nếu muốn).

Từ đó, mỗi lần **push lên GitHub là Vercel tự deploy lại** — không phải làm gì thêm.

> Deploy rồi thì ảnh (Pixabay/Openverse/Wikipedia) hiện đầy đủ, không còn bị chặn như mở bằng file://.

## Dùng thế nào

- **Đăng nhập:** khi đã bật Supabase, mở web là phải **đăng nhập** mới dùng được, web không có phần đăng ký. Tài khoản mới có sẵn bộ **Furniture** nhưng **chưa có hình** — cô tự chọn hình cho từng từ.
- **Trang chủ:** bấm **Chơi ngay**, chọn một bộ từ rồi **▶ Chơi**, hoặc **＋ Tạo bộ từ mới**.
- **Soạn bộ từ:** gõ *từ tiếng Anh* + *nghĩa tiếng Việt* → **Thêm từ**. Ảnh **không tự thêm**; bấm vào **ô hình** bên trái mỗi từ để **chọn hình ưng ý** — tìm theo từ khoá tiếng Anh, hoặc **＋ Chọn ảnh từ máy** để dùng ảnh trong điện thoại/máy tính (ảnh được thu nhỏ và lưu lại, hiện được cả khi không có mạng). Từ nào không chọn hình thì trong game sẽ hỏi bằng **nghĩa tiếng Việt**.
- **Sao lưu / Khôi phục** (ở trang chủ): bấm **Sao lưu** để tải toàn bộ bộ từ + cấu hình về một tệp `.json`, giữ cho chắc. Khi cần (hoặc đổi máy), bấm **Khôi phục** rồi chọn tệp đó — có thể *gộp thêm* hoặc *thay thế toàn bộ*.

> Dữ liệu được lưu trong trình duyệt. Một số máy (nhất là iPhone) thỉnh thoảng tự xoá dữ liệu này, nên hãy **Sao lưu** sau khi soạn xong để không mất công. Nếu mở bằng tệp trên máy hoặc chế độ ẩn danh, app sẽ hiện băng cảnh báo vàng.
- **Trong game:** bấm **⚙️ Cấu hình** để đổi số lượt, lần lượt / đồng thời, kéo co / đua xe, nhạc, âm lượng…
- Có thể trả lời bằng chuột hoặc phím **A B C** / **1 2 3**.

## Đăng nhập & lưu trên mạng (Supabase)

Bản này **đã bật sẵn** đăng nhập: bộ từ và cấu hình lưu theo **tên đăng nhập** trên Supabase, dùng chung mọi máy. Nếu muốn tự dựng lại trên dự án Supabase khác:

1. Tạo dự án ở https://supabase.com
2. **Project → Settings → API Keys**: chép **Project URL** và **Publishable key** (`sb_publishable_…`, an toàn để dùng trong trình duyệt khi đã bật RLS). *Không* dùng Secret key.
3. Mở `js/cloud.js`, dán hai giá trị đó vào `SUPABASE_URL` và `SUPABASE_ANON_KEY`, lưu lại.
4. **Authentication → Providers → Email**: **tắt** *Confirm email* (tên đăng nhập không có hộp thư thật).
5. **SQL Editor**: dán và chạy toàn bộ nội dung tệp [`supabase-schema.sql`](supabase-schema.sql).

Xong, trang chủ sẽ hiện nút **Đăng nhập**. Tạo tài khoản cho cô trong Supabase: **Authentication → Users → Add user**, email là `tendangnhap@dua-xe.local`, bật *Auto Confirm User*; ở web cô chỉ nhập `tendangnhap`. Sau đó tắt **Allow new users to sign up** để không ai tự đăng ký được. Bộ từ và cấu hình tự lưu lên mạng, đăng nhập máy nào cũng thấy như nhau. Khi chưa dán khoá, app vẫn chạy bình thường (lưu trong máy).

> Kỹ thuật: mỗi người một dòng trong bảng `game_data` (khoá theo tài khoản, có RLS nên không ai xem được dữ liệu của người khác). localStorage trở thành bộ nhớ đệm; mỗi lần sửa sẽ đẩy lên, đăng nhập sẽ kéo về.

## Ảnh ở đâu ra? (ưu tiên ảnh hoạt hình)

Thứ tự tìm, lấy ảnh **hoạt hình/pictogram** trước, ảnh thật chỉ là phương án cuối:
1. **Pixabay** (illustration) — clipart phong phú nhất, cần **khoá miễn phí** (xem bên dưới).
2. **ARASAAC** — bộ pictogram **làm riêng cho dạy trẻ em**, không cần khoá (giấy phép CC BY-NC-SA, dùng phi thương mại trong lớp học). Đây là nguồn mặc định khi chưa có khoá Pixabay.
3. **Openverse** (illustration) — thêm lựa chọn, không cần khoá.
4. **Wikipedia / Wikimedia** — ảnh thật, chỉ dùng khi không có ảnh hoạt hình nào.

Không có ảnh hợp thì cô tự chọn ảnh khác, hoặc để trống (game sẽ hỏi bằng nghĩa tiếng Việt).

### Bật ảnh hoạt hình đẹp (Pixabay) — miễn phí, ~30 giây
1. Đăng ký ở https://pixabay.com/accounts/register/
2. Mở https://pixabay.com/api/docs/ — khoá API hiện ở gần đầu trang.
3. Mở `js/images.js`, dán khoá vào dòng `const PIXABAY_KEY = '';` (giữa hai dấu nháy), lưu lại.

Để trống vẫn chạy (dùng Openverse + Wikipedia).

## Cấu trúc

```
index.html         khung trang
css/style.css      giao diện (phong cách hoạt hình cho trẻ)
supabase-schema.sql bảng + bảo mật cho đăng nhập (chạy trong Supabase)
js/store.js        lưu bộ từ + cấu hình (localStorage) + bộ từ mẫu
js/cloud.js        đăng nhập + đồng bộ theo tên đăng nhập (Supabase, tuỳ chọn)
js/images.js       tìm ảnh hoạt hình (ARASAAC/Pixabay/Openverse) + Wikipedia
js/image-rank.js   bảng nghĩa của từ, lọc và xếp hạng ảnh tìm được (không dùng mạng)
js/party.js        khung chung cho các trò hai đội nhìn tivi (css/tv.css)
js/tvgames.js      mười trò nhìn tivi
js/board.js        trò chơi Chạy đập số
js/cast.js         16 con vật đại diện cho các em và các đội, khán giả (css/cast.css)
js/film.js         phim hoạt hình hướng dẫn trò Chạy đập số (audio/chay-dap-so*.mp3)
js/learn.js        flashcard học từ (css/learn.css)
js/voice.js     giọng đọc thu sẵn, to hơn giọng của trình duyệt (audio/voice/, tên tệp là từ đó)
js/audio.js     nhạc nền + tiếng hiệu ứng; đổi nhạc các trò đấu cặp ở dòng FILES, mục play
js/fx.js        pháo hoa / kim tuyến (canvas)
js/editor.js    thư viện bộ từ + trình soạn từ
js/game.js      trò chơi đua xe hai đội
js/pepper.js    trò chơi Chuyền ớt (css/pepper.css, audio/chuyen-ot.mp3)
js/duel.js      khung chung cho các trò đấu cặp: bốc thăm, vòng chơi, tính điểm (css/duel.css)
js/missing.js   trò chơi What is missing?
js/slap.js      trò chơi Đập từ
js/words.js     rút từ không lặp trong một lượt, đổi hình cho từ có nhiều hình
js/lobby.js     chọn lớp, điểm danh, bốc thăm cặp (dùng chung cho các trò)
js/classes.js   danh sách lớp (css/classes.css)
js/games.js     danh sách trò chơi cho mọi menu
js/app.js       helper dùng chung + điều hướng
```

> Tiếng trong phim hướng dẫn (`audio/chay-dap-so*.mp3`): lời kể tiếng Việt tạo bằng [VieNeu-TTS](https://huggingface.co/pnnbao-ump/VieNeu-TTS-v3-Turbo) (Apache 2.0). Từ tiếng Anh là giọng người thật trên Wikimedia Commons: [banana](https://commons.wikimedia.org/wiki/File:En-us-banana.ogg), [apple](https://commons.wikimedia.org/wiki/File:En-us-apple.ogg), [one](https://commons.wikimedia.org/wiki/File:En-us-one.ogg), [two](https://commons.wikimedia.org/wiki/File:En-us-two.ogg), [three](https://commons.wikimedia.org/wiki/File:En-us-three.ogg), [go](https://commons.wikimedia.org/wiki/File:En-us-go.ogg) của Dvortygirl (CC BY-SA 3.0), [banana](https://commons.wikimedia.org/wiki/File:En-banana.oga) của Akafinland (public domain), [apple](https://commons.wikimedia.org/wiki/File:En-apple.ogg) của Askaqp (CC0). Nhạc nền: [Monkeys Spinning Monkeys](https://incompetech.com/music/royalty-free/) của Kevin MacLeod (incompetech.com, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)). Tiếng động: một phần tự tạo, một phần từ Pixabay (Pixabay Content License). Dòng ghi nguồn trong phim phải giữ lại. Hai tệp mp3 đã trộn này dùng theo giấy phép [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/).

> Nhạc nền các trò đấu cặp (`audio/nhac-choi.mp3`): "Monkey Game" của danyvin trên [Pixabay](https://pixabay.com/) (Pixabay Content License).

> Giọng đọc từ và câu tiếng Anh (`audio/voice/*.mp3`): tạo bằng [Kokoro-82M](https://huggingface.co/hexgrad/Kokoro-82M) (Apache 2.0), giọng af_heart, đã tăng âm lượng. Từ không có trong danh sách của `js/voice.js` thì trình duyệt tự đọc.

> Tiếng vỗ tay, reo hò, trống và còi trong các trò đấu cặp (`audio/vo-tay.mp3`, `reo-ho.mp3`, `trong.mp3`, `coi.mp3`): cắt và trộn từ [Mixkit](https://mixkit.co/free-sound-effects/) (Mixkit Sound Effects Free License), các tiếng số 523, 518 + 515, 566 và 615.
