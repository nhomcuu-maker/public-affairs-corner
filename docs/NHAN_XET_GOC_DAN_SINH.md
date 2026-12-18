# Nhận xét Góc Dân Sinh — cần cải tiến những gì

Góp ý giao diện và đề xuất sửa lỗi bảo mật, quy trình · Rà soát lại ngày 18/12/2026 (bản 2.0)

| Thông tin | Chi tiết |
|---|---|
| Mã nguồn | `public-affairs-corner`, nhánh `main`, commit `3c8b91c` |
| Bản đang chạy đã thử | GitHub Pages `nhomcuu-maker.github.io/public-affairs-corner/` |
| Phiên bản | 2.0 – thay bản 1.0 cùng ngày (commit `455b0a7`, xem lại bằng `git show 1d18fc3:docs/NHAN_XET_GOC_DAN_SINH.md`) |
| Đối tượng đọc | Nhóm đồ án (PO, người làm giao diện, người làm backend/CSDL) |

## Mục lục

1. [Tóm tắt](#1-tóm-tắt)
2. [Cách thử và giới hạn](#2-cách-thử-và-giới-hạn)
3. [Tình trạng các góp ý bản 1.0](#3-tình-trạng-các-góp-ý-bản-10)
4. [Bảng tổng hợp góp ý mới](#4-bảng-tổng-hợp-góp-ý-mới)
5. [Phần A – Góp ý giao diện](#5-phần-a--góp-ý-giao-diện)
6. [Phần B – Bảo mật và quy trình](#6-phần-b--bảo-mật-và-quy-trình)
7. [Điểm tốt nên giữ](#7-điểm-tốt-nên-giữ)
8. [Thứ tự sửa đề xuất](#8-thứ-tự-sửa-đề-xuất)
9. [Kịch bản kiểm tra sau khi sửa](#9-kịch-bản-kiểm-tra-sau-khi-sửa)
10. [Phụ lục: ảnh nguyên trạng](#10-phụ-lục-ảnh-nguyên-trạng)

---

## 1. Tóm tắt

Nhóm đã sửa nhanh và đúng hướng. Trong 17 góp ý của bản 1.0 sáng nay, 10 mục đã sửa xong, 4 mục sửa một phần, 3 mục chưa đổi. Cả 20 trang công khai không còn tràn ngang trên khung 390 px. Biểu mẫu báo cáo không còn báo “thành công” giả. Trợ lý có khung khẩn cấp gọi 113. CI đã chạy biên dịch và 36 bộ kiểm thử trước khi triển khai.

Tuy vậy, khi thử trên **bản GitHub Pages đang chạy thật**, có những lỗi mà bộ kiểm thử không bắt được. Năm việc nên sửa trước:

- **Tìm kiếm ở trang chủ bản GitHub Pages luôn ra 0 kết quả.** Gõ “trợ cấp thất nghiệp” ra 0 văn bản, trong khi chạy tại máy ra 2. Nguyên nhân: 7 lệnh tải dữ liệu dùng đường dẫn bắt đầu bằng `/`. Sửa bằng cách thêm dấu chấm `./`. (mục A1)
- **Người bị lừa phải điền 3 ô bắt buộc mới thấy hướng dẫn gọi 113.** Nút “TÔI CẦN BÁO NGAY” nằm cách đầu trang 1.336 px. Bấm khi chưa điền thì không có gì xảy ra. (mục A2)
- **Tệp niêm phong chấm mù vẫn công khai.** Nhóm đã thêm tệp này vào `.gitignore`, nhưng git vẫn theo dõi nó. Repo vẫn mở được khi chưa đăng nhập GitHub. (mục B1)
- **Ai cũng gửi được báo sai nội dung không giới hạn.** API `POST /api/content/:mã/report` không giới hạn số lần gửi và không kiểm tra trang gửi. Một vòng lặp có thể làm ngập hàng chờ của người kiểm duyệt. (mục B2)
- **Khối “Văn bản mới cập nhật” ở trang chủ kẹt ở “Đang tải…”**, cả bản tại máy lẫn bản GitHub Pages. Chỉ cần sửa một dòng. (mục A3)

Bảng ở mục 4 liệt kê toàn bộ góp ý mới theo thứ tự trình bày.

## 2. Cách thử và giới hạn

- **Giao diện:** chạy thư mục `public/` bằng máy chủ tĩnh tại máy (`python -m http.server`). Thử thêm trên bản GitHub Pages đang chạy thật, chỉ đọc và gõ câu hỏi thử, không gửi dữ liệu nào. **Không chạy backend**, vì tệp `.env` đang trỏ vào CSDL thật.
- Khung nhìn: web 1440 × 900, mobile 375 × 812 (giả lập cảm ứng). Đo tràn ngang trên khung 390 px. Chưa thử trên điện thoại thật.
- Vai đã thử: khách chưa đăng nhập. **Chưa thử** các vai nội bộ trên giao diện.
- Đo bằng JS trong trình duyệt trên 20 trang: độ rộng trang, số thẻ `h1`, cỡ chữ nhỏ nhất, ô nhập không có nhãn, vị trí cuộn sau khi mở trang.
- **Bảo mật:** đọc mã `src/`, `db/postgres/`, `.github/workflows/`. Chạy `npx tsc --noEmit` (không lỗi), `npm run test:offline` (36/36 đạt), `npm run test:db-postgres` (32/32 kịch bản đạt), `npm audit --omit=dev`. Không thử tấn công hệ thống thật. Mã sửa trong tài liệu là **bản nháp**, phải chạy thử trên môi trường thử trước.
- Khung đỏ trong ảnh do người góp ý thêm vào. Mã nguồn chưa bị thay đổi.

## 3. Tình trạng các góp ý bản 1.0

| # bản 1.0 | Góp ý | Tình trạng | Ghi chú |
|---|---|---|---|
| A1 | Báo cáo lừa đảo báo thành công giả | Đã sửa | Hiện khung hướng dẫn 113 thay cho thông báo thành công. Phát sinh vấn đề mới ở A2. |
| A2 | Bốn trang cổng vỡ trên điện thoại | Đã sửa | 20/20 trang đo `scrollWidth` không vượt khung. Có nút ☰ “Menu”. |
| A3 | Trợ lý chỉ báo “không kết nối” | Đã sửa | Có khung “Khẩn cấp… gọi ngay 113” và ghi chú “Bản trình diễn tĩnh” (Hình 5). |
| A4 | Menu bật hộp `alert` | Đã sửa | Menu đã thành liên kết thật. Còn mã `alert` không dùng tới (A7). |
| A5 | Tin tức giả “Hôm nay” | Đã sửa | Thay bằng “Văn bản mới cập nhật”, nhưng khối này không tải được (A3). |
| A6 | Thẻ chuyên mục không bấm được bằng bàn phím | Đã sửa | Thẻ `<a>`, có mô tả, trang chủ có `h1`. Còn 5 trang thiếu `h1` (A7). |
| A7 | Chữ khó đọc trên ảnh nền | Một phần | Đầu trang đã có lớp phủ tối. Chữ “GDS” 11 px còn ở 4 trang. |
| A8 | Hai kiểu giao diện khác nhau | Một phần | `phap-luat-quyen-loi.html` và `thu-tuc-hanh-chinh.html` đã nạp `gds-redesign.css`. `index.html`, `canh-bao-lua-dao.html` chưa. |
| A9 | Chi tiết nhỏ | Đã sửa | Mã 429, `aria-label` trang chủ, “English (một phần)”. |
| B1 | Giới hạn tần suất theo IP proxy | Đã sửa | Cả ba nơi dùng `req.ip`. |
| B2 | Repo công khai lộ tệp niêm phong | **Chưa** | Xem B1 mới. |
| B3 | Phụ thuộc có lỗ hổng | **Chưa** | Vẫn 9 lỗ hổng (7 cao). Xem B3 mới. |
| B4 | Không kiểm chứng chứng chỉ TLS | Một phần | Có biến `PGSSL_CA`, nhưng thiếu biến thì vẫn tắt kiểm tra. Xem B4 mới. |
| B5 | Dùng tài khoản chủ CSDL | **Chưa** | `db/postgres/README.md:35` vẫn ghi kết nối bằng `postgres`. |
| B6 | Đăng ký lộ email đã có | Đã sửa | Luôn trả cùng một câu (`auth.service.ts:149`). Còn hai khác biệt nhỏ, xem B6 mới. |
| B7 | Thiếu HSTS, CSP | Một phần | Đã có HSTS khi chạy production (`main.ts:17–19`). Chưa có CSP. |
| B8 | CI không chạy kiểm thử | Đã sửa | `pages.yml` chạy `tsc` và `test:offline` trước khi triển khai. Xem B7 mới về điều kiểm thử chưa bắt được. |

## 4. Bảng tổng hợp góp ý mới

| # | Góp ý | Mức | Nơi gặp |
|---|---|---|---|
| A1 | Bản GitHub Pages: tìm kiếm ra 0 kết quả, cảnh báo của cơ quan chức năng không tải được | Cao | Web và mobile: Trang chủ, Pháp luật, Thủ tục, Cảnh báo lừa đảo |
| A2 | Hướng dẫn gọi 113 bị khóa sau 3 ô bắt buộc | Cao | Web và mobile: Biểu mẫu báo cáo |
| A3 | “Văn bản mới cập nhật” kẹt ở “Đang tải…” | Vừa | Web và mobile: Trang chủ |
| A4 | Trang Cảnh báo lừa đảo tự cuộn xuống cuối khi vừa mở | Vừa | Web và mobile: Cảnh báo lừa đảo (bản có máy chủ) |
| A5 | Bấm “Luật dân sự” ra 0 tài liệu; ba bộ lọc trùng nhau | Vừa | Web và mobile: Pháp luật & quyền lợi |
| A6 | Chân trang ghi “Tổng đài liên hệ: XXXXXX” | Vừa | Web và mobile: 3 trang |
| A7 | Các chi tiết nhỏ cần hoàn thiện | Thấp | Nhiều nơi |
| B1 | Tệp niêm phong chấm mù vẫn công khai dù đã thêm `.gitignore` | Cao | `data/eval100/`, `.agent-workspace/` |
| B2 | API báo sai nội dung không giới hạn tần suất | Cao | `src/content/content.controller.ts:20–23` |
| B3 | Phụ thuộc còn 7 lỗ hổng mức cao | Trung bình | `package.json` |
| B4 | Bản Render vẫn không kiểm chứng chứng chỉ CSDL | Trung bình | `src/database/database.service.ts:192`, `render.yaml` |
| B5 | Ứng dụng vẫn dùng tài khoản chủ CSDL | Trung bình | `db/postgres/README.md:35` |
| B6 | Các điểm mức trung bình khác | Trung bình | Nhiều nơi |
| B7 | Kiểm thử chưa bắt được lỗi đường dẫn và lỗi dữ liệu | Trung bình | `tools/`, `.github/workflows/pages.yml` |

---

## 5. Phần A – Góp ý giao diện

### A1. Bản GitHub Pages: tìm kiếm ra 0 kết quả, cảnh báo của cơ quan chức năng không tải được
Mức cao · Web và mobile · Trang chủ, Pháp luật & quyền lợi, Thủ tục hành chính, Cảnh báo lừa đảo

![](anh-nhan-xet/v2-01-pages-tim-kiem-0-ket-qua.png)
*Hình 1. Bản GitHub Pages: gõ “trợ cấp thất nghiệp” (1), trang báo “Tìm thấy 0 văn bản tham khảo phù hợp” (2). Chạy tại máy, cùng câu này ra 2 văn bản.*

**Vấn đề**

Bản GitHub Pages nằm trong thư mục con `/public-affairs-corner/`. Các tệp JavaScript lại tải dữ liệu bằng đường dẫn bắt đầu bằng `/`, ví dụ `fetch('/library-catalog.json')`. Trình duyệt hiểu là `nhomcuu-maker.github.io/library-catalog.json` — địa chỉ này không có, nên nhận lỗi 404.

Đo trên bản đang chạy:

| Tệp dữ liệu | Đường dẫn trình duyệt gọi | Kết quả |
|---|---|---|
| `library-catalog.json` | `nhomcuu-maker.github.io/library-catalog.json` | 404 |
| `curated-official-catalog.json` | `nhomcuu-maker.github.io/curated-official-catalog.json` | 404 |
| `official-reference-catalog.json` | `nhomcuu-maker.github.io/official-reference-catalog.json` | 404 |
| `scam-official-references.json` | `nhomcuu-maker.github.io/scam-official-references.json` | 404 |
| Cùng tệp, có thư mục con | `…/public-affairs-corner/scam-official-references.json` | 200 |

Hậu quả với người dân trên bản đang chạy:
- Ô tìm kiếm trang chủ luôn báo 0 kết quả. Người dùng tưởng site không có dữ liệu.
- Trang “Cảnh báo lừa đảo” hiện dòng “Không tải được nguồn cảnh báo tham khảo.” thay vì 7 cảnh báo của Bộ Công an.

Bộ kiểm thử không bắt được lỗi này vì chạy tại máy, nơi `/` trùng với gốc site.

**Đề xuất**
- Sửa ngay: đổi `'/tên-tệp.json'` thành `'./tên-tệp.json'` ở 7 chỗ dưới đây. Bản Render phục vụ các trang ở gốc site, nên `./` vẫn đúng ở đó.
- Về lâu dài: thêm kiểm thử ở mục B7 để cấm `fetch('/…')` với mọi đường dẫn không phải `/api/`.

Mã nguồn: `public/js/gds-home-search.js` dòng 27, 29, 30; `public/js/gds-live.js` dòng 93, 94; `public/js/gds-scam-references.js` dòng 25; `public/js/gds-category-browser.js` dòng 1

### A2. Hướng dẫn gọi 113 bị khóa sau 3 ô bắt buộc
Mức cao · Web và mobile · Biểu mẫu báo cáo lừa đảo

![](anh-nhan-xet/v2-03-bieu-mau-chan-huong-dan.png)
*Hình 2. Bấm “TÔI CẦN BÁO NGAY” (3) khi chưa điền: trình duyệt cuộn lên ô bắt buộc đầu tiên, nhưng đầu trang dính che mất ô đó (1). Ghi chú hứa “giữ kín” và “gửi báo cáo ẩn danh” (2), trong khi trang không gửi gì đi.*

**Vấn đề**

Bản 1.0 đề xuất bỏ thông báo thành công giả. Nhóm đã làm, và đặt khung hướng dẫn 113 vào hàm `submitForm`. Nhưng khung này chỉ hiện khi biểu mẫu hợp lệ. Ba ô có `required`: thông tin kẻ lừa đảo, hình thức lừa đảo, mô tả diễn biến. Người đang hoảng phải gõ đủ ba ô mới đọc được “gọi 113”.

Số đo ở khung 375 × 812:
- Nút “TÔI CẦN BÁO NGAY” cách đầu trang 1.336 px, tức gần hai màn hình.
- Bấm khi chưa điền: khung hướng dẫn vẫn ẩn (`display: none`).
- Trình duyệt cuộn tới ô lỗi, nhưng đầu trang `position: sticky` che mất ô đó (số 1). Bong bóng báo lỗi hiện tiếng Anh “Please fill out this field” trên trình duyệt để tiếng Anh.

Ngoài ra, chữ trên trang hứa những điều không có thật:
- “Thông tin liên hệ được giữ kín và chỉ dùng khi cần xác minh. Bạn có thể để trống nếu muốn gửi báo cáo ẩn danh.” (số 2)
- Ô “SĐT liên hệ của người báo cáo… (để xác minh nếu cần)”.

Trang không gửi dữ liệu đi đâu, nên không có ai “xác minh”. Xin số điện thoại khi không dùng tới cũng trái nguyên tắc thu thập tối thiểu của Luật Bảo vệ dữ liệu cá nhân (Luật 91/2025/QH15).

**Đề xuất**
- Đưa khung hướng dẫn lên **đầu trang, luôn hiện**, không phụ thuộc biểu mẫu: “Đang bị lừa chuyển tiền? 1. Gọi ngay số hotline mặt sau thẻ ngân hàng để khóa giao dịch. 2. Gọi 113 hoặc đến công an xã/phường gần nhất.”
- Đổi tên phần dưới thành “Chuẩn bị thông tin để trình báo”. Bỏ `required`. Đổi nút thành “Sao chép nội dung để gửi công an” (chép các ô thành một đoạn chữ), để biểu mẫu có ích thật.
- Bỏ ô số điện thoại người báo cáo và ghi chú “giữ kín / ẩn danh” cho đến khi có API tiếp nhận.
- Thêm `scroll-margin-top: 90px` cho `.form-input`, `.form-select`, `.form-textarea` để đầu trang dính không che ô lỗi.

Mã nguồn: `public/bieu-mau-bao-cao.html` dòng 568, 590, 608 (`required`), dòng 572–581 (ô số điện thoại và ghi chú), dòng 621–628 (nút và khung hướng dẫn), dòng 707–714 (`submitForm`), dòng 60 (`position: sticky`)

### A3. “Văn bản mới cập nhật” kẹt ở “Đang tải…”
Mức vừa · Web và mobile · Trang chủ

![](anh-nhan-xet/v2-02-web-van-ban-moi-kep-dang-tai.png)
*Hình 3. Trang chủ bản web: khối “Văn bản mới cập nhật” chỉ có một thẻ “Đang tải danh mục văn bản từ thư viện…” (1), không bao giờ đổi. Chân trang ghi “Tổng đài liên hệ: XXXXXX” (2), xem A6.*

**Vấn đề**

Hàm `loadLatestDocs` tải `./library-catalog.json` rồi kiểm tra `Array.isArray(items)`. Nhưng tệp này là một đối tượng `{ generatedAt, notice, count, items }`, không phải mảng. Hàm thoát lặng lẽ, thẻ “Đang tải…” ở lại mãi. Lỗi có cả khi chạy tại máy, không riêng bản GitHub Pages. `.catch(() => {})` nuốt mọi lỗi nên console cũng không báo gì.

**Đề xuất**
- Sửa một dòng:

  ```js
  .then(data => {
    const items = Array.isArray(data) ? data : (data && data.items) || [];
    if (items.length === 0) { grid.textContent = 'Chưa có văn bản trong thư viện.'; return; }
  ```
- Khi lỗi, thay chữ “Đang tải…” bằng “Chưa tải được danh mục. Xem toàn bộ thư viện →”, không để trống.

Mã nguồn: `public/index.html` dòng 734–737 và 755 (`.catch(() => {})`)

### A4. Trang Cảnh báo lừa đảo tự cuộn xuống cuối khi vừa mở
Mức vừa · Web và mobile · Cảnh báo lừa đảo (bản tại máy và bản Render)

**Vấn đề**

Mở `canh-bao-lua-dao.html` ở khung 375 × 812, chờ 1,5 giây: `window.scrollY` = 3.822 px trên tổng chiều cao 5.809 px. Người dùng bỏ qua khung đỏ “BẠN BỊ LỪA TIỀN – HÃY LÀM CÁC ĐIỀU NÀY” ở đầu trang và rơi thẳng xuống danh sách cảnh báo gần cuối trang.

Nguyên nhân: hàm `render()` luôn gọi `mount.scrollIntoView(...)`. Lần gọi đầu tiên chạy ngay khi tải xong dữ liệu, không phải do người dùng bấm.

Bản GitHub Pages hiện **không** bị lỗi này, chỉ vì dữ liệu không tải được (A1). Sửa A1 xong thì lỗi này sẽ xuất hiện trên GitHub Pages. Vì vậy **phải sửa A4 cùng lúc với A1**.

**Đề xuất**
- Thêm tham số `scroll`: `function render(q = '', cat = '', scroll = false)`. Chỉ cuộn khi người dùng tìm kiếm hoặc bấm danh mục (dòng 26, 27 truyền `true`).

Mã nguồn: `public/js/gds-scam-references.js` dòng 10, 23, 25

### A5. Bấm “Luật dân sự” ra 0 tài liệu; ba bộ lọc trùng nhau
Mức vừa · Web và mobile · Pháp luật & quyền lợi

![](anh-nhan-xet/v2-04-danh-muc-dan-su-rong.png)
*Hình 4. Bấm “LUẬT DÂN SỰ”: ô tìm kiếm tự điền chữ in hoa “DÂN SỰ” (1); bên dưới còn hộp chọn và hàng nút lĩnh vực lặp lại cùng danh sách (2); dòng thống kê kỹ thuật (3); kết quả rỗng (4).*

**Vấn đề**

Đo bốn nút danh mục bên trái:

| Nút | Kết quả |
|---|---|
| LUẬT LAO ĐỘNG | 2 tài liệu |
| LUẬT DÂN SỰ | **0 tài liệu** |
| LUẬT ĐẤT ĐAI | 8 tài liệu |
| LUẬT HÔN NHÂN | 1 tài liệu |

Một nút danh mục chính dẫn tới trang rỗng làm người dùng nghĩ site thiếu dữ liệu.

Thêm ba điểm trên cùng màn hình:
- Có **ba cách lọc** cùng lúc: nút danh mục bên trái, hộp chọn “Lĩnh vực”, và hàng nút lĩnh vực (số 2). Hai cách sau có cùng 10 mục.
- Dòng “0 tài liệu phù hợp với “DÂN SỰ” · 50 mục Công báo · 9 PDF nội bộ · 5 liên kết văn bản · 11 hồ sơ thủ tục có mã · 11 đường dẫn danh mục” (số 3) là số liệu cho người làm, không phải cho người dân.
- Ô tìm kiếm nhận chữ in hoa “DÂN SỰ” chép từ tên nút.

**Đề xuất**
- Ẩn nút “LUẬT DÂN SỰ” cho đến khi thư viện có văn bản dân sự, hoặc trỏ nút vào chủ đề đã có dữ liệu.
- Giữ một cách lọc: hàng nút lĩnh vực (dễ bấm trên điện thoại). Bỏ hộp chọn trùng lặp.
- Rút dòng thống kê còn “Tìm thấy 0 tài liệu cho “dân sự”.” Đưa phần còn lại vào trang Giới thiệu.
- Điền từ khóa bằng chữ thường.

Mã nguồn: `public/phap-luat-quyen-loi.html` dòng 860 (nút “LUẬT DÂN SỰ”); `public/js/gds-library.js` dòng 30 (dòng thống kê); `public/js/gds-library.js` dòng 46 (`selectCategory` điền từ khóa)

### A6. Chân trang ghi “Tổng đài liên hệ: XXXXXX”
Mức vừa · Web và mobile · Trang chủ, Cảnh báo lừa đảo, Biểu mẫu báo cáo

**Vấn đề**
- Ba trang ghi nguyên văn “Tổng đài liên hệ: XXXXXX” (số 2 ở Hình 3). Trên trang Cảnh báo lừa đảo, một số tổng đài để trống làm site trông như bản nháp — đúng kiểu dấu hiệu mà chính trang khuyên người dân cảnh giác.
- Năm trang ghi “www.gocdansinh.com.vn”. Lúc thử, tên miền này không truy cập được. (Chưa xác minh nhóm có sở hữu tên miền này hay không.)

**Đề xuất**
- Bỏ dòng tổng đài. Thay bằng số thật đã kiểm chứng: “Khẩn cấp: 113 · Tổng đài phòng chống lừa đảo của ngân hàng: số in mặt sau thẻ”.
- Thay tên miền bằng địa chỉ đang dùng thật (GitHub Pages hoặc Render), hoặc bỏ.

Mã nguồn: `public/index.html` dòng 662; `public/canh-bao-lua-dao.html` dòng 1157; `public/bieu-mau-bao-cao.html` dòng 637

### A7. Các chi tiết nhỏ cần hoàn thiện
Mức thấp

- **Thiếu `h1`** ở 5 trang: `thu-tuc-hanh-chinh`, `canh-bao-lua-dao`, `thu-vien`, `login`, `register`. Thêm `<h1>` cho tên trang.
- **Ô nhập chỉ có chữ mờ (placeholder), không có nhãn**: `login.html` 6 ô, `register.html` 5 ô, `bieu-mau-bao-cao.html` 6 ô (có `<label>` nhưng không gắn `for`). Thêm `for="…"` hoặc `aria-label`.
- **Nút tìm kiếm trang Pháp luật không có tên** (chỉ có biểu tượng kính lúp). Thêm `aria-label="Tìm kiếm"`.
- **Mã `alert(...)` không còn dùng** nhưng vẫn nằm trong trang, vì đã bị script khác ghi đè: `index.html` dòng 716–723, `phap-luat-quyen-loi.html` dòng 895–911, `canh-bao-lua-dao.html` dòng 1163–1174 (`openScamDetail`). Xóa để không ai gắn nhầm lại.
- **Trang nội bộ lên GitHub Pages**: `demo.html` (“Kiểm thử giao diện”) và `phieu-ra-soat-hieu-luc.html` (“Bước 5 · Hậu kiểm”). Thêm vào danh sách `rm -f` ở `.github/workflows/pages.yml` dòng 37.
- Trợ lý báo “Trợ lý đang tạm ngưng (Không kết nối được máy chủ.).” — thừa dấu chấm, chữ hoa giữa câu (số 2 ở Hình 5). Sửa ở `public/js/gds-chat.js` dòng 153.
- Ô “Lưu hội thoại ẩn danh (tự xóa sau 180 ngày)” vẫn hiện trên bản tĩnh, nơi không có gì được lưu (số 3 ở Hình 5). Ẩn khi đang ở chế độ trình diễn tĩnh.
- Trên điện thoại, ba thẻ chuyên mục mỗi thẻ cao khoảng 205 px, phần lớn là khoảng trắng. Giảm `padding` để thấy đủ ba thẻ trong màn hình đầu.
- Tệp khóa của Word `docs/~$O_CAO_DO_AN.docx` đã bị đưa vào git. Xóa và thêm `~$*` vào `.gitignore`.

---

## 6. Phần B – Bảo mật và quy trình

### B1. Tệp niêm phong chấm mù vẫn công khai dù đã thêm `.gitignore`
Mức cao · `data/eval100/blind_mapping_sealed.json`, `.agent-workspace/` (35 tệp), `bao-cao/`

**Hiện trạng**
- `.gitignore` dòng 30–31 đã có `data/eval100/blind_mapping_sealed.json` và `.agent-workspace/`. Nhưng `.gitignore` chỉ có tác dụng với tệp **chưa** được theo dõi. `git ls-files` vẫn liệt kê cả hai, nên mỗi lần đẩy lên, chúng vẫn nằm trên GitHub.
- Mở `github.com/nhomcuu-maker/public-affairs-corner` khi chưa đăng nhập: mã 200 (repo công khai).
- Tệp ánh xạ ghi rõ cấu hình thật của từng mã mù. Nếu người chấm xem được trước khi chấm, thí nghiệm chấm mù mất giá trị.

**Đề xuất**
- Gỡ khỏi git nhưng giữ trên máy:

  ```powershell
  git rm --cached data/eval100/blind_mapping_sealed.json
  git rm -r --cached .agent-workspace
  ```
- Gỡ khỏi commit mới **không** xóa khỏi lịch sử. Vì vậy vẫn nên chuyển repo về **private** đến khi bảo vệ xong. Việc này chỉ PO làm được (GitHub → Settings → Danger Zone → Change visibility). Lưu ý: GitHub Pages của repo private cần gói trả phí; nếu cần giữ Pages công khai, tách `public/` sang một repo riêng.
- Ghi vào báo cáo: tệp ánh xạ được tạo lúc nào, công khai lúc nào, so với ngày chấm.

### B2. API báo sai nội dung không giới hạn tần suất
Mức cao · `src/content/content.controller.ts:20–23`, `src/content/content.service.ts:247–288`

**Hiện trạng**

`POST /api/content/:businessCode/report` cho bất kỳ ai gửi báo sai cho một nội dung đã công bố. Mỗi lần gửi thêm một dòng vào bảng `content_report` với trạng thái `pending`. Khác với API phản hồi trợ lý (`feedback.controller.ts`), API này:
- không giới hạn số lần gửi;
- không kiểm tra yêu cầu đến từ chính website (`origin`, `sec-fetch-site`).

Một vòng lặp đơn giản đủ làm ngập hàng chờ của người kiểm duyệt và làm đầy CSDL:

```js
for (let i = 0; i < 10000; i++)
  fetch('/api/content/<mã>/report', { method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ reasonKind: 'other', reportText: 'nội dung thử ' + i }) });
```

Bộ lọc dữ liệu cá nhân ở `content.service.ts:260` chỉ chặn dãy 9 chữ số liền. Số điện thoại viết “0912 345 678” vẫn lọt.

**Đề xuất**

Áp dụng đúng khuôn đã có ở `feedback.controller.ts`. Nên tách hai hàm `security()` và `limit()` ra một tệp dùng chung, rồi gọi ở đây:

```ts
// src/common/request-guard.ts (bản nháp) — chuyển nguyên hai hàm từ feedback.controller.ts
export function sameSiteOnly(req: Request, res: Response) { /* như security() */ }
export function limitPerIp(req: Request, bucket: string, max: number, windowMs: number) { /* như limit() */ }

// content.controller.ts
@Post('content/:businessCode/report')
@HttpCode(200)
report(@Param('businessCode') code: string, @Body() body: Record<string, unknown>,
       @Req() req: Request, @Res({ passthrough: true }) res: Response) {
  sameSiteOnly(req, res);
  limitPerIp(req, 'content-report', 5, 10 * 60_000); // 5 lần / 10 phút / IP
  return this.service.reportError(code, body ?? {});
}
```

Và lọc số điện thoại sau khi bỏ khoảng trắng, dấu chấm, gạch nối:

```ts
const digitsOnly = reportText.replace(/[\s.\-()]/g, '');
if (/\d{9,}/.test(digitsOnly) || /[^\s@]+@[^\s@]+\.[^\s@]+/.test(reportText)) throw …
```

**Ảnh hưởng tới mã client:** giao diện gửi báo sai phải gửi từ chính site (đã đúng). Không cần đổi SQL ở cả hai engine.

### B3. Phụ thuộc còn 7 lỗ hổng mức cao
Mức trung bình · `package.json`

**Hiện trạng** — `npm audit --omit=dev`: 9 lỗ hổng (7 cao, 2 trung bình), không đổi so với bản 1.0. Gồm `tedious` (qua `mssql`), `qs`, `semver` và các gói của `@nestjs/platform-express`.

**Đề xuất**
- Chạy `npm audit fix` (không `--force`) cho các gói vá được ngay, rồi chạy lại `npm run test:offline` và `npm run test:db-postgres`.
- `tedious` cần `mssql@12` (thay đổi lớn). Thử trên nhánh riêng với `tools/db/kiem-thu-sqlserver.ps1`. Nếu chưa kịp, ghi vào báo cáo: bản Render dùng Postgres, không nạp `tedious`.

### B4. Bản Render vẫn không kiểm chứng chứng chỉ CSDL
Mức trung bình · `src/database/database.service.ts:192`, `render.yaml`

**Hiện trạng** — Nhóm đã thêm `PGSSL_CA`: có biến thì kiểm chứng chứng chỉ. Nhưng `render.yaml` không khai báo `PGSSL_CA`, nên bản Render rơi vào nhánh `{ rejectUnauthorized: false }` như trước. Không có cảnh báo nào khi khởi động.

**Đề xuất**
- Thêm vào `render.yaml`: `- key: PGSSL_CA` với `sync: false`, rồi dán chứng chỉ gốc Supabase vào trang cài đặt Render.
- In cảnh báo khi chạy production mà thiếu biến:

  ```ts
  if (useSsl && !pgSslCa && process.env.NODE_ENV === 'production')
    console.warn('[db] PGSSL_CA chưa đặt: kết nối có mã hóa nhưng không kiểm chứng máy chủ CSDL.');
  ```

### B5. Ứng dụng vẫn dùng tài khoản chủ CSDL
Mức trung bình · `db/postgres/README.md:35`, `db/postgres/04_triggers_and_security.sql`

**Hiện trạng** — Không đổi so với bản 1.0. Backend kết nối bằng `postgres`, chủ mọi bảng, không bị RLS chặn. Hai vai quyền hẹp `gocdansinh_reader` và `gocdansinh_workflow` đã có nhưng chưa dùng.

**Đề xuất** — giữ như bản 1.0. Tạo người dùng đăng nhập riêng, cấp `gocdansinh_workflow` và quyền ghi đúng các bảng ứng dụng cần, rồi đổi `DATABASE_URL`. Làm song song bên SQL Server (`sql/04_Phan_Quyen_Quan_Tri.sql`). Nếu không kịp trước 05/01/2027, ghi vào phần hạn chế của báo cáo.

### B6. Các điểm mức trung bình khác
Mức trung bình

- **Mọi vai nội bộ đều xem được câu hỏi người dân đã lưu.** `AdminGuard` cho cả `author` vào mọi đường dẫn `/api/admin/*`, gồm `GET /api/admin/assistant/insights` (trả nguyên văn câu hỏi) và `GET /api/admin/feedback`. Câu hỏi có thể chứa thông tin cá nhân dù đã được đồng ý lưu. Nên giới hạn hai đường dẫn này cho `reviewer` và `admin`. Mã nguồn: `src/admin/admin.guard.ts:6`, `src/assistant/assistant.controller.ts:88`, `src/feedback/feedback.controller.ts:32`.
- **Đăng ký còn hai khác biệt nhỏ lộ email chưa có tài khoản.** Gửi `register/request-otp` hai lần trong 60 giây: email chưa đăng ký nhận 429, email đã đăng ký nhận 200. Nếu gửi thư lỗi, email chưa đăng ký nhận lỗi 500. Có thể chấp nhận cho đồ án; nếu sửa thì bắt lỗi trong `requestRegisterOtp` và luôn trả cùng một câu. Mã nguồn: `src/auth/auth.service.ts:72–74`, `:96–103`.
- **Chưa có CSP.** Các trang cổng vẫn dùng nhiều `onclick=` viết thẳng, nên CSP chặt sẽ chặn chúng. Dọn `onclick` khi làm A8 của bản 1.0, rồi thêm CSP như đề xuất bản 1.0.

### B7. Kiểm thử chưa bắt được lỗi đường dẫn và lỗi dữ liệu
Mức trung bình · `tools/`, `.github/workflows/pages.yml`

| Hiện trạng | Đề xuất |
|---|---|
| 36/36 bộ kiểm thử đạt, nhưng A1 (đường dẫn `/`) và A3 (sai kiểu dữ liệu) đều lọt. Kiểm thử chạy ở gốc site và chỉ đọc chuỗi chữ trong tệp. | Thêm một kiểm thử tĩnh: trong `public/`, cấm `fetch('/` trừ `fetch('/api/`. |
| Không có bước nào kiểm tra bản đã triển khai. | Thêm bước cuối vào `pages.yml`: sau `deploy-pages`, `curl -f` tới `<page_url>library-catalog.json` và `<page_url>scam-official-references.json`. Lỗi thì CI đỏ. |
| `loadLatestDocs` và các hàm tải dữ liệu nuốt lỗi bằng `.catch(() => {})`. | Ghi `console.warn` khi lỗi, để người thử thấy ngay trong console. |
| Workflow chỉ xóa 6 trang nội bộ (`pages.yml:37`). | Thêm `demo.html`, `phieu-ra-soat-hieu-luc.html` (A7). Tốt hơn: đặt trang nội bộ vào thư mục riêng `public/noi-bo/` và không chép thư mục đó. |

---

## 7. Điểm tốt nên giữ

- **Sửa nhanh và có kiểm chứng.** 10/17 góp ý bản 1.0 đã sửa trong cùng ngày, và CI đã chạy biên dịch cùng 36 bộ kiểm thử trước khi triển khai.
- **Khung khẩn cấp của trợ lý làm đúng ý.** Khi không có máy chủ, câu hỏi về chuyển tiền nhận ngay “DỪNG LẠI NGAY, không chuyển tiền, gọi ngay 113” kèm liên kết sang trang Cảnh báo (Hình 5). Đây là khuôn mẫu để làm lại biểu mẫu báo cáo ở A2.
- **Trang đăng nhập trên bản tĩnh nói thật.** Thay vì 404 hay báo lỗi khó hiểu, trang ghi rõ “Bản trình diễn tĩnh trên GitHub Pages chưa hỗ trợ đăng nhập/đăng ký”.
- **Bố cục điện thoại đã ổn trên cả 20 trang**, có nút ☰ “Menu” và thẻ chuyên mục một cột.
- **Quy trình duyệt tách người làm chặt chẽ**, kiểm tra ở cả tầng ứng dụng và trong CSDL. Bộ `test:db-postgres` chạy 32 kịch bản, xác nhận 64/64 bảng bật RLS và `anon` không đọc được `app_user`.
- **Đăng nhập làm đúng bài bản**: scrypt, so sánh thời gian hằng, băm giả khi email không tồn tại, phiên lưu dạng băm, cookie `httpOnly` + `sameSite=strict`.
- **Giới hạn tần suất giờ tính theo người dùng thật** (`req.ip`), và vẫn giữ `socket.remoteAddress` đúng ở hai chỗ chỉ cho máy cục bộ.

## 8. Thứ tự sửa đề xuất

| Đợt | Nội dung | Thời gian gợi ý |
|---|---|---|
| 1 – Sửa ngay | A1 + A4 (đổi `/` thành `./` ở 7 chỗ, và chỉ cuộn khi người dùng bấm — phải làm cùng lúc), A3 (một dòng), B1 (gỡ khỏi git, chuyển repo private), A6 (bỏ “XXXXXX”) | 1 ngày |
| 2 – Biểu mẫu và tìm kiếm | A2 (khung 113 luôn hiện, bỏ ô số điện thoại), A5 (ẩn “Luật dân sự”, gộp bộ lọc), B7 (kiểm thử cấm `fetch('/` và kiểm tra sau triển khai) | 1–2 ngày |
| 3 – Cứng hóa máy chủ | B2 (giới hạn tần suất API báo sai), B4 (`PGSSL_CA` trên Render), B3 (`npm audit fix`), B6 | 2–3 ngày |
| 4 – Hoàn thiện | A7, A8 của bản 1.0 (gộp hai kiểu giao diện), CSP, B5 | Nếu còn thời gian trước hạn nộp 05/01/2027 |

**Cách triển khai an toàn**
- Sau Đợt 1, mở lại bản GitHub Pages và chạy kịch bản 1–4 ở mục 9. Đây là bước bắt buộc, vì kiểm thử tại máy không thấy được lỗi đường dẫn.
- Chạy `npm run test:offline`, `npm run test:db-postgres` và `tools/db/kiem-thu-sqlserver.ps1` sau mỗi đợt.
- B5 đổi tài khoản kết nối CSDL: sao lưu CSDL Supabase trước.

## 9. Kịch bản kiểm tra sau khi sửa

| # | Kịch bản | Kết quả mong đợi |
|---|---|---|
| 1 | Bản GitHub Pages: gõ “trợ cấp thất nghiệp” ở trang chủ | Ra ít nhất 2 văn bản, giống bản tại máy |
| 2 | Bản GitHub Pages: mở tab Network, tải trang chủ và trang Cảnh báo | Không còn yêu cầu `.json` nào trả 404 |
| 3 | Mở `canh-bao-lua-dao.html` ở khung 375 × 812, chờ 2 giây, đọc `window.scrollY` | Bằng 0; khung đỏ “BẠN BỊ LỪA TIỀN” ở màn hình đầu |
| 4 | Mở trang chủ, chờ 2 giây | “Văn bản mới cập nhật” có đến 6 thẻ văn bản, không còn “Đang tải…” |
| 5 | Mở `bieu-mau-bao-cao.html` trên điện thoại, không điền gì | Thấy “113” và hotline ngân hàng ngay ở màn hình đầu |
| 6 | Tìm “XXXXXX” và “ẩn danh” trong `public/` | Không còn kết quả trong chân trang và biểu mẫu |
| 7 | Bấm lần lượt các nút danh mục ở trang Pháp luật | Không nút nào ra 0 tài liệu |
| 8 | Gửi 6 lần `POST /api/content/<mã>/report` trong 10 phút từ một máy | Lần thứ 6 nhận 429 |
| 9 | Gửi `POST /api/content/<mã>/report` từ trang của tên miền khác | 403 |
| 10 | Gửi báo sai có “0912 345 678” trong nội dung | 400, báo không nhập số điện thoại |
| 11 | Mở `…/blob/main/data/eval100/blind_mapping_sealed.json` khi chưa đăng nhập GitHub | 404 |
| 12 | Khởi động bản Render, xem log | Không còn cảnh báo `PGSSL_CA chưa đặt` |
| 13 | Đăng nhập vai `author`, gọi `GET /api/admin/assistant/insights` | 403 |
| 14 | Đẩy một commit có `fetch('/library-catalog.json')` | CI báo đỏ, không triển khai |

## 10. Phụ lục: ảnh nguyên trạng

Ảnh chụp nguyên trạng ngày 18/12/2026, không có khung đánh dấu (trừ Hình 5 dùng cho mục A7 và Điểm tốt).

### Mobile

![](anh-nhan-xet/v2-phu-luc-mobile-trang-chu.jpg)
*Trang chủ, 375 × 812: menu thu thành nút ☰, ô tìm kiếm rộng hết màn, thẻ chuyên mục một cột*

![](anh-nhan-xet/v2-05-tro-ly-khung-khan-cap.png)
*Hình 5. Bản GitHub Pages, trang Cảnh báo lừa đảo: hỏi “Có người xưng công an bắt tôi chuyển tiền” nhận khung khẩn cấp 113 (1); câu báo tạm ngưng thừa dấu chấm (2); ô lưu hội thoại vẫn hiện trên bản tĩnh (3)*

### Web

![](anh-nhan-xet/v2-phu-luc-web-trang-chu.jpg)
*Trang chủ, 1440 × 900*
