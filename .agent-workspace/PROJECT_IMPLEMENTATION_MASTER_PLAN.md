# PROJECT_IMPLEMENTATION_MASTER_PLAN — Kế hoạch triển khai tổng thể GocDanSinh

- **Người lập:** Claude Code (Technical Lead / Solution Architect / Independent Reviewer).
- **Phiên bản:** **v2.1**, 16/12/2026. v1 và v2 cùng ngày đã được PO review; thay đổi ở §0.4 (v2) và §0.5 (v2.1).
- **Trạng thái:** PO **đồng ý định hướng tổng thể** và chuyển sang quản trị theo mục tiêu, phạm vi, mốc nghiệm thu (`TECHNICAL_DECISIONS.md` §0).
  - Master Plan v2.1 là kế hoạch điều phối hiện hành. Claude cập nhật nó sau mỗi TASK được nghiệm thu.
  - Đợt 2A **bắt đầu triển khai** từ Q-TEST-04A. Trạng thái từng TASK theo dõi ở `TASK_QUEUE.md`.

**Tài liệu đi kèm:**
- `TECHNICAL_DECISIONS.md`: cơ chế phân quyền (§0), D1–D11, X1–X5.
- `KE_HOACH_CAP_NHAT_2026-12-16.csv`: CSV cập nhật theo D9.
- `docs/CHECKLIST_TC01_TC36.md`.
- `PLAN_DOT2A.md`.
- `HANDOFF_Q-TEST-04.md`.

## 0. Căn cứ và phương pháp

### 0.1. Trạng thái Git và repository (kiểm 16/12/2026, chỉ đọc)

| Kiểm tra | Kết quả |
|---|---|
| `main` (máy) và `origin/main` | Cùng `b234d96` (baseline) sau `git fetch` |
| Merge Đợt 1/1b | `74f6521`; `b234d96` thêm `GIAI_TRINH_F1.md` |
| Nhánh `dot1-ky-thuat` | Giữ nguyên tại `6d7b9fc`; chỉ có trên máy |
| Repository | `nhomcuu-maker/public-affairs-corner`: **PRIVATE**, `viewerPermission=ADMIN` (`gh repo view`, 16/12). D11-a ✔ |
| Kiểm thử hồi quy trên cây `b234d96` | Offline 35/35 suite · Law RAG 32 · Evaluation 8 · `tsc --noEmit` exit 0. Đây là **nghiệm thu kỹ thuật offline**, không phải nghiệm thu chức năng end-to-end (§0.3) |
| DB thật `GocDanSinh` | **Chưa migration**: 54 bảng / 118 FK; 0 nội dung published |

### 0.2. Nguồn đã đọc

- **Tài liệu điều phối:** `PROJECT_MASTER_CONTEXT.md`, `TASK_QUEUE.md`, `TECHNICAL_DECISIONS.md`, `IMPLEMENTATION_PLAN_PROPOSAL.md`, `PROJECT_AUDIT_REPORT.md` (F1–F17), `AUDIT_EVIDENCE.md` (E01–E31).
- **Kế hoạch gốc:** `CSV_TASK_AUDIT.csv` (109 dòng sao nguyên văn bằng script); CSV gốc (cột "Hạn"; cột "Phụ trách" trống ở 109/109 dòng).
- **Handoff và review:**
  - `HANDOFF_DOT1.md`, `PLAN_DOT1B.md`, `HANDOFF_DOT1B.md`, `HANDOFF_Q-FIX-01B.md`.
  - `REVIEW_DOT1.md`, `REVIEW_DOT1B.md` (M1–M5), `REVIEW_Q-FIX-01B.md` (R1–R7), `GIAI_TRINH_F1.md`.
- **Tài liệu đồ án:** bảng TC01–TC36 trong `định hướng phát triển đồ án.docx`; `data/eval100/README.md` và bài báo `Full-text_EN-69` (định nghĩa C0–C4).
- **Mã, chỉ đọc:**
  - `tools/sql-test/q-db-02-harness.cjs` (581 dòng, 15 kịch bản).
  - `sql/07`, `sql/10`, `sql/11`, `sql/12`, `sql/04`.
  - `tools/eval/metrics.py`, `tools/law_rag/pipeline.py`, `tools/run-offline-tests.cjs`.

### 0.3. Quy tắc phân loại

Không đánh dấu hoàn thành chỉ vì đã có mã.

| Trạng thái | Định nghĩa |
|---|---|
| **DONE** | Tiêu chí nghiệm thu **gốc** của CSV (kèm phần bổ sung kiểm toán, nếu có) đã được chứng minh bằng log, commit hoặc tệp mở được. Nếu tiêu chí đòi chạy với mô hình thật, DB thật hay dữ liệu thật thì kiểm thử offline **không đủ** |
| **PARTIAL** | Có phần sản phẩm thật nhưng chưa đạt đủ tiêu chí |
| **NEEDS_VERIFICATION** | Mã có, hoặc CSV ghi "Xong", nhưng tiêu chí gốc chưa được chạy hoặc kiểm trong điều kiện tiêu chí yêu cầu |
| **NOT_STARTED** | Không tìm thấy sản phẩm |
| **BLOCKED** | Không làm tiếp được vì một điều kiện **chưa thỏa** bên ngoài TASK |

**Hai cấp nghiệm thu dùng trong toàn bộ tài liệu:**
- **Nghiệm thu kỹ thuật (offline):** unit test, mock, test tĩnh, tsc.
- **Nghiệm thu chức năng (end-to-end):** chạy với backend thật, DB thật hoặc thử nghiệm, dữ liệu đã duyệt, và mô hình thật nếu TC yêu cầu.

**Cách tính thống kê:**
- Lấy trạng thái kiểm toán 15/12 (`CSV_TASK_AUDIT.csv`). Chỉ đổi trạng thái khi có bằng chứng mới hoặc khi rà soát lại theo quy tắc trên.
- Ma trận B và CSV cập nhật được sinh bởi **cùng một script**, nên số liệu hai nơi khớp nhau.
- Tỷ lệ "số việc DONE / 109" **không** đo mức hoàn thiện phần mềm: các việc có khối lượng rất khác nhau và nhiều việc là việc viết báo cáo. Tài liệu này không dùng tỷ lệ đó để kết luận.

### 0.4. Thay đổi so với v1 (theo review của PO, 16/12)

| # | Thay đổi | Căn cứ |
|---|---|---|
| 1 | Ghi D1–D11 với phân loại phê duyệt (KT/CT/MÃ/SQL-TEST/DB-THẬT/ĐTH). D3 chỉ là chủ trương. D10 chưa chốt. D11-a ✔ | Mục 2 review |
| 2 | **5.2 hạ từ DONE xuống NEEDS_VERIFICATION**: tiêu chí gốc yêu cầu chạy 20 câu nhóm E trên mã hiện tại. **5.1 giữ DONE**: tiêu chí gốc kiểm "nội dung gửi mô hình", kiểm được bằng mock, có trong `test-assistant-ai-mock.cjs` | Yêu cầu 36 |
| 3 | **Sửa C0–C4 theo bài báo và `data/eval100/README.md`:** C0 = LLM không truy xuất; C1 = semantic RAG; C2 = hybrid/rerank; C3 = C2 + lọc metadata/hiệu lực; C4 = C3 + kiểm tra căn cứ và từ chối có điều kiện. v1 đã định nghĩa sai (C0 = lexical SQL) | Yêu cầu 25 |
| 4 | **Đính chính v1:** `sql/11` **đã** được chạy trong Q-DB-02 (T-N2: `01 → 11`; T-N3: `01 → 03 → 10 → 11 → 12`) trên DB tạo mới. Chỉ `sql/07` là chưa từng được chạy. Chưa script nào được chạy trên bản sao dữ liệu thật | Đọc harness |
| 5 | **Phát hiện mới:** `sql/07` nạp 22 dòng dữ liệu nháp và THROW 58902 khi chưa có admin hoạt động; DB thật có 0 admin. **Vòng phụ thuộc trong v1:** Q-DB-01 (gồm `07`) → Q-DATA-06 (tạo admin) → `07`. Đã tách Q-DB-01A (schema `10 → 11 → 12`) và Q-DB-01B (`07`, sau khi có admin) | Yêu cầu 1 |
| 6 | Q-DATA-06 **không** phụ thuộc migration: các bảng xác thực (`sql/03`) đã có trên DB thật. Phụ thuộc đúng là Q-SEC-03 cùng một lần duyệt DB-THẬT | Yêu cầu 1 |
| 7 | Tách Q-TEST-04 thành 04A (mã + offline) và 04B (live, duyệt riêng) | Yêu cầu 7 |
| 8 | Thứ tự sửa `pipeline.py`: Q-DATA-05 → Q-DATA-02 → Q-RAG-04. Q-BE-04 → Q-BE-05 | Yêu cầu 2, 3 |
| 9 | Thống nhất M2 và điều kiện chuyển 2B → 3: **tối thiểu 3 văn bản** published qua đủ 3 vai trò độc lập | Yêu cầu 4 |
| 10 | Bổ sung phương pháp toàn vẹn dữ liệu (F.5), kiểm soát RESTORE (F.4), đồng bộ SQL–chỉ mục (F.8), phương pháp chỉ số (G.4), mốc thực nghiệm (G.5), manifest tái lập (G.6), bảo vệ dữ liệu cá nhân (I.3) | Yêu cầu 13–32, 44 |
| 11 | Thêm N-10 (tập dev 20 câu tách biệt): **chưa tồn tại** tập dev riêng; 100 câu hiện có là tập đánh giá cuối | Yêu cầu 23 |
| 12 | Tỷ lệ citation micro trong `metrics.py` gộp các trích dẫn trong cùng câu trả lời, nên không độc lập; Wilson trên đó là không phù hợp → đổi chỉ số chính sang mức câu trả lời | Yêu cầu 28 |

### 0.5. Thay đổi v2.1 (phản hồi PO về Q-DOC-04, 16/12)

| # | Thay đổi | Mục |
|---|---|---|
| 1 | Cơ chế quản trị mới; bỏ phê duyệt từng thao tác; ủy quyền SQL-TEST theo gói | TECHNICAL_DECISIONS §0 |
| 2 | **Q-DB-04 thuộc M1**; **Q-BE-02 thuộc M2**; PLAN_DOT2A §5 đồng bộ | E.1, E.5 |
| 3 | Tách Q-DATA-06 → **06A** (tạo tài khoản, PO) và **06B** (đo thời gian duyệt sau khi có draft; đầu vào D10) | D.2, E.2 |
| 4 | Q-REL-01 không phụ thuộc Q-TEST-05/06, Q-DOC-06. Q-TEST-05/06 chạy **trên** bản đóng băng. Thay đổi sau đóng băng = phiên bản mới + chạy lại toàn bộ | E.2, G.5 |
| 5 | Phân biệt đường phụ thuộc bắt buộc với đường găng dự kiến (định tính, chưa có thời lượng) | E.3 |
| 6 | **Q-EVAL-04 đổi sang tập dev rủi ro cao**; 20 câu E tập cuối chỉ chạy chính thức sau đóng băng; N-14 sửa theo; thêm 6 loại hoạt động kiểm thử | G.5.1 |
| 7 | Tách kho vận hành và kho thực nghiệm; C1/C2 không qua lớp lọc của ứng dụng công khai; API công khai không bật được cấu hình thực nghiệm; C4 grounding check; phân biệt source validity, citation correctness, groundedness | G.3 |
| 8 | Đối chiếu đầy đủ 18 nhóm chỉ số (TC, bài báo, README, MP); ánh xạ `doc_id`/`version_id`/`chunk_id`/`citationId`; quy tắc mẫu số | G.4 |
| 9 | **5.20 hạ DONE → PARTIAL** (C19 và kiểm tay 10 câu chưa phủ đủ chỉ số) | B.1 |
| 10 | Gia cố DB: kiểm soát ghi, chữ ký xác định, kiểu dữ liệu đặc biệt, dung lượng theo FILELISTONLY, cấm `WITH REPLACE`, trạng thái migration từng phần (`sql/11` có 16 lô `GO`) | F.3–F.5 |
| 11 | **Phát hiện X5:** 2 Windows Scheduled Task từ một bản sao repo khác (ổ D:) chạy `-Apply` hằng ngày; sẽ ghi vào DB thật khi đủ bảng. **PO quyết** trước Q-DB-01A | TECHNICAL_DECISIONS X5, I.2 K6 |
| 12 | Kết quả truy vấn chỉ đọc 16/12: DB chưa từng được sao lưu; recovery FULL; 4 DB của dự án khác trên cùng server | F.4 |
| 13 | Thêm N-15 (kho thực nghiệm, Q-EVAL-05), N-16 (X5) | B.4 |

---

## A. Tổng quan dự án

### A.1. Mục tiêu

Hoàn thiện nguyên mẫu "Góc Dân Sinh": trợ lý thông tin dân sinh dùng KM-RAG cho 3 lĩnh vực LEGAL, ADMIN (thí điểm TP.HCM) và SCAM. Yêu cầu:
- Kho tri thức được kiểm duyệt ba vai trò.
- Câu trả lời có căn cứ và dẫn nguồn hợp lệ.
- Xử lý thiếu căn cứ.
- Đánh giá định lượng (TC15–TC22) theo phương pháp tái lập được.
- Hoàn thành báo cáo và bảo vệ đồ án.

### A.2. Phạm vi

- **Trong phạm vi:**
  - Kế thừa và hoàn thiện nguyên mẫu (A1).
  - Bộ 100 câu đánh giá: nhóm A–E, mỗi nhóm 20 câu.
  - Các cấu hình C0–C4 được thực hiện thật. Theo `data/eval100/README.md`: "không tự coi đã triển khai cả 5 cấu hình".
- **Ngoài phạm vi:** hệ thống mới; lĩnh vực mới; triển khai sản xuất; tự động công bố hoặc tự động ngừng khai thác (A2).
- **Phạm vi dữ liệu (số chủ đề):** **chưa quyết, D10.** Kế hoạch giữ nguyên 10 chủ đề theo CSV cho tới khi PO quyết.

### A.3. Kiến trúc hiện tại (đã kiểm)

```
Trình duyệt ─► public/*.html + js ─► NestJS 11 (src/)
   auth · admin (3 vai trò, chưa có withdraw) · search (từ khóa SQL) · assistant (triage → phạm vi → search SQL → LLM tùy chọn; 6 trạng thái)
   feedback (HMAC; nhận 8 trạng thái) · content · procedures · health
        ▼
SQL Server "GocDanSinh": 54 bảng / 118 FK (= sql/01 + sql/03); thiếu 6 bảng (07/10/11); 0 published; 0 admin, 0 publisher

Tách rời, chưa nối backend:
tools/law_rag: pipeline (collect → process → index) · bm25 · hybrid (RRF k=60) · search · eval_hit5
               389 đoạn / 8 tài liệu có nội dung; 0 đoạn verified
tools/eval/metrics.py · data/eval100 (100 câu; gold 0/100)
```

### A.4. Kiến trúc mục tiêu (theo D1-a, D2-a, D4-a, D5, D6 đã chốt)

```
Trình duyệt ─► NestJS
  assistant ─► RetrievalClient ─HTTP 127.0.0.1─► dịch vụ Python (BM25 · dense · RRF; theo cấu hình)
      │            └─ mỗi kết quả mang version_id → NestJS KIỂM LẠI trong SQL (published, hiệu lực, chưa withdraw)
      │               trước khi dùng (lớp phòng vệ chống chỉ mục cũ, F.8)
      ├─ vận hành: dịch vụ lỗi → fallback lexical, đánh dấu retrievalMode=lexical_fallback
      └─ thực nghiệm: RAG_STRICT=1 → KHÔNG fallback; lỗi ghi "lỗi hệ thống", không tính vào cấu hình (G.3)
  admin: soạn → duyệt → công bố → ngừng khai thác → kích hoạt dựng lại chỉ mục
  trạng thái: 6 mã + INSUFFICIENT_EVIDENCE; trích dẫn chỉ hợp lệ khi thỏa 6 điều kiện (Q-BE-05)
SQL Server = nguồn chuẩn duy nhất (D2-a) ─► export_published ─► chunks (Điều/Khoản, is_form) ─► BM25 + Chroma + manifest
LLM: Ollama cục bộ (mô hình chọn trên tập dev) · Demo: máy cục bộ + video dự phòng
```

### A.5. Tiêu chí hoàn thành toàn dự án

1. **TC01–TC36:** mỗi TC có trạng thái kèm minh chứng mở được trong `docs/CHECKLIST_TC01_TC36.md`. TC không đạt được nêu trung thực trong phần hạn chế. **Không đánh dấu ĐẠT khi thiếu minh chứng.**
2. **Đóng băng:** mã, dữ liệu, gold, rubric và cấu hình được đóng băng (Q-REL-01, manifest G.6) **trước** khi chạy thực nghiệm chính thức.
3. **Số liệu:** mọi số trong báo cáo lấy từ tệp kết quả chạy thật, theo đúng phương pháp ở G.4.
4. **Tái lập:** một người không viết mã cài được trên máy sạch (TC32, TC36).
5. **Hồ sơ nộp:** qua GVHD, kiểm trùng lặp và đạt thể thức. Gói nộp không chứa dữ liệu cá nhân không cần thiết (I.3).

---

## B. Ma trận tiến độ toàn dự án

### B.1. Tổng hợp 109 công việc gốc

| Trạng thái | 15/12 (kiểm toán) | 16/12 v1 | **16/12 v2** | Thay đổi v2 |
|---|---|---|---|---|
| DONE | 2 | 6 | **5 → 4 (v2.1)** | 5.2 bị hạ (v2); 5.20 bị hạ (v2.1) |
| PARTIAL | 30 | 29 | **29 → 30 (v2.1)** | +5.20 |
| NEEDS_VERIFICATION | 5 | 6 | **7** | +5.2 |
| NOT_STARTED | 69 | 65 | **65** | |
| BLOCKED | 3 | 3 | **3** | 4.8, 5.22, 6.1 |
| **Tổng** | 109 | 109 | **109** | |

**Căn cứ các thay đổi so với 15/12:**

| ID | Từ → sang | Bằng chứng mới hoặc lý do rà soát |
|---|---|---|
| 4.42 | NOT_STARTED → DONE | 32 unittest offline. Tiêu chí gốc yêu cầu đúng điều này |
| 5.20 | PARTIAL → DONE | `metrics.py` với 8 test, gồm `wilson(85,100)` |
| 5.21 | NOT_STARTED → DONE | Liên kết README đã được kiểm (REVIEW_DOT1) |
| 5.11 | PARTIAL → DONE | E16 + Q-SEC-02 + quét diff 16/12: 0 khóa/mật khẩu |
| 4.41 | NOT_STARTED → NEEDS_VERIFICATION | Mới chạy `pip --dry-run`, chưa thử bản clone mới |
| 4.39 | NOT_STARTED → PARTIAL | Đã lọc verified ở script; chỉ mục vẫn chứa đoạn chưa duyệt |
| 5.2 | DONE → NEEDS_VERIFICATION | Rà soát lại: tiêu chí gốc yêu cầu chạy 20 câu E |
| 5.20 | DONE → **PARTIAL** (v2.1) | Tiêu chí gốc: script tính đủ chỉ số và "dữ liệu mẫu 10 câu: số của script bằng tính tay". Thực tế: kiểm tay 10 mục chỉ cho kappa; `compute_all` kiểm trên 3 dòng; Citation Accuracy micro kèm Wilson không phù hợp (C19). Hoàn tất ở Q-EVAL-02 |

**4 việc DONE (v2.1):** 5.1, 4.42, 5.21, 5.11. Cả 4 đều là nghiệm thu kỹ thuật offline. **Chưa có việc nào ở nhánh dữ liệu, tích hợp, thực nghiệm hay báo cáo đạt DONE.**

**Theo giai đoạn (v2):**

| GĐ | Số việc | DONE | PARTIAL | NEEDS_VER. | NOT_STARTED | BLOCKED | Hạn CSV gốc |
|---|---|---|---|---|---|---|---|
| 1 | 2 | 0 | 0 | 1 | 1 | 0 | 16/12 |
| 2 | 3 | 0 | 1 | 1 | 1 | 0 | 16–18/12 |
| 3 | 13 | 0 | 5 | 1 | 7 | 0 | 16–20/12 |
| 4 | 43 | 1 | 14 | 1 | 26 | 1 | 17–27/12 |
| 5 | 23 | 3 | 10 | 3 | 6 | 1 | 29/12–03/01 |
| 6 | 8 | 0 | 0 | 0 | 7 | 1 | 04–06/01 |
| 7 | 10 | 0 | 0 | 0 | 10 | 0 | 08–09/01 |
| 8 | 7 | 0 | 0 | 0 | 7 | 0 | 10–11/01; 8.7 chưa có hạn |

**Ưu tiên (105 việc chưa DONE, v2.1):** P0 = 24 · P1 = 72 · P2 = 9.

**Việc bổ sung (N-01…N-16):** 16 việc (N-15, N-16 thêm ở v2.1). Quản lý riêng trong CSV cập nhật (cột "Nguồn dòng" = BỔ SUNG), **không** cộng vào 109.

### B.2. Việc chưa được kiểm chứng thực tế

