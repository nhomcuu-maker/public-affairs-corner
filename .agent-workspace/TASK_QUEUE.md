# TASK_QUEUE — Việc chuẩn bị giao cho Antigravity

Trạng thái: **Đợt 1 và 1b ĐÃ GIAO; Q-FIX-01b chờ duyệt; chưa merge** — (Project Owner duyệt 15/12/2026; gói bàn giao: `HANDOFF_DOT1.md`). Đợt 2–3: chờ D1–D8.

| TASK | Trạng thái | Người thực hiện | Kết quả review |
|---|---|---|---|
| Q-RAG-02 | Xong (`cdaee06`) | Antigravity | ĐẠT |
| Q-BE-03 | Xong (`2c31cb8`) | Antigravity | ĐẠT mã; chặn merge đến khi Q-DB-02 đạt (REVIEW_DOT1 B1) |
| Q-SEC-02 | Xong (`14278b6`) | Antigravity | ĐẠT |
| Q-DOC-02 | Xong (`7d3e38a`) | Antigravity | ĐẠT (góp ý G3 để sau) |
| Q-EVAL-01 | Xong (`eda6981`) | Antigravity | ĐẠT (G4, G5 ghi nhận) |
| Q-RAG-03 | Xong (`85b3f24`) | Antigravity | ĐẠT; G1 đã sửa ở Q-FIX-01 |
| Q-DB-02 | Xong (`b71c55f`) | Antigravity | ĐẠT (REVIEW_DOT1B); B1 đã khắc phục. F1 (quy trình harness) chờ giải trình |
| Q-FIX-01 | Xong (`02122af`) | Antigravity | G1 ĐẠT; F2, F3 cần sửa (REVIEW_DOT1B) |
| Q-FIX-01b | Q1 duyệt có điều kiện (đã cập nhật), Q2–Q4 đồng ý; chờ PO commit Q3 và xác nhận cuối (`HANDOFF_Q-FIX-01B.md`) | Antigravity | — |
Quy tắc chung cho mọi TASK:
- Đọc `PROJECT_MASTER_CONTEXT.md` trước; chỉ mở các tệp liệt kê.
- Chỉ sửa tệp trong mục "Được sửa". Không cài gói npm/pip mới, không đổi schema, không sửa `bao-cao/`, trừ khi TASK ghi rõ.
- Trước khi báo cáo: `npm run test:offline` (phải 34/34 PASS hoặc hơn) và `npx tsc --noEmit` (exit 0); TASK Python: `python -m unittest discover -s tools/law_rag -p "test_*.py"`.
- Báo cáo theo mẫu: tệp đã đổi · lệnh đã chạy + kết quả nguyên văn dòng tổng kết · việc chưa làm · điểm cần quyết định.

---

## Đợt 1 — Không phụ thuộc quyết định (có thể giao ngay khi kế hoạch được duyệt)

### Q-RAG-02 · Dọn repo RAG và tái lập môi trường  (CSV 4.41)
- Đọc: `.gitignore`, `tools/law_rag/requirements-rag.txt`, `tools/law_rag/requirements.txt`, `README.md` (mục Python), `docs/CAI_DAT_RAG_GOC_DAN_SINH.md`.
- Được sửa: 3 tệp trên + `README.md`.
- Việc: thêm `__pycache__/`, `*.pyc` vào `.gitignore`; `git rm --cached` 3 tệp `.pyc` đang theo dõi (không xóa tệp trên đĩa); thêm `rank-bm25==0.2.2`, `underthesea==9.5.0` vào requirements-rag.txt (đúng phiên bản đã chạy, E09); thêm mục "Dựng chỉ mục tìm kiếm" (process → index → bm25_search → hybrid_search); thống nhất tên venv `.venv` trong README và docs.
- Nghiệm thu: `git ls-files tools/law_rag/__pycache__` rỗng; `git status` không còn `.pyc`; `pip install -r tools/law_rag/requirements-rag.txt --dry-run` trong `.venv` không báo thiếu; README không còn `.venv-law`.

### Q-BE-03 · Sửa ánh xạ trạng thái phản hồi  (CSV 5.8, F7)
- Đọc/được sửa: `src/feedback/feedback.logic.ts`, `src/feedback/feedback.service.ts`, `tools/test-feedback.cjs`.
- Việc: danh sách trạng thái hợp lệ gồm đủ 6 trạng thái của trợ lý (+ `INSUFFICIENT_EVIDENCE` nếu D4 duyệt); giá trị lạ mới ép về một nhãn riêng `UNKNOWN` (không ép về INSUFFICIENT_EVIDENCE). Kiểm cột `answer_status NVARCHAR(32)` đủ độ dài (đọc `sql/10`, `sql/11`, không sửa).
- Nghiệm thu: test mới — biên nhận tạo từ phản hồi `SAFETY_GUIDANCE` giữ nguyên `SAFETY_GUIDANCE` khi verify; test cũ vẫn PASS.

