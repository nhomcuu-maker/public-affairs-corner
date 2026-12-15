# AUDIT_EVIDENCE — Bằng chứng kiểm toán (Giai đoạn A, chỉ đọc)

Ngày: 15/12/2026 · Commit: `d66288f` (nhánh `main`) · Máy: Windows 11, Node 24.21.0, npm 11.19.0, Python 3.12.10 (.venv).
Mọi lệnh dưới đây chỉ đọc; không ghi DB, không sửa mã, không cài gói. Lệnh SQL chỉ dùng `SELECT`.

## Kết quả thực thi

| ID | Lệnh / thao tác | Kết quả thực tế |
|---|---|---|
| E01 | `npm run test:offline` | **34/34 suites PASSED** ("Live SQL/HTTP not included"). Log: `logs/test-offline_2026-12-15.log` |
| E02 | `npx tsc --noEmit -p tsconfig.json` | exit 0, không lỗi biên dịch |
| E03 | `.venv/Scripts/python -m unittest discover -s tools/law_rag -p "test_*.py"` | Ran 4 tests, OK (chỉ `test_import_local.py`) |
| E04 | `sqlcmd -S localhost -E -d GocDanSinh` (SELECT) | 54 bảng, 118 FK, 4 stored procedure (`usp_publish_…`, `usp_approve_…`, `usp_withdraw_…`, `usp_finalize_generated_answer`). `knowledge_version`: 1 bản `draft`. `knowledge_item`: ADMIN = 1. Vai trò: author 1, reviewer 1, editor 1, **publisher 0, admin 0**. `app_user` 3, `source_snapshot` 8, `moderation_event` 0, `auth_session` 1 |
| E05 | So tên bảng trong `sql/*.sql` với `sys.tables` | DB **thiếu 6 bảng**: `assistant_feedback`, `knowledge_item_link`, `knowledge_source_candidate`, `official_feed_entry`, `official_feed_snapshot`, `site_feedback` → script 07, 10, 11 chưa được áp vào DB này |
| E29 | `sc query MSSQLSERVER` | RUNNING |

## Bằng chứng tĩnh (đọc mã / dữ liệu)