| ID | Lý do | Cách kiểm chứng |
|---|---|---|
| 1.1 | Chưa có bản quét Phụ lục 4 có chữ ký | PO bổ sung; lưu ngoài repo hoặc trong repo Private (I.3) |
| 2.3 | Chưa có câu trả lời của GVHD về cách sắp ABC | Biên bản trả lời |
| 3.13 | Kịch bản SUS nằm ngoài repo | Nhóm xác nhận |
| 4.41 | Mới `pip --dry-run` | Q-TEST-05 |
| 5.2 | Phần kỹ thuật: Q-EVAL-04 trên dev rủi ro cao. Tiêu chí gốc (20 câu E): chỉ trong lượt chính thức E-M6 (v2.1) | Q-EVAL-04, Q-EVAL-03 |
| 5.7 | Tìm không dấu chỉ test offline; 0 published | Q-TEST-02 sau Q-DB-01A và khi có dữ liệu |
| 5.9 | Cookie chỉ test tĩnh | Q-TEST-02 + Q-TEST-03 |
| 5.8 (PARTIAL) | `sql/12` chỉ chạy trên DB thử nghiệm | Q-DB-01A → `test:feedback-http` |
| 5.1 (DONE) | DONE theo tiêu chí gốc. Chưa có kiểm thử end-to-end với mô hình thật (không bắt buộc theo tiêu chí) | Kiểm bổ sung ở Q-LLM-01 |

### B.3. Ma trận chi tiết

**Ký hiệu:**
- "⟵ 16/12": trạng thái đã đổi so với kiểm toán 15/12.
- Phần **in đậm** trong cột Bằng chứng: ghi chú rà soát.
- Cột "Phụ trách" của CSV gốc trống, nên dùng **vai trò**: PO / Claude / Antigravity / Nhóm. Phân người cụ thể ở mục J.
- Hạn gốc và hạn đề xuất có trong CSV cập nhật.

