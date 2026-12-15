# PROJECT_AUDIT_REPORT — Kiểm toán GocDanSinh (Giai đoạn A)

Ngày 15/12/2026 · commit `d66288f` · phạm vi: chỉ đọc. Bằng chứng: `AUDIT_EVIDENCE.md` (E-xx).

## 1. Kết luận chung

Nền tảng mã nguồn **vững về an toàn cơ bản** (SQL tham số hóa, scrypt, cookie HttpOnly/Strict, workflow 3 vai trò có khóa, che dữ liệu nhạy cảm, không lộ secret trong Git; 34/34 bộ test offline PASS, biên dịch sạch). Tuy vậy, **phần cốt lõi của đề tài — RAG có căn cứ và đo lường được — chưa vận hành đầu-cuối**:

- Kho tri thức công khai trên DB thật **rỗng** (1 bản nháp, 0 bản công bố) → tìm kiếm/trợ lý công khai luôn rơi vào dự phòng.
- Nhánh vector/BM25 chỉ chạy riêng bằng Python, **chưa nối backend**; 100% đoạn chưa duyệt; văn bản quan trọng nhất (Luật Việc làm) **không có trong chỉ mục**.
- Bộ 100 câu **chưa có đáp án tham chiếu**; **chưa từng có câu trả lời AI_GENERATED** → TC09, TC10, TC15–TC20, TC22 hiện không đo được.
- DB thật **lệch schema** (thiếu 6 bảng) → một số chức năng "Xong" trong CSV sẽ lỗi khi chạy thật.

Không phát hiện: lộ secret, mất dữ liệu, lỗ hổng nghiêm trọng có thể khai thác từ xa. → Không có điều kiện dừng khẩn cấp; có **1 thay đổi kiến trúc cần Project Owner quyết định (D1)** và **1 thay đổi schema cần phê duyệt (D3)**.

## 2. Phát hiện (xếp theo mức độ)

| # | Mức | Phát hiện | Vị trí / bằng chứng | Tác động | Hướng xử lý |
|---|---|---|---|---|---|
| F1 | **Cao** | DB thật thiếu 6 bảng: `assistant_feedback`, `knowledge_item_link`, `knowledge_source_candidate`, `official_feed_entry`, `official_feed_snapshot`, `site_feedback` | E04, E05 | `POST /api/assistant/feedback` lỗi 500; trang nguồn Công báo (admin) lỗi; liên kết chéo im lặng trống; `test:*-http` không đại diện | D3: sao lưu → áp `sql/07`, `10`, `11` → chạy `sql/02` kiểm tra (Q-DB-01) |
| F2 | **Cao** | Kho tri thức công khai rỗng: 1 `knowledge_version` draft, 0 published; không có tài khoản publisher/admin | E04 | Không trình diễn được TC08/TC09/TC10/TC04; workflow công bố không thể hoàn tất | Tạo tài khoản theo 4.38; nạp và duyệt dữ liệu thật (4.2, 4.8) |
| F3 | **Cao** | RAG chưa tích hợp: backend chỉ truy hồi từ khóa theo luật; Chroma/BM25 riêng ở Python; 389/389 đoạn `verified=false`; Luật Việc làm 74/2025 cần OCR, 0 đoạn | E07, E08, E20 | Không có "RAG" thật trong sản phẩm; Hit@5 đo trên Python không phản ánh hệ thống chạy | D1 + D2 rồi Q-RAG-01…04 |
| F4 | **Cao** | Bộ đánh giá chưa dùng được: gold trống 100/100, reviewer trống; 0 câu AI_GENERATED; lần chạy 15:25 lỗi kết nối 100/100 | E10 | TC15–TC20, TC22, TC33 chưa thể chứng minh; Chương 4 không có số liệu | Nhóm điền gold (4.12); chọn mô hình (D5) và chạy 5.19 |
| F5 | Trung bình–Cao | Không có chức năng ngừng khai thác (withdraw/retire) ở API và giao diện, dù DB có `usp_withdraw_knowledge_version` | E12 | TC06 không đạt; CSV 4.15, 4.37 không làm được | Q-BE-02 |
| F6 | Trung bình | `public/phan-hoi.html` gọi `/api/feedback`, `/api/feedback/track` không tồn tại | E11 | Trang góp ý luôn báo lỗi với người dùng | D7: triển khai backend `site_feedback` hoặc gỡ trang khỏi điều hướng (Q-FE-01) |
| F7 | Trung bình | Phản hồi trợ lý ép SAFETY_GUIDANCE/NEEDS_CLARIFICATION/OUT_OF_SCOPE thành INSUFFICIENT_EVIDENCE | E13 | Thống kê phản hồi sai lệch, ảnh hưởng phân tích Chương 4 | Q-BE-03 |
| F8 | Trung bình | Giới hạn tần suất trong RAM, khóa theo IP socket, không `trust proxy` | E14 | Sau proxy (Render), mọi người dùng chung 1 khóa: 10 lần đăng nhập sai/15 phút khóa đăng nhập toàn hệ thống; 12 câu/phút cho toàn bộ người dùng trợ lý; mất bộ đếm khi khởi động lại | Q-SEC-01 (cấu hình `trust proxy` theo môi trường; tách khóa email/IP) |
| F9 | Trung bình | Câu trả lời AI có thể chỉ trích liên kết tham khảo chưa duyệt (catalog) khi evidence trộn với nguồn đã duyệt | E19 | Vi phạm nguyên tắc "chỉ dẫn nguồn đã kiểm duyệt" ở chế độ công khai; ảnh hưởng TC18 | Q-BE-05: yêu cầu ≥1 citation thuộc nguồn đã xác minh; đánh dấu nguồn tham khảo |
| F10 | Trung bình | Trạng thái "không đủ căn cứ" gộp trong RETRIEVAL_ONLY; 6 trạng thái mã ≠ 4 trạng thái bài báo | `assistant.service.ts:304–330` | TC11/TC19 khó đo; mô tả trong báo cáo không khớp mã | D4 → Q-BE-04 |
| F11 | Thấp | AdminGuard cho mọi vai trò staff đọc toàn bộ `GET /api/admin/*` (phản hồi, nguồn RSS, nội dung) | E30 | Quyền đọc rộng hơn cần thiết; chấp nhận được cho MVP nhưng cần nêu trong báo cáo | Ghi nhận; tùy chọn siết sau |
| F12 | Thấp | `.env` = `.env.example`; `DEV_PREVIEW_KEY` mẫu (25 ký tự) vẫn hợp lệ | E15 | Chỉ ảnh hưởng chế độ development + localhost | Q-SEC-02: từ chối giá trị mẫu |
| F13 | Thấp | Không có header bảo mật (CSP, X-Frame-Options, nosniff) | E25 | Tăng rủi ro clickjacking/XSS khi triển khai công khai | Q-SEC-01 (header thủ công, không cần gói mới) |
| F14 | Thấp | Con số schema không nhất quán: đặc tả 52 bảng/116 FK; script 60 bảng; DB 54/118 | E06, E22 | Sai số liệu trong báo cáo (TC30) | Chốt sau Q-DB-01; nhóm sửa đặc tả |
| F15 | Thấp | Vệ sinh repo: `.pyc` bị theo dõi; requirements thiếu rank-bm25/underthesea; README 2 liên kết hỏng và dùng `.venv-law` | E09, E21, E23 | Không tái lập được môi trường (TC36) | Q-RAG-02, Q-DOC-02 |
| F16 | Thông tin | Khóa ký biên nhận phản hồi sinh ngẫu nhiên mỗi lần khởi động; `usedEvidence` là mã chết; một số tệp định dạng lộn xộn (thụt lề trong `assistant.service.ts`, `search.service.ts`) | `feedback.service.ts:12`, E19 | Biên nhận mất hiệu lực sau restart (đã ghi chú là chủ ý); khó bảo trì | Dọn khi chạm tệp |
| F17 | Thông tin | Mã `assistant.logic.ts` từng được khôi phục từ `dist/` | E28 | Rủi ro lệch giữa src và ý đồ thiết kế; hiện test vẫn PASS | Không cần hành động; giữ Git làm nguồn chuẩn |

