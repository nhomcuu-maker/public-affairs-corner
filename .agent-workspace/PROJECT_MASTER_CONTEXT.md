# PROJECT_MASTER_CONTEXT — GocDanSinh

Nguồn ngữ cảnh dùng chung cho Claude (Technical Lead) và Antigravity (Executor).

- **Cập nhật:** 16/12/2026 (Q-DOC-04 v2.1).
- **Baseline lịch sử:** `b234d96`. HEAD thay đổi theo các TASK được nghiệm thu (nhật ký: `GIT_LOG_DIEU_PHOI.md`).
- **Cơ chế quản trị:** theo mục tiêu, phạm vi, mốc nghiệm thu (`TECHNICAL_DECISIONS.md` §0). Claude là Technical Lead có quyền điều phối, giao, nghiệm thu, quản lý Git; Antigravity là Executor; PO giữ quyết định §0.2.
- **Đọc tệp này trước.** Kế hoạch đầy đủ ở `PROJECT_IMPLEMENTATION_MASTER_PLAN.md` (v2). Chỉ mở mã nguồn trong phạm vi TASK được giao.

## 1. Bối cảnh

- **Đề tài:** đồ án tốt nghiệp "Góc Dân Sinh", trợ lý thông tin dân sinh dùng KM-RAG cho 3 lĩnh vực LEGAL, ADMIN (thí điểm TP.HCM) và SCAM.
- **Tiêu chí nghiệm thu:** TC01–TC36, trong `bao-cao/định hướng phát triển đồ án.docx` §4.5. Checklist ở `docs/CHECKLIST_TC01_TC36.md`.
- **Kế hoạch gốc:** `bao-cao/…- Công việc.csv`, 109 việc, **không sửa**. Bản cập nhật theo D9: `.agent-workspace/KE_HOACH_CAP_NHAT_2026-12-16.csv`.
- **Giới hạn đề tài:** kế thừa và hoàn thiện nguyên mẫu; không xây hệ thống mới; không mở rộng lĩnh vực.

## 2. Trạng thái repository và kiểm thử (16/12/2026)

| Mục | Giá trị |
|---|---|
| Nhánh làm việc | `main` = `origin/main` = `b234d96`; merge Đợt 1/1b tại `74f6521`; nhánh `dot1-ky-thuat` giữ nguyên tại `6d7b9fc` (chỉ trên máy) |
| Repository GitHub | `nhomcuu-maker/public-affairs-corner`: **PRIVATE** (D11-a ✔ ngày 16/12). Không chuyển về Public, không viết lại lịch sử, không force push |
| Kiểm thử hồi quy (baseline cho mọi TASK) | `npm run test:offline` 35/35 suite · `npx tsc --noEmit` exit 0 · Law RAG unittest 32 · Evaluation unittest 8 |
| Ý nghĩa của baseline | **Nghiệm thu kỹ thuật offline.** Chưa có nghiệm thu chức năng end-to-end: test HTTP chưa chạy, RAG chưa nối backend, chưa có câu `AI_GENERATED`, DB thật chưa migration |
| DB thật `GocDanSinh` | 54 bảng / 118 FK (`sql/01` + `sql/03`); 121 dòng; thiếu 6 bảng; 0 bản published; 0 admin/publisher. **Chưa migration. Chưa từng được sao lưu** (truy vấn 16/12). Recovery FULL. Cùng server có 4 DB của dự án khác |
| Tác vụ ngoài repo (X5) | 2 Windows Scheduled Task từ một bản sao repo khác (ổ D:) chạy 08:00/08:15 hằng ngày, có bước `-Apply` nạp vào DB; hiện lỗi vì thiếu bảng. **PO quyết trước Q-DB-01A** |

**9 TASK đã triển khai (Đợt 1, 1b, Q-FIX-01b):**

| TASK | Commit | Nghiệm thu kỹ thuật | Nghiệm thu chức năng end-to-end |
|---|---|---|---|
| Q-RAG-02 | `cdaee06` | ĐẠT | Chưa thử bản clone mới (Q-TEST-05) |
| Q-DOC-02 | `7d3e38a` | ĐẠT | — |
| Q-BE-03 | `2c31cb8` | ĐẠT | Chờ Q-DB-01A (bảng `assistant_feedback`) |
| Q-SEC-02 | `14278b6` | ĐẠT | — |
| Q-RAG-03 | `85b3f24` | ĐẠT | Chỉ mục vẫn chứa đoạn chưa duyệt (Q-RAG-05) |
| Q-EVAL-01 | `eda6981` | ĐẠT | Chưa có gold |
| Q-DB-02 | `b71c55f` | ĐẠT: 15/15 kịch bản trên DB thử nghiệm | Chưa áp lên DB thật |
| Q-FIX-01 | `02122af` | ĐẠT (G1) | — |
| Q-FIX-01b | `4189ad5` | ĐẠT 7/7 (REVIEW_Q-FIX-01B) | — |

## 3. Công nghệ thực tế

