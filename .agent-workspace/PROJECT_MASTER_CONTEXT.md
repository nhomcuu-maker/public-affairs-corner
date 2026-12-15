# PROJECT_MASTER_CONTEXT — GocDanSinh

Nguồn ngữ cảnh dùng chung cho Claude (Technical Lead) và Antigravity (Executor). Cập nhật: 15/12/2026, commit `d66288f`.
Đọc tệp này trước; chỉ mở mã nguồn ở phạm vi TASK được giao.

## 1. Bối cảnh

Đồ án tốt nghiệp "Góc Dân Sinh": trợ lý thông tin dân sinh ứng dụng KM-RAG cho 3 lĩnh vực LEGAL (pháp luật, quyền lợi), ADMIN (thủ tục hành chính, thí điểm TP.HCM), SCAM (cảnh báo lừa đảo). Tiêu chí nghiệm thu TC01–TC36 nằm ở `bao-cao/định hướng phát triển đồ án.docx` mục 4.5. Kế hoạch hiện hành: `bao-cao/Kế hoạch triển khai đồ án Góc Dân Sinh - Công việc.csv` (109 TASK). Giới hạn đề tài: kế thừa và hoàn thiện nguyên mẫu, không xây hệ thống mới, không mở rộng lĩnh vực.

## 2. Công nghệ thực tế (đã kiểm)

| Thành phần | Thực tế | Ghi chú |
|---|---|---|
| Runtime | Node 24.21.0, npm 11.19.0 (máy nhóm); `engines: >=20`; Docker node:20 | |
| Backend | NestJS 11 (`@nestjs/core` 11.2.7), TypeScript 5.8.3, Express | Một origin phục vụ cả `public/` và `/api` |
| DB | SQL Server cục bộ `MSSQLSERVER`, CSDL `GocDanSinh`; `mssql` 11.0.2; `msnodesqlv8` 5.5.0 (Windows auth, optional) | DB thật thiếu 6 bảng so với script (E05) |
| AI | Endpoint tương thích OpenAI `/chat/completions` (mặc định `api.openai.com`) hoặc Ollama cục bộ (`AI_PROVIDER=ollama`) | **Không có Gemini, không có Cloudinary trong mã** (E31) |
| RAG Python | `tools/law_rag/*` (.venv Python 3.12): pymupdf, sentence-transformers (`paraphrase-multilingual-MiniLM-L12-v2`), chromadb, rank-bm25, underthesea | Chạy độc lập, **chưa nối backend** |
| Frontend | HTML/CSS/JS thuần trong `public/` (24 trang) | Không framework |
| Triển khai | `Dockerfile`, `render.yaml` (cần SQL Server ngoài), `pages.yml` (chỉ tĩnh) | Chưa chọn phương án demo |

## 3. Kiến trúc thực tế

```
Trình duyệt ──> public/*.html + public/js/*  (tĩnh, cùng origin)
      │ fetch /api/*
      ▼
NestJS (src/main.ts, app.module.ts)
  ├─ auth/        đăng ký, đăng nhập (scrypt), cookie gds_session (HttpOnly, SameSite=Strict)
  ├─ admin/       AdminGuard (mọi vai trò staff) + workflow 3 vai trò (draft→review→approved→published)
  │               evidence-intake, official-feed (đọc bảng RSS)
  ├─ search/      truy hồi TỪ KHÓA theo luật (search.logic.ts), quét ≤1500 phiên bản, lọc PUBLIC_VISIBILITY
  ├─ assistant/   triage an toàn → phạm vi → search SQL + catalog tham khảo → (tùy chọn) LLM JSON + kiểm citationIds
  ├─ feedback/    biên nhận HMAC (khóa tạm trong RAM), lưu assistant_feedback
  ├─ content/, procedures/, domains/, mvp/, health/
  └─ database/    mssql pool (windows | sql auth)
      ▼
SQL Server GocDanSinh (sql/01…11)

Tách rời (chưa tích hợp):
tools/law_rag/pipeline.py collect → process (chunks.jsonl) → index (Chroma)
tools/law_rag/bm25_search.py | hybrid_search.py (BM25 + vector, RRF k=60) | eval_hit5.py
tools/source/*  RSS Công báo → JSON chờ duyệt → (import) SQL chờ duyệt
```

