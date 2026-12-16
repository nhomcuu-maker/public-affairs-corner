# CHECKLIST HOÀN THIỆN ĐỒ ÁN — GÓC DÂN SINH

- **Tệp này:** `C:\Users\vothi\OneDrive\Desktop\GocDanSinh\.agent-workspace\CHECKLIST_HOAN_THIEN_DO_AN.md`
- Lập 16/12/2026. **Nộp đồ án: 05/01/2027.** Đóng băng mã nguồn: 29/12/2026.
- Căn cứ: tệp định hướng `bao-cao\định hướng phát triển đồ án.docx` (TC01–TC36) và các quyết định của PO ngày 16/12/2026 (tự động công bố nguồn nhà nước, lưu hội thoại theo luật, đưa lên Internet, khảo sát người dùng).
- **Cách dùng:** làm xong việc nào thì đổi ⬜ thành ✅ ở cột đầu. Cột "Ai": PO = anh/chị; TV-A/B/C = 3 thành viên còn lại (thứ tự tên trong Phụ lục 4, bỏ PO). Việc kỹ thuật do thành viên nhóm tự làm (16/12/2026), chia theo mảng: **PO** = DB, Git, chạy thực nghiệm, đóng gói; **TV-A** = tiếp nhận tài liệu, kho tri thức, tìm kiếm, công cụ thực nghiệm (runner, chỉ số, phiếu chấm); **TV-B** = trợ lý AI và giao diện chat; **TV-C** = bảo mật, hiệu năng, vận hành, kiểm thử, đưa lên Internet. Cột "TC" là tiêu chí trong tệp định hướng mà việc đó đáp ứng.
- Đã ngừng giao việc cho Antigravity (16/12/2026). Các tệp prompt cũ chỉ còn để tham khảo.

## Tiến độ tổng

| Nhóm việc | Số việc | Hạn |
|---|---|---|
| A. Hồ sơ, GVHD | 6 | 18/12 |
| B. Hạ tầng và dữ liệu nền | 8 | 20/12 |
| C. Kho tri thức | 10 | 24/12 |
| D. Trợ lý AI (RAG) | 12 | 26/12 |
| E. Giao diện web | 7 | 27/12 |
| F. Bảo mật, hiệu năng, vận hành | 9 | 28/12 |
| G. Kiểm thử | 6 | 28/12 |
| H. Thực nghiệm đánh giá | 12 | 02/01 |
| I. Khảo sát người dùng | 6 | 03/01 |
| J. Báo cáo đồ án | 14 | 04/01 |
| K. Đưa lên Internet, đóng gói, nộp | 8 | 05/01 |

Mốc kiểm tra: **19/12** DB demo xong · **24/12** ≥ 10 văn bản công bố, AI trả lời có trích dẫn · **29/12** đóng băng · **02/01** có bảng kết quả · **05/01** nộp.

---

## A. Hồ sơ và GVHD

| ✓ | Mã | Việc | Ai | Hạn | Đạt khi | TC |
|---|---|---|---|---|---|---|
| ⬜ | A1 | Gửi GVHD tin nhắn xác nhận (mục 4 của `CAN_NGUOI_DUNG_DUYET.md`) kèm tệp khảo sát | PO | 17/12 | Đã gửi | — |
| ⬜ | A2 | Nhận trả lời GVHD, chuyển cho Claude ghi vào hồ sơ quyết định | PO | 19/12 | Có trả lời từng mục 1–14 | — |
| ⬜ | A3 | Phụ lục 4 (phiếu đăng ký đề tài): có bản theo yêu cầu GVHD (PDF có chữ ký nếu cần) | PO | 20/12 | Có tệp | — |
| ⬜ | A4 | Chốt kiểu trích dẫn tài liệu tham khảo theo quy định của Trường | PO | 19/12 | Ghi trong hồ sơ | TC35 |
| ⬜ | A5 | Thông báo phân công cho nhóm (PO: quản trị, đáp án chuẩn, Chương 3; TV-A: soạn nội dung, Chương 1–2; TV-B: kiểm duyệt, chấm 1, Chương 4; TV-C: công bố, chấm 2, khảo sát, Chương 4) | PO | 17/12 | Mọi người xác nhận | — |
| ⬜ | A6 | Commit và push các tài liệu kế hoạch đã gom (nhánh riêng, không lẫn nhánh mã) | PO | 17/12 | Có commit trên GitHub | TC36 |

