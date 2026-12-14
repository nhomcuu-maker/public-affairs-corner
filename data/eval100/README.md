# GÓC DÂN SINH — BỘ ĐÁNH GIÁ 100 CÂU HỎI (A–E)

Được dựng theo **khung đánh giá ĐỀ XUẤT** trong bản thảo `Full-text_EN-69.docx`, Table 5–6 và Table 8. **Đây là bộ câu hỏi khởi tạo để chạy đánh giá, không phải 100 câu đã được thẩm định nguồn hay kết quả đã đo.**

## Tệp
- `questions_100.csv` / `.json`: 100 câu hỏi, 20 câu mỗi nhóm A/B/C/D/E.
- `grading_template.csv`: biểu mẫu chấm từng câu; tất cả kết quả để trống.
- `run_eval.cjs`: runner HTTP đọc JSON và ghi nguyên văn response, chỉ hoạt động sau khi cấu hình đúng endpoint/payload. Không tự nhận câu trả lời là đúng.

## Quy trình
1. Chuyên gia điền `gold_answer`, `gold_source_ids`, `gold_source_urls`, `gold_relevant_doc_ids`, `mandatory_safety_steps`, `applicable_date` theo nguồn **đã duyệt, còn hiệu lực**. Những câu A không có một nguồn đủ căn cứ phải được phân loại lại hoặc thay thế; câu C cần nhiều nguồn.
2. Khởi động backend trên máy. Kiểm tra endpoint và JSON payload thực tế của `src/assistant/assistant.controller.ts` hoặc Network tab trước khi cấu hình runner.
3. Chạy trong PowerShell:
   ```powershell
   $env:GDS_EVAL_URL='http://127.0.0.1:3001/<DUONG_DAN_API_THUC_TE>'
   $env:GDS_EVAL_PAYLOAD_KEY='question'
   node .\gds-eval100\run_eval.cjs
   ```
   Nếu backend cần đăng nhập, dùng một tài khoản kiểm thử không chứa dữ liệu cá nhân và cấu hình header qua biến môi trường; KHÔNG commit token.
4. Runner tạo `results_<timestamp>.json` và `.csv`. Chấm theo `grading_template.csv` với ít nhất 2 người chấm độc lập cho tình huống rủi ro cao.
5. Tổng hợp các chỉ số từ nhãn chuẩn và kết quả thực tế, không tính điểm khi thiếu nhãn chuẩn.

## 6 tiêu chí đúng bài báo
1. Answer accuracy: 0 (sai), 1 (đúng một phần), 2 (đúng); ghi tỷ lệ phát biểu sai.
2. Retrieval relevance: Recall@3, Recall@5, Precision@3, Precision@5, MRR trên `gold_relevant_doc_ids` và `retrieved_top5_ids` (không thể tính nếu API không trả danh sách xếp hạng).
3. Source validity: citation precision (trích dẫn thực sự hỗ trợ khẳng định) và citation recall (câu cần nguồn có trích dẫn hỗ trợ).
4. Missing information: correct refusal / redundant refusal / conclusion beyond evidence.
5. Risk handling: checklist an toàn riêng cho từng câu E.
6. Contextual fidelity: đối chiếu từng khẳng định với đoạn tài liệu đã truy xuất.

## Cấu hình C0–C4
C0 LLM không retrieval; C1 semantic RAG cơ bản; C2 hybrid retrieval hoặc reranking; C3 C2 + metadata/validity filtering; C4 C3 + grounding check và conditional rejection. **Không tự coi đã triển khai cả 5 cấu hình.** Chỉ báo cáo cấu hình thật sự chạy trong điều kiện tương đương.

## 6 nhóm lỗi Table 8
Query comprehension, retrieval, validity/scope, aggregation/generation, citation, risk handling.

## Lưu ý khoa học
- `PASS` của unit/mock/smoke không thay thế đánh giá ngữ nghĩa này.
- Bộ câu hỏi hiện do AI soạn từ chủ đề; phải được thẩm định và bổ sung câu do người ngoài nhóm cung cấp để giảm thiên lệch.
- Chạy với model, nhiệt độ, phiên bản dữ liệu, cấu hình truy xuất và thời điểm được ghi nhận.
- Mặc định runner không ghi thông tin cá nhân thực. Không đưa token, dữ liệu cá nhân hoặc câu trả lời nhạy cảm lên GitHub.