Luồng trả lời của trợ lý (`assistant.service.ts`): 6 trạng thái — `SAFETY_GUIDANCE`, `NEEDS_CLARIFICATION`, `OUT_OF_SCOPE`, `RETRIEVAL_ONLY` (gồm cả "không đủ căn cứ"), `AI_GENERATED`, `PROVIDER_UNAVAILABLE`. Công khai: nếu không có evidence SQL đã xác minh → luôn `RETRIEVAL_ONLY`, không gọi mô hình.

## 4. Cấu trúc thư mục chính

| Thư mục | Vai trò |
|---|---|
| `src/` | Backend NestJS (1 `tsconfig.json`, 1 `nest-cli.json`, 1 `package.json` ở gốc — không có dự án lồng nhau) |
| `public/` | Giao diện + JSON tham khảo (catalog, verified-procedures, scam references) |
| `sql/` | 01 tạo bảng + dữ liệu; 02/08/09 kiểm tra chỉ đọc; 03 đăng nhập; 04/05 phân quyền; 06 test ROLLBACK; 07 tri thức MVP + liên kết; 10 bảng phản hồi; 11 schema bổ sung RSS; 2 script dữ liệu |
| `tools/` | Test `.cjs` (offline + HTTP), công cụ nguồn, law_rag (Python), tài khoản |
| `data/` | law_rag (raw/text/processed/chroma), eval100, JSON nguồn |
| `docs/` | 15 hướng dẫn tiếng Việt |
| `dist/`, `tmp/`, `.venv/` | Sinh ra / cục bộ (`dist/`, `.venv/` trong .gitignore; `tmp/` bị loại qua `.git/info/exclude`, chỉ có trên máy này) |

## 5. Quyết định đã xác nhận (từ tài liệu dự án)

- Ba vai trò soạn – duyệt – công bố, cấm tự duyệt/tự công bố (định hướng §1.1.4; có trong mã).
- Công khai chỉ dùng nội dung published + đã xác minh nguồn (mã `PUBLIC_VISIBILITY`).
- Không lưu câu hỏi thô/IP trong phản hồi (định hướng §1.1.4; có trong mã).
- Trích dẫn APA 7 theo QĐ 03/QĐ-XHNV-TTPC-SHTT (CSV 2.3).
- Các quyết định kỹ thuật đang chờ: xem `TECHNICAL_DECISIONS.md`.

## 6. Vấn đề chưa rõ

1. Hệ thống "RAG" trong báo cáo sẽ là nhánh nào: lexical SQL hiện có, hay hybrid Python sau khi tích hợp (D1)?
2. DB nào là DB "chuẩn" để thực nghiệm (máy nào, đã áp script nào)?
3. Mô hình ngôn ngữ dùng cho thực nghiệm (D5) — tài liệu lịch sử nhắc Gemini nhưng mã không hỗ trợ riêng Gemini.
4. Trang `phan-hoi.html` (góp ý chung) có thuộc phạm vi không (D7)?
5. Ngày bảo vệ (CSV 8.7) chưa có.

## 7. Quy tắc làm việc cho Antigravity

- Không sửa `bao-cao/*.csv` gốc; không đổi schema DB khi chưa có phê duyệt D3 và bản sao lưu.
- Mỗi TASK chỉ sửa tệp được liệt kê trong `TASK_QUEUE.md`; chạy `npm run test:offline` và `npx tsc --noEmit` trước khi báo cáo.
- Báo cáo: tệp đã đổi, lệnh test + kết quả thật, lỗi còn tồn tại, điểm cần quyết định.