## B. Hạ tầng và dữ liệu nền

| ✓ | Mã | Việc | Ai | Hạn | Đạt khi | TC |
|---|---|---|---|---|---|---|
| ✅ | B1 | Tắt 2 tác vụ tự chạy cũ (RSS Công báo, thư viện chính thống) | PO | 16/12 | Cả hai Disabled | — |
| ⬜ | B2 | Sửa lỗi cuối bộ kiểm thử SQL: chỉ xóa DB thử sau khi kiểm DB thật lần cuối khớp; thêm 4 test; merge nhánh `dot2a/q-test-04a` | PO | 18/12 | Test an toàn đạt, Claude nghiệm thu | TC14 |
| ⬜ | B3 | Cài Tesseract OCR có tiếng Việt (`vie`) | TV-A | 17/12 | OCR được ảnh chữ tiếng Việt có dấu | TC31 |
| ⬜ | B4 | Sao lưu DB thật (chỉ đọc, `COPY_ONLY`) và diễn tập khôi phục vào DB thử | Claude + PO | 18/12 | Khôi phục đúng; DB thật không đổi | TC06 |
| ⬜ | B5 | Dựng DB demo `GocDanSinh_Demo` từ bản sao lưu, chạy migration 10 → 11 → 12; ứng dụng trỏ vào DB demo | PO | 19/12 | Đủ bảng; ứng dụng chạy | TC07, TC13 |
| ⬜ | B6 | Tạo tài khoản admin, author, reviewer, publisher (+ viewer cho hội đồng); mật khẩu ngẫu nhiên, lưu ngoài repo; phát riêng cho từng người | PO | 20/12 | Đăng nhập đúng vai trò; author không tự duyệt được | TC12 |
| ⬜ | B7 | Gỡ email cá nhân khỏi `sql/04` và 5 trang `public/*.html`; thêm kiểm tra tự động chặn email | PO | 18/12 | Quét 0 email cá nhân | TC24 |
| ⬜ | B8 | Hướng dẫn cài đặt cập nhật cho DB demo (`docs/HUONG_DAN_CAI_DAT_VA_CHAY.md`) | TV-A | 20/12 | Làm theo được trên máy khác | TC27 |

## C. Kho tri thức