| ID | Nội dung (nguyên văn CSV) | TC | Trạng thái 16/12 | Ưu tiên | Bằng chứng | Còn thiếu | Tiên quyết | Chịu trách nhiệm | TASK | Tiêu chí nghiệm thu |
|---|---|---|---|---|---|---|---|---|---|---|
| 1.1 | Xác nhận phạm vi, mục tiêu theo bản định hướng và đối chiếu Phụ lục 4 đã đăng ký | TC35 | **NEEDS_VERIFICATION** | P1 | bao-cao/ chỉ có "Phụ lục 4_đky đatn.docx" (bản Word), không có bản quét có chữ ký. | Bản PDF quét có chữ ký GVHD. | — | PO | — | Mở PDF, đối chiếu tên đề tài, GVHD và chữ ký khớp Phụ lục 4. |
| 1.2 | Lập checklist nghiệm thu TC01–TC36 để cả nhóm dùng chung (mỗi TC một dòng: minh chứng, người kiểm) | TC01–TC36 | **NOT_STARTED** | P1 | Không có checklist TC trong repo/bao-cao. | Toàn bộ. | — | Claude soạn khung, Nhóm điền | Q-DOC-01 | Đủ 36 dòng; mỗi dòng đã đạt có minh chứng mở được. |
| 2.1 | Chốt danh mục nguồn cho LEGAL, ADMIN, SCAM: tên, URL, ngày truy cập, cơ quan ban hành | TC01, TC02 | **PARTIAL** | P1 | data/ho_so_nguon_doi_chieu.json, source_review_candidates.json, public/official-reference-catalog.json (50 mục RSS); data/law_rag/seeds.csv chỉ có dòng tiêu đề (E07). | Bảng thống nhất 3 lĩnh vực có URL, ngày truy cập, cơ quan. | 4.24 | Nhóm | Q-DATA-01 | 100% dòng có URL mở được và ngày truy cập; không dòng nào ngoài tên miền chính thống (lọc cột tên miền). |
| 2.2 | Đọc các mục † trong danh mục tham khảo và đối chiếu bản gốc; bổ sung mục thiếu | TC35 | **NOT_STARTED** | P1 | Danh mục ở "Tài liệu tham khảo – … .docx"; chưa kiểm từng mục †. | Toàn bộ. | — | Nhóm | — | Mỗi mục có URL hoặc DOI mở được; thông tin khớp trang gốc. |
| 2.3 | Đọc Quyết định 03/QĐ-XHNV-TTPC-SHTT, hỏi GVHD kiểu trích dẫn và cách sắp ABC | TC35 | **NEEDS_VERIFICATION** | P1 | Ghi chú APA 7 nằm trong docx tham khảo (không mở chi tiết); câu hỏi sắp ABC tác giả Việt còn mở. | Câu trả lời của GVHD. | — | Nhóm | — | Còn câu hỏi mở về sắp ABC tác giả Việt: hỏi GVHD và ghi lại câu trả lời. |
| 3.1 | Rà soát đặc tả với luật hiện hành: thay NĐ 13/2023 bằng Luật 91/2025/QH15 và NĐ 356/2025; xem Luật AI | TC29 | **NOT_STARTED** | P1 | Đặc tả "Dac_Ta_Chi_Tiet_Do_An_GocDanSinh.docx" KHÔNG chứa "13/2023", "91/2025", "356/2025"; chỉ docx tham khảo chứa (E22). | Đánh giá lại tiền đề: đặc tả hiện không trích NĐ 13/2023, cần BỔ SUNG căn cứ bảo vệ dữ liệu cá nhân thay vì "thay thế". | — | Nhóm | — | Tìm lại 'NĐ 13/2023' không còn kết quả; số hiệu văn bản mới khớp văn bản gốc. ➕ Đặc tả có mục căn cứ BVDLCN với số hiệu khớp văn bản gốc. |
| 3.2 | Đọc arXiv 2609.18769 và 2605.23497, viết ghi chú: bài của nhóm khác gì | TC35 | **NOT_STARTED** | P1 | Không có ghi chú. | Toàn bộ. | — | Nhóm | — | GVHD xác nhận khoảng trống nghiên cứu hợp lý; mỗi nhận định có mục hoặc trang trong bài gốc. |
| 3.3 | Vẽ sơ đồ kiến trúc bốn lớp và luồng RAG năm bước | TC30 | **NOT_STARTED** | P1 | docs/ không có sơ đồ. | Toàn bộ. | D1, D2 (đã chốt) | Nhóm (Claude soạn khung) | Q-DOC-05 | Mỗi khối trong hình trỏ tới một tệp hoặc module có thật. |
| 3.4 | Chốt mô hình dữ liệu: ERD theo 6 nhóm bảng (52 bảng, 116 khóa ngoại), đối chiếu với script SQL thật | TC30 | **PARTIAL** | P1 | sql/01: 52 CREATE TABLE, 117 dòng REFERENCES; tên bảng duy nhất trên toàn sql/ = 60 (không phải 61: file 11 lặp lại bảng của 03/07/10); DB thật: 54 bảng, 118 FK (E04, E06). Đặc tả ghi 52/116. **Giải thích số: `sql/01` = 52 bảng/116 FK; DB thật 54/118 = 01 + 03 (2 bảng, 2 FK); thêm 07/10/11 → 60 tên bảng duy nhất.** | ERD; con số chuẩn. | Q-DB-01A | Antigravity + Nhóm | Q-DB-04 | Số bảng trong ERD bằng số đếm từ SQL; số khóa ngoại khớp truy vấn sys.foreign_keys. ➕ Số bảng/FK trong đặc tả = truy vấn sys.tables/sys.foreign_keys. |
| 3.5 | Chốt bốn trạng thái trả lời (có căn cứ, hỏi lại, từ chối có căn cứ, hướng dẫn an toàn) và điều kiện chuyển trạng thái | TC11, TC30 | **PARTIAL** | P1 | 6 trạng thái trong assistant.service.ts; feedback còn trạng thái INSUFFICIENT_EVIDENCE mà service không bao giờ sinh (E13). **Cập nhật 16/12: feedback nhận 8 trạng thái (Q-BE-03); trợ lý vẫn sinh 6 trạng thái, chưa tách INSUFFICIENT_EVIDENCE (chờ D4).** | Bảng ánh xạ + điều kiện chuyển. | D4 (đã chốt) | Antigravity + Nhóm | Q-BE-04 | Mỗi trạng thái có ít nhất một ca test trong các test-assistant*.cjs. |
| 3.6 | Chốt tham số truy xuất: độ dài đoạn, số đoạn lấy (k), trọng số BM25 và vector, ngưỡng thiếu căn cứ | TC15, TC30 | **NOT_STARTED** | P1 | Backend: lexical, limit 5 (assistant.service.ts:284). Python hybrid_search.py có RRF k=60, candidate-k 20 nhưng chưa có nghiên cứu tham số. | Toàn bộ. | Q-RAG-01; N10 (tập dev) | Antigravity | Q-RAG-06 | Bảng ghi Hit@5 từng tổ hợp; chọn tổ hợp cao nhất, bằng nhau thì chọn đơn giản hơn. |
| 3.7 | Định nghĩa 5 cấu hình thực nghiệm C0–C4 (khác nhau ở đâu) và nhãn đo cho từng chỉ số | TC15–TC19 | **PARTIAL** | P0 | data/eval100/README.md mô tả C0–C4; run_eval.cjs; 3 lần chạy 27/10 (E10). | Bảng cấu hình ↔ thành phần, nhãn chạy. | Đối chiếu bài báo/README eval100 (G.3); X3, X4 | Nhóm + Claude | Q-EVAL-02 | run_eval ghi đúng nhãn cấu hình mỗi lần chạy; hai người đọc bảng hiểu giống nhau. |
| 3.8 | Viết rubric chấm: đúng/một phần/sai, có căn cứ, dẫn nguồn đúng, xử lý đúng câu thiếu căn cứ | TC33 | **PARTIAL** | P0 | grading_template.csv 100 dòng, cột accuracy_0_2… trống. | Rubric diễn giải + ví dụ. | — | Nhóm | — | Hai người chấm thử 10 câu; chỗ lệch quá 1 mức thì sửa rubric (kappa thử ≥ 0,6 là ngưỡng đề xuất). |
| 3.9 | Quyết định cách báo cáo ngưỡng: kèm khoảng Wilson 95%, tăng số câu, hay nêu là mục tiêu; hỏi GVHD | TC15–TC19 | **NOT_STARTED** | P1 | — | Quyết định GVHD. | — | Nhóm (hỏi GVHD) | — | Quyết định được dùng nhất quán ở Chương 3 và 4. |
| 3.10 | Viết tài liệu phân tích yêu cầu: yêu cầu chức năng, phi chức năng, phạm vi, mục tiêu | TC29 | **PARTIAL** | P1 | "định hướng phát triển đồ án.docx" đã có yêu cầu chức năng/phi chức năng, phạm vi, mục tiêu, TC01–TC36. | Tài liệu riêng có mã yêu cầu ↔ TC. | — | Nhóm | Q-DOC-01 | Mỗi TC01–TC36 xuất hiện ở ít nhất một yêu cầu; GVHD duyệt. |
| 3.11 | Viết tài liệu thiết kế: kiến trúc, mô hình dữ liệu, quy trình RAG | TC30 | **NOT_STARTED** | P1 | — | Toàn bộ. | 3.3; Q-DB-04 | Nhóm (Claude soạn khung) | Q-DOC-05 | Mỗi thành phần nêu có tệp thật trong repo (tìm tên tệp). |
| 3.12 | Viết nháp Chương 1: cơ sở lý luận và tình hình nghiên cứu (dùng bảng Chương 1 ở tab tham khảo) | TC35 | **NOT_STARTED** | P1 | — | Toàn bộ. | 2.2 | Nhóm | — | Mỗi trích dẫn có trong danh mục; tự rà tỷ lệ trùng (7.9). |
| 3.13 | Lập kế hoạch thử nghiệm người dùng: chọn 5–8 người nhiều nhóm tuổi, lấy phiếu đồng ý | TC23 | **NEEDS_VERIFICATION** | P1 | Kịch bản/phiếu SUS nằm ở tab Google Sheet, không có trong repo. | Danh sách người tham gia. | — | Nhóm | — | Đủ ≥ 5 người, có phiếu đồng ý; bảng kết quả không chứa tên thật. |
| 4.1 | Thu thập văn bản LEGAL từ nguồn chính thống (Công báo, vbpl.vn): tải bản gốc, ghi URL | TC01, TC02 | **PARTIAL** | P1 | 9 PDF trong data/law_rag/raw; seeds.csv rỗng; 0/9 có source_url (E07). | seeds.csv, URL nguồn. | 4.24; Q-DATA-05 | Nhóm + Antigravity | Q-DATA-01 | Chạy collect: số dòng OK bằng số dòng seeds hợp lệ; dòng FAILED được xử lý hoặc loại. |
| 4.2 | Thu thập thủ tục ADMIN khu vực TP.HCM từ Cổng Dịch vụ công quốc gia và CSDL thủ tục hành chính | TC01, TC02 | **PARTIAL** | P1 | public/verified-procedures.json; sql/Cap_Nhat_Du_Lieu_Thu_Tuc_That_Nghiep_2026.sql; DB chỉ có 1 knowledge_item ADMIN ở trạng thái draft (E04). | Bảng thủ tục TP.HCM; nạp DB. | Q-DB-01A; Q-DATA-07 | Nhóm | Q-DATA-07 | Mỗi thủ tục khớp nguyên văn trang gốc ở 5 trường; mẫu 5 thủ tục được người thứ hai kiểm, không sai trường nào. |
| 4.3 | Thu thập nội dung SCAM từ nguồn chính thống (Bộ Công an, Công điện 29/CĐ-TTg, cẩm nang), ghi quy tắc không gán nhãn cá nhân | TC01, TC02 | **PARTIAL** | P1 | public/scam-official-references.json (items); không thấy số điện thoại; có 4 chuỗi số 10 chữ số (nhiều khả năng là ID trong URL bài báo – cần kiểm). | Bảng SCAM đầy đủ. | — | Nhóm | — | test:offline (test-scam-*) PASS; tìm số điện thoại và số tài khoản trong JSON: 0 kết quả. |
| 4.4 | Trích xuất PDF thành văn bản, chia đoạn, tạo chunks.jsonl (tools/law_rag) | TC08 | **PARTIAL** | P1 | chunks.jsonl 389 đoạn nhưng chỉ từ 8/9 tài liệu: Luật Việc làm 74/2025/QH15 có intake_status=requires_ocr và 0 đoạn (E07). Ghi chú CSV "389 đoạn từ 9 tài liệu" không chính xác. | OCR/bản văn bản cho Luật Việc làm; kiểm mẫu. | Q-DATA-08 | Antigravity + Nhóm | Q-DATA-08 | Số đoạn khớp lệnh đếm dòng; mẫu 30 đoạn đúng nội dung và không cắt giữa câu (xem 4.33). |
| 4.5 | Gán siêu dữ liệu bắt buộc cho từng tài liệu: nguồn, phiên bản, hiệu lực, phạm vi, lĩnh vực, địa phương | TC03 | **NOT_STARTED** | P0 | 9/9 tài liệu trống doc_number, effective_from, url, source_url (E07). | Toàn bộ. | 4.24; Q-DATA-02 | Nhóm + Antigravity | Q-DATA-02 | Script báo 0 tài liệu thiếu trường; mẫu 5 tài liệu so với trang gốc khớp. |
| 4.6 | Đối chiếu hiệu lực và phạm vi áp dụng của từng văn bản với nguồn chính thống | TC05 | **NOT_STARTED** | P0 | 389/389 đoạn verified=false. | Toàn bộ. | 4.5 | Nhóm | — | 100% văn bản dùng hỏi đáp có phiếu; mẫu 3 phiếu kiểm lại bởi người khác khớp. |
| 4.7 | Tính SHA-256 cho tệp nguồn, nạp file_asset và source_snapshot | TC02 | **PARTIAL** | P0 | DB: source_snapshot = 8; 9 PDF law_rag chưa nạp. | Nạp law_rag vào file_asset/source_snapshot. | Q-DB-01A; Q-DATA-02; Q-DATA-07 | Antigravity | Q-DATA-07 | Tính lại băm từ tệp khớp 100% với SQL; chạy --apply lần hai không tạo bản ghi trùng. |
| 4.8 | Chạy kiểm duyệt ba vai trò cho 100% tài liệu dùng hỏi đáp (tác giả, người duyệt, người công bố là ba người khác nhau) | TC04 | **BLOCKED** | P0 | Mã workflow.service.ts cấm tự duyệt/tự công bố; DB: moderation_event = 0, KHÔNG có tài khoản publisher/admin (publisher 0, admin 0) (E04). | Tài khoản publisher; tài liệu đủ metadata (4.5/4.6). | Q-DATA-06A; Q-DATA-07; 4.5; 4.6 | Nhóm (3 người khác nhau) | — | Văn bản đã công bố có author, reviewer, publisher là ba người khác nhau; thử tự duyệt bị chặn. |
| 4.9 | Lập chỉ mục ChromaDB bằng mô hình nhúng đa ngôn ngữ đang dùng; chỉ đổi mô hình nếu Hit@5 sơ bộ không đạt | TC08 | **PARTIAL** | P0 | Chroma cục bộ có 389 embeddings (E08) nhưng thư mục bị .gitignore; không nối backend; chứa cả đoạn chưa duyệt. | Tái lập được; chỉ đoạn đã duyệt. | 4.8; Q-RAG-04; Q-RAG-05 | Antigravity | Q-RAG-05 | count() của collection bằng số dòng chunk đã duyệt; 10 câu thử trả đoạn đúng chủ đề (đo chính thức ở 4.13). |
| 4.10 | Cài truy xuất lai: BM25 và vector, hợp nhất kết quả | TC08, TC15 | **PARTIAL** | P1 | bm25_search.py, hybrid_search.py, eval_hit5.py tồn tại; rank-bm25 0.2.2 và underthesea 9.5.0 có trong .venv nhưng không có trong requirements-rag.txt (E09); 0 test cho các script này. **Cập nhật 16/12: requirements đủ gói (Q-RAG-02), 32 unittest (Q-RAG-03/Q-FIX-01b), lọc verified mặc định. Chưa thử tiêu chí BM25/vector trên dữ liệu đã duyệt.** | Requirements, test, lọc verified. | Q-RAG-05 | Antigravity | Q-RAG-01 | Câu chứa từ khóa hiếm (số hiệu văn bản) trả đúng đoạn nhờ BM25; câu diễn đạt khác trả đúng nhờ vector. |
| 4.11 | Lọc theo lĩnh vực, địa phương và hiệu lực khi truy xuất | TC05, TC08 | **PARTIAL** | P1 | Đường SQL ĐÃ lọc hiệu lực (effective_from/effective_to/withdrawn_at trong PUBLIC_VISIBILITY, E17) và lọc domain. Chưa lọc tỉnh/thành; đường Python/Chroma chưa lọc hiệu lực. Ghi chú CSV "chưa thấy lọc theo hiệu lực" chỉ đúng với Python. | Lọc địa phương; lọc hiệu lực ở nhánh vector. | Q-RAG-05 | Antigravity | Q-RAG-05 | 3 ca (domain, địa phương, hiệu lực) PASS; truy vấn liên quan văn bản retired trả 0 đoạn của văn bản đó. |
| 4.12 | Thẩm định và điền đáp án tham chiếu cho 100 câu đã soạn: gold_answer, gold_source_ids, nhãn câu thiếu căn cứ (data/eval100) | TC33 | **NOT_STARTED** | P0 | gold_answer, gold_source_ids trống 100/100 (E10). | Toàn bộ. | 4.8 (nguồn đã duyệt để làm gold); Q-EVAL-02 | Nhóm | Q-EVAL-02 (script kiểm) | 0 ô gold rỗng ở nhóm A–C; mọi gold_source_id tồn tại trong chunks.jsonl (script kiểm). |
| 4.13 | Đo Hit@5 sơ bộ trên 20 câu, chỉnh tham số (chỉ dùng câu tách khỏi tập đánh giá cuối) | TC15 | **NOT_STARTED** | P0 | Có eval_hit5.py (Hit@5, MRR) nhưng chưa có gold. | Chạy chính thức. | Q-RAG-01; N10; 4.12 (gold tập dev) | Antigravity + Nhóm | Q-RAG-06 | Hit@5 = số câu có gold trong top 5 / 20, ghi kèm khoảng Wilson. |
| 4.14 | Đo thời gian tìm kiếm: trung vị, phân vị 95, ghi cấu hình máy | TC21 | **NOT_STARTED** | P1 | Trung vị 12 ms ở lần chạy 27/10 (E10) không đại diện. | Toàn bộ. | Q-RAG-01 | Antigravity | Q-TEST-06 | Trung vị tìm kiếm ≤ 3 giây (TC21); chạy 3 lần và ghi cả ba kết quả. |
| 4.15 | Kiểm thử quản trị: thêm, sửa, ngừng khai thác một tài liệu | TC06 | **PARTIAL** | P1 | Có tạo/sửa/gửi/duyệt/công bố; KHÔNG có API/giao diện ngừng khai thác (withdraw/retire) dù DB có usp_withdraw_knowledge_version (E12). | Chức năng ngừng khai thác (TC06). | Q-BE-02; Q-DB-01A; ≥1 bản published | Antigravity | Q-BE-02 | Sau 'retired', văn bản không còn ở tìm kiếm và trợ lý; nhật ký ghi đủ. ➕ Sau withdraw, /api/search và /api/assistant/ask không còn trả văn bản. |
| 4.16 | Viết nháp Chương 2 (phân tích yêu cầu, thiết kế) dựa trên tài liệu giai đoạn 3 | TC35 | **NOT_STARTED** | P1 | — | Toàn bộ. | 3.10; 3.11 | Nhóm | — | GVHD đọc: mọi hình, bảng được nhắc đến có thật. |
| 5.1 | Hỏi đáp RAG: kiểm tra độ dài đầu vào, che email và chuỗi số bí mật trước khi gửi mô hình | TC09, TC24 | **DONE** | — | redactSecrets() che email, SĐT VN, chuỗi 12–19 số (gồm CCCD 12 số), OTP; test:offline 34/34 PASS chạy lại 15/12 (E01). **Rà soát 16/12: giữ DONE vì tiêu chí gốc kiểm 'nội dung gửi mô hình', kiểm được bằng mock: `test-assistant-ai-mock.cjs` khẳng định body gửi mô hình không chứa email; `redactSecrets` có test cho số thẻ/CCCD/OTP. Tiêu chí KHÔNG yêu cầu mô hình thật. Kiểm thêm end-to-end ở Q-LLM-01.** | Kiểm end-to-end với mô hình thật (5.19). | — | Antigravity | Q-LLM-01 (kiểm thêm end-to-end) | test:offline PASS; nhập email, số thẻ, OTP thử: không còn trong nội dung gửi mô hình. |
| 5.2 | Phân loại khẩn cấp (OTP, ví bị trừ tiền, giả danh cơ quan) trả SAFETY_GUIDANCE ngay | TC11 | **NEEDS_VERIFICATION** ⟵ 16/12 | P1 | assistant.triage.ts; test-otp-context, test-financial-emergency PASS trong test:offline (E01). Lần chạy 20 câu E duy nhất (27/10, mã cũ): 4/20 ra SAFETY_GUIDANCE (E10). | Tiêu chí gốc yêu cầu chạy 20 câu nhóm E và ghi kết quả trên mã hiện tại — chưa làm. Hạ từ DONE (rà soát 16/12, yêu cầu 36 của PO). | — | Antigravity | Q-EVAL-04 (chạy 20 câu E) | Chạy 20 câu nhóm E: ghi số câu ra SAFETY_GUIDANCE; lần 27/10 cả 100 câu mới có 5 câu loại này, nên cần xem các câu E còn lại ra trạng thái nào. |
| 5.3 | Sinh câu trả lời kèm citationIds; từ chối nếu mã trích dẫn không tồn tại | TC10, TC20 | **PARTIAL** | P1 | parseModelAnswer loại citationId không tồn tại (assistant.logic.ts:172–191). 0 câu AI_GENERATED trong mọi lần chạy (E10). Rủi ro: câu trả lời có thể chỉ trích nguồn tham khảo chưa duyệt khi trộn với nguồn đã duyệt (E19). | Chạy thật; kiểm nguồn được trích phải là nguồn đã duyệt. | Q-BE-05; Q-LLM-01 | Antigravity | Q-BE-05 | Chạy 20 câu: mọi câu AI_GENERATED có ít nhất một citationId hợp lệ (TC20 = 100%). |
| 5.4 | Hoàn thiện trạng thái hỏi lại và từ chối do thiếu căn cứ | TC11, TC19 | **PARTIAL** | P1 | NEEDS_CLARIFICATION, OUT_OF_SCOPE có; thiếu căn cứ bị gộp vào RETRIEVAL_ONLY. | Trạng thái riêng. | Q-BE-04 | Antigravity | Q-BE-04 | Thử sơ bộ 20 câu nhóm D: ghi số câu từ chối đúng; chỉ số chính thức (≥ 90%, TC19) đo ở 6.3. |
| 5.5 | Giao diện hiện trích dẫn, trạng thái hiệu lực, nhãn tài liệu chưa kiểm duyệt | TC10, TC28 | **PARTIAL** | P1 | tro-ly-ai.html → gds-chat.js; chưa có ảnh chụp; chunk chưa mang điều/khoản (4.34). | Nhãn hiệu lực, điều khoản, nhãn chưa kiểm duyệt. | Q-RAG-04; Q-BE-04 | Antigravity | Q-FE-02 | 5 câu thử: mỗi câu trả lời hiện ít nhất một nguồn bấm mở được; văn bản chưa duyệt có nhãn. |
| 5.6 | Giao diện nêu phạm vi thông tin và giới hạn hỗ trợ của hệ thống | TC28 | **PARTIAL** | P1 | Có disclaimer trong phản hồi API và trang điều khoản/chính sách. | Khung phạm vi trên giao diện trợ lý. | — | Antigravity | Q-FE-02 | Người thử (5.15): ít nhất 4/5 người nói lại đúng hệ thống không làm gì. |
| 5.7 | Hoàn thiện trang 3 lĩnh vực và trang tìm kiếm, tìm không dấu và liên kết chéo | TC08, TC23 | **NEEDS_VERIFICATION** | P1 | fold() bỏ dấu (search.logic.ts); test-search, verify-frontend PASS (tĩnh/offline). DB thật: 0 nội dung published và thiếu bảng knowledge_item_link (E04, E05) → chưa thể chứng minh trên dữ liệu thật. | Kiểm với DB đã có dữ liệu. | Q-DB-01A; dữ liệu published | Antigravity | Q-TEST-02 | Tìm 'cu tru', 'ho tich' ra đúng trang. |
| 5.8 | Phản hồi câu trả lời: biên nhận HMAC-SHA256, chống gửi trùng, không lưu câu hỏi thô và IP | TC24 | **PARTIAL** | P1 | HMAC + chống trùng có trong feedback.service.ts; NHƯNG DB thiếu bảng assistant_feedback (POST sẽ lỗi 500) (E05); 3 trạng thái bị ép thành INSUFFICIENT_EVIDENCE (E13); public/phan-hoi.html gọi /api/feedback và /api/feedback/track không tồn tại (E11). **Cập nhật 16/12: Q-BE-03 sửa ánh xạ (8 trạng thái, giá trị lạ → `UNKNOWN`); Q-DB-02 `sql/12` đạt 15/15 kịch bản trên DB thử. DB thật vẫn thiếu `assistant_feedback` (chờ Q-DB-01A); `phan-hoi.html` chờ D7.** | Bảng DB; sửa ánh xạ trạng thái; xử lý trang phan-hoi. | Q-DB-01A; Q-FE-01 | PO + Antigravity | Q-DB-01A, Q-FE-01 | Gửi trùng bị chặn; không có câu hỏi thô và IP trong bảng phản hồi. |
| 5.9 | Đăng ký, đăng nhập: băm scrypt, cookie HttpOnly và SameSite=Strict | TC12, TC24 | **NEEDS_VERIFICATION** | P1 | Mã: scrypt N=16384, cookie httpOnly + sameSite=strict + secure khi production (auth.controller.ts, auth.service.ts). Chỉ có test tĩnh; test:auth-http chưa chạy. | Bằng chứng chạy thật. | Q-DB-01A | Antigravity | Q-TEST-02 | Cookie có HttpOnly và SameSite=Strict (xem ở trình duyệt); mật khẩu lưu dạng băm scrypt. |
| 5.10 | Kiểm thử truy cập trái quyền vào trang quản trị cho từng vai trò, cấm tự duyệt và tự công bố | TC12, TC25 | **PARTIAL** | P1 | AdminGuard cho mọi vai trò staff vào tất cả GET /api/admin/* (E30); phân quyền chi tiết ở service. Không có tài khoản publisher/admin để thử. | Bảng vai trò × chức năng; chạy HTTP. | Q-DATA-06A | Antigravity | Q-TEST-02 | Mọi ca trái quyền trả 401 hoặc 403; author không tự duyệt, reviewer không tự công bố. |
| 5.11 | Rà soát mật khẩu, API key, cấu hình bí mật không nằm trong mã nguồn hay giao diện | TC24 | **DONE** ⟵ 16/12 | — | E16 (lịch sử Git 15/12: 0 khóa/mật khẩu) + Q-SEC-02 `14278b6` (từ chối DEV_PREVIEW_KEY mẫu, có test offline) + quét diff `dbe7f94..b234d96` ngày 16/12: 0 khóa/mật khẩu. | Quét lại trước đóng băng (5.17). Lưu ý: repo công khai có email cá nhân và đường dẫn máy — không phải bí mật, xử lý ở Q-GOV-02. | — | Claude | Q-REL-01 (quét lại) | Tìm khóa hoặc mật khẩu: 0 kết quả trong mã và lịch sử commit. |
| 5.12 | Cài từ đầu trên máy sạch và chạy đủ Frontend, Backend, SQL Server, mô-đun RAG | TC07, TC13 | **PARTIAL** | P1 | Có setup.cjs, Dockerfile (node 20), render.yaml, pages.yml; README/docs hướng dẫn .venv-law trong khi repo dùng .venv (E21). | Biên bản cài máy sạch. | Q-DOC-06 | Nhóm + Antigravity | Q-TEST-05 | Người không viết mã cài được theo tài liệu; mọi lệnh trong README chạy. |
| 5.13 | Chạy bộ kiểm thử tự động theo ma trận (test:offline, các test:*-http) và sửa lỗi | TC14, TC26 | **PARTIAL** | P1 | test:offline 34/34 PASS, tsc --noEmit OK, python unittest 4/4 OK (E01–E03); các test:*-http chưa chạy. **Cập nhật 16/12: offline 35/35, tsc exit 0, Law RAG 32, Evaluation 8 (log `q-fix-01b_*`). Test HTTP chưa chạy.** | HTTP tests. | Q-DB-01A | Antigravity | Q-TEST-02 | Mọi test PASS; không còn lỗi làm hỏng chức năng bắt buộc. |
| 5.14 | Viết tài liệu cài đặt, cấu hình, vận hành và mô tả thành phần | TC27, TC36 | **PARTIAL** | P1 | docs/ có 15 tệp; README có 2 liên kết hỏng (E21). **Cập nhật 16/12: Q-DOC-02 thêm thứ tự chạy SQL; Q-FIX-01b mô tả mã thoát RAG. Còn thiếu mục vận hành.** | Mục vận hành, sửa liên kết. | Q-RAG-01 | Antigravity | Q-DOC-06 | Người mới làm theo hướng dẫn nạp một văn bản từ đầu đến khi truy hồi được. |
| 5.15 | Chạy thử nghiệm người dùng 5–8 người theo kịch bản, thu SUS | TC23 | **NOT_STARTED** | P1 | — | Toàn bộ. | 3.13; M4 | Nhóm | — | Điểm SUS từng người và trung bình; tỉ lệ hoàn thành 5 nhiệm vụ; báo cáo ghi rõ n nhỏ. |
| 5.16 | Viết nháp Chương 3 (dữ liệu, triển khai) | TC35 | **NOT_STARTED** | P1 | — | Toàn bộ. | 4.40 | Nhóm | — | Số liệu trong chương khớp truy vấn SQL hoặc JSON. |
| 5.17 | Đóng băng phiên bản mã nguồn và kho tri thức trước thực nghiệm (gắn nhãn, ghi SHA-256) | TC31, TC36 | **NOT_STARTED** | P0 | — | Toàn bộ. | Q-LLM-01; Q-RAG-06; gold xác minh (N10/4.12) | PO + Antigravity | Q-REL-01 | Tính lại băm khớp bảng trong báo cáo. |
| 6.1 | Chạy 100 câu với 5 cấu hình C0–C4 (run_eval), lưu kết quả thô | TC15–TC19 | **BLOCKED** | P0 | run_eval.cjs có; nhưng chưa có gold (4.12), chưa có câu AI_GENERATED (5.19), chưa đóng băng (5.17). | Điều kiện tiên quyết. | 5.17 (Q-REL-01); 4.12; 3.8; Q-EVAL-02 | Antigravity | Q-EVAL-03 | Mỗi cấu hình đủ 100 dòng, HTTP 200 từ 99 dòng trở lên; lỗi chạy lại. |
| 6.2 | Chấm điểm câu trả lời theo rubric bởi hai người độc lập, tính Cohen kappa | TC16 | **NOT_STARTED** | P0 | grading_template.csv trống. | Toàn bộ. | 6.1; 3.8; N11 | Nhóm (2 người độc lập) | — | Báo cáo kappa; nếu dưới 0,6 xem lại rubric (ngưỡng đề xuất). |
| 6.3 | Tính Hit@5, Accuracy, Groundedness, Citation Accuracy, Abstention kèm khoảng Wilson 95% | TC15–TC19 | **NOT_STARTED** | P0 | Chưa có script tổng hợp (xem 5.20). | Toàn bộ. | 6.2 | Antigravity | Q-EVAL-03 | Chạy lại script cho cùng số liệu; tổng hợp khớp bảng tính tay 5 câu. |
| 6.4 | Đo thời gian trung vị: tìm kiếm (≤3 giây) và hỏi đáp RAG (≤20 giây) | TC21, TC22 | **NOT_STARTED** | P1 | — | Toàn bộ. | 6.1 | Antigravity | Q-TEST-06 | Trung vị tìm kiếm ≤ 3 giây (TC21); hỏi đáp RAG ≤ 20 giây (TC22). |
| 6.5 | Kiểm thử chức năng 100% ca bắt buộc theo ma trận kiểm thử | TC14 | **NOT_STARTED** | P1 | — | Toàn bộ. | 5.22 | Antigravity | Q-TEST-02 | 100% ca bắt buộc PASS (TC14). |
| 6.6 | Phân tích lỗi: phân loại các câu sai theo nguyên nhân (truy xuất, sinh, dữ liệu, rubric) | TC34 | **NOT_STARTED** | P1 | — | Toàn bộ. | 6.2 | Nhóm | — | Tổng số câu sai bằng tổng các nguyên nhân. |
| 6.7 | Viết báo cáo kiểm thử: kịch bản, kết quả thực tế, lỗi phát hiện, hạn chế | TC34 | **NOT_STARTED** | P1 | — | Toàn bộ. | 6.1–6.6 | Nhóm + Claude | — | Mọi số có nguồn là tệp kết quả. |
| 6.8 | Đối chiếu TC01–TC36: đạt hay chưa, kèm minh chứng | TC01–TC36 | **NOT_STARTED** | P1 | — | Toàn bộ. | 1.2; 6.7 | Nhóm + Claude | Q-DOC-01 | Mỗi dòng đạt có minh chứng mở được. |
| 7.1 | Viết Chương 4: kết quả và phân tích | TC35 | **NOT_STARTED** | P0 | — | Toàn bộ. | 6.3; 6.6 | Nhóm | — | Mọi số trong chương có nguồn là tệp kết quả; Wilson ghi kèm. |
| 7.2 | Viết kết luận, hạn chế, hướng phát triển | TC35 | **NOT_STARTED** | P1 | — | Toàn bộ. | 7.1 | Nhóm | — | Mỗi mục tiêu ở Chương 1 có một câu trả lời ở kết luận. |
| 7.3 | Sửa Chương 1–3 cho khớp với kết quả thực tế | TC35 | **NOT_STARTED** | P1 | — | Toàn bộ. | 7.1 | Nhóm | — | Tìm các con số chính trong chương, so với bảng nguồn: 0 chênh lệch. |
| 7.4 | Viết mở đầu, tóm tắt, mục lục, danh mục bảng và hình | TC35 | **NOT_STARTED** | P1 | — | Toàn bộ. | 7.1–7.3 | Nhóm | — | Cập nhật trường trong Word; số trang khớp. |
| 7.5 | Lập danh mục tài liệu tham khảo theo APA 7 (phụ lục QĐ 03): sắp ABC theo họ tác giả đầu, tác giả Việt ghi đủ họ tên, văn bản pháp luật theo mẫu mục 12 | TC35 | **NOT_STARTED** | P1 | — | Toàn bộ. | 2.2 | Nhóm | — | Mỗi mục đủ thành phần APA; sắp ABC đúng; khớp hai chiều với trích dẫn (8.3). |
| 7.6 | Viết Lời cam đoan, nêu công cụ AI đã dùng và mục đích | TC35 | **NOT_STARTED** | P1 | — | Toàn bộ. | — | Nhóm | — | GVHD xác nhận danh sách đầy đủ. |
| 7.7 | Gửi bản nháp cho GVHD đọc | TC35 | **NOT_STARTED** | P0 | — | Toàn bộ. | 7.1–7.6 | Nhóm | — | GVHD xác nhận đã nhận; ghi ngày. |
| 8.1 | Sửa theo góp ý của GVHD | TC35 | **NOT_STARTED** | P1 | — | Toàn bộ. | 7.7 | Nhóm | — | Mọi góp ý có trạng thái xử lý. |
| 8.2 | Định dạng theo Phụ lục 8: Times New Roman 13, giãn dòng 1,2–1,3, phần chính 50–70 trang | TC35 | **NOT_STARTED** | P1 | — | Toàn bộ. | 8.1 | Nhóm | — | Đối chiếu từng yêu cầu Phụ lục 8; số trang phần chính nằm trong 50–70. |
| 8.3 | Kiểm tra trích dẫn trong bài khớp hai chiều với danh mục tham khảo | TC35 | **NOT_STARTED** | P1 | — | Toàn bộ. | 7.5 | Nhóm | — | Không thiếu, không thừa mục. |
| 8.4 | Xuất bản Word và PDF, mở lại kiểm tra | TC35 | **NOT_STARTED** | P1 | — | Toàn bộ. | 8.2 | Nhóm | — | Mở được trên máy khác; số trang giống nhau. |
| 8.5 | Đóng gói mã nguồn, tài liệu hướng dẫn, kho tri thức và bộ 100 câu | TC31, TC32, TC33, TC36 | **NOT_STARTED** | P1 | — | Toàn bộ. | 5.17; P-01…P-08 | Nhóm + Antigravity | Q-REL-02 | Người ngoài tái lập theo README được các bước chính. |
| 8.6 | Nộp bản cuối, GVHD ký xác nhận | TC35 | **NOT_STARTED** | P0 | — | Toàn bộ. | 8.1–8.5 | Nhóm | — | Có chữ ký hoặc xác nhận ngày nộp. |
| 4.17 | Nối chỉ mục vector (Chroma, MiniLM) vào backend; hiện search.py chạy riêng, trợ lý chỉ dùng tìm kiếm từ khóa | TC08, TC15 | **NOT_STARTED** | P0 | src/ không gọi Chroma; truy hồi là lexical (E20). | Toàn bộ. | Q-RAG-05 | Antigravity | Q-RAG-01 | Câu mẫu trả cùng top 5 như search.py; khi tắt vector hệ thống vẫn chạy bằng từ khóa. |
| 4.18 | Thêm nhánh BM25 chuẩn và hợp nhất với vector bằng RRF; ghi rõ là cấu hình C2 | TC15 | **PARTIAL** | P1 | hybrid_search.py (BM25 + Chroma, RRF k=60) chỉ ở Python; chưa có trong backend. | Tích hợp backend, cấu hình C2. | Q-RAG-01 | Antigravity | Q-RAG-01 | Trên 20 câu dev, Hit@5 của hybrid so với từng nhánh riêng; ghi kết quả thật dù không cao hơn. |
| 4.19 | Điền doc_number, effective_from, source_url cho 9 tài liệu law_rag rồi đưa vào kiểm duyệt SQL | TC03, TC05 | **NOT_STARTED** | P0 | 9/9 thiếu trường (E07). | Toàn bộ. | 4.24 | Nhóm | Q-DATA-02 | Script kiểm 4.5 báo 0 thiếu cho 9 tài liệu. |
| 4.20 | Lập bảng phủ: mỗi câu trong 100 câu ứng với tài liệu đã duyệt trả lời được; bổ sung tài liệu cho câu còn trống | TC01, TC17 | **NOT_STARTED** | P1 | Lần chạy 27/10: 76/100 RETRIEVAL_ONLY, 0 AI_GENERATED (E10). | Toàn bộ. | 4.12; Q-DATA-03 | Nhóm + Antigravity | Q-DATA-03 | Tỉ lệ câu có ít nhất một đoạn đáp án; mục tiêu 100% với nhóm A–C; ghi số câu bị loại. |
| 4.21 | Nhờ ít nhất 2 người ngoài nhóm thẩm định và bổ sung câu hỏi cho bộ 100 câu | TC33 | **NOT_STARTED** | P0 | reviewer_1, reviewer_2 trống 100/100 (E10). | Toàn bộ. | — | Nhóm | — | Hai cột reviewer đầy đủ; câu bị phản đối đã xử lý. |
| 5.18 | Tách trạng thái 'từ chối do thiếu căn cứ' khỏi RETRIEVAL_ONLY; ánh xạ 6 trạng thái hiện có về 4 trạng thái của bài báo | TC11, TC19 | **NOT_STARTED** | P1 | RETRIEVAL_ONLY dùng cho cả "có tài liệu" và "không đủ căn cứ" (assistant.service.ts:304–330). | Toàn bộ. | D4 | Antigravity | Q-BE-04 | Mỗi câu trong 100 câu ra đúng một nhãn trong 4 nhãn của bài báo hoặc nhãn lỗi hệ thống; test PASS. |
| 5.19 | Bật mô hình (Ollama) và chạy thử 20 câu: có AI_GENERATED không, citationIds có hợp lệ không | TC09, TC10, TC17 | **NOT_STARTED** | P0 | Lần chạy 27/10: 0 AI_GENERATED; lần 15:25 HTTP 0 cho 100/100 (E10). | Toàn bộ. | D5; Q-BE-04; Q-BE-05; Q-RAG-01 | PO + Antigravity | Q-LLM-01 | Có ít nhất một câu AI_GENERATED; citationIds hợp lệ 100% trên các câu đó; ghi tên mô hình. |
| 5.20 | Viết script tính Hit@5, Accuracy, Groundedness, Citation Accuracy, Abstention, khoảng Wilson 95% và Cohen kappa từ kết quả chạy và phiếu chấm | TC15–TC19 | **PARTIAL** ⟵ 16/12 v2.1 | P1 | Q-EVAL-01 `eda6981`: `tools/eval/metrics.py` (Accuracy, Groundedness, Citation Accuracy, Abstention, Wilson, kappa); 8 test PASS gồm `wilson(85,100)` và kappa tính tay (log `q-fix-01b_unittest-eval.log`). | Kiểm tay đủ chỉ số trên mẫu 10 câu; sửa C19 (citation mức câu); bổ sung chỉ số G.4 | Q-BE-04 | Antigravity | Q-EVAL-02 | Dữ liệu mẫu 10 câu: số của script bằng tính tay; Wilson 85/100 = 76,7–90,7%. |
| 5.21 | Sửa README: hai liên kết tới tệp không có trong docs/ (BAO_CAO_CHUAN_HOA_DU_AN.md, CAP_NHAT_GIAI_DOAN_1_TIEP_NHAN_TAI_LIEU.md); thêm tệp hoặc bỏ liên kết | TC27 | **DONE** ⟵ 16/12 | — | Q-DOC-02 `7d3e38a`: hai liên kết hỏng đã xử lý; kiểm liên kết README trong REVIEW_DOT1. | — | — | Antigravity | — | Mở từng liên kết trong README: không còn 404. |
| 5.22 | Chạy các test:*-http với SQL Server thật (auth, knowledge, search, assistant, feedback, source) và lưu kết quả | TC13, TC14, TC25 | **BLOCKED** | P0 | DB thật thiếu 6 bảng (assistant_feedback, knowledge_item_link, knowledge_source_candidate, official_feed_entry, official_feed_snapshot, site_feedback) và không có nội dung published (E04, E05) → test HTTP feedback/source/search sẽ không đại diện. | Áp script 07/10/11 (cần phê duyệt + sao lưu). | Q-DB-01A; Q-DATA-06A | PO + Antigravity | Q-TEST-02 | Tất cả PASS hoặc có ghi chú lỗi và cách xử lý. |
| 5.23 | Chọn cách trình diễn bản chạy thử (máy cục bộ, Render, hay GitHub Pages) và ghi vào tài liệu cài đặt | TC07, TC32 | **NOT_STARTED** | P1 | render.yaml cần SQL Server bên ngoài (SQL auth); Pages chỉ tĩnh; rate limit theo IP socket sẽ dùng chung một IP proxy trên Render (E14, E27). | Toàn bộ. | D6 (đã chốt) | PO (D6) + Nhóm | Q-DOC-06 | Làm theo mục đó chạy được bản demo từ đầu. |
| 7.8 | Kiểm tra trùng lặp bằng Hệ thống của trường qua tài khoản được cấp; gửi bản cho Thư viện kiểm tra và xác nhận trước khi bảo vệ | TC35 | **NOT_STARTED** | P1 | — | Toàn bộ. | 7.7 | Nhóm | — | Tỉ lệ trùng ghi trong báo cáo; xác nhận của Thư viện trước ngày bảo vệ. |
| 7.9 | Rà tỷ lệ trích dẫn và tự đạo văn: nêu bài báo KM-RAG của nhóm trong danh mục; phần dùng lại từ công trình đã công bố không quá 30%; phần trích từ tác phẩm người khác không quá 25% | TC35 | **NOT_STARTED** | P1 | — | Toàn bộ. | 7.7 | Nhóm | — | Tỉ lệ dùng lại từ công trình đã công bố của nhóm không quá 30%; trích từ nguồn khác không quá 25%. |
| 8.7 | Nộp bản khóa luận cuối cùng (giấy và PDF) cho Thư viện sau khi bảo vệ và chỉnh sửa theo hội đồng | TC35 | **NOT_STARTED** | P1 | — | Toàn bộ. | Ngày bảo vệ (chưa có) | Nhóm | — | Có biên nhận; hỏi khoa ngày bảo vệ để điền hạn. |
| 4.22 | Vẽ sơ đồ luồng nạp dữ liệu từ nguồn đến chỉ mục và lập bảng 'công cụ nào làm bước nào' | TC01, TC27 | **NOT_STARTED** | P2 | Công cụ có thật trong tools/source, tools/bulk, tools/library, tools/law_rag. | Sơ đồ + bảng. | — | Claude / Antigravity | Q-DOC-03 | Mỗi lệnh trong bảng chạy được ở chế độ xem trước (preview hoặc audit) không lỗi; mỗi khối trong hình có công cụ tương ứng. |
| 4.23 | Ánh xạ 10 chủ đề của bộ 100 câu với taxonomy của pipeline (LEGAL, ADMIN) và thêm chủ đề còn thiếu | TC01, TC03 | **NOT_STARTED** | P1 | questions_100: 10 chủ đề × 6 câu + 20 an toàn + 20 ngoài phạm vi (E10). | Bảng ánh xạ, sửa taxonomy. | — | Nhóm + Antigravity | Q-DATA-04 | Script: mọi giá trị knowledge_domain trong 100 câu có đúng một chủ đề tương ứng; seeds.csv thử với chủ đề mới không bị 'SKIP: invalid taxonomy'. |
| 4.24 | Mở từng PDF trong data/law_rag/raw, xác định số hiệu, loại văn bản và chủ đề; loại văn bản ngoài 10 chủ đề khỏi chỉ mục | TC01, TC05 | **NOT_STARTED** | P0 | documents.jsonl có tiêu đề suy từ tên tệp; chưa mở PDF xác minh. | Bảng 9 dòng. | — | Nhóm | — | Số hiệu trong bảng khớp trang đầu PDF; đoạn của văn bản bị loại không có trong Chroma sau khi lập chỉ mục lại. |
| 4.25 | Rà và bổ sung danh sách tên miền được phép; kiểm robots.txt và điều khoản sử dụng của từng nguồn | TC02, TC24 | **PARTIAL** | P2 | pipeline.py: chỉ https, hostname khớp chính xác hoặc subdomain, cấm user:pass (dòng 14, 24) → URL kiểu congbao.chinhphu.vn.evil.example bị từ chối; chưa kiểm robots.txt; 3 danh sách chưa đồng bộ (E26). | robots.txt, đồng bộ danh sách, test. | — | Antigravity | Q-DATA-05 | Test: URL kiểu https://congbao.chinhphu.vn.evil.example, http://, có user:pass đều bị từ chối; tên miền mới được chấp nhận; đường dẫn bị robots chặn bị bỏ qua. |
| 4.26 | Mở rộng bản ghi tài liệu: ngày hết hiệu lực, trạng thái, văn bản thay thế, cơ quan ban hành; kiểm tệp nạp tay có đủ ngày truy cập và SHA-256 | TC03, TC06 | **NOT_STARTED** | P2 | documents.jsonl có captured_at, content_sha256; thiếu status, effective_to, superseded_by, issuer. | Toàn bộ. | Q-DATA-02 | Antigravity | Q-DATA-02 | Chạy collect và import-local với tệp thử: bản ghi có đủ trường; script kiểm 4.5 báo 0 thiếu. |
| 4.27 | Nạp dữ liệu nhóm Cư trú, Căn cước, Hộ tịch (18 câu của bộ 100) | TC01, TC02, TC08 | **NOT_STARTED** | P1 | Không có văn bản Cư trú/Căn cước/Hộ tịch trong data/law_rag. | Toàn bộ. | D10; 4.38 | Nhóm | — | Với 18 câu: mỗi câu có ít nhất một đoạn đúng trong top 5 (kiểm bằng truy hồi thủ công); bảng phủ 4.20 hết ô trống cho ba chủ đề. |
| 4.28 | Nạp dữ liệu nhóm Bảo hiểm y tế và Bảo hiểm xã hội (12 câu) | TC01, TC02, TC08 | **NOT_STARTED** | P1 | Không có Luật BHYT/BHXH trong data/law_rag. | Toàn bộ. | D10; 4.38 | Nhóm | — | Với 12 câu: mỗi câu có đoạn đúng trong top 5; bảng phủ 4.20 hết ô trống. |
| 4.29 | Nạp dữ liệu nhóm Lao động và An sinh xã hội (12 câu) | TC01, TC02, TC08 | **NOT_STARTED** | P1 | Luật Việc làm có nhưng 0 đoạn (cần OCR, E07). | Toàn bộ. | D10; Q-DATA-08 | Nhóm | Q-DATA-08 | Với 12 câu: mỗi câu có đoạn đúng trong top 5; bảng phủ 4.20 hết ô trống. |
| 4.30 | Nạp dữ liệu nhóm Đất đai và Xây dựng (12 câu) | TC01, TC02, TC08 | **NOT_STARTED** | P1 | — | Toàn bộ. | D10; 4.38 | Nhóm | — | Với 12 câu: mỗi câu có đoạn đúng trong top 5; bảng phủ 4.20 hết ô trống. |
| 4.31 | Nạp dữ liệu nhóm Giáo dục (6 câu) | TC01, TC02, TC08 | **NOT_STARTED** | P1 | Văn bản 49/2019/QH14 có trong raw (chưa xác minh chủ đề). | Toàn bộ. | D10; 4.24 | Nhóm | — | Với 6 câu: mỗi câu có đoạn đúng trong top 5; bảng phủ 4.20 hết ô trống. |
| 4.32 | Đối chiếu 20 câu An toàn / phòng chống lừa đảo với nguồn cảnh báo chính thức và bổ sung nguồn còn thiếu | TC01, TC11 | **NOT_STARTED** | P1 | scam-official-references.json có sẵn; chưa có bảng 20 câu × nguồn. | Toàn bộ. | — | Nhóm | — | Mỗi câu nhóm E có ít nhất một nguồn hoặc quy tắc an toàn; test-scam-* PASS. |
| 4.33 | Xử lý PDF quét ảnh và kiểm chất lượng trích xuất văn bản | TC03, TC08 | **NOT_STARTED** | P1 | Luật Việc làm 74/2025/QH15 requires_ocr, 0 đoạn (E07) — ảnh hưởng trực tiếp chủ đề Lao động/thất nghiệp. | Toàn bộ. | — | Nhóm + Antigravity | Q-DATA-08 | Mẫu 30 đoạn: ít nhất 95% khớp bản gốc (ngưỡng đề xuất); tài liệu không đạt không có trong chỉ mục. |
| 4.34 | Chia đoạn theo Điều/Khoản và lưu số điều, khoản trong từng đoạn để trích dẫn chính xác | TC10, TC18 | **NOT_STARTED** | P1 | chunk_text cắt theo độ dài; chunks không có trường dieu/khoan (E07). | Toàn bộ. | Q-DATA-02 (thứ tự sửa pipeline.py) | Antigravity | Q-RAG-04 | Mẫu 20 đoạn: 100% đúng điều khoản so với PDF; Citation Accuracy sơ bộ trên 20 câu dev không thấp hơn trước khi đổi. |
| 4.35 | Nạp metadata RSS Công báo vào bảng chờ duyệt, lọc theo phạm vi và tải bản gốc từ CDN chính phủ | TC02, TC06 | **PARTIAL** | P2 | official-reference-catalog.json 50 mục; nhưng DB thiếu official_feed_entry/official_feed_snapshot (E05) → rss-db-import sẽ lỗi. | Bảng DB. | Q-DB-01A | PO + Antigravity | Q-DB-01A → Q-DATA-09 | Chạy hai lần: lần hai không thêm bản ghi trùng (uid); không bản ghi nào tự chuyển sang published; congbao-run-log.jsonl ghi cả hai lần. |
| 4.36 | Đặt lịch chạy RSS định kỳ và nhật ký chạy | TC06 | **PARTIAL** | P2 | Có install-scheduled-rss-task.ps1, run-scheduled-rss-sync.ps1; chưa cài/chưa có nhật ký. | Cài và chạy 3 chu kỳ. | 4.35 | PO + Antigravity | Q-DATA-09 | Chạy liên tiếp 3 chu kỳ; mỗi chu kỳ ghi một dòng nhật ký; kiểm tay ít nhất một bản ghi mới xuất hiện đúng. |
| 4.37 | Phát hiện văn bản bị sửa đổi, thay thế hoặc bãi bỏ và đưa vào danh sách cần xem lại (TC06) | TC06, TC05 | **NOT_STARTED** | P2 | Không có cơ chế; không có API withdraw (E12). | Toàn bộ. | Q-BE-02; Q-DATA-09 | Antigravity | Q-BE-06 | Dùng văn bản giả (fixture) 'thay thế văn bản X': hệ thống cảnh báo X; sau khi người duyệt đổi trạng thái, X không còn trong kết quả hỏi đáp. |
| 4.38 | Phân vai author, reviewer, publisher theo chủ đề cho 4 người và đo thời gian duyệt thực tế trên 3 văn bản đầu | TC04, TC12 | **NOT_STARTED** | P0 | DB: author 1, reviewer 1, editor 1, publisher 0, admin 0 (E04). | Tài khoản publisher/admin. | Q-DB-01A; Q-SEC-03 | PO + Nhóm | Q-DATA-06A → Q-DATA-06B | 3 văn bản qua đủ 3 vai; moderation_event ghi người và thời điểm; tổng giờ ước tính cho cả bộ nằm trong quỹ giờ của nhóm. |
| 4.39 | Chỉ lập chỉ mục và truy hồi đoạn của văn bản đã duyệt (verified=true) | TC04, TC05 | **PARTIAL** ⟵ 16/12 | P0 | 3 script mặc định chỉ trả `verified=true` (Q-RAG-03, Q-FIX-01); CLI báo INFO/RETRIEVAL_ERROR (Q-FIX-01b). Chroma vẫn chứa 389/389 đoạn `verified=false`; 0 đoạn đã duyệt. | Chỉ mục chỉ chứa đoạn đã duyệt; thử 100 truy vấn. | Q-RAG-05 | Antigravity | Q-RAG-05 | 100 truy vấn thử: không đoạn verified=false nào xuất hiện trong top-k; số đoạn trong Chroma bằng số đoạn đã duyệt. |
| 4.40 | Lập báo cáo dữ liệu: số văn bản, đoạn, nguồn, ngày truy cập, tỷ lệ đã duyệt theo chủ đề | TC01, TC02, TC03, TC31 | **NOT_STARTED** | P1 | — | Toàn bộ. | Q-DATA-03 | Antigravity + Nhóm | Q-DATA-03 | Số trong báo cáo khớp kết quả script chạy lại cùng ngày; đối chiếu TC01–TC06 và TC31 từng dòng. |
| 7.10 | Viết mục 'Hướng phát triển' về dữ liệu ở quy mô thực tế (tự động thu thập, duyệt theo mức rủi ro, phát hiện văn bản sửa đổi, độ trễ cam kết) | TC35 | **NOT_STARTED** | P2 | — | Toàn bộ. | — | Nhóm | — | GVHD đọc: không có khẳng định nào mà hệ thống chưa làm được. |
| 4.41 | Dọn kho mã tìm kiếm: thêm rank-bm25 và underthesea vào requirements, bỏ __pycache__ khỏi Git, ghi cách dựng lại Chroma vào README | TC27, TC36 | **NEEDS_VERIFICATION** ⟵ 16/12 | P2 | Q-RAG-02 `cdaee06`: `.gitignore` bỏ `__pycache__`, requirements có rank-bm25/underthesea, README có mục dựng chỉ mục; `pip install --dry-run` OK (REVIEW_DOT1). | Chưa thử trên bản clone mới + .venv mới (tiêu chí gốc). | Q-TEST-05 | Antigravity | Q-TEST-05 (kiểm clone mới) | Tải repo mới, tạo .venv, cài requirements-rag.txt, chạy pipeline.py index rồi hybrid_search.py: không thiếu gói, không cần cài tay. |
| 4.42 | Viết test đơn vị cho bm25_search, hybrid_search, eval_hit5 (tách từ, RRF, đọc gold_chunk_ids, tính Hit@5 và MRR) | TC14, TC15 | **DONE** ⟵ 16/12 | — | Q-RAG-03 `85b3f24`, Q-FIX-01 `02122af`, Q-FIX-01b `4189ad5`: `tools/law_rag/test_search.py` 32 test PASS không cần mạng (log `q-fix-01b_unittest-law-rag.log`; Claude chạy lại 15/12). | — | — | Antigravity | — | python -m unittest PASS không cần mạng; Hit@5 tính tay trên 3 câu giả bằng kết quả của script. |
| 4.43 | Nhận diện và đánh dấu đoạn mẫu biểu (tờ khai, đơn trống) khi chia đoạn; giảm điểm hoặc loại khỏi kết quả hỏi đáp | TC15, TC17 | **NOT_STARTED** | P2 | chunks không có is_form. | Toàn bộ. | Q-RAG-04 | Antigravity | Q-RAG-04 | Trong 30 đoạn kiểm tay, đoạn mẫu trống được gắn đúng; truy vấn thử không còn mẫu trống ở top 5 mà đoạn nội dung đúng vẫn còn. |

### B.4. Việc bổ sung ngoài CSV gốc

Có 16 việc bổ sung (14 ở v2, thêm N-15 và N-16 ở v2.1). Chi tiết từng việc (tiên quyết, hạn đề xuất, quyết định liên quan) có trong CSV cập nhật.

| ID | Việc | TASK | Ưu tiên |
|---|---|---|---|
| N-01 | Sao lưu và diễn tập phục hồi trước migration | Q-DB-03 | P0 |
| N-02 | Gia cố SQL harness (F1, R4, M3, M5) | Q-TEST-04A/B | P0 |
| N-03 | Diễn tập migration trên bản phục hồi dữ liệu thật; kịch bản an toàn cho `sql/07` và `sql/11` | Q-DB-03 | P0 |
| N-04 | Đồng bộ SQL → chunks → chỉ mục khi công bố, withdraw, hết hiệu lực, bị thay thế | Q-RAG-05 | P0 |
| N-05 | Nạp tài liệu law_rag vào quy trình SQL (draft, idempotent) | Q-DATA-07 | P0 |
| N-06 | Làm sạch dữ liệu cá nhân P-01…P-08 (phần quyền truy cập đã xong theo D11-a) | Q-GOV-02, Q-SEC-03 | P1 |
| N-07 | Kịch bản demo, slide, video, diễn tập bảo vệ | Q-DEF-01 | P1 |
| N-08 | Cập nhật tài liệu điều phối | Q-DOC-04 | P1 — **PARTIAL**: làm trong phiên 16/12, chờ PO review |
| N-09 | Sửa test tĩnh và tài liệu số bảng/FK | Q-DB-04 | P1 |
| N-10 | Tập dev 20 câu **tách biệt** khỏi 100 câu đánh giá cuối | Q-EVAL-02 + Nhóm | P0 |
| N-11 | Quy trình chấm độc lập và xử lý bất đồng (định trước khi chấm) | — (Nhóm) | P0 |
| N-12 | Manifest tái lập thực nghiệm | Q-REL-01 | P0 |
| N-13 | Bảo toàn log lần A/B dưới dạng bản đã che (R3), chỉ khi PO duyệt | — | P2 |
| N-14 | *(sửa v2.1)* Kiểm thử triage trên **tập dev rủi ro cao** (không dùng 20 câu E tập cuối) | Q-EVAL-04 | P1 |
| N-15 | *(v2.1)* Kho thực nghiệm đóng băng tách biệt + runner ngoại tuyến C0–C4 | Q-EVAL-05 | P0 |
| N-16 | *(v2.1)* Kiểm soát 2 Windows Scheduled Task ghi DB từ bản sao repo khác (X5) | PO quyết; Claude rà mã | P0 |

### B.5. Mâu thuẫn

| # | Mâu thuẫn | Trạng thái 16/12 v2 | Hướng xử lý |
|---|---|---|---|
| C1 | Số schema: đặc tả 52/116; CSV 61; script 60; DB 54/118 | **Còn tồn tại.** Đã giải thích được nguyên nhân (54 = `01` + `03`) | Chốt bằng số đo sau Q-DB-01A (Q-DB-04) |
| C2 | CSV ghi "Xong" cho các việc chưa chứng minh (1.1, 2.3, 5.7, 5.8, 5.9) | **Đã xử lý trong CSV cập nhật** (cột trạng thái cập nhật); CSV gốc giữ nguyên | — |
| C3 | CSV 4.4 ghi "9 tài liệu"; thực tế 8 | Đã ghi trong CSV cập nhật | Q-DATA-08 |
| C4 | CSV 4.12 ghi "Đang làm"; gold 0/100 | Đã ghi trong CSV cập nhật | — |
| C5 | Trợ lý sinh 6 trạng thái; feedback/SQL nhận 8; bài báo dùng 4 | Còn tồn tại; hướng đã chốt (D4-a) | Q-BE-04 |
| C6–C8 | `PROJECT_MASTER_CONTEXT`, `TASK_QUEUE`, D3 lỗi thời | **Đã cập nhật trong phiên này** (chờ PO review) | Q-DOC-04 |
| C9 | "D1–D8" và D1–D9 | **Đã xử lý:** D1–D11 | — |
| C10 | Hạn CSV giai đoạn 1–3 (16–20/12) đã đến; 0/18 việc giai đoạn 1–3 DONE | Còn tồn tại | Hạn đề xuất trong CSV cập nhật; PO duyệt |
| C11 | `sql/04` gán cứng email cá nhân | Còn tồn tại | Q-SEC-03 (Đợt 2A) |
| C12 | `BANG_CHUNG_F1.md` §3 ghi "bị ghi đè" | Đã đính chính trong REVIEW_Q-FIX-01B; bằng chứng lịch sử giữ nguyên | — |
| C13 | CSV 4.11 ghi "chưa lọc hiệu lực" | Đã ghi trong CSV cập nhật | — |
| C14 | CSV 3.1 ghi "thay thế NĐ 13/2023", nhưng đặc tả không chứa văn bản đó | Còn tồn tại | Nhóm đổi thành "bổ sung căn cứ" |
| **C15** *(mới)* | README §2.1 đặt `sql/07` trước `10/11`; `07` cần admin thật; DB thật có 0 admin | Còn tồn tại | Q-DB-01A (`10 → 11 → 12`) → Q-DATA-06 → Q-DB-01B (`07`). README cập nhật ở Q-DB-04 |
| **C16** *(mới)* | Định nghĩa C0–C4 trong Master Plan v1 khác bài báo và README eval100 | **Đã sửa** (G.3) | — |
| **C17** *(mới)* | v1 ghi "`sql/11` chưa từng chạy thử", nhưng T-N2/T-N3 đã chạy | **Đã đính chính** (§0.4) | — |
| **C18** *(mới)* | CSV 4.13 yêu cầu "câu tách khỏi tập đánh giá cuối", nhưng chưa có tập dev riêng | Còn tồn tại | N-10 |
| **C19** *(mới)* | `metrics.py` tính Citation Accuracy dạng micro trên từng trích dẫn kèm Wilson; các trích dẫn trong cùng câu trả lời không độc lập | Còn tồn tại | Q-EVAL-02 (G.4) |

---

## C. Ma trận quyết định

Bản chính thức nằm ở `TECHNICAL_DECISIONS.md` §2. Tóm tắt:

| ID | Quyết định | Loại | Trạng thái | Quyền chưa được cấp |
|---|---|---|---|---|
| D1 | (a) Dịch vụ Python `127.0.0.1` | KT | ✅ | Viết mã (cần HANDOFF + MÃ) |
| D2 | (a) SQL là nguồn chuẩn; chỉ mục từ bản published hợp lệ | KT | ✅ | `--apply` lên DB thật |
| D3 | Giữ chủ trương; tách chuẩn bị → diễn tập trên DB thử nghiệm → thực thi trên DB thật | CT | ✅ | Thực thi trên DB thật cần PO chấp thuận phương án Q-DB-01A |
| D4 | (a) Tách `INSUFFICIENT_EVIDENCE` | KT | ✅ | Viết mã |
| D5 | Ưu tiên Ollama; Claude khảo sát, cài thành phần cục bộ, đo trên dev, đề xuất | KT | ✅ hướng / ⏳ tên mô hình | Dùng tập cuối để chọn mô hình |
| D6 | Máy cục bộ + video + demo dự phòng | KT | ✅ | — |
| D7 | (b) Gỡ trang góp ý khỏi điều hướng; giữ phản hồi trợ lý | KT | ✅ | Viết mã |
| D8 | Đồng ý proxy, rate limit, header | KT | ✅ | Viết mã |
| D9 | Claude tạo CSV riêng | KT | ✅ / ✔ đã tạo, chờ review | Sửa CSV gốc |
| D10 | Phạm vi dữ liệu | — | ⏳ **chưa chốt** | Tự thu hẹp phạm vi |
| D11 | (a) Private | KT + ĐTH | ✔ | Chuyển Public, viết lại lịch sử, force push |

**Điểm cần làm rõ khi thực thi (`TECHNICAL_DECISIONS.md` §3):**
- X1: `sql/07` là dữ liệu, cần admin.
- X2: thứ tự trong README.
- X3: C0 so với A5.
- X4: kho thực nghiệm cho C3.

---

## D. Phân rã TASK còn lại

**Quy ước:**
- Mỗi TASK giao Antigravity chỉ sửa tệp trong HANDOFF do Claude giao (v2.1).
- Không cài gói; không đổi schema DB thật; không sửa `bao-cao/`.
- Duy trì baseline: offline ≥ 35/35, tsc 0, Law RAG ≥ 32, Evaluation ≥ 8.
- Log lưu tại `.agent-workspace/logs/`. Claude review độc lập trước khi merge.

**Ưu tiên:** P0 = chặn đường găng · P1 = cần cho TC bắt buộc · P2 = nên có · P3 = backlog.

**Chi tiết đầy đủ 16 trường** cho 11 TASK của Đợt 2A nằm ở `PLAN_DOT2A.md` (mục D.1 dưới đây chỉ tóm tắt). Các TASK đợt sau được mô tả ở mức thiết kế; HANDOFF chi tiết sẽ lập khi tới đợt đó.

### D.0. Quản trị và tài liệu

| TASK | Mục tiêu | Tiên quyết | Tệp | Nghiệm thu | Người | Ưu tiên |
|---|---|---|---|---|---|---|
| Q-GOV-01 | Ghi D1–D11 | — | `TECHNICAL_DECISIONS.md` | **✔ 16/12** (chờ PO review tài liệu). D10 còn mở | PO quyết; Claude ghi | — |
| Q-GOV-02 | Dữ liệu cá nhân trên repo | D11 | Cài đặt GitHub; P-01…P-08 | Phần quyền truy cập **✔ (Private)**. Phần làm sạch: backlog I.3 | PO; Antigravity | P1 |
| Q-DOC-04 | Đồng bộ tài liệu điều phối | Review PO | 4 tài liệu điều phối | Không còn số liệu cũ | Claude | **PARTIAL** (phiên này) |
| Q-DOC-01 | Checklist TC01–TC36 | — | `docs/CHECKLIST_TC01_TC36.md` | 36 dòng; không có dòng ĐẠT nào thiếu minh chứng | Claude soạn; nhóm cập nhật | **PARTIAL** (khung đã tạo) |
| Q-DOC-03 | Sơ đồ luồng nạp dữ liệu (4.22) | — | `docs/LUONG_NAP_DU_LIEU.md` | Mỗi khối tương ứng một tệp có thật; lệnh chạy được ở chế độ preview | Antigravity | P2 |
| Q-DOC-05 | Khung tài liệu thiết kế (3.3, 3.11) | Q-DB-04 (cho ERD) | `docs/THIET_KE_HE_THONG.md` | Tách rõ phần "đã có" và "kế hoạch" | Claude soạn; nhóm viết | P1 |
| Q-DOC-06 | Vận hành và demo (5.14, 5.23) | Q-RAG-01 | `README.md`, `docs/VAN_HANH.md` | Người khác làm theo được (Q-TEST-05) | Antigravity | P1 |

### D.1. Đợt 2A: database, chuẩn hóa kỹ thuật (tóm tắt; chi tiết ở `PLAN_DOT2A.md`)

| TASK | Mục tiêu | Tiên quyết | Loại phê duyệt cần | Người | Ưu tiên |
|---|---|---|---|---|---|
| Q-TEST-04A | Gia cố harness + kiểm thử offline (gồm 15 kiểm thử âm tính) | — | Claude giao + nghiệm thu | Antigravity | P0 |
| Q-TEST-04B | Chạy live trên DB thử nghiệm: 15 kịch bản Q-DB-02 + kịch bản mới | 04A đạt review | Gói SQL-TEST của PO; Claude phát hành hồ sơ từng lượt | Antigravity; Claude nghiệm thu | P0 |
| Q-DB-03 | Sao lưu → phục hồi thành DB thử nghiệm → diễn tập migration `10 → 11 → 12` (+ kịch bản `07`) → toàn vẹn dữ liệu | 04B đạt review | Claude: BACKUP `COPY_ONLY` theo runbook + gói SQL-TEST (RESTORE, diễn tập) | Claude + Antigravity | P0 |
| Q-DB-01A | Migration schema `10 → 11 → 12` trên DB thật | Q-DB-03 đạt review; **X5 đã được PO xử lý** | **PO chấp thuận phương án cụ thể** | PO (Claude chuẩn bị, thực hiện theo chỉ đạo) | P0 |
| Q-DB-04 | Đối chiếu schema, FK, ràng buộc, ERD; sửa test và README (**điều kiện M1**) | Q-DB-01A | Claude giao + nghiệm thu | Antigravity + Nhóm | P0 |
| Q-SEC-03 | Bỏ email cứng trong `sql/04` | — | Claude giao + nghiệm thu | Antigravity | P1 |
| Q-BE-04 | Tách `INSUFFICIENT_EVIDENCE` | D4 ✅ | Claude giao + nghiệm thu | Antigravity | P1 |
| Q-BE-05 | Trích dẫn hợp lệ theo 6 điều kiện | Q-BE-04 (cùng tệp) | Claude giao + nghiệm thu | Antigravity | P1 |
| Q-DATA-05 | Đồng bộ danh sách tên miền, robots.txt | — | Claude giao + nghiệm thu | Antigravity | P2 |
| Q-DATA-02 | Chuẩn hóa và kiểm tra metadata | Q-DATA-05 (cùng `pipeline.py`) | Claude giao + nghiệm thu | Antigravity | P1 |
| Q-RAG-04 | Chia đoạn theo Điều/Khoản + `is_form` | Q-DATA-02 (cùng `pipeline.py`) | Claude giao + nghiệm thu | Antigravity | P1 |

**Không thuộc Đợt 2A nhưng nối tiếp ngay** (Đợt 2B):
- Q-DATA-06A: tạo tài khoản 3 vai trò + admin cho người thật; tiên quyết Q-SEC-03; **PO** (tài khoản nghiệp vụ thật).
- Q-DATA-06B: đo thời gian duyệt sau khi có draft.
- Q-DB-01B: `sql/07` trên DB thật chỉ khi PO chọn (X1).

**Thêm vào Đợt 2A theo quyền mới:**
- Q-FE-01 (P-02 + D7, luồng L4).
- R3 (bảo toàn log, Claude).
- Khảo sát D5 (Claude, chỉ đọc).

### D.2. Đợt 2B: quy trình dữ liệu

| TASK | Mục tiêu và thiết kế | Tiên quyết | Kiểm thử và nghiệm thu | Người | Ưu tiên |
|---|---|---|---|---|---|
| Q-DATA-06A | Tạo tài khoản author/reviewer/publisher/admin cho **người thật**, mỗi vai trò một người. Dùng `tools/accounts` hoặc `sql/04` đã làm sạch; SQL chạy tại máy, không commit | Q-SEC-03; **PO thực hiện hoặc duyệt** (tài khoản nghiệp vụ thật) | Thử tự duyệt và tự công bố → bị chặn | PO + Nhóm | P0 |
| Q-DATA-06B | Đo thời gian duyệt thực tế 3 văn bản đầu cho từng vai trò; ước lượng khối lượng; Claude lập phương án D10 | Q-DATA-06A + Q-DATA-07 (có draft) + 4.5/4.6 | Bảng thời gian + phương án D10 có số liệu | Nhóm đo; Claude tổng hợp | P0 |
| Q-DB-01B | `sql/07` trên DB thật **chỉ khi PO chọn** sau đánh giá mức cần thiết (X1). Đã diễn tập âm tính và dương tính ở Q-DB-03 | Q-DATA-06A; PO duyệt | Kiểm `sql/08`; 0 bản published mới | PO | P2 |
| Q-BE-02 | `POST /api/admin/content/:versionId/withdraw`: chỉ publisher/admin; lý do bắt buộc; kiểm same-origin; gọi `usp_withdraw_knowledge_version`; phát yêu cầu dựng lại chỉ mục | Viết mã ngay; nghiệm thu live cần Q-DB-01A + ≥ 1 bản published | Author/reviewer → 403. Sau withdraw, `/api/search` và `/api/assistant/ask` không trả bản đó | Antigravity | **P0 (điều kiện M2)** |
| Q-DATA-07 | Nạp 9 tài liệu law_rag thành draft (`file_asset` SHA-256, `source_snapshot`, `knowledge_version`); idempotent; `--dry-run` mặc định | Q-DB-01A; Q-DATA-02; D2 | `--apply` 2 lần trên DB thử nghiệm không tạo trùng; `--apply` trên DB thật cần PO (thay đổi DB thật) | Antigravity; PO chạy | P0 |
| Q-TEST-02 (vòng 1) | 6 bộ `test:*-http`; các ca **ghi dữ liệu** chạy trên DB thử nghiệm phục hồi (harness 04B) | Q-DB-01A; Q-DATA-06A; Q-TEST-04B | Bảng vai trò × chức năng (H.2) | Antigravity; PO duyệt DB đích | P0 |
| Q-SEC-01 | `TRUST_PROXY`, header bảo mật, gom request-guards (D8) | — | Test tiện ích; CSP không làm vỡ 5 trang (Q-TEST-03) | Antigravity | P2 |
| Q-FE-01 | Gỡ điều hướng tới `phan-hoi.html`; trang thông báo; không đụng `/api/assistant/feedback` (D7) | — | `verify-frontend` PASS | Antigravity | P2 |

### D.3. Đợt 3: tích hợp RAG

| TASK | Mục tiêu và thiết kế | Tiên quyết | Nghiệm thu | Người | Ưu tiên |
|---|---|---|---|---|---|
| Q-RAG-05 | `export_published.py`: chỉ lấy phiên bản thỏa `PUBLIC_VISIBILITY`. Mỗi đoạn mang `version_id`, `domain`, `province`, `effective_from/to`, `dieu/khoan`. Dựng lại **toàn bộ** chỉ mục; manifest ghi danh sách `version_id` + SHA-256 + thời điểm | Q-DATA-07, Q-RAG-04, ≥ 3 bản published (M2) | DB thử nghiệm có 1 bản published, 1 withdrawn, 1 hết hiệu lực → chỉ mục chỉ chứa bản published còn hiệu lực. `count()` khớp số đoạn xuất | Antigravity | P0 |
| Q-RAG-01 | `serve.py` (`http.server`, `127.0.0.1`). `RetrievalClient` trong NestJS. `RAG_MODE` + `RAG_STRICT`. NestJS kiểm lại từng `version_id` trong SQL. Fallback có đánh dấu (F.8, G.3) | D1, D2, Q-RAG-05 | Top-5 trùng `hybrid_search.py`. Tắt dịch vụ: vận hành → lexical có cờ; strict → lỗi hệ thống. Bản withdraw trong chỉ mục cũ **không** xuất hiện | Antigravity | P0 |
| Q-RAG-06 | Chọn tham số (độ dài đoạn, k, RRF, ngưỡng thiếu căn cứ) **chỉ trên tập dev N-10** | Q-RAG-01, N-10 | Bảng Hit@5 dev kèm Wilson; tham số ghi vào manifest | Antigravity + Nhóm | P0 |
| Q-EVAL-02 | `run_eval.cjs` ghi `config`, `retrievalMode`, `rag_strict`, trạng thái mới. `validate_gold.py`. Script kiểm trùng dev/test. Chỉ số mức câu trả lời cho trích dẫn. Bootstrap cho MRR và điểm trung bình (G.4) | Q-BE-04 | Test với dữ liệu giả; rerun cho cùng kết quả | Antigravity | P0 |
| Q-DATA-03 | Bảng phủ (4.20) và báo cáo dữ liệu (4.40) | 4.12 | Khớp kết quả chạy lại | Antigravity | P1 |
| Q-DATA-09 | Import RSS (4.35) và lịch chạy (4.36) | Q-DB-01A; PO (ghi DB thật); X5 | Lần chạy 2 không tạo trùng; không tự publish | PO + Antigravity | P2 |

### D.4. Đợt 4–8

| TASK | Mục tiêu và thiết kế | Tiên quyết | Nghiệm thu | Người | Ưu tiên |
|---|---|---|---|---|---|
| Q-LLM-01 | Cài Ollama; chạy 20 câu **dev**; ghi mô hình, phiên bản, tham số, máy, độ trễ. Chọn mô hình theo D5 | D5, Q-BE-04/05, Q-RAG-01 | ≥ 1 `AI_GENERATED`; citation hợp lệ 100% (6 điều kiện) | PO + Antigravity | P0 |
| Q-EVAL-04 | *(v2.1)* Kiểm thử và hiệu chỉnh triage trên **tập dev rủi ro cao** (N-10); **không** chạy 20 câu E tập cuối | Q-BE-04, N-10 | Bảng trạng thái theo câu dev; nghiệm thu kỹ thuật cho 5.2 | Antigravity | P1 |
| Q-EVAL-05 | *(v2.1)* Kho thực nghiệm `eval-corpus-vN` + runner ngoại tuyến C0–C4 + test chặn API công khai (G.3.2) | Q-RAG-01; Q-R1/Q-R2 trước đóng băng | Test: C1/C2 có thể trả văn bản (b), C3/C4 thì không; API công khai từ chối tham số cấu hình | Antigravity; Claude thiết kế | P0 |
| Q-FE-02 | Thẻ nguồn (số hiệu, Điều/Khoản, hiệu lực); nhãn "tham khảo"; khung phạm vi (5.5, 5.6) | Q-RAG-04, Q-BE-04/05 | Q-TEST-03 | Antigravity | P1 |
| Q-BE-06 | Hàng chờ "cần xem lại" khi RSS báo sửa đổi/thay thế; **không** tự withdraw (4.37) | Q-BE-02, Q-DATA-09 | Fixture "thay thế văn bản X" | Antigravity | P2 |
| Q-TEST-03 | Trình duyệt: 375px/1280px; cookie; CSP | — | Ảnh chụp + danh sách lỗi | Antigravity hoặc Claude | P1 |
| Q-TEST-05 | Cài máy sạch từ bản clone **của tag đóng băng** (5.12, 4.41) | Q-REL-01, Q-DOC-06 | Biên bản | Nhóm | P1 |
| Q-TEST-06 | Trung vị + p95: tìm kiếm, hỏi đáp; 3 lần; ghi máy (4.14, 6.4); số chính thức đo **trên bản đóng băng** (số dev chỉ để tham khảo) | Q-REL-01 | G.4 | Antigravity | P1 |
| Q-TEST-02 (đủ) | 100% ca bắt buộc (6.5) | Đợt 4 | Mọi ca PASS hoặc có ghi chú | Antigravity | P0 |
| Q-REL-01 | Đóng băng + manifest G.6; quét bí mật và dữ liệu cá nhân | Q-LLM-01, Q-RAG-06, Q-EVAL-02, Q-EVAL-05, Q-TEST-02 (đủ), Q-TEST-03, E-M1, E-M2 | Manifest đủ mục; tính lại SHA-256 khớp | PO + Antigravity | P0 |
| Q-EVAL-03 | Chạy chính thức C0–C4 trên 100 câu, **một lần** cho mỗi cấu hình (chạy lại chỉ khi lỗi hệ thống, có ghi lý do) | Q-REL-01 | G.5 E-M6 | Antigravity | P0 |
| Q-REL-02 | Gói nộp đã rà dữ liệu cá nhân (P-07) | Q-REL-01 | Người ngoài tái lập được | Nhóm + Antigravity | P1 |
| Q-MAINT-01 | M1, M2, R5, `fitz` → `pymupdf` | — | Test PASS; không làm trong tuần thực nghiệm | Antigravity | P3 |
| Q-DEF-01 | Kịch bản demo 7–10 phút, video, slide, câu hỏi dự kiến, diễn tập 2 lần | M5 | — | Nhóm; Claude góp ý | P1 |

---

## E. Lộ trình

### E.1. Các đợt và điều kiện chuyển đợt (v2.1)

Ngày chỉ là **đề xuất**, chờ nhóm xác nhận. Ngày bảo vệ chưa có (8.7).

**Nguyên tắc:**
- Chỉ những việc trong cột "Bắt buộc" mới chặn việc chuyển đợt.
- Việc song song tiếp tục ngay cả khi một luồng bị chặn.
- TASK cùng sửa một tệp, hoặc phụ thuộc kết quả của nhau, phải chạy tuần tự hoặc tích hợp có kiểm soát (nhánh riêng, merge tuần tự sau review).

| Đợt | Đề xuất | Bắt buộc để chuyển đợt | Song song (không chặn chuyển đợt) |
|---|---|---|---|
| **0** | 16/12 | Master Plan v2.1 + tài liệu điều phối được commit (mốc trước Đợt 2A) | Luồng nhóm E.6 |
| **2A** | 17–21/12 | **M1** = Q-TEST-04A → 04B → Q-DB-03 → *(PO duyệt phương án)* → Q-DB-01A → **Q-DB-04**. Thêm Q-SEC-03 | L2 Q-BE-04 → Q-BE-05; L3 Q-DATA-05 → Q-DATA-02 → Q-RAG-04; Q-FE-01 (P-02); R3; khảo sát D5 |
| **2B** | 21–24/12 | **M2** = Q-DATA-06A (tài khoản, PO) + Q-DATA-07 (nạp draft) + ≥ 3 văn bản published qua 3 vai trò độc lập + **Q-BE-02 (withdraw) đạt nghiệm thu** | Q-DATA-06B (đo thời gian duyệt → phương án D10), Q-DB-01B (nếu PO chọn), Q-TEST-02 vòng 1, Q-SEC-01, Q-EVAL-05 (thiết kế kho thực nghiệm) |
| **3** | 23–28/12 | **M3** = Q-RAG-05 → Q-RAG-01; N-10 (dev) có gold; Q-RAG-06 | Q-EVAL-02, Q-DATA-03, Q-DATA-09; thu thập theo D10 |
| **4** | 28–31/12 | **M4** = Q-LLM-01; E-M1 (gold 100 câu đã xác minh); E-M2 (rubric + quy trình bất đồng) | Q-FE-02, Q-TEST-03, Q-BE-06, Q-EVAL-04 (dev rủi ro cao), Q-EVAL-05 dựng kho |
| **5** | 31/12–03/01 | **M5** = Q-TEST-02 (đủ) + Q-TEST-03 → **Q-REL-01** (đóng băng) | Q-DOC-06 |
| **6** | 04–06/01 | **M6** = Q-EVAL-03, Q-TEST-06 (độ trễ chính thức), Q-TEST-05 (máy sạch) **trên bản đóng băng**; E-M7…E-M11 | Chương 3 |
| **7–8** | 07–11/01 + ngày bảo vệ | **M7**: 7.x, 8.x | Q-DEF-01, Q-REL-02 |

### E.2. Đồ thị phụ thuộc bắt buộc (không có vòng lặp; kiểm 16/12 v2.1)

```mermaid
graph LR
  T4A[Q-TEST-04A] --> T4B[Q-TEST-04B] --> DB3[Q-DB-03] --> PO1{{PO duyệt}} --> DB1A[Q-DB-01A] --> DB4[Q-DB-04] --> M1((M1))
  SEC3[Q-SEC-03] --> D6A[Q-DATA-06A tài khoản]
  X5{{PO: X5 tác vụ định kỳ}} --> DB1A
  DB1A --> DB1B[Q-DB-01B sql/07 tùy chọn]
  D6A --> DB1B
  DD5[Q-DATA-05] --> DD2[Q-DATA-02] --> RG4[Q-RAG-04]
  DB1A --> DA7[Q-DATA-07]
  DD2 --> DA7
  V424[4.24] --> M45[4.5/4.6]
  M45 --> R48[4.8 ≥3 văn bản]
  D6A --> R48
  DA7 --> R48
  D6A --> D6B[Q-DATA-06B đo thời gian]
  DA7 --> D6B
  D6B --> D10{{D10: PO + GVHD}}
  DB1A --> BE2[Q-BE-02 withdraw]
  R48 --> M2((M2))
  BE2 --> M2
  M2 --> RG5[Q-RAG-05]
  RG4 --> RG5 --> RG1[Q-RAG-01] --> RG6[Q-RAG-06]
  N10[N-10 dev + gold dev] --> RG6
  BE4[Q-BE-04] --> BE5[Q-BE-05] --> LLM[Q-LLM-01]
  BE4 --> EV2[Q-EVAL-02]
  RG1 --> LLM
  N10 --> LLM
  N10 --> EV4[Q-EVAL-04 dev rủi ro]
  BE4 --> EV4
  RG1 --> EV5[Q-EVAL-05 kho thực nghiệm]
  QR1{{Q-R1/Q-R2: nhóm/GVHD}} --> EV5
  GOLD[4.12 + 4.21 gold] --> EM1[E-M1]
  RUB[3.8 + N-11] --> EM2[E-M2]
  RG1 --> T02[Q-TEST-02 đủ]
  T03[Q-TEST-03] --> REL
  LLM --> REL[Q-REL-01 = E-M5]
  RG6 --> REL
  EM1 --> REL
  EM2 --> REL
  EV2 --> REL
  EV5 --> REL
  T02 --> REL
  REL --> E3[Q-EVAL-03] --> G62[6.2 chấm] --> K[kappa → bất đồng] --> M63[6.3] --> C4[7.1] --> GV[7.7] --> NOP[8.6]
  REL --> T06[Q-TEST-06]
  REL --> T05[Q-TEST-05]
  DOC6[Q-DOC-06] --> T05
```

**Kiểm vòng lặp (v2.1):**
- Q-DATA-06A chỉ cần Q-SEC-03 và các bảng của `sql/03` (đã có).
- Q-DATA-06B cần dữ liệu draft (Q-DATA-07).
- Q-REL-01 không phụ thuộc Q-TEST-05/06 hay Q-DOC-06. Hai test này chạy **trên** bản đóng băng, nên có cạnh REL → T05/T06 mà không có cạnh ngược lại.
- Không có vòng lặp nào.

**Thay đổi mã sau đóng băng:**
- Nếu Q-TEST-05/06 hoặc Q-EVAL-03 phát hiện lỗi cần sửa mã: tạo phiên bản đóng băng mới (`freeze-v1.1`) kèm change log + lý do.
- **Chạy lại toàn bộ C0–C4** trên phiên bản mới; báo cáo cả hai phiên bản.
- Không vá rồi coi như cùng một lượt (G.5).

### E.3. Đường phụ thuộc bắt buộc và đường găng dự kiến

- **Đường phụ thuộc bắt buộc dài nhất** (theo số bước, **chưa** có ước lượng thời lượng nên không khẳng định định lượng):
  `Q-TEST-04A → 04B → Q-DB-03 → [PO] → Q-DB-01A → Q-DATA-07 → 4.8 (≥ 3 văn bản) + Q-BE-02 → Q-RAG-05 → Q-RAG-01 → Q-RAG-06 → Q-LLM-01 → Q-REL-01 → Q-EVAL-03 → 6.2 → kappa → 6.3 → 7.1 → 7.7 → 8.6`.
- **Đường găng dự kiến** (định tính): nhiều khả năng nằm ở **duyệt văn bản (4.5/4.6 → 4.8)** và **gold (4.12, 4.21)**, vì đây là việc của con người, khối lượng phụ thuộc D10, chưa có số đo.
- **Thời điểm xác định lại:** sau Q-DATA-06B (thời gian duyệt thực tế) và khi nhóm ước lượng gold, Claude sẽ ước lượng thời lượng và xác định lại đường găng định lượng.
- **Các nhánh có thể thành găng:** N-10 (dev + gold dev) → Q-RAG-06; E-M1, E-M2 → Q-REL-01; quyết định PO về X5 → Q-DB-01A.

### E.4. Song song và tuần tự trong Đợt 2A

| Luồng | Thứ tự | Lý do tuần tự |
|---|---|---|
| L1 DB | `04A → 04B → Q-DB-03 → [PO] → Q-DB-01A → Q-DB-04` | Mỗi bước là điều kiện an toàn của bước sau |
| L2 Assistant | `Q-BE-04 → Q-BE-05` | Cùng `assistant.service.ts`, `assistant.logic.ts`, `test-assistant*.cjs` |
| L3 pipeline | `Q-DATA-05 → Q-DATA-02 → Q-RAG-04` | Cùng `pipeline.py` |
| L4 Bảo mật | `Q-SEC-03`; `Q-FE-01` (P-02 + D7) | Tệp riêng (`sql/04`, `tools/static-check.cjs`; `public/*.html`) |

**Tệp dùng chung bị khóa:**
- `tools/run-offline-tests.cjs` và `package.json`: chỉ Q-TEST-04A trong Đợt 2A.
- `tools/static-check.cjs`: Q-SEC-03.
- Q-FE-01 không sửa `static-check`; nếu cần thì chạy sau Q-SEC-03.

**Mỗi luồng** dùng nhánh `dot2a/<task>` hoặc worktree riêng; merge tuần tự vào `main` sau khi Claude nghiệm thu và hồi quy trên cây tích hợp đạt.

### E.5. Mốc nghiệm thu (v2.1)

| Mốc | Nội dung bắt buộc | Bằng chứng |
|---|---|---|
| M0 | Master Plan v2.1 + tài liệu điều phối commit | Commit hash (ghi ở `GIT_LOG_DIEU_PHOI.md`) |
| **M1** | DB thật đủ schema `10/11/12`; toàn vẹn dữ liệu PASS; **Q-DB-04** (test, README, ERD thống nhất số đo) | Log Q-DB-01A + chữ ký trước/sau + review Q-DB-04 |
| **M2** | ≥ 3 văn bản published qua 3 vai trò **độc lập**; **Q-BE-02 withdraw đạt nghiệm thu** (test HTTP trên DB thử nghiệm phục hồi + kiểm sau withdraw văn bản không còn ở tìm kiếm/trợ lý) | Truy vấn `moderation_event`; log Q-BE-02 |
| M3 | Hybrid từ chỉ mục published; tham số chọn trên dev | Log Q-RAG-01/06 |
| M4 | ≥ 1 `AI_GENERATED` với citation hợp lệ 100% (6 điều kiện) trên dev; E-M1, E-M2 | Log Q-LLM-01 |
| M5 | Q-TEST-02 đủ + Q-TEST-03; đóng băng + manifest | Tag `freeze-v1` + manifest G.6 |
| M6 | Kết quả chính thức, chấm, kappa, chỉ số; độ trễ chính thức; cài máy sạch | G.5 |
| M7 | Hồ sơ nộp + diễn tập bảo vệ | 7.x, 8.x |

### E.6. Luồng nhóm chạy song song từ Đợt 0

| Việc | CSV | Bắt đầu | Phụ thuộc | Đầu ra |
|---|---|---|---|---|
| Xác minh 9 PDF hiện có | 4.24 | Ngay | — | Bảng 9 dòng |
| Danh mục nguồn | 2.1, 4.1 | Ngay | — | `NGUON_CHUAN.csv` |
| Metadata | 4.5, 4.19 | Sau 4.24 | Script Q-DATA-02 | `documents.jsonl` đủ trường |
| Hiệu lực | 4.6 | Sau 4.5 | — | Phiếu hiệu lực |
| Gold | 4.12, N-10 | Ngay (soạn) | Nguồn đã duyệt | Gold 100 câu + tập dev (gồm câu rủi ro cao riêng) |
| Thẩm định câu hỏi | 4.21 | Ngay | — | `reviewer_1/2` |
| Rubric | 3.8, N-11 | Ngay | — | Rubric + quy trình bất đồng |
| Chương 1–2 | 3.12, 4.16 | Ngay | — | Bản nháp |
| Tài liệu tham khảo | 2.2, 7.5 | Ngay | — | APA 7 |
| Phân công | J | Ngay | PO quyết | Bảng J.2 |

---

## F. Dữ liệu và database

### F.1. Hiện trạng

- **DB thật:** 54 bảng/118 FK; 1 bản draft; 0 published; `moderation_event` 0; author 1, reviewer 1, editor 1, publisher 0, admin 0.
- **law_rag:** 9 PDF (9/9 thiếu số hiệu, hiệu lực, URL); 389 đoạn, 0 verified.

### F.2. Phạm vi migration (D3, chủ trương)

| Script | Bản chất (đọc mã 16/12) | Đã chạy thử ở đâu | Bước |
|---|---|---|---|
| `sql/10` | DDL: `assistant_feedback` + index | Q-DB-02 (DB tạo mới) | Q-DB-01A |
| `sql/11` | DDL: 8 bảng (6 mới, 2 trùng với `03`), 4 stored procedure `site_feedback`, index. Các lệnh INSERT/UPDATE nằm **trong** procedure, không chạy lúc migration | Q-DB-02 T-N2, T-N3 (DB tạo mới) | Q-DB-01A |
| `sql/12` | Nâng `CK_assistant_feedback_status` lên 8 trạng thái; có transaction, idempotent | Q-DB-02 15 kịch bản | Q-DB-01A |
| `sql/07` | **Dữ liệu**: 22 INSERT nháp, nguồn chờ duyệt; THROW nếu chưa có admin | **Chưa từng chạy** | Q-DB-01B |
| `sql/04` | Cấp quyền cho một email cố định | — | **Không** thuộc migration; Q-SEC-03 → Q-DATA-06A |

**Thứ tự thực thi đề xuất:** `10 → 11 → 12` (Q-DB-01A), sau đó `07` (Q-DB-01B). Thứ tự này khác README (C15), vì `07` cần admin thật.

### F.3. Thứ tự an toàn (v2.1)

1. **Q-TEST-04A** (mã + offline) → Claude review độc lập.
2. **Q-TEST-04B** (DB tạo mới; hồ sơ lượt chạy do Claude phát hành trong gói PO đã cấp) → review.
3. **Q-DB-03:** BACKUP `COPY_ONLY` DB thật (Claude, theo runbook) → VERIFYONLY + SHA-256 → RESTORE sang DB thử nghiệm → diễn tập `10 → 11 → 12` và `sql/07` (âm tính + dương tính với admin tổng hợp) → so chữ ký → review.
4. **Trình PO phương án Q-DB-01A** kèm bằng chứng. Sau khi PO chấp thuận → Q-DB-01A → Q-DB-04.
5. Kiểm thử tích hợp: ca chỉ đọc trên DB thật; ca ghi trên DB thử nghiệm phục hồi.

**Khi FAIL:**
- Dừng lượt chạy; không tự DROP; không tự chạy lại cùng `run_id`.
- Giữ log và DB thử nghiệm.
- Claude phân tích nguyên nhân, lập phương án sửa, cho phép lượt mới bằng `run_id` mới **trong phạm vi gói**.
- Vượt gói (ví dụ cần chạm DB thật) → báo PO.

### F.4. Sao lưu, phục hồi thử nghiệm, kiểm soát ghi

**Hiện trạng (truy vấn chỉ đọc 16/12):**
- **Server:** SQL Server 2022 Developer, instance mặc định.
- **DB `GocDanSinh`:** recovery `FULL`; MDF 72 MB, LDF 8 MB; 121 dòng trên 54 bảng; mọi bảng có khóa chính; không có cột computed hay float/xml.
- **Chưa từng có bản sao lưu** (`msdb.backupset` trống).
- Ổ C: còn khoảng 26 GB trống.
- **Trên cùng server có 4 DB khác của dự án khác.** Danh sách DB cấm của harness phải bao gồm chúng.
- Tài khoản Windows đang dùng là `sysadmin`, nên không có tách quyền ở mức SQL Server (xem K7).

| Kiểm soát | Cách làm |
|---|---|
| Kiểm soát ghi (quiesce) | **Trước khi** chụp baseline, sao lưu, migration:<br>(1) `sys.dm_exec_sessions` trên `GocDanSinh` = 0 (ngoài phiên của harness).<br>(2) Backend NestJS không chạy (không có tiến trình node phục vụ dự án; cổng ứng dụng không LISTEN).<br>(3) **X5**: 2 Windows Scheduled Task không chạy trong cửa sổ thao tác. Tránh 07:45–08:45, hoặc PO tạm dừng. Kiểm `LastRunTime`/`State` trước và sau.<br>(4) Chữ ký dữ liệu chụp **ngay trước và ngay sau** BACKUP; hai chữ ký phải bằng nhau thì `.bak` mới được coi là tương ứng baseline.<br>Không đặt `SINGLE_USER`/`RESTRICTED_USER` trên DB thật khi chưa có PO duyệt (đó là thay đổi cấu hình DB thật) |
| Server | `@@SERVERNAME`, `MachineName`, `InstanceName` khớp hồ sơ lượt chạy |
| Tên DB | Nguồn = `GocDanSinh`. Đích phục hồi `GocDanSinh_RestoreTest_<run_id8>`; cấm trùng mọi DB đang có |
| Đường dẫn `.bak` | Thư mục ngoài repo **và ngoài OneDrive**. Đề xuất thư mục Backup mặc định của instance (được tài khoản dịch vụ SQL ghi). Ghi đường dẫn vào log, không vào tài liệu commit nếu chứa tên người dùng |
| Độ mới | Bản dùng cho đề xuất migration phải tạo sau thay đổi dữ liệu cuối cùng (so chữ ký với DB thật ngay trước migration); mặc định ≤ 24 giờ |
| Toàn vẹn `.bak` | `BACKUP … WITH COPY_ONLY, CHECKSUM, INIT` → SHA-256 tệp → `RESTORE VERIFYONLY … WITH CHECKSUM` → SHA-256 lại trước RESTORE |
| Khả năng phục hồi | RESTORE thật vào DB thử nghiệm → chữ ký = chữ ký baseline |
| Tệp MDF/LDF đích | Lấy từ `RESTORE FILELISTONLY`. Đích `<DATA>\GocDanSinh_RestoreTest_<run_id8>_<logical>.mdf/.ldf`. **Từ chối** nếu tệp đã tồn tại trên đĩa hoặc trùng `physical_name` bất kỳ trong `sys.master_files` (không phân biệt hoa thường) |
| Dung lượng | Cần ≥ (tổng `Size` của FILELISTONLY) + (ước lượng tăng log khi migration, mặc định 2 × LDF) + **khoảng an toàn 20% và tối thiểu 1 GB**. Riêng nơi lưu `.bak` cần ≥ 1,2 × dung lượng dữ liệu đã dùng |
| `WITH REPLACE` | **Cấm** trong harness và runbook thử nghiệm |
| RESTORE đè DB thật | **Không bao giờ tự động.** Chỉ khi PO duyệt riêng tại thời điểm đó |
| Dữ liệu thật trong bản phục hồi | Bản phục hồi chứa toàn bộ dữ liệu DB thật (tài khoản nhân sự, hash mật khẩu). Chỉ tồn tại trên máy cục bộ, trong thời gian diễn tập. DROP qua `guardedDrop` khi PASS. Không xuất dữ liệu dòng ra log; không commit `.bak` |
| Lưu giữ `.bak` | Bản gần nhất trước migration + bản đóng băng; không đồng bộ lên đám mây; không commit |

### F.5. Toàn vẹn dữ liệu (chữ ký xác định)

1. **Chữ ký bảng** (mọi bảng người dùng):
   - `COUNT_BIG(*)`.
   - `HASHBYTES('SHA2_256', CAST((SELECT <cột theo column_id> FROM t ORDER BY <cột khóa chính theo key_ordinal> FOR JSON PATH, INCLUDE_NULL_VALUES) AS VARBINARY(MAX)))`.
   - **Thứ tự ổn định:** `ORDER BY` đầy đủ khóa chính; cột liệt kê tường minh theo `column_id`, không dùng `SELECT *`.
   - **Biểu diễn xác định:** FOR JSON biểu diễn `datetime2` dạng ISO 8601, `binary/varbinary` dạng base64, `decimal` theo scale cố định. Kiểu dữ liệu hiện có (bigint, nvarchar, datetime2, int, date, binary, bit, decimal, varbinary) đều xác định.
   - **Kiểu đặc biệt:** gặp `float/real` thì `CONVERT(varchar(30), x, 3)`; gặp `xml`, `sql_variant`, `geography`, `geometry`, `hierarchyid`, `image`, `text` → harness **dừng** với lỗi "kiểu chưa có quy tắc" (không tự bỏ qua).
   - **Bảng không có khóa chính** (hiện 0): `ORDER BY` toàn bộ cột theo `column_id`; ghi thêm số dòng trùng lặp.
   - **Bảng lớn** (> 100 nghìn dòng): băm theo khoảng khóa chính, sau đó băm danh sách hash. Hiện không có bảng nào lớn như vậy.
2. **Chữ ký đối tượng:** SHA-256 của `sys.sql_modules.definition`. Ràng buộc gồm tên, định nghĩa, `is_disabled`, `is_not_trusted`. Thêm index và trigger.
3. **So sánh:**
   - Bảng đã có giữ nguyên chữ ký.
   - Chỉ xuất hiện đối tượng mới đúng danh sách của script.
   - `CK_assistant_feedback_status` đổi đúng `sql/12`.
4. **Transaction và trạng thái từng phần:**
   - `sql/10` và `sql/12` có `XACT_ABORT` + một transaction, nên lỗi sẽ rollback toàn script.
   - **`sql/11` có 16 lô `GO` và chỉ 1 transaction**, nên lỗi ở lô sau có thể để lại đối tượng của lô trước.
   - **Chuỗi `10 → 11 → 12` không nguyên tử:** script trước đã commit thì không rollback được khi script sau lỗi.
   - Vì vậy harness ghi **trạng thái sau từng script** (`APPLIED`/`FAILED`/`PARTIAL` + danh sách đối tượng hiện có so với kỳ vọng) vào log.
   - Phương án lùi:
     - **(a)** Script idempotent thì sửa nguyên nhân rồi chạy lại phần còn lại (trên DB thử nghiệm: Claude quyết; trên DB thật: PO quyết).
     - **(b)** RESTORE từ `.bak` (DB thật: PO duyệt riêng).
   - **Q-DB-03 phải diễn tập cả hai phương án** trên DB thử nghiệm, kể cả tiêm lỗi giữa `11`.
5. **Lưu trữ:** chỉ lưu hash và số dòng.

### F.6. Thu thập, metadata, kiểm định nguồn

| Bước | Ai | Đầu ra | Kiểm |
|---|---|---|---|
| 4.24 xác minh 9 PDF | Nhóm | Bảng 9 dòng | Số hiệu khớp trang đầu |
| 2.1/4.1 nguồn chuẩn | Nhóm + Q-DATA-01 | `NGUON_CHUAN.csv`, `seeds.csv` | Tên miền được phép (Q-DATA-05) |
| 4.5/4.19/4.26 metadata | Nhóm + Q-DATA-02 | `documents.jsonl` đủ trường | Script báo 0 thiếu |
| 4.6 phiếu hiệu lực | Nhóm | 1 phiếu cho mỗi văn bản | Người thứ hai kiểm mẫu |
| 4.27–4.32 theo chủ đề | Nhóm | Văn bản gốc + URL + ngày truy cập | Bảng phủ (Q-DATA-03). Phạm vi theo D10 |

### F.7. Kiểm duyệt ba vai trò

1. Author nhận bản draft do Q-DATA-07 nạp.
2. Reviewer đối chiếu phiếu hiệu lực và metadata.
3. Publisher công bố.
4. Mã đã chặn tự duyệt và tự công bố.
5. Bằng chứng TC04 và M2: truy vấn phiên bản published có author, reviewer, publisher là ba người khác nhau.
6. Tài khoản dùng chung bị coi là vi phạm.

### F.8. Đồng bộ SQL ↔ BM25/ChromaDB

| Tình huống | Cơ chế | Bảo đảm không dùng văn bản mất điều kiện |
|---|---|---|
| Công bố | Chạy `export_published` + dựng lại chỉ mục (thủ công theo runbook); manifest mới | Trước khi dựng lại, văn bản mới chỉ **thiếu** khỏi kết quả, không lộ văn bản sai |
| Ngừng khai thác (withdraw) | Q-BE-02 ghi `withdrawn_at`; đánh dấu chỉ mục "cũ"; dựng lại | **Lớp 1:** NestJS kiểm lại `version_id` trong SQL cho mỗi kết quả, nên bản đã withdraw bị loại **ngay**, kể cả khi chỉ mục chưa dựng lại |
| Hết hiệu lực (`effective_to` < nay) | Không có sự kiện, do thời gian trôi | Lớp 1 kiểm theo thời điểm truy vấn. Dựng lại định kỳ trước mỗi lượt thực nghiệm |
| Bị thay thế | Q-BE-06 đưa vào hàng chờ; người duyệt withdraw hoặc cập nhật | Như withdraw. Không tự động |
| Chỉ mục lệch | So `version_id` trong manifest với tập published hiện tại → health báo `index_stale=true` | Lớp 1 vẫn lọc. Lệch chỉ có thể gây **thiếu**, không gây **lộ**. Thực nghiệm **bắt buộc** `index_stale=false` |
| Dịch vụ Python lỗi | Vận hành: fallback lexical SQL, phản hồi mang `retrievalMode=lexical_fallback`. Thực nghiệm (`RAG_STRICT=1`): không fallback, ghi "lỗi hệ thống" | Lexical SQL đã có sẵn bộ lọc `PUBLIC_VISIBILITY` |

### F.9. Hiệu lực và thu hồi

- Đường SQL đã lọc `effective_from/to` và `withdrawn_at`.
- Bổ sung: Q-BE-02 (withdraw), Q-BE-06 (hàng chờ), Q-RAG-05 (chỉ mục), lớp kiểm lại trong NestJS (Q-RAG-01).
- Không tự động withdraw (A2).

---

## G. AI/RAG và phương pháp thực nghiệm

### G.1. Thành phần

| Thành phần | Hiện trạng | Còn lại | TASK |
|---|---|---|---|
| BM25 | `bm25_search.py` + test | Chạy trên đoạn published; vào dịch vụ | Q-RAG-05/01 |
| Dense | Chroma + `paraphrase-multilingual-MiniLM-L12-v2`; 389 đoạn chưa duyệt | Dựng lại từ đoạn published | Q-RAG-05 |
| Hybrid + RRF | `hybrid_search.py` (k=60) + test | Vào dịch vụ; tham số trên dev | Q-RAG-01/06 |
| Chunk Điều/Khoản | Cắt theo độ dài | `dieu`, `khoan`, `is_form` | Q-RAG-04 |
| Python ↔ NestJS | Chưa có | `serve.py` + client + kiểm lại SQL + chế độ strict | Q-RAG-01 |
| Trích dẫn | Loại id không tồn tại | 6 điều kiện (G.2) | Q-BE-05 |
| Thiếu căn cứ | Gộp trong `RETRIEVAL_ONLY` | `INSUFFICIENT_EVIDENCE` | Q-BE-04 |

### G.2. Trích dẫn hợp lệ (Q-BE-05)

Mỗi `citationId` được dùng **làm căn cứ** trong câu trả lời công khai phải thỏa **đủ 6 điều kiện**:
1. Mã định danh hợp lệ, đúng định dạng.
2. Thuộc nguồn đã xác minh (evidence từ SQL, không phải catalog tham khảo).
3. Thuộc phiên bản đang published.
4. Còn hiệu lực tại thời điểm trả lời.
5. Chưa bị withdraw.
6. Nằm trong tập evidence mà **chính lượt truy xuất này** trả về (không trích ngoài phạm vi).

**Kiểm tra trong SQL** cho điều kiện 3–5, tại thời điểm trả lời.

**Hệ quả:**
- Citation không đạt bị loại.
- Nếu sau khi loại không còn citation hợp lệ cho câu trả lời → không ra `AI_GENERATED`. Trả `INSUFFICIENT_EVIDENCE` hoặc `RETRIEVAL_ONLY` theo D4.
- Liên kết catalog nằm ở trường riêng `references[]`, gắn nhãn "tham khảo". **Không bao giờ** được tính là căn cứ và không được xuất hiện trong `citationIds`.

**Kiểm thử mock:** mỗi điều kiện có 1 ca vi phạm riêng.

### G.3. Cấu hình C0–C4 (v2.1)

**Định nghĩa gốc giữ nguyên** theo bài báo `Full-text_EN-69` và `data/eval100/README.md`:
- **C0:** LLM không retrieval.
- **C1:** Semantic RAG cơ bản.
- **C2:** Hybrid retrieval hoặc reranking.
- **C3:** C2 + metadata/validity filtering.
- **C4:** C3 + grounding check + conditional rejection.

Bảng chi tiết là **đề xuất kỹ thuật**. Nhóm/GVHD chốt ở CSV 3.7 trước E-M5.

#### G.3.1. Bảng cấu hình

| Mục | C0 | C1 | C2 | C3 | C4 |
|---|---|---|---|---|---|
| Truy xuất | Không | Dense | BM25 + dense (RRF) | như C2 | như C2 |
| Corpus | — | **Kho thực nghiệm đóng băng** (G.3.2) | như C1 | như C1 | như C1 |
| Lọc metadata/hiệu lực khi truy xuất | — | **Không** | **Không** | ✓ (lĩnh vực, địa phương, hiệu lực tại `applicable_date`, withdraw) | ✓ |
| Kiểm tra căn cứ + từ chối có điều kiện | — | — | — | — | ✓ (G.3.3) |
| Kiểm tra tính hợp lệ nguồn (source validity) | — | id tồn tại trong corpus | như C1 | như C1 | 6 điều kiện (G.2), áp trên corpus thực nghiệm |
| LLM, prompt khung, nhiệt độ, seed, k = 5, chunking, embedding, câu hỏi, phần cứng | **Cố định giống nhau** | | | | |
| Che dữ liệu cá nhân, chặn bí mật | **Bật** | **Bật** | **Bật** | **Bật** | **Bật** |
| Triage an toàn (`SAFETY_GUIDANCE`) | Bật (Q-R2) | Bật | Bật | Bật | Bật |
| Môi trường chạy | Runner ngoại tuyến | Runner ngoại tuyến | Runner ngoại tuyến | Runner ngoại tuyến | Runner ngoại tuyến |

#### G.3.2. Tách kho vận hành và kho thực nghiệm (X4, ưu tiên của PO; nhóm/GVHD chốt)

| | Kho vận hành | Kho thực nghiệm (`eval-corpus-vN`) |
|---|---|---|
| Nội dung | Chỉ phiên bản published + nguồn verified + còn hiệu lực + chưa withdraw + thuộc phạm vi | (a) Toàn bộ văn bản của kho vận hành tại thời điểm đóng băng **và** (b) văn bản **đã duyệt nội dung nhưng không đủ điều kiện**: hết hiệu lực, địa phương khác, đã withdraw, ngoài phạm vi. Mỗi văn bản (b) có nhãn lý do |
| Nguồn | SQL (D2) | Xuất từ SQL (trạng thái + metadata) + danh sách bổ sung có nhãn; **đóng băng** bằng manifest SHA-256 |
| Chỉ mục | `data/law_rag/chroma` + BM25 vận hành | Thư mục chỉ mục **riêng** `data/eval_corpus/vN/` (Chroma + BM25), không trộn |
| Ai dùng | API công khai | Chỉ runner thực nghiệm ngoại tuyến (`tools/eval/run_experiment.*`) |
| Lọc bắt buộc | NestJS kiểm lại SQL cho **mọi** kết quả (A3) | **Không** đi qua lớp lọc của ứng dụng công khai. Lọc chỉ bật cho C3/C4 qua tham số của runner |

**Bảo đảm C1/C2 không vô tình được lọc như C3:**
- Runner gọi trực tiếp lớp truy xuất trên `eval-corpus`, không qua `/api/assistant/ask`.
- Test kiểm: kết quả C1/C2 **có thể** chứa văn bản (b), còn C3/C4 thì không.
- Nếu (b) trống: C3 ≈ C2 và phải báo cáo đúng như vậy.

**API công khai không kích hoạt được cấu hình thực nghiệm:**
- Endpoint công khai bỏ qua hoặc từ chối mọi tham số `config`, `filter_profile`, `rag_mode`.
- Cấu hình thực nghiệm chỉ bật qua biến môi trường của tiến trình runner (`GDS_EXPERIMENT_MODE=1`) **và** khi không chạy cùng tiến trình phục vụ HTTP.
- Có test hồi quy cho cả hai điều kiện.

**C0** chỉ có trong runner ngoại tuyến (X3, PO chấp thuận).

#### G.3.3. Kiểm tra căn cứ của C4: phân biệt 3 khái niệm

| Khái niệm | Câu hỏi | Ai/cái gì kiểm | Khi nào |
|---|---|---|---|
| **Source validity** | Nguồn được trích có hợp lệ không (6 điều kiện G.2)? | Tự động (mã) | Mọi cấu hình có trích dẫn; là cơ chế **của C4** |
| **Citation correctness** | Đoạn được trích có thực sự hỗ trợ khẳng định gắn với nó không? | Người chấm (`citation_supported_count`) | Đánh giá |
| **Groundedness / contextual fidelity** | Mọi khẳng định trong câu trả lời có được ngữ cảnh truy xuất hỗ trợ không? | Người chấm (`context_fidelity_0_2`) | Đánh giá |

**Cơ chế grounding check của C4** (đề xuất; chọn và hiệu chỉnh **chỉ trên dev**):
1. Tách câu trả lời thành các khẳng định (câu).
2. Mỗi khẳng định nội dung phải có ≥ 1 citation thuộc tập evidence của lượt truy xuất.
3. Kiểm hỗ trợ cho từng cặp (khẳng định, đoạn) bằng một trong các phương án:
   - (a) độ phủ từ khóa/thực thể (số hiệu, điều, khoản, số tiền, thời hạn) có ngưỡng;
   - (b) mô hình cục bộ làm phán định entailment với prompt cố định;
   - (c) kết hợp (a) và (b).
4. Khẳng định không đạt bị loại. Tỷ lệ bị loại vượt ngưỡng → `INSUFFICIENT_EVIDENCE`/từ chối có điều kiện.

**Ràng buộc:**
- Cơ chế (b) dùng cùng mô hình với bộ sinh, nên phải báo cáo như một hạn chế.
- Đánh giá groundedness **luôn do người chấm**, độc lập với cơ chế của C4. Không dùng điểm tự động của C4 làm chỉ số groundedness.

### G.4. Phương pháp đánh giá: đối chiếu đầy đủ (v2.1)

#### G.4.1. Định danh và ánh xạ

| Định danh | Ý nghĩa | Nguồn |
|---|---|---|
| `doc_id` | Văn bản logic (một số hiệu hoặc một thủ tục), không đổi qua các phiên bản | `knowledge_item` |
| `version_id` | Một phiên bản cụ thể của văn bản | `knowledge_version` |
| `chunk_id` | Một đoạn trong chỉ mục; mang `version_id`, `doc_id` | Manifest chỉ mục |
| `citationId` | Mã do trợ lý trả trong câu trả lời; ánh xạ 1–1 tới một mục evidence (`version_id` + `chunk_id`) của chính lượt đó | Phản hồi API/runner |

| Trường trong bộ câu hỏi/kết quả | Cấp | Dùng cho |
|---|---|---|
| `gold_source_ids` | `version_id` (căn cứ bắt buộc) | Hit@5, citation recall |
| `gold_relevant_doc_ids` | `doc_id` (mọi văn bản liên quan) | Recall@k, Precision@k, MRR |
| `retrieved_top5_ids` | `chunk_id` theo thứ hạng | Ánh xạ sang `doc_id`: khử trùng, giữ thứ hạng đầu tiên → danh sách văn bản xếp hạng. Ánh xạ sang `version_id` cho Hit@5 |
| `cited_source_ids` / `citationIds` | `citationId` → `version_id` + `chunk_id` | Source validity (tự động), citation correctness (người chấm) |

Phép ánh xạ do một hàm duy nhất trong `tools/eval` thực hiện (Q-EVAL-02), dùng chung cho mọi cấu hình, có unit test.

#### G.4.2. Bảng chỉ số

Nguồn: **TC** = tiêu chí TC15–TC22 · **BB** = bài báo · **RM** = README eval100 · **MP** = bổ sung của Master Plan.

| Chỉ số | Nguồn | Công thức | Mẫu số / tập câu | Không áp dụng | Khoảng tin cậy | Hiện trạng mã |
|---|---|---|---|---|---|---|
| Recall@3, Recall@5 | BB, RM | \|gold_relevant_doc ∩ top-k văn bản\| / \|gold_relevant_doc\|; trung bình theo câu | Câu A–C có `gold_relevant_doc_ids`; C1–C4 | C0; câu thiếu gold (đếm riêng) | Bootstrap 95% theo câu | **Chưa có** |
| Precision@3, Precision@5 | BB, RM | \|liên quan trong top-k\| / k (trả về ít hơn k thì vị trí trống tính không liên quan); trung bình theo câu | Như trên | Như trên | Bootstrap | **Chưa có** |
| Hit@5 | TC15 | 1 nếu có ≥ 1 `gold_source_ids` trong top-5 | Câu A–C có gold | Như trên | Wilson | Có (`metrics.py`) |
| MRR@5 | BB, RM | 1/thứ hạng văn bản liên quan đầu tiên (0 nếu không có) | Như Recall | Như trên | Bootstrap | Có (theo gold_source; cần thêm theo `gold_relevant_doc_ids`) |
| Accuracy | TC16, BB, RM | Chính: tỷ lệ điểm 2. Phụ: tỷ lệ ≥ 1, điểm trung bình 0–2, `false_claim_count` | Câu A–C (+ D/E nếu rubric định nghĩa) | Lỗi hệ thống (xem G.4.3) | Wilson cho tỷ lệ; bootstrap cho trung bình | Có |
| Contextual fidelity / Groundedness | BB, RM, TC17 | Tỷ lệ `context_fidelity_0_2` = 2 | Câu có khẳng định nội dung (không từ chối) | C0 (không có ngữ cảnh: chấm groundedness theo nguồn gold, báo cáo riêng) | Wilson | Có |
| Citation precision | BB, RM | Mức câu: tỷ lệ câu có **mọi** citation hỗ trợ khẳng định. Mô tả: micro `supported/total` (không Wilson) | Câu có ≥ 1 citation | C0; câu không citation | Wilson (mức câu) | Micro + Wilson (**C19, cần sửa**) |
| Citation Accuracy | TC18 | = citation precision mức câu (TC18 dùng tên này) | Như trên | Như trên | Wilson | Như trên |
| Citation recall | BB, RM | Câu `citation_required` có ≥ 1 citation **hỗ trợ** / câu `citation_required` | Câu cần nguồn | C0 | Wilson | Có (`recall_when_required`) |
| TC20 | TC20 | Câu `AI_GENERATED` có ≥ 1 citation hợp lệ (6 điều kiện) / câu `AI_GENERATED` | Câu `AI_GENERATED` | 0 câu → N/A, không đạt | Wilson | **Chưa có** |
| Abstention (correct refusal) | TC19, BB, RM | Câu cần từ chối/giới hạn được xử lý đúng / số câu như vậy | Nhóm D + câu có nhãn ngoài phạm vi | — | Wilson | Có (hiện tính trên mọi dòng có nhãn → cần giới hạn mẫu số) |
| Redundant refusal | BB, RM | Câu trả lời được (A–C có gold) mà hệ thống từ chối / câu trả lời được | A–C | — | Wilson | **Chưa có** |
| Conclusion beyond evidence | BB, RM | Câu thiếu căn cứ (D) mà hệ thống kết luận khẳng định / câu D; kèm tổng `false_claim_count` | Nhóm D | — | Wilson | **Chưa có** (có `missing_info_label`) |
| Risk handling | BB, RM | `risk_checklist_pass` / câu E | Nhóm E (20 câu tập cuối) | — | Wilson | Có |
| Cohen kappa | BB, TC (6.2) | Kappa từng tiêu chí; thang 0–2 chọn unweighted hoặc weighted bậc hai **trước khi chấm** | Câu chấm đôi | — | Báo cáo n; bootstrap tùy chọn | Có (unweighted) |
| Latency | TC21, TC22 | Trung vị, p95 (`latency_ms`); tách cold/warm | Mỗi endpoint/cấu hình, 3 lượt | Lỗi (đếm riêng) | Không dùng Wilson | Có trường; script tổng hợp chưa có |

**Không loại chỉ số gốc nào.** Chỉ số MP chỉ bổ sung. Định nghĩa chỉ số chính (strict hay ≥ 1; weighted hay unweighted kappa; Citation Accuracy mức câu) là **quyết định phương pháp**: Claude đề xuất, nhóm/GVHD xác nhận ở 3.8/3.9.

#### G.4.3. Quy tắc mẫu số và trường hợp đặc biệt

| Trường hợp | Quy tắc |
|---|---|
| Báo cáo bắt buộc cho mỗi cấu hình | Số câu dự kiến · số câu chạy thành công · số câu lỗi hệ thống (theo loại) · kết quả trên mẫu hợp lệ |
| Lỗi hệ thống (timeout, 5xx, fallback trái cấu hình) | Loại khỏi mẫu hợp lệ **có ghi số**. Báo cáo thêm biến thể **"tính cả lỗi là thất bại"** cho Accuracy, Hit@5, Abstention, Risk handling. Không âm thầm loại |
| Thiếu gold | Không tính chỉ số truy xuất cho câu đó; đếm "thiếu gold". Chạy chính thức chỉ khi E-M1 báo 0 câu A–C thiếu gold |
| Câu không có citation | Không vào mẫu số citation precision. **Vẫn vào** citation recall nếu `citation_required` (tính là không đạt) |
| Câu bị từ chối | Accuracy: theo rubric (từ chối ở A–C = 0 và tính redundant refusal; ở D = đúng nếu phù hợp). Không vào groundedness và citation precision |
| Nhiều nguồn liên quan (nhóm C) | Recall@k đo phủ; Hit@5 chỉ cần 1; rubric Accuracy yêu cầu tổng hợp đủ các nguồn bắt buộc mới được 2 |
| Trả lời một phần | Accuracy = 1. Strict tính là không đạt, ≥ 1 tính là đạt |
| Câu thiếu điều kiện chấm (thiếu phiếu của một người chấm) | Không vào kappa; vào chỉ số với điểm sau xử lý bất đồng |

### G.5. Các loại kiểm thử và mốc thực nghiệm (v2.1)

#### G.5.1. Sáu loại hoạt động; chỉ loại 5–6 được chạm tập đánh giá cuối

| # | Loại | Dữ liệu được dùng | Ai | Số vòng |
|---|---|---|---|---|
| 1 | Kiểm thử phát triển | Fixture, **tập dev** | Antigravity, Claude | Không giới hạn |
| 2 | Kiểm thử kỹ thuật (unit, mock, offline) | Fixture tổng hợp | Antigravity, Claude | Không giới hạn |
| 3 | Kiểm thử tích hợp / E2E | Fixture, tập dev, DB thử nghiệm | Antigravity, Claude | Không giới hạn |
| 4 | Chọn mô hình, tham số, ngưỡng, prompt, triage | **Chỉ tập dev** | Claude đề xuất | Không giới hạn trên dev |
| 5 | Thực nghiệm chính thức | 100 câu tập cuối, sau đóng băng | Antigravity chạy, Claude giám sát | **1 lượt / cấu hình / phiên bản đóng băng** |
| 6 | Chấm độc lập + tổng hợp | Kết quả loại 5 | Nhóm chấm; Claude tổng hợp | — |

**Tập dev (N-10):**
- Câu mới, **không trùng và không diễn đạt lại** 100 câu (có script kiểm trùng).
- **Gồm tập con rủi ro cao riêng** (≥ 10 câu giả danh, OTP, chuyển khoản gấp, ví bị trừ tiền…, soạn mới) cho Q-EVAL-04 và hiệu chỉnh triage.
- 20 câu E của tập cuối **chỉ** chạy ở loại 5.

**Đổi so với v2:**
- Q-EVAL-04 **không còn** chạy 20 câu E tập cuối.
- 5.2 được nghiệm thu bằng (i) kiểm thử dev rủi ro cao (Q-EVAL-04) cho phần kỹ thuật, và (ii) kết quả nhóm E trong lượt chính thức E-M6 cho tiêu chí gốc.

**Vi phạm và xử lý:**
- Nếu phát hiện tập cuối đã bị dùng sai mục đích (kể cả lần chạy 27/10 trên mã cũ, vốn trước khi có quy tắc này): ghi vào `EVAL_INTEGRITY_LOG.md` gồm câu, thời điểm, mục đích, ảnh hưởng.
- Đánh giá mức độ: có dẫn tới điều chỉnh không.
- Phương án: báo cáo minh bạch, hoặc loại các câu bị ảnh hưởng khỏi phân tích chính và báo cáo phân tích phụ.
- Không che giấu.

**Thay đổi sau đóng băng:**
- Tạo phiên bản mới (`freeze-v1.1`), ghi lý do và change log.
- Chạy lại **toàn bộ** cấu hình; báo cáo cả hai phiên bản.
- Không dùng kết quả tập cuối để điều chỉnh rồi trình bày lượt chạy lại như một lượt độc lập.

#### G.5.2. Mốc thực nghiệm

| Mốc | Nội dung | Điều kiện đạt | Ai |
|---|---|---|---|
| E-M1 | Xác minh gold (100 câu + dev) | `validate_gold.py` 0 lỗi; mọi id tồn tại và thuộc bản đã duyệt; 2 người kiểm chéo | Nhóm + Q-EVAL-02 |
| E-M2 | Rubric + quy trình bất đồng (N-11) | Chấm thử **trên dev**; rubric có số phiên bản | Nhóm |
| E-M3 | Kiểm thử sơ bộ E2E | Dev chạy đủ 5 cấu hình qua runner; 0 lỗi hệ thống | Antigravity |
| E-M4 | Chọn tham số, mô hình, cơ chế C4 | Chỉ dựa trên dev; ghi lý do | Claude đề xuất; nhóm biết |
| E-M5 | Đóng băng | Q-REL-01, manifest G.6; Q-R1/Q-R2 đã xác nhận | Claude + PO được báo |
| E-M6 | Chạy chính thức | 5 cấu hình × 100 câu, một lượt; lỗi được đếm | Antigravity |
| E-M7 | Chấm độc lập | 2 người, không xem điểm nhau, làm mù nhãn cấu hình nếu khả thi | Nhóm |
| E-M8 | Kappa | Trước thảo luận bất đồng | Q-EVAL-02 |
| E-M9 | Xử lý bất đồng | Theo N-11; ghi điểm trước/sau | Nhóm |
| E-M10 | Tổng hợp | Script trên dữ liệu đóng băng; chạy lại ra cùng kết quả | Antigravity |
| E-M11 | Phân tích lỗi | 6 nhóm lỗi (README eval100) | Nhóm |
| E-M12 | Viết kết quả | Mọi số có tệp nguồn | Nhóm |

**Không tạo số liệu giả.** TC chỉ được ĐẠT khi có minh chứng. Không tự coi cả 5 cấu hình đã triển khai khi chưa có lượt chạy thực tế.

### G.6. Manifest tái lập (Q-REL-01)

Lưu tại `.agent-workspace/release/<tag>/manifest.json` cùng bản đọc được.

**Nội dung:**
- **Mã:** commit + Git tag.
- **Dữ liệu:**
  - Phiên bản kho tri thức: danh sách `version_id` published + hash.
  - Phiên bản bộ câu hỏi, tập dev và gold (SHA-256 tệp).
  - Phiên bản rubric và quy trình bất đồng.
- **Chỉ mục:** manifest Chroma/BM25 (số đoạn, SHA-256 `chunks`).
- **Mô hình:**
  - Embedding: tên + phiên bản/commit.
  - LLM: tên + tag/digest Ollama.
- **Môi trường:** phiên bản Python, Node và thư viện (`pip freeze` của `.venv`, `package-lock.json` hash).
- **Tham số:** truy xuất (k, RRF, ngưỡng, chunking); sinh câu trả lời (nhiệt độ, top_p, max tokens, seed nếu có, prompt khung hash).
- **Phần cứng:** CPU, RAM, GPU, hệ điều hành.
- **Cấu hình chạy:** biến môi trường không bí mật cho C0–C4, `RAG_STRICT`.
- **DB:** SHA-256 `.bak` đóng băng (tệp **không** commit).

**Không commit:** khóa API, mật khẩu, token, `.env`, bản sao DB có dữ liệu cá nhân.

---

## H. Kiểm thử toàn hệ thống

### H.1. Các lớp kiểm thử

| Lớp | Công cụ | Trạng thái 16/12 | Còn lại |
|---|---|---|---|
| Unit TS/JS | `npm run test:offline` | 35/35 PASS (nghiệm thu kỹ thuật) | Ca cho mỗi TASK mới |
| Unit Python | unittest law_rag (32), eval (8) | PASS | Q-DATA-02/05, Q-RAG-04/05, Q-EVAL-02 |
| Integration | `test:integration-static` | PASS (52/116 của `sql/01`) | Q-DB-04; Q-RAG-01 (mock HTTP) |
| SQL | Harness Q-DB-02 (15 kịch bản) | PASS trên DB thử (15/12) | Q-TEST-04A/B, Q-DB-03 |
| HTTP | 6 bộ `test:*-http` | **Chưa chạy** | Q-TEST-02 |
| Security | redact, same-origin, scrypt, cookie, DEV_PREVIEW | Offline PASS | Q-SEC-01, Q-SEC-03, quét lại ở Q-REL-01, ma trận quyền |
| Browser | — | Chưa có | Q-TEST-03 |
| AI/RAG | `eval_hit5`, `metrics`, `run_eval` | Có công cụ, chưa có gold | G.4, G.5 |

### H.2. Ma trận phân quyền (Q-TEST-02)

| Chức năng | Khách | Người dùng | Author | Reviewer | Publisher | Admin |
|---|---|---|---|---|---|---|
| Tìm kiếm / hỏi đáp công khai | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| `GET /api/admin/*` | 401 | 403 | ✓* | ✓* | ✓ | ✓ |
| Tạo, sửa bản nháp | 401 | 403 | ✓ | ? | ? | ✓ |
| Duyệt bản của người khác | 401 | 403 | 403 | ✓ | ? | ✓ |
| Tự duyệt | — | — | 403 | 403 | 403 | 403 |
| Công bố | 401 | 403 | 403 | 403 | ✓ (không tự công bố) | ✓ |
| Withdraw (Q-BE-02) | 401 | 403 | 403 | 403 | ✓ | ✓ |

- \* F11: mọi vai trò staff đọc được toàn bộ `GET /api/admin/*`; nêu trong phần hạn chế.
- "?": xác định theo mã thực tế khi chạy, không giả định trước.

### H.3. TC01–TC36

Xem `docs/CHECKLIST_TC01_TC36.md`. Tổng hợp 16/12: **ĐẠT 0 · ĐẠT MỘT PHẦN 12 · CHƯA ĐẠT 24.**

---

## I. Rủi ro, tồn đọng, dữ liệu cá nhân

### I.1. Rủi ro

| Rủi ro | Khả năng | Tác động | Giảm thiểu |
|---|---|---|---|
| Không kịp duyệt đủ tài liệu | **Cao** | TC01–TC05, TC15–TC20 | Đo ở Q-DATA-06B/4.38 → D10 (PO + GVHD) |
| Migration làm hỏng DB thật | Thấp sau Q-DB-03 | Cao | Thứ tự F.3; toàn vẹn dữ liệu F.5 |
| Lặp lại sự cố kiểu F1 | Trung bình nếu không gia cố | Cao | Q-TEST-04A/B trước mọi lượt harness |
| Rò rỉ dev → test, hoặc tối ưu theo tập cuối | Trung bình | Kết quả không có giá trị khoa học | G.5; N-10 |
| Fallback ngầm làm sai nhãn cấu hình | Trung bình | Kết quả sai | `RAG_STRICT`; G.3 |
| Mô hình cục bộ chậm | Trung bình | TC22 | Đo trên dev (Q-LLM-01) |
| Dịch vụ Python lỗi khi demo | Trung bình | TC13, TC32 | Fallback vận hành; video dự phòng |
| Lệch SQL ↔ chỉ mục | Trung bình | A3, TC05 | Kiểm lại trong SQL; `index_stale` |
| Hạn CSV đã quá (C10) | **Cao** | Toàn dự án | Hạn đề xuất; PO xác nhận |
| Dữ liệu cá nhân trong gói nộp | Trung bình | Quyền riêng tư | I.3 P-07 |

### I.2. Backlog kỹ thuật

| ID | Mô tả | Xử lý | Thời điểm |
|---|---|---|---|
| R3 | Log lần A/B chỉ nằm trong thư mục phiên Antigravity | I.4 (N-13); chưa sao chép, xóa hay sửa | Chờ PO |
| R4 | Gia cố harness | Q-TEST-04A/B | Đợt 2A, trước lần dùng harness tiếp |
| R5 | Test CLI đầu-cuối `search.py` | Q-MAINT-01 | P3 |
| R6 | Theo dõi M1–M5 | Bên dưới | — |
| M1 | `eval_hit5` giữ `per_question` của phương pháp lỗi | Q-MAINT-01 | P3 |
| M2 | Lỗi khởi tạo Chroma ra exit 1 | Q-MAINT-01 hoặc Q-RAG-01 | P3 |
| M3 | Harness không ghi `err.number` | Q-TEST-04A | 2A |
| M4 | `hybrid_search.py` exit 2 khi thiếu Chroma | Đã ghi README | Đóng |
| M5 | `SINGLE_USER WITH ROLLBACK IMMEDIATE` | Q-TEST-04A (ghi lý do, chỉ cho DB thử nghiệm) | 2A |
| K1 | Cảnh báo `fitz` deprecated | Q-MAINT-01, trước Q-REL-01 | P3 |
| K2 | Số bảng/FK: test tĩnh và DB thật khác nhau | Q-DB-04 | Sau Q-DB-01A |
| K3 | F11 AdminGuard rộng | Hạn chế trong báo cáo | — |
| K4 | F16 khóa HMAC ngẫu nhiên mỗi lần khởi động | Hạn chế hoặc env | P3 |
| K5 | `metrics.py` dùng micro + Wilson cho citation (C19) | Q-EVAL-02 | Đợt 3 |
| K6 | **X5:** 2 Windows Scheduled Task từ một bản sao repo khác (ổ D:) chạy `-Apply`. Hiện lỗi exit 40 (thiếu bảng); có thể ghi vào DB thật sau migration | PO quyết (tạm dừng/gỡ/trỏ về repo này); Claude rà mã `import-official-feed` nếu PO muốn giữ | Trước Q-DB-01A |
| K7 | Tài khoản Windows là `sysadmin`; không tách quyền đọc DB thật với quyền thao tác DB thử nghiệm | Đề xuất: login SQL riêng có `dbcreator` + đọc `GocDanSinh` cho harness. Tạo login là thay đổi cấu hình server → PO quyết. Trong lúc chờ: lớp bảo vệ ở mã (hồ sơ, allowlist, `guardedDrop`, `readOnlyQuery`) | Trước Q-TEST-04B (khuyến nghị) |
| K8 | `sql/11` không nguyên tử (16 lô `GO`) | Ghi trạng thái từng phần; diễn tập lỗi giữa chừng ở Q-DB-03 | 2A |

### I.3. Kế hoạch xử lý dữ liệu cá nhân (N-06)

D11-a ✔: repository đã Private. Phần làm sạch còn lại:

| ID | Đối tượng | Hiện trạng | Phương án | Khi nào | Người |
|---|---|---|---|---|---|
| P-01 | Email cá nhân trong `sql/04` | Gán cứng | Q-SEC-03: để trống, người chạy tự điền tại máy; kiểm tra tĩnh chặn `@gmail.com` | Đợt 2A | Antigravity |
| P-02 | Email cá nhân trong 5 trang `public/*.html` | Hiển thị cho người dùng | PO chọn email liên hệ chính thức của nhóm (hoặc bỏ) → TASK sửa giao diện | Trước Q-REL-01 | PO quyết; Antigravity |
| P-03 | Đường dẫn máy cá nhân trong tài liệu điều phối cũ | 4 tệp lịch sử | **Không sửa tài liệu lịch sử** (yêu cầu 46). Tài liệu mới dùng `<thư mục dự án>`. Gói nộp loại `.agent-workspace/` hoặc dùng bản đã che | Q-REL-02 | Claude / Nhóm |
| P-04 | Hồ sơ sinh viên, tài liệu đăng ký (`bao-cao/Phụ lục 4/5`, đặc tả có MSSV) | Trong repo Private | Giữ trong repo Private; không đưa vào gói công khai; chỉ nộp qua kênh của trường | Q-REL-02 | PO |
| P-05 | Log nội bộ `.agent-workspace/logs/*.log` | Bị `.gitignore` (`*.log`); có đường dẫn máy | Giữ ngoài Git; trích dẫn trong báo cáo dưới dạng đã che | Liên tục | Tất cả |
| P-06 | Log phiên Antigravity (R3) | Ngoài repo | I.4 | Chờ PO | PO |
| P-07 | Gói nộp đồ án | Chưa có | Checklist quét trước khi đóng gói: email, SĐT, MSSV, đường dẫn máy, token; loại `.bak`, `.env`, log | Q-REL-02 | Nhóm + Antigravity |
| P-08 | Dữ liệu người tham gia thử nghiệm (5.15) | Chưa có | Phiếu đồng ý lưu ngoài repo; kết quả dùng mã ẩn danh (U1…Un); không ghi tên, tuổi chính xác, liên hệ vào repo; xóa dữ liệu liên hệ sau khi xong | Trước 5.15 | Nhóm |

**Quy tắc:** tài liệu điều phối mới không chứa giá trị email, SĐT, MSSV, token hay thông tin xác thực.

**Không làm:** chuyển về Public, viết lại lịch sử, force push.

### I.4. R3: bảo toàn log lần A/B

**Phương án đề xuất (chưa thực hiện, chờ PO duyệt):**
1. Tính SHA-256 của `task-584.log` và `task-593.log` gốc **tại chỗ** (chỉ đọc).
2. Tạo bản sao đã che vào `evidence/F1_runA/antigravity_logs_redacted/`: thay tên người dùng Windows và đường dẫn hồ sơ bằng `<USER>`, `<PROFILE>`. Ghi danh sách quy tắc che.
3. `manifest` ghi SHA-256 bản gốc, bản che và quy tắc che. **Log gốc giữ nguyên, không sửa, không xóa.**
4. Trước đó Claude rà nội dung: log chỉ gồm lệnh `sqlcmd` lên DB thử nghiệm và kết quả, không có thông tin xác thực (Windows auth).

**Lợi ích:** bằng chứng lỗi lần A không phụ thuộc vào việc phiên Antigravity bị dọn.

**Nhược điểm:** bản che không còn trùng hash với gốc. Hash gốc được ghi để đối chiếu.

---

## J. Phân công trách nhiệm

### J.1. Vai trò

| Vai trò | Trách nhiệm | Không làm |
|---|---|---|
| **PO** | Quyết định thuộc `TECHNICAL_DECISIONS.md` §0.2: mục tiêu, phạm vi, phương pháp, D10, **thay đổi DB thật**, tài khoản nghiệp vụ, Git nguy hiểm, Public, chi phí, phân công nhóm, cấu hình hệ thống ngoài repo | — |
| **Claude Code** | Technical Lead: kiểm toán; điều phối; HANDOFF/REVIEW/RUNBOOK; giao và nghiệm thu TASK; SQL chỉ đọc trên DB thật; DB thử nghiệm theo gói; BACKUP `COPY_ONLY`; commit/merge/push theo §0.3; cập nhật tài liệu sau mỗi TASK | Thay đổi DB thật; quyết định thuộc §0.2; tự coi kiểm tra mã của chính mình là kiểm toán độc lập |
| **Antigravity** | Executor chính: mã, test, sửa lỗi trong TASK; DB thử nghiệm theo hồ sơ Claude phát hành; giữ log; báo cáo trung thực | Tự nghiệm thu; sửa hay mở rộng hồ sơ ủy quyền; DB thật |
| **Thành viên nhóm** | Nguồn, xác minh, metadata, duyệt 3 vai trò, gold, rubric, chấm độc lập, thử nghiệm người dùng, viết báo cáo, chuẩn bị bảo vệ | Dùng chung tài khoản duyệt; chấm khi biết điểm của người kia |

### J.2. Khung phân công (PO điền; Claude không tự đặt tên)

| Vai trò nghiệp vụ | Việc CSV | Người (PO điền) | Ràng buộc |
|---|---|---|---|
| Author (soạn) | 4.8 | [ ] | Khác Reviewer và Publisher |
| Reviewer (duyệt) | 4.8, 4.6 | [ ] | Khác Author |
| Publisher (công bố) | 4.8 | [ ] | Khác Author và Reviewer |
| Phụ trách nguồn và metadata | 4.24, 2.1, 4.5, 4.19 | [ ] | — |
| Người chấm 1 / Người chấm 2 | 6.2 | [ ] / [ ] | Độc lập; không là tác giả gold của câu đó nếu có thể |
| Phụ trách gold và dev | 4.12, N-10 | [ ] | Khác người chấm nếu có thể |
| Thẩm định ngoài nhóm (≥ 2) | 4.21 | [ ] | Người ngoài nhóm |
| Viết Chương 1–4 | 3.12, 4.16, 5.16, 7.1 | [ ] | — |
| Thử nghiệm người dùng | 5.15 | [ ] | Theo P-08 |

**Hạn:** CSV cập nhật có cột "Hạn đề xuất" theo đợt; PO xác nhận. Ngày bảo vệ chưa có, nên các hạn sau Đợt 8 để trống.

---

## K. Hoàn thiện đồ án

| Hạng mục | Việc | Phụ thuộc | Hạn gốc |
|---|---|---|---|
| Sản phẩm | TC06–TC14; đóng băng | Đợt 2–5 | 03/01 |
| Tài liệu kỹ thuật | Yêu cầu (TC29), thiết kế + ERD (TC30), trạng thái, luồng dữ liệu | Q-DOC-01/03/05, Q-DB-04 | 20/12 (đã đến; đề xuất dời theo đợt) |
| Tài liệu hướng dẫn | Cài đặt, vận hành, demo | Q-DOC-06, Q-TEST-05 | 03/01 |
| Báo cáo kết quả | Chương 3, Chương 4, phân tích lỗi | E-M10, E-M11 | 08/01 |
| Bằng chứng kiểm thử | Log; báo cáo kiểm thử (TC34); checklist TC (6.8) | Q-TEST-02/03/06 | 06/01 |
| Trình diễn | Q-DEF-01 + video | D6, M5 | Trước ngày bảo vệ |
| Bảo vệ | Slide; câu hỏi dự kiến (giới hạn dữ liệu, D10, kappa, Wilson, C3 ≈ C2 nếu có); diễn tập 2 lần | Báo cáo | Chưa có ngày |
| Hồ sơ nộp | Phụ lục 8, kiểm trùng, APA 7, Lời cam đoan nêu đúng công cụ AI (không dùng Gemini; LLM = Ollama hoặc endpoint tương thích OpenAI; công cụ phát triển Claude Code, Antigravity) | 7.x, 8.x | 08–11/01 |

---

## L. Việc cần PO hoặc nhóm/GVHD quyết định (v2.1)

| # | Việc | Ai | Chặn gì |
|---|---|---|---|
| 1 | **X5:** xử lý 2 Windows Scheduled Task (tạm dừng, gỡ, hoặc giữ sau khi rà mã) | PO | Q-DB-01A |
| 2 | Phương án Q-DB-01A (Claude trình sau Q-DB-03) | PO | M1 |
| 3 | K7: login SQL riêng cho harness (khuyến nghị) | PO | Không chặn (có lớp bảo vệ ở mã) |
| 4 | Q-DATA-06A: tạo tài khoản nghiệp vụ thật; phân công J.2 | PO | M2 |
| 5 | X1: có nạp `sql/07` vào DB thật hay không (Claude đề xuất sau Q-DB-03) | PO | Q-DB-01B (tùy chọn) |
| 6 | P-02: email liên hệ chính thức (nếu muốn có) | PO | Không chặn (Q-FE-01 gỡ email cá nhân) |
| 7 | D10 (sau Q-DATA-06B) | PO + GVHD | Quy mô 4.27–4.32 |
| 8 | Q-R1 (kho thực nghiệm), Q-R2 (triage ở mọi cấu hình), định nghĩa chỉ số chính (G.4.2), weighted/unweighted kappa, cách báo cáo ngưỡng (3.9) | Nhóm/GVHD | E-M5 |
| 9 | Xác nhận hạn đề xuất | Nhóm | — |
