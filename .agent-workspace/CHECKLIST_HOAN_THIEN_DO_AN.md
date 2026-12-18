# CHECKLIST HOÀN THIỆN ĐỒ ÁN — GÓC DÂN SINH

- **Tệp này:** `C:\Users\vothi\OneDrive\Desktop\GocDanSinh\.agent-workspace\CHECKLIST_HOAN_THIEN_DO_AN.md`
- Cập nhật **17/12/2026** theo góp ý của GVHD về quy trình quản lý tài liệu.
- **Nộp đồ án: 05/01/2027.** Đóng băng mã nguồn: 29/12/2026.
- **Người làm:**
  - **PO**: trưởng nhóm, quản trị hệ thống.
  - **TV-A, TV-B, TV-C**: 3 thành viên còn lại, theo thứ tự tên trong Phụ lục 4.
- Làm xong việc nào thì đổi ⬜ thành ✅ và chuyển dòng đó lên Phần 1.

**Mục lục**
- [Quy trình quản lý tài liệu (theo góp ý GVHD)](#quy-trình-quản-lý-tài-liệu-theo-góp-ý-gvhd)
- [Phần 1 — ĐÃ LÀM](#phần-1--đã-làm)
- [Phần 2 — CHƯA LÀM](#phần-2--chưa-làm)
- [Bảng đối chiếu tiêu chí TC](#bảng-đối-chiếu-tiêu-chí-tc)

---

## Quy trình quản lý tài liệu (theo góp ý GVHD)

GVHD đã góp ý về quy trình quản lý tài liệu. Nhóm đúc kết lại thành **5 bước** như dưới đây. Quy trình này **thay cho** cách làm cũ, gồm hai điểm: (1) 3 vai trò Soạn thảo → Kiểm duyệt → Công bố cho mọi tài liệu, và (2) tự động công bố nguồn nhà nước mà không có người duyệt.

```
 ① TIẾP NHẬN      ② KIỂM TRA        ③ PHÂN LOẠI             ④ PHÊ DUYỆT     ⑤ QUẢN LÝ HIỆU LỰC
 VÀ ĐỐI CHIẾU  →  TỰ ĐỘNG       →  VÀ KIỂM DUYỆT        →  CÔNG BỐ      →  VÀ HẬU KIỂM
 (Biên tập viên)  (Hệ thống)       ┌ Rủi ro thấp: nhanh  ┐  (Người phê     (Hệ thống +
                                   └ Rủi ro cao: xác minh┘   duyệt)         Kiểm duyệt viên)
```

| Bước | Ai làm | Làm gì | Kết quả |
|---|---|---|---|
| **① Tiếp nhận và đối chiếu** | **Biên tập viên** (TV-A) | Đọc văn bản gốc. Tự đối chiếu nội dung **trước khi** nhập. Nhập số hiệu, cơ quan ban hành, ngày ban hành, ngày hiệu lực, tình trạng hiệu lực, phạm vi áp dụng, URL nguồn, nhóm LEGAL/ADMIN/SCAM. Ghi quan hệ với văn bản khác nếu có (sửa đổi, bổ sung, thay thế, bãi bỏ). Đánh dấu ô "Đã đối chiếu với bản gốc". Tài liệu thu thập tự động (Công báo, cổng nhà nước, tin lừa đảo) cũng vào bước này: hệ thống điền sẵn, biên tập viên đối chiếu và xác nhận. | Bản nháp đủ thông tin |
| **② Kiểm tra tự động** | Hệ thống | Kiểm tra: URL nguồn hợp lệ, HTTPS, mã SHA-256 của tệp, đủ trường bắt buộc, không trùng (theo URL và SHA-256), ngày tháng hợp lý (hiệu lực không trước ngày ban hành). Phát hiện văn bản cũ bị ảnh hưởng (trùng số hiệu, bị sửa đổi hoặc thay thế). | Đạt → sang ③. Không đạt → trả về ① kèm lý do |
| **③ Phân loại và kiểm duyệt** | Hệ thống đề xuất mức rủi ro; **Kiểm duyệt viên** (TV-B) xác minh tài liệu rủi ro cao | **Rủi ro thấp → phê duyệt nhanh**, đi thẳng sang ④. Rủi ro thấp khi: nguồn nhà nước trong danh sách tin cậy, qua đủ ②, còn hiệu lực, không sửa đổi hoặc thay thế văn bản đang công bố. **Rủi ro cao → cần xác minh**: kiểm duyệt viên đối chiếu lại với bản gốc, kiểm tra hiệu lực và văn bản liên quan, ghi ý kiến. Rủi ro cao khi rơi vào một trong các trường hợp: nguồn ngoài nhà nước hoặc báo chí; tệp quét (OCR); thiếu hoặc mâu thuẫn thông tin; sửa đổi, thay thế hoặc bãi bỏ văn bản đang công bố; chưa đến ngày hiệu lực; khác địa bàn TP.HCM; cảnh báo lừa đảo có hướng dẫn hành động; nhập tay không có URL. | Đạt → ④. Không đạt → trả về ① |
| **④ Phê duyệt công bố** | **Người phê duyệt** (TV-C) | Bấm công bố. Hệ thống **chặn** người đã nhập tài liệu tự phê duyệt tài liệu của mình. Sau khi công bố, hệ thống tự cập nhật chỉ mục để trợ lý AI dùng được ngay. | Tài liệu công khai; AI trả lời được |
| **⑤ Quản lý hiệu lực và hậu kiểm** | Hệ thống + Kiểm duyệt viên | **Khi văn bản mới thay thế hoặc sửa đổi văn bản cũ:** văn bản cũ tự chuyển trạng thái "Hết hiệu lực / Đã được thay thế / Đã sửa đổi một phần". Trang văn bản cũ hiện thông báo kèm link sang văn bản mới. AI không dùng văn bản hết hiệu lực làm căn cứ; với văn bản sửa đổi một phần thì trích kèm văn bản sửa đổi. **Theo lịch:** văn bản đến ngày hết hiệu lực thì tự chuyển trạng thái. Mỗi tháng hệ thống liệt kê các văn bản cần kiểm tra lại. **Hậu kiểm:** người dùng báo sai, hoặc kiểm duyệt viên phát hiện sai thì gỡ công bố ngay hoặc sửa thành phiên bản mới. **Lưu trữ:** giữ mọi phiên bản cũ kèm lịch sử ai làm gì, lúc nào; không xóa. | Kho luôn đúng hiệu lực; truy vết được |

Mỗi bước ghi lại người làm, thời điểm và lý do vào lịch sử kiểm duyệt. Hệ thống hiện đã có lịch sử này (`moderation_event`) và có phiên bản tài liệu (`knowledge_version`).

**Phân vai mới:** Biên tập viên (TV-A) = Soạn thảo cũ, gộp thêm khâu kiểm tra nội dung. Kiểm duyệt viên (TV-B) nay chỉ xác minh tài liệu rủi ro cao và hậu kiểm. Người phê duyệt (TV-C) = Công bố cũ. PO là quản trị viên.

---

## Phần 1 — ĐÃ LÀM

### Hệ thống đã có sẵn (kế thừa, cần kiểm lại khi hoàn thiện)

| ✓ | Việc | Ghi chú |
|---|---|---|
| ✅ | Website Góc Dân Sinh: trang chủ, tìm kiếm, cảnh báo lừa đảo, thủ tục, giới thiệu, chính sách | `public/` |
| ✅ | Backend NestJS + SQL Server; đăng nhập, mật khẩu băm scrypt, phân quyền theo vai trò | `src/auth`, `src/admin` |
| ✅ | Quy trình nháp → gửi duyệt → duyệt/từ chối, có phiên bản tài liệu và lịch sử kiểm duyệt; chặn tự duyệt | `src/admin/workflow.service.ts` |
| ✅ | Tìm kiếm tiếng Việt có dấu và không dấu | `src/search` |
| ✅ | Trợ lý hỏi đáp: nhận diện câu ngoài phạm vi (mức cơ bản), sơ cứu khi lộ OTP hoặc bị lừa chuyển tiền, che thông tin nhạy cảm, nhớ 3 câu gần nhất, nối mô hình Ollama chạy trên máy | `src/assistant` |
| ✅ | Phản hồi hữu ích/chưa hữu ích có mã biên nhận, không lưu câu hỏi | `src/feedback` |
| ✅ | Thu thập nguồn Công báo (RSS), thư viện văn bản chính thống, tiếp nhận minh chứng có SHA-256 | `tools/source`, `src/admin` |
| ✅ | Bộ 100 câu hỏi thực nghiệm (chưa có đáp án chuẩn) | `data/eval100` |

### Đã làm trong đợt này

| ✓ | Việc | Ai | Ngày |
|---|---|---|---|
| ✅ | Tắt 2 tác vụ tự chạy cũ (RSS Công báo, thư viện chính thống) để không ghi vào DB thật | PO | 16/12 |
| ✅ | Bộ kiểm thử SQL an toàn: chỉ chạy trên DB thử, có hồ sơ cho phép dùng một lần, chụp và so sánh DB thật trước/sau; 25 kiểm tra offline đạt (còn 1 lỗi cần sửa, xem B1) | PO | 16/12 |
| ✅ | Gom tài liệu kế hoạch và hướng dẫn thành ít tệp, có mục lục | PO | 16/12 |
| ✅ | Kế hoạch rút gọn để kịp nộp 05/01/2027; phân công nhóm | PO | 16/12 |
| ✅ | Soạn tin nhắn xin GVHD xác nhận 14 điểm | PO | 16/12 |
| ✅ | Soạn phiếu khảo sát nhu cầu (Phiếu 1) và phiếu đánh giá hài lòng (Phiếu 2): `KHAO_SAT_NGUOI_DUNG.md` | PO | 16/12 |
| ✅ | Nhận góp ý GVHD về quy trình quản lý tài liệu; đúc kết thành quy trình 5 bước | PO | 17/12 |

---

## Phần 2 — CHƯA LÀM

Mốc kiểm tra:
- **19/12**: có DB demo.
- **24/12**: ≥ 10 văn bản đi hết quy trình 5 bước; AI trả lời có trích dẫn.
- **29/12**: đóng băng mã nguồn.
- **02/01**: có bảng kết quả thực nghiệm.
- **05/01**: nộp đồ án.

### A. Hồ sơ và GVHD

| ✓ | Mã | Việc | Ai | Hạn | Xong khi |
|---|---|---|---|---|---|
| ⬜ | A1 | Gửi GVHD tin nhắn xác nhận (mục 4 của `CAN_NGUOI_DUNG_DUYET.md`), kèm tệp khảo sát và quy trình 5 bước ở trên | PO | 17/12 | Đã gửi |
| ⬜ | A2 | Nhận trả lời GVHD cho các mục còn lại | PO | 19/12 | Có trả lời |
| ⬜ | A3 | Phụ lục 4 (phiếu đăng ký đề tài) theo yêu cầu GVHD | PO | 20/12 | Có tệp |
| ⬜ | A4 | Chốt kiểu trích dẫn tài liệu tham khảo | PO | 19/12 | Đã chốt |
| ⬜ | A5 | Báo phân công cho nhóm (ghép tên thật vào TV-A/B/C) | PO | 17/12 | Mọi người xác nhận |
| ⬜ | A6 | Commit và push các tài liệu kế hoạch | PO | 17/12 | Có trên GitHub |

### B. Hạ tầng

| ✓ | Mã | Việc | Ai | Hạn | Xong khi |
|---|---|---|---|---|---|
| ⬜ | B1 | Sửa lỗi cuối bộ kiểm thử SQL: chỉ xóa DB thử **sau khi** so sánh DB thật lần cuối khớp; thêm 4 test; merge vào `main` | PO | 18/12 | Test an toàn đạt |
| ⬜ | B2 | Cài Tesseract OCR có tiếng Việt | TV-A | 17/12 | Đọc được ảnh chữ tiếng Việt có dấu |
| ⬜ | B3 | Sao lưu DB thật (chỉ sao chép, không ghi) và thử khôi phục vào DB thử | PO | 18/12 | Khôi phục đúng; DB thật không đổi |
| ⬜ | B4 | Dựng DB demo `GocDanSinh_Demo` từ bản sao lưu; chạy migration 10 → 11 → 12; ứng dụng chạy trên DB demo | PO | 19/12 | Đủ bảng, ứng dụng chạy |
| ⬜ | B5 | Tạo tài khoản theo vai mới: Quản trị (PO), Biên tập viên (TV-A), Kiểm duyệt viên (TV-B), Người phê duyệt (TV-C), Người xem (hội đồng); mật khẩu ngẫu nhiên lưu ngoài repo | PO | 20/12 | Đăng nhập đúng vai |
| ⬜ | B6 | Gỡ email cá nhân khỏi `sql/04` và 5 trang `public/*.html`; thêm kiểm tra tự động chặn email | PO | 18/12 | Quét 0 email |
| ⬜ | B7 | Cập nhật hướng dẫn cài đặt cho DB demo | TV-A | 20/12 | Làm theo được trên máy khác |

### C. Quy trình quản lý tài liệu 5 bước

| ✓ | Mã | Việc | Bước | Ai | Hạn | Xong khi |
|---|---|---|---|---|---|---|
| ⬜ | C1 | Danh sách nguồn tin cậy: tên cơ quan, tên miền, loại nguồn, URL đã kiểm tra mở được, mức "nhà nước"/"khác" | ② ③ | TV-A | 19/12 | Mỗi URL có ngày kiểm tra |
| ⬜ | C2 | Form tiếp nhận: đủ trường bắt buộc, chọn nhóm LEGAL/ADMIN/SCAM, ô "Đã đối chiếu với bản gốc", ô quan hệ văn bản (sửa đổi / bổ sung / thay thế / bãi bỏ + văn bản bị ảnh hưởng) | ① | TV-A | 20/12 | Nhập được 1 văn bản đủ trường |
| ⬜ | C3 | Gộp vai Soạn thảo + Kiểm tra nội dung thành Biên tập viên trong phân quyền; chặn biên tập viên tự phê duyệt | ① ④ | TV-A | 20/12 | Test chặn tự duyệt đạt |
| ⬜ | C4 | Thu thập tự động: tải PDF/HTML từ nguồn tin cậy, tính SHA-256, OCR nếu là tệp quét, điền sẵn thông tin, chống trùng; đưa vào bước ① chờ biên tập viên xác nhận | ① ② | TV-A | 22/12 | Chạy được trên ≥ 3 nguồn thật |
| ⬜ | C5 | Kiểm tra tự động: URL, HTTPS, SHA-256, đủ trường, trùng lặp, ngày tháng hợp lý, phát hiện văn bản cũ bị ảnh hưởng; không đạt thì trả về kèm lý do | ② | TV-A | 21/12 | Test từng điều kiện |
| ⬜ | C6 | Phân loại rủi ro tự động theo tiêu chí ở bước ③; luồng nhanh đi thẳng sang phê duyệt; luồng cần xác minh vào hàng chờ của kiểm duyệt viên | ③ | TV-A | 22/12 | Thử 1 văn bản mỗi luồng |
| ⬜ | C7 | Phê duyệt công bố xong thì tự cập nhật chỉ mục AI; gỡ công bố thì AI không dùng nữa | ④ | TV-A | 22/12 | Công bố rồi hỏi được, gỡ rồi hết |
| ⬜ | C8 | Quản lý hiệu lực: quan hệ văn bản; văn bản cũ tự chuyển "Hết hiệu lực / Đã thay thế / Sửa đổi một phần"; thông báo trên trang văn bản cũ kèm link văn bản mới; AI không dùng văn bản hết hiệu lực; văn bản sửa đổi một phần thì trích kèm văn bản sửa đổi | ⑤ | TV-A | 23/12 | Thử 1 cặp thay thế, 1 cặp sửa đổi |
| ⬜ | C9 | Hậu kiểm theo lịch: tự chuyển trạng thái khi đến ngày hết hiệu lực; báo cáo tháng "văn bản cần kiểm tra lại"; nút báo sai cho người dùng; gỡ hoặc sửa thành phiên bản mới | ⑤ | TV-A | 24/12 | Chạy được lệnh hậu kiểm |
| ⬜ | C10 | Lưu trữ: giữ mọi phiên bản cũ và lịch sử thao tác; trang xem lịch sử một văn bản | ⑤ | TV-A | 24/12 | Xem được lịch sử 1 văn bản |
| ⬜ | C11 | Tin cảnh báo lừa đảo từ công an, cơ quan an toàn thông tin, cổng TP.HCM, kênh địa phương: chỉ lưu tiêu đề, ngày, link gốc, trích đoạn ≤ 300 ký tự; đi qua quy trình 5 bước | ①–④ | TV-A | 23/12 | Chạy được trên ≥ 3 nguồn |
| ⬜ | C12 | Ánh xạ 10 chủ đề của bộ câu hỏi với 3 nhóm LEGAL/ADMIN/SCAM | — | TV-A | 19/12 | Bảng ánh xạ |
| ⬜ | C13 | Đưa ≥ 10 văn bản đi hết 5 bước (có cả luồng nhanh và luồng xác minh, ít nhất 1 trường hợp thay thế văn bản cũ) | ①–⑤ | TV-A, TV-B, TV-C | 24/12 | Có lịch sử đầy đủ |
| ⬜ | C14 | Phủ đủ tài liệu cho bộ câu hỏi thực nghiệm, cả 3 nhóm | ① | TV-A + PO | 24/12 | Mỗi câu có tài liệu căn cứ trong kho |
| ⬜ | C15 | Phiếu rà soát hiệu lực và phạm vi áp dụng của tài liệu dùng cho thực nghiệm | ⑤ | TV-B | 26/12 | Phiếu đủ |

### D. Trợ lý AI

| ✓ | Mã | Việc | Ai | Hạn | Xong khi |
|---|---|---|---|---|---|
| ⬜ | D1 | Chia văn bản theo Chương/Điều/Khoản/Điểm; đánh dấu biểu mẫu | TV-B | 18/12 | ≥ 15 test đạt |
| ⬜ | D2 | Hiểu câu gõ sai chính tả, thiếu dấu, viết tắt, teencode (từ điển ≥ 150 mục + sửa lỗi gõ) | TV-B | 19/12 | ≥ 80 ca lỗi đúng 100%; câu viết đúng không bị đổi |
| ⬜ | D3 | Giữ phạm vi: từ chối lịch sự câu ngoài lề, chống chèn lệnh, câu hỗn hợp chỉ trả lời phần trong phạm vi | TV-B | 20/12 | Từ chối đúng ≥ 95%, không từ chối nhầm ≥ 95% |
| ⬜ | D4 | Kiểm lại phần đã có: sơ cứu OTP, che thông tin nhạy cảm | TV-B | 20/12 | Test cũ vẫn đạt |
| ⬜ | D5 | Bảng đối chiếu tuân thủ Luật 91/2025/QH15 và Nghị định 356/2025/NĐ-CP (`docs/TUAN_THU_DU_LIEU_CA_NHAN.md`) | TV-B + PO | 21/12 | Mỗi nghĩa vụ có cách đáp ứng |
| ⬜ | D6 | Lưu hội thoại theo luật: hỏi đồng ý (không chọn sẵn), ẩn danh, che thông tin nhạy cảm, tự xóa sau 180 ngày, người dùng tự xóa được; nhớ 10 lượt; hiểu câu hỏi nối tiếp | TV-B | 22/12 | ≥ 25 kịch bản; chọn "không lưu" thì DB trống |
| ⬜ | D7 | Chỉ mục AI chỉ gồm tài liệu đã công bố **và còn hiệu lực** | TV-B | 22/12 | Tài liệu nháp hoặc hết hiệu lực không xuất hiện |
| ⬜ | D8 | Truy hồi kết hợp từ khóa + ngữ nghĩa, lấy 5 kết quả đầu | TV-B | 23/12 | Có Hit@5 trên tập dev |
| ⬜ | D9 | Câu trả lời bằng Ollama chỉ dựa trên tài liệu tìm được. Khung trả lời: kết luận → các bước → căn cứ (bấm được) → nhãn "Đã kiểm duyệt" hoặc "Phê duyệt nhanh" → mục liên quan | TV-B | 24/12 | Trả lời được 10 câu dev |
| ⬜ | D10 | Kiểm trích dẫn: trích dẫn sai thì bỏ; không có căn cứ thì báo "thiếu căn cứ", không bịa | TV-B | 24/12 | 100% câu có nội dung đều có trích dẫn hợp lệ |
| ⬜ | D11 | Cải thiện từ hội thoại đã lưu: danh sách câu chưa trả lời được, đề xuất bổ sung từ viết tắt, đề xuất câu hỏi thường gặp; có công tắc tắt | TV-B | 26/12 | Chạy với dữ liệu giả lập |

### E. Giao diện web

| ✓ | Mã | Việc | Ai | Hạn | Xong khi |
|---|---|---|---|---|---|
| ⬜ | E1 | Giao diện chat: "đang tìm căn cứ…", nút hủy, "Cuộc trò chuyện mới", "Xóa hội thoại của tôi" | TV-B | 24/12 | Dùng được |
| ⬜ | E2 | Hiển thị tốt trên điện thoại (375 px) và máy tính (1280 px) | TV-B | 27/12 | Ảnh chụp 2 cỡ |
| ⬜ | E3 | Thông báo phạm vi và giới hạn hỗ trợ trên trang chat và chân trang | TV-B | 26/12 | Có trên mọi trang |
| ⬜ | E4 | Cập nhật chính sách bảo mật theo cách lưu hội thoại | TV-B + PO | 22/12 | Khớp D5 |
| ⬜ | E5 | Trang cảnh báo lừa đảo: khối "Cảnh báo mới từ cơ quan chức năng", lọc theo dạng lừa đảo, link bài gốc | TV-A | 24/12 | Hiện tin đã công bố |
| ⬜ | E6 | Trang văn bản: trạng thái hiệu lực, thông báo "đã được thay thế bởi…", mục "Liên quan" (luật ↔ thủ tục ↔ lừa đảo) | TV-A | 25/12 | Có ở cả 3 nhóm |
| ⬜ | E7 | Tìm kiếm chịu được gõ sai và viết tắt; lọc theo nhóm và hiệu lực | TV-A | 25/12 | Ra kết quả cả 3 nhóm |
| ⬜ | E8 | Trang quản trị: hàng chờ theo luồng (nhanh / cần xác minh), danh sách văn bản cần hậu kiểm | TV-A | 24/12 | Mỗi vai thấy đúng việc của mình |

### F. Bảo mật, hiệu năng, vận hành

| ✓ | Mã | Việc | Ai | Hạn | Xong khi |
|---|---|---|---|---|---|
| ⬜ | F1 | Test truy cập trái quyền mọi chức năng quản trị (không đăng nhập, sai vai, tự phê duyệt, sửa bài đã công bố) | TV-C | 27/12 | 100% bị chặn |
| ⬜ | F2 | Giới hạn tần suất gọi chat và đăng nhập | TV-C | 27/12 | Có test |
| ⬜ | F3 | Quét mật khẩu, khóa, chuỗi kết nối trong repo | TV-C | 27/12 | 0 kết quả |
| ⬜ | F4 | Đo tốc độ tìm kiếm trên 50 truy vấn: trung vị ≤ 3 giây | TV-C | 27/12 | Có số đo + cấu hình máy |
| ⬜ | F5 | Đo tốc độ hỏi đáp trên 30 câu: trung vị ≤ 20 giây | TV-C | 27/12 | Có số đo + cấu hình máy |
| ⬜ | F6 | Cấu hình chạy thật: `.env.example` đủ biến, cookie an toàn, header bảo mật | TV-C | 28/12 | Khởi động được |
| ⬜ | F7 | Sao lưu DB demo hằng ngày + script khôi phục | TV-C | 28/12 | Khôi phục thử được |
| ⬜ | F8 | Trang kiểm tra tình trạng (DB, Ollama, chỉ mục); log không chứa thông tin nhạy cảm | TV-C | 28/12 | Hiện đủ trạng thái |
| ⬜ | F9 | Tài liệu vận hành `docs/VAN_HANH.md` | TV-C | 28/12 | Làm theo được trên thư mục sạch |

### G. Kiểm thử

| ✓ | Mã | Việc | Ai | Hạn | Xong khi |
|---|---|---|---|---|---|
| ⬜ | G1 | Toàn bộ test tự động đạt | TV-C | 28/12 | 0 lỗi |
| ⬜ | G2 | Test HTTP các chức năng chính | TV-C | 27/12 | Đạt |
| ⬜ | G3 | Kiểm thử trên trình duyệt theo `docs/CHECKLIST_TC01_TC36.md` | TV-C | 28/12 | Mỗi ca ghi đạt/không |
| ⬜ | G4 | Danh sách lỗi và trạng thái sửa | TV-C | 28/12 | Không còn lỗi nghiêm trọng |
| ⬜ | G5 | Thử trọn quy trình 5 bước: nhập → kiểm tra → phân loại (2 luồng) → công bố → AI hỏi được → văn bản mới thay thế → văn bản cũ tự hết hiệu lực → AI không dùng văn bản cũ | TV-C + TV-B | 26/12 | Đi hết chuỗi |
| ⬜ | G6 | Báo cáo kiểm thử: kịch bản, kết quả, lỗi, hạn chế | TV-C | 30/12 | Có tài liệu |

### H. Thực nghiệm đánh giá

| ✓ | Mã | Việc | Ai | Hạn | Xong khi |
|---|---|---|---|---|---|
| ⬜ | H1 | Chọn 40 câu đánh giá (8 câu mỗi nhóm A–E) và 10 câu dev riêng | PO | 18/12 | 2 danh sách không trùng |
| ⬜ | H2 | Rubric chấm 0–2 (đúng nội dung, bám căn cứ, trích dẫn) | Cả nhóm | 19/12 | Rubric thống nhất |
| ⬜ | H3 | Đáp án chuẩn + căn cứ chuẩn cho 40 + 10 câu | PO | 24/12 | Mỗi câu có đáp án và nguồn |
| ⬜ | H4 | Công cụ chạy thực nghiệm C0, C1, C2, C4; ghi phiên bản mã và chỉ mục | TV-A | 27/12 | Chạy thử trên dev đạt |
| ⬜ | H5 | Công cụ tính Hit@5, tỷ lệ từ chối đúng, tỷ lệ có trích dẫn, độ trễ, khoảng tin cậy 95% | TV-A | 27/12 | Có công cụ |
| ⬜ | H6 | Chọn tham số chỉ trên 10 câu dev | TV-A | 28/12 | Ghi tham số |
| ⬜ | H7 | Đóng băng mã nguồn: tắt D11, gắn tag `freeze-v1` | PO | 29/12 | Tag trên GitHub |
| ⬜ | H8 | Chạy chính thức C0, C1, C2, C4 | PO | 30/12 | Có tệp kết quả |
| ⬜ | H9 | Xuất 160 phiếu chấm (40 câu × C2, C4 × 2 người), ẩn tên cấu hình | TV-A | 30/12 | 2 tệp phiếu |
| ⬜ | H10 | Chấm độc lập, không xem điểm của nhau | TV-B, TV-C | 01/01 | 160 phiếu đủ |
| ⬜ | H11 | Tính Accuracy, Groundedness, Citation Accuracy, kappa | PO | 02/01 | Bảng kết quả |
| ⬜ | H12 | Bảng, biểu đồ so với ngưỡng TC15–TC22, kèm khoảng tin cậy | TV-C + TV-B | 02/01 | Bảng hoàn chỉnh |

### I. Khảo sát người dùng (chi tiết trong `KHAO_SAT_NGUOI_DUNG.md`)

| ✓ | Mã | Việc | Ai | Hạn | Xong khi |
|---|---|---|---|---|---|
| ⬜ | I1 | Tạo Google Form Phiếu 1, tắt thu thập email | PO | 17/12 | Có link |
| ⬜ | I2 | Phát Phiếu 1 | Cả nhóm | 22/12 | ≥ 50 phiếu (tối thiểu 30) |
| ⬜ | I3 | Tổng hợp Phiếu 1 cho Chương 1–2 | PO | 23/12 | Bảng, biểu đồ |
| ⬜ | I4 | Phiếu 2: 5 người dùng thử | TV-C | 02/01 | 5 phiếu |
| ⬜ | I5 | Tổng hợp Phiếu 2 cho Chương 4 | TV-C | 03/01 | Bảng kết quả |

### J. Báo cáo đồ án

| ✓ | Mã | Việc | Ai | Hạn | Xong khi |
|---|---|---|---|---|---|
| ⬜ | J1 | Khung báo cáo theo mẫu của Trường | PO | 20/12 | Có khung |
| ⬜ | J2 | Chương 1: tổng quan, lý do, mục tiêu, phạm vi (kèm kết quả khảo sát) | TV-A | 27/12 | Bản thảo |
| ⬜ | J3 | Chương 2: cơ sở lý thuyết, công trình liên quan | TV-A | 27/12 | Bản thảo |
| ⬜ | J4 | Chương 3: yêu cầu, kiến trúc, mô hình dữ liệu, quy trình RAG, **quy trình quản lý tài liệu 5 bước**, bảo vệ dữ liệu cá nhân | PO | 28/12 | Bản thảo |
| ⬜ | J5 | Sửa mục 1.1.4 và TC04 theo quy trình 5 bước (thay "3 vai trò Soạn thảo – Kiểm duyệt – Công bố") | PO | 28/12 | Không còn mâu thuẫn |
| ⬜ | J6 | Chương 4: triển khai, kiểm thử, kết quả thực nghiệm, khảo sát, thảo luận | TV-B, TV-C | 03/01 | Bản thảo |
| ⬜ | J7 | Chương 5: kết luận, hạn chế, hướng phát triển | PO | 03/01 | Bản thảo |
| ⬜ | J8 | Phụ lục: nguồn, bộ câu hỏi + đáp án, rubric, phiếu khảo sát, bảng tuân thủ, hướng dẫn cài đặt | Cả nhóm | 03/01 | Đủ |
| ⬜ | J9 | Tài liệu tham khảo đúng kiểu trích dẫn | TV-A | 03/01 | Thống nhất |
| ⬜ | J10 | Kiểm tra trùng lặp theo quy định của Trường | PO | 04/01 | Đạt |
| ⬜ | J11 | Gửi GVHD bản thảo, sửa theo góp ý | PO | 03–04/01 | Đã sửa |
| ⬜ | J12 | Định dạng cuối, xuất Word và PDF | PO | 04/01 | 2 tệp |
| ⬜ | J13 | Slide bảo vệ | Cả nhóm | 04/01 | Có slide |
| ⬜ | J14 | Video trình diễn dự phòng (tìm kiếm, hỏi đáp, câu ngoài phạm vi, cảnh báo lừa đảo, quy trình 5 bước) | TV-C | 31/12 | Video 5–8 phút |

### K. Đưa lên Internet, đóng gói, nộp

| ✓ | Mã | Việc | Ai | Hạn | Xong khi |
|---|---|---|---|---|---|
| ⬜ | K1 | Bật/tắt công khai qua Cloudflare Tunnel; dùng DB demo; ứng dụng và Ollama chỉ chạy nội bộ máy | TV-C | 31/12 | Có link HTTPS |
| ⬜ | K2 | Chặn trang quản trị từ Internet; chạy lại test trái quyền qua link công khai | TV-C | 31/12 | 100% bị chặn |
| ⬜ | K3 | Thử bằng điện thoại 4G | TV-C | 01/01 | Dùng được |
| ⬜ | K4 | (Tùy chọn) Link cố định: tài khoản Cloudflare + tên miền | PO | 02/01 | Link không đổi |
| ⬜ | K5 | Rà gói nộp: email, số điện thoại, MSSV, mật khẩu, khóa; loại `.env`, log, dữ liệu hội thoại | PO | 03/01 | 0 phát hiện |
| ⬜ | K6 | Đóng gói mã nguồn, tài liệu, kết quả; ghi mã SHA-256 | PO | 04/01 | Có gói |
| ⬜ | K7 | Gửi link hệ thống cho GVHD và hội đồng; giữ máy bật khi chấm | PO | 05/01 | Truy cập được |
| ⬜ | K8 | **Nộp đồ án** | PO | **05/01/2027** | Đã nộp |

### Nếu trễ hạn

- Bỏ theo thứ tự: D11 → K4 → mục "Liên quan" tự động ở E6 (giữ liên kết nhập tay) → C9 rút gọn còn tự chuyển trạng thái khi hết hạn → chấm người còn 30 câu.
- **Không được bỏ:** B4, C2–C8, C13, D7–D10, H7–H12, J2–J7, K5–K8.

---

## Bảng đối chiếu tiêu chí TC

| TC | Việc |
|---|---|
| TC01–TC03 | C1, C2, C4, C11, C12 |
| TC04 | C3, C6, C7, C13 |
| TC05, TC06 | C8, C9, C10, C15 |
| TC07, TC13 | B4, G5 |
| TC08 | E5–E7, C14 |
| TC09–TC11 | D1, D6–D10 |
| TC12, TC25 | B5, C3, F1, F2, K2 |
| TC14, TC26, TC34 | G1–G6 |
| TC15–TC20 | D8–D10, H1–H12 |
| TC21, TC22 | F4, F5 |
| TC23 | D2, E1, E2, I4 |
| TC24 | B6, D5, E4, F3, K5 |
| TC27, TC36 | B7, F9, K6 |
| TC28 | E3 |
| TC29–TC35 | H3, J1–J14 |