| ✓ | Mã | Việc | Ai | Hạn | Đạt khi | TC |
|---|---|---|---|---|---|---|
| ⬜ | C1 | Lập danh sách nguồn tin cậy (tên cơ quan, tên miền, loại nguồn, URL đã kiểm tra mở được, mức "nhà nước"/"khác") | TV-A | 19/12 | Mỗi URL có ngày kiểm tra | TC02 |
| ⬜ | C2 | Chuẩn hóa metadata bắt buộc: cơ quan ban hành, số hiệu, ngày ban hành, ngày hiệu lực, tình trạng hiệu lực, phạm vi áp dụng, URL nguồn | TV-A | 21/12 | 100% tài liệu công bố đủ trường | TC03 |
| ⬜ | C3 | Ánh xạ 10 chủ đề của bộ câu hỏi với 3 nhóm LEGAL / ADMIN / SCAM | TV-A | 19/12 | Bảng ánh xạ | TC01 |
| ⬜ | C4 | Chuỗi tiếp nhận tự động: tải PDF/HTML → SHA-256 → OCR nếu là bản quét → trích metadata → chống trùng | TV-A | 22/12 | Chạy được trên ≥ 3 nguồn thật | TC02, TC31 |
| ⬜ | C5 | Tự động công bố nguồn nhà nước khi qua đủ kiểm tra (tên miền, HTTPS, SHA-256, đủ metadata, còn hiệu lực, không trùng); gắn nhãn; nguồn khác vào hàng chờ 3 vai trò; công tắc tắt + nút gỡ | TV-A | 22/12 | Thử cả 2 đường đều đúng | TC04, TC06 |
| ⬜ | C6 | Đưa ≥ 10 văn bản qua đủ 3 vai trò (TV-A soạn → TV-B duyệt → TV-C công bố) | TV-A/B/C | 24/12 | Có lịch sử kiểm duyệt | TC04 |
| ⬜ | C7 | Phủ đủ tài liệu cho bộ câu hỏi thực nghiệm, cả 3 nhóm | TV-A + PO | 24/12 | Mỗi câu có căn cứ chuẩn có tài liệu trong kho | TC01, TC08 |
| ⬜ | C8 | Tin cảnh báo lừa đảo từ công an, cơ quan an toàn thông tin, cổng TP.HCM, kênh địa phương: chỉ lưu tiêu đề, ngày, link gốc, trích đoạn ≤ 300 ký tự; chống trùng; tự công bố nguồn nhà nước | TV-A | 23/12 | Chạy được trên ≥ 3 nguồn | TC01, TC02 |
| ⬜ | C9 | Kiểm soát hiệu lực: văn bản hết hiệu lực tự đổi trạng thái, có cảnh báo; gỡ công bố thì biến mất khỏi hỏi đáp | TV-A + TV-B | 24/12 | Thử 1 văn bản hết hiệu lực, 1 lần gỡ | TC05, TC06 |
| ⬜ | C10 | Phiếu rà soát nguồn: đối chiếu hiệu lực, phạm vi áp dụng của từng tài liệu dùng cho thực nghiệm | TV-B | 26/12 | Phiếu đủ | TC05, TC31 |

## D. Trợ lý AI (RAG)

| ✓ | Mã | Việc | Ai | Hạn | Đạt khi | TC |
|---|---|---|---|---|---|---|
| ⬜ | D1 | Chia văn bản theo Chương/Điều/Khoản/Điểm; đánh dấu biểu mẫu | TV-B | 18/12 | ≥ 15 test đạt | TC09 |
| ⬜ | D2 | Hiểu câu gõ sai chính tả, thiếu dấu, viết tắt, teencode (từ điển ≥ 150 mục + sửa lỗi gõ) | TV-B | 19/12 | ≥ 80 ca lỗi đúng 100%; câu đúng không bị đổi | TC08, TC23 |
| ⬜ | D3 | Giữ phạm vi: từ chối lịch sự câu ngoài lề (ăn gì, thời tiết…), chống chèn lệnh, câu hỗn hợp chỉ trả lời phần trong phạm vi | TV-B | 20/12 | Từ chối đúng ≥ 95%, không từ chối nhầm ≥ 95% | TC11, TC19 |
| ⬜ | D4 | Giữ nguyên và kiểm lại: sơ cứu khi lộ OTP/bị lừa chuyển tiền; che thông tin nhạy cảm trước khi gửi mô hình | TV-B | 20/12 | Test cũ vẫn đạt | 1.1.3 |
| ⬜ | D5 | Bảng đối chiếu tuân thủ Luật 91/2025/QH15 + Nghị định 356/2025/NĐ-CP (`docs/TUAN_THU_DU_LIEU_CA_NHAN.md`) | TV-B + PO | 21/12 | Mỗi nghĩa vụ có cách đáp ứng + minh chứng | TC24 |
| ⬜ | D6 | Lưu hội thoại theo luật: hỏi đồng ý (không chọn sẵn), ẩn danh, che thông tin nhạy cảm, tự xóa sau 180 ngày, người dùng tự xóa được; nhớ 10 lượt; viết lại câu hỏi nối tiếp | TV-B | 22/12 | ≥ 25 kịch bản nhiều lượt; "không lưu" thì DB trống | TC09, TC13 |
| ⬜ | D7 | Chỉ mục RAG chỉ gồm tài liệu đã công bố; xuất lại tự động sau mỗi lần công bố/gỡ | TV-B | 22/12 | Tài liệu nháp không xuất hiện | TC04, TC09 |
| ⬜ | D8 | Truy hồi lai (BM25 + ngữ nghĩa), top 5, lọc hiệu lực | TV-B | 23/12 | Hit@5 trên tập dev ghi nhận | TC15 |
| ⬜ | D9 | Sinh câu trả lời bằng Ollama `llama3.2:3b` chỉ từ đoạn truy hồi; khung: kết luận → các bước → căn cứ (bấm được) → nhãn nguồn → liên quan | TV-B | 24/12 | Trả lời được trên 10 câu dev | TC09, TC10 |
| ⬜ | D10 | Kiểm trích dẫn: trích dẫn sai bị bỏ; không có căn cứ thì trả "thiếu căn cứ", không bịa | TV-B | 24/12 | 100% câu có nội dung đều có trích dẫn hợp lệ trên dev | TC11, TC18, TC20 |
| ⬜ | D11 | Vòng cải thiện từ hội thoại: danh sách câu chưa trả lời được, đề xuất mở rộng từ điển viết tắt, đề xuất câu hỏi thường gặp; công tắc tắt | TV-B | 26/12 | Chạy được với dữ liệu giả lập | — |
| ⬜ | D12 | Phân biệt nhãn: "Đã kiểm duyệt" / "Tự động từ nguồn nhà nước" / "Tham khảo" | TV-B | 24/12 | Hiện trên câu trả lời | 1.1.3 |