### Q-SEC-02 · Từ chối DEV_PREVIEW_KEY mẫu  (CSV 5.11, F12)
- Đọc/được sửa: `src/procedures/dev-preview.guard.ts`, `.env.example` (chỉ phần chú thích), test tĩnh liên quan nếu có (`grep -l DEV_PREVIEW tools/*.cjs`).
- Việc: guard từ chối khi khóa bằng chuỗi mẫu `GENERATED_BY_SETUP_SCRIPT` (chuỗi mà `tools/setup.cjs` lẽ ra thay bằng khóa ngẫu nhiên; `.env` hiện tại được chép tay nên còn nguyên chuỗi mẫu); `setup.cjs` cảnh báo khi `.env` đã tồn tại mà còn chuỗi mẫu; giữ so sánh `timingSafeEqual`. **Không đọc/ghi `.env` thật** — Project Owner tự xóa `.env` rồi chạy `npm run setup`, hoặc tự thay khóa.
- Nghiệm thu: test offline có ca "khóa mẫu bị từ chối".

### Q-DOC-02 · Sửa README và tài liệu cài đặt  (CSV 5.21, 5.14)
- Đọc/được sửa: `README.md`, `docs/README_BAT_DAU.md`.
- Việc: bỏ 2 liên kết hỏng (hoặc trỏ tới tệp tồn tại tương ứng); thêm mục "Thứ tự chạy script SQL" (01 → 03 → 04 → 07 → 10 → 11, các script kiểm tra 02/08/09 chỉ đọc); ghi rõ test nào cần SQL.
- Nghiệm thu: script kiểm liên kết tương đối trong README đều trỏ tới tệp có thật (Antigravity tự viết lệnh kiểm, dán kết quả).

### Q-EVAL-01 · Script tính chỉ số đánh giá  (CSV 5.20)
- Đọc: `data/eval100/README.md`, `data/eval100/grading_template.csv`, `tools/law_rag/eval_hit5.py`.
- Được sửa: tạo mới `tools/eval/metrics.py` + `tools/eval/test_metrics.py` (chỉ thư viện chuẩn Python).
- Việc: tính Accuracy, Groundedness, Citation Accuracy, Abstention từ phiếu chấm; Hit@5 tái dùng logic `eval_hit5.py`; khoảng Wilson 95%; Cohen kappa.
- Nghiệm thu: `wilson(85,100)` ≈ (0,767; 0,907); kappa khớp ví dụ tính tay 10 câu trong test; `python -m unittest tools/eval/test_metrics.py` PASS không cần mạng.

### Q-RAG-03 · Test đơn vị + lọc verified cho script RAG  (CSV 4.42, 4.39, 4.10)
- Đọc/được sửa: `tools/law_rag/bm25_search.py`, `hybrid_search.py`, `eval_hit5.py`, `search.py`; tạo `tools/law_rag/test_search.py`.
- Việc: đọc `verified` từ chunk thay vì gán cứng `False`; thêm tham số `--only-verified` (mặc định bật cho chế độ trả lời); test tokenize (số hiệu `117/2026/tt-btc` không bị tách), RRF (tính tay), parse gold ids, Hit@5 — dùng dữ liệu giả, không cần mô hình/mạng.
- Nghiệm thu: unittest PASS; với dữ liệu giả có 1 đoạn verified=false, kết quả `--only-verified` không chứa đoạn đó.

---

## Đợt 2 — Cần quyết định trước

### Q-DB-01 · Đồng bộ schema DB thật  (cần D3; CSV 5.22)
- **Project Owner tự chạy hoặc giám sát.** Bước: sao lưu `GocDanSinh` (.bak, ghi đường dẫn) → chạy `sql/07`, `sql/10`, `sql/11` → chạy `sql/02` (chỉ đọc) → ghi số bảng/FK.
- Nghiệm thu: `sys.tables` = 60, không còn bảng thiếu so với script; `sql/02` không báo lỗi.

### Q-BE-02 · Ngừng khai thác tài liệu (withdraw)  (cần Q-DB-01; CSV 4.15, TC06)
- Đọc: `src/admin/admin.controller.ts`, `workflow.service.ts`, định nghĩa `usp_withdraw_knowledge_version` trong `sql/01`, `public/js/gds-admin.js`.
- Được sửa: `admin.controller.ts`, `workflow.service.ts`, `public/js/gds-admin.js`, `public/admin.html`, test `tools/test-workflow.cjs`.
- Việc: `POST /api/admin/content/:versionId/withdraw` gọi stored procedure; chỉ publisher/admin; bắt buộc lý do; same-origin như các route khác; nút trên trang quản trị.
- Nghiệm thu: test tĩnh/logic; trên DB thật (sau Q-DB-01): bản đã withdraw không còn ở `/api/search` và `/api/assistant/ask`; author/reviewer gọi bị 403.

