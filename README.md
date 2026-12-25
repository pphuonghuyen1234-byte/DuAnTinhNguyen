# Bản Sáng: ứng dụng học offline (MVP)

PWA viết bằng HTML/CSS/JS thuần, không cần bước đóng gói. Thư mục `public/` là toàn bộ trang web.

**Đối tượng:** học sinh tiểu học. Bốn môn đầu tiên, mỗi môn một bài mẫu lớp 1–2:

| Môn | Mã bài | Tên bài |
|---|---|---|
| Tiếng Việt | TV12-GD-01 | Gia đình em |
| Toán | TO12-PC-01 | Cộng trong phạm vi 10 |
| Kĩ năng sống | KN12-RT-01 | Rửa tay sạch |
| Tiếng Anh | TA12-SC-01 | School things |

**Trạng thái:** bản thử nghiệm. Chưa có trường pilot xác nhận, chưa có số liệu hiệu quả, bài mẫu chưa được giáo viên tiểu học duyệt.

## Chạy thử trên máy

Cần Node.js 20 trở lên. Không cần `npm install`.

```bash
npm start          # mở http://localhost:8080
npm test           # kiểm tra bộ đọc gói (E01–E04, E07) và cách tính báo cáo
```

Không mở `index.html` bằng cách bấm đúp, vì trình duyệt chặn service worker ở `file://`.

## Kiểm tra chế độ offline

1. Mở `http://localhost:8080`, chờ huy hiệu chuyển thành **Ngoại tuyến (Đã nạp bài)**.
2. Mở DevTools (F12), vào **Application > Service Workers**, tick **Offline**. Hoặc tắt hẳn `npm start`.
3. Tải lại trang, chọn một thẻ, nghe audio và làm bài tập.
4. Kiểm tra dữ liệu ở **Application > IndexedDB > ban-sang**.

## Đưa lên Cloudflare Pages

**Kéo thả:** Cloudflare Dashboard > Workers & Pages > tạo dự án Pages > Upload assets > kéo thư mục `public/` vào.

**Qua Git:** nối repo, để trống Build command, đặt Build output directory là `public`.

**Dòng lệnh:** `npx wrangler pages deploy public --project-name ban-sang`

Sau khi đăng, mở trang một lần khi có mạng trên từng máy, chờ huy hiệu offline, rồi chọn "Cài đặt ứng dụng" hoặc "Thêm vào màn hình chính".

## Đưa lên Vercel

`vercel.json` đã cấu hình sẵn (thư mục `public`, không cần build).

**Qua GitHub:** vercel.com > Add New > Project > chọn kho `ban-sang` > Deploy. Mỗi lần đẩy mã mới, Vercel tự cập nhật.

**Dòng lệnh:** trong thư mục dự án chạy `npx vercel --prod`.

## Dùng mạng LAN thật (Local Hub)

1. Chép cả dự án vào một máy của trường có Node.js, chạy `npm start`.
2. Cửa sổ lệnh in ra địa chỉ dạng `http://192.168.x.x:8080` và **mã giáo viên** 6 số.
3. Các máy cùng mạng mở địa chỉ đó. Kết quả tự gửi về Hub khi học xong hoặc đổi thẻ.
4. Giáo viên vào Cổng giáo viên > Đồng bộ ngay, nhập mã để lấy kết quả cả lớp.

Đặt mã cố định: `HUB_CODE=123456 npm start` (Windows PowerShell: `$env:HUB_CODE="123456"; npm start`).

### Giới hạn cần biết

- Trình duyệt chỉ cho cài PWA trên HTTPS hoặc `localhost`. Máy mở qua `http://192.168...` **phải còn kết nối với Hub để mở app**; huy hiệu sẽ ghi "cần Local Hub".
- Bản cài từ Cloudflare (HTTPS) chạy offline hoàn toàn nhưng **không gọi được Hub HTTP** vì trình duyệt chặn. Với bản này hãy dùng gói ZIP qua USB và Export/Import JSON.
- Hai bản có kho dữ liệu riêng dù trên cùng một máy. Mỗi máy nên chọn một cách dùng.
- Hub dùng HTTP, không mã hóa. Chỉ chạy trong mạng nội bộ tin cậy, không mở ra Internet.

## Cây thư mục

