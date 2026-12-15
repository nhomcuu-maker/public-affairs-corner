# -*- coding: utf-8 -*-
"""Sinh CSV_TASK_AUDIT.md/.csv từ CSV kế hoạch gốc (chỉ đọc) + nhận định kiểm toán."""
import csv, sys, collections

SRC, OUT_MD, OUT_CSV = sys.argv[1], sys.argv[2], sys.argv[3]

D, P, N, B, V = 'DONE', 'PARTIAL', 'NOT_STARTED', 'BLOCKED', 'NEEDS_VERIFICATION'
# code: (audit_status, evidence, missing, proposal, extra acceptance)
A = {
'1.1': (V, 'bao-cao/ chỉ có "Phụ lục 4_đky đatn.docx" (bản Word), không có bản quét có chữ ký.', 'Bản PDF quét có chữ ký GVHD.', 'Project Owner bổ sung bản quét vào bao-cao/.', ''),
'1.2': (N, 'Không có checklist TC trong repo/bao-cao.', 'Toàn bộ.', 'Dùng bảng TC01–TC36 trong "định hướng phát triển đồ án.docx" mục 4.5 làm khung; Claude có thể soạn khung (Q-DOC-01).', ''),
'2.1': (P, 'data/ho_so_nguon_doi_chieu.json, source_review_candidates.json, public/official-reference-catalog.json (50 mục RSS); data/law_rag/seeds.csv chỉ có dòng tiêu đề (E07).', 'Bảng thống nhất 3 lĩnh vực có URL, ngày truy cập, cơ quan.', 'Gộp vào một bảng nguồn chuẩn (đầu vào cho 4.1, 4.25).', ''),
'2.2': (N, 'Danh mục ở "Tài liệu tham khảo – … .docx"; chưa kiểm từng mục †.', 'Toàn bộ.', 'Việc của nhóm (không phải code).', ''),
'2.3': (V, 'Ghi chú APA 7 nằm trong docx tham khảo (không mở chi tiết); câu hỏi sắp ABC tác giả Việt còn mở.', 'Câu trả lời của GVHD.', 'Giữ "Xong" khi có xác nhận GVHD.', ''),
'3.1': (N, 'Đặc tả "Dac_Ta_Chi_Tiet_Do_An_GocDanSinh.docx" KHÔNG chứa "13/2023", "91/2025", "356/2025"; chỉ docx tham khảo chứa (E22).', 'Đánh giá lại tiền đề: đặc tả hiện không trích NĐ 13/2023, cần BỔ SUNG căn cứ bảo vệ dữ liệu cá nhân thay vì "thay thế".', 'Nhóm kiểm văn bản gốc; Claude không khẳng định hiệu lực văn bản.', 'Đặc tả có mục căn cứ BVDLCN với số hiệu khớp văn bản gốc.'),
'3.2': (N, 'Không có ghi chú.', 'Toàn bộ.', 'Việc nghiên cứu của nhóm.', ''),
'3.3': (N, 'docs/ không có sơ đồ.', 'Toàn bộ.', 'Vẽ theo kiến trúc thực tế trong PROJECT_MASTER_CONTEXT.md §3 (lưu ý: RAG vector hiện CHƯA nối backend).', ''),
'3.4': (P, 'sql/01: 52 CREATE TABLE, 117 dòng REFERENCES; tên bảng duy nhất trên toàn sql/ = 60 (không phải 61: file 11 lặp lại bảng của 03/07/10); DB thật: 54 bảng, 118 FK (E04, E06). Đặc tả ghi 52/116.', 'ERD; con số chuẩn.', 'Chốt số theo DB sau khi áp script 07/10/11 (D3); sinh ERD từ DB.', 'Số bảng/FK trong đặc tả = truy vấn sys.tables/sys.foreign_keys.'),
'3.5': (P, '6 trạng thái trong assistant.service.ts; feedback còn trạng thái INSUFFICIENT_EVIDENCE mà service không bao giờ sinh (E13).', 'Bảng ánh xạ + điều kiện chuyển.', 'Gộp với 5.18 (Q-BE-04).', ''),
'3.6': (N, 'Backend: lexical, limit 5 (assistant.service.ts:284). Python hybrid_search.py có RRF k=60, candidate-k 20 nhưng chưa có nghiên cứu tham số.', 'Toàn bộ.', 'Sau 4.12/4.13.', ''),
'3.7': (P, 'data/eval100/README.md mô tả C0–C4; run_eval.cjs; 3 lần chạy 27/10 (E10).', 'Bảng cấu hình ↔ thành phần, nhãn chạy.', 'Chốt sau D1.', ''),
'3.8': (P, 'grading_template.csv 100 dòng, cột accuracy_0_2… trống.', 'Rubric diễn giải + ví dụ.', 'Việc của nhóm.', ''),
'3.9': (N, '—', 'Quyết định GVHD.', 'Việc của nhóm.', ''),
'3.10': (P, '"định hướng phát triển đồ án.docx" đã có yêu cầu chức năng/phi chức năng, phạm vi, mục tiêu, TC01–TC36.', 'Tài liệu riêng có mã yêu cầu ↔ TC.', 'Tách thành tài liệu TC29.', ''),
'3.11': (N, '—', 'Toàn bộ.', 'Dựa trên PROJECT_MASTER_CONTEXT.md.', ''),
'3.12': (N, '—', 'Toàn bộ.', 'Việc của nhóm.', ''),
'3.13': (V, 'Kịch bản/phiếu SUS nằm ở tab Google Sheet, không có trong repo.', 'Danh sách người tham gia.', 'Việc của nhóm.', ''),
'4.1': (P, '9 PDF trong data/law_rag/raw; seeds.csv rỗng; 0/9 có source_url (E07).', 'seeds.csv, URL nguồn.', 'Q-DATA-01.', ''),
'4.2': (P, 'public/verified-procedures.json; sql/Cap_Nhat_Du_Lieu_Thu_Tuc_That_Nghiep_2026.sql; DB chỉ có 1 knowledge_item ADMIN ở trạng thái draft (E04).', 'Bảng thủ tục TP.HCM; nạp DB.', 'Nhóm thu thập; nạp qua quy trình 3 vai trò.', ''),
'4.3': (P, 'public/scam-official-references.json (items); không thấy số điện thoại; có 4 chuỗi số 10 chữ số (nhiều khả năng là ID trong URL bài báo – cần kiểm).', 'Bảng SCAM đầy đủ.', 'Kiểm 4 chuỗi số; gộp với 4.32.', ''),
'4.4': (P, 'chunks.jsonl 389 đoạn nhưng chỉ từ 8/9 tài liệu: Luật Việc làm 74/2025/QH15 có intake_status=requires_ocr và 0 đoạn (E07). Ghi chú CSV "389 đoạn từ 9 tài liệu" không chính xác.', 'OCR/bản văn bản cho Luật Việc làm; kiểm mẫu.', 'Ưu tiên 4.33 cho văn bản này.', ''),
'4.5': (N, '9/9 tài liệu trống doc_number, effective_from, url, source_url (E07).', 'Toàn bộ.', 'Q-DATA-02 (script kiểm) + nhóm điền.', ''),
'4.6': (N, '389/389 đoạn verified=false.', 'Toàn bộ.', 'Việc nghiệp vụ của nhóm.', ''),
'4.7': (P, 'DB: source_snapshot = 8; 9 PDF law_rag chưa nạp.', 'Nạp law_rag vào file_asset/source_snapshot.', 'Sau D2, D3.', ''),
'4.8': (B, 'Mã workflow.service.ts cấm tự duyệt/tự công bố; DB: moderation_event = 0, KHÔNG có tài khoản publisher/admin (publisher 0, admin 0) (E04).', 'Tài khoản publisher; tài liệu đủ metadata (4.5/4.6).', 'Chặn bởi 4.38 và 4.5/4.6.', ''),
'4.9': (P, 'Chroma cục bộ có 389 embeddings (E08) nhưng thư mục bị .gitignore; không nối backend; chứa cả đoạn chưa duyệt.', 'Tái lập được; chỉ đoạn đã duyệt.', 'Q-RAG-01, 4.39.', ''),
'4.10': (P, 'bm25_search.py, hybrid_search.py, eval_hit5.py tồn tại; rank-bm25 0.2.2 và underthesea 9.5.0 có trong .venv nhưng không có trong requirements-rag.txt (E09); 0 test cho các script này.', 'Requirements, test, lọc verified.', 'Q-RAG-02, Q-RAG-03.', ''),
'4.11': (P, 'Đường SQL ĐÃ lọc hiệu lực (effective_from/effective_to/withdrawn_at trong PUBLIC_VISIBILITY, E17) và lọc domain. Chưa lọc tỉnh/thành; đường Python/Chroma chưa lọc hiệu lực. Ghi chú CSV "chưa thấy lọc theo hiệu lực" chỉ đúng với Python.', 'Lọc địa phương; lọc hiệu lực ở nhánh vector.', 'Đưa vào Q-RAG-01.', ''),
'4.12': (N, 'gold_answer, gold_source_ids trống 100/100 (E10).', 'Toàn bộ.', 'Việc chuyên môn của nhóm.', ''),
'4.13': (N, 'Có eval_hit5.py (Hit@5, MRR) nhưng chưa có gold.', 'Chạy chính thức.', 'Sau 4.12.', ''),
'4.14': (N, 'Trung vị 12 ms ở lần chạy 27/10 (E10) không đại diện.', 'Toàn bộ.', 'Sau 5.19.', ''),
'4.15': (P, 'Có tạo/sửa/gửi/duyệt/công bố; KHÔNG có API/giao diện ngừng khai thác (withdraw/retire) dù DB có usp_withdraw_knowledge_version (E12).', 'Chức năng ngừng khai thác (TC06).', 'Q-BE-02.', 'Sau withdraw, /api/search và /api/assistant/ask không còn trả văn bản.'),
'4.16': (N, '—', 'Toàn bộ.', 'Việc của nhóm.', ''),
'5.1': (D, 'redactSecrets() che email, SĐT VN, chuỗi 12–19 số (gồm CCCD 12 số), OTP; test:offline 34/34 PASS chạy lại 15/12 (E01).', 'Kiểm end-to-end với mô hình thật (5.19).', 'Giữ.', ''),
'5.2': (D, 'assistant.triage.ts; test-otp-context, test-financial-emergency PASS trong test:offline (E01).', 'Phủ nhóm E: lần chạy 27/10 chỉ 4/20 câu E ra SAFETY_GUIDANCE (E10).', 'Đo lại khi chạy 6.1.', ''),
'5.3': (P, 'parseModelAnswer loại citationId không tồn tại (assistant.logic.ts:172–191). 0 câu AI_GENERATED trong mọi lần chạy (E10). Rủi ro: câu trả lời có thể chỉ trích nguồn tham khảo chưa duyệt khi trộn với nguồn đã duyệt (E19).', 'Chạy thật; kiểm nguồn được trích phải là nguồn đã duyệt.', 'Q-BE-05; 5.19.', ''),
'5.4': (P, 'NEEDS_CLARIFICATION, OUT_OF_SCOPE có; thiếu căn cứ bị gộp vào RETRIEVAL_ONLY.', 'Trạng thái riêng.', '5.18 / Q-BE-04.', ''),
'5.5': (P, 'tro-ly-ai.html → gds-chat.js; chưa có ảnh chụp; chunk chưa mang điều/khoản (4.34).', 'Nhãn hiệu lực, điều khoản, nhãn chưa kiểm duyệt.', 'Q-FE-02 sau 4.34.', ''),
'5.6': (P, 'Có disclaimer trong phản hồi API và trang điều khoản/chính sách.', 'Khung phạm vi trên giao diện trợ lý.', 'Q-FE-02.', ''),
'5.7': (V, 'fold() bỏ dấu (search.logic.ts); test-search, verify-frontend PASS (tĩnh/offline). DB thật: 0 nội dung published và thiếu bảng knowledge_item_link (E04, E05) → chưa thể chứng minh trên dữ liệu thật.', 'Kiểm với DB đã có dữ liệu.', '5.22.', ''),
'5.8': (P, 'HMAC + chống trùng có trong feedback.service.ts; NHƯNG DB thiếu bảng assistant_feedback (POST sẽ lỗi 500) (E05); 3 trạng thái bị ép thành INSUFFICIENT_EVIDENCE (E13); public/phan-hoi.html gọi /api/feedback và /api/feedback/track không tồn tại (E11).', 'Bảng DB; sửa ánh xạ trạng thái; xử lý trang phan-hoi.', 'D3, Q-BE-03, D7.', ''),
'5.9': (V, 'Mã: scrypt N=16384, cookie httpOnly + sameSite=strict + secure khi production (auth.controller.ts, auth.service.ts). Chỉ có test tĩnh; test:auth-http chưa chạy.', 'Bằng chứng chạy thật.', '5.22.', ''),
'5.10': (P, 'AdminGuard cho mọi vai trò staff vào tất cả GET /api/admin/* (E30); phân quyền chi tiết ở service. Không có tài khoản publisher/admin để thử.', 'Bảng vai trò × chức năng; chạy HTTP.', 'Q-TEST-02.', ''),
'5.11': (P, 'Quét lịch sử Git: không thấy khóa/mật khẩu; .env chưa từng được commit (E16). .env giống hệt .env.example, DEV_PREVIEW_KEY là chuỗi mẫu 25 ký tự vẫn qua kiểm tra độ dài (E15).', 'Kiểm tay 2 chỗ api.openai.com (mặc định endpoint, không phải khóa).', 'Q-SEC-02.', ''),
'5.12': (P, 'Có setup.cjs, Dockerfile (node 20), render.yaml, pages.yml; README/docs hướng dẫn .venv-law trong khi repo dùng .venv (E21).', 'Biên bản cài máy sạch.', 'Sau Q-DOC-02.', ''),
'5.13': (P, 'test:offline 34/34 PASS, tsc --noEmit OK, python unittest 4/4 OK (E01–E03); các test:*-http chưa chạy.', 'HTTP tests.', '5.22.', ''),
'5.14': (P, 'docs/ có 15 tệp; README có 2 liên kết hỏng (E21).', 'Mục vận hành, sửa liên kết.', 'Q-DOC-02.', ''),
'5.15': (N, '—', 'Toàn bộ.', 'Việc của nhóm.', ''),
'5.16': (N, '—', 'Toàn bộ.', 'Việc của nhóm.', ''),
'5.17': (N, '—', 'Toàn bộ.', 'Sau khi dữ liệu và mã ổn định.', ''),
'6.1': (B, 'run_eval.cjs có; nhưng chưa có gold (4.12), chưa có câu AI_GENERATED (5.19), chưa đóng băng (5.17).', 'Điều kiện tiên quyết.', 'Chặn bởi 4.12, 5.17, 5.19.', ''),
'6.2': (N, 'grading_template.csv trống.', 'Toàn bộ.', 'Sau 6.1.', ''),
'6.3': (N, 'Chưa có script tổng hợp (xem 5.20).', 'Toàn bộ.', 'Sau 5.20.', ''),
'6.4': (N, '—', 'Toàn bộ.', 'Sau 6.1.', ''),
'6.5': (N, '—', 'Toàn bộ.', 'Sau 5.22.', ''),
'6.6': (N, '—', 'Toàn bộ.', 'Sau 6.2.', ''),
'6.7': (N, '—', 'Toàn bộ.', 'Sau 6.1–6.6.', ''),
'6.8': (N, '—', 'Toàn bộ.', 'Sau 1.2.', ''),
'7.1': (N, '—', 'Toàn bộ.', 'Việc của nhóm.', ''),
'7.2': (N, '—', 'Toàn bộ.', 'Việc của nhóm.', ''),
'7.3': (N, '—', 'Toàn bộ.', 'Việc của nhóm.', ''),
'7.4': (N, '—', 'Toàn bộ.', 'Việc của nhóm.', ''),
'7.5': (N, '—', 'Toàn bộ.', 'Việc của nhóm.', ''),
'7.6': (N, '—', 'Toàn bộ.', 'Ghi rõ công cụ AI thực tế (repo KHÔNG dùng Gemini; dùng endpoint tương thích OpenAI/Ollama).', ''),
'7.7': (N, '—', 'Toàn bộ.', 'Việc của nhóm.', ''),
'8.1': (N, '—', 'Toàn bộ.', 'Việc của nhóm.', ''),
'8.2': (N, '—', 'Toàn bộ.', 'Việc của nhóm.', ''),
'8.3': (N, '—', 'Toàn bộ.', 'Việc của nhóm.', ''),
'8.4': (N, '—', 'Toàn bộ.', 'Việc của nhóm.', ''),
'8.5': (N, '—', 'Toàn bộ.', 'Sau 5.17.', ''),
'8.6': (N, '—', 'Toàn bộ.', 'Việc của nhóm.', ''),
'4.17': (N, 'src/ không gọi Chroma; truy hồi là lexical (E20).', 'Toàn bộ.', 'Cần D1 trước; Q-RAG-01.', ''),
'4.18': (P, 'hybrid_search.py (BM25 + Chroma, RRF k=60) chỉ ở Python; chưa có trong backend.', 'Tích hợp backend, cấu hình C2.', 'Q-RAG-01 sau D1.', ''),
'4.19': (N, '9/9 thiếu trường (E07).', 'Toàn bộ.', 'Gộp với 4.5.', ''),
'4.20': (N, 'Lần chạy 27/10: 76/100 RETRIEVAL_ONLY, 0 AI_GENERATED (E10).', 'Toàn bộ.', 'Q-DATA-03 (script phủ) sau 4.12.', ''),
'4.21': (N, 'reviewer_1, reviewer_2 trống 100/100 (E10).', 'Toàn bộ.', 'Việc của nhóm.', ''),
'5.18': (N, 'RETRIEVAL_ONLY dùng cho cả "có tài liệu" và "không đủ căn cứ" (assistant.service.ts:304–330).', 'Toàn bộ.', 'Q-BE-04 (cần D4).', ''),
'5.19': (N, 'Lần chạy 27/10: 0 AI_GENERATED; lần 15:25 HTTP 0 cho 100/100 (E10).', 'Toàn bộ.', 'Cần D5 (chọn mô hình).', ''),
'5.20': (P, 'eval_hit5.py đã tính Hit@5 và MRR; chưa có Accuracy, Groundedness, Citation Accuracy, Abstention, Wilson, kappa.', 'Các chỉ số còn lại.', 'Q-EVAL-01.', ''),
'5.21': (N, 'Xác nhận: docs/BAO_CAO_CHUAN_HOA_DU_AN.md và docs/CAP_NHAT_GIAI_DOAN_1_TIEP_NHAN_TAI_LIEU.md không tồn tại (E21).', 'Toàn bộ.', 'Q-DOC-02.', ''),
'5.22': (B, 'DB thật thiếu 6 bảng (assistant_feedback, knowledge_item_link, knowledge_source_candidate, official_feed_entry, official_feed_snapshot, site_feedback) và không có nội dung published (E04, E05) → test HTTP feedback/source/search sẽ không đại diện.', 'Áp script 07/10/11 (cần phê duyệt + sao lưu).', 'Chặn bởi D3.', ''),
'5.23': (N, 'render.yaml cần SQL Server bên ngoài (SQL auth); Pages chỉ tĩnh; rate limit theo IP socket sẽ dùng chung một IP proxy trên Render (E14, E27).', 'Toàn bộ.', 'Cần D6.', ''),
'7.8': (N, '—', 'Toàn bộ.', 'Việc của nhóm.', ''),
'7.9': (N, '—', 'Toàn bộ.', 'Việc của nhóm.', ''),
'8.7': (N, '—', 'Toàn bộ.', 'Việc của nhóm.', ''),
'4.22': (N, 'Công cụ có thật trong tools/source, tools/bulk, tools/library, tools/law_rag.', 'Sơ đồ + bảng.', 'Q-DOC-03.', ''),
'4.23': (N, 'questions_100: 10 chủ đề × 6 câu + 20 an toàn + 20 ngoài phạm vi (E10).', 'Bảng ánh xạ, sửa taxonomy.', 'Q-DATA-04.', ''),
'4.24': (N, 'documents.jsonl có tiêu đề suy từ tên tệp; chưa mở PDF xác minh.', 'Bảng 9 dòng.', 'Việc của nhóm (cần đọc văn bản gốc).', ''),
'4.25': (P, 'pipeline.py: chỉ https, hostname khớp chính xác hoặc subdomain, cấm user:pass (dòng 14, 24) → URL kiểu congbao.chinhphu.vn.evil.example bị từ chối; chưa kiểm robots.txt; 3 danh sách chưa đồng bộ (E26).', 'robots.txt, đồng bộ danh sách, test.', 'Q-DATA-05.', ''),
'4.26': (N, 'documents.jsonl có captured_at, content_sha256; thiếu status, effective_to, superseded_by, issuer.', 'Toàn bộ.', 'Gộp với Q-DATA-02.', ''),
'4.27': (N, 'Không có văn bản Cư trú/Căn cước/Hộ tịch trong data/law_rag.', 'Toàn bộ.', 'Việc thu thập của nhóm.', ''),
'4.28': (N, 'Không có Luật BHYT/BHXH trong data/law_rag.', 'Toàn bộ.', 'Việc thu thập của nhóm.', ''),
'4.29': (N, 'Luật Việc làm có nhưng 0 đoạn (cần OCR, E07).', 'Toàn bộ.', 'Việc thu thập + 4.33.', ''),
'4.30': (N, '—', 'Toàn bộ.', 'Việc thu thập của nhóm.', ''),
'4.31': (N, 'Văn bản 49/2019/QH14 có trong raw (chưa xác minh chủ đề).', 'Toàn bộ.', 'Xác minh ở 4.24.', ''),
'4.32': (N, 'scam-official-references.json có sẵn; chưa có bảng 20 câu × nguồn.', 'Toàn bộ.', 'Việc của nhóm.', ''),
'4.33': (N, 'Luật Việc làm 74/2025/QH15 requires_ocr, 0 đoạn (E07) — ảnh hưởng trực tiếp chủ đề Lao động/thất nghiệp.', 'Toàn bộ.', 'Ưu tiên tìm bản văn bản/Word trước OCR.', ''),
'4.34': (N, 'chunk_text cắt theo độ dài; chunks không có trường dieu/khoan (E07).', 'Toàn bộ.', 'Q-RAG-04.', ''),
'4.35': (P, 'official-reference-catalog.json 50 mục; nhưng DB thiếu official_feed_entry/official_feed_snapshot (E05) → rss-db-import sẽ lỗi.', 'Bảng DB.', 'Chặn một phần bởi D3.', ''),
'4.36': (P, 'Có install-scheduled-rss-task.ps1, run-scheduled-rss-sync.ps1; chưa cài/chưa có nhật ký.', 'Cài và chạy 3 chu kỳ.', 'Sau 4.35.', ''),
'4.37': (N, 'Không có cơ chế; không có API withdraw (E12).', 'Toàn bộ.', 'Sau Q-BE-02.', ''),
'4.38': (N, 'DB: author 1, reviewer 1, editor 1, publisher 0, admin 0 (E04).', 'Tài khoản publisher/admin.', 'Nhóm dùng tools/accounts (sinh SQL) — cần Project Owner chạy.', ''),
'4.39': (N, 'verified gán cứng False trong bm25_search.py:141, hybrid_search.py:148,184, search.py:21.', 'Toàn bộ.', 'Q-RAG-03.', ''),
'4.40': (N, '—', 'Toàn bộ.', 'Q-DATA-03.', ''),
'7.10': (N, '—', 'Toàn bộ.', 'Việc của nhóm.', ''),
'4.41': (N, 'Xác nhận: 3 .pyc được Git theo dõi, 5 .pyc chưa theo dõi, .gitignore thiếu __pycache__ (E23); requirements-rag.txt thiếu 2 gói (E09).', 'Toàn bộ.', 'Q-RAG-02.', ''),
'4.42': (N, 'Chỉ có test_import_local.py (4 test OK).', 'Toàn bộ.', 'Q-RAG-03.', ''),
'4.43': (N, 'chunks không có is_form.', 'Toàn bộ.', 'Q-RAG-04.', ''),
}