## E. Giao diện web

| ✓ | Mã | Việc | Ai | Hạn | Đạt khi | TC |
|---|---|---|---|---|---|---|
| ⬜ | E1 | Giao diện chat: trạng thái "đang tìm căn cứ…", nút hủy, "Cuộc trò chuyện mới", "Xóa hội thoại của tôi" | TV-B | 24/12 | Dùng được | TC23 |
| ⬜ | E2 | Hiển thị tốt ở màn hình điện thoại (375 px) và máy tính (1280 px) | TV-B | 27/12 | Ảnh chụp 2 cỡ | TC23 |
| ⬜ | E3 | Thông báo phạm vi và giới hạn hỗ trợ ở trang chat và chân trang (không thay thế tư vấn pháp lý; khẩn cấp gọi 113/ngân hàng) | TV-B | 26/12 | Có trên mọi trang | TC28 |
| ⬜ | E4 | Cập nhật chính sách bảo mật cho việc lưu hội thoại | TV-B + PO | 22/12 | Khớp bảng tuân thủ D5 | TC24 |
| ⬜ | E5 | Trang cảnh báo lừa đảo: khối "Cảnh báo mới từ cơ quan chức năng", lọc theo dạng lừa đảo, link bài gốc | TV-A | 24/12 | Hiện tin đã công bố | TC08 |
| ⬜ | E6 | Liên kết chéo luật ↔ thủ tục ↔ lừa đảo: mục "Liên quan" trên trang chi tiết | TV-A | 25/12 | Có ở cả 3 nhóm | 1.1.2 |
| ⬜ | E7 | Tìm kiếm có dấu / không dấu / gõ sai / viết tắt, lọc theo nhóm và hiệu lực | TV-A | 25/12 | Ra kết quả cả 3 nhóm | TC08 |

## F. Bảo mật, hiệu năng, vận hành

