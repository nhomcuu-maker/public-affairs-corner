# AI_TASK_PROMPT_LIBRARY — Thư viện prompt giao việc (Q-PLAN-02)

- **Dùng thế nào:** PO sao chép nguyên khối trong ô code, dán vào Claude Code hoặc Antigravity. Prompt "DỰ THẢO" phải được Claude cập nhật mục 0 trước khi giao.
- **Không tự kích hoạt:** thư viện chỉ chuẩn bị nội dung; không prompt nào được gửi tự động. Antigravity không tự nghiệm thu; Claude nghiệm thu theo TECHNICAL_DECISIONS §0.1.
- **Phân loại:** DÙNG NGAY · DỰ THẢO chờ tiên quyết · CẦN PO PHÊ DUYỆT · CẦN CẬP NHẬT THEO BASELINE TƯƠNG LAI (một prompt có thể mang nhiều nhãn).

## Mục lục

- **DÙNG NGAY**
  - [AG-04A-FIX — Q-TEST-04A](#ag-04a-fix)
  - [AG-DATA04 — Q-DATA-04](#ag-data04)
  - [CL-04A-ACC — Q-TEST-04A](#cl-04a-acc)
  - [CL-VERIFY-RO — X5-CTRL](#cl-verify-ro)
  - [AG-DATA05 — Q-DATA-05](#ag-data05)
  - [CL-GV — E-M2](#cl-gv)
  - [CL-DOC05 — Q-DOC-05](#cl-doc05)
  - [AG-SEC03 — Q-SEC-03](#ag-sec03)
  - [CL-DEVCHECK — N-10](#cl-devcheck)
  - [AG-BE04 — Q-BE-04](#ag-be04)
  - [AG-TEST03 — Q-TEST-03](#ag-test03)
  - [CL-DOC01 — Q-DOC-01](#cl-doc01)
  - [AG-SEC01 — Q-SEC-01](#ag-sec01)
  - [AG-MAINT01 — Q-MAINT-01](#ag-maint01)
  - [AG-DOC03 — Q-DOC-03](#ag-doc03)
- **CẦN PO PHÊ DUYỆT**
  - [AG-GIT — Q-DOC-04](#ag-git)
  - [CL-DB01A — Q-DB-01A](#cl-db01a)
  - [AG-DATA07 — Q-DATA-07](#ag-data07)
  - [AG-TEST02 — Q-TEST-02](#ag-test02)
  - [AG-LLM01 — Q-LLM-01](#ag-llm01)
  - [AG-REL01 — Q-REL-01](#ag-rel01)
  - [AG-REL02 — Q-REL-02](#ag-rel02)
  - [AG-DATA09 — Q-DATA-09](#ag-data09)
- **DỰ THẢO — CHỜ TIÊN QUYẾT / CẬP NHẬT BASELINE**
  - [AG-04B — Q-TEST-04B](#ag-04b)
  - [CL-DB03 — Q-DB-03](#cl-db03)
  - [AG-DATA02 — Q-DATA-02](#ag-data02)
  - [AG-DB04 — Q-DB-04](#ag-db04)
  - [AG-BE02 — Q-BE-02](#ag-be02)
  - [AG-RAG04 — Q-RAG-04](#ag-rag04)
  - [CL-D10 — Q-DATA-06B](#cl-d10)
  - [AG-RAG05 — Q-RAG-05](#ag-rag05)
  - [AG-RAG01 — Q-RAG-01](#ag-rag01)
  - [AG-BE05 — Q-BE-05](#ag-be05)
  - [AG-RAG06 — Q-RAG-06](#ag-rag06)
  - [AG-EVAL05 — Q-EVAL-05](#ag-eval05)
  - [AG-EVAL02 — Q-EVAL-02](#ag-eval02)
  - [AG-DATA03 — Q-DATA-03](#ag-data03)
  - [AG-EVAL03 — Q-EVAL-03](#ag-eval03)
  - [AG-TEST06 — Q-TEST-06](#ag-test06)
  - [AG-DOC06 — Q-DOC-06](#ag-doc06)
  - [AG-FE01 — Q-FE-01](#ag-fe01)
  - [AG-GOV02 — Q-GOV-02](#ag-gov02)
  - [AG-FE02 — Q-FE-02](#ag-fe02)
  - [AG-BE06 — Q-BE-06](#ag-be06)
  - [AG-EVAL04 — Q-EVAL-04](#ag-eval04)

## DÙNG NGAY

### AG-04A-FIX

- **TASK:** Q-TEST-04A · **Dòng CSV:** N-02
- **Nhãn:** DÙNG NGAY

```text
LỆNH BỔ SUNG BẰNG CHỨNG AG-04A-FIX — Q-TEST-04A (gia cố SQL harness)

## 1. Mục tiêu
Bổ sung bằng chứng E1–E10 để Claude nghiệm thu Q-TEST-04A. KHÔNG mở rộng phạm vi, KHÔNG chạy SQL thật.

## 2. Bối cảnh
Commit `a94a4dd` trên nhánh cục bộ `dot2a/q-test-04a` (7 tệp trong `tools/`, `.gitignore`, `package.json`). Log `.agent-workspace/logs/dot2a_q-test-04a_*` cho thấy offline 36/36, safety 25/25, dry-run 0 sqlcmd. Thiếu báo cáo HANDOFF §9 dạng văn bản. Dòng CSV: N-02.

## 3. Baseline và nhánh
Tiếp tục trên `dot2a/q-test-04a`. Nếu phải sửa mã: commit MỚI trên nhánh này, KHÔNG amend `a94a4dd`, KHÔNG rebase, KHÔNG merge.

## 4. Tài liệu cần đọc
- `.agent-workspace/DOT2A.md › HANDOFF_Q-TEST-04` (§5, §7, §8 Phần A, §9, §10)
- `.agent-workspace/KE_HOACH_TONG_THE.md › PROJECT_EXECUTION_MASTER_PLAN` §8.4

## 5. Phạm vi tệp được sửa (chỉ khi cần để đáp ứng E6–E8)
- tools/sql-test/harness-core.cjs · tools/sql-test/q-db-02-harness.cjs · tools/test-sql-harness-safety.cjs

## 6. Không được làm
- Không sửa tệp ngoài danh sách; không cài gói; không chạy sqlcmd/SQL trên bất kỳ DB nào trừ khi có hồ sơ lượt chạy do Claude phát hành; không sửa `bao-cao/`; không đọc/in `.env`; không commit lên `main`; không tự nghiệm thu; không ghi email, SĐT, MSSV, đường dẫn hồ sơ người dùng vào commit/báo cáo.
- Không phát hành hay tạo hồ sơ lượt chạy thật trong `tools/sql-test/approvals/`.

## 7. Yêu cầu — nộp đủ E1–E10
- E1 Báo cáo hoàn thành theo HANDOFF §9 (văn bản).
- E2 Danh sách tệp + `git diff --stat 69b9178..HEAD`.
- E3 Lệnh và dòng tổng kết NGUYÊN VĂN: `npm run test:offline`, `npm run test:sql-harness-safety`, `node tools/sql-test/q-db-02-harness.cjs --mode fresh-db --dry-run` (theo cờ §5.11), `npx tsc --noEmit`, 2 lệnh unittest Python.
- E4 Bảng 15 ca âm tính cũ + N16–N21: ca → kết quả → dòng log tiêu biểu.
- E5 Bảng ánh xạ 15 kịch bản cũ ↔ mới.
- E6 Giải trình `--approval <tệp>` so với `tools/sql-test/approvals/<run_id>.json` (§5.2): chặn hồ sơ ngoài thư mục, dùng một lần (`.consumed`) — chỉ ra dòng mã + test.
- E7 Vị trí ghi mã lỗi sqlcmd (`err.number`, M3) vào log; nếu chưa có: bổ sung + test.
- E8 Mọi đường không chụp được AFTER (timeout, mất kết nối, SIGINT, tiến trình con) → INCOMPLETE; nêu nằm ở lõi hay ở harness; thiếu thì bổ sung + test.
- E9 Việc chưa làm và điểm cần quyết.
- E10 Xác nhận không có lệnh sqlcmd thật nào đã chạy trong 04A.

## 8. Kiểm thử bắt buộc
- Hồi quy bắt buộc: `npm run test:offline` (≥ 35/35 trên `main`; ≥ 36/36 sau merge Q-TEST-04A) · `npx tsc --noEmit` exit 0 · Law RAG ≥ 32 · Evaluation ≥ 8. · safety ≥ 25/25 (cộng ca mới nếu có).

## 9. Bằng chứng bàn giao
- Báo cáo: (1) tệp đã đổi + `git diff --stat`; (2) lệnh + dòng tổng kết nguyên văn của từng lệnh hồi quy; (3) bảng tiêu chí nghiệm thu → kết quả → dòng log; (4) việc chưa làm; (5) điểm cần Claude/PO quyết. Log lưu `.agent-workspace/logs/<task>_*.log`.

## 10. Điều kiện Claude nghiệm thu
- E1–E10 đủ; Claude chạy lại độc lập toàn bộ lệnh E3 cho cùng kết quả; đọc mã khớp §5.2/§5.4/§5.6/§5.7/§5.9b.

## 11. Điều kiện dừng
- Bất kỳ yêu cầu nào cần chạy SQL thật hoặc tạo DB → DỪNG, báo Claude.
```

### AG-DATA04

- **TASK:** Q-DATA-04 · **Dòng CSV:** 4.23
- **Nhãn:** DÙNG NGAY khi bảng ánh xạ chủ đề (4.23) của nhóm đã được Claude duyệt

```text
LỆNH GIAO AG-DATA04 — Q-DATA-04: 4.23

## 1. Mục tiêu
4.23. Hoàn thành khi đạt mục 11. Kết quả dùng cho: —.

## 2. Bối cảnh và dòng CSV tương ứng
Đồ án Góc Dân Sinh (NestJS + SQL Server + Python RAG `tools/law_rag`). TASK Q-DATA-04, đợt bất kỳ, trạng thái hiện tại NOT_STARTED.
- 4.23 — Ánh xạ 10 chủ đề của bộ 100 câu với taxonomy của pipeline (LEGAL, ADMIN) và thêm chủ đề còn thiếu (trạng thái NOT_STARTED)

## 3. Baseline và nhánh
- Baseline: `main` tại thời điểm giao (hiện `69b9178`; sau khi Q-PLAN-01 và Q-TEST-04A được merge thì dùng HEAD mới).
- Nhánh: `dotbấtkỳ/q-data-04` tạo từ baseline. Không làm trên `main`. Không amend commit đã có của người khác.

## 4. Tài liệu cần đọc
- .agent-workspace/DIEU_PHOI.md › TECHNICAL_DECISIONS §0 (quyền hạn v2.1)
- .agent-workspace/KE_HOACH_TONG_THE.md › PROJECT_IMPLEMENTATION_MASTER_PLAN (mục TASK tương ứng)
- .agent-workspace/KE_HOACH_TONG_THE.md › PROJECT_EXECUTION_MASTER_PLAN (lịch, tiên quyết)
- .agent-workspace/Q-PLAN-02/IMPLEMENTATION_PLAYBOOK.md (mục của các dòng CSV bên dưới)

## 5. Phạm vi tệp được sửa/tạo
- tools/law_rag/pipeline.py
- tools/catalog/sync-official.cjs
- tools/catalog/test-category.cjs

## 6. Không được sửa / không được làm
- Mọi tệp ngoài mục 5 (nếu cần sửa thêm: dừng, hỏi Claude).
- Không sửa tệp ngoài danh sách; không cài gói; không chạy sqlcmd/SQL trên bất kỳ DB nào trừ khi có hồ sơ lượt chạy do Claude phát hành; không sửa `bao-cao/`; không đọc/in `.env`; không commit lên `main`; không tự nghiệm thu; không ghi email, SĐT, MSSV, đường dẫn hồ sơ người dùng vào commit/báo cáo.

## 7. Yêu cầu chức năng
- Theo bảng ánh xạ chủ đề nhóm lập (4.23) đã được Claude duyệt: sửa danh sách taxonomy trong `tools/law_rag/pipeline.py` và `tools/catalog/sync-official.cjs` cho khớp.
- Thêm test: seeds.csv thử với chủ đề mới không bị "SKIP: invalid taxonomy".

## 8. Yêu cầu kỹ thuật
- Không thêm thư viện/gói mới (cần thì dừng, hỏi Claude/PO). Giữ phong cách mã hiện có (Node CommonJS cho `tools/*.cjs`, TypeScript cho `src/`, Python 3 chuẩn cho `tools/law_rag`).
- Mọi thao tác ghi dữ liệu có chế độ xem trước (`--dry-run`/preview) mặc định.
- Quyền/phê duyệt áp dụng: —.

## 9. Kiểm thử bắt buộc
- `node tools/catalog/test-category.cjs` PASS; unittest Law RAG PASS.
- Hồi quy bắt buộc: `npm run test:offline` (≥ 35/35 trên `main`; ≥ 36/36 sau merge Q-TEST-04A) · `npx tsc --noEmit` exit 0 · Law RAG ≥ 32 · Evaluation ≥ 8.

## 10. Bằng chứng bàn giao
- Báo cáo: (1) tệp đã đổi + `git diff --stat`; (2) lệnh + dòng tổng kết nguyên văn của từng lệnh hồi quy; (3) bảng tiêu chí nghiệm thu → kết quả → dòng log; (4) việc chưa làm; (5) điểm cần Claude/PO quyết. Log lưu `.agent-workspace/logs/<task>_*.log`.

## 11. Điều kiện Claude nghiệm thu
- `node tools/catalog/test-category.cjs` PASS; unittest Law RAG PASS.
- Script: mọi giá trị knowledge_domain trong 100 câu có đúng một chủ đề tương ứng; seeds.csv thử với chủ đề mới không bị 'SKIP: invalid taxonomy'.

## 12. Điều kiện dừng
- —
- Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo Claude và PO, không tự xử lý.
```

### CL-04A-ACC

- **TASK:** Q-TEST-04A · **Dòng CSV:** N-02
- **Nhãn:** DÙNG NGAY khi có báo cáo của AG-04A-FIX

```text
PROMPT CLAUDE CODE CL-04A-ACC — Nghiệm thu độc lập Q-TEST-04A

## Mục tiêu
Nghiệm thu hoặc trả sửa Q-TEST-04A dựa trên báo cáo E1–E10 của Antigravity.

## Bối cảnh
Đồ án Góc Dân Sinh; Claude là Technical Lead theo TECHNICAL_DECISIONS §0 (v2.1). TASK: Q-TEST-04A. Dòng CSV:
- N-02 — Gia cố SQL harness trước lần dùng tiếp (F1, R4, M3, M5)

## Tài liệu cần đọc
- .agent-workspace/DIEU_PHOI.md › TECHNICAL_DECISIONS §0 (quyền hạn v2.1)
- .agent-workspace/KE_HOACH_TONG_THE.md › PROJECT_IMPLEMENTATION_MASTER_PLAN (mục TASK tương ứng)
- .agent-workspace/KE_HOACH_TONG_THE.md › PROJECT_EXECUTION_MASTER_PLAN (lịch, tiên quyết)
- .agent-workspace/Q-PLAN-02/IMPLEMENTATION_PLAYBOOK.md (mục của các dòng CSV bên dưới)
- .agent-workspace/DOT2A.md › HANDOFF_Q-TEST-04

## Phạm vi được phép
- Đọc mã và log trên nhánh `dot2a/q-test-04a`; chạy lệnh hồi quy offline và dry-run (không gọi sqlcmd thật).
- Nếu ĐẠT: merge vào `main` theo G-MERGE, chạy lại hồi quy trên `main`, ghi GIT_LOG_DIEU_PHOI; push chỉ sau hồi quy xanh (quyền §0.3).
- Ghi biên bản nghiệm thu thành một mục trong KE_HOACH_TONG_THE.md › PROJECT_EXECUTION_MASTER_PLAN (không tạo tệp .md mới).

## Phạm vi cấm
- Không phát hành hồ sơ Q-TEST-04B trong cùng phiên trừ khi PO yêu cầu.
- Không sửa mã thay Antigravity.
- Không đọc/in `.env`; không sửa `bao-cao/`; không force push, không viết lại lịch sử; không ghi dữ liệu cá nhân vào tài liệu mới.

## Các bước thực hiện
- Kiểm E1–E10 có đủ.
- Chạy: `npm run test:offline`, `npm run test:sql-harness-safety`, harness `--dry-run`, `npx tsc --noEmit`, unittest Law RAG và Evaluation.
- Đọc `harness-core.cjs` theo HANDOFF §5.2, §5.4, §5.6, §5.7, §5.9b.
- Kết luận ĐẠT / TRẢ SỬA (danh sách cụ thể).

## Điều kiện nghiệm thu
- Mọi lệnh PASS; E6–E8 có mã + test; 0 sqlcmd thật.

## Cấu trúc báo cáo
- A. Bằng chứng nhận được
- B. Lệnh chạy lại + kết quả nguyên văn
- C. Đọc mã theo §5
- D. Kết luận
- E. Việc tiếp theo (04B)

## Điều kiện dừng
- Thiếu E1 → dừng, nhắc PO.
- Phát hiện SQL thật đã chạy → dừng, báo PO.
```

### CL-VERIFY-RO

- **TASK:** X5-CTRL · **Dòng CSV:** N-16
- **Nhãn:** DÙNG NGAY sau mỗi thao tác PO cần kiểm

```text
PROMPT CLAUDE CODE CL-VERIFY-RO — Kiểm chỉ đọc sau thao tác của PO

## Mục tiêu
Xác nhận kết quả thao tác PO bằng lệnh/truy vấn CHỈ ĐỌC.

## Bối cảnh
Đồ án Góc Dân Sinh; Claude là Technical Lead theo TECHNICAL_DECISIONS §0 (v2.1). TASK: X5-CTRL, Q-DB-01A, Q-DATA-06A, REVIEW-4.8. Dòng CSV:
- N-16 — (Bổ sung v2.1) Kiểm soát 2 Windows Scheduled Task ghi DB từ một bản sao repo khác (X5)
- 4.8 — Chạy kiểm duyệt ba vai trò cho 100% tài liệu dùng hỏi đáp (tác giả, người duyệt, người công bố là ba người khác nhau)

## Tài liệu cần đọc
- .agent-workspace/DIEU_PHOI.md › TECHNICAL_DECISIONS §0 (quyền hạn v2.1)
- .agent-workspace/KE_HOACH_TONG_THE.md › PROJECT_IMPLEMENTATION_MASTER_PLAN (mục TASK tương ứng)
- .agent-workspace/KE_HOACH_TONG_THE.md › PROJECT_EXECUTION_MASTER_PLAN (lịch, tiên quyết)
- .agent-workspace/Q-PLAN-02/IMPLEMENTATION_PLAYBOOK.md (mục của các dòng CSV bên dưới)

## Phạm vi được phép
- `Get-ScheduledTask -TaskName 'GocDanSinh-*' | Select-Object TaskName, State`
- Truy vấn SELECT trên `sys.databases`, `INFORMATION_SCHEMA`, bảng moderation (chỉ đọc).

## Phạm vi cấm
- Không INSERT/UPDATE/DELETE/DDL; không đổi tác vụ; không đọc mật khẩu.
- Không đọc/in `.env`; không sửa `bao-cao/`; không force push, không viết lại lịch sử; không ghi dữ liệu cá nhân vào tài liệu mới.

## Các bước thực hiện
- Chạy lệnh kiểm tương ứng thao tác.
- So với điều kiện đạt trong playbook.
- Ghi kết quả vào RUNBOOK/biên bản.

## Điều kiện nghiệm thu
- Kết quả khớp điều kiện đạt.

## Cấu trúc báo cáo
- Lệnh
- Kết quả
- Kết luận

## Điều kiện dừng
- Kết quả khác kỳ vọng → báo PO, không tự sửa.
```

### AG-DATA05

- **TASK:** Q-DATA-05 · **Dòng CSV:** 4.25
- **Nhãn:** DÙNG NGAY (sau T0, theo thứ tự lịch)

```text
LỆNH GIAO AG-DATA05 — Q-DATA-05: Đồng bộ tên miền, robots.txt

## 1. Mục tiêu
Đồng bộ tên miền, robots.txt. Hoàn thành khi đạt mục 11. Kết quả dùng cho: Q-DATA-02; Q-DATA-01.

## 2. Bối cảnh và dòng CSV tương ứng
Đồ án Góc Dân Sinh (NestJS + SQL Server + Python RAG `tools/law_rag`). TASK Q-DATA-05, đợt 2A, trạng thái hiện tại NOT_STARTED.
- 4.25 — Rà và bổ sung danh sách tên miền được phép; kiểm robots.txt và điều khoản sử dụng của từng nguồn (trạng thái PARTIAL)

## 3. Baseline và nhánh
- Baseline: `main` tại thời điểm giao (hiện `69b9178`; sau khi Q-PLAN-01 và Q-TEST-04A được merge thì dùng HEAD mới).
- Nhánh: `dot2a/q-data-05` tạo từ baseline. Không làm trên `main`. Không amend commit đã có của người khác.

## 4. Tài liệu cần đọc
- .agent-workspace/DIEU_PHOI.md › TECHNICAL_DECISIONS §0 (quyền hạn v2.1)
- .agent-workspace/KE_HOACH_TONG_THE.md › PROJECT_IMPLEMENTATION_MASTER_PLAN (mục TASK tương ứng)
- .agent-workspace/KE_HOACH_TONG_THE.md › PROJECT_EXECUTION_MASTER_PLAN (lịch, tiên quyết)
- .agent-workspace/Q-PLAN-02/IMPLEMENTATION_PLAYBOOK.md (mục của các dòng CSV bên dưới)

## 5. Phạm vi tệp được sửa/tạo
- tools/law_rag/pipeline.py
- tools/source/collect-sources.cjs

## 6. Không được sửa / không được làm
- Mọi tệp ngoài mục 5 (nếu cần sửa thêm: dừng, hỏi Claude).
- Không sửa tệp ngoài danh sách; không cài gói; không chạy sqlcmd/SQL trên bất kỳ DB nào trừ khi có hồ sơ lượt chạy do Claude phát hành; không sửa `bao-cao/`; không đọc/in `.env`; không commit lên `main`; không tự nghiệm thu; không ghi email, SĐT, MSSV, đường dẫn hồ sơ người dùng vào commit/báo cáo.

## 7. Yêu cầu chức năng
- Gom danh sách tên miền chính thống về một chỗ dùng chung cho `pipeline.py` và `tools/source/*` (hiện có ở nhiều nơi — liệt kê trong báo cáo).
- Tôn trọng robots.txt khi thu thập (kiểm trước khi tải).
- Thêm test cho hàm lọc tên miền.

## 8. Yêu cầu kỹ thuật
- Không thêm thư viện/gói mới (cần thì dừng, hỏi Claude/PO). Giữ phong cách mã hiện có (Node CommonJS cho `tools/*.cjs`, TypeScript cho `src/`, Python 3 chuẩn cho `tools/law_rag`).
- Mọi thao tác ghi dữ liệu có chế độ xem trước (`--dry-run`/preview) mặc định.
- Quyền/phê duyệt áp dụng: Claude giao + nghiệm thu.

## 9. Kiểm thử bắt buộc
- Test lọc tên miền PASS; `npm run test:source-capture` PASS; unittest Law RAG ≥ 32.
- Hồi quy bắt buộc: `npm run test:offline` (≥ 35/35 trên `main`; ≥ 36/36 sau merge Q-TEST-04A) · `npx tsc --noEmit` exit 0 · Law RAG ≥ 32 · Evaluation ≥ 8.

## 10. Bằng chứng bàn giao
- Báo cáo: (1) tệp đã đổi + `git diff --stat`; (2) lệnh + dòng tổng kết nguyên văn của từng lệnh hồi quy; (3) bảng tiêu chí nghiệm thu → kết quả → dòng log; (4) việc chưa làm; (5) điểm cần Claude/PO quyết. Log lưu `.agent-workspace/logs/<task>_*.log`.

## 11. Điều kiện Claude nghiệm thu
- Test lọc tên miền PASS; `npm run test:source-capture` PASS; unittest Law RAG ≥ 32.
- Test: URL kiểu https://congbao.chinhphu.vn.evil.example, http://, có user:pass đều bị từ chối; tên miền mới được chấp nhận; đường dẫn bị robots chặn bị bỏ qua.

## 12. Điều kiện dừng
- Danh sách hai nơi mâu thuẫn → báo Claude chọn, không tự quyết thêm tên miền mới.
- Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo Claude và PO, không tự xử lý.
```

### CL-GV

- **TASK:** E-M2 · **Dòng CSV:** 3.8, 3.9, N-11
- **Nhãn:** DÙNG NGAY

```text
PROMPT CLAUDE CODE CL-GV — Soạn trang xin ý kiến GVHD

## Mục tiêu
Soạn một trang (đưa vào PO_ACTION_GUIDE mục GVHD hoặc bản Word cho PO) trình GV-01, GV-02, GV-03 (kèm 3.9) và GV-04 với phương án, ưu/nhược, khuyến nghị.

## Bối cảnh
Đồ án Góc Dân Sinh; Claude là Technical Lead theo TECHNICAL_DECISIONS §0 (v2.1). TASK: PO-10 / GV-01…GV-04 / E-M2. Dòng CSV:
- 3.8 — Viết rubric chấm: đúng/một phần/sai, có căn cứ, dẫn nguồn đúng, xử lý đúng câu thiếu căn cứ
- 3.9 — Quyết định cách báo cáo ngưỡng: kèm khoảng Wilson 95%, tăng số câu, hay nêu là mục tiêu; hỏi GVHD
- N-11 — Quy trình chấm độc lập và xử lý bất đồng (định trước khi chấm)
- 1.1 — Xác nhận phạm vi, mục tiêu theo bản định hướng và đối chiếu Phụ lục 4 đã đăng ký
- 2.3 — Đọc Quyết định 03/QĐ-XHNV-TTPC-SHTT, hỏi GVHD kiểu trích dẫn và cách sắp ABC

## Tài liệu cần đọc
- .agent-workspace/DIEU_PHOI.md › TECHNICAL_DECISIONS §0 (quyền hạn v2.1)
- .agent-workspace/KE_HOACH_TONG_THE.md › PROJECT_IMPLEMENTATION_MASTER_PLAN (mục TASK tương ứng)
- .agent-workspace/KE_HOACH_TONG_THE.md › PROJECT_EXECUTION_MASTER_PLAN (lịch, tiên quyết)
- .agent-workspace/Q-PLAN-02/IMPLEMENTATION_PLAYBOOK.md (mục của các dòng CSV bên dưới)

## Phạm vi được phép
- Đọc Master Plan G.3.2, G.3.3, G.4; `data/eval100/README.md`; bảng Wilson trong tài liệu tham khảo.

## Phạm vi cấm
- Không tự chọn thay GVHD; không ghi là "GVHD đã đồng ý".
- Không đọc/in `.env`; không sửa `bao-cao/`; không force push, không viết lại lịch sử; không ghi dữ liệu cá nhân vào tài liệu mới.

## Các bước thực hiện
- Mỗi câu hỏi: bối cảnh 3 dòng, 2–3 phương án, hệ quả lên lịch (D+ muộn nhất), khuyến nghị kỹ thuật.
- Tính sẵn khoảng Wilson 95% cho các tỷ lệ mẫu (n=100, n=20).

## Điều kiện nghiệm thu
- PO đọc hiểu được không cần giải thích thêm; mỗi phương án có hệ quả.

## Cấu trúc báo cáo
- Trang phương án
- Danh sách tài liệu đính kèm

## Điều kiện dừng
- Thiếu dữ liệu → ghi NEEDS_VERIFICATION.
```

### CL-DOC05

- **TASK:** Q-DOC-05 · **Dòng CSV:** 3.3, 3.10, 3.11
- **Nhãn:** DÙNG NGAY

```text
PROMPT CLAUDE CODE CL-DOC05 — Khung tài liệu phân tích yêu cầu và thiết kế

## Mục tiêu
Soạn khung tài liệu 3.10/3.11 để nhóm viết, tách "đã có" và "kế hoạch".

## Bối cảnh
Đồ án Góc Dân Sinh; Claude là Technical Lead theo TECHNICAL_DECISIONS §0 (v2.1). TASK: Q-DOC-05. Dòng CSV:
- 3.3 — Vẽ sơ đồ kiến trúc bốn lớp và luồng RAG năm bước
- 3.10 — Viết tài liệu phân tích yêu cầu: yêu cầu chức năng, phi chức năng, phạm vi, mục tiêu
- 3.11 — Viết tài liệu thiết kế: kiến trúc, mô hình dữ liệu, quy trình RAG

## Tài liệu cần đọc
- .agent-workspace/DIEU_PHOI.md › TECHNICAL_DECISIONS §0 (quyền hạn v2.1)
- .agent-workspace/KE_HOACH_TONG_THE.md › PROJECT_IMPLEMENTATION_MASTER_PLAN (mục TASK tương ứng)
- .agent-workspace/KE_HOACH_TONG_THE.md › PROJECT_EXECUTION_MASTER_PLAN (lịch, tiên quyết)
- .agent-workspace/Q-PLAN-02/IMPLEMENTATION_PLAYBOOK.md (mục của các dòng CSV bên dưới)

## Phạm vi được phép
- Đọc `src/`, `tools/law_rag/`, `sql/`; tạo khung Markdown trong `docs/` (một tệp).

## Phạm vi cấm
- Không viết thay phần phân tích của nhóm; không bịa số liệu.
- Không đọc/in `.env`; không sửa `bao-cao/`; không force push, không viết lại lịch sử; không ghi dữ liệu cá nhân vào tài liệu mới.

## Các bước thực hiện
- Liệt kê module có thật.
- Khung mục + bảng YC-xx ↔ TC.
- Đánh dấu chỗ nhóm cần viết.

## Điều kiện nghiệm thu
- Mọi tên module tồn tại trong repo.

## Cấu trúc báo cáo
- Đường dẫn khung
- Danh sách chỗ nhóm viết

## Điều kiện dừng
- —
```

### AG-SEC03

- **TASK:** Q-SEC-03 · **Dòng CSV:** N-06
- **Nhãn:** DÙNG NGAY (sau T0, theo thứ tự lịch)

```text
LỆNH GIAO AG-SEC03 — Q-SEC-03: Bỏ email cứng trong sql/04; static-check chặn

## 1. Mục tiêu
Bỏ email cứng trong sql/04; static-check chặn. Hoàn thành khi đạt mục 11. Kết quả dùng cho: Q-DATA-06A; Q-FE-01; Q-GOV-02.

## 2. Bối cảnh và dòng CSV tương ứng
Đồ án Góc Dân Sinh (NestJS + SQL Server + Python RAG `tools/law_rag`). TASK Q-SEC-03, đợt 2A, trạng thái hiện tại NOT_STARTED.
- N-06 — Làm sạch dữ liệu cá nhân trong mã, tài liệu, gói nộp (P-01…P-08); phần quyền truy cập đã xong theo D11-a (trạng thái NOT_STARTED)

## 3. Baseline và nhánh
- Baseline: `main` tại thời điểm giao (hiện `69b9178`; sau khi Q-PLAN-01 và Q-TEST-04A được merge thì dùng HEAD mới).
- Nhánh: `dot2a/q-sec-03` tạo từ baseline. Không làm trên `main`. Không amend commit đã có của người khác.

## 4. Tài liệu cần đọc
- .agent-workspace/DIEU_PHOI.md › TECHNICAL_DECISIONS §0 (quyền hạn v2.1)
- .agent-workspace/KE_HOACH_TONG_THE.md › PROJECT_IMPLEMENTATION_MASTER_PLAN (mục TASK tương ứng)
- .agent-workspace/KE_HOACH_TONG_THE.md › PROJECT_EXECUTION_MASTER_PLAN (lịch, tiên quyết)
- .agent-workspace/Q-PLAN-02/IMPLEMENTATION_PLAYBOOK.md (mục của các dòng CSV bên dưới)

## 5. Phạm vi tệp được sửa/tạo
- sql/04_Phan_Quyen_Quan_Tri.sql
- tools/static-check.cjs

## 6. Không được sửa / không được làm
- Mọi tệp ngoài mục 5 (nếu cần sửa thêm: dừng, hỏi Claude).
- Không sửa tệp ngoài danh sách; không cài gói; không chạy sqlcmd/SQL trên bất kỳ DB nào trừ khi có hồ sơ lượt chạy do Claude phát hành; không sửa `bao-cao/`; không đọc/in `.env`; không commit lên `main`; không tự nghiệm thu; không ghi email, SĐT, MSSV, đường dẫn hồ sơ người dùng vào commit/báo cáo.

## 7. Yêu cầu chức năng
- Thay giá trị email gán cứng trong `sql/04` bằng biến để trống (`DECLARE @Email NVARCHAR(256) = N'';`) kèm chú thích "người chạy tự điền tại máy, không commit".
- Thêm vào `tools/static-check.cjs` quy tắc chặn địa chỉ email cá nhân (mẫu tên miền thư công cộng) trong `sql/` (phần `public/` do Q-FE-01 mở rộng sau khi gỡ email).
- Chạy `npm run test:static` và hồi quy.

## 8. Yêu cầu kỹ thuật
- Không thêm thư viện/gói mới (cần thì dừng, hỏi Claude/PO). Giữ phong cách mã hiện có (Node CommonJS cho `tools/*.cjs`, TypeScript cho `src/`, Python 3 chuẩn cho `tools/law_rag`).
- Mọi thao tác ghi dữ liệu có chế độ xem trước (`--dry-run`/preview) mặc định.
- Quyền/phê duyệt áp dụng: Claude giao + nghiệm thu.

## 9. Kiểm thử bắt buộc
- `npm run test:static` PASS; tìm `@` trong `sql/04` không còn địa chỉ thật.
- Kịch bản `sql/04` vẫn chạy được khi người chạy điền email (đọc mã, không chạy SQL).
- Hồi quy bắt buộc: `npm run test:offline` (≥ 35/35 trên `main`; ≥ 36/36 sau merge Q-TEST-04A) · `npx tsc --noEmit` exit 0 · Law RAG ≥ 32 · Evaluation ≥ 8.

## 10. Bằng chứng bàn giao
- Báo cáo: (1) tệp đã đổi + `git diff --stat`; (2) lệnh + dòng tổng kết nguyên văn của từng lệnh hồi quy; (3) bảng tiêu chí nghiệm thu → kết quả → dòng log; (4) việc chưa làm; (5) điểm cần Claude/PO quyết. Log lưu `.agent-workspace/logs/<task>_*.log`.

## 11. Điều kiện Claude nghiệm thu
- `npm run test:static` PASS; tìm `@` trong `sql/04` không còn địa chỉ thật.
- Kịch bản `sql/04` vẫn chạy được khi người chạy điền email (đọc mã, không chạy SQL).
- Master Plan I.3

## 12. Điều kiện dừng
- static-check báo lỗi ở tệp khác (vd `public/*.html`) → ghi danh sách, KHÔNG sửa `public/` (thuộc Q-FE-01).
- Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo Claude và PO, không tự xử lý.
```

### CL-DEVCHECK

- **TASK:** N-10 · **Dòng CSV:** N-10
- **Nhãn:** DÙNG NGAY khi nhóm nộp dev_20.csv

```text
PROMPT CLAUDE CODE CL-DEVCHECK — Kiểm trùng tập dev với tập cuối

## Mục tiêu
Bảo đảm 20 câu dev không trùng/na ná 100 câu cuối trước khi dùng chỉnh tham số.

## Bối cảnh
Đồ án Góc Dân Sinh; Claude là Technical Lead theo TECHNICAL_DECISIONS §0 (v2.1). TASK: N-10. Dòng CSV:
- N-10 — Xây tập dev 20 câu TÁCH BIỆT khỏi 100 câu đánh giá cuối (không trùng, không diễn đạt lại), có gold

## Tài liệu cần đọc
- .agent-workspace/DIEU_PHOI.md › TECHNICAL_DECISIONS §0 (quyền hạn v2.1)
- .agent-workspace/KE_HOACH_TONG_THE.md › PROJECT_IMPLEMENTATION_MASTER_PLAN (mục TASK tương ứng)
- .agent-workspace/KE_HOACH_TONG_THE.md › PROJECT_EXECUTION_MASTER_PLAN (lịch, tiên quyết)
- .agent-workspace/Q-PLAN-02/IMPLEMENTATION_PLAYBOOK.md (mục của các dòng CSV bên dưới)

## Phạm vi được phép
- Đọc `data/eval_dev/dev_20.csv` và `data/eval100/questions_100.csv`; chạy so khớp chuỗi chuẩn hóa (bỏ dấu, chữ thường) + trùng từ khóa ≥ 60% (Jaccard).

## Phạm vi cấm
- Không sửa câu hỏi của nhóm; chỉ báo cáo.
- Không đọc/in `.env`; không sửa `bao-cao/`; không force push, không viết lại lịch sử; không ghi dữ liệu cá nhân vào tài liệu mới.

## Các bước thực hiện
- Chuẩn hóa, so từng cặp 20×100.
- Liệt kê cặp nghi trùng.
- Báo nhóm thay câu.

## Điều kiện nghiệm thu
- 0 cặp nghi trùng sau khi nhóm sửa.

## Cấu trúc báo cáo
- Bảng cặp nghi trùng
- Kết luận

## Điều kiện dừng
- Tệp chưa có → dừng.
```

### AG-BE04

- **TASK:** Q-BE-04 · **Dòng CSV:** 3.5, 5.4, 5.18
- **Nhãn:** DÙNG NGAY (sau T0, theo thứ tự lịch)

```text
LỆNH GIAO AG-BE04 — Q-BE-04: Tách INSUFFICIENT_EVIDENCE

## 1. Mục tiêu
Tách INSUFFICIENT_EVIDENCE. Hoàn thành khi đạt mục 11. Kết quả dùng cho: Q-BE-05; Q-EVAL-02; Q-EVAL-04.

## 2. Bối cảnh và dòng CSV tương ứng
Đồ án Góc Dân Sinh (NestJS + SQL Server + Python RAG `tools/law_rag`). TASK Q-BE-04, đợt 2A, trạng thái hiện tại NOT_STARTED.
- 3.5 — Chốt bốn trạng thái trả lời (có căn cứ, hỏi lại, từ chối có căn cứ, hướng dẫn an toàn) và điều kiện chuyển trạng thái (trạng thái PARTIAL)
- 5.4 — Hoàn thiện trạng thái hỏi lại và từ chối do thiếu căn cứ (trạng thái PARTIAL)
- 5.18 — Tách trạng thái 'từ chối do thiếu căn cứ' khỏi RETRIEVAL_ONLY; ánh xạ 6 trạng thái hiện có về 4 trạng thái của bài báo (trạng thái NOT_STARTED)

## 3. Baseline và nhánh
- Baseline: `main` tại thời điểm giao (hiện `69b9178`; sau khi Q-PLAN-01 và Q-TEST-04A được merge thì dùng HEAD mới).
- Nhánh: `dot2a/q-be-04` tạo từ baseline. Không làm trên `main`. Không amend commit đã có của người khác.

## 4. Tài liệu cần đọc
- .agent-workspace/DIEU_PHOI.md › TECHNICAL_DECISIONS §0 (quyền hạn v2.1)
- .agent-workspace/KE_HOACH_TONG_THE.md › PROJECT_IMPLEMENTATION_MASTER_PLAN (mục TASK tương ứng)
- .agent-workspace/KE_HOACH_TONG_THE.md › PROJECT_EXECUTION_MASTER_PLAN (lịch, tiên quyết)
- .agent-workspace/Q-PLAN-02/IMPLEMENTATION_PLAYBOOK.md (mục của các dòng CSV bên dưới)

## 5. Phạm vi tệp được sửa/tạo
- src/assistant/assistant.service.ts
- src/assistant/assistant.logic.ts
- tools/test-assistant.cjs
- tools/test-assistant-ai-mock.cjs

## 6. Không được sửa / không được làm
- Mọi tệp ngoài mục 5 (nếu cần sửa thêm: dừng, hỏi Claude).
- Không sửa tệp ngoài danh sách; không cài gói; không chạy sqlcmd/SQL trên bất kỳ DB nào trừ khi có hồ sơ lượt chạy do Claude phát hành; không sửa `bao-cao/`; không đọc/in `.env`; không commit lên `main`; không tự nghiệm thu; không ghi email, SĐT, MSSV, đường dẫn hồ sơ người dùng vào commit/báo cáo.

## 7. Yêu cầu chức năng
- Thêm trạng thái `INSUFFICIENT_EVIDENCE` tách khỏi trạng thái hiện có khi không đủ đoạn căn cứ (D4).
- Cập nhật ánh xạ trạng thái và test `test-assistant*.cjs`.
- Chạy `npm run test:assistant`, `npm run test:assistant-mock` và hồi quy.

## 8. Yêu cầu kỹ thuật
- Không thêm thư viện/gói mới (cần thì dừng, hỏi Claude/PO). Giữ phong cách mã hiện có (Node CommonJS cho `tools/*.cjs`, TypeScript cho `src/`, Python 3 chuẩn cho `tools/law_rag`).
- Mọi thao tác ghi dữ liệu có chế độ xem trước (`--dry-run`/preview) mặc định.
- Quyền/phê duyệt áp dụng: Claude giao + nghiệm thu (D4 đã chốt).

## 9. Kiểm thử bắt buộc
- Test mới khẳng định câu thiếu căn cứ trả `INSUFFICIENT_EVIDENCE`; test cũ vẫn PASS.
- Hồi quy bắt buộc: `npm run test:offline` (≥ 35/35 trên `main`; ≥ 36/36 sau merge Q-TEST-04A) · `npx tsc --noEmit` exit 0 · Law RAG ≥ 32 · Evaluation ≥ 8.

## 10. Bằng chứng bàn giao
- Báo cáo: (1) tệp đã đổi + `git diff --stat`; (2) lệnh + dòng tổng kết nguyên văn của từng lệnh hồi quy; (3) bảng tiêu chí nghiệm thu → kết quả → dòng log; (4) việc chưa làm; (5) điểm cần Claude/PO quyết. Log lưu `.agent-workspace/logs/<task>_*.log`.

## 11. Điều kiện Claude nghiệm thu
- Test mới khẳng định câu thiếu căn cứ trả `INSUFFICIENT_EVIDENCE`; test cũ vẫn PASS.
- Mỗi câu trong 100 câu ra đúng một nhãn trong 4 nhãn của bài báo hoặc nhãn lỗi hệ thống; test PASS.
- Mỗi trạng thái có ít nhất một ca test trong các test-assistant*.cjs.
- Thử sơ bộ 20 câu nhóm D: ghi số câu từ chối đúng; chỉ số chính thức (≥ 90%, TC19) đo ở 6.3.

## 12. Điều kiện dừng
- Trạng thái mới làm vỡ `feedback` → kiểm `src/feedback/feedback.logic.ts` (8 trạng thái đã có từ Q-BE-03).
- Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo Claude và PO, không tự xử lý.
```

### AG-TEST03

- **TASK:** Q-TEST-03 · **Dòng CSV:** —
- **Nhãn:** DÙNG NGAY (sau T0, theo thứ tự lịch)

```text
LỆNH GIAO AG-TEST03 — Q-TEST-03: Kiểm thử trình duyệt 375/1280, cookie, CSP

## 1. Mục tiêu
Kiểm thử trình duyệt 375/1280, cookie, CSP. Hoàn thành khi đạt mục 11. Kết quả dùng cho: Q-REL-01.

## 2. Bối cảnh và dòng CSV tương ứng
Đồ án Góc Dân Sinh (NestJS + SQL Server + Python RAG `tools/law_rag`). TASK Q-TEST-03, đợt 4, trạng thái hiện tại NOT_STARTED.
- (không)

## 3. Baseline và nhánh
- Baseline: `main` tại thời điểm giao (hiện `69b9178`; sau khi Q-PLAN-01 và Q-TEST-04A được merge thì dùng HEAD mới).
- Nhánh: `dot4/q-test-03` tạo từ baseline. Không làm trên `main`. Không amend commit đã có của người khác.

## 4. Tài liệu cần đọc
- .agent-workspace/DIEU_PHOI.md › TECHNICAL_DECISIONS §0 (quyền hạn v2.1)
- .agent-workspace/KE_HOACH_TONG_THE.md › PROJECT_IMPLEMENTATION_MASTER_PLAN (mục TASK tương ứng)
- .agent-workspace/KE_HOACH_TONG_THE.md › PROJECT_EXECUTION_MASTER_PLAN (lịch, tiên quyết)
- .agent-workspace/Q-PLAN-02/IMPLEMENTATION_PLAYBOOK.md (mục của các dòng CSV bên dưới)

## 5. Phạm vi tệp được sửa/tạo
- tools/ui-smoke-test.cjs
- tools/verify-frontend.cjs
- public/

## 6. Không được sửa / không được làm
- Mọi tệp ngoài mục 5 (nếu cần sửa thêm: dừng, hỏi Claude).
- Không sửa tệp ngoài danh sách; không cài gói; không chạy sqlcmd/SQL trên bất kỳ DB nào trừ khi có hồ sơ lượt chạy do Claude phát hành; không sửa `bao-cao/`; không đọc/in `.env`; không commit lên `main`; không tự nghiệm thu; không ghi email, SĐT, MSSV, đường dẫn hồ sơ người dùng vào commit/báo cáo.

## 7. Yêu cầu chức năng
- Mở 5 trang chính ở 375px và 1280px; kiểm cookie (HttpOnly, SameSite=Strict), CSP trong console; chụp ảnh lưu `evidence/q-test-03/` (dự kiến).

## 8. Yêu cầu kỹ thuật
- Không thêm thư viện/gói mới (cần thì dừng, hỏi Claude/PO). Giữ phong cách mã hiện có (Node CommonJS cho `tools/*.cjs`, TypeScript cho `src/`, Python 3 chuẩn cho `tools/law_rag`).
- Mọi thao tác ghi dữ liệu có chế độ xem trước (`--dry-run`/preview) mặc định.
- Quyền/phê duyệt áp dụng: Claude nghiệm thu.

## 9. Kiểm thử bắt buộc
- Danh sách lỗi = 0 lỗi chặn; ảnh chụp đủ.
- Hồi quy bắt buộc: `npm run test:offline` (≥ 35/35 trên `main`; ≥ 36/36 sau merge Q-TEST-04A) · `npx tsc --noEmit` exit 0 · Law RAG ≥ 32 · Evaluation ≥ 8.

## 10. Bằng chứng bàn giao
- Báo cáo: (1) tệp đã đổi + `git diff --stat`; (2) lệnh + dòng tổng kết nguyên văn của từng lệnh hồi quy; (3) bảng tiêu chí nghiệm thu → kết quả → dòng log; (4) việc chưa làm; (5) điểm cần Claude/PO quyết. Log lưu `.agent-workspace/logs/<task>_*.log`.

## 11. Điều kiện Claude nghiệm thu
- Danh sách lỗi = 0 lỗi chặn; ảnh chụp đủ.

## 12. Điều kiện dừng
- Lỗi → ghi danh sách, mở TASK sửa.
- Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo Claude và PO, không tự xử lý.
```

### CL-DOC01

- **TASK:** Q-DOC-01 · **Dòng CSV:** 1.2, 3.10, 6.8
- **Nhãn:** DÙNG NGAY (định kỳ sau mỗi nghiệm thu)

```text
PROMPT CLAUDE CODE CL-DOC01 — Cập nhật checklist TC01–TC36

## Mục tiêu
Cập nhật `docs/CHECKLIST_TC01_TC36.md` và ACCEPTANCE_EVIDENCE_MATRIX.xlsx sau mỗi TASK được nghiệm thu.

## Bối cảnh
Đồ án Góc Dân Sinh; Claude là Technical Lead theo TECHNICAL_DECISIONS §0 (v2.1). TASK: Q-DOC-01. Dòng CSV:
- 1.2 — Lập checklist nghiệm thu TC01–TC36 để cả nhóm dùng chung (mỗi TC một dòng: minh chứng, người kiểm)
- 3.10 — Viết tài liệu phân tích yêu cầu: yêu cầu chức năng, phi chức năng, phạm vi, mục tiêu
- 6.8 — Đối chiếu TC01–TC36: đạt hay chưa, kèm minh chứng

## Tài liệu cần đọc
- .agent-workspace/DIEU_PHOI.md › TECHNICAL_DECISIONS §0 (quyền hạn v2.1)
- .agent-workspace/KE_HOACH_TONG_THE.md › PROJECT_IMPLEMENTATION_MASTER_PLAN (mục TASK tương ứng)
- .agent-workspace/KE_HOACH_TONG_THE.md › PROJECT_EXECUTION_MASTER_PLAN (lịch, tiên quyết)
- .agent-workspace/Q-PLAN-02/IMPLEMENTATION_PLAYBOOK.md (mục của các dòng CSV bên dưới)

## Phạm vi được phép
- Sửa cột hiện trạng/trạng thái trong checklist; cập nhật ma trận minh chứng.

## Phạm vi cấm
- Không ghi ĐẠT khi chưa có minh chứng mở được.
- Không đọc/in `.env`; không sửa `bao-cao/`; không force push, không viết lại lịch sử; không ghi dữ liệu cá nhân vào tài liệu mới.

## Các bước thực hiện
- Đọc biên bản nghiệm thu mới.
- Mở từng minh chứng (đường dẫn) kiểm mở được.
- Cập nhật dòng TC.

## Điều kiện nghiệm thu
- Mọi TC ĐẠT có minh chứng mở được.

## Cấu trúc báo cáo
- TC đổi trạng thái + minh chứng

## Điều kiện dừng
- Minh chứng không mở được → giữ trạng thái.
```

### AG-SEC01

- **TASK:** Q-SEC-01 · **Dòng CSV:** —
- **Nhãn:** DÙNG NGAY (sau T0, theo thứ tự lịch)

```text
LỆNH GIAO AG-SEC01 — Q-SEC-01: TRUST_PROXY, header bảo mật (D8)

## 1. Mục tiêu
TRUST_PROXY, header bảo mật (D8). Hoàn thành khi đạt mục 11. Kết quả dùng cho: Q-TEST-03.

## 2. Bối cảnh và dòng CSV tương ứng
Đồ án Góc Dân Sinh (NestJS + SQL Server + Python RAG `tools/law_rag`). TASK Q-SEC-01, đợt 2B, trạng thái hiện tại NOT_STARTED.
- (không)

## 3. Baseline và nhánh
- Baseline: `main` tại thời điểm giao (hiện `69b9178`; sau khi Q-PLAN-01 và Q-TEST-04A được merge thì dùng HEAD mới).
- Nhánh: `dot2b/q-sec-01` tạo từ baseline. Không làm trên `main`. Không amend commit đã có của người khác.

## 4. Tài liệu cần đọc
- .agent-workspace/DIEU_PHOI.md › TECHNICAL_DECISIONS §0 (quyền hạn v2.1)
- .agent-workspace/KE_HOACH_TONG_THE.md › PROJECT_IMPLEMENTATION_MASTER_PLAN (mục TASK tương ứng)
- .agent-workspace/KE_HOACH_TONG_THE.md › PROJECT_EXECUTION_MASTER_PLAN (lịch, tiên quyết)
- .agent-workspace/Q-PLAN-02/IMPLEMENTATION_PLAYBOOK.md (mục của các dòng CSV bên dưới)

## 5. Phạm vi tệp được sửa/tạo
- src/main.ts

## 6. Không được sửa / không được làm
- Mọi tệp ngoài mục 5 (nếu cần sửa thêm: dừng, hỏi Claude).
- Không sửa tệp ngoài danh sách; không cài gói; không chạy sqlcmd/SQL trên bất kỳ DB nào trừ khi có hồ sơ lượt chạy do Claude phát hành; không sửa `bao-cao/`; không đọc/in `.env`; không commit lên `main`; không tự nghiệm thu; không ghi email, SĐT, MSSV, đường dẫn hồ sơ người dùng vào commit/báo cáo.

## 7. Yêu cầu chức năng
- Cấu hình `TRUST_PROXY` qua biến môi trường; thêm header bảo mật (CSP, X-Content-Type-Options, Referrer-Policy); gom request-guards.
- Kiểm 5 trang chính không vỡ CSP (Q-TEST-03).

## 8. Yêu cầu kỹ thuật
- Không thêm thư viện/gói mới (cần thì dừng, hỏi Claude/PO). Giữ phong cách mã hiện có (Node CommonJS cho `tools/*.cjs`, TypeScript cho `src/`, Python 3 chuẩn cho `tools/law_rag`).
- Mọi thao tác ghi dữ liệu có chế độ xem trước (`--dry-run`/preview) mặc định.
- Quyền/phê duyệt áp dụng: Claude giao + nghiệm thu (D8).

## 9. Kiểm thử bắt buộc
- Test tiện ích PASS; trang không lỗi CSP trong console.
- Hồi quy bắt buộc: `npm run test:offline` (≥ 35/35 trên `main`; ≥ 36/36 sau merge Q-TEST-04A) · `npx tsc --noEmit` exit 0 · Law RAG ≥ 32 · Evaluation ≥ 8.

## 10. Bằng chứng bàn giao
- Báo cáo: (1) tệp đã đổi + `git diff --stat`; (2) lệnh + dòng tổng kết nguyên văn của từng lệnh hồi quy; (3) bảng tiêu chí nghiệm thu → kết quả → dòng log; (4) việc chưa làm; (5) điểm cần Claude/PO quyết. Log lưu `.agent-workspace/logs/<task>_*.log`.

## 11. Điều kiện Claude nghiệm thu
- Test tiện ích PASS; trang không lỗi CSP trong console.

## 12. Điều kiện dừng
- CSP chặn script nội tuyến → liệt kê, không nới lỏng `unsafe-inline` khi chưa hỏi Claude.
- Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo Claude và PO, không tự xử lý.
```

### AG-MAINT01

- **TASK:** Q-MAINT-01 · **Dòng CSV:** —
- **Nhãn:** DÙNG NGAY (sau T0, theo thứ tự lịch)

```text
LỆNH GIAO AG-MAINT01 — Q-MAINT-01: M1, M2, R5, fitz → pymupdf

## 1. Mục tiêu
M1, M2, R5, fitz → pymupdf. Hoàn thành khi đạt mục 11. Kết quả dùng cho: —.

## 2. Bối cảnh và dòng CSV tương ứng
Đồ án Góc Dân Sinh (NestJS + SQL Server + Python RAG `tools/law_rag`). TASK Q-MAINT-01, đợt bất kỳ, trạng thái hiện tại NOT_STARTED.
- (không)

## 3. Baseline và nhánh
- Baseline: `main` tại thời điểm giao (hiện `69b9178`; sau khi Q-PLAN-01 và Q-TEST-04A được merge thì dùng HEAD mới).
- Nhánh: `dotbấtkỳ/q-maint-01` tạo từ baseline. Không làm trên `main`. Không amend commit đã có của người khác.

## 4. Tài liệu cần đọc
- .agent-workspace/DIEU_PHOI.md › TECHNICAL_DECISIONS §0 (quyền hạn v2.1)
- .agent-workspace/KE_HOACH_TONG_THE.md › PROJECT_IMPLEMENTATION_MASTER_PLAN (mục TASK tương ứng)
- .agent-workspace/KE_HOACH_TONG_THE.md › PROJECT_EXECUTION_MASTER_PLAN (lịch, tiên quyết)
- .agent-workspace/Q-PLAN-02/IMPLEMENTATION_PLAYBOOK.md (mục của các dòng CSV bên dưới)

## 5. Phạm vi tệp được sửa/tạo
- tools/law_rag/eval_hit5.py
- tools/law_rag/search.py
- tools/law_rag/requirements.txt

## 6. Không được sửa / không được làm
- Mọi tệp ngoài mục 5 (nếu cần sửa thêm: dừng, hỏi Claude).
- Không sửa tệp ngoài danh sách; không cài gói; không chạy sqlcmd/SQL trên bất kỳ DB nào trừ khi có hồ sơ lượt chạy do Claude phát hành; không sửa `bao-cao/`; không đọc/in `.env`; không commit lên `main`; không tự nghiệm thu; không ghi email, SĐT, MSSV, đường dẫn hồ sơ người dùng vào commit/báo cáo.

## 7. Yêu cầu chức năng
- M1: `eval_hit5` bỏ `per_question` của phương pháp lỗi; M2: lỗi khởi tạo Chroma; R5: test CLI `search.py`; K1: `fitz` → `pymupdf` (trước Q-REL-01).

## 8. Yêu cầu kỹ thuật
- Không thêm thư viện/gói mới (cần thì dừng, hỏi Claude/PO). Giữ phong cách mã hiện có (Node CommonJS cho `tools/*.cjs`, TypeScript cho `src/`, Python 3 chuẩn cho `tools/law_rag`).
- Mọi thao tác ghi dữ liệu có chế độ xem trước (`--dry-run`/preview) mặc định.
- Quyền/phê duyệt áp dụng: Claude giao (không làm trong tuần thực nghiệm).

## 9. Kiểm thử bắt buộc
- Unittest PASS; không còn cảnh báo fitz.
- Hồi quy bắt buộc: `npm run test:offline` (≥ 35/35 trên `main`; ≥ 36/36 sau merge Q-TEST-04A) · `npx tsc --noEmit` exit 0 · Law RAG ≥ 32 · Evaluation ≥ 8.

## 10. Bằng chứng bàn giao
- Báo cáo: (1) tệp đã đổi + `git diff --stat`; (2) lệnh + dòng tổng kết nguyên văn của từng lệnh hồi quy; (3) bảng tiêu chí nghiệm thu → kết quả → dòng log; (4) việc chưa làm; (5) điểm cần Claude/PO quyết. Log lưu `.agent-workspace/logs/<task>_*.log`.

## 11. Điều kiện Claude nghiệm thu
- Unittest PASS; không còn cảnh báo fitz.

## 12. Điều kiện dừng
- —
- Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo Claude và PO, không tự xử lý.
```

### AG-DOC03

- **TASK:** Q-DOC-03 · **Dòng CSV:** 4.22
- **Nhãn:** DÙNG NGAY (sau T0, theo thứ tự lịch)

```text
LỆNH GIAO AG-DOC03 — Q-DOC-03: Sơ đồ luồng nạp dữ liệu (4.22)

## 1. Mục tiêu
Sơ đồ luồng nạp dữ liệu (4.22). Hoàn thành khi đạt mục 11. Kết quả dùng cho: —.

## 2. Bối cảnh và dòng CSV tương ứng
Đồ án Góc Dân Sinh (NestJS + SQL Server + Python RAG `tools/law_rag`). TASK Q-DOC-03, đợt bất kỳ, trạng thái hiện tại NOT_STARTED.
- 4.22 — Vẽ sơ đồ luồng nạp dữ liệu từ nguồn đến chỉ mục và lập bảng 'công cụ nào làm bước nào' (trạng thái NOT_STARTED)

## 3. Baseline và nhánh
- Baseline: `main` tại thời điểm giao (hiện `69b9178`; sau khi Q-PLAN-01 và Q-TEST-04A được merge thì dùng HEAD mới).
- Nhánh: `dotbấtkỳ/q-doc-03` tạo từ baseline. Không làm trên `main`. Không amend commit đã có của người khác.

## 4. Tài liệu cần đọc
- .agent-workspace/DIEU_PHOI.md › TECHNICAL_DECISIONS §0 (quyền hạn v2.1)
- .agent-workspace/KE_HOACH_TONG_THE.md › PROJECT_IMPLEMENTATION_MASTER_PLAN (mục TASK tương ứng)
- .agent-workspace/KE_HOACH_TONG_THE.md › PROJECT_EXECUTION_MASTER_PLAN (lịch, tiên quyết)
- .agent-workspace/Q-PLAN-02/IMPLEMENTATION_PLAYBOOK.md (mục của các dòng CSV bên dưới)

## 5. Phạm vi tệp được sửa/tạo
- docs/LUONG_NAP_DU_LIEU.md (dự kiến)
- docs/DU_LIEU_VA_DONG_BO.md › NAP_DU_LIEU_HANG_LOAT

## 6. Không được sửa / không được làm
- Mọi tệp ngoài mục 5 (nếu cần sửa thêm: dừng, hỏi Claude).
- Không sửa tệp ngoài danh sách; không cài gói; không chạy sqlcmd/SQL trên bất kỳ DB nào trừ khi có hồ sơ lượt chạy do Claude phát hành; không sửa `bao-cao/`; không đọc/in `.env`; không commit lên `main`; không tự nghiệm thu; không ghi email, SĐT, MSSV, đường dẫn hồ sơ người dùng vào commit/báo cáo.

## 7. Yêu cầu chức năng
- Sơ đồ luồng nạp dữ liệu; mỗi khối ứng với tệp có thật; lệnh chạy được ở chế độ preview.

## 8. Yêu cầu kỹ thuật
- Không thêm thư viện/gói mới (cần thì dừng, hỏi Claude/PO). Giữ phong cách mã hiện có (Node CommonJS cho `tools/*.cjs`, TypeScript cho `src/`, Python 3 chuẩn cho `tools/law_rag`).
- Mọi thao tác ghi dữ liệu có chế độ xem trước (`--dry-run`/preview) mặc định.
- Quyền/phê duyệt áp dụng: Claude giao.

## 9. Kiểm thử bắt buộc
- Mọi tệp trong sơ đồ tồn tại.
- Hồi quy bắt buộc: `npm run test:offline` (≥ 35/35 trên `main`; ≥ 36/36 sau merge Q-TEST-04A) · `npx tsc --noEmit` exit 0 · Law RAG ≥ 32 · Evaluation ≥ 8.

## 10. Bằng chứng bàn giao
- Báo cáo: (1) tệp đã đổi + `git diff --stat`; (2) lệnh + dòng tổng kết nguyên văn của từng lệnh hồi quy; (3) bảng tiêu chí nghiệm thu → kết quả → dòng log; (4) việc chưa làm; (5) điểm cần Claude/PO quyết. Log lưu `.agent-workspace/logs/<task>_*.log`.

## 11. Điều kiện Claude nghiệm thu
- Mọi tệp trong sơ đồ tồn tại.
- Mỗi lệnh trong bảng chạy được ở chế độ xem trước (preview hoặc audit) không lỗi; mỗi khối trong hình có công cụ tương ứng.

## 12. Điều kiện dừng
- —
- Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo Claude và PO, không tự xử lý.
```

## CẦN PO PHÊ DUYỆT

### AG-GIT

> Trước là CL-GIT (Claude chạy). Từ 16/12/2026 giao Antigravity theo TECHNICAL_DECISIONS §0.3 sửa đổi.

- **TASK:** Q-DOC-04 · **Dòng CSV:** N-08
- **Nhãn:** DÙNG NGAY khi PO duyệt phương án Git · PO dán prompt này cho Antigravity (TECHNICAL_DECISIONS §0.3, sửa 16/12/2026)

```text
LỆNH GIAO ANTIGRAVITY AG-GIT — Commit tài liệu Q-PLAN-01/Q-PLAN-02 tách khỏi a94a4dd

## Mục tiêu
Đưa tài liệu kế hoạch lên nhánh tài liệu từ `main` (`69b9178`), tách khỏi commit kỹ thuật `a94a4dd`, theo KE_HOACH_TONG_THE.md › PROJECT_EXECUTION_MASTER_PLAN §8.3. Danh sách tệp chính xác: CAN_NGUOI_DUNG_DUYET.md › YC-02.

## Bối cảnh
Đồ án Góc Dân Sinh; Antigravity thực hiện thao tác Git theo TECHNICAL_DECISIONS §0.3 (sửa 16/12/2026); Claude soạn tài liệu và nghiệm thu. TASK: Q-DOC-04. Dòng CSV:
- N-08 — Cập nhật tài liệu điều phối đã lỗi thời

## Tài liệu cần đọc
- .agent-workspace/DIEU_PHOI.md › TECHNICAL_DECISIONS §0 (quyền hạn v2.1)
- .agent-workspace/KE_HOACH_TONG_THE.md › PROJECT_IMPLEMENTATION_MASTER_PLAN (mục TASK tương ứng)
- .agent-workspace/KE_HOACH_TONG_THE.md › PROJECT_EXECUTION_MASTER_PLAN (lịch, tiên quyết)
- .agent-workspace/Q-PLAN-02/IMPLEMENTATION_PLAYBOOK.md (mục của các dòng CSV bên dưới)

## Phạm vi được phép
- `git worktree add` nhánh `docs/q-plan-01` từ `69b9178`; sao chép đúng danh sách tệp đã duyệt; `git add -- <từng tệp>`.
- Merge fast-forward vào `main` và push sau khi Claude kiểm danh sách tệp và hash đúng.

## Phạm vi cấm
- Không `git add .` / `git add -A`; không amend `a94a4dd`; không merge Q-TEST-04A; không force push.
- Không đọc/in `.env`; không sửa `bao-cao/`; không force push, không viết lại lịch sử; không ghi dữ liệu cá nhân vào tài liệu mới.

## Các bước thực hiện
- Liệt kê tệp: `git status --short`.
- Tạo worktree, sao chép, so hash từng tệp.
- `git diff --cached --name-only` đúng danh sách.
- Commit; báo Claude hash commit + danh sách tệp; Claude xác nhận → merge `main`, push. Claude ghi GIT_LOG.

## Điều kiện nghiệm thu
- `git log` main có commit tài liệu; `a94a4dd` vẫn riêng trên nhánh 04A; ls-remote khớp.

## Cấu trúc báo cáo
- Danh sách tệp + hash
- Hash commit
- Kết quả ls-remote

## Điều kiện dừng
- Danh sách tệp khác kế hoạch → dừng, báo Claude và PO.
```

### CL-DB01A

- **TASK:** Q-DB-01A · **Dòng CSV:** 5.8, 4.35
- **Nhãn:** DỰ THẢO — chờ tiên quyết: PO-02, X5-CTRL · CẦN PO PHÊ DUYỆT: PO-02 (phương án migration DB thật) + PO-01 (X5) đã thực hiện

```text
PROMPT CLAUDE CODE CL-DB01A — Hỗ trợ PO migration DB thật

## Mục tiêu
Trình phương án PO-02 và hỗ trợ PO thực hiện migration đúng RUNBOOK; kiểm chữ ký trước/sau.

## Bối cảnh
Đồ án Góc Dân Sinh; Claude là Technical Lead theo TECHNICAL_DECISIONS §0 (v2.1). TASK: Q-DB-01A. Dòng CSV:
- 5.8 — Phản hồi câu trả lời: biên nhận HMAC-SHA256, chống gửi trùng, không lưu câu hỏi thô và IP
- 4.35 — Nạp metadata RSS Công báo vào bảng chờ duyệt, lọc theo phạm vi và tải bản gốc từ CDN chính phủ

## Tài liệu cần đọc
- .agent-workspace/DIEU_PHOI.md › TECHNICAL_DECISIONS §0 (quyền hạn v2.1)
- .agent-workspace/KE_HOACH_TONG_THE.md › PROJECT_IMPLEMENTATION_MASTER_PLAN (mục TASK tương ứng)
- .agent-workspace/KE_HOACH_TONG_THE.md › PROJECT_EXECUTION_MASTER_PLAN (lịch, tiên quyết)
- .agent-workspace/Q-PLAN-02/IMPLEMENTATION_PLAYBOOK.md (mục của các dòng CSV bên dưới)

## Phạm vi được phép
- Soạn phương án; chuẩn bị lệnh; kiểm chỉ đọc trước/sau.

## Phạm vi cấm
- Không tự chạy DDL trên DB thật khi PO chưa duyệt bằng văn bản (PO-02).
- Không đọc/in `.env`; không sửa `bao-cao/`; không force push, không viết lại lịch sử; không ghi dữ liệu cá nhân vào tài liệu mới.

## Các bước thực hiện
- Gửi PO phương án (cửa sổ bảo trì, các bước, rollback).
- Sau khi PO duyệt: thực hiện hoặc hướng dẫn PO theo RUNBOOK.
- Kiểm chữ ký, `sql/08` chỉ đọc.

## Điều kiện nghiệm thu
- Chữ ký dữ liệu trước = sau (trừ bảng mới); đủ bảng của 10/11/12; `sql/08` chạy chỉ đọc OK.

## Cấu trúc báo cáo
- Phê duyệt PO
- Log từng bước
- Chữ ký trước/sau

## Điều kiện dừng
- Lỗi giữa chừng → dừng, áp dụng phương án rollback trong RUNBOOK, báo Claude.
```

### AG-DATA07

- **TASK:** Q-DATA-07 · **Dòng CSV:** 4.2, 4.7, N-05
- **Nhãn:** DỰ THẢO — chờ tiên quyết: M1, Q-DATA-02, WP-META, PO-09 · CẦN PO PHÊ DUYỆT: PO-09 (quyền --apply DB thật) — phần DB thử nằm trong gói SQL-TEST · CẦN CẬP NHẬT THEO BASELINE TƯƠNG LAI

```text
LỆNH GIAO AG-DATA07 — Q-DATA-07: Nạp 9 tài liệu law_rag thành draft

## 0. CẬP NHẬT TRƯỚC KHI GIAO (bắt buộc)
- Tiên quyết chưa xong: M1, Q-DATA-02, WP-META, PO-09 — chỉ giao khi tất cả DONE và đã nghiệm thu.
- Thay baseline bằng hash `main` mới nhất (`git rev-parse main`) và cập nhật số test hồi quy theo baseline đó.
- Đối chiếu lại tên tệp ở mục 5 với mã nguồn tại baseline mới (tệp "(dự kiến)" có thể đã được TASK trước tạo).

## 1. Mục tiêu
Nạp 9 tài liệu law_rag thành draft. Hoàn thành khi đạt mục 11. Kết quả dùng cho: REVIEW-4.8; Q-RAG-05.

## 2. Bối cảnh và dòng CSV tương ứng
Đồ án Góc Dân Sinh (NestJS + SQL Server + Python RAG `tools/law_rag`). TASK Q-DATA-07, đợt 2B, trạng thái hiện tại NOT_STARTED.
- 4.2 — Thu thập thủ tục ADMIN khu vực TP.HCM từ Cổng Dịch vụ công quốc gia và CSDL thủ tục hành chính (trạng thái PARTIAL)
- 4.7 — Tính SHA-256 cho tệp nguồn, nạp file_asset và source_snapshot (trạng thái PARTIAL)
- N-05 — Nạp tài liệu law_rag vào quy trình SQL (draft, idempotent, không tự publish) (trạng thái NOT_STARTED)

## 3. Baseline và nhánh
- Baseline: `main` tại thời điểm giao (hiện `69b9178`; sau khi Q-PLAN-01 và Q-TEST-04A được merge thì dùng HEAD mới).
- Nhánh: `dot2b/q-data-07` tạo từ baseline. Không làm trên `main`. Không amend commit đã có của người khác.

## 4. Tài liệu cần đọc
- .agent-workspace/DIEU_PHOI.md › TECHNICAL_DECISIONS §0 (quyền hạn v2.1)
- .agent-workspace/KE_HOACH_TONG_THE.md › PROJECT_IMPLEMENTATION_MASTER_PLAN (mục TASK tương ứng)
- .agent-workspace/KE_HOACH_TONG_THE.md › PROJECT_EXECUTION_MASTER_PLAN (lịch, tiên quyết)
- .agent-workspace/Q-PLAN-02/IMPLEMENTATION_PLAYBOOK.md (mục của các dòng CSV bên dưới)

## 5. Phạm vi tệp được sửa/tạo
- tools/law_rag/pipeline.py
- tools/library/import-local.cjs
- data/law_rag/processed/documents.jsonl

## 6. Không được sửa / không được làm
- Mọi tệp ngoài mục 5 (nếu cần sửa thêm: dừng, hỏi Claude).
- Không sửa tệp ngoài danh sách; không cài gói; không chạy sqlcmd/SQL trên bất kỳ DB nào trừ khi có hồ sơ lượt chạy do Claude phát hành; không sửa `bao-cao/`; không đọc/in `.env`; không commit lên `main`; không tự nghiệm thu; không ghi email, SĐT, MSSV, đường dẫn hồ sơ người dùng vào commit/báo cáo.

## 7. Yêu cầu chức năng
- Viết lệnh nạp 9 tài liệu thành draft (`file_asset` SHA-256, `source_snapshot`, `knowledge_version`), idempotent, mặc định `--dry-run`.
- Chạy `--apply` 2 lần trên DB thử nghiệm phục hồi (hồ sơ lượt chạy) → không trùng.
- Sau nghiệm thu, PO chạy `--apply` trên DB thật theo PO_ACTION_GUIDE (PO-09).

## 8. Yêu cầu kỹ thuật
- Không thêm thư viện/gói mới (cần thì dừng, hỏi Claude/PO). Giữ phong cách mã hiện có (Node CommonJS cho `tools/*.cjs`, TypeScript cho `src/`, Python 3 chuẩn cho `tools/law_rag`).
- Mọi thao tác ghi dữ liệu có chế độ xem trước (`--dry-run`/preview) mặc định.
- Quyền/phê duyệt áp dụng: DB thử: hồ sơ lượt chạy. DB thật: PO-09..

## 9. Kiểm thử bắt buộc
- Lần 2 không tạo bản ghi mới; mọi bản ghi ở trạng thái draft; 0 published mới.
- Hồi quy bắt buộc: `npm run test:offline` (≥ 35/35 trên `main`; ≥ 36/36 sau merge Q-TEST-04A) · `npx tsc --noEmit` exit 0 · Law RAG ≥ 32 · Evaluation ≥ 8.

## 10. Bằng chứng bàn giao
- Báo cáo: (1) tệp đã đổi + `git diff --stat`; (2) lệnh + dòng tổng kết nguyên văn của từng lệnh hồi quy; (3) bảng tiêu chí nghiệm thu → kết quả → dòng log; (4) việc chưa làm; (5) điểm cần Claude/PO quyết. Log lưu `.agent-workspace/logs/<task>_*.log`.

## 11. Điều kiện Claude nghiệm thu
- Lần 2 không tạo bản ghi mới; mọi bản ghi ở trạng thái draft; 0 published mới.
- Chạy --apply 2 lần không trùng (trên DB thử trước)
- Mỗi thủ tục khớp nguyên văn trang gốc ở 5 trường; mẫu 5 thủ tục được người thứ hai kiểm, không sai trường nào.
- Tính lại băm từ tệp khớp 100% với SQL; chạy --apply lần hai không tạo bản ghi trùng.

## 12. Điều kiện dừng
- Trùng bản ghi → sửa khóa idempotent; DB thật lỗi → dừng, khôi phục theo RUNBOOK.
- Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo Claude và PO, không tự xử lý.
```

### AG-TEST02

- **TASK:** Q-TEST-02 · **Dòng CSV:** 5.7, 5.9, 5.10, 5.13, 6.5, 5.22
- **Nhãn:** DỰ THẢO — chờ tiên quyết: Q-DB-01A, Q-DATA-06A, Q-TEST-04B, Q-RAG-01 · CẦN PO PHÊ DUYỆT: PO duyệt DB đích cho ca ghi dữ liệu · CẦN CẬP NHẬT THEO BASELINE TƯƠNG LAI

```text
LỆNH GIAO AG-TEST02 — Q-TEST-02: Kiểm thử HTTP (vòng 1 ở 2B; đủ ở Đợt 5)

## 0. CẬP NHẬT TRƯỚC KHI GIAO (bắt buộc)
- Tiên quyết chưa xong: Q-DB-01A, Q-DATA-06A, Q-TEST-04B, Q-RAG-01 — chỉ giao khi tất cả DONE và đã nghiệm thu.
- Thay baseline bằng hash `main` mới nhất (`git rev-parse main`) và cập nhật số test hồi quy theo baseline đó.
- Đối chiếu lại tên tệp ở mục 5 với mã nguồn tại baseline mới (tệp "(dự kiến)" có thể đã được TASK trước tạo).

## 1. Mục tiêu
Kiểm thử HTTP (vòng 1 ở 2B; đủ ở Đợt 5). Hoàn thành khi đạt mục 11. Kết quả dùng cho: Q-REL-01.

## 2. Bối cảnh và dòng CSV tương ứng
Đồ án Góc Dân Sinh (NestJS + SQL Server + Python RAG `tools/law_rag`). TASK Q-TEST-02, đợt 2B→5, trạng thái hiện tại NOT_STARTED.
- 5.7 — Hoàn thiện trang 3 lĩnh vực và trang tìm kiếm, tìm không dấu và liên kết chéo (trạng thái NEEDS_VERIFICATION)
- 5.9 — Đăng ký, đăng nhập: băm scrypt, cookie HttpOnly và SameSite=Strict (trạng thái NEEDS_VERIFICATION)
- 5.10 — Kiểm thử truy cập trái quyền vào trang quản trị cho từng vai trò, cấm tự duyệt và tự công bố (trạng thái PARTIAL)
- 5.13 — Chạy bộ kiểm thử tự động theo ma trận (test:offline, các test:*-http) và sửa lỗi (trạng thái PARTIAL)
- 6.5 — Kiểm thử chức năng 100% ca bắt buộc theo ma trận kiểm thử (trạng thái NOT_STARTED)
- 5.22 — Chạy các test:*-http với SQL Server thật (auth, knowledge, search, assistant, feedback, source) và lưu kết quả (trạng thái BLOCKED)

## 3. Baseline và nhánh
- Baseline: `main` tại thời điểm giao (hiện `69b9178`; sau khi Q-PLAN-01 và Q-TEST-04A được merge thì dùng HEAD mới).
- Nhánh: `dot2b→5/q-test-02` tạo từ baseline. Không làm trên `main`. Không amend commit đã có của người khác.

## 4. Tài liệu cần đọc
- .agent-workspace/DIEU_PHOI.md › TECHNICAL_DECISIONS §0 (quyền hạn v2.1)
- .agent-workspace/KE_HOACH_TONG_THE.md › PROJECT_IMPLEMENTATION_MASTER_PLAN (mục TASK tương ứng)
- .agent-workspace/KE_HOACH_TONG_THE.md › PROJECT_EXECUTION_MASTER_PLAN (lịch, tiên quyết)
- .agent-workspace/Q-PLAN-02/IMPLEMENTATION_PLAYBOOK.md (mục của các dòng CSV bên dưới)

## 5. Phạm vi tệp được sửa/tạo
- tools/test-auth-http.cjs
- tools/test-knowledge-http.cjs
- tools/test-search-http.cjs
- tools/test-assistant-http.cjs
- tools/test-feedback-http.cjs
- tools/test-source-readiness-http.cjs

## 6. Không được sửa / không được làm
- Mọi tệp ngoài mục 5 (nếu cần sửa thêm: dừng, hỏi Claude).
- Không sửa tệp ngoài danh sách; không cài gói; không chạy sqlcmd/SQL trên bất kỳ DB nào trừ khi có hồ sơ lượt chạy do Claude phát hành; không sửa `bao-cao/`; không đọc/in `.env`; không commit lên `main`; không tự nghiệm thu; không ghi email, SĐT, MSSV, đường dẫn hồ sơ người dùng vào commit/báo cáo.

## 7. Yêu cầu chức năng
- Chạy 6 bộ: `npm run test:auth-http`, `test:knowledge-http`, `test:search-http`, `test:assistant-http`, `test:feedback-http`, `test:source-http`.
- Lập bảng vai trò × chức năng (Master Plan H.2).

## 8. Yêu cầu kỹ thuật
- Không thêm thư viện/gói mới (cần thì dừng, hỏi Claude/PO). Giữ phong cách mã hiện có (Node CommonJS cho `tools/*.cjs`, TypeScript cho `src/`, Python 3 chuẩn cho `tools/law_rag`).
- Mọi thao tác ghi dữ liệu có chế độ xem trước (`--dry-run`/preview) mặc định.
- Quyền/phê duyệt áp dụng: Ca ghi dữ liệu chạy trên DB thử phục hồi (hồ sơ lượt chạy); PO duyệt DB đích.

## 9. Kiểm thử bắt buộc
- 100% ca bắt buộc PASS hoặc có ghi chú.
- Hồi quy bắt buộc: `npm run test:offline` (≥ 35/35 trên `main`; ≥ 36/36 sau merge Q-TEST-04A) · `npx tsc --noEmit` exit 0 · Law RAG ≥ 32 · Evaluation ≥ 8.

## 10. Bằng chứng bàn giao
- Báo cáo: (1) tệp đã đổi + `git diff --stat`; (2) lệnh + dòng tổng kết nguyên văn của từng lệnh hồi quy; (3) bảng tiêu chí nghiệm thu → kết quả → dòng log; (4) việc chưa làm; (5) điểm cần Claude/PO quyết. Log lưu `.agent-workspace/logs/<task>_*.log`.

## 11. Điều kiện Claude nghiệm thu
- 100% ca bắt buộc PASS hoặc có ghi chú.
- 100% ca bắt buộc PASS (TC14).
- Cookie có HttpOnly và SameSite=Strict (xem ở trình duyệt); mật khẩu lưu dạng băm scrypt.
- Mọi ca trái quyền trả 401 hoặc 403; author không tự duyệt, reviewer không tự công bố.
- Mọi test PASS; không còn lỗi làm hỏng chức năng bắt buộc.
- Tìm 'cu tru', 'ho tich' ra đúng trang.
- Tất cả PASS hoặc có ghi chú lỗi và cách xử lý.

## 12. Điều kiện dừng
- Ca ghi chạy nhầm DB thật → DỪNG, báo PO.
- Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo Claude và PO, không tự xử lý.
```

### AG-LLM01

- **TASK:** Q-LLM-01 · **Dòng CSV:** 5.1, 5.3, 5.19
- **Nhãn:** DỰ THẢO — chờ tiên quyết: Q-BE-05, M3, N-10 · CẦN PO PHÊ DUYỆT: PO đồng ý tải mô hình mới (dung lượng lớn) nếu cần · CẦN CẬP NHẬT THEO BASELINE TƯƠNG LAI

```text
LỆNH GIAO AG-LLM01 — Q-LLM-01: Mô hình cục bộ, 20 câu dev

## 0. CẬP NHẬT TRƯỚC KHI GIAO (bắt buộc)
- Tiên quyết chưa xong: Q-BE-05, M3, N-10 — chỉ giao khi tất cả DONE và đã nghiệm thu.
- Thay baseline bằng hash `main` mới nhất (`git rev-parse main`) và cập nhật số test hồi quy theo baseline đó.
- Đối chiếu lại tên tệp ở mục 5 với mã nguồn tại baseline mới (tệp "(dự kiến)" có thể đã được TASK trước tạo).

## 1. Mục tiêu
Mô hình cục bộ, 20 câu dev. Hoàn thành khi đạt mục 11. Kết quả dùng cho: M4; Q-REL-01.

## 2. Bối cảnh và dòng CSV tương ứng
Đồ án Góc Dân Sinh (NestJS + SQL Server + Python RAG `tools/law_rag`). TASK Q-LLM-01, đợt 4, trạng thái hiện tại NOT_STARTED.
- 5.1 — Hỏi đáp RAG: kiểm tra độ dài đầu vào, che email và chuỗi số bí mật trước khi gửi mô hình (trạng thái DONE)
- 5.3 — Sinh câu trả lời kèm citationIds; từ chối nếu mã trích dẫn không tồn tại (trạng thái PARTIAL)
- 5.19 — Bật mô hình (Ollama) và chạy thử 20 câu: có AI_GENERATED không, citationIds có hợp lệ không (trạng thái NOT_STARTED)

## 3. Baseline và nhánh
- Baseline: `main` tại thời điểm giao (hiện `69b9178`; sau khi Q-PLAN-01 và Q-TEST-04A được merge thì dùng HEAD mới).
- Nhánh: `dot4/q-llm-01` tạo từ baseline. Không làm trên `main`. Không amend commit đã có của người khác.

## 4. Tài liệu cần đọc
- .agent-workspace/DIEU_PHOI.md › TECHNICAL_DECISIONS §0 (quyền hạn v2.1)
- .agent-workspace/KE_HOACH_TONG_THE.md › PROJECT_IMPLEMENTATION_MASTER_PLAN (mục TASK tương ứng)
- .agent-workspace/KE_HOACH_TONG_THE.md › PROJECT_EXECUTION_MASTER_PLAN (lịch, tiên quyết)
- .agent-workspace/Q-PLAN-02/IMPLEMENTATION_PLAYBOOK.md (mục của các dòng CSV bên dưới)

## 5. Phạm vi tệp được sửa/tạo
- tools/gds-ollama-doctor.cjs
- tools/ai/doctor.cjs
- data/eval_dev/dev_20.csv (dự kiến)

## 6. Không được sửa / không được làm
- Mọi tệp ngoài mục 5 (nếu cần sửa thêm: dừng, hỏi Claude).
- Không sửa tệp ngoài danh sách; không cài gói; không chạy sqlcmd/SQL trên bất kỳ DB nào trừ khi có hồ sơ lượt chạy do Claude phát hành; không sửa `bao-cao/`; không đọc/in `.env`; không commit lên `main`; không tự nghiệm thu; không ghi email, SĐT, MSSV, đường dẫn hồ sơ người dùng vào commit/báo cáo.

## 7. Yêu cầu chức năng
- Chạy `node tools/gds-ollama-doctor.cjs` kiểm môi trường.
- Chạy 20 câu dev qua `/api/assistant/ask` (cục bộ); ghi mô hình, phiên bản, tham số, máy, độ trễ.
- Chọn mô hình theo D5 (GPU tích hợp, không CUDA).

## 8. Yêu cầu kỹ thuật
- Không thêm thư viện/gói mới (cần thì dừng, hỏi Claude/PO). Giữ phong cách mã hiện có (Node CommonJS cho `tools/*.cjs`, TypeScript cho `src/`, Python 3 chuẩn cho `tools/law_rag`).
- Mọi thao tác ghi dữ liệu có chế độ xem trước (`--dry-run`/preview) mặc định.
- Quyền/phê duyệt áp dụng: Claude nghiệm thu; tải mô hình mới (dung lượng lớn) cần PO đồng ý.

## 9. Kiểm thử bắt buộc
- ≥ 1 AI_GENERATED; citation hợp lệ 100% (6 điều kiện) trên dev.
- Hồi quy bắt buộc: `npm run test:offline` (≥ 35/35 trên `main`; ≥ 36/36 sau merge Q-TEST-04A) · `npx tsc --noEmit` exit 0 · Law RAG ≥ 32 · Evaluation ≥ 8.

## 10. Bằng chứng bàn giao
- Báo cáo: (1) tệp đã đổi + `git diff --stat`; (2) lệnh + dòng tổng kết nguyên văn của từng lệnh hồi quy; (3) bảng tiêu chí nghiệm thu → kết quả → dòng log; (4) việc chưa làm; (5) điểm cần Claude/PO quyết. Log lưu `.agent-workspace/logs/<task>_*.log`.

## 11. Điều kiện Claude nghiệm thu
- ≥ 1 AI_GENERATED; citation hợp lệ 100% (6 điều kiện) trên dev.
- Chạy 20 câu: mọi câu AI_GENERATED có ít nhất một citationId hợp lệ (TC20 = 100%).
- Có ít nhất một câu AI_GENERATED; citationIds hợp lệ 100% trên các câu đó; ghi tên mô hình.
- test:offline PASS; nhập email, số thẻ, OTP thử: không còn trong nội dung gửi mô hình.

## 12. Điều kiện dừng
- Quá chậm → thử mô hình nhỏ hơn; ghi hạn chế; không dùng dịch vụ trả phí.
- Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo Claude và PO, không tự xử lý.
```

### AG-REL01

- **TASK:** Q-REL-01 · **Dòng CSV:** 5.11, 5.17, N-12
- **Nhãn:** DỰ THẢO — chờ tiên quyết: M4, Q-RAG-06, Q-EVAL-02, Q-EVAL-05, Q-TEST-02, Q-TEST-03, E-M1, E-M2, PO-12 · CẦN PO PHÊ DUYỆT: PO-12 (chấp nhận tag đóng băng) · CẦN CẬP NHẬT THEO BASELINE TƯƠNG LAI

```text
LỆNH GIAO AG-REL01 — Q-REL-01: Đóng băng + manifest (E-M5)

## 0. CẬP NHẬT TRƯỚC KHI GIAO (bắt buộc)
- Tiên quyết chưa xong: M4, Q-RAG-06, Q-EVAL-02, Q-EVAL-05, Q-TEST-02, Q-TEST-03, E-M1, E-M2, PO-12 — chỉ giao khi tất cả DONE và đã nghiệm thu.
- Thay baseline bằng hash `main` mới nhất (`git rev-parse main`) và cập nhật số test hồi quy theo baseline đó.
- Đối chiếu lại tên tệp ở mục 5 với mã nguồn tại baseline mới (tệp "(dự kiến)" có thể đã được TASK trước tạo).

## 1. Mục tiêu
Đóng băng + manifest (E-M5). Hoàn thành khi đạt mục 11. Kết quả dùng cho: Q-EVAL-03; Q-TEST-05; Q-TEST-06.

## 2. Bối cảnh và dòng CSV tương ứng
Đồ án Góc Dân Sinh (NestJS + SQL Server + Python RAG `tools/law_rag`). TASK Q-REL-01, đợt 5, trạng thái hiện tại NOT_STARTED.
- 5.11 — Rà soát mật khẩu, API key, cấu hình bí mật không nằm trong mã nguồn hay giao diện (trạng thái DONE)
- 5.17 — Đóng băng phiên bản mã nguồn và kho tri thức trước thực nghiệm (gắn nhãn, ghi SHA-256) (trạng thái NOT_STARTED)
- N-12 — Đóng gói bằng chứng tái lập thực nghiệm (manifest Q-REL-01) (trạng thái NOT_STARTED)

## 3. Baseline và nhánh
- Baseline: `main` tại thời điểm giao (hiện `69b9178`; sau khi Q-PLAN-01 và Q-TEST-04A được merge thì dùng HEAD mới).
- Nhánh: `dot5/q-rel-01` tạo từ baseline. Không làm trên `main`. Không amend commit đã có của người khác.

## 4. Tài liệu cần đọc
- .agent-workspace/DIEU_PHOI.md › TECHNICAL_DECISIONS §0 (quyền hạn v2.1)
- .agent-workspace/KE_HOACH_TONG_THE.md › PROJECT_IMPLEMENTATION_MASTER_PLAN (mục TASK tương ứng)
- .agent-workspace/KE_HOACH_TONG_THE.md › PROJECT_EXECUTION_MASTER_PLAN (lịch, tiên quyết)
- .agent-workspace/Q-PLAN-02/IMPLEMENTATION_PLAYBOOK.md (mục của các dòng CSV bên dưới)

## 5. Phạm vi tệp được sửa/tạo
- tools/law_rag/
- data/eval_corpus/ (dự kiến)

## 6. Không được sửa / không được làm
- Mọi tệp ngoài mục 5 (nếu cần sửa thêm: dừng, hỏi Claude).
- Không sửa tệp ngoài danh sách; không cài gói; không chạy sqlcmd/SQL trên bất kỳ DB nào trừ khi có hồ sơ lượt chạy do Claude phát hành; không sửa `bao-cao/`; không đọc/in `.env`; không commit lên `main`; không tự nghiệm thu; không ghi email, SĐT, MSSV, đường dẫn hồ sơ người dùng vào commit/báo cáo.

## 7. Yêu cầu chức năng
- Quét bí mật và dữ liệu cá nhân; lập manifest G.6 (commit, chỉ mục, mô hình, tham số, SHA-256).
- Antigravity gắn tag `freeze-v1` sau khi PO chấp nhận (PO-12).

## 8. Yêu cầu kỹ thuật
- Không thêm thư viện/gói mới (cần thì dừng, hỏi Claude/PO). Giữ phong cách mã hiện có (Node CommonJS cho `tools/*.cjs`, TypeScript cho `src/`, Python 3 chuẩn cho `tools/law_rag`).
- Mọi thao tác ghi dữ liệu có chế độ xem trước (`--dry-run`/preview) mặc định.
- Quyền/phê duyệt áp dụng: PO-12; Claude kiểm manifest.

## 9. Kiểm thử bắt buộc
- Tính lại SHA-256 khớp manifest.
- Hồi quy bắt buộc: `npm run test:offline` (≥ 35/35 trên `main`; ≥ 36/36 sau merge Q-TEST-04A) · `npx tsc --noEmit` exit 0 · Law RAG ≥ 32 · Evaluation ≥ 8.

## 10. Bằng chứng bàn giao
- Báo cáo: (1) tệp đã đổi + `git diff --stat`; (2) lệnh + dòng tổng kết nguyên văn của từng lệnh hồi quy; (3) bảng tiêu chí nghiệm thu → kết quả → dòng log; (4) việc chưa làm; (5) điểm cần Claude/PO quyết. Log lưu `.agent-workspace/logs/<task>_*.log`.

## 11. Điều kiện Claude nghiệm thu
- Tính lại SHA-256 khớp manifest.
- Master Plan G.6
- Tìm khóa hoặc mật khẩu: 0 kết quả trong mã và lịch sử commit.
- Tính lại băm khớp bảng trong báo cáo.

## 12. Điều kiện dừng
- Sửa mã sau đóng băng → `freeze-v1.1`, chạy lại toàn bộ C0–C4.
- Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo Claude và PO, không tự xử lý.
```

### AG-REL02

- **TASK:** Q-REL-02 · **Dòng CSV:** 8.5
- **Nhãn:** DỰ THẢO — chờ tiên quyết: Q-REL-01, Q-EVAL-03, Q-TEST-05, Q-TEST-06, Q-DOC-01, Q-GOV-02, WP-SCORE, PO-12 · CẦN PO PHÊ DUYỆT: PO-12 (tiên quyết Q-REL-02, chấp nhận phát hành) · CẦN CẬP NHẬT THEO BASELINE TƯƠNG LAI

```text
LỆNH GIAO AG-REL02 — Q-REL-02: Gói nộp đã rà dữ liệu cá nhân

## 0. CẬP NHẬT TRƯỚC KHI GIAO (bắt buộc)
- Tiên quyết chưa xong: Q-REL-01, Q-EVAL-03, Q-TEST-05, Q-TEST-06, Q-DOC-01, Q-GOV-02, WP-SCORE, PO-12 — chỉ giao khi tất cả DONE và đã nghiệm thu.
- Thay baseline bằng hash `main` mới nhất (`git rev-parse main`) và cập nhật số test hồi quy theo baseline đó.
- Đối chiếu lại tên tệp ở mục 5 với mã nguồn tại baseline mới (tệp "(dự kiến)" có thể đã được TASK trước tạo).

## 1. Mục tiêu
Gói nộp đã rà dữ liệu cá nhân. Hoàn thành khi đạt mục 11. Kết quả dùng cho: M7.

## 2. Bối cảnh và dòng CSV tương ứng
Đồ án Góc Dân Sinh (NestJS + SQL Server + Python RAG `tools/law_rag`). TASK Q-REL-02, đợt 7–8, trạng thái hiện tại NOT_STARTED.
- 8.5 — Đóng gói mã nguồn, tài liệu hướng dẫn, kho tri thức và bộ 100 câu (trạng thái NOT_STARTED)

## 3. Baseline và nhánh
- Baseline: `main` tại thời điểm giao (hiện `69b9178`; sau khi Q-PLAN-01 và Q-TEST-04A được merge thì dùng HEAD mới).
- Nhánh: `dot7–8/q-rel-02` tạo từ baseline. Không làm trên `main`. Không amend commit đã có của người khác.

## 4. Tài liệu cần đọc
- .agent-workspace/DIEU_PHOI.md › TECHNICAL_DECISIONS §0 (quyền hạn v2.1)
- .agent-workspace/KE_HOACH_TONG_THE.md › PROJECT_IMPLEMENTATION_MASTER_PLAN (mục TASK tương ứng)
- .agent-workspace/KE_HOACH_TONG_THE.md › PROJECT_EXECUTION_MASTER_PLAN (lịch, tiên quyết)
- .agent-workspace/Q-PLAN-02/IMPLEMENTATION_PLAYBOOK.md (mục của các dòng CSV bên dưới)

## 5. Phạm vi tệp được sửa/tạo
- (không)

## 6. Không được sửa / không được làm
- Mọi tệp ngoài mục 5 (nếu cần sửa thêm: dừng, hỏi Claude).
- Không sửa tệp ngoài danh sách; không cài gói; không chạy sqlcmd/SQL trên bất kỳ DB nào trừ khi có hồ sơ lượt chạy do Claude phát hành; không sửa `bao-cao/`; không đọc/in `.env`; không commit lên `main`; không tự nghiệm thu; không ghi email, SĐT, MSSV, đường dẫn hồ sơ người dùng vào commit/báo cáo.

## 7. Yêu cầu chức năng
- Đóng gói mã nguồn (từ tag), tài liệu, kho tri thức, 100 câu, kết quả; quét P-07 (email, SĐT, MSSV, đường dẫn máy, token, .bak, .env, log).

## 8. Yêu cầu kỹ thuật
- Không thêm thư viện/gói mới (cần thì dừng, hỏi Claude/PO). Giữ phong cách mã hiện có (Node CommonJS cho `tools/*.cjs`, TypeScript cho `src/`, Python 3 chuẩn cho `tools/law_rag`).
- Mọi thao tác ghi dữ liệu có chế độ xem trước (`--dry-run`/preview) mặc định.
- Quyền/phê duyệt áp dụng: PO-12; tiên quyết bổ sung 9.2 (chờ PO duyệt).

## 9. Kiểm thử bắt buộc
- Người ngoài tái lập được (Q-TEST-05); quét 0 phát hiện.
- Hồi quy bắt buộc: `npm run test:offline` (≥ 35/35 trên `main`; ≥ 36/36 sau merge Q-TEST-04A) · `npx tsc --noEmit` exit 0 · Law RAG ≥ 32 · Evaluation ≥ 8.

## 10. Bằng chứng bàn giao
- Báo cáo: (1) tệp đã đổi + `git diff --stat`; (2) lệnh + dòng tổng kết nguyên văn của từng lệnh hồi quy; (3) bảng tiêu chí nghiệm thu → kết quả → dòng log; (4) việc chưa làm; (5) điểm cần Claude/PO quyết. Log lưu `.agent-workspace/logs/<task>_*.log`.

## 11. Điều kiện Claude nghiệm thu
- Người ngoài tái lập được (Q-TEST-05); quét 0 phát hiện.
- Người ngoài tái lập theo README được các bước chính.

## 12. Điều kiện dừng
- Phát hiện dữ liệu cá nhân → loại khỏi gói, báo PO.
- Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo Claude và PO, không tự xử lý.
```

### AG-DATA09

- **TASK:** Q-DATA-09 · **Dòng CSV:** 4.35, 4.36
- **Nhãn:** DỰ THẢO — chờ tiên quyết: Q-DB-01A, X5-CTRL, PO-09 · CẦN PO PHÊ DUYỆT: PO-09 + PO cài lịch chạy (cấu hình hệ thống) · CẦN CẬP NHẬT THEO BASELINE TƯƠNG LAI

```text
LỆNH GIAO AG-DATA09 — Q-DATA-09: Import RSS + lịch chạy

## 0. CẬP NHẬT TRƯỚC KHI GIAO (bắt buộc)
- Tiên quyết chưa xong: Q-DB-01A, X5-CTRL, PO-09 — chỉ giao khi tất cả DONE và đã nghiệm thu.
- Thay baseline bằng hash `main` mới nhất (`git rev-parse main`) và cập nhật số test hồi quy theo baseline đó.
- Đối chiếu lại tên tệp ở mục 5 với mã nguồn tại baseline mới (tệp "(dự kiến)" có thể đã được TASK trước tạo).

## 1. Mục tiêu
Import RSS + lịch chạy. Hoàn thành khi đạt mục 11. Kết quả dùng cho: Q-BE-06.

## 2. Bối cảnh và dòng CSV tương ứng
Đồ án Góc Dân Sinh (NestJS + SQL Server + Python RAG `tools/law_rag`). TASK Q-DATA-09, đợt 3, trạng thái hiện tại NOT_STARTED.
- 4.35 — Nạp metadata RSS Công báo vào bảng chờ duyệt, lọc theo phạm vi và tải bản gốc từ CDN chính phủ (trạng thái PARTIAL)
- 4.36 — Đặt lịch chạy RSS định kỳ và nhật ký chạy (trạng thái PARTIAL)

## 3. Baseline và nhánh
- Baseline: `main` tại thời điểm giao (hiện `69b9178`; sau khi Q-PLAN-01 và Q-TEST-04A được merge thì dùng HEAD mới).
- Nhánh: `dot3/q-data-09` tạo từ baseline. Không làm trên `main`. Không amend commit đã có của người khác.

## 4. Tài liệu cần đọc
- .agent-workspace/DIEU_PHOI.md › TECHNICAL_DECISIONS §0 (quyền hạn v2.1)
- .agent-workspace/KE_HOACH_TONG_THE.md › PROJECT_IMPLEMENTATION_MASTER_PLAN (mục TASK tương ứng)
- .agent-workspace/KE_HOACH_TONG_THE.md › PROJECT_EXECUTION_MASTER_PLAN (lịch, tiên quyết)
- .agent-workspace/Q-PLAN-02/IMPLEMENTATION_PLAYBOOK.md (mục của các dòng CSV bên dưới)

## 5. Phạm vi tệp được sửa/tạo
- tools/source/import-official-feed.cjs
- tools/source/sync-official-feed.cjs
- sql/11_Schema_Bo_Sung_RSS.sql

## 6. Không được sửa / không được làm
- Mọi tệp ngoài mục 5 (nếu cần sửa thêm: dừng, hỏi Claude).
- Không sửa tệp ngoài danh sách; không cài gói; không chạy sqlcmd/SQL trên bất kỳ DB nào trừ khi có hồ sơ lượt chạy do Claude phát hành; không sửa `bao-cao/`; không đọc/in `.env`; không commit lên `main`; không tự nghiệm thu; không ghi email, SĐT, MSSV, đường dẫn hồ sơ người dùng vào commit/báo cáo.

## 7. Yêu cầu chức năng
- Kiểm `npm run source:rss-db-preview` (chỉ xem) trên DB thử; lần 2 không trùng; không tự publish.
- Lịch chạy: chỉ PO cài sau khi Claude nghiệm thu (thay thế X5 cũ, trỏ về repo này).

## 8. Yêu cầu kỹ thuật
- Không thêm thư viện/gói mới (cần thì dừng, hỏi Claude/PO). Giữ phong cách mã hiện có (Node CommonJS cho `tools/*.cjs`, TypeScript cho `src/`, Python 3 chuẩn cho `tools/law_rag`).
- Mọi thao tác ghi dữ liệu có chế độ xem trước (`--dry-run`/preview) mặc định.
- Quyền/phê duyệt áp dụng: PO (ghi DB thật; lịch chạy là cấu hình hệ thống).

## 9. Kiểm thử bắt buộc
- Lần chạy 2 không tạo trùng; 0 published tự động.
- Hồi quy bắt buộc: `npm run test:offline` (≥ 35/35 trên `main`; ≥ 36/36 sau merge Q-TEST-04A) · `npx tsc --noEmit` exit 0 · Law RAG ≥ 32 · Evaluation ≥ 8.

## 10. Bằng chứng bàn giao
- Báo cáo: (1) tệp đã đổi + `git diff --stat`; (2) lệnh + dòng tổng kết nguyên văn của từng lệnh hồi quy; (3) bảng tiêu chí nghiệm thu → kết quả → dòng log; (4) việc chưa làm; (5) điểm cần Claude/PO quyết. Log lưu `.agent-workspace/logs/<task>_*.log`.

## 11. Điều kiện Claude nghiệm thu
- Lần chạy 2 không tạo trùng; 0 published tự động.
- Chạy hai lần: lần hai không thêm bản ghi trùng (uid); không bản ghi nào tự chuyển sang published; congbao-run-log.jsonl ghi cả hai lần.
- Chạy liên tiếp 3 chu kỳ; mỗi chu kỳ ghi một dòng nhật ký; kiểm tay ít nhất một bản ghi mới xuất hiện đúng.

## 12. Điều kiện dừng
- Tác vụ cũ X5 vẫn chạy → dừng, báo PO.
- Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo Claude và PO, không tự xử lý.
```

## DỰ THẢO — CHỜ TIÊN QUYẾT / CẬP NHẬT BASELINE

### AG-04B

- **TASK:** Q-TEST-04B · **Dòng CSV:** N-02
- **Nhãn:** DỰ THẢO — chờ tiên quyết: Q-TEST-04A · CẦN CẬP NHẬT THEO BASELINE TƯƠNG LAI · Trong gói SQL-TEST PO đã cấp (TECHNICAL_DECISIONS §0.4); Claude phát hành hồ sơ lượt chạy

```text
LỆNH GIAO AG-04B — Q-TEST-04B: Chạy live harness trên DB thử nghiệm

## 0. CẬP NHẬT TRƯỚC KHI GIAO (bắt buộc)
- Tiên quyết chưa xong: Q-TEST-04A — chỉ giao khi tất cả DONE và đã nghiệm thu.
- Thay baseline bằng hash `main` mới nhất (`git rev-parse main`) và cập nhật số test hồi quy theo baseline đó.
- Đối chiếu lại tên tệp ở mục 5 với mã nguồn tại baseline mới (tệp "(dự kiến)" có thể đã được TASK trước tạo).

## 1. Mục tiêu
Chạy live harness trên DB thử nghiệm. Hoàn thành khi đạt mục 11. Kết quả dùng cho: Q-DB-03.

## 2. Bối cảnh và dòng CSV tương ứng
Đồ án Góc Dân Sinh (NestJS + SQL Server + Python RAG `tools/law_rag`). TASK Q-TEST-04B, đợt 2A, trạng thái hiện tại NOT_STARTED.
- N-02 — Gia cố SQL harness trước lần dùng tiếp (F1, R4, M3, M5) (trạng thái PARTIAL)

## 3. Baseline và nhánh
- Baseline: `main` tại thời điểm giao (hiện `69b9178`; sau khi Q-PLAN-01 và Q-TEST-04A được merge thì dùng HEAD mới).
- Nhánh: `dot2a/q-test-04b` tạo từ baseline. Không làm trên `main`. Không amend commit đã có của người khác.

## 4. Tài liệu cần đọc
- .agent-workspace/DIEU_PHOI.md › TECHNICAL_DECISIONS §0 (quyền hạn v2.1)
- .agent-workspace/KE_HOACH_TONG_THE.md › PROJECT_IMPLEMENTATION_MASTER_PLAN (mục TASK tương ứng)
- .agent-workspace/KE_HOACH_TONG_THE.md › PROJECT_EXECUTION_MASTER_PLAN (lịch, tiên quyết)
- .agent-workspace/Q-PLAN-02/IMPLEMENTATION_PLAYBOOK.md (mục của các dòng CSV bên dưới)

## 5. Phạm vi tệp được sửa/tạo
- tools/sql-test/harness-core.cjs
- tools/sql-test/q-db-02-harness.cjs
- tools/sql-test/approvals/ (gitignored, dự kiến)
- sql/10_Tao_Bang_Phan_Hoi_Tro_Ly.sql
- sql/12_Mo_Rong_Trang_Thai_Phan_Hoi.sql

## 6. Không được sửa / không được làm
- Mọi tệp ngoài mục 5 (nếu cần sửa thêm: dừng, hỏi Claude).
- Không sửa tệp ngoài danh sách; không cài gói; không chạy sqlcmd/SQL trên bất kỳ DB nào trừ khi có hồ sơ lượt chạy do Claude phát hành; không sửa `bao-cao/`; không đọc/in `.env`; không commit lên `main`; không tự nghiệm thu; không ghi email, SĐT, MSSV, đường dẫn hồ sơ người dùng vào commit/báo cáo.

## 7. Yêu cầu chức năng
- Claude phát hành hồ sơ `tools/sql-test/approvals/<run_id>.json` (task, run_id UUID, server localhost, mode, test_db_name khớp `^GocDanSinh_HarnessTest_[0-9a-f]{8}$`, scripts, hạn ≤ 24h).
- Antigravity chạy `npm run test:sql-feedback-status-live -- --approval tools/sql-test/approvals/<run_id>.json` (cú pháp tham số xác nhận lại theo mã đã nghiệm thu 04A).
- Antigravity nộp log, chữ ký BEFORE/AFTER của `GocDanSinh` (hash), danh sách DB còn lại sau chạy.
- Claude kiểm: chữ ký trước = sau; 0 DB `GocDanSinh_HarnessTest_*` còn sót (truy vấn chỉ đọc `sys.databases`).

## 8. Yêu cầu kỹ thuật
- Không thêm thư viện/gói mới (cần thì dừng, hỏi Claude/PO). Giữ phong cách mã hiện có (Node CommonJS cho `tools/*.cjs`, TypeScript cho `src/`, Python 3 chuẩn cho `tools/law_rag`).
- Mọi thao tác ghi dữ liệu có chế độ xem trước (`--dry-run`/preview) mặc định.
- Quyền/phê duyệt áp dụng: Gói SQL-TEST của PO (PLAN_DOT2A §8.2) + hồ sơ lượt chạy dùng 1 lần do Claude phát hành. Không áp dụng cho DB thật..

## 9. Kiểm thử bắt buộc
- 15 kịch bản Q-DB-02 + kịch bản mới PASS.
- Chữ ký `GocDanSinh` BEFORE = AFTER.
- Không còn DB thử; hồ sơ đã `.consumed`.
- AFTER không chụp được → kết quả INCOMPLETE, không được coi là PASS.
- Hồi quy bắt buộc: `npm run test:offline` (≥ 35/35 trên `main`; ≥ 36/36 sau merge Q-TEST-04A) · `npx tsc --noEmit` exit 0 · Law RAG ≥ 32 · Evaluation ≥ 8.

## 10. Bằng chứng bàn giao
- Báo cáo: (1) tệp đã đổi + `git diff --stat`; (2) lệnh + dòng tổng kết nguyên văn của từng lệnh hồi quy; (3) bảng tiêu chí nghiệm thu → kết quả → dòng log; (4) việc chưa làm; (5) điểm cần Claude/PO quyết. Log lưu `.agent-workspace/logs/<task>_*.log`.

## 11. Điều kiện Claude nghiệm thu
- 15 kịch bản Q-DB-02 + kịch bản mới PASS.
- Chữ ký `GocDanSinh` BEFORE = AFTER.
- Không còn DB thử; hồ sơ đã `.consumed`.
- AFTER không chụp được → kết quả INCOMPLETE, không được coi là PASS.
- HANDOFF_Q-TEST-04 §7–8

## 12. Điều kiện dừng
- FAIL kịch bản → phân tích log, có thể chạy lại với hồ sơ MỚI (run_id mới).
- DB thử sót lại → Claude phát hành hồ sơ dọn dẹp riêng.
- Chữ ký `GocDanSinh` thay đổi → DỪNG mọi lượt, báo PO ngay.
- Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo Claude và PO, không tự xử lý.
```

### CL-DB03

- **TASK:** Q-DB-03 · **Dòng CSV:** N-01, N-03
- **Nhãn:** DỰ THẢO — chờ tiên quyết: Q-TEST-04B

```text
PROMPT CLAUDE CODE CL-DB03 — Sao lưu, phục hồi thử và diễn tập migration

## Mục tiêu
Có bản sao lưu kiểm chứng của DB thật và diễn tập `10 → 11 → 12` trên bản phục hồi; lập RUNBOOK.

## Bối cảnh
Đồ án Góc Dân Sinh; Claude là Technical Lead theo TECHNICAL_DECISIONS §0 (v2.1). TASK: Q-DB-03. Dòng CSV:
- N-01 — Sao lưu và diễn tập phục hồi DB trước migration
- N-03 — Diễn tập migration 07/10/11/12 trên bản phục hồi dữ liệu thật; kịch bản an toàn cho sql/07 (chưa từng chạy) và sql/11 (mới chạy trên DB tạo mới)

## Tài liệu cần đọc
- .agent-workspace/DIEU_PHOI.md › TECHNICAL_DECISIONS §0 (quyền hạn v2.1)
- .agent-workspace/KE_HOACH_TONG_THE.md › PROJECT_IMPLEMENTATION_MASTER_PLAN (mục TASK tương ứng)
- .agent-workspace/KE_HOACH_TONG_THE.md › PROJECT_EXECUTION_MASTER_PLAN (lịch, tiên quyết)
- .agent-workspace/Q-PLAN-02/IMPLEMENTATION_PLAYBOOK.md (mục của các dòng CSV bên dưới)

## Phạm vi được phép
- BACKUP `COPY_ONLY, CHECKSUM` DB thật theo runbook (quyền Claude).
- RESTORE vào `GocDanSinh_RestoreTest_<hex8>` dùng hồ sơ trong gói SQL-TEST (TECHNICAL_DECISIONS §0.4).
- Dùng harness đã nghiệm thu (04A/04B).

## Phạm vi cấm
- Không RESTORE đè `GocDanSinh`; không WITH REPLACE; không DDL/DML trên DB thật; không bắt đầu nếu PO-01 (X5) chưa xử lý.
- Không đọc/in `.env`; không sửa `bao-cao/`; không force push, không viết lại lịch sử; không ghi dữ liệu cá nhân vào tài liệu mới.

## Các bước thực hiện
- Kiểm dung lượng: FILELISTONLY + 2×LDF + 20% (tối thiểu 1 GB) trên ổ chứa Backup.
- Quiesce: xác nhận 0 phiên khác trên `GocDanSinh`, X5 đã tạm dừng (nếu PO-01 xong).
- Chụp chữ ký xác định (Master Plan F.5) → BACKUP `COPY_ONLY, CHECKSUM, INIT` → chụp chữ ký lần 2 (phải bằng lần 1).
- RESTORE VERIFYONLY; RESTORE vào DB `GocDanSinh_RestoreTest_<hex8>`.
- Trên DB phục hồi: chạy `10 → 11 → 12`, kiểm schema; chạy `sql/07` dương tính và âm tính; tiêm lỗi giữa `sql/11` để ghi trạng thái từng phần.
- Viết `docs/RUNBOOK_DB.md` (thứ tự, lệnh, điểm dừng, rollback 2 phương án); dọn DB phục hồi.

## Điều kiện nghiệm thu
- VERIFYONLY OK; chữ ký DB phục hồi = DB thật trước migration.
- Diễn tập 10→11→12 PASS; lỗi giữa `sql/11` được ghi đúng trạng thái.
- RUNBOOK đủ mục, Antigravity/PO làm theo được.

## Cấu trúc báo cáo
- Dung lượng
- Chữ ký trước/sau
- Kết quả VERIFYONLY/RESTORE
- Diễn tập + lỗi tiêm
- RUNBOOK

## Điều kiện dừng
- Thiếu dung lượng → dừng, báo PO (dọn ổ là việc của PO).
- Chữ ký trước/sau BACKUP khác nhau → có ghi vào DB trong lúc sao lưu; tìm nguồn ghi (X5?), làm lại.
- Diễn tập lỗi → sửa kịch bản SQL là TASK riêng của Antigravity, cần review.
```

### AG-DATA02

- **TASK:** Q-DATA-02 · **Dòng CSV:** 4.5, 4.19, 4.26
- **Nhãn:** DỰ THẢO — chờ tiên quyết: Q-DATA-05 · CẦN CẬP NHẬT THEO BASELINE TƯƠNG LAI

```text
LỆNH GIAO AG-DATA02 — Q-DATA-02: Chuẩn hóa, kiểm tra metadata

## 0. CẬP NHẬT TRƯỚC KHI GIAO (bắt buộc)
- Tiên quyết chưa xong: Q-DATA-05 — chỉ giao khi tất cả DONE và đã nghiệm thu.
- Thay baseline bằng hash `main` mới nhất (`git rev-parse main`) và cập nhật số test hồi quy theo baseline đó.
- Đối chiếu lại tên tệp ở mục 5 với mã nguồn tại baseline mới (tệp "(dự kiến)" có thể đã được TASK trước tạo).

## 1. Mục tiêu
Chuẩn hóa, kiểm tra metadata. Hoàn thành khi đạt mục 11. Kết quả dùng cho: WP-META; Q-RAG-04; Q-DATA-07.

## 2. Bối cảnh và dòng CSV tương ứng
Đồ án Góc Dân Sinh (NestJS + SQL Server + Python RAG `tools/law_rag`). TASK Q-DATA-02, đợt 2A, trạng thái hiện tại NOT_STARTED.
- 4.5 — Gán siêu dữ liệu bắt buộc cho từng tài liệu: nguồn, phiên bản, hiệu lực, phạm vi, lĩnh vực, địa phương (trạng thái NOT_STARTED)
- 4.19 — Điền doc_number, effective_from, source_url cho 9 tài liệu law_rag rồi đưa vào kiểm duyệt SQL (trạng thái NOT_STARTED)
- 4.26 — Mở rộng bản ghi tài liệu: ngày hết hiệu lực, trạng thái, văn bản thay thế, cơ quan ban hành; kiểm tệp nạp tay có đủ ngày truy cập và SHA-256 (trạng thái NOT_STARTED)

## 3. Baseline và nhánh
- Baseline: `main` tại thời điểm giao (hiện `69b9178`; sau khi Q-PLAN-01 và Q-TEST-04A được merge thì dùng HEAD mới).
- Nhánh: `dot2a/q-data-02` tạo từ baseline. Không làm trên `main`. Không amend commit đã có của người khác.

## 4. Tài liệu cần đọc
- .agent-workspace/DIEU_PHOI.md › TECHNICAL_DECISIONS §0 (quyền hạn v2.1)
- .agent-workspace/KE_HOACH_TONG_THE.md › PROJECT_IMPLEMENTATION_MASTER_PLAN (mục TASK tương ứng)
- .agent-workspace/KE_HOACH_TONG_THE.md › PROJECT_EXECUTION_MASTER_PLAN (lịch, tiên quyết)
- .agent-workspace/Q-PLAN-02/IMPLEMENTATION_PLAYBOOK.md (mục của các dòng CSV bên dưới)

## 5. Phạm vi tệp được sửa/tạo
- tools/law_rag/pipeline.py
- data/law_rag/processed/documents.jsonl
- tools/law_rag/check_metadata.py (dự kiến)

## 6. Không được sửa / không được làm
- Mọi tệp ngoài mục 5 (nếu cần sửa thêm: dừng, hỏi Claude).
- Không sửa tệp ngoài danh sách; không cài gói; không chạy sqlcmd/SQL trên bất kỳ DB nào trừ khi có hồ sơ lượt chạy do Claude phát hành; không sửa `bao-cao/`; không đọc/in `.env`; không commit lên `main`; không tự nghiệm thu; không ghi email, SĐT, MSSV, đường dẫn hồ sơ người dùng vào commit/báo cáo.

## 7. Yêu cầu chức năng
- Bổ sung trường bắt buộc vào bản ghi tài liệu: doc_number, issuing_body, effective_from, effective_to, status, replaced_by, source_url, accessed_at.
- Viết `check_metadata.py` báo thiếu trường cho từng tài liệu (exit ≠ 0 nếu thiếu).
- Cung cấp cách nhập metadata từ bảng CSV do nhóm điền (WP-META) — không tự điền giá trị.

## 8. Yêu cầu kỹ thuật
- Không thêm thư viện/gói mới (cần thì dừng, hỏi Claude/PO). Giữ phong cách mã hiện có (Node CommonJS cho `tools/*.cjs`, TypeScript cho `src/`, Python 3 chuẩn cho `tools/law_rag`).
- Mọi thao tác ghi dữ liệu có chế độ xem trước (`--dry-run`/preview) mặc định.
- Quyền/phê duyệt áp dụng: Claude giao + nghiệm thu.

## 9. Kiểm thử bắt buộc
- `check_metadata.py` chạy trên 9 tài liệu hiện có báo đúng các trường thiếu (hiện 9/9 thiếu doc_number, source_url).
- Hồi quy bắt buộc: `npm run test:offline` (≥ 35/35 trên `main`; ≥ 36/36 sau merge Q-TEST-04A) · `npx tsc --noEmit` exit 0 · Law RAG ≥ 32 · Evaluation ≥ 8.

## 10. Bằng chứng bàn giao
- Báo cáo: (1) tệp đã đổi + `git diff --stat`; (2) lệnh + dòng tổng kết nguyên văn của từng lệnh hồi quy; (3) bảng tiêu chí nghiệm thu → kết quả → dòng log; (4) việc chưa làm; (5) điểm cần Claude/PO quyết. Log lưu `.agent-workspace/logs/<task>_*.log`.

## 11. Điều kiện Claude nghiệm thu
- `check_metadata.py` chạy trên 9 tài liệu hiện có báo đúng các trường thiếu (hiện 9/9 thiếu doc_number, source_url).
- Chạy collect và import-local với tệp thử: bản ghi có đủ trường; script kiểm 4.5 báo 0 thiếu.
- Script báo 0 tài liệu thiếu trường; mẫu 5 tài liệu so với trang gốc khớp.
- Script kiểm 4.5 báo 0 thiếu cho 9 tài liệu.

## 12. Điều kiện dừng
- Thay đổi schema làm vỡ `chunks.jsonl` → bảo đảm tương thích ngược, test.
- Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo Claude và PO, không tự xử lý.
```

### AG-DB04

- **TASK:** Q-DB-04 · **Dòng CSV:** 3.4, N-09
- **Nhãn:** DỰ THẢO — chờ tiên quyết: Q-DB-01A · CẦN CẬP NHẬT THEO BASELINE TƯƠNG LAI

```text
LỆNH GIAO AG-DB04 — Q-DB-04: Đối chiếu schema/FK/ERD; sửa test, README

## 0. CẬP NHẬT TRƯỚC KHI GIAO (bắt buộc)
- Tiên quyết chưa xong: Q-DB-01A — chỉ giao khi tất cả DONE và đã nghiệm thu.
- Thay baseline bằng hash `main` mới nhất (`git rev-parse main`) và cập nhật số test hồi quy theo baseline đó.
- Đối chiếu lại tên tệp ở mục 5 với mã nguồn tại baseline mới (tệp "(dự kiến)" có thể đã được TASK trước tạo).

## 1. Mục tiêu
Đối chiếu schema/FK/ERD; sửa test, README. Hoàn thành khi đạt mục 11. Kết quả dùng cho: M1; Q-DOC-05.

## 2. Bối cảnh và dòng CSV tương ứng
Đồ án Góc Dân Sinh (NestJS + SQL Server + Python RAG `tools/law_rag`). TASK Q-DB-04, đợt 2A, trạng thái hiện tại NOT_STARTED.
- 3.4 — Chốt mô hình dữ liệu: ERD theo 6 nhóm bảng (52 bảng, 116 khóa ngoại), đối chiếu với script SQL thật (trạng thái PARTIAL)
- N-09 — Sửa test tĩnh/tài liệu số bảng-FK sau migration (trạng thái NOT_STARTED)

## 3. Baseline và nhánh
- Baseline: `main` tại thời điểm giao (hiện `69b9178`; sau khi Q-PLAN-01 và Q-TEST-04A được merge thì dùng HEAD mới).
- Nhánh: `dot2a/q-db-04` tạo từ baseline. Không làm trên `main`. Không amend commit đã có của người khác.

## 4. Tài liệu cần đọc
- .agent-workspace/DIEU_PHOI.md › TECHNICAL_DECISIONS §0 (quyền hạn v2.1)
- .agent-workspace/KE_HOACH_TONG_THE.md › PROJECT_IMPLEMENTATION_MASTER_PLAN (mục TASK tương ứng)
- .agent-workspace/KE_HOACH_TONG_THE.md › PROJECT_EXECUTION_MASTER_PLAN (lịch, tiên quyết)
- .agent-workspace/Q-PLAN-02/IMPLEMENTATION_PLAYBOOK.md (mục của các dòng CSV bên dưới)

## 5. Phạm vi tệp được sửa/tạo
- tools/test-project-integrity.cjs
- tools/static-check.cjs
- README.md
- docs/THIET_KE_HE_THONG.md (dự kiến)

## 6. Không được sửa / không được làm
- Mọi tệp ngoài mục 5 (nếu cần sửa thêm: dừng, hỏi Claude).
- Không sửa tệp ngoài danh sách; không cài gói; không chạy sqlcmd/SQL trên bất kỳ DB nào trừ khi có hồ sơ lượt chạy do Claude phát hành; không sửa `bao-cao/`; không đọc/in `.env`; không commit lên `main`; không tự nghiệm thu; không ghi email, SĐT, MSSV, đường dẫn hồ sơ người dùng vào commit/báo cáo.

## 7. Yêu cầu chức năng
- Claude chạy truy vấn chỉ đọc đếm bảng/FK/ràng buộc trên DB thật sau migration và gửi số liệu vào HANDOFF.
- Antigravity sửa test tĩnh và README cho khớp số đo (K2: hiện test tĩnh 52/116 vs DB 54/118 trước migration).
- Nhóm vẽ ERD từ số đo (draw.io hoặc công cụ nhóm đang dùng, xuất PNG vào `docs/`).

## 8. Yêu cầu kỹ thuật
- Không thêm thư viện/gói mới (cần thì dừng, hỏi Claude/PO). Giữ phong cách mã hiện có (Node CommonJS cho `tools/*.cjs`, TypeScript cho `src/`, Python 3 chuẩn cho `tools/law_rag`).
- Mọi thao tác ghi dữ liệu có chế độ xem trước (`--dry-run`/preview) mặc định.
- Quyền/phê duyệt áp dụng: Claude giao + nghiệm thu.

## 9. Kiểm thử bắt buộc
- Số bảng/FK trong test, README, ERD = số đo truy vấn.
- Hồi quy bắt buộc: `npm run test:offline` (≥ 35/35 trên `main`; ≥ 36/36 sau merge Q-TEST-04A) · `npx tsc --noEmit` exit 0 · Law RAG ≥ 32 · Evaluation ≥ 8.

## 10. Bằng chứng bàn giao
- Báo cáo: (1) tệp đã đổi + `git diff --stat`; (2) lệnh + dòng tổng kết nguyên văn của từng lệnh hồi quy; (3) bảng tiêu chí nghiệm thu → kết quả → dòng log; (4) việc chưa làm; (5) điểm cần Claude/PO quyết. Log lưu `.agent-workspace/logs/<task>_*.log`.

## 11. Điều kiện Claude nghiệm thu
- Số bảng/FK trong test, README, ERD = số đo truy vấn.
- README, đặc tả, test dùng cùng con số đo thật
- Số bảng trong ERD bằng số đếm từ SQL; số khóa ngoại khớp truy vấn sys.foreign_keys. ➕ Số bảng/FK trong đặc tả = truy vấn sys.tables/sys.foreign_keys.

## 12. Điều kiện dừng
- Số đo lệch → hỏi Claude trước khi sửa test (không sửa để "cho qua").
- Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo Claude và PO, không tự xử lý.
```

### AG-BE02

- **TASK:** Q-BE-02 · **Dòng CSV:** 4.15
- **Nhãn:** DỰ THẢO — chờ tiên quyết: Q-DB-01A · CẦN CẬP NHẬT THEO BASELINE TƯƠNG LAI

```text
LỆNH GIAO AG-BE02 — Q-BE-02: API withdraw

## 0. CẬP NHẬT TRƯỚC KHI GIAO (bắt buộc)
- Tiên quyết chưa xong: Q-DB-01A — chỉ giao khi tất cả DONE và đã nghiệm thu.
- Thay baseline bằng hash `main` mới nhất (`git rev-parse main`) và cập nhật số test hồi quy theo baseline đó.
- Đối chiếu lại tên tệp ở mục 5 với mã nguồn tại baseline mới (tệp "(dự kiến)" có thể đã được TASK trước tạo).

## 1. Mục tiêu
API withdraw. Hoàn thành khi đạt mục 11. Kết quả dùng cho: M2; Q-BE-06.

## 2. Bối cảnh và dòng CSV tương ứng
Đồ án Góc Dân Sinh (NestJS + SQL Server + Python RAG `tools/law_rag`). TASK Q-BE-02, đợt 2B, trạng thái hiện tại NOT_STARTED.
- 4.15 — Kiểm thử quản trị: thêm, sửa, ngừng khai thác một tài liệu (trạng thái PARTIAL)

## 3. Baseline và nhánh
- Baseline: `main` tại thời điểm giao (hiện `69b9178`; sau khi Q-PLAN-01 và Q-TEST-04A được merge thì dùng HEAD mới).
- Nhánh: `dot2b/q-be-02` tạo từ baseline. Không làm trên `main`. Không amend commit đã có của người khác.

## 4. Tài liệu cần đọc
- .agent-workspace/DIEU_PHOI.md › TECHNICAL_DECISIONS §0 (quyền hạn v2.1)
- .agent-workspace/KE_HOACH_TONG_THE.md › PROJECT_IMPLEMENTATION_MASTER_PLAN (mục TASK tương ứng)
- .agent-workspace/KE_HOACH_TONG_THE.md › PROJECT_EXECUTION_MASTER_PLAN (lịch, tiên quyết)
- .agent-workspace/Q-PLAN-02/IMPLEMENTATION_PLAYBOOK.md (mục của các dòng CSV bên dưới)

## 5. Phạm vi tệp được sửa/tạo
- src/admin/admin.controller.ts
- src/admin/workflow.service.ts
- tools/test-admin-static.cjs
- tools/test-knowledge-http.cjs

## 6. Không được sửa / không được làm
- Mọi tệp ngoài mục 5 (nếu cần sửa thêm: dừng, hỏi Claude).
- Không sửa tệp ngoài danh sách; không cài gói; không chạy sqlcmd/SQL trên bất kỳ DB nào trừ khi có hồ sơ lượt chạy do Claude phát hành; không sửa `bao-cao/`; không đọc/in `.env`; không commit lên `main`; không tự nghiệm thu; không ghi email, SĐT, MSSV, đường dẫn hồ sơ người dùng vào commit/báo cáo.

## 7. Yêu cầu chức năng
- Thêm `POST /api/admin/content/:versionId/withdraw` (publisher/admin; lý do bắt buộc; same-origin; gọi `usp_withdraw_knowledge_version`; phát yêu cầu dựng lại chỉ mục).
- Test tĩnh + test HTTP trên DB thử nghiệm phục hồi (hồ sơ lượt chạy).

## 8. Yêu cầu kỹ thuật
- Không thêm thư viện/gói mới (cần thì dừng, hỏi Claude/PO). Giữ phong cách mã hiện có (Node CommonJS cho `tools/*.cjs`, TypeScript cho `src/`, Python 3 chuẩn cho `tools/law_rag`).
- Mọi thao tác ghi dữ liệu có chế độ xem trước (`--dry-run`/preview) mặc định.
- Quyền/phê duyệt áp dụng: Claude giao + nghiệm thu; nghiệm thu live cần Q-DB-01A + ≥ 1 published.

## 9. Kiểm thử bắt buộc
- Author/reviewer → 403; sau withdraw, `/api/search` và `/api/assistant/ask` không trả bản đó.
- Hồi quy bắt buộc: `npm run test:offline` (≥ 35/35 trên `main`; ≥ 36/36 sau merge Q-TEST-04A) · `npx tsc --noEmit` exit 0 · Law RAG ≥ 32 · Evaluation ≥ 8.

## 10. Bằng chứng bàn giao
- Báo cáo: (1) tệp đã đổi + `git diff --stat`; (2) lệnh + dòng tổng kết nguyên văn của từng lệnh hồi quy; (3) bảng tiêu chí nghiệm thu → kết quả → dòng log; (4) việc chưa làm; (5) điểm cần Claude/PO quyết. Log lưu `.agent-workspace/logs/<task>_*.log`.

## 11. Điều kiện Claude nghiệm thu
- Author/reviewer → 403; sau withdraw, `/api/search` và `/api/assistant/ask` không trả bản đó.
- Sau 'retired', văn bản không còn ở tìm kiếm và trợ lý; nhật ký ghi đủ. ➕ Sau withdraw, /api/search và /api/assistant/ask không còn trả văn bản.

## 12. Điều kiện dừng
- Stored procedure chưa có trên DB → kiểm `sql/` có định nghĩa không; nếu không, báo Claude (không tự viết SQL DB thật).
- Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo Claude và PO, không tự xử lý.
```

### AG-RAG04

- **TASK:** Q-RAG-04 · **Dòng CSV:** 4.34, 4.43
- **Nhãn:** DỰ THẢO — chờ tiên quyết: Q-DATA-02 · CẦN CẬP NHẬT THEO BASELINE TƯƠNG LAI

```text
LỆNH GIAO AG-RAG04 — Q-RAG-04: Chia đoạn Điều/Khoản + is_form

## 0. CẬP NHẬT TRƯỚC KHI GIAO (bắt buộc)
- Tiên quyết chưa xong: Q-DATA-02 — chỉ giao khi tất cả DONE và đã nghiệm thu.
- Thay baseline bằng hash `main` mới nhất (`git rev-parse main`) và cập nhật số test hồi quy theo baseline đó.
- Đối chiếu lại tên tệp ở mục 5 với mã nguồn tại baseline mới (tệp "(dự kiến)" có thể đã được TASK trước tạo).

## 1. Mục tiêu
Chia đoạn Điều/Khoản + is_form. Hoàn thành khi đạt mục 11. Kết quả dùng cho: Q-RAG-05; Q-FE-02.

## 2. Bối cảnh và dòng CSV tương ứng
Đồ án Góc Dân Sinh (NestJS + SQL Server + Python RAG `tools/law_rag`). TASK Q-RAG-04, đợt 2A, trạng thái hiện tại NOT_STARTED.
- 4.34 — Chia đoạn theo Điều/Khoản và lưu số điều, khoản trong từng đoạn để trích dẫn chính xác (trạng thái NOT_STARTED)
- 4.43 — Nhận diện và đánh dấu đoạn mẫu biểu (tờ khai, đơn trống) khi chia đoạn; giảm điểm hoặc loại khỏi kết quả hỏi đáp (trạng thái NOT_STARTED)

## 3. Baseline và nhánh
- Baseline: `main` tại thời điểm giao (hiện `69b9178`; sau khi Q-PLAN-01 và Q-TEST-04A được merge thì dùng HEAD mới).
- Nhánh: `dot2a/q-rag-04` tạo từ baseline. Không làm trên `main`. Không amend commit đã có của người khác.

## 4. Tài liệu cần đọc
- .agent-workspace/DIEU_PHOI.md › TECHNICAL_DECISIONS §0 (quyền hạn v2.1)
- .agent-workspace/KE_HOACH_TONG_THE.md › PROJECT_IMPLEMENTATION_MASTER_PLAN (mục TASK tương ứng)
- .agent-workspace/KE_HOACH_TONG_THE.md › PROJECT_EXECUTION_MASTER_PLAN (lịch, tiên quyết)
- .agent-workspace/Q-PLAN-02/IMPLEMENTATION_PLAYBOOK.md (mục của các dòng CSV bên dưới)

## 5. Phạm vi tệp được sửa/tạo
- tools/law_rag/pipeline.py
- data/law_rag/processed/chunks.jsonl
- tools/law_rag/test_search.py

## 6. Không được sửa / không được làm
- Mọi tệp ngoài mục 5 (nếu cần sửa thêm: dừng, hỏi Claude).
- Không sửa tệp ngoài danh sách; không cài gói; không chạy sqlcmd/SQL trên bất kỳ DB nào trừ khi có hồ sơ lượt chạy do Claude phát hành; không sửa `bao-cao/`; không đọc/in `.env`; không commit lên `main`; không tự nghiệm thu; không ghi email, SĐT, MSSV, đường dẫn hồ sơ người dùng vào commit/báo cáo.

## 7. Yêu cầu chức năng
- Chia đoạn theo Điều/Khoản (nhận dạng "Điều N.", "N." đầu khoản), giữ trường `dieu`, `khoan`; đánh dấu `is_form` cho biểu mẫu.
- Test trên văn bản mẫu trong `data/law_rag/text/`.

## 8. Yêu cầu kỹ thuật
- Không thêm thư viện/gói mới (cần thì dừng, hỏi Claude/PO). Giữ phong cách mã hiện có (Node CommonJS cho `tools/*.cjs`, TypeScript cho `src/`, Python 3 chuẩn cho `tools/law_rag`).
- Mọi thao tác ghi dữ liệu có chế độ xem trước (`--dry-run`/preview) mặc định.
- Quyền/phê duyệt áp dụng: Claude giao + nghiệm thu.

## 9. Kiểm thử bắt buộc
- Test chia đoạn PASS; mỗi đoạn có dieu/khoan khi văn bản có cấu trúc.
- Hồi quy bắt buộc: `npm run test:offline` (≥ 35/35 trên `main`; ≥ 36/36 sau merge Q-TEST-04A) · `npx tsc --noEmit` exit 0 · Law RAG ≥ 32 · Evaluation ≥ 8.

## 10. Bằng chứng bàn giao
- Báo cáo: (1) tệp đã đổi + `git diff --stat`; (2) lệnh + dòng tổng kết nguyên văn của từng lệnh hồi quy; (3) bảng tiêu chí nghiệm thu → kết quả → dòng log; (4) việc chưa làm; (5) điểm cần Claude/PO quyết. Log lưu `.agent-workspace/logs/<task>_*.log`.

## 11. Điều kiện Claude nghiệm thu
- Test chia đoạn PASS; mỗi đoạn có dieu/khoan khi văn bản có cấu trúc.
- Mẫu 20 đoạn: 100% đúng điều khoản so với PDF; Citation Accuracy sơ bộ trên 20 câu dev không thấp hơn trước khi đổi.
- Trong 30 đoạn kiểm tay, đoạn mẫu trống được gắn đúng; truy vấn thử không còn mẫu trống ở top 5 mà đoạn nội dung đúng vẫn còn.

## 12. Điều kiện dừng
- Văn bản OCR lỗi (64bc8c06 chỉ 148 ký tự, requires_ocr) → bỏ qua có ghi chú, không đoán.
- Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo Claude và PO, không tự xử lý.
```

### CL-D10

- **TASK:** Q-DATA-06B · **Dòng CSV:** 4.38
- **Nhãn:** DỰ THẢO — chờ Q-DATA-06B có số đo

```text
PROMPT CLAUDE CODE CL-D10 — Lập phương án D10 từ số đo thời gian duyệt

## Mục tiêu
Từ MAU_10_THOIGIANDUYET (≥ 3 văn bản × 3 vai trò), tính trung vị/p90 mỗi vai trò, ngoại suy khối lượng cho 2–3 phương án phạm vi dữ liệu.

## Bối cảnh
Đồ án Góc Dân Sinh; Claude là Technical Lead theo TECHNICAL_DECISIONS §0 (v2.1). TASK: Q-DATA-06B / PO-07. Dòng CSV:
- 4.38 — Phân vai author, reviewer, publisher theo chủ đề cho 4 người và đo thời gian duyệt thực tế trên 3 văn bản đầu

## Tài liệu cần đọc
- .agent-workspace/DIEU_PHOI.md › TECHNICAL_DECISIONS §0 (quyền hạn v2.1)
- .agent-workspace/KE_HOACH_TONG_THE.md › PROJECT_IMPLEMENTATION_MASTER_PLAN (mục TASK tương ứng)
- .agent-workspace/KE_HOACH_TONG_THE.md › PROJECT_EXECUTION_MASTER_PLAN (lịch, tiên quyết)
- .agent-workspace/Q-PLAN-02/IMPLEMENTATION_PLAYBOOK.md (mục của các dòng CSV bên dưới)

## Phạm vi được phép
- Đọc bảng nhóm nộp; tính toán bằng Python chuẩn hoặc Excel.

## Phạm vi cấm
- Không tự thu hẹp phạm vi nghiên cứu; chỉ trình phương án.
- Không đọc/in `.env`; không sửa `bao-cao/`; không force push, không viết lại lịch sử; không ghi dữ liệu cá nhân vào tài liệu mới.

## Các bước thực hiện
- Tính trung vị, p90.
- Phương án: đủ 100 câu / thu hẹp ADMIN / giảm số văn bản mỗi nhóm — giờ công, ngày lịch, ảnh hưởng M7.
- Gửi PO kèm câu hỏi cho GVHD.

## Điều kiện nghiệm thu
- Mỗi phương án có số giờ, D+ hoàn thành, rủi ro.

## Cấu trúc báo cáo
- Bảng số đo
- Phương án
- Khuyến nghị

## Điều kiện dừng
- Thiếu số đo → báo PO.
```

### AG-RAG05

- **TASK:** Q-RAG-05 · **Dòng CSV:** 4.9, 4.11, 4.39, N-04
- **Nhãn:** DỰ THẢO — chờ tiên quyết: Q-DATA-07, Q-RAG-04, M2 · CẦN CẬP NHẬT THEO BASELINE TƯƠNG LAI

```text
LỆNH GIAO AG-RAG05 — Q-RAG-05: Xuất bản published → chỉ mục

## 0. CẬP NHẬT TRƯỚC KHI GIAO (bắt buộc)
- Tiên quyết chưa xong: Q-DATA-07, Q-RAG-04, M2 — chỉ giao khi tất cả DONE và đã nghiệm thu.
- Thay baseline bằng hash `main` mới nhất (`git rev-parse main`) và cập nhật số test hồi quy theo baseline đó.
- Đối chiếu lại tên tệp ở mục 5 với mã nguồn tại baseline mới (tệp "(dự kiến)" có thể đã được TASK trước tạo).

## 1. Mục tiêu
Xuất bản published → chỉ mục. Hoàn thành khi đạt mục 11. Kết quả dùng cho: Q-RAG-01.

## 2. Bối cảnh và dòng CSV tương ứng
Đồ án Góc Dân Sinh (NestJS + SQL Server + Python RAG `tools/law_rag`). TASK Q-RAG-05, đợt 3, trạng thái hiện tại NOT_STARTED.
- 4.9 — Lập chỉ mục ChromaDB bằng mô hình nhúng đa ngôn ngữ đang dùng; chỉ đổi mô hình nếu Hit@5 sơ bộ không đạt (trạng thái PARTIAL)
- 4.11 — Lọc theo lĩnh vực, địa phương và hiệu lực khi truy xuất (trạng thái PARTIAL)
- 4.39 — Chỉ lập chỉ mục và truy hồi đoạn của văn bản đã duyệt (verified=true) (trạng thái PARTIAL)
- N-04 — Xuất phiên bản published từ SQL → chunks → chỉ mục; đồng bộ khi công bố/withdraw/hết hiệu lực/thay thế (trạng thái NOT_STARTED)

## 3. Baseline và nhánh
- Baseline: `main` tại thời điểm giao (hiện `69b9178`; sau khi Q-PLAN-01 và Q-TEST-04A được merge thì dùng HEAD mới).
- Nhánh: `dot3/q-rag-05` tạo từ baseline. Không làm trên `main`. Không amend commit đã có của người khác.

## 4. Tài liệu cần đọc
- .agent-workspace/DIEU_PHOI.md › TECHNICAL_DECISIONS §0 (quyền hạn v2.1)
- .agent-workspace/KE_HOACH_TONG_THE.md › PROJECT_IMPLEMENTATION_MASTER_PLAN (mục TASK tương ứng)
- .agent-workspace/KE_HOACH_TONG_THE.md › PROJECT_EXECUTION_MASTER_PLAN (lịch, tiên quyết)
- .agent-workspace/Q-PLAN-02/IMPLEMENTATION_PLAYBOOK.md (mục của các dòng CSV bên dưới)

## 5. Phạm vi tệp được sửa/tạo
- tools/law_rag/export_published.py (dự kiến)
- data/law_rag/chroma/

## 6. Không được sửa / không được làm
- Mọi tệp ngoài mục 5 (nếu cần sửa thêm: dừng, hỏi Claude).
- Không sửa tệp ngoài danh sách; không cài gói; không chạy sqlcmd/SQL trên bất kỳ DB nào trừ khi có hồ sơ lượt chạy do Claude phát hành; không sửa `bao-cao/`; không đọc/in `.env`; không commit lên `main`; không tự nghiệm thu; không ghi email, SĐT, MSSV, đường dẫn hồ sơ người dùng vào commit/báo cáo.

## 7. Yêu cầu chức năng
- Viết `export_published.py`: chỉ lấy phiên bản thỏa PUBLIC_VISIBILITY; mỗi đoạn mang version_id, domain, province, effective_from/to, dieu/khoan.
- Dựng lại toàn bộ chỉ mục; manifest ghi version_id + SHA-256 + thời điểm.

## 8. Yêu cầu kỹ thuật
- Không thêm thư viện/gói mới (cần thì dừng, hỏi Claude/PO). Giữ phong cách mã hiện có (Node CommonJS cho `tools/*.cjs`, TypeScript cho `src/`, Python 3 chuẩn cho `tools/law_rag`).
- Mọi thao tác ghi dữ liệu có chế độ xem trước (`--dry-run`/preview) mặc định.
- Quyền/phê duyệt áp dụng: Claude giao + nghiệm thu.

## 9. Kiểm thử bắt buộc
- DB thử có 1 published, 1 withdrawn, 1 hết hiệu lực → chỉ mục chỉ chứa bản published còn hiệu lực; `count()` khớp số đoạn xuất.
- Hồi quy bắt buộc: `npm run test:offline` (≥ 35/35 trên `main`; ≥ 36/36 sau merge Q-TEST-04A) · `npx tsc --noEmit` exit 0 · Law RAG ≥ 32 · Evaluation ≥ 8.

## 10. Bằng chứng bàn giao
- Báo cáo: (1) tệp đã đổi + `git diff --stat`; (2) lệnh + dòng tổng kết nguyên văn của từng lệnh hồi quy; (3) bảng tiêu chí nghiệm thu → kết quả → dòng log; (4) việc chưa làm; (5) điểm cần Claude/PO quyết. Log lưu `.agent-workspace/logs/<task>_*.log`.

## 11. Điều kiện Claude nghiệm thu
- DB thử có 1 published, 1 withdrawn, 1 hết hiệu lực → chỉ mục chỉ chứa bản published còn hiệu lực; `count()` khớp số đoạn xuất.
- 100 truy vấn thử: không đoạn verified=false nào xuất hiện trong top-k; số đoạn trong Chroma bằng số đoạn đã duyệt.
- 3 ca (domain, địa phương, hiệu lực) PASS; truy vấn liên quan văn bản retired trả 0 đoạn của văn bản đó.
- Master Plan F.8
- count() của collection bằng số dòng chunk đã duyệt; 10 câu thử trả đoạn đúng chủ đề (đo chính thức ở 4.13).

## 12. Điều kiện dừng
- Lệch số đoạn → không dùng chỉ mục, báo Claude.
- Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo Claude và PO, không tự xử lý.
```

### AG-RAG01

- **TASK:** Q-RAG-01 · **Dòng CSV:** 4.10, 4.17, 4.18
- **Nhãn:** DỰ THẢO — chờ tiên quyết: Q-RAG-05 · CẦN CẬP NHẬT THEO BASELINE TƯƠNG LAI

```text
LỆNH GIAO AG-RAG01 — Q-RAG-01: Dịch vụ truy hồi + RetrievalClient

## 0. CẬP NHẬT TRƯỚC KHI GIAO (bắt buộc)
- Tiên quyết chưa xong: Q-RAG-05 — chỉ giao khi tất cả DONE và đã nghiệm thu.
- Thay baseline bằng hash `main` mới nhất (`git rev-parse main`) và cập nhật số test hồi quy theo baseline đó.
- Đối chiếu lại tên tệp ở mục 5 với mã nguồn tại baseline mới (tệp "(dự kiến)" có thể đã được TASK trước tạo).

## 1. Mục tiêu
Dịch vụ truy hồi + RetrievalClient. Hoàn thành khi đạt mục 11. Kết quả dùng cho: Q-RAG-06; Q-LLM-01; Q-EVAL-05; Q-TEST-02.

## 2. Bối cảnh và dòng CSV tương ứng
Đồ án Góc Dân Sinh (NestJS + SQL Server + Python RAG `tools/law_rag`). TASK Q-RAG-01, đợt 3, trạng thái hiện tại NOT_STARTED.
- 4.10 — Cài truy xuất lai: BM25 và vector, hợp nhất kết quả (trạng thái PARTIAL)
- 4.17 — Nối chỉ mục vector (Chroma, MiniLM) vào backend; hiện search.py chạy riêng, trợ lý chỉ dùng tìm kiếm từ khóa (trạng thái NOT_STARTED)
- 4.18 — Thêm nhánh BM25 chuẩn và hợp nhất với vector bằng RRF; ghi rõ là cấu hình C2 (trạng thái PARTIAL)

## 3. Baseline và nhánh
- Baseline: `main` tại thời điểm giao (hiện `69b9178`; sau khi Q-PLAN-01 và Q-TEST-04A được merge thì dùng HEAD mới).
- Nhánh: `dot3/q-rag-01` tạo từ baseline. Không làm trên `main`. Không amend commit đã có của người khác.

## 4. Tài liệu cần đọc
- .agent-workspace/DIEU_PHOI.md › TECHNICAL_DECISIONS §0 (quyền hạn v2.1)
- .agent-workspace/KE_HOACH_TONG_THE.md › PROJECT_IMPLEMENTATION_MASTER_PLAN (mục TASK tương ứng)
- .agent-workspace/KE_HOACH_TONG_THE.md › PROJECT_EXECUTION_MASTER_PLAN (lịch, tiên quyết)
- .agent-workspace/Q-PLAN-02/IMPLEMENTATION_PLAYBOOK.md (mục của các dòng CSV bên dưới)

## 5. Phạm vi tệp được sửa/tạo
- tools/law_rag/serve.py (dự kiến)
- tools/law_rag/hybrid_search.py
- src/search/
- src/assistant/

## 6. Không được sửa / không được làm
- Mọi tệp ngoài mục 5 (nếu cần sửa thêm: dừng, hỏi Claude).
- Không sửa tệp ngoài danh sách; không cài gói; không chạy sqlcmd/SQL trên bất kỳ DB nào trừ khi có hồ sơ lượt chạy do Claude phát hành; không sửa `bao-cao/`; không đọc/in `.env`; không commit lên `main`; không tự nghiệm thu; không ghi email, SĐT, MSSV, đường dẫn hồ sơ người dùng vào commit/báo cáo.

## 7. Yêu cầu chức năng
- `serve.py` (`http.server`, chỉ 127.0.0.1); `RetrievalClient` trong NestJS; `RAG_MODE` + `RAG_STRICT`; NestJS kiểm lại version_id trong SQL; fallback có đánh dấu.

## 8. Yêu cầu kỹ thuật
- Không thêm thư viện/gói mới (cần thì dừng, hỏi Claude/PO). Giữ phong cách mã hiện có (Node CommonJS cho `tools/*.cjs`, TypeScript cho `src/`, Python 3 chuẩn cho `tools/law_rag`).
- Mọi thao tác ghi dữ liệu có chế độ xem trước (`--dry-run`/preview) mặc định.
- Quyền/phê duyệt áp dụng: Claude giao + nghiệm thu.

## 9. Kiểm thử bắt buộc
- Top-5 trùng `python tools/law_rag/hybrid_search.py "<câu>"`; tắt dịch vụ: vận hành → lexical có cờ, strict → lỗi; bản withdraw trong chỉ mục cũ không xuất hiện.
- Hồi quy bắt buộc: `npm run test:offline` (≥ 35/35 trên `main`; ≥ 36/36 sau merge Q-TEST-04A) · `npx tsc --noEmit` exit 0 · Law RAG ≥ 32 · Evaluation ≥ 8.

## 10. Bằng chứng bàn giao
- Báo cáo: (1) tệp đã đổi + `git diff --stat`; (2) lệnh + dòng tổng kết nguyên văn của từng lệnh hồi quy; (3) bảng tiêu chí nghiệm thu → kết quả → dòng log; (4) việc chưa làm; (5) điểm cần Claude/PO quyết. Log lưu `.agent-workspace/logs/<task>_*.log`.

## 11. Điều kiện Claude nghiệm thu
- Top-5 trùng `python tools/law_rag/hybrid_search.py "<câu>"`; tắt dịch vụ: vận hành → lexical có cờ, strict → lỗi; bản withdraw trong chỉ mục cũ không xuất hiện.
- Câu chứa từ khóa hiếm (số hiệu văn bản) trả đúng đoạn nhờ BM25; câu diễn đạt khác trả đúng nhờ vector.
- Câu mẫu trả cùng top 5 như search.py; khi tắt vector hệ thống vẫn chạy bằng từ khóa.
- Trên 20 câu dev, Hit@5 của hybrid so với từng nhánh riêng; ghi kết quả thật dù không cao hơn.

## 12. Điều kiện dừng
- Fallback ngầm không cờ → FAIL (ảnh hưởng nhãn cấu hình C0–C4).
- Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo Claude và PO, không tự xử lý.
```

### AG-BE05

- **TASK:** Q-BE-05 · **Dòng CSV:** 5.3
- **Nhãn:** DỰ THẢO — chờ tiên quyết: Q-BE-04 · CẦN CẬP NHẬT THEO BASELINE TƯƠNG LAI

```text
LỆNH GIAO AG-BE05 — Q-BE-05: Trích dẫn hợp lệ 6 điều kiện

## 0. CẬP NHẬT TRƯỚC KHI GIAO (bắt buộc)
- Tiên quyết chưa xong: Q-BE-04 — chỉ giao khi tất cả DONE và đã nghiệm thu.
- Thay baseline bằng hash `main` mới nhất (`git rev-parse main`) và cập nhật số test hồi quy theo baseline đó.
- Đối chiếu lại tên tệp ở mục 5 với mã nguồn tại baseline mới (tệp "(dự kiến)" có thể đã được TASK trước tạo).

## 1. Mục tiêu
Trích dẫn hợp lệ 6 điều kiện. Hoàn thành khi đạt mục 11. Kết quả dùng cho: Q-LLM-01; Q-FE-02.

## 2. Bối cảnh và dòng CSV tương ứng
Đồ án Góc Dân Sinh (NestJS + SQL Server + Python RAG `tools/law_rag`). TASK Q-BE-05, đợt 2A, trạng thái hiện tại NOT_STARTED.
- 5.3 — Sinh câu trả lời kèm citationIds; từ chối nếu mã trích dẫn không tồn tại (trạng thái PARTIAL)

## 3. Baseline và nhánh
- Baseline: `main` tại thời điểm giao (hiện `69b9178`; sau khi Q-PLAN-01 và Q-TEST-04A được merge thì dùng HEAD mới).
- Nhánh: `dot2a/q-be-05` tạo từ baseline. Không làm trên `main`. Không amend commit đã có của người khác.

## 4. Tài liệu cần đọc
- .agent-workspace/DIEU_PHOI.md › TECHNICAL_DECISIONS §0 (quyền hạn v2.1)
- .agent-workspace/KE_HOACH_TONG_THE.md › PROJECT_IMPLEMENTATION_MASTER_PLAN (mục TASK tương ứng)
- .agent-workspace/KE_HOACH_TONG_THE.md › PROJECT_EXECUTION_MASTER_PLAN (lịch, tiên quyết)
- .agent-workspace/Q-PLAN-02/IMPLEMENTATION_PLAYBOOK.md (mục của các dòng CSV bên dưới)

## 5. Phạm vi tệp được sửa/tạo
- src/assistant/assistant.service.ts
- src/assistant/assistant.logic.ts
- tools/test-assistant.cjs

## 6. Không được sửa / không được làm
- Mọi tệp ngoài mục 5 (nếu cần sửa thêm: dừng, hỏi Claude).
- Không sửa tệp ngoài danh sách; không cài gói; không chạy sqlcmd/SQL trên bất kỳ DB nào trừ khi có hồ sơ lượt chạy do Claude phát hành; không sửa `bao-cao/`; không đọc/in `.env`; không commit lên `main`; không tự nghiệm thu; không ghi email, SĐT, MSSV, đường dẫn hồ sơ người dùng vào commit/báo cáo.

## 7. Yêu cầu chức năng
- Kiểm trích dẫn theo 6 điều kiện (Master Plan G.2): mã tồn tại trong đoạn truy hồi, đúng phiên bản published, còn hiệu lực, đúng lĩnh vực/địa phương, nội dung khớp, không trùng lặp.
- Câu trả lời có citationId không hợp lệ → loại trích dẫn hoặc hạ trạng thái theo G.2.
- Viết test cho từng điều kiện (6 ca dương, 6 ca âm).

## 8. Yêu cầu kỹ thuật
- Không thêm thư viện/gói mới (cần thì dừng, hỏi Claude/PO). Giữ phong cách mã hiện có (Node CommonJS cho `tools/*.cjs`, TypeScript cho `src/`, Python 3 chuẩn cho `tools/law_rag`).
- Mọi thao tác ghi dữ liệu có chế độ xem trước (`--dry-run`/preview) mặc định.
- Quyền/phê duyệt áp dụng: Claude giao + nghiệm thu.

## 9. Kiểm thử bắt buộc
- 12 ca test PASS; hồi quy PASS.
- Hồi quy bắt buộc: `npm run test:offline` (≥ 35/35 trên `main`; ≥ 36/36 sau merge Q-TEST-04A) · `npx tsc --noEmit` exit 0 · Law RAG ≥ 32 · Evaluation ≥ 8.

## 10. Bằng chứng bàn giao
- Báo cáo: (1) tệp đã đổi + `git diff --stat`; (2) lệnh + dòng tổng kết nguyên văn của từng lệnh hồi quy; (3) bảng tiêu chí nghiệm thu → kết quả → dòng log; (4) việc chưa làm; (5) điểm cần Claude/PO quyết. Log lưu `.agent-workspace/logs/<task>_*.log`.

## 11. Điều kiện Claude nghiệm thu
- 12 ca test PASS; hồi quy PASS.
- Chạy 20 câu: mọi câu AI_GENERATED có ít nhất một citationId hợp lệ (TC20 = 100%).

## 12. Điều kiện dừng
- Điều kiện cần dữ liệu SQL thật → dùng mock; ghi phần chờ Q-LLM-01 kiểm end-to-end.
- Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo Claude và PO, không tự xử lý.
```

### AG-RAG06

- **TASK:** Q-RAG-06 · **Dòng CSV:** 3.6, 4.13
- **Nhãn:** DỰ THẢO — chờ tiên quyết: Q-RAG-01, N-10 · CẦN CẬP NHẬT THEO BASELINE TƯƠNG LAI

```text
LỆNH GIAO AG-RAG06 — Q-RAG-06: Chọn tham số trên dev

## 0. CẬP NHẬT TRƯỚC KHI GIAO (bắt buộc)
- Tiên quyết chưa xong: Q-RAG-01, N-10 — chỉ giao khi tất cả DONE và đã nghiệm thu.
- Thay baseline bằng hash `main` mới nhất (`git rev-parse main`) và cập nhật số test hồi quy theo baseline đó.
- Đối chiếu lại tên tệp ở mục 5 với mã nguồn tại baseline mới (tệp "(dự kiến)" có thể đã được TASK trước tạo).

## 1. Mục tiêu
Chọn tham số trên dev. Hoàn thành khi đạt mục 11. Kết quả dùng cho: M3; Q-LLM-01.

## 2. Bối cảnh và dòng CSV tương ứng
Đồ án Góc Dân Sinh (NestJS + SQL Server + Python RAG `tools/law_rag`). TASK Q-RAG-06, đợt 3, trạng thái hiện tại NOT_STARTED.
- 3.6 — Chốt tham số truy xuất: độ dài đoạn, số đoạn lấy (k), trọng số BM25 và vector, ngưỡng thiếu căn cứ (trạng thái NOT_STARTED)
- 4.13 — Đo Hit@5 sơ bộ trên 20 câu, chỉnh tham số (chỉ dùng câu tách khỏi tập đánh giá cuối) (trạng thái NOT_STARTED)

## 3. Baseline và nhánh
- Baseline: `main` tại thời điểm giao (hiện `69b9178`; sau khi Q-PLAN-01 và Q-TEST-04A được merge thì dùng HEAD mới).
- Nhánh: `dot3/q-rag-06` tạo từ baseline. Không làm trên `main`. Không amend commit đã có của người khác.

## 4. Tài liệu cần đọc
- .agent-workspace/DIEU_PHOI.md › TECHNICAL_DECISIONS §0 (quyền hạn v2.1)
- .agent-workspace/KE_HOACH_TONG_THE.md › PROJECT_IMPLEMENTATION_MASTER_PLAN (mục TASK tương ứng)
- .agent-workspace/KE_HOACH_TONG_THE.md › PROJECT_EXECUTION_MASTER_PLAN (lịch, tiên quyết)
- .agent-workspace/Q-PLAN-02/IMPLEMENTATION_PLAYBOOK.md (mục của các dòng CSV bên dưới)

## 5. Phạm vi tệp được sửa/tạo
- tools/law_rag/eval_hit5.py
- data/eval_dev/dev_20.csv (dự kiến, N-10)

## 6. Không được sửa / không được làm
- Mọi tệp ngoài mục 5 (nếu cần sửa thêm: dừng, hỏi Claude).
- Không sửa tệp ngoài danh sách; không cài gói; không chạy sqlcmd/SQL trên bất kỳ DB nào trừ khi có hồ sơ lượt chạy do Claude phát hành; không sửa `bao-cao/`; không đọc/in `.env`; không commit lên `main`; không tự nghiệm thu; không ghi email, SĐT, MSSV, đường dẫn hồ sơ người dùng vào commit/báo cáo.

## 7. Yêu cầu chức năng
- Chạy `python tools/law_rag/eval_hit5.py data/eval_dev/dev_20.csv --k 5 --rrf-k <giá trị>` cho lưới tham số (độ dài đoạn, k, RRF, ngưỡng).
- Ghi bảng Hit@5 + Wilson; chọn tham số; ghi vào manifest.

## 8. Yêu cầu kỹ thuật
- Không thêm thư viện/gói mới (cần thì dừng, hỏi Claude/PO). Giữ phong cách mã hiện có (Node CommonJS cho `tools/*.cjs`, TypeScript cho `src/`, Python 3 chuẩn cho `tools/law_rag`).
- Mọi thao tác ghi dữ liệu có chế độ xem trước (`--dry-run`/preview) mặc định.
- Quyền/phê duyệt áp dụng: Claude nghiệm thu; chỉ dùng tập dev.

## 9. Kiểm thử bắt buộc
- Bảng Hit@5 dev kèm Wilson; 0 câu tập cuối được dùng (script kiểm trùng).
- Hồi quy bắt buộc: `npm run test:offline` (≥ 35/35 trên `main`; ≥ 36/36 sau merge Q-TEST-04A) · `npx tsc --noEmit` exit 0 · Law RAG ≥ 32 · Evaluation ≥ 8.

## 10. Bằng chứng bàn giao
- Báo cáo: (1) tệp đã đổi + `git diff --stat`; (2) lệnh + dòng tổng kết nguyên văn của từng lệnh hồi quy; (3) bảng tiêu chí nghiệm thu → kết quả → dòng log; (4) việc chưa làm; (5) điểm cần Claude/PO quyết. Log lưu `.agent-workspace/logs/<task>_*.log`.

## 11. Điều kiện Claude nghiệm thu
- Bảng Hit@5 dev kèm Wilson; 0 câu tập cuối được dùng (script kiểm trùng).
- Bảng ghi Hit@5 từng tổ hợp; chọn tổ hợp cao nhất, bằng nhau thì chọn đơn giản hơn.
- Hit@5 = số câu có gold trong top 5 / 20, ghi kèm khoảng Wilson.

## 12. Điều kiện dừng
- Kết quả dev quá thấp → báo Claude, không đem tập cuối vào chỉnh.
- Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo Claude và PO, không tự xử lý.
```

### AG-EVAL05

- **TASK:** Q-EVAL-05 · **Dòng CSV:** N-15
- **Nhãn:** DỰ THẢO — chờ tiên quyết: Q-RAG-01, GV-01, GV-02 · CẦN CẬP NHẬT THEO BASELINE TƯƠNG LAI

```text
LỆNH GIAO AG-EVAL05 — Q-EVAL-05: Kho thực nghiệm + runner C0–C4 offline

## 0. CẬP NHẬT TRƯỚC KHI GIAO (bắt buộc)
- Tiên quyết chưa xong: Q-RAG-01, GV-01, GV-02 — chỉ giao khi tất cả DONE và đã nghiệm thu.
- Thay baseline bằng hash `main` mới nhất (`git rev-parse main`) và cập nhật số test hồi quy theo baseline đó.
- Đối chiếu lại tên tệp ở mục 5 với mã nguồn tại baseline mới (tệp "(dự kiến)" có thể đã được TASK trước tạo).

## 1. Mục tiêu
Kho thực nghiệm + runner C0–C4 offline. Hoàn thành khi đạt mục 11. Kết quả dùng cho: Q-REL-01; Q-EVAL-03.

## 2. Bối cảnh và dòng CSV tương ứng
Đồ án Góc Dân Sinh (NestJS + SQL Server + Python RAG `tools/law_rag`). TASK Q-EVAL-05, đợt 2B→4, trạng thái hiện tại NOT_STARTED.
- N-15 — (Bổ sung v2.1) Kho thực nghiệm đóng băng tách biệt + runner ngoại tuyến C0–C4 + test chặn API công khai (trạng thái NOT_STARTED)

## 3. Baseline và nhánh
- Baseline: `main` tại thời điểm giao (hiện `69b9178`; sau khi Q-PLAN-01 và Q-TEST-04A được merge thì dùng HEAD mới).
- Nhánh: `dot2b→4/q-eval-05` tạo từ baseline. Không làm trên `main`. Không amend commit đã có của người khác.

## 4. Tài liệu cần đọc
- .agent-workspace/DIEU_PHOI.md › TECHNICAL_DECISIONS §0 (quyền hạn v2.1)
- .agent-workspace/KE_HOACH_TONG_THE.md › PROJECT_IMPLEMENTATION_MASTER_PLAN (mục TASK tương ứng)
- .agent-workspace/KE_HOACH_TONG_THE.md › PROJECT_EXECUTION_MASTER_PLAN (lịch, tiên quyết)
- .agent-workspace/Q-PLAN-02/IMPLEMENTATION_PLAYBOOK.md (mục của các dòng CSV bên dưới)

## 5. Phạm vi tệp được sửa/tạo
- data/eval_corpus/ (dự kiến)
- tools/eval/run_experiment.* (dự kiến)

## 6. Không được sửa / không được làm
- Mọi tệp ngoài mục 5 (nếu cần sửa thêm: dừng, hỏi Claude).
- Không sửa tệp ngoài danh sách; không cài gói; không chạy sqlcmd/SQL trên bất kỳ DB nào trừ khi có hồ sơ lượt chạy do Claude phát hành; không sửa `bao-cao/`; không đọc/in `.env`; không commit lên `main`; không tự nghiệm thu; không ghi email, SĐT, MSSV, đường dẫn hồ sơ người dùng vào commit/báo cáo.

## 7. Yêu cầu chức năng
- Dựng kho `eval-corpus-vN` đóng băng tách biệt; runner ngoại tuyến C0–C4; `GDS_EXPERIMENT_MODE=1`; API công khai từ chối tham số cấu hình.

## 8. Yêu cầu kỹ thuật
- Không thêm thư viện/gói mới (cần thì dừng, hỏi Claude/PO). Giữ phong cách mã hiện có (Node CommonJS cho `tools/*.cjs`, TypeScript cho `src/`, Python 3 chuẩn cho `tools/law_rag`).
- Mọi thao tác ghi dữ liệu có chế độ xem trước (`--dry-run`/preview) mặc định.
- Quyền/phê duyệt áp dụng: Claude thiết kế theo quyết định GV-01/GV-02.

## 9. Kiểm thử bắt buộc
- C1/C2 có thể trả văn bản không đủ điều kiện, C3/C4 thì không; API công khai từ chối cấu hình.
- Hồi quy bắt buộc: `npm run test:offline` (≥ 35/35 trên `main`; ≥ 36/36 sau merge Q-TEST-04A) · `npx tsc --noEmit` exit 0 · Law RAG ≥ 32 · Evaluation ≥ 8.

## 10. Bằng chứng bàn giao
- Báo cáo: (1) tệp đã đổi + `git diff --stat`; (2) lệnh + dòng tổng kết nguyên văn của từng lệnh hồi quy; (3) bảng tiêu chí nghiệm thu → kết quả → dòng log; (4) việc chưa làm; (5) điểm cần Claude/PO quyết. Log lưu `.agent-workspace/logs/<task>_*.log`.

## 11. Điều kiện Claude nghiệm thu
- C1/C2 có thể trả văn bản không đủ điều kiện, C3/C4 thì không; API công khai từ chối cấu hình.
- C1/C2 có thể trả văn bản không đủ điều kiện, C3/C4 thì không; API công khai từ chối tham số cấu hình

## 12. Điều kiện dừng
- GV chưa quyết → chỉ dựng phần không phụ thuộc, dừng phần còn lại.
- Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo Claude và PO, không tự xử lý.
```

### AG-EVAL02

- **TASK:** Q-EVAL-02 · **Dòng CSV:** 3.7, 4.12, 5.20, N-10
- **Nhãn:** DỰ THẢO — chờ tiên quyết: Q-BE-04 · CẦN CẬP NHẬT THEO BASELINE TƯƠNG LAI

```text
LỆNH GIAO AG-EVAL02 — Q-EVAL-02: run_eval, validate_gold, chỉ số, sửa C19

## 0. CẬP NHẬT TRƯỚC KHI GIAO (bắt buộc)
- Tiên quyết chưa xong: Q-BE-04 — chỉ giao khi tất cả DONE và đã nghiệm thu.
- Thay baseline bằng hash `main` mới nhất (`git rev-parse main`) và cập nhật số test hồi quy theo baseline đó.
- Đối chiếu lại tên tệp ở mục 5 với mã nguồn tại baseline mới (tệp "(dự kiến)" có thể đã được TASK trước tạo).

## 1. Mục tiêu
run_eval, validate_gold, chỉ số, sửa C19. Hoàn thành khi đạt mục 11. Kết quả dùng cho: Q-REL-01; WP-SCORE.

## 2. Bối cảnh và dòng CSV tương ứng
Đồ án Góc Dân Sinh (NestJS + SQL Server + Python RAG `tools/law_rag`). TASK Q-EVAL-02, đợt 3, trạng thái hiện tại NOT_STARTED.
- 3.7 — Định nghĩa 5 cấu hình thực nghiệm C0–C4 (khác nhau ở đâu) và nhãn đo cho từng chỉ số (trạng thái PARTIAL)
- 4.12 — Thẩm định và điền đáp án tham chiếu cho 100 câu đã soạn: gold_answer, gold_source_ids, nhãn câu thiếu căn cứ (data/eval100) (trạng thái NOT_STARTED)
- 5.20 — Viết script tính Hit@5, Accuracy, Groundedness, Citation Accuracy, Abstention, khoảng Wilson 95% và Cohen kappa từ kết quả chạy và phiếu chấm (trạng thái PARTIAL)
- N-10 — Xây tập dev 20 câu TÁCH BIỆT khỏi 100 câu đánh giá cuối (không trùng, không diễn đạt lại), có gold (trạng thái NOT_STARTED)

## 3. Baseline và nhánh
- Baseline: `main` tại thời điểm giao (hiện `69b9178`; sau khi Q-PLAN-01 và Q-TEST-04A được merge thì dùng HEAD mới).
- Nhánh: `dot3/q-eval-02` tạo từ baseline. Không làm trên `main`. Không amend commit đã có của người khác.

## 4. Tài liệu cần đọc
- .agent-workspace/DIEU_PHOI.md › TECHNICAL_DECISIONS §0 (quyền hạn v2.1)
- .agent-workspace/KE_HOACH_TONG_THE.md › PROJECT_IMPLEMENTATION_MASTER_PLAN (mục TASK tương ứng)
- .agent-workspace/KE_HOACH_TONG_THE.md › PROJECT_EXECUTION_MASTER_PLAN (lịch, tiên quyết)
- .agent-workspace/Q-PLAN-02/IMPLEMENTATION_PLAYBOOK.md (mục của các dòng CSV bên dưới)

## 5. Phạm vi tệp được sửa/tạo
- data/eval100/run_eval.cjs
- tools/eval/metrics.py
- tools/eval/test_metrics.py
- tools/eval/validate_gold.py (dự kiến)

## 6. Không được sửa / không được làm
- Mọi tệp ngoài mục 5 (nếu cần sửa thêm: dừng, hỏi Claude).
- Không sửa tệp ngoài danh sách; không cài gói; không chạy sqlcmd/SQL trên bất kỳ DB nào trừ khi có hồ sơ lượt chạy do Claude phát hành; không sửa `bao-cao/`; không đọc/in `.env`; không commit lên `main`; không tự nghiệm thu; không ghi email, SĐT, MSSV, đường dẫn hồ sơ người dùng vào commit/báo cáo.

## 7. Yêu cầu chức năng
- `run_eval.cjs` ghi thêm config, retrievalMode, rag_strict, trạng thái mới.
- `validate_gold.py` kiểm gold; script kiểm trùng dev/test.
- Sửa C19: citation dùng chỉ số mức câu trả lời (không micro + Wilson); bootstrap cho MRR và điểm trung bình (G.4).
- Test tay 10 câu cho MỌI chỉ số (tiêu chí gốc 5.20).

## 8. Yêu cầu kỹ thuật
- Không thêm thư viện/gói mới (cần thì dừng, hỏi Claude/PO). Giữ phong cách mã hiện có (Node CommonJS cho `tools/*.cjs`, TypeScript cho `src/`, Python 3 chuẩn cho `tools/law_rag`).
- Mọi thao tác ghi dữ liệu có chế độ xem trước (`--dry-run`/preview) mặc định.
- Quyền/phê duyệt áp dụng: Claude giao + nghiệm thu.

## 9. Kiểm thử bắt buộc
- `python -m unittest discover -s tools/eval` PASS với test 10 câu tính tay; rerun cho cùng kết quả.
- Hồi quy bắt buộc: `npm run test:offline` (≥ 35/35 trên `main`; ≥ 36/36 sau merge Q-TEST-04A) · `npx tsc --noEmit` exit 0 · Law RAG ≥ 32 · Evaluation ≥ 8.

## 10. Bằng chứng bàn giao
- Báo cáo: (1) tệp đã đổi + `git diff --stat`; (2) lệnh + dòng tổng kết nguyên văn của từng lệnh hồi quy; (3) bảng tiêu chí nghiệm thu → kết quả → dòng log; (4) việc chưa làm; (5) điểm cần Claude/PO quyết. Log lưu `.agent-workspace/logs/<task>_*.log`.

## 11. Điều kiện Claude nghiệm thu
- `python -m unittest discover -s tools/eval` PASS với test 10 câu tính tay; rerun cho cùng kết quả.
- 0 ô gold rỗng ở nhóm A–C; mọi gold_source_id tồn tại trong chunks.jsonl (script kiểm).
- Dữ liệu mẫu 10 câu: số của script bằng tính tay; Wilson 85/100 = 76,7–90,7%.
- Script kiểm 0 câu trùng/gần trùng với questions_100; gold đủ
- run_eval ghi đúng nhãn cấu hình mỗi lần chạy; hai người đọc bảng hiểu giống nhau.

## 12. Điều kiện dừng
- Số tính tay ≠ script → sửa script, không sửa số tay.
- Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo Claude và PO, không tự xử lý.
```

### AG-DATA03

- **TASK:** Q-DATA-03 · **Dòng CSV:** 4.20, 4.40
- **Nhãn:** DỰ THẢO — chờ tiên quyết: E-M1 · CẦN CẬP NHẬT THEO BASELINE TƯƠNG LAI

```text
LỆNH GIAO AG-DATA03 — Q-DATA-03: Bảng phủ + báo cáo dữ liệu

## 0. CẬP NHẬT TRƯỚC KHI GIAO (bắt buộc)
- Tiên quyết chưa xong: E-M1 — chỉ giao khi tất cả DONE và đã nghiệm thu.
- Thay baseline bằng hash `main` mới nhất (`git rev-parse main`) và cập nhật số test hồi quy theo baseline đó.
- Đối chiếu lại tên tệp ở mục 5 với mã nguồn tại baseline mới (tệp "(dự kiến)" có thể đã được TASK trước tạo).

## 1. Mục tiêu
Bảng phủ + báo cáo dữ liệu. Hoàn thành khi đạt mục 11. Kết quả dùng cho: WP-CHAP13 (Chương 3).

## 2. Bối cảnh và dòng CSV tương ứng
Đồ án Góc Dân Sinh (NestJS + SQL Server + Python RAG `tools/law_rag`). TASK Q-DATA-03, đợt 3, trạng thái hiện tại NOT_STARTED.
- 4.20 — Lập bảng phủ: mỗi câu trong 100 câu ứng với tài liệu đã duyệt trả lời được; bổ sung tài liệu cho câu còn trống (trạng thái NOT_STARTED)
- 4.40 — Lập báo cáo dữ liệu: số văn bản, đoạn, nguồn, ngày truy cập, tỷ lệ đã duyệt theo chủ đề (trạng thái NOT_STARTED)

## 3. Baseline và nhánh
- Baseline: `main` tại thời điểm giao (hiện `69b9178`; sau khi Q-PLAN-01 và Q-TEST-04A được merge thì dùng HEAD mới).
- Nhánh: `dot3/q-data-03` tạo từ baseline. Không làm trên `main`. Không amend commit đã có của người khác.

## 4. Tài liệu cần đọc
- .agent-workspace/DIEU_PHOI.md › TECHNICAL_DECISIONS §0 (quyền hạn v2.1)
- .agent-workspace/KE_HOACH_TONG_THE.md › PROJECT_IMPLEMENTATION_MASTER_PLAN (mục TASK tương ứng)
- .agent-workspace/KE_HOACH_TONG_THE.md › PROJECT_EXECUTION_MASTER_PLAN (lịch, tiên quyết)
- .agent-workspace/Q-PLAN-02/IMPLEMENTATION_PLAYBOOK.md (mục của các dòng CSV bên dưới)

## 5. Phạm vi tệp được sửa/tạo
- data/eval100/questions_100.csv
- docs/BAO_CAO_DU_LIEU.md (dự kiến)

## 6. Không được sửa / không được làm
- Mọi tệp ngoài mục 5 (nếu cần sửa thêm: dừng, hỏi Claude).
- Không sửa tệp ngoài danh sách; không cài gói; không chạy sqlcmd/SQL trên bất kỳ DB nào trừ khi có hồ sơ lượt chạy do Claude phát hành; không sửa `bao-cao/`; không đọc/in `.env`; không commit lên `main`; không tự nghiệm thu; không ghi email, SĐT, MSSV, đường dẫn hồ sơ người dùng vào commit/báo cáo.

## 7. Yêu cầu chức năng
- Bảng phủ: mỗi câu trong 100 câu ↔ tài liệu đã duyệt trả lời được.
- Báo cáo dữ liệu: số văn bản, đoạn, nguồn, ngày truy cập, tỷ lệ đã duyệt theo lĩnh vực.

## 8. Yêu cầu kỹ thuật
- Không thêm thư viện/gói mới (cần thì dừng, hỏi Claude/PO). Giữ phong cách mã hiện có (Node CommonJS cho `tools/*.cjs`, TypeScript cho `src/`, Python 3 chuẩn cho `tools/law_rag`).
- Mọi thao tác ghi dữ liệu có chế độ xem trước (`--dry-run`/preview) mặc định.
- Quyền/phê duyệt áp dụng: Claude giao + nghiệm thu.

## 9. Kiểm thử bắt buộc
- Số liệu khớp khi chạy lại script.
- Hồi quy bắt buộc: `npm run test:offline` (≥ 35/35 trên `main`; ≥ 36/36 sau merge Q-TEST-04A) · `npx tsc --noEmit` exit 0 · Law RAG ≥ 32 · Evaluation ≥ 8.

## 10. Bằng chứng bàn giao
- Báo cáo: (1) tệp đã đổi + `git diff --stat`; (2) lệnh + dòng tổng kết nguyên văn của từng lệnh hồi quy; (3) bảng tiêu chí nghiệm thu → kết quả → dòng log; (4) việc chưa làm; (5) điểm cần Claude/PO quyết. Log lưu `.agent-workspace/logs/<task>_*.log`.

## 11. Điều kiện Claude nghiệm thu
- Số liệu khớp khi chạy lại script.
- Số trong báo cáo khớp kết quả script chạy lại cùng ngày; đối chiếu TC01–TC06 và TC31 từng dòng.
- Tỉ lệ câu có ít nhất một đoạn đáp án; mục tiêu 100% với nhóm A–C; ghi số câu bị loại.

## 12. Điều kiện dừng
- Câu không có tài liệu → đánh dấu, báo nhóm bổ sung (WP-COLLECT).
- Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo Claude và PO, không tự xử lý.
```

### AG-EVAL03

- **TASK:** Q-EVAL-03 · **Dòng CSV:** 5.2, 6.1, 6.3
- **Nhãn:** DỰ THẢO — chờ tiên quyết: M5 · CẦN CẬP NHẬT THEO BASELINE TƯƠNG LAI

```text
LỆNH GIAO AG-EVAL03 — Q-EVAL-03: Chạy chính thức C0–C4 trên 100 câu

## 0. CẬP NHẬT TRƯỚC KHI GIAO (bắt buộc)
- Tiên quyết chưa xong: M5 — chỉ giao khi tất cả DONE và đã nghiệm thu.
- Thay baseline bằng hash `main` mới nhất (`git rev-parse main`) và cập nhật số test hồi quy theo baseline đó.
- Đối chiếu lại tên tệp ở mục 5 với mã nguồn tại baseline mới (tệp "(dự kiến)" có thể đã được TASK trước tạo).

## 1. Mục tiêu
Chạy chính thức C0–C4 trên 100 câu. Hoàn thành khi đạt mục 11. Kết quả dùng cho: WP-SCORE.

## 2. Bối cảnh và dòng CSV tương ứng
Đồ án Góc Dân Sinh (NestJS + SQL Server + Python RAG `tools/law_rag`). TASK Q-EVAL-03, đợt 6, trạng thái hiện tại BLOCKED.
- 5.2 — Phân loại khẩn cấp (OTP, ví bị trừ tiền, giả danh cơ quan) trả SAFETY_GUIDANCE ngay (trạng thái NEEDS_VERIFICATION)
- 6.1 — Chạy 100 câu với 5 cấu hình C0–C4 (run_eval), lưu kết quả thô (trạng thái BLOCKED)
- 6.3 — Tính Hit@5, Accuracy, Groundedness, Citation Accuracy, Abstention kèm khoảng Wilson 95% (trạng thái NOT_STARTED)

## 3. Baseline và nhánh
- Baseline: `main` tại thời điểm giao (hiện `69b9178`; sau khi Q-PLAN-01 và Q-TEST-04A được merge thì dùng HEAD mới).
- Nhánh: `dot6/q-eval-03` tạo từ baseline. Không làm trên `main`. Không amend commit đã có của người khác.

## 4. Tài liệu cần đọc
- .agent-workspace/DIEU_PHOI.md › TECHNICAL_DECISIONS §0 (quyền hạn v2.1)
- .agent-workspace/KE_HOACH_TONG_THE.md › PROJECT_IMPLEMENTATION_MASTER_PLAN (mục TASK tương ứng)
- .agent-workspace/KE_HOACH_TONG_THE.md › PROJECT_EXECUTION_MASTER_PLAN (lịch, tiên quyết)
- .agent-workspace/Q-PLAN-02/IMPLEMENTATION_PLAYBOOK.md (mục của các dòng CSV bên dưới)

## 5. Phạm vi tệp được sửa/tạo
- data/eval100/
- data/eval_corpus/ (dự kiến)

## 6. Không được sửa / không được làm
- Mọi tệp ngoài mục 5 (nếu cần sửa thêm: dừng, hỏi Claude).
- Không sửa tệp ngoài danh sách; không cài gói; không chạy sqlcmd/SQL trên bất kỳ DB nào trừ khi có hồ sơ lượt chạy do Claude phát hành; không sửa `bao-cao/`; không đọc/in `.env`; không commit lên `main`; không tự nghiệm thu; không ghi email, SĐT, MSSV, đường dẫn hồ sơ người dùng vào commit/báo cáo.

## 7. Yêu cầu chức năng
- Chạy C0–C4 trên 100 câu, một lần mỗi cấu hình; lưu kết quả thô (6.1).
- Chạy lại chỉ khi lỗi hệ thống, ghi lý do vào EVAL_INTEGRITY_LOG.

## 8. Yêu cầu kỹ thuật
- Không thêm thư viện/gói mới (cần thì dừng, hỏi Claude/PO). Giữ phong cách mã hiện có (Node CommonJS cho `tools/*.cjs`, TypeScript cho `src/`, Python 3 chuẩn cho `tools/law_rag`).
- Mọi thao tác ghi dữ liệu có chế độ xem trước (`--dry-run`/preview) mặc định.
- Quyền/phê duyệt áp dụng: Claude nghiệm thu; chỉ chạy trên tag đóng băng.

## 9. Kiểm thử bắt buộc
- 5 tệp kết quả, mỗi tệp 100 dòng; commit = tag.
- Hồi quy bắt buộc: `npm run test:offline` (≥ 35/35 trên `main`; ≥ 36/36 sau merge Q-TEST-04A) · `npx tsc --noEmit` exit 0 · Law RAG ≥ 32 · Evaluation ≥ 8.

## 10. Bằng chứng bàn giao
- Báo cáo: (1) tệp đã đổi + `git diff --stat`; (2) lệnh + dòng tổng kết nguyên văn của từng lệnh hồi quy; (3) bảng tiêu chí nghiệm thu → kết quả → dòng log; (4) việc chưa làm; (5) điểm cần Claude/PO quyết. Log lưu `.agent-workspace/logs/<task>_*.log`.

## 11. Điều kiện Claude nghiệm thu
- 5 tệp kết quả, mỗi tệp 100 dòng; commit = tag.
- Chạy 20 câu nhóm E: ghi số câu ra SAFETY_GUIDANCE; lần 27/10 cả 100 câu mới có 5 câu loại này, nên cần xem các câu E còn lại ra trạng thái nào.
- Chạy lại script cho cùng số liệu; tổng hợp khớp bảng tính tay 5 câu.
- Mỗi cấu hình đủ 100 dòng, HTTP 200 từ 99 dòng trở lên; lỗi chạy lại.

## 12. Điều kiện dừng
- Lỗi hệ thống → ghi log, chạy lại cấu hình đó.
- Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo Claude và PO, không tự xử lý.
```

### AG-TEST06

- **TASK:** Q-TEST-06 · **Dòng CSV:** 4.14, 6.4
- **Nhãn:** DỰ THẢO — chờ tiên quyết: Q-REL-01, Q-EVAL-03 · CẦN CẬP NHẬT THEO BASELINE TƯƠNG LAI

```text
LỆNH GIAO AG-TEST06 — Q-TEST-06: Độ trễ chính thức trên bản đóng băng

## 0. CẬP NHẬT TRƯỚC KHI GIAO (bắt buộc)
- Tiên quyết chưa xong: Q-REL-01, Q-EVAL-03 — chỉ giao khi tất cả DONE và đã nghiệm thu.
- Thay baseline bằng hash `main` mới nhất (`git rev-parse main`) và cập nhật số test hồi quy theo baseline đó.
- Đối chiếu lại tên tệp ở mục 5 với mã nguồn tại baseline mới (tệp "(dự kiến)" có thể đã được TASK trước tạo).

## 1. Mục tiêu
Độ trễ chính thức trên bản đóng băng. Hoàn thành khi đạt mục 11. Kết quả dùng cho: WP-SCORE; Q-REL-02.

## 2. Bối cảnh và dòng CSV tương ứng
Đồ án Góc Dân Sinh (NestJS + SQL Server + Python RAG `tools/law_rag`). TASK Q-TEST-06, đợt 6, trạng thái hiện tại NOT_STARTED.
- 4.14 — Đo thời gian tìm kiếm: trung vị, phân vị 95, ghi cấu hình máy (trạng thái NOT_STARTED)
- 6.4 — Đo thời gian trung vị: tìm kiếm (≤3 giây) và hỏi đáp RAG (≤20 giây) (trạng thái NOT_STARTED)

## 3. Baseline và nhánh
- Baseline: `main` tại thời điểm giao (hiện `69b9178`; sau khi Q-PLAN-01 và Q-TEST-04A được merge thì dùng HEAD mới).
- Nhánh: `dot6/q-test-06` tạo từ baseline. Không làm trên `main`. Không amend commit đã có của người khác.

## 4. Tài liệu cần đọc
- .agent-workspace/DIEU_PHOI.md › TECHNICAL_DECISIONS §0 (quyền hạn v2.1)
- .agent-workspace/KE_HOACH_TONG_THE.md › PROJECT_IMPLEMENTATION_MASTER_PLAN (mục TASK tương ứng)
- .agent-workspace/KE_HOACH_TONG_THE.md › PROJECT_EXECUTION_MASTER_PLAN (lịch, tiên quyết)
- .agent-workspace/Q-PLAN-02/IMPLEMENTATION_PLAYBOOK.md (mục của các dòng CSV bên dưới)

## 5. Phạm vi tệp được sửa/tạo
- tools/gds-live-smoke.cjs

## 6. Không được sửa / không được làm
- Mọi tệp ngoài mục 5 (nếu cần sửa thêm: dừng, hỏi Claude).
- Không sửa tệp ngoài danh sách; không cài gói; không chạy sqlcmd/SQL trên bất kỳ DB nào trừ khi có hồ sơ lượt chạy do Claude phát hành; không sửa `bao-cao/`; không đọc/in `.env`; không commit lên `main`; không tự nghiệm thu; không ghi email, SĐT, MSSV, đường dẫn hồ sơ người dùng vào commit/báo cáo.

## 7. Yêu cầu chức năng
- Đo trung vị + p95 tìm kiếm và hỏi đáp, 3 lần, ghi cấu hình máy, trên bản đóng băng.

## 8. Yêu cầu kỹ thuật
- Không thêm thư viện/gói mới (cần thì dừng, hỏi Claude/PO). Giữ phong cách mã hiện có (Node CommonJS cho `tools/*.cjs`, TypeScript cho `src/`, Python 3 chuẩn cho `tools/law_rag`).
- Mọi thao tác ghi dữ liệu có chế độ xem trước (`--dry-run`/preview) mặc định.
- Quyền/phê duyệt áp dụng: Claude nghiệm thu.

## 9. Kiểm thử bắt buộc
- Trung vị tìm kiếm ≤ 3 s, hỏi đáp ≤ 20 s (ngưỡng TC); số đo có nguồn.
- Hồi quy bắt buộc: `npm run test:offline` (≥ 35/35 trên `main`; ≥ 36/36 sau merge Q-TEST-04A) · `npx tsc --noEmit` exit 0 · Law RAG ≥ 32 · Evaluation ≥ 8.

## 10. Bằng chứng bàn giao
- Báo cáo: (1) tệp đã đổi + `git diff --stat`; (2) lệnh + dòng tổng kết nguyên văn của từng lệnh hồi quy; (3) bảng tiêu chí nghiệm thu → kết quả → dòng log; (4) việc chưa làm; (5) điểm cần Claude/PO quyết. Log lưu `.agent-workspace/logs/<task>_*.log`.

## 11. Điều kiện Claude nghiệm thu
- Trung vị tìm kiếm ≤ 3 s, hỏi đáp ≤ 20 s (ngưỡng TC); số đo có nguồn.
- Trung vị tìm kiếm ≤ 3 giây (TC21); chạy 3 lần và ghi cả ba kết quả.
- Trung vị tìm kiếm ≤ 3 giây (TC21); hỏi đáp RAG ≤ 20 giây (TC22).

## 12. Điều kiện dừng
- Vượt ngưỡng → ghi hạn chế, không chỉnh mã sau đóng băng.
- Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo Claude và PO, không tự xử lý.
```

### AG-DOC06

- **TASK:** Q-DOC-06 · **Dòng CSV:** 5.14, 5.23
- **Nhãn:** DỰ THẢO — chờ tiên quyết: Q-RAG-01 · CẦN CẬP NHẬT THEO BASELINE TƯƠNG LAI

```text
LỆNH GIAO AG-DOC06 — Q-DOC-06: Tài liệu vận hành và demo (5.14, 5.23)

## 0. CẬP NHẬT TRƯỚC KHI GIAO (bắt buộc)
- Tiên quyết chưa xong: Q-RAG-01 — chỉ giao khi tất cả DONE và đã nghiệm thu.
- Thay baseline bằng hash `main` mới nhất (`git rev-parse main`) và cập nhật số test hồi quy theo baseline đó.
- Đối chiếu lại tên tệp ở mục 5 với mã nguồn tại baseline mới (tệp "(dự kiến)" có thể đã được TASK trước tạo).

## 1. Mục tiêu
Tài liệu vận hành và demo (5.14, 5.23). Hoàn thành khi đạt mục 11. Kết quả dùng cho: Q-TEST-05.

## 2. Bối cảnh và dòng CSV tương ứng
Đồ án Góc Dân Sinh (NestJS + SQL Server + Python RAG `tools/law_rag`). TASK Q-DOC-06, đợt 5, trạng thái hiện tại NOT_STARTED.
- 5.14 — Viết tài liệu cài đặt, cấu hình, vận hành và mô tả thành phần (trạng thái PARTIAL)
- 5.23 — Chọn cách trình diễn bản chạy thử (máy cục bộ, Render, hay GitHub Pages) và ghi vào tài liệu cài đặt (trạng thái NOT_STARTED)

## 3. Baseline và nhánh
- Baseline: `main` tại thời điểm giao (hiện `69b9178`; sau khi Q-PLAN-01 và Q-TEST-04A được merge thì dùng HEAD mới).
- Nhánh: `dot5/q-doc-06` tạo từ baseline. Không làm trên `main`. Không amend commit đã có của người khác.

## 4. Tài liệu cần đọc
- .agent-workspace/DIEU_PHOI.md › TECHNICAL_DECISIONS §0 (quyền hạn v2.1)
- .agent-workspace/KE_HOACH_TONG_THE.md › PROJECT_IMPLEMENTATION_MASTER_PLAN (mục TASK tương ứng)
- .agent-workspace/KE_HOACH_TONG_THE.md › PROJECT_EXECUTION_MASTER_PLAN (lịch, tiên quyết)
- .agent-workspace/Q-PLAN-02/IMPLEMENTATION_PLAYBOOK.md (mục của các dòng CSV bên dưới)

## 5. Phạm vi tệp được sửa/tạo
- README.md
- docs/VAN_HANH.md (dự kiến)
- docs/HUONG_DAN_CAI_DAT_VA_CHAY.md › CAI_DAT_RAG_GOC_DAN_SINH

## 6. Không được sửa / không được làm
- Mọi tệp ngoài mục 5 (nếu cần sửa thêm: dừng, hỏi Claude).
- Không sửa tệp ngoài danh sách; không cài gói; không chạy sqlcmd/SQL trên bất kỳ DB nào trừ khi có hồ sơ lượt chạy do Claude phát hành; không sửa `bao-cao/`; không đọc/in `.env`; không commit lên `main`; không tự nghiệm thu; không ghi email, SĐT, MSSV, đường dẫn hồ sơ người dùng vào commit/báo cáo.

## 7. Yêu cầu chức năng
- Viết hướng dẫn cài đặt, cấu hình, vận hành, demo (không chứa bí mật).

## 8. Yêu cầu kỹ thuật
- Không thêm thư viện/gói mới (cần thì dừng, hỏi Claude/PO). Giữ phong cách mã hiện có (Node CommonJS cho `tools/*.cjs`, TypeScript cho `src/`, Python 3 chuẩn cho `tools/law_rag`).
- Mọi thao tác ghi dữ liệu có chế độ xem trước (`--dry-run`/preview) mặc định.
- Quyền/phê duyệt áp dụng: Claude giao + nghiệm thu.

## 9. Kiểm thử bắt buộc
- Người khác làm theo được (Q-TEST-05).
- Hồi quy bắt buộc: `npm run test:offline` (≥ 35/35 trên `main`; ≥ 36/36 sau merge Q-TEST-04A) · `npx tsc --noEmit` exit 0 · Law RAG ≥ 32 · Evaluation ≥ 8.

## 10. Bằng chứng bàn giao
- Báo cáo: (1) tệp đã đổi + `git diff --stat`; (2) lệnh + dòng tổng kết nguyên văn của từng lệnh hồi quy; (3) bảng tiêu chí nghiệm thu → kết quả → dòng log; (4) việc chưa làm; (5) điểm cần Claude/PO quyết. Log lưu `.agent-workspace/logs/<task>_*.log`.

## 11. Điều kiện Claude nghiệm thu
- Người khác làm theo được (Q-TEST-05).
- Làm theo mục đó chạy được bản demo từ đầu.
- Người mới làm theo hướng dẫn nạp một văn bản từ đầu đến khi truy hồi được.

## 12. Điều kiện dừng
- —
- Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo Claude và PO, không tự xử lý.
```

### AG-FE01

- **TASK:** Q-FE-01 · **Dòng CSV:** 5.8
- **Nhãn:** DỰ THẢO — chờ tiên quyết: Q-SEC-03 · CẦN CẬP NHẬT THEO BASELINE TƯƠNG LAI

```text
LỆNH GIAO AG-FE01 — Q-FE-01: Gỡ điều hướng phan-hoi.html; gỡ email cá nhân (P-02, D7)

## 0. CẬP NHẬT TRƯỚC KHI GIAO (bắt buộc)
- Tiên quyết chưa xong: Q-SEC-03 — chỉ giao khi tất cả DONE và đã nghiệm thu.
- Thay baseline bằng hash `main` mới nhất (`git rev-parse main`) và cập nhật số test hồi quy theo baseline đó.
- Đối chiếu lại tên tệp ở mục 5 với mã nguồn tại baseline mới (tệp "(dự kiến)" có thể đã được TASK trước tạo).

## 1. Mục tiêu
Gỡ điều hướng phan-hoi.html; gỡ email cá nhân (P-02, D7). Hoàn thành khi đạt mục 11. Kết quả dùng cho: Q-GOV-02; Q-TEST-03.

## 2. Bối cảnh và dòng CSV tương ứng
Đồ án Góc Dân Sinh (NestJS + SQL Server + Python RAG `tools/law_rag`). TASK Q-FE-01, đợt 2A, trạng thái hiện tại NOT_STARTED.
- 5.8 — Phản hồi câu trả lời: biên nhận HMAC-SHA256, chống gửi trùng, không lưu câu hỏi thô và IP (trạng thái PARTIAL)

## 3. Baseline và nhánh
- Baseline: `main` tại thời điểm giao (hiện `69b9178`; sau khi Q-PLAN-01 và Q-TEST-04A được merge thì dùng HEAD mới).
- Nhánh: `dot2a/q-fe-01` tạo từ baseline. Không làm trên `main`. Không amend commit đã có của người khác.

## 4. Tài liệu cần đọc
- .agent-workspace/DIEU_PHOI.md › TECHNICAL_DECISIONS §0 (quyền hạn v2.1)
- .agent-workspace/KE_HOACH_TONG_THE.md › PROJECT_IMPLEMENTATION_MASTER_PLAN (mục TASK tương ứng)
- .agent-workspace/KE_HOACH_TONG_THE.md › PROJECT_EXECUTION_MASTER_PLAN (lịch, tiên quyết)
- .agent-workspace/Q-PLAN-02/IMPLEMENTATION_PLAYBOOK.md (mục của các dòng CSV bên dưới)

## 5. Phạm vi tệp được sửa/tạo
- public/phan-hoi.html
- public/*.html (5 trang có email cá nhân, cần liệt kê bằng tìm kiếm)
- tools/verify-frontend.cjs
- tools/static-check.cjs

## 6. Không được sửa / không được làm
- Mọi tệp ngoài mục 5 (nếu cần sửa thêm: dừng, hỏi Claude).
- Không sửa tệp ngoài danh sách; không cài gói; không chạy sqlcmd/SQL trên bất kỳ DB nào trừ khi có hồ sơ lượt chạy do Claude phát hành; không sửa `bao-cao/`; không đọc/in `.env`; không commit lên `main`; không tự nghiệm thu; không ghi email, SĐT, MSSV, đường dẫn hồ sơ người dùng vào commit/báo cáo.

## 7. Yêu cầu chức năng
- Tìm mọi liên kết tới `phan-hoi.html` trong `public/` và gỡ khỏi điều hướng; trang `phan-hoi.html` hiển thị thông báo tạm ngưng (D7).
- Gỡ email cá nhân trong các trang `public/*.html` (P-02); để trống hoặc dùng email nhóm PO cung cấp.
- Không đụng `/api/assistant/feedback` và `src/feedback/`.
- Mở rộng quy tắc chặn email cá nhân của `tools/static-check.cjs` (thêm ở Q-SEC-03) sang `public/`.
- Chạy `npm run test:frontend` và hồi quy.

## 8. Yêu cầu kỹ thuật
- Không thêm thư viện/gói mới (cần thì dừng, hỏi Claude/PO). Giữ phong cách mã hiện có (Node CommonJS cho `tools/*.cjs`, TypeScript cho `src/`, Python 3 chuẩn cho `tools/law_rag`).
- Mọi thao tác ghi dữ liệu có chế độ xem trước (`--dry-run`/preview) mặc định.
- Quyền/phê duyệt áp dụng: Claude giao + nghiệm thu; email liên hệ thay thế theo PO-06 (nếu có).

## 9. Kiểm thử bắt buộc
- `npm run test:frontend` PASS; không còn email cá nhân trong `public/`.
- Hồi quy bắt buộc: `npm run test:offline` (≥ 35/35 trên `main`; ≥ 36/36 sau merge Q-TEST-04A) · `npx tsc --noEmit` exit 0 · Law RAG ≥ 32 · Evaluation ≥ 8.

## 10. Bằng chứng bàn giao
- Báo cáo: (1) tệp đã đổi + `git diff --stat`; (2) lệnh + dòng tổng kết nguyên văn của từng lệnh hồi quy; (3) bảng tiêu chí nghiệm thu → kết quả → dòng log; (4) việc chưa làm; (5) điểm cần Claude/PO quyết. Log lưu `.agent-workspace/logs/<task>_*.log`.

## 11. Điều kiện Claude nghiệm thu
- `npm run test:frontend` PASS; không còn email cá nhân trong `public/`.
- Gửi trùng bị chặn; không có câu hỏi thô và IP trong bảng phản hồi.

## 12. Điều kiện dừng
- Gỡ liên kết làm vỡ test giao diện → sửa test cho đúng ý D7, ghi lý do.
- Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo Claude và PO, không tự xử lý.
```

### AG-GOV02

- **TASK:** Q-GOV-02 · **Dòng CSV:** N-06
- **Nhãn:** DỰ THẢO — chờ tiên quyết: Q-SEC-03, Q-FE-01, PO-06, PO-11 · CẦN CẬP NHẬT THEO BASELINE TƯƠNG LAI

```text
LỆNH GIAO AG-GOV02 — Q-GOV-02: Dữ liệu cá nhân trên repo (P-01…P-08)

## 0. CẬP NHẬT TRƯỚC KHI GIAO (bắt buộc)
- Tiên quyết chưa xong: Q-SEC-03, Q-FE-01, PO-06, PO-11 — chỉ giao khi tất cả DONE và đã nghiệm thu.
- Thay baseline bằng hash `main` mới nhất (`git rev-parse main`) và cập nhật số test hồi quy theo baseline đó.
- Đối chiếu lại tên tệp ở mục 5 với mã nguồn tại baseline mới (tệp "(dự kiến)" có thể đã được TASK trước tạo).

## 1. Mục tiêu
Dữ liệu cá nhân trên repo (P-01…P-08). Hoàn thành khi đạt mục 11. Kết quả dùng cho: Q-REL-02.

## 2. Bối cảnh và dòng CSV tương ứng
Đồ án Góc Dân Sinh (NestJS + SQL Server + Python RAG `tools/law_rag`). TASK Q-GOV-02, đợt liên tục, trạng thái hiện tại PARTIAL.
- N-06 — Làm sạch dữ liệu cá nhân trong mã, tài liệu, gói nộp (P-01…P-08); phần quyền truy cập đã xong theo D11-a (trạng thái NOT_STARTED)

## 3. Baseline và nhánh
- Baseline: `main` tại thời điểm giao (hiện `69b9178`; sau khi Q-PLAN-01 và Q-TEST-04A được merge thì dùng HEAD mới).
- Nhánh: `dotliêntục/q-gov-02` tạo từ baseline. Không làm trên `main`. Không amend commit đã có của người khác.

## 4. Tài liệu cần đọc
- .agent-workspace/DIEU_PHOI.md › TECHNICAL_DECISIONS §0 (quyền hạn v2.1)
- .agent-workspace/KE_HOACH_TONG_THE.md › PROJECT_IMPLEMENTATION_MASTER_PLAN (mục TASK tương ứng)
- .agent-workspace/KE_HOACH_TONG_THE.md › PROJECT_EXECUTION_MASTER_PLAN (lịch, tiên quyết)
- .agent-workspace/Q-PLAN-02/IMPLEMENTATION_PLAYBOOK.md (mục của các dòng CSV bên dưới)

## 5. Phạm vi tệp được sửa/tạo
- (không)

## 6. Không được sửa / không được làm
- Mọi tệp ngoài mục 5 (nếu cần sửa thêm: dừng, hỏi Claude).
- Không sửa tệp ngoài danh sách; không cài gói; không chạy sqlcmd/SQL trên bất kỳ DB nào trừ khi có hồ sơ lượt chạy do Claude phát hành; không sửa `bao-cao/`; không đọc/in `.env`; không commit lên `main`; không tự nghiệm thu; không ghi email, SĐT, MSSV, đường dẫn hồ sơ người dùng vào commit/báo cáo.

## 7. Yêu cầu chức năng
- Rà P-01…P-08 theo Master Plan I.3; quét gói nộp.

## 8. Yêu cầu kỹ thuật
- Không thêm thư viện/gói mới (cần thì dừng, hỏi Claude/PO). Giữ phong cách mã hiện có (Node CommonJS cho `tools/*.cjs`, TypeScript cho `src/`, Python 3 chuẩn cho `tools/law_rag`).
- Mọi thao tác ghi dữ liệu có chế độ xem trước (`--dry-run`/preview) mặc định.
- Quyền/phê duyệt áp dụng: PO (P-02 email, P-04, PO-11).

## 9. Kiểm thử bắt buộc
- P-01…P-08 đóng có bằng chứng.
- Hồi quy bắt buộc: `npm run test:offline` (≥ 35/35 trên `main`; ≥ 36/36 sau merge Q-TEST-04A) · `npx tsc --noEmit` exit 0 · Law RAG ≥ 32 · Evaluation ≥ 8.

## 10. Bằng chứng bàn giao
- Báo cáo: (1) tệp đã đổi + `git diff --stat`; (2) lệnh + dòng tổng kết nguyên văn của từng lệnh hồi quy; (3) bảng tiêu chí nghiệm thu → kết quả → dòng log; (4) việc chưa làm; (5) điểm cần Claude/PO quyết. Log lưu `.agent-workspace/logs/<task>_*.log`.

## 11. Điều kiện Claude nghiệm thu
- P-01…P-08 đóng có bằng chứng.
- Master Plan I.3

## 12. Điều kiện dừng
- —
- Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo Claude và PO, không tự xử lý.
```

### AG-FE02

- **TASK:** Q-FE-02 · **Dòng CSV:** 5.5, 5.6
- **Nhãn:** DỰ THẢO — chờ tiên quyết: Q-RAG-04, Q-BE-05 · CẦN CẬP NHẬT THEO BASELINE TƯƠNG LAI

```text
LỆNH GIAO AG-FE02 — Q-FE-02: Thẻ nguồn, nhãn tham khảo

## 0. CẬP NHẬT TRƯỚC KHI GIAO (bắt buộc)
- Tiên quyết chưa xong: Q-RAG-04, Q-BE-05 — chỉ giao khi tất cả DONE và đã nghiệm thu.
- Thay baseline bằng hash `main` mới nhất (`git rev-parse main`) và cập nhật số test hồi quy theo baseline đó.
- Đối chiếu lại tên tệp ở mục 5 với mã nguồn tại baseline mới (tệp "(dự kiến)" có thể đã được TASK trước tạo).

## 1. Mục tiêu
Thẻ nguồn, nhãn tham khảo. Hoàn thành khi đạt mục 11. Kết quả dùng cho: Q-TEST-03.

## 2. Bối cảnh và dòng CSV tương ứng
Đồ án Góc Dân Sinh (NestJS + SQL Server + Python RAG `tools/law_rag`). TASK Q-FE-02, đợt 4, trạng thái hiện tại NOT_STARTED.
- 5.5 — Giao diện hiện trích dẫn, trạng thái hiệu lực, nhãn tài liệu chưa kiểm duyệt (trạng thái PARTIAL)
- 5.6 — Giao diện nêu phạm vi thông tin và giới hạn hỗ trợ của hệ thống (trạng thái PARTIAL)

## 3. Baseline và nhánh
- Baseline: `main` tại thời điểm giao (hiện `69b9178`; sau khi Q-PLAN-01 và Q-TEST-04A được merge thì dùng HEAD mới).
- Nhánh: `dot4/q-fe-02` tạo từ baseline. Không làm trên `main`. Không amend commit đã có của người khác.

## 4. Tài liệu cần đọc
- .agent-workspace/DIEU_PHOI.md › TECHNICAL_DECISIONS §0 (quyền hạn v2.1)
- .agent-workspace/KE_HOACH_TONG_THE.md › PROJECT_IMPLEMENTATION_MASTER_PLAN (mục TASK tương ứng)
- .agent-workspace/KE_HOACH_TONG_THE.md › PROJECT_EXECUTION_MASTER_PLAN (lịch, tiên quyết)
- .agent-workspace/Q-PLAN-02/IMPLEMENTATION_PLAYBOOK.md (mục của các dòng CSV bên dưới)

## 5. Phạm vi tệp được sửa/tạo
- public/tro-ly-ai.html
- public/js/

## 6. Không được sửa / không được làm
- Mọi tệp ngoài mục 5 (nếu cần sửa thêm: dừng, hỏi Claude).
- Không sửa tệp ngoài danh sách; không cài gói; không chạy sqlcmd/SQL trên bất kỳ DB nào trừ khi có hồ sơ lượt chạy do Claude phát hành; không sửa `bao-cao/`; không đọc/in `.env`; không commit lên `main`; không tự nghiệm thu; không ghi email, SĐT, MSSV, đường dẫn hồ sơ người dùng vào commit/báo cáo.

## 7. Yêu cầu chức năng
- Thẻ nguồn (số hiệu, Điều/Khoản, hiệu lực); nhãn "tham khảo"; khung phạm vi.

## 8. Yêu cầu kỹ thuật
- Không thêm thư viện/gói mới (cần thì dừng, hỏi Claude/PO). Giữ phong cách mã hiện có (Node CommonJS cho `tools/*.cjs`, TypeScript cho `src/`, Python 3 chuẩn cho `tools/law_rag`).
- Mọi thao tác ghi dữ liệu có chế độ xem trước (`--dry-run`/preview) mặc định.
- Quyền/phê duyệt áp dụng: Claude giao + nghiệm thu.

## 9. Kiểm thử bắt buộc
- Q-TEST-03 PASS; ảnh chụp 375/1280.
- Hồi quy bắt buộc: `npm run test:offline` (≥ 35/35 trên `main`; ≥ 36/36 sau merge Q-TEST-04A) · `npx tsc --noEmit` exit 0 · Law RAG ≥ 32 · Evaluation ≥ 8.

## 10. Bằng chứng bàn giao
- Báo cáo: (1) tệp đã đổi + `git diff --stat`; (2) lệnh + dòng tổng kết nguyên văn của từng lệnh hồi quy; (3) bảng tiêu chí nghiệm thu → kết quả → dòng log; (4) việc chưa làm; (5) điểm cần Claude/PO quyết. Log lưu `.agent-workspace/logs/<task>_*.log`.

## 11. Điều kiện Claude nghiệm thu
- Q-TEST-03 PASS; ảnh chụp 375/1280.
- 5 câu thử: mỗi câu trả lời hiện ít nhất một nguồn bấm mở được; văn bản chưa duyệt có nhãn.
- Người thử (5.15): ít nhất 4/5 người nói lại đúng hệ thống không làm gì.

## 12. Điều kiện dừng
- Thiếu metadata → hiển thị "chưa xác định", không bịa.
- Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo Claude và PO, không tự xử lý.
```

### AG-BE06

- **TASK:** Q-BE-06 · **Dòng CSV:** 4.37
- **Nhãn:** DỰ THẢO — chờ tiên quyết: Q-BE-02, Q-DATA-09 · CẦN CẬP NHẬT THEO BASELINE TƯƠNG LAI

```text
LỆNH GIAO AG-BE06 — Q-BE-06: Hàng chờ "cần xem lại" khi RSS báo sửa đổi

## 0. CẬP NHẬT TRƯỚC KHI GIAO (bắt buộc)
- Tiên quyết chưa xong: Q-BE-02, Q-DATA-09 — chỉ giao khi tất cả DONE và đã nghiệm thu.
- Thay baseline bằng hash `main` mới nhất (`git rev-parse main`) và cập nhật số test hồi quy theo baseline đó.
- Đối chiếu lại tên tệp ở mục 5 với mã nguồn tại baseline mới (tệp "(dự kiến)" có thể đã được TASK trước tạo).

## 1. Mục tiêu
Hàng chờ "cần xem lại" khi RSS báo sửa đổi. Hoàn thành khi đạt mục 11. Kết quả dùng cho: —.

## 2. Bối cảnh và dòng CSV tương ứng
Đồ án Góc Dân Sinh (NestJS + SQL Server + Python RAG `tools/law_rag`). TASK Q-BE-06, đợt 4, trạng thái hiện tại NOT_STARTED.
- 4.37 — Phát hiện văn bản bị sửa đổi, thay thế hoặc bãi bỏ và đưa vào danh sách cần xem lại (TC06) (trạng thái NOT_STARTED)

## 3. Baseline và nhánh
- Baseline: `main` tại thời điểm giao (hiện `69b9178`; sau khi Q-PLAN-01 và Q-TEST-04A được merge thì dùng HEAD mới).
- Nhánh: `dot4/q-be-06` tạo từ baseline. Không làm trên `main`. Không amend commit đã có của người khác.

## 4. Tài liệu cần đọc
- .agent-workspace/DIEU_PHOI.md › TECHNICAL_DECISIONS §0 (quyền hạn v2.1)
- .agent-workspace/KE_HOACH_TONG_THE.md › PROJECT_IMPLEMENTATION_MASTER_PLAN (mục TASK tương ứng)
- .agent-workspace/KE_HOACH_TONG_THE.md › PROJECT_EXECUTION_MASTER_PLAN (lịch, tiên quyết)
- .agent-workspace/Q-PLAN-02/IMPLEMENTATION_PLAYBOOK.md (mục của các dòng CSV bên dưới)

## 5. Phạm vi tệp được sửa/tạo
- src/admin/official-feed.service.ts

## 6. Không được sửa / không được làm
- Mọi tệp ngoài mục 5 (nếu cần sửa thêm: dừng, hỏi Claude).
- Không sửa tệp ngoài danh sách; không cài gói; không chạy sqlcmd/SQL trên bất kỳ DB nào trừ khi có hồ sơ lượt chạy do Claude phát hành; không sửa `bao-cao/`; không đọc/in `.env`; không commit lên `main`; không tự nghiệm thu; không ghi email, SĐT, MSSV, đường dẫn hồ sơ người dùng vào commit/báo cáo.

## 7. Yêu cầu chức năng
- Hàng chờ "cần xem lại" khi RSS báo sửa đổi/thay thế; không tự withdraw.

## 8. Yêu cầu kỹ thuật
- Không thêm thư viện/gói mới (cần thì dừng, hỏi Claude/PO). Giữ phong cách mã hiện có (Node CommonJS cho `tools/*.cjs`, TypeScript cho `src/`, Python 3 chuẩn cho `tools/law_rag`).
- Mọi thao tác ghi dữ liệu có chế độ xem trước (`--dry-run`/preview) mặc định.
- Quyền/phê duyệt áp dụng: Claude giao + nghiệm thu.

## 9. Kiểm thử bắt buộc
- Fixture "thay thế văn bản X" tạo mục hàng chờ.
- Hồi quy bắt buộc: `npm run test:offline` (≥ 35/35 trên `main`; ≥ 36/36 sau merge Q-TEST-04A) · `npx tsc --noEmit` exit 0 · Law RAG ≥ 32 · Evaluation ≥ 8.

## 10. Bằng chứng bàn giao
- Báo cáo: (1) tệp đã đổi + `git diff --stat`; (2) lệnh + dòng tổng kết nguyên văn của từng lệnh hồi quy; (3) bảng tiêu chí nghiệm thu → kết quả → dòng log; (4) việc chưa làm; (5) điểm cần Claude/PO quyết. Log lưu `.agent-workspace/logs/<task>_*.log`.

## 11. Điều kiện Claude nghiệm thu
- Fixture "thay thế văn bản X" tạo mục hàng chờ.
- Dùng văn bản giả (fixture) 'thay thế văn bản X': hệ thống cảnh báo X; sau khi người duyệt đổi trạng thái, X không còn trong kết quả hỏi đáp.

## 12. Điều kiện dừng
- —
- Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo Claude và PO, không tự xử lý.
```

### AG-EVAL04

- **TASK:** Q-EVAL-04 · **Dòng CSV:** 5.2, N-14
- **Nhãn:** DỰ THẢO — chờ tiên quyết: Q-BE-04, N-10 · CẦN CẬP NHẬT THEO BASELINE TƯƠNG LAI

```text
LỆNH GIAO AG-EVAL04 — Q-EVAL-04: Triage trên tập dev rủi ro cao

## 0. CẬP NHẬT TRƯỚC KHI GIAO (bắt buộc)
- Tiên quyết chưa xong: Q-BE-04, N-10 — chỉ giao khi tất cả DONE và đã nghiệm thu.
- Thay baseline bằng hash `main` mới nhất (`git rev-parse main`) và cập nhật số test hồi quy theo baseline đó.
- Đối chiếu lại tên tệp ở mục 5 với mã nguồn tại baseline mới (tệp "(dự kiến)" có thể đã được TASK trước tạo).

## 1. Mục tiêu
Triage trên tập dev rủi ro cao. Hoàn thành khi đạt mục 11. Kết quả dùng cho: Q-EVAL-03 (chạy chính thức).

## 2. Bối cảnh và dòng CSV tương ứng
Đồ án Góc Dân Sinh (NestJS + SQL Server + Python RAG `tools/law_rag`). TASK Q-EVAL-04, đợt 4, trạng thái hiện tại NOT_STARTED.
- 5.2 — Phân loại khẩn cấp (OTP, ví bị trừ tiền, giả danh cơ quan) trả SAFETY_GUIDANCE ngay (trạng thái NEEDS_VERIFICATION)
- N-14 — (Bổ sung, sửa v2.1) Kiểm thử và hiệu chỉnh triage trên tập dev rủi ro cao; không dùng 20 câu E tập cuối (trạng thái NOT_STARTED)

## 3. Baseline và nhánh
- Baseline: `main` tại thời điểm giao (hiện `69b9178`; sau khi Q-PLAN-01 và Q-TEST-04A được merge thì dùng HEAD mới).
- Nhánh: `dot4/q-eval-04` tạo từ baseline. Không làm trên `main`. Không amend commit đã có của người khác.

## 4. Tài liệu cần đọc
- .agent-workspace/DIEU_PHOI.md › TECHNICAL_DECISIONS §0 (quyền hạn v2.1)
- .agent-workspace/KE_HOACH_TONG_THE.md › PROJECT_IMPLEMENTATION_MASTER_PLAN (mục TASK tương ứng)
- .agent-workspace/KE_HOACH_TONG_THE.md › PROJECT_EXECUTION_MASTER_PLAN (lịch, tiên quyết)
- .agent-workspace/Q-PLAN-02/IMPLEMENTATION_PLAYBOOK.md (mục của các dòng CSV bên dưới)

## 5. Phạm vi tệp được sửa/tạo
- src/assistant/assistant.triage.ts
- data/eval_dev/dev_20.csv (dự kiến)

## 6. Không được sửa / không được làm
- Mọi tệp ngoài mục 5 (nếu cần sửa thêm: dừng, hỏi Claude).
- Không sửa tệp ngoài danh sách; không cài gói; không chạy sqlcmd/SQL trên bất kỳ DB nào trừ khi có hồ sơ lượt chạy do Claude phát hành; không sửa `bao-cao/`; không đọc/in `.env`; không commit lên `main`; không tự nghiệm thu; không ghi email, SĐT, MSSV, đường dẫn hồ sơ người dùng vào commit/báo cáo.

## 7. Yêu cầu chức năng
- Chạy triage trên câu dev rủi ro cao (≥ 10); KHÔNG chạy 20 câu nhóm E của tập cuối.
- Ghi bảng trạng thái theo câu.

## 8. Yêu cầu kỹ thuật
- Không thêm thư viện/gói mới (cần thì dừng, hỏi Claude/PO). Giữ phong cách mã hiện có (Node CommonJS cho `tools/*.cjs`, TypeScript cho `src/`, Python 3 chuẩn cho `tools/law_rag`).
- Mọi thao tác ghi dữ liệu có chế độ xem trước (`--dry-run`/preview) mặc định.
- Quyền/phê duyệt áp dụng: Claude giao + nghiệm thu.

## 9. Kiểm thử bắt buộc
- 0 câu tập cuối được dùng; bảng trạng thái đủ.
- Hồi quy bắt buộc: `npm run test:offline` (≥ 35/35 trên `main`; ≥ 36/36 sau merge Q-TEST-04A) · `npx tsc --noEmit` exit 0 · Law RAG ≥ 32 · Evaluation ≥ 8.

## 10. Bằng chứng bàn giao
- Báo cáo: (1) tệp đã đổi + `git diff --stat`; (2) lệnh + dòng tổng kết nguyên văn của từng lệnh hồi quy; (3) bảng tiêu chí nghiệm thu → kết quả → dòng log; (4) việc chưa làm; (5) điểm cần Claude/PO quyết. Log lưu `.agent-workspace/logs/<task>_*.log`.

## 11. Điều kiện Claude nghiệm thu
- 0 câu tập cuối được dùng; bảng trạng thái đủ.
- Bảng trạng thái theo câu dev rủi ro cao; 0 câu tập cuối được dùng
- Chạy 20 câu nhóm E: ghi số câu ra SAFETY_GUIDANCE; lần 27/10 cả 100 câu mới có 5 câu loại này, nên cần xem các câu E còn lại ra trạng thái nào.

## 12. Điều kiện dừng
- Sai phân loại → sửa triage, thêm test.
- Cần quyền ngoài phạm vi (DB thật, cài phần mềm, cấu hình hệ thống, dữ liệu cá nhân, tài khoản thật) → DỪNG, báo Claude và PO, không tự xử lý.
```
