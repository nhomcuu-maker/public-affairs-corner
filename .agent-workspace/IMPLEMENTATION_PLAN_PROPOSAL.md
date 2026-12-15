# IMPLEMENTATION_PLAN_PROPOSAL

Đề xuất của Technical Lead, 15/12/2026. **Chưa triển khai** — chờ Project Owner phê duyệt từng mốc (⛳).
Căn cứ: `PROJECT_AUDIT_REPORT.md`, `CSV_TASK_AUDIT.md`. Hạn trong CSV gốc được giữ làm mốc tham chiếu.

## Nguyên tắc

1. Ưu tiên việc **mở khóa đo lường** (TC15–TC20 là điểm yếu lớn nhất): dữ liệu thật đã duyệt + gold + mô hình chạy được.
2. Việc kỹ thuật nhỏ, độc lập làm trước để không chặn nhóm thu thập dữ liệu.
3. Không đổi schema/kiến trúc trước khi có phê duyệt; mọi thay đổi DB có sao lưu.
4. Số liệu trong báo cáo chỉ lấy từ tệp kết quả chạy thật.

## Lộ trình

| Đợt | Thời gian đề xuất | Antigravity | Nhóm (song song) | Phụ thuộc | Đầu ra / nghiệm thu |
|---|---|---|---|---|---|
| **0** ⛳ | 15–16/12 | — | Duyệt kế hoạch; trả lời D1–D9 | — | Quyết định ghi vào `TECHNICAL_DECISIONS.md` |
| **1** | 16–19/12 | Q-RAG-02, Q-BE-03, Q-SEC-02, Q-DOC-02, Q-EVAL-01, Q-RAG-03 | Bắt đầu 4.24 (xác minh 9 PDF), 4.23, 4.12 (gold), 4.38 (tài khoản) | Không | test:offline ≥ 34 PASS; unittest Python PASS; repo tái lập được |
| **2** ⛳ (D3) | 17–20/12 | Q-DB-01 (Project Owner chạy/giám sát) → Q-BE-02, Q-BE-04 (D4), Q-BE-05, Q-SEC-01 (D8), Q-FE-01 (D7) | 4.5/4.19 metadata, 4.6 phiếu hiệu lực, 4.33 bản văn bản Luật Việc làm | D3, D4, D7, D8 | DB 60 bảng; withdraw hoạt động; trạng thái mới có test |
| **3** ⛳ (D1, D2) | 20–27/12 | Q-RAG-04 → Q-RAG-01 (tích hợp hybrid, chỉ đoạn published); Q-TEST-02 | 4.8 duyệt 3 vai trò cho tài liệu đầu tiên; 4.27–4.32 nạp dữ liệu theo chủ đề | D1, D2, Q-RAG-03, Q-DB-01, dữ liệu đã duyệt | `RAG_MODE=hybrid` trả top-5 kèm điểm; fallback lexical; Hit@5 sơ bộ trên 20 câu dev (4.13) |
| **4** ⛳ (D5) | 27–31/12 | 5.19 chạy 20 câu với mô hình đã chọn; Q-TEST-03 kiểm giao diện | 4.20 bảng phủ; 4.21 thẩm định | D5, đợt 3 | ≥ 1 câu AI_GENERATED, citationIds hợp lệ 100% |
| **5** | 31/12–03/01 | 5.12 cài máy sạch (hỗ trợ), 5.13/5.22 test HTTP đầy đủ | 5.15 thử nghiệm người dùng, 5.17 đóng băng | Đợt 4 | Log test HTTP; biên bản cài đặt; tag phiên bản + SHA-256 |
| **6** | 04–06/01 | Chạy 6.1 (C0–C4), 6.3 bằng Q-EVAL-01 | 6.2 chấm điểm 2 người, 6.6–6.8 | 5.17, gold | Bảng chỉ số kèm Wilson 95%, kappa |
| **7–8** | 08–11/01 | — | Viết báo cáo, nộp | — | Theo CSV gốc |

## Đường găng (critical path)

`4.24 → 4.5/4.6 → 4.8 (cần tài khoản publisher 4.38 + DB đồng bộ Q-DB-01) → Q-RAG-01 → 4.13 → 5.19 → 5.17 → 6.1 → 6.3 → 7.1`
Song song bắt buộc: `4.12 gold` phải xong trước 6.1. Rủi ro lớn nhất: khối lượng duyệt thủ công 3 vai trò cho đủ tài liệu phủ 60 câu A–C trong ~10 ngày (CSV 4.38 đo thời gian thực tế).

## Rủi ro và giảm thiểu

| Rủi ro | Khả năng | Giảm thiểu |
|---|---|---|
| Không kịp duyệt đủ tài liệu cho 10 chủ đề | Cao | Chốt với GVHD phạm vi tối thiểu (vd. 5 chủ đề) và ghi phần loại trừ trong hạn chế |
| Mô hình cục bộ quá chậm (> 20 s, TC22) | Trung bình | Đo sớm ở đợt 4; chọn mô hình nhỏ hơn; ghi cấu hình máy |
| Tích hợp Python ↔ NestJS gây lỗi môi trường | Trung bình | Fallback lexical bắt buộc; bật/tắt bằng biến môi trường |
| Áp script SQL làm hỏng DB | Thấp | Sao lưu `.bak` trước; chỉ script thêm bảng (`IF OBJECT_ID`) |
| Số liệu báo cáo không khớp hệ thống | Trung bình | Mọi số lấy từ log trong `.agent-workspace/logs/` hoặc kết quả `run_eval` |

## Mốc cần Project Owner phê duyệt

1. ⛳ Kế hoạch tổng thể + giao Đợt 1 cho Antigravity.
2. ⛳ D3 — áp script SQL 07/10/11 (sau sao lưu).
3. ⛳ D1, D2 — phương án tích hợp RAG.
4. ⛳ D4, D7, D8 — trạng thái trả lời, trang góp ý, rate-limit.
5. ⛳ D5 — mô hình ngôn ngữ; D6 — phương án trình diễn.
6. ⛳ D9 — cách cập nhật CSV kế hoạch theo kết quả kiểm toán.
