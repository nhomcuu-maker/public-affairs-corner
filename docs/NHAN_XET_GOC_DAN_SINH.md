# Nhận xét Góc Dân Sinh — cần cải tiến những gì

Góp ý giao diện và đề xuất sửa lỗi bảo mật, quy trình · Rà soát ngày 18/12/2026

| Thông tin | Chi tiết |
|---|---|
| Mã nguồn | `public-affairs-corner`, nhánh `feat/postgres-supabase`, commit `455b0a7` |
| Phiên bản | 1.0 – bản đề xuất để nhóm thảo luận |
| Đối tượng đọc | Nhóm đồ án (PO, người làm giao diện, người làm backend/CSDL) |

## Mục lục

1. [Tóm tắt](#1-tóm-tắt)
2. [Cách thử và giới hạn](#2-cách-thử-và-giới-hạn)
3. [Bảng tổng hợp](#3-bảng-tổng-hợp)
4. [Phần A – Góp ý giao diện](#4-phần-a--góp-ý-giao-diện)
5. [Phần B – Bảo mật và quy trình](#5-phần-b--bảo-mật-và-quy-trình)
6. [Điểm tốt nên giữ](#6-điểm-tốt-nên-giữ)
7. [Thứ tự sửa đề xuất](#7-thứ-tự-sửa-đề-xuất)
8. [Kịch bản kiểm tra sau khi sửa](#8-kịch-bản-kiểm-tra-sau-khi-sửa)
9. [Phụ lục: ảnh nguyên trạng](#9-phụ-lục-ảnh-nguyên-trạng)

---

## 1. Tóm tắt

Phần lõi phía server làm chắc tay. Đăng nhập dùng scrypt, phiên lưu dạng băm, OTP có giới hạn lần thử. Quy trình duyệt nội dung bắt buộc tách người: người tạo, người duyệt, người công bố phải là ba người khác nhau. CSDL Supabase đã bật RLS và thu quyền `anon`. Bộ kiểm thử ngoại tuyến chạy 35/35 bộ đều đạt, biên dịch TypeScript không lỗi.

Phần yếu nằm ở **lớp người dân nhìn thấy**: bốn trang cổng chính chưa làm cho điện thoại, và một số chức năng trông như chạy được nhưng thực ra chưa làm gì. Năm việc nên sửa trước:

- **Biểu mẫu báo cáo lừa đảo báo "Gửi báo cáo thành công!" nhưng không gửi gì đi.** Nạn nhân tưởng đã báo cáo. (mục A1)
- **Trang chủ và ba trang chuyên mục vỡ bố cục trên điện thoại**: trang rộng 507 px trên màn 390 px, menu bị cắt chữ, ba thẻ chuyên mục bị bóp còn 103 px. (mục A2)
- **Trợ lý trả lời "Không kết nối được máy chủ" cho cả câu hỏi khẩn cấp về lừa đảo**, không đưa số điện thoại hay đường dẫn nào. Trên bản GitHub Pages việc này xảy ra 100%. (mục A3)
- **Giới hạn tần suất (chống dò mật khẩu, chống spam câu hỏi) có thể tính chung cho mọi người dùng** khi chạy sau proxy của Render. Một người gửi nhiều có thể làm cả hệ thống bị khóa 15 phút. Sửa 3 dòng. (mục B1)
- **Repo đang công khai chứa tệp "niêm phong" của thí nghiệm chấm mù** (`blind_mapping_sealed.json`) và nhiều tài liệu nội bộ. (mục B2)

Bảng ở mục 3 liệt kê toàn bộ góp ý theo thứ tự trình bày.

## 2. Cách thử và giới hạn

- **Giao diện:** chạy thư mục `public/` bằng máy chủ tĩnh tại máy (`python -m http.server`), **không chạy backend**. Lý do: tệp `.env` đang trỏ vào Supabase thật, người rà soát không muốn ghi gì vào dữ liệu thật. Cách chạy này giống hệt bản GitHub Pages người dân đang xem (workflow `pages.yml` chỉ chép `public/`).
- Khung nhìn: web 1440 × 900, mobile 390 × 844. Chưa thử trên điện thoại thật.
- Vai đã thử: khách chưa đăng nhập. **Chưa thử** các vai nội bộ (author, reviewer, publisher, admin) trên giao diện vì cần backend.
- Đo bằng JS trong trình duyệt trên 20 trang HTML: độ rộng trang, cỡ chữ nhỏ nhất, số thẻ `h1`, số liên kết `href="#"`, tỉ lệ tương phản WCAG.
- **Bảo mật:** đọc mã nguồn `src/`, `db/postgres/`, workflow CI; chạy `npm run test:offline`, `npx tsc --noEmit`, `npm audit --omit=dev`. Không thử tấn công hệ thống thật. Mọi mã sửa trong tài liệu là **bản nháp**, phải chạy thử trên môi trường thử trước.
- Khung đỏ trong ảnh do người góp ý thêm vào. Mã nguồn chưa bị thay đổi.

## 3. Bảng tổng hợp

| # | Góp ý | Mức | Nơi gặp |
|---|---|---|---|
| A1 | Báo cáo lừa đảo báo thành công nhưng không gửi đi đâu | Cao | Web và mobile: Biểu mẫu báo cáo |
| A2 | Trang chủ và ba trang chuyên mục vỡ trên điện thoại | Cao | Mobile: 4 trang cổng |
| A3 | Trợ lý chỉ báo "không kết nối", kể cả câu hỏi khẩn cấp | Cao | Web và mobile: Trợ lý |
| A4 | Menu "Gửi phản ánh", "Điều khoản"… bật hộp thông báo "đang được tạo" dù trang đã có | Vừa | Web và mobile: Menu 4 trang cổng |
| A5 | "Tin tức mới nhất" là tin giả, ghi "Hôm nay" cố định | Vừa | Web và mobile: Trang chủ |
| A6 | Thẻ chuyên mục không bấm được bằng bàn phím, thiếu mô tả | Vừa | Web: Trang chủ |
| A7 | Chữ khó đọc: liên kết đầu trang trên nền ảnh, chữ ngày 12 px | Vừa | Web và mobile: Trang chủ |
| A8 | Hai kiểu giao diện khác nhau giữa các trang | Vừa | Toàn site |
| A9 | Các chi tiết nhỏ cần hoàn thiện | Thấp | Nhiều nơi |
| B1 | Giới hạn tần suất tính theo IP của proxy, không theo người dùng | Cao | `auth.controller.ts:24` và 2 nơi khác |
| B2 | Repo công khai lộ tệp niêm phong chấm mù và tài liệu nội bộ | Cao | `data/eval100/`, `.agent-workspace/`, `bao-cao/` |
| B3 | Phụ thuộc có 7 lỗ hổng mức cao | Trung bình | `package.json` |
| B4 | Kết nối Supabase không kiểm chứng chứng chỉ TLS | Trung bình | `database.service.ts:194` |
| B5 | Ứng dụng dùng tài khoản chủ CSDL, bỏ qua vai quyền hẹp đã thiết kế | Trung bình | `db/postgres/README.md:35` |
| B6 | Đăng ký cho biết email nào đã có tài khoản | Trung bình | `auth.service.ts:146` |
| B7 | Thiếu tiêu đề CSP và HSTS | Trung bình | `main.ts:12–16` |
| B8 | CI chỉ triển khai, không chạy kiểm thử | Trung bình | `.github/workflows/pages.yml` |

---

## 4. Phần A – Góp ý giao diện

### A1. Báo cáo lừa đảo báo thành công nhưng không gửi đi đâu
Mức cao · Web và mobile · Biểu mẫu báo cáo lừa đảo

![](anh-nhan-xet/03-bieu-mau-bao-cao.png)
*Hình 1. Biểu mẫu yêu cầu ảnh bằng chứng (1) và số điện thoại người báo cáo (2), nhưng khi bấm gửi không có dữ liệu nào rời khỏi trình duyệt*

**Vấn đề**

Hàm `submitForm` chỉ kiểm tra đã chọn ảnh, rồi hiện hộp thông báo:

> “Gửi báo cáo thành công! Hệ thống chỉ ghi nhận mã băm SHA-256…”

Sau đó chuyển về trang cảnh báo. Không có lệnh `fetch` nào. Số điện thoại, thông tin kẻ lừa đảo, số tiền bị mất đều bị bỏ. Người bị lừa — đang hoảng — tin rằng đã báo cho ai đó và có thể không báo công an hay ngân hàng nữa. Đây là lỗi nặng nhất của site vì nó nằm đúng ở chức năng an toàn.

Thêm hai điểm nhỏ trên cùng trang:
- Dòng “chỉ băm SHA-256 trên máy bạn” (số 1) là thuật ngữ kỹ thuật, người dân không hiểu.
- Trang có sẵn một hộp chat giả (`sendAIMessage`) luôn trả câu cố định “Trợ lý Dân Sinh đã ghi nhận…”. Không nút nào gọi tới nó, nhưng nên xóa để không ai gắn nhầm.

**Đề xuất**
- Sửa nhanh nhất (trong ngày): đổi nút thành **“Tôi cần báo ngay”** và thay hộp thông báo giả bằng khung hướng dẫn thật: “Góc Dân Sinh chưa tiếp nhận báo cáo trực tuyến. Hãy gọi ngay ngân hàng của bạn để khóa giao dịch, và báo công an qua số 113 hoặc trình báo tại công an xã/phường gần nhất.” Không ghi “thành công” khi chưa có gì được lưu.
- Về lâu dài: làm API `POST /api/scam-report` theo khuôn đã có ở `feedback.controller.ts` (kiểm tra nguồn gửi, giới hạn tần suất, không lưu dữ liệu thô). Nếu lưu số điện thoại người báo cáo thì phải xin đồng ý và nêu thời hạn lưu, theo Nghị định 13/2023/NĐ-CP — nhóm đã có khuôn đồng ý ở phần lưu hội thoại.
- Đổi chữ “chỉ băm SHA-256 trên máy bạn, không tải ảnh gốc” thành “Ảnh chỉ nằm trên máy bạn, chúng tôi không tải ảnh lên.”

Mã nguồn: `public/bieu-mau-bao-cao.html` dòng 702–711 (hàm `submitForm`), dòng 714–740 (chat giả), dòng 577 (ô số điện thoại)

### A2. Trang chủ và ba trang chuyên mục vỡ trên điện thoại
Mức cao · Mobile · Trang chủ, Pháp luật & quyền lợi, Thủ tục hành chính, Cảnh báo lừa đảo

![](anh-nhan-xet/01-mobile-trang-chu-vo.png)
*Hình 2. Màn 390 px: menu bị cắt mất chữ “HỖ TRỢ” (1), ba thẻ chuyên mục bị bóp còn 103 px, chữ xuống dòng từng từ (2), ô tìm kiếm chỉ còn 175 px (3)*

**Vấn đề**

`index.html` có khoảng 300 dòng CSS viết thẳng trong trang nhưng **không có một khối `@media` nào**. Lưới chuyên mục và lưới tin tức cố định `repeat(3, 1fr)`. Menu ngang không có chế độ thu gọn.

Số đo ở khung 390 px:

| Chỉ số | Đo được | Cần đạt |
|---|---|---|
| Độ rộng trang | 507 px | ≤ 390 px |
| Menu (`nav`) | 507 px, tràn 117 px | Thu thành nút ☰ |
| Mỗi thẻ chuyên mục | 103 px | Một cột, rộng hết màn |
| Ô tìm kiếm | 175 px | ≥ 320 px |
| Nội dung chính đầu tiên | cách đỉnh 360 px | < 250 px |

Ba trang `phap-luat-quyen-loi.html`, `thu-tuc-hanh-chinh.html`, `canh-bao-lua-dao.html` dùng chung đầu trang này nên cùng tràn đúng 507 px. Các trang mới hơn (`bat-dau.html`, `tro-ly-ai.html`, `ho-tro.html`…) không bị tràn. Người dân phần lớn dùng điện thoại, nên đây là trang họ vào đầu tiên.

**Đề xuất**
- Thêm vào cuối khối `<style>` của bốn trang:

  ```css
  @media (max-width: 680px) {
    .categories-grid, .news-grid { grid-template-columns: 1fr; }
    .search-box { width: calc(100% - 32px); }
    /* menu: ẩn danh sách, hiện nút ☰ mở danh sách dọc */
  }
  ```
- Đã thử phần lưới và ô tìm kiếm trên trình duyệt (chèn tạm CSS, không sửa mã): thẻ chuyên mục rộng ra 350 px, nhưng trang vẫn rộng 507 px vì **menu là thứ gây tràn**. Vì vậy phần menu (nút ☰) là bắt buộc, không làm thì bản sửa lưới không đủ.
- Về lâu dài: tách đầu trang và chân trang của bốn trang cổng ra một tệp CSS dùng chung (xem A8), để sửa một chỗ là xong cả bốn.

Mã nguồn: `public/index.html` dòng 305–307 và 340–342 (lưới 3 cột), dòng 253 (`.search-box`), dòng 465–512 (menu)

### A3. Trợ lý chỉ báo “không kết nối”, kể cả câu hỏi khẩn cấp
Mức cao · Web và mobile · Nút “Hỏi trợ lý” trên mọi trang

![](anh-nhan-xet/02-tro-ly-khong-ket-noi.png)
*Hình 3. Hỏi câu khẩn cấp về lừa đảo (1), trợ lý chỉ trả “Không thể trả lời lúc này. Không kết nối được máy chủ.” (2)*

**Vấn đề**

Khi không gọi được `/api/assistant/ask`, `gds-chat.js` chỉ hiện câu báo lỗi. Bản GitHub Pages không có backend nên **mọi câu hỏi đều nhận câu này**. Với câu như “có người gọi xưng công an bắt tôi chuyển tiền”, người dân không nhận được bất kỳ chỉ dẫn nào, trong khi trang “Cảnh báo lừa đảo” và kho tìm kiếm tĩnh đã có sẵn trên chính site.

**Đề xuất**
- Khi lỗi kết nối, trả một khung dự phòng thay vì một câu: “Trợ lý đang tạm ngưng. Nếu bạn đang bị yêu cầu chuyển tiền: **dừng lại, không chuyển, gọi 113 hoặc ngân hàng của bạn**. Xem thêm: [Cảnh báo lừa đảo] · [Tìm trong thư viện]”.
- Có thể dò từ khóa ngay ở trình duyệt (“chuyển tiền”, “công an”, “OTP”, “mã xác nhận”) để đưa khung khẩn cấp lên đầu. Logic này đã có ở server (`assistant.triage.ts`); chỉ cần chép danh sách từ khóa ra.
- Trên bản GitHub Pages, ghi rõ ngay khi mở khung chat: “Bản trình diễn tĩnh — trợ lý cần máy chủ để trả lời” thay vì để người dùng gõ xong mới báo lỗi.

Mã nguồn: `public/js/gds-chat.js` dòng 160 và 164

### A4. Menu bật hộp “đang được tạo” dù trang đã có
Mức vừa · Web và mobile · Menu bốn trang cổng

**Vấn đề**

Trong menu “Phản hồi – Góp ý” và “Hỗ trợ”, các mục gọi `alert(...)` thay vì mở trang:

- “Gửi phản ánh” → hộp “Tính năng: Gửi phản ánh đang được tạo!” — trong khi `phan-hoi.html` đã có.
- “Điều khoản sử dụng” → hộp “Xem: Điều khoản sử dụng” — trong khi `dieu-khoan-su-dung.html` đã có.
- “Tổng quan về GÓC DÂN SINH” → hộp thông báo — trong khi `gioi-thieu.html` đã có.

Đếm được 6 lệnh `alert` ở `index.html`, 9 ở `canh-bao-lua-dao.html`, 9 ở `phap-luat-quyen-loi.html`, 6 ở `thu-tuc-hanh-chinh.html`.

**Đề xuất**
- Thay `href="#" onclick="alert(...)"` bằng đường dẫn thật: `phan-hoi.html`, `dieu-khoan-su-dung.html`, `gioi-thieu.html`, `ho-tro.html`.
- Mục chưa có trang (“Tra cứu kết quả trả lời”) thì bỏ khỏi menu cho đến khi làm xong.

Mã nguồn: `public/index.html` dòng 493, 496, 506, 512; `public/canh-bao-lua-dao.html` dòng 911–956; `public/phap-luat-quyen-loi.html` dòng 736–781

### A5. “Tin tức mới nhất” là tin giả, ghi “Hôm nay” cố định
Mức vừa · Web và mobile · Trang chủ

**Vấn đề**

Sáu thẻ tin (số 3 ở Hình 4) là chữ viết cứng, ngày ghi cứng “Hôm nay”, “Hôm qua”, không bấm được. Có một dòng nhỏ 12 px “Nội dung minh họa giao diện…” nhưng dễ bị bỏ qua. Một site về pháp luật và chống lừa đảo mà hiện tin giả ở vị trí thứ hai trang chủ sẽ làm giảm niềm tin — và người chấm đồ án sẽ thấy ngay.

**Đề xuất**
- Ngắn hạn: thay khối này bằng danh sách văn bản thật lấy từ `public/library-catalog.json` hoặc `official-reference-catalog.json` (đã có ngày ban hành thật).
- Nếu chưa kịp: xóa khối tin tức. Trang chủ ngắn hơn nhưng không có gì sai.

Mã nguồn: `public/index.html` dòng 546–574

### A6. Thẻ chuyên mục không bấm được bằng bàn phím, thiếu mô tả
Mức vừa · Web · Trang chủ

![](anh-nhan-xet/04-web-trang-chu.png)
*Hình 4. Trang chủ bản web: liên kết đầu trang khó đọc trên nền ảnh (1), ba thẻ chuyên mục chỉ có tên (2), khối tin tức minh họa (3)*

**Vấn đề**
- Ba thẻ chuyên mục (số 2) là `<div onclick="location.href=...">`, không phải liên kết. Người dùng bàn phím hoặc trình đọc màn hình không bấm được. Logo cũng vậy (dòng 442).
- Thẻ to nhưng chỉ có tên, không biểu tượng, không mô tả. Người lần đầu vào không biết “Pháp luật & quyền lợi” khác “Thủ tục hành chính” thế nào.
- Trang chủ không có thẻ `h1`. Đo 20 trang thì 6 trang không có `h1` (index, thu-tuc-hanh-chinh, canh-bao-lua-dao, thu-vien, login, register).

**Đề xuất**
- Đổi `<div class="category-card" onclick=...>` thành `<a class="category-card" href="...">`. CSS giữ nguyên.
- Thêm một dòng mô tả dưới tên, ví dụ: “Quyền lợi lao động, bảo hiểm, đất đai — có trích dẫn văn bản” / “Giấy tờ cần chuẩn bị, nơi nộp, lệ phí” / “Thủ đoạn mới và cách xử lý khi đã lỡ chuyển tiền”.
- Thêm `<h1>` ẩn hoặc hiện cho tên site/trang.

Mã nguồn: `public/index.html` dòng 442, 532–546

### A7. Chữ khó đọc: liên kết đầu trang trên nền ảnh, chữ ngày 12 px
Mức vừa · Web và mobile · Trang chủ và ba trang cổng

**Vấn đề**

| Vị trí | Hiện tại | Tỉ lệ tương phản | Mức cần đạt |
|---|---|---|---|
| Chữ ngày tin tức “Hôm nay” | #718096 trên trắng, 12 px | 4,02 | 4,5 |
| Dòng “Nội dung minh họa…” | #64748B trên #F5F7FA, 12 px | 4,43 | 4,5 |
| “BẮT ĐẦU TRA CỨU”, “Đăng nhập”, logo chữ (số 1 Hình 4) | xanh đậm trên ảnh ruộng xanh–vàng | không đo được vì nền là ảnh; nhìn bằng mắt khó đọc | 4,5 |

Cỡ chữ nhỏ nhất đo được là 11 px (chữ “GDS” trong logo và một số nhãn) ở 6 trang.

**Đề xuất**
- Thêm lớp phủ tối cho ảnh đầu trang: `background: linear-gradient(rgba(0,0,0,.45), rgba(0,0,0,.45)), url(...)` và đổi chữ đầu trang sang trắng.
- Chữ phụ dùng #4A5568 (tương phản 7,5 trên trắng) và tối thiểu 13 px.

Mã nguồn: `public/index.html` (khối `<style>` đầu trang)

### A8. Hai kiểu giao diện khác nhau giữa các trang
Mức vừa · Toàn site

**Vấn đề**

Site đang có hai “bộ mặt”:
- Bốn trang cổng (index, pháp luật, thủ tục, cảnh báo) và trang biểu mẫu: đầu trang ảnh ruộng, CSS viết thẳng trong từng tệp (mỗi tệp 600–1.100 dòng), menu chép lặp bốn lần.
- Các trang còn lại (bắt đầu, trợ lý AI, hỗ trợ, giới thiệu, thư viện…): đầu trang trắng, dùng `css/gds-*.css` dùng chung, đã chạy tốt trên điện thoại.

Đi từ trang chủ sang “Bắt đầu tra cứu” giống như sang một site khác. Mọi lỗi ở A2, A4, A7 đều phải sửa bốn lần.

**Đề xuất**
- Chọn kiểu của nhóm trang mới làm chuẩn (đã đạt trên mobile).
- Chuyển bốn trang cổng sang dùng `gds-redesign.css` và cùng đầu trang/chân trang. Làm sau Đợt 1 vì đây là việc lớn.

### A9. Các chi tiết nhỏ cần hoàn thiện
Mức thấp

- Khi gửi quá nhiều câu hỏi, server trả mã 400 thay vì 429, nên câu “Bạn hỏi quá nhanh” trong `gds-chat.js:160` không bao giờ hiện. Đổi `BadRequestException` thành `HttpException(..., 429)` ở `assistant.controller.ts:25` và `feedback.controller.ts:19`.
- Ô tìm kiếm trang chủ và hộp chọn ngôn ngữ không có nhãn cho trình đọc màn hình. Thêm `aria-label="Tìm kiếm"` và `aria-label="Ngôn ngữ"`.
- Hộp chọn “English” chỉ dịch một phần (menu, tiêu đề); nội dung vẫn tiếng Việt. Ẩn lựa chọn này cho đến khi dịch đủ, hoặc ghi “English (một phần)”.
- Nút nổi “✦ Hỏi trợ lý” che ô nhập số điện thoại ở biểu mẫu báo cáo trên mobile (góc dưới Hình 1). Thêm `padding-bottom: 80px` cho thân trang biểu mẫu.

---

## 5. Phần B – Bảo mật và quy trình

### B1. Giới hạn tần suất tính theo IP của proxy, không theo người dùng
Mức cao · `src/auth/auth.controller.ts:24`, `src/feedback/feedback.controller.ts:16`, `src/assistant/assistant.controller.ts:21`

**Hiện trạng**

`main.ts:10` đã bật `app.set('trust proxy', 1)`, nghĩa là nhóm có ý lấy IP thật từ proxy. Nhưng cả ba nơi đếm số lần thử lại đọc `req.socket.remoteAddress` — đây là IP của máy kết nối trực tiếp, tức proxy của Render, không phải người dùng.

Hậu quả khi chạy trên Render:
- Mọi người dùng chung một bộ đếm. Ai đó gõ sai mật khẩu 10 lần → **toàn bộ người dùng** bị chặn đăng nhập 15 phút (`auth.service.ts:8`, `MAX_ATTEMPTS = 10`).
- Trợ lý chỉ nhận 12 câu/phút cho **cả hệ thống**.

(Chưa xác minh trên Render thật: số IP proxy có thể nhiều hơn một, khi đó hậu quả nhẹ hơn nhưng vẫn sai.)

**Đề xuất** — đổi 3 dòng, dùng `req.ip` (Express đã tính theo `trust proxy`):

```ts
// auth.controller.ts:24
function ipAddress(req: Request) { return req.ip ?? req.socket.remoteAddress ?? 'unknown'; }
// feedback.controller.ts:16
const now=Date.now(), ip=req.ip||req.socket.remoteAddress||'local';
// assistant.controller.ts:21
const now=Date.now(), key=req.ip||req.socket.remoteAddress||'local';
```

**Lưu ý:** giữ nguyên `socket.remoteAddress` ở `main.ts:18` và `dev-preview.guard.ts:12` — hai chỗ này cố ý chỉ cho máy cục bộ, dùng `req.ip` ở đó lại thành lỗ hổng. Bộ đếm hiện nằm trong bộ nhớ, mất khi Render khởi động lại (gói free ngủ sau 15 phút); chấp nhận được cho đồ án, nhưng nên ghi vào phần hạn chế của báo cáo.

### B2. Repo công khai lộ tệp niêm phong chấm mù và tài liệu nội bộ
Mức cao · `data/eval100/blind_mapping_sealed.json`, `.agent-workspace/`, `bao-cao/`

**Hiện trạng**
- `blind_mapping_sealed.json` ghi rõ cấu hình thật của từng mã mù (`"blind_config": "CFG_A", "real_config": "C2"`). Repo công khai nên ai cũng mở được. Nếu người chấm đọc được tệp này trước khi chấm thì thí nghiệm chấm mù mất giá trị — hội đồng có thể hỏi điểm này.
- `.agent-workspace/` (24 tệp) chứa kế hoạch nội bộ, nhật ký bàn giao, báo cáo kiểm toán.
- `bao-cao/` chứa tài liệu của bên thứ ba (quy định của trường dạng PDF, `Full-text_EN-69 (1).docx`) và tệp phụ lục đăng ký đồ án. (Chưa mở các tệp `.docx` này; nếu có họ tên, mã số sinh viên, số điện thoại thì đó là dữ liệu cá nhân bị công khai.)

**Đề xuất**
- Ngắn hạn: chuyển repo về **private** đến khi bảo vệ xong, hoặc gỡ ba nhóm tệp trên khỏi nhánh công khai và thêm vào `.gitignore`.
- Lưu ý: xóa tệp trong commit mới **không** xóa khỏi lịch sử git. Nếu tệp phụ lục có dữ liệu cá nhân thì cần chuyển private hoặc viết lại lịch sử.
- Ghi vào báo cáo: tệp ánh xạ được tạo lúc nào, công khai lúc nào, so với ngày chấm — để chứng minh người chấm chưa thấy.

### B3. Phụ thuộc có 7 lỗ hổng mức cao
Mức trung bình · `package.json`

**Hiện trạng** — `npm audit --omit=dev`: 7 cao, 2 trung bình. Phần lớn đến từ `mssql` → `tedious` / `@azure/identity`, và `@nestjs/platform-express` → `multer`, `body-parser` (từ chối dịch vụ bằng gói tin nén).

**Đề xuất** — chạy `npm audit fix`, rồi `npm run test:offline` và `npm run test:db-postgres`. Nếu `mssql` chưa có bản vá thì ghi rõ: bản triển khai Render dùng Postgres, không nạp `tedious`.

### B4. Kết nối Supabase không kiểm chứng chứng chỉ TLS
Mức trung bình · `src/database/database.service.ts:194`, `:211`

**Hiện trạng** — `ssl: { rejectUnauthorized: false }`: có mã hóa nhưng không kiểm tra máy chủ là Supabase thật. Kẻ đứng giữa đường truyền có thể giả máy chủ CSDL.

**Đề xuất** — tải chứng chỉ gốc Supabase (Dashboard → Database → SSL) vào biến môi trường `PGSSL_CA`, rồi:

```ts
ssl: useSsl ? { ca: process.env.PGSSL_CA, rejectUnauthorized: Boolean(process.env.PGSSL_CA) } : false,
```

Thiếu `PGSSL_CA` thì vẫn chạy như cũ, nên không gãy bản đang chạy.

### B5. Ứng dụng dùng tài khoản chủ CSDL, bỏ qua vai quyền hẹp đã thiết kế
Mức trung bình · `db/postgres/README.md:35`, `db/postgres/04_triggers_and_security.sql:286–292`

**Hiện trạng** — Nhóm đã tạo vai `gocdansinh_reader` (chỉ đọc) và `gocdansinh_workflow` (chỉ gọi thủ tục duyệt), nhưng `DATABASE_URL` dùng tài khoản `postgres` — chủ mọi bảng, không bị RLS chặn. Nếu một truy vấn có lỗi SQL injection trong tương lai, kẻ tấn công có toàn quyền.

**Đề xuất** — tạo người dùng đăng nhập riêng, cấp `gocdansinh_workflow` cộng quyền ghi đúng các bảng ứng dụng cần (`auth_session`, `auth_email_otp`, `app_user`, `auth_credential`, `conversation`, `assistant_feedback`…), rồi đổi `DATABASE_URL` trên Render. Chạy `npm run test:db-postgres` và bộ HTTP trước khi đổi. Theo ghi chú dự án, mọi thay đổi SQL phải làm song song ở `sql/` (SQL Server) — bên SQL Server đã có `sql/04_Phan_Quyen_Quan_Tri.sql` làm khuôn.

### B6. Đăng ký cho biết email nào đã có tài khoản
Mức trung bình · `src/auth/auth.service.ts:146`

**Hiện trạng** — Gửi email bất kỳ vào `register/request-otp`: nếu đã đăng ký thì nhận “Email đã được đăng ký”. Kẻ xấu dò được ai là nhân sự nội bộ. Trong khi đó phần quên mật khẩu (`auth.service.ts:160–163`) đã làm đúng: luôn trả cùng một câu.

**Đề xuất** — áp dụng cùng cách của phần quên mật khẩu: luôn trả “Nếu email hợp lệ, mã OTP đã được gửi”. Với email đã có tài khoản, gửi thư “Email này đã có tài khoản, bạn có muốn đặt lại mật khẩu?” thay vì gửi OTP.

### B7. Thiếu tiêu đề CSP và HSTS
Mức trung bình · `src/main.ts:12–16`

**Hiện trạng** — Đã có `X-Frame-Options`, `nosniff`, `Referrer-Policy`, `Permissions-Policy`. Chưa có `Content-Security-Policy` và `Strict-Transport-Security`. Mã giao diện không dùng `innerHTML` (đếm được 0 lần) nên nguy cơ XSS thấp, nhưng các trang cổng có nhiều `onclick=` viết thẳng, nên CSP chặt sẽ cần dọn A4/A6 trước.

**Đề xuất** — thêm HSTS ngay khi `NODE_ENV === 'production'`:

```ts
if (process.env.NODE_ENV === 'production')
  res.setHeader('Strict-Transport-Security', 'max-age=15552000; includeSubDomains');
```

CSP thêm sau khi bỏ `onclick` viết thẳng: `default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline' https://cdnjs.cloudflare.com; font-src https://cdnjs.cloudflare.com https://fonts.gstatic.com; frame-ancestors 'none'` (điều chỉnh theo CDN thực dùng).

### B8. CI chỉ triển khai, không chạy kiểm thử
Mức trung bình · `.github/workflows/pages.yml`

| Hiện trạng | Đề xuất |
|---|---|
| Workflow duy nhất chép `public/` lên GitHub Pages khi đẩy `main`. Không chạy 35 bộ kiểm thử ngoại tuyến, không biên dịch TypeScript. | Thêm bước `npm ci && npx tsc --noEmit && npm run test:offline` trước bước triển khai. Bộ này chạy không cần CSDL. |
| Bộ kiểm thử hiện kiểm chuỗi chữ trong tệp nên **không bắt được** lỗi A1, A2, A3 (đều qua 35/35). | Thêm một kiểm thử tĩnh: mọi trang trong `public/` phải có `@media` hoặc nạp `gds-redesign.css`; cấm `alert('Tính năng` trong HTML; cấm chữ “thành công” trong hàm không gọi `fetch`. |
| Bản Pages và bản Render là hai sản phẩm khác nhau (Pages không có trợ lý, đăng nhập), nhưng giao diện không nói điều này. | Thêm dải thông báo nhỏ trên bản Pages: “Bản trình diễn tĩnh. Bản đầy đủ: <địa chỉ Render>”. |
| Nhánh làm việc `feat/postgres-supabase` đã đi xa so với `main`; Pages chỉ cập nhật từ `main`. | Gộp về `main` theo từng đợt sửa ở mục 7, để bản người dân xem không bị cũ. |

---

## 6. Điểm tốt nên giữ

- **Quy trình duyệt tách người làm rất chặt.** Người tạo, người gửi duyệt, người đối chiếu, người phê duyệt, người công bố được kiểm tra khác nhau cả ở tầng ứng dụng (`workflow.service.ts:50–57`, `:453`) lẫn trong giao dịch có khóa dòng. Đây là điểm mạnh nên nhấn trong báo cáo.
- **Đăng nhập làm đúng bài bản.** Mật khẩu băm scrypt, so sánh thời gian hằng, có băm giả khi email không tồn tại để chống dò theo thời gian (`auth.service.ts:290–292`). Phiên chỉ lưu dạng băm SHA-256, cookie `httpOnly` + `sameSite=strict`. Đặt lại mật khẩu thu hồi mọi phiên cũ.
- **Phân quyền dựa trên server, không dựa trên việc ẩn nút.** `AdminGuard` đọc vai từ CSDL ở mỗi yêu cầu; GitHub Pages còn chủ động xóa các trang nội bộ khỏi bản công khai.
- **CSDL Supabase đóng cửa đúng cách.** Bật RLS cho mọi bảng, thu quyền `anon`/`authenticated`, thu `EXECUTE` mặc định (`04_triggers_and_security.sql:241–267`). Đây là lỗi phổ biến nhất ở các đồ án Supabase, và nhóm đã tránh được.
- **Giao diện không dùng `innerHTML`** — dựng DOM bằng `textContent`, nên rất khó bị chèn mã độc từ dữ liệu.
- **Lưu hội thoại có xin đồng ý, có thời hạn 180 ngày, có nút xóa** bằng mã bí mật phía người dùng. Đây là khuôn mẫu tốt để áp dụng cho biểu mẫu báo cáo ở A1.
- **Tìm kiếm trang chủ chạy được không cần máy chủ**, trả đúng “Luật Việc làm số 74/2025/QH15” và thủ tục trợ cấp thất nghiệp 2026 khi gõ “trợ cấp thất nghiệp”.

## 7. Thứ tự sửa đề xuất

| Đợt | Nội dung | Thời gian gợi ý |
|---|---|---|
| 1 – Sửa ngay | A1 (bỏ thông báo thành công giả, thay bằng hướng dẫn 113/ngân hàng), B1 (3 dòng `req.ip`), B2 (chuyển repo private hoặc gỡ tệp), A4 (đổi `alert` thành liên kết thật) | 1 ngày |
| 2 – Người dân dùng được trên điện thoại | A2 (`@media` cho 4 trang), A3 (khung dự phòng của trợ lý), A5 (bỏ tin giả), A6, A7 | 2–3 ngày |
| 3 – Cứng hóa máy chủ | B3, B4, B6, B7 (HSTS), B8 (thêm kiểm thử vào CI) | 2–3 ngày |
| 4 – Hoàn thiện | A8 (gộp hai kiểu giao diện), B5 (tài khoản CSDL quyền hẹp), CSP đầy đủ, A9 | 1–2 tuần, nếu còn thời gian trước 05/01/2027 |

**Cách triển khai an toàn**
- Sao lưu CSDL Supabase trước khi đổi tài khoản kết nối (B5).
- Chạy `npm run test:offline`, `npm run test:db-postgres` và `tools/db/kiem-thu-sqlserver.ps1` sau mỗi đợt.
- Kiểm lại trên khung 390 px sau Đợt 2 bằng cách đo `document.documentElement.scrollWidth`.

## 8. Kịch bản kiểm tra sau khi sửa

| # | Kịch bản | Kết quả mong đợi |
|---|---|---|
| 1 | Mở `bieu-mau-bao-cao.html`, chọn ảnh, điền đủ, bấm gửi | Không còn chữ “thành công” nếu chưa có API; hiện hướng dẫn gọi 113 và ngân hàng |
| 2 | Mở 4 trang cổng ở khung 390 × 844, chạy `document.documentElement.scrollWidth` | ≤ 390; thẻ chuyên mục một cột; menu thu thành nút |
| 3 | Tắt backend, hỏi trợ lý “có người bắt tôi chuyển tiền” | Hiện khung khẩn cấp có 113, ngân hàng, liên kết trang cảnh báo |
| 4 | Bấm từng mục menu “Phản hồi – Góp ý”, “Hỗ trợ” | Mở trang thật, không còn hộp `alert` |
| 5 | Trên Render: từ máy A đăng nhập sai 11 lần; từ máy B (mạng khác) đăng nhập đúng | Máy A nhận 429; máy B đăng nhập được |
| 6 | Gửi 13 câu hỏi trợ lý trong 1 phút từ một máy | Câu thứ 13 nhận mã 429 và giao diện hiện “Bạn hỏi quá nhanh” |
| 7 | `register/request-otp` với email đã có tài khoản và email chưa có | Hai phản hồi giống hệt nhau |
| 8 | `curl -I` trang chủ bản Render | Có `Strict-Transport-Security` |
| 9 | Mở `https://github.com/<repo>/blob/main/data/eval100/blind_mapping_sealed.json` khi chưa đăng nhập GitHub | 404 |
| 10 | `npm audit --omit=dev` | Không còn mức cao, hoặc mỗi mục còn lại có ghi lý do |
| 11 | Đẩy một commit có lỗi TypeScript lên nhánh | CI báo đỏ, không triển khai Pages |

## 9. Phụ lục: ảnh nguyên trạng

Ảnh chụp nguyên trạng, không có khung đánh dấu.

### Mobile

![](anh-nhan-xet/phu-luc-mobile-trang-chu.jpg)
*Trang chủ, 390 × 844*

![](anh-nhan-xet/phu-luc-mobile-bieu-mau.jpg)
*Biểu mẫu báo cáo lừa đảo, 390 × 844*

### Web

![](anh-nhan-xet/phu-luc-web-trang-chu.jpg)
*Trang chủ, 1440 × 900*