| Thành phần | Thực tế |
|---|---|
| Runtime | Node 24 (máy nhóm); `engines >= 20`; Docker `node:20` |
| Backend | NestJS 11, TypeScript 5.8, Express; một origin phục vụ `public/` và `/api` |
| DB | SQL Server 2022, instance `MSSQLSERVER`, DB `GocDanSinh`, Windows auth, collation `Vietnamese_CI_AS` |
| AI | Endpoint tương thích OpenAI hoặc Ollama (`AI_PROVIDER=ollama`). **Không có Gemini** |
| RAG Python | `tools/law_rag` (`.venv` Python 3.12): pymupdf, sentence-transformers (`paraphrase-multilingual-MiniLM-L12-v2`), chromadb 1.5.9, rank-bm25, underthesea. **Chưa nối backend** |
| Đánh giá | `tools/eval/metrics.py`, `tools/law_rag/eval_hit5.py`, `data/eval100/run_eval.cjs` |
| Frontend | HTML/CSS/JS thuần trong `public/` |
| Demo | Máy cục bộ + video dự phòng (D6) |

## 4. Kiến trúc

```
Trình duyệt ─► public/* ─► NestJS: auth · admin (3 vai trò; chưa có withdraw) · search (từ khóa SQL)
                         · assistant (6 trạng thái; chưa tách INSUFFICIENT_EVIDENCE) · feedback (8 trạng thái, HMAC)
            ─► SQL Server GocDanSinh
Tách rời: tools/law_rag (BM25 · Chroma · RRF) · 389 đoạn, 0 đoạn đã duyệt
```

Kiến trúc mục tiêu theo D1-a/D2-a ở Master Plan A.4: dịch vụ Python `127.0.0.1`; SQL là nguồn chuẩn; chỉ mục dựng từ bản published; NestJS kiểm lại SQL cho mọi kết quả.

## 5. Quyết định

Xem `TECHNICAL_DECISIONS.md`. Tóm tắt:
- **Đã chốt:** D1-a, D2-a, D4-a, D5 (hướng Ollama), D6, D7-b, D8, D9, D11-a ✔.
- **D3:** chủ trương migration; chuẩn bị và diễn tập trên DB thử nghiệm do Claude điều phối; **thực thi trên DB thật cần PO chấp thuận phương án**.
- **D10 chưa chốt.**

Điểm cần làm rõ:
- X1: diễn tập `sql/07` trên DB thử nghiệm được chấp thuận; DB thật chưa.
- X2: `10 → 11 → 12` được chấp thuận định hướng.
- X3: C0 chỉ chạy ngoại tuyến.
- X4: ưu tiên kho thực nghiệm tách biệt; nhóm/GVHD chốt.
- X5: tác vụ định kỳ ghi DB — PO quyết.

## 6. Vấn đề tồn đọng chính

| Nhóm | Vấn đề | Xử lý |
|---|---|---|
| Schema | Số bảng/FK không thống nhất (52/116, 54/118, 60, 61) | Q-DB-04 sau Q-DB-01A |
| Dữ liệu | 0 bản published; 9/9 tài liệu thiếu metadata; Luật Việc làm 0 đoạn; gold 0/100; chưa có tập dev riêng | Luồng nhóm; N-10; Q-DATA-02/07/08 |
| Bảo mật / dữ liệu cá nhân | Email cá nhân trong `sql/04` và 5 trang HTML; đường dẫn máy trong tài liệu cũ; hồ sơ sinh viên trong `bao-cao/` (repo đã Private) | P-01…P-08 (Master Plan I.3) |
| Tích hợp | RAG chưa nối; chưa có withdraw; trích dẫn chưa kiểm đủ 6 điều kiện | Q-RAG-01/05, Q-BE-02/05 |
| SQL harness | Bài học F1 | Q-TEST-04A/B trước mọi lượt harness |
| Backlog | R3–R6, M1–M5, `fitz` deprecated | Master Plan I.2 |

## 7. Quy tắc làm việc cho Antigravity

- Chỉ làm TASK có HANDOFF do **Claude** giao (khối "LỆNH GIAO"). Chỉ sửa tệp trong mục "Được sửa". Làm trên nhánh `dot2a/<task>`.
- **Không:**
  - đọc hoặc in `.env`;
  - sửa `bao-cao/`;
  - cài gói;
  - thao tác DB thật;
  - chạy SQL live khi chưa có hồ sơ ủy quyền lượt chạy do Claude phát hành; tự tạo hay sửa hồ sơ;
  - DROP ngoài hàm bảo vệ của harness;
  - merge hoặc push `main` (Claude làm sau nghiệm thu);
  - tự nghiệm thu.
- **Trước khi báo cáo:** giữ baseline §2. Lưu log ở `.agent-workspace/logs/<task>_*.log`.
- **Báo cáo gồm:** tệp đã đổi · lệnh + kết quả nguyên văn · việc chưa làm · điểm cần quyết định.
- **Khi FAIL:** dừng, giữ nguyên bằng chứng, báo cáo. Không tự sửa để chạy lại các bước có thao tác DB.
