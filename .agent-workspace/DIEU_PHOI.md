# DIEU_PHOI — Bối cảnh, quyết định, hàng đợi TASK và nhật ký Git

Tài liệu điều phối đang dùng hằng ngày (Claude và Antigravity đều đọc). Mỗi phần là một tệp cũ, giữ nguyên nội dung.

**Việc chờ PO duyệt:** xem `CAN_NGUOI_DUNG_DUYET.md` (một nơi duy nhất; Claude ghi "đã duyệt" vào đó sau mỗi quyết định).

## Mục lục

1. [Phần 1. PROJECT_MASTER_CONTEXT — GocDanSinh](#phần-1-project_master_context--gocdansinh)
2. [Phần 2. TECHNICAL_DECISIONS](#phần-2-technical_decisions)
3. [Phần 3. TASK_QUEUE — Hàng đợi TASK](#phần-3-task_queue--hàng-đợi-task)
4. [Phần 4. GIT_LOG_DIEU_PHOI — Nhật ký commit, merge, push, tag](#phần-4-git_log_dieu_phoi--nhật-ký-commit-merge-push-tag)

## Đối chiếu tên tệp cũ → vị trí mới (gom tệp 16/12/2026)

Các tệp CSV, XLSX và thư mục `evidence/` vẫn có thể nhắc tên cũ; tra bảng này.

| Tệp cũ | Nay nằm ở |
|---|---|
| `PROJECT_MASTER_CONTEXT.md` | `DIEU_PHOI.md` › Phần 1 |
| `TECHNICAL_DECISIONS.md` | `DIEU_PHOI.md` › Phần 2 |
| `TASK_QUEUE.md` | `DIEU_PHOI.md` › Phần 3 |
| `GIT_LOG_DIEU_PHOI.md` | `DIEU_PHOI.md` › Phần 4 |
| `PROJECT_EXECUTION_MASTER_PLAN.md` | `KE_HOACH_TONG_THE.md` › Phần 1 |
| `PROJECT_IMPLEMENTATION_MASTER_PLAN.md` | `KE_HOACH_TONG_THE.md` › Phần 2 |
| `PLAN_DOT2A.md` | `DOT2A.md` › Phần 1 |
| `HANDOFF_Q-TEST-04.md` | `DOT2A.md` › Phần 2 |
| `PROJECT_AUDIT_REPORT.md` | `LICH_SU_DA_NGHIEM_THU.md` › Phần 1 |
| `AUDIT_EVIDENCE.md` | `LICH_SU_DA_NGHIEM_THU.md` › Phần 2 |
| `CSV_TASK_AUDIT.md` | `LICH_SU_DA_NGHIEM_THU.md` › Phần 3 |
| `IMPLEMENTATION_PLAN_PROPOSAL.md` | `LICH_SU_DA_NGHIEM_THU.md` › Phần 4 |
| `HANDOFF_DOT1.md` | `LICH_SU_DA_NGHIEM_THU.md` › Phần 5 |
| `REVIEW_DOT1.md` | `LICH_SU_DA_NGHIEM_THU.md` › Phần 6 |
| `PLAN_DOT1B.md` | `LICH_SU_DA_NGHIEM_THU.md` › Phần 7 |
| `HANDOFF_DOT1B.md` | `LICH_SU_DA_NGHIEM_THU.md` › Phần 8 |
| `REVIEW_DOT1B.md` | `LICH_SU_DA_NGHIEM_THU.md` › Phần 9 |
| `GIAI_TRINH_F1.md` | `LICH_SU_DA_NGHIEM_THU.md` › Phần 10 |
| `HANDOFF_Q-FIX-01B.md` | `LICH_SU_DA_NGHIEM_THU.md` › Phần 11 |
| `REVIEW_Q-FIX-01B.md` | `LICH_SU_DA_NGHIEM_THU.md` › Phần 12 |
| `Q-GIT-01_AUDIT_REPORT.md` | `LICH_SU_DA_NGHIEM_THU.md` › Phần 13 |

---
## Phần 1. PROJECT_MASTER_CONTEXT — GocDanSinh

> Trước đây là tệp `PROJECT_MASTER_CONTEXT.md`.


Nguồn ngữ cảnh dùng chung cho Claude (Technical Lead) và Antigravity (Executor).

- **Cập nhật:** 16/12/2026 (Q-DOC-04 v2.1; đồng bộ Q-PLAN-01).
- **Baseline lịch sử:** `b234d96`. HEAD thay đổi theo các TASK được nghiệm thu (nhật ký: `DIEU_PHOI.md › GIT_LOG_DIEU_PHOI`).
- **Cơ chế quản trị:** theo mục tiêu, phạm vi, mốc nghiệm thu (`DIEU_PHOI.md › TECHNICAL_DECISIONS` §0). Claude là Technical Lead có quyền điều phối, giao, nghiệm thu; Antigravity là Executor và thực hiện thao tác Git (§0.3, sửa 16/12); PO giữ quyết định §0.2.
- **Đọc tệp này trước.** Kế hoạch đầy đủ ở `KE_HOACH_TONG_THE.md › PROJECT_IMPLEMENTATION_MASTER_PLAN` (v2.1); lịch và điều phối tổng thể ở `KE_HOACH_TONG_THE.md › PROJECT_EXECUTION_MASTER_PLAN`. Chỉ mở mã nguồn trong phạm vi TASK được giao.

### 1. Bối cảnh

- **Đề tài:** đồ án tốt nghiệp "Góc Dân Sinh", trợ lý thông tin dân sinh dùng KM-RAG cho 3 lĩnh vực LEGAL, ADMIN (thí điểm TP.HCM) và SCAM.
- **Tiêu chí nghiệm thu:** TC01–TC36, trong `bao-cao/định hướng phát triển đồ án.docx` §4.5. Checklist ở `docs/CHECKLIST_TC01_TC36.md`.
- **Kế hoạch gốc:** `bao-cao/…- Công việc.csv`, 109 việc, **không sửa**. Bản cập nhật theo D9: `.agent-workspace/KE_HOACH_CAP_NHAT_2026-12-16.csv`.
- **Giới hạn đề tài:** kế thừa và hoàn thiện nguyên mẫu; không xây hệ thống mới; không mở rộng lĩnh vực.

### 2. Trạng thái repository và kiểm thử (16/12/2026)

| Mục | Giá trị |
|---|---|
| Nhánh làm việc | `main` = `origin/main` = `69b9178` (16/12: `aa13393` v2.1 → `961daff` R3 → `69b9178` Q-GIT-01); nhánh `dot2a/q-test-04a` = `a94a4dd` (Q-TEST-04A, chỉ trên máy, chưa nghiệm thu); merge Đợt 1/1b tại `74f6521`; nhánh `dot1-ky-thuat` giữ nguyên tại `6d7b9fc` (chỉ trên máy) |
| Repository GitHub | `nhomcuu-maker/public-affairs-corner`: **PRIVATE** (D11-a ✔ ngày 16/12). Không chuyển về Public, không viết lại lịch sử, không force push |
| Kiểm thử hồi quy (baseline cho mọi TASK) | `npm run test:offline` 35/35 suite (36/36 sau khi merge Q-TEST-04A) · `npx tsc --noEmit` exit 0 · Law RAG unittest 32 · Evaluation unittest 8 |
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

### 3. Công nghệ thực tế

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

### 4. Kiến trúc

```
Trình duyệt ─► public/* ─► NestJS: auth · admin (3 vai trò; chưa có withdraw) · search (từ khóa SQL)
                         · assistant (6 trạng thái; chưa tách INSUFFICIENT_EVIDENCE) · feedback (8 trạng thái, HMAC)
            ─► SQL Server GocDanSinh
Tách rời: tools/law_rag (BM25 · Chroma · RRF) · 389 đoạn, 0 đoạn đã duyệt
```

Kiến trúc mục tiêu theo D1-a/D2-a ở Master Plan A.4: dịch vụ Python `127.0.0.1`; SQL là nguồn chuẩn; chỉ mục dựng từ bản published; NestJS kiểm lại SQL cho mọi kết quả.

### 5. Quyết định

Xem `DIEU_PHOI.md › TECHNICAL_DECISIONS`. Tóm tắt:
- **Đã chốt:** D1-a, D2-a, D4-a, D5 (hướng Ollama), D6, D7-b, D8, D9, D11-a ✔.
- **D3:** chủ trương migration; chuẩn bị và diễn tập trên DB thử nghiệm do Claude điều phối; **thực thi trên DB thật cần PO chấp thuận phương án**.
- **D10 chưa chốt.**

Điểm cần làm rõ:
- X1: diễn tập `sql/07` trên DB thử nghiệm được chấp thuận; DB thật chưa.
- X2: `10 → 11 → 12` được chấp thuận định hướng.
- X3: C0 chỉ chạy ngoại tuyến.
- X4: ưu tiên kho thực nghiệm tách biệt; nhóm/GVHD chốt.
- X5: tác vụ định kỳ ghi DB — PO quyết.

### 6. Vấn đề tồn đọng chính

| Nhóm | Vấn đề | Xử lý |
|---|---|---|
| Schema | Số bảng/FK không thống nhất (52/116, 54/118, 60, 61) | Q-DB-04 sau Q-DB-01A |
| Dữ liệu | 0 bản published; 9/9 tài liệu thiếu metadata; Luật Việc làm 0 đoạn; gold 0/100; chưa có tập dev riêng | Luồng nhóm; N-10; Q-DATA-02/07/08 |
| Bảo mật / dữ liệu cá nhân | Email cá nhân trong `sql/04` và 5 trang HTML; đường dẫn máy trong tài liệu cũ; hồ sơ sinh viên trong `bao-cao/` (repo đã Private) | P-01…P-08 (Master Plan I.3) |
| Tích hợp | RAG chưa nối; chưa có withdraw; trích dẫn chưa kiểm đủ 6 điều kiện | Q-RAG-01/05, Q-BE-02/05 |
| SQL harness | Bài học F1 | Q-TEST-04A/B trước mọi lượt harness |
| Backlog | R4–R6, M1–M5, `fitz` deprecated (R3 ✔ `961daff`) | Master Plan I.2 |

### 7. Quy tắc làm việc cho Antigravity

- Chỉ làm TASK có HANDOFF do **Claude** giao (khối "LỆNH GIAO"). Chỉ sửa tệp trong mục "Được sửa". Làm trên nhánh `dot2a/<task>`.
- **Không:**
  - đọc hoặc in `.env`;
  - sửa `bao-cao/`;
  - cài gói;
  - thao tác DB thật;
  - chạy SQL live khi chưa có hồ sơ ủy quyền lượt chạy do Claude phát hành; tự tạo hay sửa hồ sơ;
  - DROP ngoài hàm bảo vệ của harness;
  - merge hoặc push `main` khi chưa có biên bản nghiệm thu "ĐẠT, được merge" của Claude;
  - tự nghiệm thu.
- **Trước khi báo cáo:** giữ baseline §2. Lưu log ở `.agent-workspace/logs/<task>_*.log`.
- **Báo cáo gồm:** tệp đã đổi · lệnh + kết quả nguyên văn · việc chưa làm · điểm cần quyết định.
- **Khi FAIL:** dừng, giữ nguyên bằng chứng, báo cáo. Không tự sửa để chạy lại các bước có thao tác DB.

---

## Phần 2. TECHNICAL_DECISIONS

> Trước đây là tệp `TECHNICAL_DECISIONS.md`.


- **Cập nhật:** 16/12/2026 (v2.1), baseline lịch sử `b234d96`.
- **Căn cứ:** phản hồi của Project Owner (PO) "Phản hồi review Q-DOC-04, Master Plan v2 và điều chỉnh cơ chế quản trị".
- **Hiệu lực:** cơ chế §0 dưới đây **thay thế** cơ chế "PO phê duyệt từng thao tác" của bản v2. Bảng ký hiệu cũ ở §0.5 chỉ còn giá trị lịch sử.

### 0. Cơ chế quản trị theo mục tiêu, phạm vi và mốc nghiệm thu

#### 0.1. Sáu loại quyền

Sáu loại quyền được phân biệt rõ. Quyền rộng không miễn trách nhiệm kiểm toán, lưu bằng chứng và kiểm soát phạm vi.

| Loại quyền | Claude Code | Antigravity | PO |
|---|---|---|---|
| **Truy cập kỹ thuật** | Đọc toàn bộ repo, môi trường, cấu hình. `sqlcmd` **chỉ đọc** trên `GocDanSinh`. Chạy lệnh chẩn đoán và mọi loại kiểm thử | Trong phạm vi TASK được giao | Toàn quyền |
| **Điều phối** | Lập và cập nhật Master Plan, PLAN, HANDOFF, REVIEW, RUNBOOK. Phân rã TASK, ưu tiên, luồng song song. Giao TASK cho Antigravity trong phạm vi Master Plan. Điều chỉnh thứ tự khi có lý do ghi lại | — | Thay đổi mục tiêu, phạm vi, kiến trúc lớn |
| **Triển khai** | Mặc định không sửa mã. Khi cần sửa: ghi lý do, phạm vi, và tổ chức lượt kiểm tra độc lập (không tự coi là kiểm toán độc lập) | **Executor chính**: mã, test, sửa lỗi trong TASK; dùng DB thử nghiệm theo hồ sơ Claude phát hành | — |
| **Nghiệm thu** | Kiểm toán độc lập; yêu cầu sửa; nghiệm thu TASK; chỉ định và kiểm commit/merge/push theo §0.3 (Antigravity thực hiện) | **Không** tự nghiệm thu mã của mình | Nghiệm thu mốc lớn khi cần; quyết định thuộc §0.2 |
| **Thay đổi DB** | DB thử nghiệm cách ly: tạo, DDL, DML, migration, rollback, RESTORE từ `.bak`, DROP qua `guardedDrop`. **DB thật:** chỉ đọc + **BACKUP `COPY_ONLY`** theo runbook | DB thử nghiệm theo hồ sơ lượt chạy | **Mọi** DDL/DML/migration trên `GocDanSinh`; RESTORE đè; DROP, TRUNCATE DB thật |
| **Phương pháp nghiên cứu** | Nghiên cứu, thiết kế, fixture, thử trên **tập dev**; đề xuất | — | Cùng nhóm/GVHD chốt (Q-R1, Q-R2, định nghĩa chỉ số chính, D10) |

#### 0.2. PO giữ quyền quyết định

1. Mục tiêu, phạm vi, phương pháp nghiên cứu.
2. Kiến trúc lớn ngoài Master Plan.
3. D10.
4. **DDL/DML/migration trên DB thật `GocDanSinh`.**
5. Tài khoản, phân quyền và dữ liệu nghiệp vụ thật.
6. DROP, TRUNCATE, RESTORE đè DB thật.
7. Viết lại lịch sử Git, force push, xóa nhánh có nguy cơ mất bằng chứng.
8. Chuyển repository sang Public.
9. Chia sẻ dữ liệu cá nhân, thông tin xác thực, bản sao DB ra ngoài dự án.
10. Chi phí phát sinh đáng kể.
11. Phân công thành viên; quyết định cần GVHD.
12. **Thay đổi cấu hình hệ thống máy ngoài repo** (Windows Scheduled Task, dịch vụ, tài khoản SQL Server). Claude áp dụng nhóm này theo nguyên tắc "không tự thay đổi cấu hình toàn hệ thống" (mục 1.1.C của phản hồi PO).

Với các mục trên, Claude được phân tích, chuẩn bị, diễn tập trên DB thử nghiệm và đề xuất, nhưng không thực hiện khi chưa có chấp thuận tương ứng.

#### 0.3. Quy tắc Git

> **Sửa đổi 16/12/2026 (PO quyết):** mọi thao tác Git ghi do **Antigravity** thực hiện, để tiết kiệm token của Claude. Thay thế quyền Git của Claude ở bản v2.1.

**Antigravity thực hiện:**
- Tạo nhánh hoặc worktree.
- Commit theo từng TASK (kể cả commit tài liệu do Claude soạn).
- Push nhánh lên repo Private.
- Merge TASK vào `main` **chỉ khi** biên bản nghiệm thu của Claude ghi "ĐẠT, được merge".
- Push `main` sau khi hồi quy trên cây tích hợp đạt.
- Tạo tag theo mốc khi PO đã chấp nhận.

**Claude:**
- Không chạy lệnh Git ghi (commit, merge, push, tag); chỉ dùng lệnh đọc (`status`, `log`, `diff`, `show`, `ls-remote`) để nghiệm thu.
- Ghi trong lệnh giao: tên nhánh, danh sách tệp được commit, nội dung commit, điều kiện merge/push.
- Kiểm lại kết quả Git theo báo cáo của Antigravity và ghi nhật ký.

**Mỗi commit, merge:**
- Chỉ chứa thay đổi của một TASK.
- Thông điệp nêu TASK và bằng chứng kiểm thử.
- Không bỏ qua test hay hook; không `git add .` hay `git add -A`.

**Ghi nhật ký** tại `.agent-workspace/DIEU_PHOI.md › GIT_LOG_DIEU_PHOI`.

**Cấm (mọi bên):** force push, viết lại lịch sử, xóa nhánh bằng chứng, chuyển Public.

#### 0.4. Ủy quyền SQL-TEST theo gói công việc

- PO cấp **gói** SQL-TEST cho Q-TEST-04B và phần thử nghiệm của Q-DB-03 (phản hồi PO §8.2, §8.5).
- **Mỗi lượt chạy** do Claude phát hành một **hồ sơ ủy quyền kỹ thuật** riêng (HANDOFF_Q-TEST-04 §5.2). Hồ sơ không dùng lại, Antigravity không được sửa hay mở rộng.
- Hồ sơ dành cho DB thử nghiệm **không bao giờ** là quyền trên DB thật.

#### 0.5. Ký hiệu trạng thái (giữ từ v2)

- **Trạng thái:** ✅ đã chốt · ⏳ chờ quyết định · ❌ bác bỏ · ✔ đã thực hiện và kiểm chứng.
- Các ký hiệu KT, CT, MÃ, SQL-TEST, DB-THẬT, ĐTH trong tài liệu ngày 16/12 trước v2.1 được hiểu theo bảng dưới.

| Ký hiệu cũ | Hiểu theo v2.1 |
|---|---|
| MÃ | Claude giao và nghiệm thu |
| SQL-TEST | Claude phát hành hồ sơ trong gói PO đã cấp |
| DB-THẬT | **PO**, trừ BACKUP `COPY_ONLY` theo runbook do Claude thực hiện |

### 1. Nguyên tắc đã xác nhận

| ID | Quyết định | Nguồn | Ảnh hưởng |
|---|---|---|---|
| A1 ✅ | Kế thừa nguyên mẫu NestJS + SQL Server + HTML tĩnh; không viết lại | Định hướng §2.4–2.5 | Mọi thay đổi là sửa hoặc bổ sung |
| A2 ✅ | Ba vai trò soạn – duyệt – công bố, cấm tự duyệt và tự công bố; con người công bố cuối cùng | Định hướng §1.1.4; `workflow.service.ts` | Không tự động publish dữ liệu AI/RSS; không tự động withdraw |
| A3 ✅ | Nội dung công khai chỉ gồm bản published có nguồn đã xác minh và còn hạn | `PUBLIC_VISIBILITY` | Mọi nhánh truy hồi phục vụ công khai phải tôn trọng điều kiện này |
| A4 ✅ | Phản hồi không lưu câu hỏi thô, câu trả lời hay IP | Định hướng; `feedback.*` | Giữ nguyên |
| A5 ✅ | Không tạo trích dẫn khi thiếu căn cứ; chế độ công khai không gọi mô hình khi không có nguồn đã xác minh | Định hướng §1.1.3 | Cấu hình thực nghiệm chạy ngoại tuyến, tách khỏi API công khai (X3) |
| A6 ✅ | Kế hoạch 15/12 duyệt; Đợt 1, 1b, Q-FIX-01b đã merge `74f6521` | PO | — |
| A7 ✅ | Quản trị theo mục tiêu, phạm vi, mốc nghiệm thu (§0) | PO, 16/12 | Thay thế phê duyệt từng thao tác |

### 2. Quyết định D1–D11

| ID | Quyết định | Trạng thái | Giới hạn còn lại | TASK |
|---|---|---|---|---|
| D1 | (a) Dịch vụ Python HTTP cục bộ `127.0.0.1`, NestJS gọi qua HTTP | ✅ | Không mở cổng ra ngoài máy | Q-RAG-01, Q-RAG-06 |
| D2 | (a) SQL Server là nguồn chuẩn duy nhất; chỉ mục vận hành dựng từ bản published hợp lệ | ✅ | `--apply` nạp dữ liệu vào DB thật cần PO (§0.2 mục 4–5) | Q-DATA-07, Q-RAG-05 |
| D3 | Giữ chủ trương migration; tách **chuẩn bị** (Claude) → **diễn tập trên DB thử nghiệm** (Claude, theo gói) → **thực thi trên DB thật** (PO duyệt phương án cụ thể) | ✅ chủ trương | Migration DB thật chỉ sau khi PO chấp thuận phương án Q-DB-01A | Q-TEST-04B, Q-DB-03, Q-DB-01A/01B |
| D4 | (a) Tách `INSUFFICIENT_EVIDENCE` khỏi `RETRIEVAL_ONLY` | ✅ | — | Q-BE-04, Q-EVAL-02 |
| D5 | Ưu tiên Ollama. Claude khảo sát phần cứng, đề xuất ứng viên, cài thành phần cục bộ cần thiết (ghi phiên bản), đo trên **tập dev**, đề xuất mô hình cuối | ✅ hướng · ⏳ tên mô hình | **Cấm** dùng tập cuối để chọn mô hình | Q-LLM-01 |
| D6 | Máy cục bộ + video + demo dự phòng | ✅ | — | Q-DOC-06, Q-DEF-01 |
| D7 | (b) Gỡ điều hướng trang góp ý chung; giữ phản hồi trợ lý | ✅ | — | Q-FE-01 |
| D8 | Cải thiện proxy, rate limit, security headers (không thêm gói nếu không cần) | ✅ | — | Q-SEC-01 |
| D9 | Giữ CSV gốc; CSV cập nhật riêng | ✅ · ✔ | Cấm sửa `bao-cao/*.csv` | — |
| D10 | **Chưa chốt.** Claude xây phương án, đo thời gian xử lý, đề xuất | ⏳ | Không tự thu hẹp phạm vi đã đăng ký; PO + GVHD quyết | 4.20, 4.27–4.32, N-15 |
| D11 | (a) Private | ✅ · ✔ | Cấm chuyển Public | Q-GOV-02 |

### 3. Điểm làm rõ khi thực thi

| ID | Nội dung | Quyết định PO 16/12 | Còn lại |
|---|---|---|---|
| X1 | `sql/07` nạp 22 dòng dữ liệu nháp, THROW 58902 nếu chưa có admin; DB thật 0 admin | **Chấp thuận diễn tập** trên DB thử nghiệm, kể cả admin tổng hợp và dữ liệu mẫu (dương tính và âm tính) | Chưa nạp vào DB thật. Claude đánh giá mức cần thiết và đề xuất trước Q-DB-01B |
| X2 | Thứ tự migration | **Chấp thuận** `10 → 11 → 12`, tách `07` | Kiểm chứng bằng mã, test, diễn tập; DB thật cần PO |
| X3 | C0 | **Chấp thuận** C0 chỉ chạy ngoại tuyến hoặc cách ly khỏi chế độ công khai | Claude được triển khai kịch bản dev |
| X4 / Q-R1 | Kho thực nghiệm | **Ưu tiên kho thực nghiệm tách biệt** với kho vận hành | Claude thiết kế (Master Plan G.3.2); nhóm/GVHD chốt trước E-M5 |
| Q-R2 | Triage an toàn bật ở mọi cấu hình | — | Nhóm/GVHD xác nhận trước E-M5 |
| R3 | Bảo toàn log lần A/B | **Chấp thuận**: đọc, SHA-256 tại chỗ, bản che, manifest | Không sửa hay xóa log gốc; không commit log có dữ liệu cá nhân |
| P-02 | Email cá nhân trên giao diện công khai | **Chấp thuận** loại bỏ | Chưa đặt email liên hệ mới khi PO chưa cung cấp |
| **X5** *(mới, 16/12)* | Máy có 2 Windows Scheduled Task (`GocDanSinh-CongBao-RSS-0800`, `GocDanSinh-PublicOfficialLibrary`) chạy hằng ngày 08:00/08:15 từ **một bản sao repo khác trên ổ D:**. Tác vụ RSS chạy `-Apply` và cố nạp hàng chờ vào DB; hiện thất bại (exit 40) vì thiếu bảng | Khi DB thật có thêm bảng (Q-DB-01A hoặc script hàng chờ), tác vụ có thể **bắt đầu ghi vào DB thật** từ mã cũ ngoài kiểm soát của repo này. Đồng thời đây là nguồn ghi cần kiểm soát khi chụp baseline, sao lưu, migration | **PO quyết** (§0.2 mục 12): tạm dừng hoặc gỡ 2 tác vụ trước Q-DB-01A, hoặc trỏ về repo này sau khi rà mã. Claude không tự sửa tác vụ hệ thống |

---

## Phần 3. TASK_QUEUE — Hàng đợi TASK

> Trước đây là tệp `TASK_QUEUE.md`.

> **Cập nhật 16/12/2026 (chiều):** PO nghiệm thu Q-PLAN-01/02 (T0 = 16/12/2026). PO-01 xong (2 Scheduled Task Disabled, Claude kiểm lại). Q-TEST-04A: Claude nghiệm thu độc lập `a94a4dd` + `45cafe8`, **chưa đạt** 1 điểm (DROP trước AFTER) → AG-04A-FIX2. PO xác nhận hạn nộp 05/01/2027 → Claude lập Q-PLAN-03 rút gọn (`KE_HOACH_TONG_THE.md` › Phần 0), chờ PO duyệt. Việc chờ PO: `CAN_NGUOI_DUNG_DUYET.md`.


- **Cập nhật:** 16/12/2026 (Q-DOC-04 v2.1; đồng bộ Q-PLAN-01), baseline lịch sử `b234d96`; `main` = `origin/main` = `69b9178`.
- **Lịch, độ bao phủ 125 dòng, cổng phát hành:** `KE_HOACH_TONG_THE.md › PROJECT_EXECUTION_MASTER_PLAN` (Q-PLAN-01).
- **Nguồn chuẩn của danh sách TASK:** `KE_HOACH_TONG_THE.md › PROJECT_IMPLEMENTATION_MASTER_PLAN` mục D. Tệp này theo dõi trạng thái; Claude cập nhật sau mỗi lần giao hoặc nghiệm thu.
- **Cơ chế:** quản trị theo mục tiêu, phạm vi, mốc nghiệm thu (`DIEU_PHOI.md › TECHNICAL_DECISIONS` §0). Claude giao, nghiệm thu; Antigravity thực hiện thao tác Git (§0.3); PO giữ quyết định §0.2.
- **Đợt 2A:** **ĐANG TRIỂN KHAI.** Q-TEST-04A đã giao ngày 16/12 (`DOT2A.md › HANDOFF_Q-TEST-04` §11).

**Quy tắc chung:**
- Chỉ sửa tệp trong HANDOFF.
- Không cài gói; không đổi schema DB thật; không sửa `bao-cao/`.
- Duy trì baseline: offline ≥ 35/35 · tsc 0 · Law RAG ≥ 32 · Evaluation ≥ 8 (offline ≥ 36/36 sau khi merge Q-TEST-04A).
- Báo cáo gồm: tệp đã đổi · lệnh + dòng tổng kết nguyên văn · việc chưa làm · điểm cần quyết định.
- SQL trên DB thử nghiệm: theo hồ sơ ủy quyền từng lượt do Claude phát hành.
- Thay đổi DB thật: chỉ PO. BACKUP `COPY_ONLY` theo runbook: Claude.
- **Antigravity không tự nghiệm thu.**

### 1. TASK lịch sử (đã hoàn thành, đã merge `74f6521`)

| TASK | Commit | Review | Ghi chú |
|---|---|---|---|
| Q-RAG-02 | `cdaee06` | ĐẠT (REVIEW_DOT1) | |
| Q-DOC-02 | `7d3e38a` | ĐẠT | G3 để sau |
| Q-BE-03 | `2c31cb8` | ĐẠT | Chức năng live chờ Q-DB-01A |
| Q-SEC-02 | `14278b6` | ĐẠT | |
| Q-EVAL-01 | `eda6981` | ĐẠT | G4, G5 ghi nhận; C19 → Q-EVAL-02 |
| Q-RAG-03 | `85b3f24` | ĐẠT | |
| Q-DB-02 | `b71c55f` | ĐẠT (REVIEW_DOT1B) | F1 (quy trình harness) đã giải trình và được chấp nhận |
| Q-FIX-01 | `02122af` | ĐẠT (G1) | |
| Q-FIX-01b | `4189ad5` | ĐẠT 7/7 (REVIEW_Q-FIX-01B) | |

### 2. TASK quản trị (Claude / PO)

| TASK | Trạng thái |
|---|---|
| Q-GOV-01 (D1–D11, cơ chế phân quyền) | ✔ v2.1, 16/12; D10 còn mở |
| Q-GOV-02 | Phần quyền truy cập ✔ (Private). Phần làm sạch: backlog P-01…P-08 |
| Q-DOC-04 | v2.1 `aa13393` đã push (M0 ✔). PARTIAL đến khi PO nghiệm thu đồng bộ Q-PLAN-01 |
| Q-GIT-01 | ✔ `69b9178`; PO duyệt commit + push 16/12 |
| Q-PLAN-01 | Bản hiệu chỉnh trình PO nghiệm thu chính thức |
| Q-PLAN-02 | Bộ kế hoạch chi tiết 125 đầu việc (thư mục `Q-PLAN-02/`, 8 tệp); trình PO nghiệm thu. Mã đã kiểm không trùng (16/12) |
| Q-DOC-01 | Khung checklist v2.1; cập nhật sau mỗi TASK |
| R3 | ✔ `961daff` (N-13 DONE, PO duyệt 16/12) — xem mục 6 |
| Khảo sát D5 | Claude, chỉ đọc — xem mục 6 |

### 3. Đợt 2A (`DOT2A.md › PLAN_DOT2A`)

| Luồng | TASK | Tiên quyết | Ai quyết | Trạng thái |
|---|---|---|---|---|
| L1 DB | Q-TEST-04A | — | Claude giao + nghiệm thu | **ĐÃ THỰC HIỆN, CHƯA NGHIỆM THU**: commit `a94a4dd` trên nhánh cục bộ `dot2a/q-test-04a`; thiếu báo cáo §9 dạng văn bản (danh sách bằng chứng thiếu: Q-PLAN-01 §8.4) |
| L1 DB | Q-TEST-04B | 04A nghiệm thu | Claude (hồ sơ lượt chạy, gói PO) | Chờ 04A |
| L1 DB | Q-DB-03 | 04B nghiệm thu | Claude (BACKUP COPY_ONLY + hồ sơ) | Chờ 04B |
| L1 DB | Q-DB-01A | Q-DB-03 + **X5 (PO)** | **PO** chấp thuận phương án | Chờ |
| L1 DB | Q-DB-04 (M1) | Q-DB-01A | Claude | Chờ |
| L2 | Q-BE-04 → Q-BE-05 | D4 ✅ | Claude | Đủ điều kiện; HANDOFF sẽ phát hành tiếp theo |
| L3 | Q-DATA-05 → Q-DATA-02 → Q-RAG-04 | — | Claude | Đủ điều kiện; HANDOFF sẽ phát hành tiếp theo |
| L4 | Q-SEC-03; Q-FE-01 | — | Claude | Đủ điều kiện; HANDOFF sẽ phát hành tiếp theo |

**Quy tắc giao song song:**
- Mỗi luồng một nhánh `dot2a/<task>`; merge tuần tự sau nghiệm thu.
- Claude phát hành HANDOFF cho L2–L4 khi người vận hành Antigravity sẵn sàng nhận thêm việc. Với một phiên Antigravity, giao tuần tự theo ưu tiên: 04A → Q-SEC-03 → Q-BE-04 → Q-DATA-05.

### 4. Đợt 2B và sau (chi tiết ở Master Plan D.2–D.4)

| Đợt | TASK |
|---|---|
| 2B | Q-DATA-06A (PO), Q-DATA-06B, Q-DB-01B `sql/07` (PO, X1, tùy chọn), **Q-BE-02 (M2)**, Q-DATA-07, Q-TEST-02 vòng 1, Q-SEC-01, Q-EVAL-05 (thiết kế) |
| 3 | Q-RAG-05, Q-RAG-01, Q-RAG-06, Q-EVAL-02, Q-DATA-03, Q-DATA-09 |
| 4 | Q-LLM-01, Q-EVAL-04 (**tập dev** rủi ro cao), Q-EVAL-05, Q-FE-02, Q-BE-06, Q-TEST-03 |
| 5 | Q-TEST-02 (đủ), Q-TEST-03 → Q-REL-01 (đóng băng); Q-DOC-06 |
| 6–8 | Trên bản đóng băng: Q-EVAL-03, Q-TEST-06, Q-TEST-05; sau đó Q-REL-02, Q-DEF-01 |
| Bất kỳ lúc nào (P2–P3) | Q-DOC-03, Q-DOC-05, Q-DATA-01, Q-DATA-04, Q-DATA-08, Q-MAINT-01 |

### 5. Việc của nhóm (không giao Antigravity)

Danh sách đầy đủ ở Master Plan E.6 và J.2:
- 4.24, 2.1, 4.5/4.19, 4.6, 4.12 + N-10, 4.21, 3.8 + N-11, 3.12, 4.16, 2.2, 4.38.
- Thu thập 4.27–4.32 theo D10.
- Toàn bộ giai đoạn 7–8.
- 1.1, 2.3, 3.1, 3.2, 3.9, 3.13, 5.15.

### 6. Việc Claude tự thực hiện trong quyền

| Việc | Trạng thái |
|---|---|
| Truy vấn SQL chỉ đọc xác minh môi trường | ✔ 16/12 (kết quả ở Master Plan F.4, X5) |
| R3: SHA-256 + bản che log A/B | ✔ 16/12: bản che v2 + MANIFEST, commit `961daff`; kiểm toán Q-GIT-01 (`69b9178`) |
| Khảo sát D5 (phần cứng, Ollama) | ✔ 16/12: RAM ~24 GB, CPU i5-12500H, GPU tích hợp Iris Xe (không có CUDA); Ollama 0.40.22 với 1 mô hình `llama3.2:3b`. Ứng viên và đo đạc ở Q-LLM-01 trên dev |

---

## Phần 4. GIT_LOG_DIEU_PHOI — Nhật ký commit, merge, push, tag

> Trước đây là tệp `GIT_LOG_DIEU_PHOI.md`.

> Đến hết 16/12/2026 các dòng dưới do Claude thực hiện. Từ 16/12/2026 Antigravity thực hiện thao tác Git (§0.3); Claude ghi dòng theo báo cáo của Antigravity sau khi kiểm bằng `git log`/`ls-remote`.


Lập theo `DIEU_PHOI.md › TECHNICAL_DECISIONS` §0.3. Mỗi dòng gồm: thời điểm, hành động, nhánh/ref, commit, TASK, bằng chứng kiểm thử.

**Baseline lịch sử:** `b234d96` (`main` = `origin/main` ngày 16/12/2026, trước Q-DOC-04 v2.1).

| Thời điểm | Hành động | Nhánh / ref | Commit | TASK | Bằng chứng |
|---|---|---|---|---|---|
| 16/12/2026 | commit | `main` | `aa13393` | Q-DOC-04 v2.1 (mốc trước Đợt 2A) | test:offline 35/35; tsc 0; blob CSV gốc `da12575` không đổi |
| 16/12/2026 | commit | `main` | `961daff` | R3 (bản che v2 + MANIFEST) | Q-GIT-01: hash blob khớp MANIFEST; quét lại 0 dữ liệu cá nhân |
| 16/12/2026 | commit | `main` | `69b9178` | Q-GIT-01 (báo cáo kiểm toán + nhật ký này) | Stage tường minh 2 tệp |
| 16/12/2026 | push | `main` → `origin/main` | `b234d96..69b9178` (fast-forward) | Q-DOC-04, R3, Q-GIT-01 (PO duyệt) | Trước push: `ls-remote` = `b234d96`, repo PRIVATE; sau push: `ls-remote` = `69b9178` |

**Commit không do Claude thực hiện (ghi để truy vết):**

| Thời điểm | Người | Nhánh | Commit | TASK | Trạng thái |
|---|---|---|---|---|---|
| 16/12/2026 | Antigravity | `dot2a/q-test-04a` (chỉ cục bộ, cha `69b9178`) | `a94a4dd` | Q-TEST-04A | Chưa nghiệm thu, chưa merge, chưa push |