| ID | Vị trí | Nội dung |
|---|---|---|
| E06 | `sql/01_…sql` | 52 `CREATE TABLE`, 117 dòng `REFERENCES`/`FOREIGN KEY`. Tên bảng duy nhất trên toàn `sql/` = 60 (file 11 tạo lại có điều kiện các bảng của 03/07/10) |
| E07 | `data/law_rag/processed/documents.jsonl`, `chunks.jsonl` | 9 tài liệu; 9/9 trống `doc_number`, `effective_from`, `url`, `source_url`. "Luật Việc làm số 74/2025/QH15" có `intake_status=requires_ocr` và **0 đoạn**. 389 đoạn đến từ 8 tài liệu; 389/389 `verified=False`; chunk không có trường điều/khoản |
| E08 | `data/law_rag/chroma/chroma.sqlite3` | 389 embeddings (đếm bằng sqlite). Thư mục nằm trong `.gitignore` → không tái lập khi clone |
| E09 | `.venv` pip list; `tools/law_rag/requirements-rag.txt` | Đã cài: chromadb 1.5.9, sentence-transformers 5.7.0, rank-bm25 0.2.2, underthesea 9.5.0, pymupdf 1.28.2. requirements-rag.txt chỉ có sentence-transformers, chromadb |
| E10 | `data/eval100/` | 100 câu; `gold_answer`, `gold_source_ids`, `reviewer_1`, `reviewer_2` trống 100/100. Chủ đề: 10 chủ đề × 6 câu + 20 an toàn/lừa đảo + 20 ngoài phạm vi. Lần chạy 27/10 15:30: 100 HTTP 200; RETRIEVAL_ONLY 76, NEEDS_CLARIFICATION 17, SAFETY_GUIDANCE 5, OUT_OF_SCOPE 2, **AI_GENERATED 0**; trung vị 12 ms. Lần 15:25: 100/100 HTTP 0; lần 15:28: 89 HTTP 400 |
| E11 | `public/phan-hoi.html:72` | Gọi `POST /api/feedback` và `/api/feedback/track` — **không có route** tương ứng trong `src/` |
| E12 | grep `withdraw\|retire` trong `src/`, `public/js/` | Không có endpoint/giao diện ngừng khai thác; DB có `usp_withdraw_knowledge_version` |
| E13 | `src/feedback/feedback.logic.ts` (`safeMetrics`), `feedback.service.ts` (`verify`) | Danh sách trạng thái hợp lệ: AI_GENERATED, RETRIEVAL_ONLY, PROVIDER_UNAVAILABLE, INSUFFICIENT_EVIDENCE. SAFETY_GUIDANCE / NEEDS_CLARIFICATION / OUT_OF_SCOPE bị ép thành INSUFFICIENT_EVIDENCE; service không bao giờ sinh INSUFFICIENT_EVIDENCE |
| E14 | `auth.service.ts` (`rate`), `assistant.controller.ts` (`throttle`), `feedback.controller.ts` (`limit`) | Giới hạn tần suất trong bộ nhớ, khóa theo `req.socket.remoteAddress`; không đặt `trust proxy` |
| E15 | `.env`, `.env.example` | Hai tệp giống hệt từng byte; `DEV_PREVIEW_KEY` là chuỗi mẫu `GENERATED_BY_SETUP_SCRIPT` (25 ký tự, ≥ 24 nên qua kiểm tra của `DevPreviewGuard`). `tools/setup.cjs` chỉ thay chuỗi này khi tạo `.env` mới → `.env` hiện tại được chép tay |
| E16 | `git log -p --all` + grep mẫu khóa/mật khẩu; `git log --name-only` | Không phát hiện khóa/mật khẩu; `.env` chưa từng được commit (chỉ `.env.example`) |
| E17 | `src/procedures/procedures.queries.ts` (`PUBLIC_VISIBILITY`) | Lọc published + approved + `effective_from/effective_to` (giờ VN) + `withdrawn_at` + nguồn có xác minh còn hạn |
| E18 | `src/search/search.service.ts:53,55,148,204` | Nội suy SQL chỉ dùng hằng số hoặc id số lấy từ DB; đầu vào người dùng đi qua tham số `mssql` |
| E19 | `src/assistant/assistant.logic.ts:172–191`, `assistant.service.ts:290–311,333,444` | `parseModelAnswer` bắt buộc ≥ 1 citationId hợp lệ khi có evidence. Không kiểm citationId đó là nguồn đã duyệt hay chỉ là liên kết tham khảo (catalog). Biến `usedEvidence` luôn bằng `evidence` (mã chết) |
| E20 | `src/search/search.logic.ts:1–2` | "Rule-based lexical retrieval… NOT semantic embedding search". `src/` không có mã gọi Chroma/BM25 |
| E21 | `README.md:58,62,64`; `docs/CAI_DAT_RAG_GOC_DAN_SINH.md:10–17` | 2 liên kết tới tệp không tồn tại; hướng dẫn dùng `.venv-law`, repo thực tế dùng `.venv` |
| E22 | `bao-cao/*.docx` (đọc bằng python-docx) | Đặc tả không chứa "13/2023", "91/2025", "356/2025"; chỉ docx "Tài liệu tham khảo" chứa. Đặc tả ghi "52 bảng, 116 khóa ngoại" |
| E23 | `git status`, `git ls-files tools/law_rag/__pycache__` | 3 `.pyc` được Git theo dõi (1 đang bị sửa), 5 `.pyc` chưa theo dõi; `.gitignore` không có `__pycache__/` |
| E24 | grep `innerHTML` trong `public/` | `public/js/*` không dùng `innerHTML`; `phan-hoi.html` dùng `innerHTML` với `esc()` (escape qua `textContent`) |
| E25 | grep `helmet\|Content-Security-Policy\|enableCors\|trust proxy` trong `src/` | Không có. Route ghi dữ liệu kiểm `Origin`/`Sec-Fetch-Site` |
| E26 | `tools/law_rag/pipeline.py:14,24` | Danh sách tên miền được phép; chỉ https, hostname khớp chính xác hoặc subdomain, cấm user:pass. Không kiểm robots.txt |
| E27 | `Dockerfile`, `render.yaml`, `.github/workflows/pages.yml` | Docker node:20; Render cần SQL Server ngoài (SQL auth); Pages chỉ phục vụ tĩnh |
| E28 | `src/assistant/assistant.logic.ts:2` | "Recovered from the project's own dist/…js" — mã từng được khôi phục từ bản build |
| E30 | `src/admin/admin.guard.ts` | Mọi vai trò staff (author/editor/reviewer/publisher/admin) qua được guard cho toàn bộ `GET /api/admin/*`; phân quyền chi tiết chỉ ở service |
| E31 | grep `gemini\|cloudinary` | Không có trong `src/`, `tools/`, `public/js`, `docs/`. AI dùng endpoint tương thích OpenAI (mặc định `api.openai.com`) hoặc Ollama cục bộ |

## Chưa kiểm được (giới hạn)

- Chưa chạy `test:*-http` (cần khởi động backend; các test có thể ghi DB → ngoài phạm vi chỉ đọc).
- Chưa kiểm giao diện bằng trình duyệt, responsive, ảnh chụp.
- Chưa mở nội dung 9 PDF để xác minh số hiệu/hiệu lực (việc nghiệp vụ, cần văn bản gốc).
- Chưa gọi mô hình AI nào.