rows = list(csv.DictReader(open(SRC, encoding='utf-8-sig')))
codes = [r['Mã'] for r in rows]
missing = [c for c in codes if c not in A]
extra = [c for c in A if c not in codes]
if missing or extra or len(set(codes)) != len(codes):
    sys.exit(f'Mismatch missing={missing} extra={extra} dup={len(codes)-len(set(codes))}')

def cell(s):
    return (s or '').replace('|', '\\|').replace('\n', ' ').strip()

cnt = collections.Counter(A[c][0] for c in codes)
orig = collections.Counter(r['Trạng thái'] for r in rows)
cross = collections.Counter((r['Trạng thái'], A[r['Mã']][0]) for r in rows)

out = []
out.append('# CSV_TASK_AUDIT — Đối chiếu 100% kế hoạch CSV\n')
out.append('- Nguồn: `bao-cao/Kế hoạch triển khai đồ án Góc Dân Sinh - Công việc.csv` (sửa lần cuối 15/12/2026 15:29; commit d66288f). Tệp gốc KHÔNG bị sửa.')
out.append(f'- Tổng số TASK: **{len(rows)}** (13 cột). Mã, nội dung và trạng thái gốc được sao nguyên văn bằng script (`gen_csv_audit.py`), không chép tay.')
out.append('- Ngày kiểm toán: 15/12/2026. Bằng chứng E-xx: xem `AUDIT_EVIDENCE.md`. Mã Q-xx: xem `TASK_QUEUE.md`. Mã D-xx: xem `TECHNICAL_DECISIONS.md`.')
out.append('- Bản máy đọc được: `CSV_TASK_AUDIT.csv` (cùng thư mục).\n')
out.append('## Tổng hợp\n')
out.append('| Trạng thái kiểm toán | Số TASK |\n|---|---|')
for k in (D, P, N, B, V):
    out.append(f'| {k} | {cnt[k]} |')