```
ban-sang/
├── package.json, vercel.json
├── README.md, CREDITS.md
├── hub/server.mjs              Local Hub cho mạng LAN
├── scripts/build.mjs           tính sha256, cập nhật danh sách cache
├── tests/                      bundle.test.mjs, report.test.mjs
└── public/                     thư mục đưa lên Cloudflare Pages
    ├── index.html, manifest.json, sw.js, 404.html
    ├── _headers, _redirects    cấu hình bảo mật và đường dẫn /teacher
    ├── css/app.css             giao diện và bản in A4
    ├── fonts/, icons/
    ├── js/
    │   ├── app.js              khởi động, định tuyến, thanh trạng thái
    │   ├── student.js          chọn thẻ, chọn môn, học thẻ, bài tập
    │   ├── subjects.js         danh sách môn học
    │   ├── teacher.js          cổng giáo viên
    │   ├── about.js            trang giới thiệu
    │   ├── db.js               IndexedDB, xóa theo mã, nhập/xuất
    │   ├── bundle.js           đọc và kiểm tra gói ZIP
    │   ├── report.js           tính Báo cáo Điểm mù
    │   ├── audio.js            phát tệp âm thanh, dự phòng Web Speech
    │   ├── lan.js              đồng bộ LAN và chế độ giả lập
    │   ├── animals.js, util.js
    │   └── vendor/jszip.min.js
    ├── audio/                  tệp đọc tên môn
    └── sample-lessons/
        ├── index.json          danh sách bài mẫu (tự tạo khi build)
        └── TV12-GD-01/, TO12-PC-01/, KN12-RT-01/, TA12-SC-01/
            ├── manifest.json, lesson.json
            └── audio/, images/, pdf/
```

## Sửa hoặc thêm bài

1. Sửa tệp trong `public/sample-lessons/<mã bài>/`, tăng `bundle_version` trong `manifest.json`.
2. Chạy `npm run build` để tính lại sha256 và danh sách cache. **Sửa bất cứ tệp nào trong `public/` cũng cần chạy lệnh này**, nếu không máy đã cài sẽ không nhận bản mới.
3. App tự nạp bài mẫu mới (mã chưa từng có trên máy). Bài đã có thì nạp bản mới bằng ZIP hoặc LAN.
4. Trong `lesson.json`, `subject_id` quyết định bài nằm ở môn nào: `tieng-viet`, `toan`, `ky-nang-song`, `tieng-anh`, `vui-kham-pha`. Thẻ tiếng Anh ghi thêm `"lang": "en"` và `phonetic`. Màn học sinh chỉ hiện `word` và `example`; riêng thẻ tiếng Anh hiện thêm `meaning`. `order` là số thứ tự bài trong môn, `cover` là hình bìa ở trang chọn bài (không ghi thì lấy hình của từ đầu tiên).

Thay giọng máy bằng giọng thu thật: ghi đè các tệp `.mp3` cùng tên trong `audio/`.

`ethnic_meaning` và `ethnic_audio` chỉ hiện trên màn hình khi `qa.reviewed_by_native_speaker` là `true`. Chỉ đổi thành `true` sau khi người bản ngữ thật sự đã duyệt.

## Mã lỗi gói ZIP

| Mã | Ý nghĩa | Xử lý |
|---|---|---|
| E01 | Thiếu manifest.json | Từ chối |
| E02 | Sai sha256 | Từ chối |
| E03 | Thiếu tệp | Từ chối |
| E04 | Sai schema | Từ chối |
| E05 | Quá lớn | Trên 2 MB cảnh báo, ZIP trên 25 MB từ chối |
| E06 | Phiên bản thấp hơn bài đang có | Hỏi trước khi thay |
| E07 | Không đọc được ZIP | Từ chối |

## Dữ liệu trẻ em

App lưu tên gọi ở lớp (do giáo viên nhập khi phụ huynh đã đồng ý), nhân vật, mã ngẫu nhiên của từng em, câu trả lời, thời gian học. Sao và điểm được tính lại từ kết quả, không lưu riêng. Tên chỉ nằm trong máy và trong file sao lưu, không gửi qua Local Hub. Học thử thì dùng mã `HS-01`, không có tên. Xóa một mã sẽ xóa trên máy đó, để lại dấu "đã xóa" gồm mã và thời điểm để dữ liệu cũ không quay lại, và lan sang Hub cùng các máy khác ở lần đồng bộ sau. File JSON đã xuất trước đó phải tự xóa bằng tay.

## Hình minh họa

Hình gốc đã cắt nền nằm trong `assets/illustrations/`, chia theo chủ đề. Hình dùng trên web là bản WebP đã thu nhỏ: hình bài học nằm trong từng gói bài, hình con vật đại diện, môn học và trang đầu nằm trong `public/assets/illustrations/`.

Bài có `"kind": "game"` là trò chơi, `game` nhận `bong`, `tron`, `cho`, `the`; mỗi lượt lấy ngẫu nhiên `rounds` câu.