| ✓ | Mã | Việc | Ai | Hạn | Đạt khi | TC |
|---|---|---|---|---|---|---|
| ⬜ | F1 | Bộ test truy cập trái quyền mọi API quản trị (không đăng nhập, sai vai trò, tự duyệt, sửa bài đã công bố) | TV-C | 27/12 | 100% bị chặn | TC12, TC25 |
| ⬜ | F2 | Giới hạn tần suất gọi chat và đăng nhập | TV-C | 27/12 | Có test | TC25 |
| ⬜ | F3 | Quét bí mật (mật khẩu, khóa, chuỗi kết nối) trong repo | TV-C | 27/12 | 0 kết quả | TC24 |
| ⬜ | F4 | Đo tìm kiếm trên 50 truy vấn: trung vị ≤ 3 giây | TV-C | 27/12 | Có số đo + cấu hình máy | TC21 |
| ⬜ | F5 | Đo hỏi đáp trên 30 câu: trung vị ≤ 20 giây | TV-C | 27/12 | Có số đo + cấu hình máy | TC22 |
| ⬜ | F6 | Cấu hình production: `.env.example` đủ biến (không có giá trị thật), kiểm biến khi khởi động, cookie Secure/HttpOnly/SameSite, header bảo mật | TV-C | 28/12 | Khởi động production được | TC24 |
| ⬜ | F7 | Sao lưu DB demo hằng ngày + script khôi phục | TV-C | 28/12 | Khôi phục thử được | TC27 |
| ⬜ | F8 | Theo dõi: `/api/health` kiểm DB, Ollama, chỉ mục; log xoay vòng, không chứa thông tin nhạy cảm | TV-C | 28/12 | Health trả đủ trạng thái | TC26 |
| ⬜ | F9 | Tài liệu vận hành `docs/VAN_HANH.md`: cài đặt, cập nhật, xử lý sự cố, cấu hình tối thiểu | TV-C | 28/12 | Làm theo được trên thư mục sạch | TC27, TC36 |

## G. Kiểm thử

| ✓ | Mã | Việc | Ai | Hạn | Đạt khi | TC |
|---|---|---|---|---|---|---|
| ⬜ | G1 | Toàn bộ test offline đạt (`npm run test:offline`, `npx tsc --noEmit`, unittest Python) | TV-C | 28/12 | 0 lỗi | TC14 |
| ⬜ | G2 | Test HTTP các API chính (tìm kiếm, hỏi đáp, phản hồi, quản trị, tiếp nhận nguồn) | TV-C | 27/12 | Đạt | TC13, TC14 |
| ⬜ | G3 | Kiểm thử trên trình duyệt theo checklist `docs/CHECKLIST_TC01_TC36.md` | TV-C | 28/12 | Mỗi ca ghi đạt/không | TC14 |
| ⬜ | G4 | Danh sách lỗi phát hiện, mức độ, trạng thái sửa | TV-C | 28/12 | Không còn lỗi nghiêm trọng | TC26, TC34 |
| ⬜ | G5 | Kiểm tra tích hợp đầu-cuối: nhập 1 PDF chữ + 1 PDF quét + 1 trang HTML → công bố → hỏi được → gỡ → hết hỏi được | TV-C + TV-B | 26/12 | Đi hết chuỗi | TC13 |
| ⬜ | G6 | Báo cáo kiểm thử: kịch bản, kết quả thực tế, lỗi, hạn chế | TV-C | 30/12 | Có tài liệu | TC34 |

## H. Thực nghiệm đánh giá

| ✓ | Mã | Việc | Ai | Hạn | Đạt khi | TC |
|---|---|---|---|---|---|---|
| ⬜ | H1 | Chọn 40 câu đánh giá (8 câu mỗi nhóm A–E) và 10 câu dev riêng từ bộ 100 câu | PO | 18/12 | 2 danh sách không trùng | TC33 |
| ⬜ | H2 | Rubric chấm 0–2 cho Accuracy, bám căn cứ, trích dẫn; cả nhóm thống nhất | Cả nhóm | 19/12 | Văn bản rubric | TC33 |
| ⬜ | H3 | Đáp án chuẩn và căn cứ chuẩn cho 40 + 10 câu (tối đa 100 nếu kịp) | PO | 24/12 | Mỗi câu có đáp án + nguồn | TC33 |
| ⬜ | H4 | Runner thực nghiệm cho C0, C1, C2, C4; ghi manifest (hash commit, hash chỉ mục, tham số) | TV-A | 27/12 | Chạy thử trên dev đạt | TC15–TC20 |
| ⬜ | H5 | Tính tự động: Hit@5, từ chối đúng, tỷ lệ có trích dẫn, độ trễ; khoảng tin cậy 95% | TV-A | 27/12 | Có công cụ | TC15, TC19–TC22 |
| ⬜ | H6 | Chọn tham số chỉ trên 10 câu dev | TV-A | 28/12 | Ghi tham số chọn | — |
| ⬜ | H7 | Đóng băng mã: tắt vòng cải thiện, gắn tag `freeze-v1`, push | PO | 29/12 | Tag trên GitHub | — |
| ⬜ | H8 | Chạy chính thức C0, C1, C2, C4 trên bản đóng băng | PO | 30/12 | Tệp kết quả + manifest | TC15–TC20 |
| ⬜ | H9 | Xuất 160 phiếu chấm (40 câu × C2, C4 × 2 người), ẩn tên cấu hình | TV-A | 30/12 | 2 tệp phiếu | TC16–TC18 |
| ⬜ | H10 | TV-B và TV-C chấm độc lập, không xem điểm nhau | TV-B, TV-C | 01/01 | 160 phiếu đủ | TC16–TC18 |
| ⬜ | H11 | Tính Accuracy, Groundedness, Citation Accuracy, kappa trọng số bậc hai; xử lý bất đồng | PO | 02/01 | Bảng kết quả | TC16–TC18 |
| ⬜ | H12 | Bảng và biểu đồ kết quả cho Chương 4, so với ngưỡng TC15–TC22 kèm khoảng tin cậy | TV-C + TV-B | 02/01 | Bảng hoàn chỉnh | TC15–TC22 |