out.append(f'| **Tổng** | **{sum(cnt.values())}** |\n')
out.append('Trạng thái gốc trong CSV: ' + ', '.join(f'{k}: {v}' for k, v in orig.most_common()) + '\n')
out.append('Ma trận gốc → kiểm toán:\n')
out.append('| Gốc \\ Kiểm toán | ' + ' | '.join((D, P, N, B, V)) + ' |\n|---|---|---|---|---|---|')
for o in [k for k, _ in orig.most_common()]:
    out.append(f'| {o} | ' + ' | '.join(str(cross[(o, a)]) for a in (D, P, N, B, V)) + ' |')
out.append('')
out.append('## Điểm lệch giữa CSV và thực tế (cần Project Owner cập nhật CSV)\n')
for c, note in [
    ('1.1', '"Xong" nhưng chưa có bản quét chữ ký trong bao-cao/.'),
    ('5.8', '"Xong" nhưng DB thật thiếu bảng assistant_feedback; trang phan-hoi.html gọi API không tồn tại; ánh xạ trạng thái sai.'),
    ('5.7, 5.9', '"Xong" chỉ có bằng chứng test tĩnh/offline, chưa chạy trên DB thật.'),
    ('4.4', '"389 đoạn từ 9 tài liệu" → thực tế 8 tài liệu; Luật Việc làm 0 đoạn.'),
    ('4.11', '"chưa thấy lọc theo hiệu lực" → đường SQL đã lọc; chỉ nhánh Python chưa lọc.'),
    ('3.4', '"61 bảng" → 60 tên bảng duy nhất trong sql/; DB thật 54 bảng / 118 FK.'),
    ('3.1', 'Đặc tả không chứa "NĐ 13/2023" → cần đổi từ "thay thế" sang "bổ sung căn cứ".'),
    ('4.12', '"Đang làm" nhưng 0/100 ô gold có dữ liệu.'),
    ('4.36', '"Chưa làm" nhưng đã có script PowerShell → PARTIAL.'),
]:
    out.append(f'- **{c}**: {note}')