## 3. Đánh giá theo nhóm

**Yêu cầu & nghiệp vụ.** Ba lĩnh vực có mặt ở giao diện, mã và taxonomy, nhưng dữ liệu thật mới có ADMIN (1 bản nháp) + 9 PDF chưa duyệt (chủ yếu LEGAL) + JSON tham khảo SCAM. Xử lý thiếu căn cứ có cơ chế an toàn (không gọi mô hình khi không có nguồn đã xác minh) — điểm mạnh — nhưng chưa có nhãn riêng.

**Kiến trúc & mã.** Phân tầng NestJS rõ (controller/service/logic thuần). Không có dự án lồng nhau hay tsconfig trùng. Hàm kiểm tra same-origin, đọc cookie, rate-limit bị **sao chép ở 4 controller** với khác biệt nhỏ (auth không bắt buộc Origin, admin bắt buộc) → nên gom về một tiện ích khi sửa F8.

**Backend & API.** Validation thủ công đầy đủ ở các route chính; lỗi SQL không lộ chi tiết ra ngoài trừ khi ngoại lệ không bắt được (Nest trả 500 chung). Logging không ghi câu hỏi/câu trả lời (tốt).

**Cơ sở dữ liệu.** Schema giàu (60 bảng, stored procedure kiểm 3 vai trò). Không có migration có phiên bản — dùng script đánh số + `IF OBJECT_ID`. DB thật chưa đồng bộ (F1).

**RAG & AI.** Pipeline Python có kiểm tên miền, SHA-256, `captured_at`; thiếu metadata pháp lý, điều/khoản, lọc verified, lọc hiệu lực, OCR. Prompt có chống prompt-injection và cấm bịa; đầu ra bắt buộc JSON + kiểm citationIds + "safety floor". Chưa có bằng chứng chạy với mô hình thật.

**Frontend.** Không có sink XSS nguy hiểm (không dùng `innerHTML` trong `public/js`). Chưa kiểm responsive/trạng thái bằng trình duyệt (để Antigravity làm ở Q-TEST-03).

**Bảo mật & dữ liệu cá nhân.** Đạt các yêu cầu cốt lõi TC24 về secret. Rủi ro còn lại: F8, F9, F11–F13. Gửi câu hỏi (đã che) sang nhà cung cấp AI từ xa cần được nêu trong chính sách bảo mật nếu chọn D5 = từ xa.

**Kiểm thử & triển khai.** 34 bộ test offline phần lớn là kiểm tĩnh/logic thuần; test HTTP chưa chạy; không có test cho script RAG mới; không có biên bản cài máy sạch.

## 4. Ưu tiên đề xuất

1. **Ổn định nền** (không phụ thuộc quyết định lớn): Q-RAG-02, Q-BE-03, Q-SEC-02, Q-DOC-02.
2. **Mở khóa dữ liệu thật**: D3 → Q-DB-01; tài khoản 4.38; Q-BE-02 (withdraw).
3. **Tích hợp RAG**: D1, D2 → Q-RAG-03, Q-RAG-04 → Q-RAG-01.
4. **Đo lường**: nhóm điền gold (4.12) song song → Q-EVAL-01 → 5.19 → 6.x.