## I. Khảo sát người dùng (chi tiết: `KHAO_SAT_NGUOI_DUNG.md`)

| ✓ | Mã | Việc | Ai | Hạn | Đạt khi | TC |
|---|---|---|---|---|---|---|
| ⬜ | I1 | Tạo Google Form Phiếu 1 (nhu cầu), tắt thu thập email | PO | 17/12 | Có link | 3.2 |
| ⬜ | I2 | Phát Phiếu 1 | Cả nhóm | 22/12 | ≥ 50 phiếu (tối thiểu 30) | 3.2 |
| ⬜ | I3 | Tổng hợp Phiếu 1 cho Chương 1–2; dùng để ưu tiên chủ đề tài liệu | PO + Claude | 23/12 | Bảng, biểu đồ | TC29 |
| ⬜ | I4 | Phiếu 2: 5 người dùng thử, 6 nhiệm vụ, 10 câu chấm điểm | TV-C | 02/01 | 5 phiếu | TC23 |
| ⬜ | I5 | Tổng hợp Phiếu 2 cho Chương 4 | TV-C + Claude | 03/01 | Bảng kết quả | TC23 |
| ⬜ | I6 | Không đưa dữ liệu khảo sát thô vào repo (repo công khai) | Cả nhóm | — | Chỉ số liệu tổng hợp | TC24 |

## J. Báo cáo đồ án