out.append('')
out.append('## Bảng đối chiếu từng TASK\n')
out.append('Cột "Tiêu chí nghiệm thu" = cột gốc "Cách thử nghiệm / tiêu chí đạt", kèm phần bổ sung của kiểm toán (nếu có, sau dấu ➕).\n')
out.append('| Mã | GĐ | Việc cần làm (gốc) | TC | Trạng thái gốc | Kiểm toán | Bằng chứng | Phần thiếu | Đề xuất xử lý | Tiêu chí nghiệm thu |')
out.append('|---|---|---|---|---|---|---|---|---|---|')
for r in rows:
    st, ev, miss, prop, acc = A[r['Mã']]
    accept = cell(r['Cách thử nghiệm / tiêu chí đạt']) + (f' ➕ {cell(acc)}' if acc else '')
    out.append(f"| {r['Mã']} | {r['GĐ']} | {cell(r['Việc cần làm'])} | {cell(r['Tiêu chí'])} | {cell(r['Trạng thái'])} | **{st}** | {cell(ev)} | {cell(miss)} | {cell(prop)} | {accept} |")
open(OUT_MD, 'w', encoding='utf-8').write('\n'.join(out) + '\n')

with open(OUT_CSV, 'w', encoding='utf-8-sig', newline='') as f:
    w = csv.writer(f)
    w.writerow(['Mã', 'GĐ', 'Việc cần làm', 'Tiêu chí', 'Trạng thái gốc', 'Trạng thái kiểm toán', 'Bằng chứng', 'Phần thiếu', 'Đề xuất xử lý', 'Tiêu chí nghiệm thu (gốc)', 'Bổ sung nghiệm thu'])
    for r in rows:
        st, ev, miss, prop, acc = A[r['Mã']]
        w.writerow([r['Mã'], r['GĐ'], r['Việc cần làm'], r['Tiêu chí'], r['Trạng thái'], st, ev, miss, prop, r['Cách thử nghiệm / tiêu chí đạt'], acc])
print(len(rows), dict(cnt), dict(orig))