### Q-BE-04 · Tách trạng thái INSUFFICIENT_EVIDENCE  (cần D4; CSV 5.18, 5.4, 3.5)
- Được sửa: `src/assistant/assistant.service.ts`, `src/assistant/assistant.logic.ts`, `public/js/gds-chat.js` (nhãn hiển thị), `tools/test-assistant*.cjs`, `data/eval100/run_eval.cjs` (đọc trạng thái mới).
- Việc: khi không có evidence đã xác minh → `INSUFFICIENT_EVIDENCE`; `RETRIEVAL_ONLY` chỉ khi có tài liệu nhưng không sinh; viết bảng ánh xạ vào `docs/`.
- Nghiệm thu: mỗi trạng thái có ≥ 1 ca test; test cũ cập nhật và PASS.

### Q-BE-05 · Trích dẫn phải thuộc nguồn đã xác minh  (CSV 5.3, F9)
- Được sửa: `src/assistant/assistant.logic.ts` (`parseModelAnswer`), `assistant.service.ts`, `tools/test-assistant-ai-mock.cjs`.
- Việc: ở chế độ công khai, câu trả lời chỉ được chấp nhận nếu ≥ 1 citationId trỏ tới evidence đã xác minh (`gdsTrustedEvidence`); citation tới liên kết tham khảo được giữ nhưng đánh dấu "tham khảo"; xóa biến chết `usedEvidence`.
- Nghiệm thu: test mock — mô hình chỉ trích nguồn catalog → không ra `AI_GENERATED`.

### Q-SEC-01 · Rate-limit sau proxy + header bảo mật  (cần D8; F8, F13)
- Được sửa: `src/main.ts`, tạo `src/common/request-guards.ts` (gom same-origin/cookie/rate-limit đang lặp ở 4 controller), các controller auth/admin/assistant/feedback.
- Việc: `TRUST_PROXY` từ biến môi trường; header `X-Content-Type-Options`, `X-Frame-Options: DENY`, `Referrer-Policy`, CSP cơ bản cho trang tĩnh (kiểm không làm vỡ trang); giữ hành vi same-origin hiện tại từng route.
- Nghiệm thu: test:offline PASS; test mới cho tiện ích gom; Antigravity kiểm trình duyệt 5 trang chính không lỗi CSP.

### Q-FE-01 · Xử lý trang góp ý chung  (cần D7)
- Nếu D7 = (b): gỡ liên kết tới `phan-hoi.html` ở các trang, để lại trang thông báo chuyển hướng tới kênh hỗ trợ; cập nhật `tools/verify-frontend.cjs`.

### Q-RAG-04 · Chia đoạn theo Điều/Khoản + đánh dấu mẫu biểu  (CSV 4.34, 4.43)
- Được sửa: `tools/law_rag/pipeline.py`, `tools/law_rag/test_search.py` (hoặc test mới).
- Việc: trường `dieu`, `khoan`, `is_form` trong chunks; không chạy lại `index` trên dữ liệu thật khi chưa được yêu cầu.
- Nghiệm thu: test với văn bản giả nhiều Điều; ngưỡng `is_form` kiểm trên 30 đoạn thật, báo cáo danh sách.

### Q-RAG-01 · Nối truy hồi lai vào backend  (cần D1, D2, Q-RAG-03; CSV 4.17, 4.18, 4.11)
- Phạm vi chi tiết sẽ viết sau khi D1/D2 được duyệt (dịch vụ Python 127.0.0.1, endpoint `/retrieve`, NestJS `RetrievalClient`, biến `RAG_MODE=lexical|hybrid`, fallback lexical, chỉ đoạn của phiên bản published).

### Q-TEST-02 · Ma trận phân quyền HTTP  (cần Q-DB-01 + tài khoản 4.38; CSV 5.10, 5.22)
- Chạy `test:auth-http`, `test:knowledge-http`, `test:search-http`, `test:assistant-http`, `test:feedback-http`, `test:source-http`; lưu log vào `.agent-workspace/logs/`; lập bảng vai trò × chức năng.

### Q-TEST-03 · Kiểm giao diện bằng trình duyệt  (CSV 5.5, 5.6, 5.7)
- Ảnh chụp các trạng thái loading/empty/error/success của trợ lý và tìm kiếm ở 375px và 1280px; liệt kê lỗi, không sửa trong TASK này.

---

## Việc của nhóm (không giao Antigravity)

4.5/4.19 điền metadata · 4.6 phiếu hiệu lực · 4.12 gold · 4.21 thẩm định câu hỏi · 4.24 xác minh 9 PDF · 4.27–4.32 thu thập dữ liệu · 4.38 tạo tài khoản publisher/admin (dùng `tools/accounts`) · toàn bộ giai đoạn 7–8 · 1.2, 2.2, 3.1, 3.2, 3.9, 3.12, 3.13, 5.15.
Claude có thể soạn khung tài liệu (Q-DOC-01: checklist TC01–TC36; Q-DOC-03: sơ đồ luồng nạp dữ liệu 4.22) nếu Project Owner yêu cầu.