| ✓ | Mã | Việc | Ai | Hạn | Đạt khi | TC |
|---|---|---|---|---|---|---|
| ⬜ | J1 | Khung báo cáo theo mẫu của Trường; mục lục, danh mục bảng/hình, chữ viết tắt | PO | 20/12 | Có khung | TC35 |
| ⬜ | J2 | Chương 1: tổng quan, lý do chọn đề tài, mục tiêu, phạm vi (kèm kết quả khảo sát nhu cầu) | TV-A | 27/12 | Bản thảo | TC29 |
| ⬜ | J3 | Chương 2: cơ sở lý thuyết (quản trị tri thức, RAG, BM25, truy hồi ngữ nghĩa, đánh giá), công trình liên quan | TV-A | 27/12 | Bản thảo | TC35 |
| ⬜ | J4 | Chương 3: phân tích yêu cầu, kiến trúc, mô hình dữ liệu, quy trình RAG, quy trình kiểm duyệt và tự động công bố, bảo vệ dữ liệu cá nhân | PO | 28/12 | Bản thảo | TC29, TC30 |
| ⬜ | J5 | Sửa lời mục 1.1.4 và TC04 cho khớp quyết định tự động công bố nguồn nhà nước; sửa mô tả phản hồi/lưu hội thoại | PO | 28/12 | Không còn mâu thuẫn | TC29 |
| ⬜ | J6 | Chương 4: triển khai, kiểm thử, kết quả thực nghiệm, khảo sát hài lòng, thảo luận | TV-B, TV-C | 03/01 | Bản thảo | TC34, TC35 |
| ⬜ | J7 | Chương 5: kết luận, hạn chế (bỏ C3, mẫu khảo sát nhỏ, mô hình 3B…), hướng phát triển | PO | 03/01 | Bản thảo | TC35 |
| ⬜ | J8 | Phụ lục: danh mục nguồn, bộ câu hỏi + đáp án, rubric, phiếu khảo sát, bảng tuân thủ dữ liệu cá nhân, hướng dẫn cài đặt | Cả nhóm | 03/01 | Đủ phụ lục | TC31, TC33 |
| ⬜ | J9 | Tài liệu tham khảo đúng kiểu trích dẫn của Trường | TV-A | 03/01 | Thống nhất | TC35 |
| ⬜ | J10 | Kiểm tra đạo văn/trùng lặp theo quy định của Trường | PO | 04/01 | Đạt ngưỡng | TC35 |
| ⬜ | J11 | Gửi GVHD bản thảo, sửa theo góp ý | PO | 03–04/01 | Đã sửa | TC35 |
| ⬜ | J12 | Định dạng cuối, xuất Word và PDF | PO | 04/01 | 2 tệp | TC35 |
| ⬜ | J13 | Slide bảo vệ | Cả nhóm | 04/01 | Có slide | — |
| ⬜ | J14 | Video trình diễn dự phòng (tìm kiếm, hỏi đáp có trích dẫn, câu ngoài phạm vi, cảnh báo lừa đảo, kiểm duyệt 3 vai trò) | TV-C | 31/12 | Video 5–8 phút | TC32 |

## K. Đưa lên Internet, đóng gói, nộp

| ✓ | Mã | Việc | Ai | Hạn | Đạt khi | TC |
|---|---|---|---|---|---|---|
| ⬜ | K1 | Script bật/tắt công khai qua Cloudflare Tunnel; ứng dụng và Ollama chỉ nghe 127.0.0.1; dùng DB demo | TV-C | 31/12 | Có link HTTPS | TC32 |
| ⬜ | K2 | Chặn trang quản trị từ Internet (hoặc bắt đăng nhập + giới hạn tần suất); chạy lại test trái quyền qua link công khai | TV-C | 31/12 | 100% bị chặn | TC25 |
| ⬜ | K3 | Thử từ điện thoại 4G: trang chủ, tìm kiếm, hỏi đáp, thời gian trả lời | TV-C | 01/01 | Dùng được | TC32 |
| ⬜ | K4 | (Tùy chọn) Link cố định: tài khoản Cloudflare + tên miền của PO | PO | 02/01 | Link không đổi | — |
| ⬜ | K5 | Rà gói nộp: email, số điện thoại, MSSV, đường dẫn máy, mật khẩu, khóa; loại `.env`, `.bak`, log, dữ liệu hội thoại | PO | 03/01 | 0 phát hiện | TC24, TC36 |
| ⬜ | K6 | Đóng gói: mã nguồn từ `freeze-v1` (+ sửa lỗi chặn đã duyệt), tài liệu, kết quả thực nghiệm, hướng dẫn; ghi SHA-256 | PO | 04/01 | Gói + mã băm | TC36 |
| ⬜ | K7 | Gửi link hệ thống cho GVHD/hội đồng; giữ máy bật trong thời gian chấm | PO | 05/01 → bảo vệ | Truy cập được | TC32 |
| ⬜ | K8 | **Nộp đồ án** | PO | **05/01/2027** | Đã nộp | — |

---

## Nếu trễ hạn — bỏ theo thứ tự này

1. D11 (vòng cải thiện) → 2. K4 (link cố định) → 3. E6 (liên kết chéo tự động; giữ liên kết tay) → 4. F7–F9 rút gọn thành hướng dẫn tối thiểu → 5. Chấm người còn 30 câu.

Không bỏ: B5, C6, D7–D10, H7–H12, J2–J7, K5–K8.
