# PLAN_DOT2A — An toàn database và chuẩn hóa kỹ thuật

- **Người lập:** Claude Code · 16/12/2026 (v2.1) · baseline lịch sử `b234d96`.
- **Trạng thái:** **ĐANG TRIỂN KHAI theo cơ chế quản trị v2.1.** Trạng thái từng TASK theo dõi ở `TASK_QUEUE.md`; tài liệu này không tự chứng minh TASK nào đã xong.
- **Căn cứ:** Master Plan v2.1 (D.1, E, F, G); `TECHNICAL_DECISIONS.md` §0 (phân quyền), D3, X1–X5.

## 1. Mục tiêu đợt

1. Bảo đảm an toàn database. Đích đến là DB thật có đủ schema (`sql/10 → 11 → 12`), với bằng chứng toàn vẹn dữ liệu và kế hoạch lùi đã diễn tập.
2. Chuẩn hóa các thành phần kỹ thuật không cần DB: trạng thái trả lời, trích dẫn, pipeline dữ liệu, script cấp quyền.
3. Chuẩn bị điều kiện cho quy trình dữ liệu ở Đợt 2B: tài khoản 3 vai trò, nạp tài liệu, duyệt.

## 2. Danh sách TASK và luồng

| Luồng | Thứ tự | Ghi chú |
|---|---|---|
| **L1 DB (tuần tự, có cổng)** | `Q-TEST-04A → [Claude review] → Q-TEST-04B (hồ sơ lượt chạy) → [review] → Q-DB-03 → [review] → [PO chấp thuận phương án + X5] → Q-DB-01A → Q-DB-04` | Mỗi cổng là điều kiện bắt buộc |
| **L2 Assistant (tuần tự)** | `Q-BE-04 → [review] → Q-BE-05` | Cùng `assistant.service.ts`, `assistant.logic.ts`, `test-assistant*.cjs` |
| **L3 pipeline (tuần tự)** | `Q-DATA-05 → [review] → Q-DATA-02 → [review] → Q-RAG-04` | Cùng `tools/law_rag/pipeline.py` (lý do thứ tự: Master Plan E.4) |
| **L4 Bảo mật** | `Q-SEC-03`; `Q-FE-01` (P-02 + D7) | Tệp riêng; Q-FE-01 không sửa `static-check` |

**Quy tắc song song:**
- L1–L4 chạy song song được, với điều kiện mỗi luồng dùng **nhánh hoặc worktree riêng** và merge **tuần tự** sau review.
- Không hai TASK nào cùng sửa một tệp trong cùng thời điểm.

**Tệp dùng chung bị khóa:**

| Tệp | Chỉ TASK này được sửa trong Đợt 2A | Các TASK khác |
|---|---|---|
| `tools/run-offline-tests.cjs` | Q-TEST-04A (đăng ký suite mới) | Thêm ca vào tệp test **đã có** trong danh sách |
| `package.json` | Q-TEST-04A (chỉ thêm script) | Không sửa |
| `tools/static-check.cjs` | Q-SEC-03 | Không sửa |

**Kiểm phụ thuộc:**
- Không có vòng lặp.
- Q-DATA-06A/06B và Q-DB-01B thuộc Đợt 2B: `07` trên DB thật chỉ khi PO chọn (X1); tài khoản nghiệp vụ thật do PO quyết.
- **Q-DB-01A cần thêm PO xử lý X5** (Windows Scheduled Task ghi DB).

**Việc Claude làm song song (trong quyền, không qua Antigravity):**
- R3 (bảo toàn log).
- Khảo sát D5 (chỉ đọc).
- Truy vấn SQL chỉ đọc để xác minh giả định.
- Soạn RUNBOOK.

## 3. Mẫu chung cho mọi TASK

- **Baseline phải giữ:** `npm run test:offline` ≥ 35/35 · `npx tsc --noEmit` exit 0 · `python -m unittest discover -s tools/law_rag -p "test_*.py"` ≥ 32 · `python -m unittest discover -s tools/eval -p "test_*.py"` ≥ 8.
- **Tệp không bao giờ được sửa:** `.env`, `bao-cao/**`, `data/law_rag/raw/**`, `data/law_rag/chroma/**`, `.agent-workspace/evidence/**`, các tài liệu review và giải trình lịch sử, `sql/01`, `sql/03`, `sql/07`, `sql/10`, `sql/11`, `sql/12`. Riêng `sql/04` chỉ Q-SEC-03 được sửa.
- **Điều kiện dừng chung:**
  - Cần sửa tệp ngoài phạm vi.
  - Cần cài gói.
  - Test baseline giảm.
  - Bất kỳ thao tác DB nào chưa được duyệt.
  - Phát hiện dữ liệu cá nhân hoặc bí mật trong output.
  - 2 vòng sửa không đạt.
- **Bằng chứng chung:**
  - Diff (`git diff --stat` + diff đầy đủ).
  - Log trong `.agent-workspace/logs/dot2a_<task>_*.log`, gồm lệnh, thời điểm, exit code, dòng tổng kết nguyên văn.
  - Báo cáo theo mẫu `TASK_QUEUE.md`.
- **Người review:** Claude (review độc lập, có báo cáo `REVIEW_<task>.md` hoặc gộp theo luồng).
- **Phê duyệt (v2.1):**
  - Claude giao HANDOFF và nghiệm thu TASK.
  - SQL trên DB thử nghiệm: Claude phát hành **hồ sơ ủy quyền từng lượt** trong gói PO đã cấp.
  - Thay đổi DB thật: **PO**.
  - Riêng BACKUP `COPY_ONLY` theo runbook: Claude.
- **Cách giao Antigravity:** HANDOFF nằm trong `.agent-workspace/`. PO hoặc người vận hành dán khối "LỆNH GIAO" ở cuối HANDOFF vào Antigravity. Antigravity làm việc trên nhánh `dot2a/<task>`.

---

## 4. Chi tiết TASK

### 4.1. Q-TEST-04A · Gia cố SQL harness + kiểm thử offline · P0

| Trường | Nội dung |
|---|---|
| Mục tiêu | Loại bỏ lớp lỗi F1 trước khi harness được dùng lại; thêm chế độ diễn tập migration |
| Phạm vi | Mã harness + test offline. **Không chạy SQL live** |
| Tệp đọc | `tools/sql-test/q-db-02-harness.cjs`, `HANDOFF_DOT1B.md` §4–5, `REVIEW_DOT1B.md`, `REVIEW_Q-FIX-01B.md`, `GIAI_TRINH_F1.md`, `sql/07`, `sql/10`, `sql/11`, `sql/12` (chỉ đọc) |
| Tệp sửa | `tools/sql-test/q-db-02-harness.cjs`; tạo mới `tools/sql-test/harness-core.cjs`, `tools/sql-test/harness-approval.example.json`, `tools/test-sql-harness-safety.cjs`; `tools/run-offline-tests.cjs` (đăng ký suite); `package.json` (chỉ thêm script) |
| Tệp không sửa | Mục §3 + `src/**`, `public/**`, `tools/law_rag/**` |
| Thiết kế | `HANDOFF_Q-TEST-04.md` §5 |
| Tiên quyết | Không (Claude giao theo quyền v2.1) |
| Kiểm thử | 15 kiểm thử âm tính offline bằng sqlcmd giả/mock (HANDOFF §7) + kiểm thử dương tính offline + baseline |
| Nghiệm thu | HANDOFF §8 (phần A) |
| Điều kiện dừng | Mục §3; bất kỳ nhu cầu gọi `sqlcmd` thật |
| Rủi ro | Refactor làm đổi hành vi 15 kịch bản cũ. Giảm thiểu: giữ nguyên logic kịch bản, chỉ thay lớp hạ tầng; kiểm ở 04B |
| Phục hồi | Không có thao tác DB nên chỉ cần bỏ nhánh/commit |
| Bằng chứng | Diff; log offline; bảng 15 kiểm thử âm tính với kết quả |
| Người thực hiện / review | Antigravity / Claude |
| Phê duyệt | Claude giao (v2.1); không cần PO xác nhận lại |

### 4.2. Q-TEST-04B · Kiểm thử SQL live trên DB thử nghiệm · P0

| Trường | Nội dung |
|---|---|
| Mục tiêu | Chứng minh harness đã gia cố chạy đúng trên SQL Server thật, chỉ với DB **tạo mới** |
| Phạm vi | 15 kịch bản Q-DB-02 (hồi quy) + kịch bản mới: diễn tập `10 → 11 → 12` và `sql/07` trên DB tạo mới (HANDOFF §8 phần B). **Không** sao lưu, không RESTORE, không chạm `GocDanSinh` ngoài truy vấn đọc dấu vân tay |
| Tệp đọc / sửa | Không sửa mã (nếu cần sửa → dừng, quay về 04A) |
| Thiết kế | Hồ sơ ủy quyền lượt chạy do **Claude** phát hành (HANDOFF §5.2): server, danh sách DB cho phép, chế độ `fresh-db`, phạm vi script, hành động, thời hạn |
| Tiên quyết | 04A đạt review; hồ sơ lượt chạy hợp lệ (gói SQL-TEST của PO, §8.2) |
| Kiểm thử | 15 kịch bản + kịch bản mới; 1 lượt FAIL cố ý bằng kịch bản giả được bật qua cờ, để chứng minh cơ chế dừng **trên DB thử nghiệm** |
| Nghiệm thu | HANDOFF §8 phần B |
| Điều kiện dừng | Bất kỳ FAIL ngoài dự kiến → dừng, giữ DB thử nghiệm và log, báo PO (HANDOFF §6) |
| Rủi ro | Thao tác nhầm DB thật. Giảm thiểu: hàm bảo vệ + tệp phê duyệt + kiểm token không phân biệt hoa thường |
| Phục hồi | DB thử nghiệm còn sót sau FAIL: Claude kiểm toán, rồi phát hành hồ sơ dọn dẹp riêng; dọn qua `guardedDrop` |
| Bằng chứng | `sql-harness_<run_id>.log`; dấu vân tay BEFORE/AFTER; danh sách DB thử nghiệm còn lại (nếu có) |
| Người thực hiện / review | Antigravity (chạy) / Claude |
| Phê duyệt | Gói SQL-TEST của PO; Claude phát hành hồ sơ |

### 4.3. Q-DB-03 · Sao lưu, diễn tập phục hồi, diễn tập migration · P0

| Trường | Nội dung |
|---|---|
| Mục tiêu | (1) Có `.bak` đã chứng minh phục hồi được. (2) Bằng chứng `10 → 11 → 12` chạy đúng **trên bản sao dữ liệu thật**. (3) Đo trước hành vi của `sql/07` trên dữ liệu thật (dự kiến THROW 58902 vì 0 admin) |
| Phạm vi | Phân biệt rõ: **(a) DB tạo mới từ đầu** = phạm vi của 04B (chạy `01`/`03` lên DB rỗng). **(b) DB phục hồi từ `.bak` của DB thật** = phạm vi của Q-DB-03: **không** chạy lại `sql/01`, `sql/03` hay bất kỳ script nào mà đối tượng của nó đã tồn tại. Harness kiểm sự tồn tại và từ chối chạy |
| Tệp đọc | Runbook; `sql/07`, `10`, `11`, `12`, `02` (chỉ đọc) |
| Tệp sửa | Tạo `docs/RUNBOOK_SAO_LUU_MIGRATION.md` (Claude soạn khung, Antigravity hoàn thiện theo mã thật); log |
| Thiết kế | 0. Kiểm soát ghi (Master Plan F.4): 0 phiên khác trên DB; backend tắt; tránh cửa sổ tác vụ X5.<br>1. **Claude** chạy BACKUP (`COPY_ONLY`, `CHECKSUM`, `INIT`) theo runbook, giữa hai lần chụp chữ ký (phải bằng nhau) → `RESTORE VERIFYONLY` → ghi đường dẫn, kích thước, SHA-256.<br>2. Harness chế độ `restore-rehearsal`: kiểm SHA-256 → `RESTORE FILELISTONLY` → `RESTORE … WITH MOVE` sang `GocDanSinh_RestoreTest_<run_id8>`, tệp MDF/LDF mới (từ chối nếu trùng `physical_name` của DB khác) → gắn 2 thuộc tính harness → so dấu vân tay + **chữ ký dữ liệu** (Master Plan F.5) với DB thật.<br>3. Chạy `10 → 11 → 12` (đã đổi tên DB) → `sql/02` (chỉ đọc) → so chữ ký: bảng cũ không đổi; chỉ thêm đúng đối tượng mới.<br>4. Kịch bản `07` (X1, PO đã chấp thuận diễn tập): chạy trên bản phục hồi → kỳ vọng THROW 58902, 0 thay đổi. Tạo admin **tổng hợp** chỉ trong DB thử nghiệm → `07` → 22 dòng draft → chạy lần 2 → không trùng.<br>4b. **Tiêm lỗi giữa `sql/11`** (trên một bản phục hồi khác) → ghi trạng thái từng phần → diễn tập 2 phương án lùi (chạy tiếp phần còn lại / RESTORE).<br>5. Dọn DB thử nghiệm qua hàm bảo vệ (chỉ khi mọi bước PASS) |
| Tiên quyết | 04B đạt review; hồ sơ lượt chạy do Claude phát hành; runbook BACKUP đã kiểm; đủ dung lượng theo F.4 (FILELISTONLY + log + 20%, tối thiểu 1 GB) |
| Kiểm thử | Dấu vân tay + chữ ký dữ liệu trước/sau trên bản phục hồi; `sql/02`; ràng buộc 8 trạng thái; idempotent `12`; kịch bản `07` |
| Nghiệm thu | `.bak` phục hồi được, chữ ký khớp DB thật. Diễn tập PASS, 0 lỗi, dữ liệu cũ không đổi. DB thật không đổi (dấu vân tay + chữ ký trước/sau lượt chạy). Số bảng/FK sau diễn tập được ghi lại làm kỳ vọng cho Q-DB-01A |
| Điều kiện dừng | SHA-256 lệch; VERIFYONLY lỗi; đường dẫn MDF/LDF trùng; thiếu dung lượng; chữ ký bản phục hồi ≠ DB thật; bất kỳ lỗi SQL nào |
| Rủi ro | Ghi đè tệp DB thật khi RESTORE (chặn bằng kiểm `sys.master_files`); đầy ổ đĩa; `.bak` chứa dữ liệu cá nhân |
| Phục hồi | DB thật không bị ghi trong bước này. DB thử nghiệm lỗi được giữ lại chờ PO |
| Bằng chứng | Runbook; log; SHA-256 `.bak` (**không commit `.bak`**); bảng chữ ký (chỉ hash và số dòng) |
| Người thực hiện / review | Claude (BACKUP, runbook) + Antigravity (harness) / Claude kiểm toán; việc Claude tự làm (BACKUP) được kiểm chéo bằng log VERIFYONLY + chữ ký |
| Phê duyệt | Claude: BACKUP `COPY_ONLY` theo runbook + hồ sơ SQL-TEST từng lượt (gói §8.5 của PO) |

### 4.4. Q-DB-01A · Migration schema DB thật (`10 → 11 → 12`) · P0

| Trường | Nội dung |
|---|---|
| Mục tiêu | DB thật đủ schema theo `sql/` (không gồm dữ liệu mẫu `07`) |
| Phạm vi | `sql/10`, `sql/11`, `sql/12` trên `GocDanSinh`, đúng thứ tự đã diễn tập |
| Tệp sửa | Không sửa tệp. Log |
| Thiết kế | Chữ ký dữ liệu + dấu vân tay **trước** → `10` → `11` → `12` → `sql/02` → chữ ký + dấu vân tay **sau**. **Không** chạy `sql/04`, `sql/07` |
| Tiên quyết | Q-DB-03 đạt review; **X5 đã được PO xử lý**; `.bak` mới (chữ ký khớp DB thật ngay trước migration) đã VERIFYONLY; kiểm soát ghi; **PO chấp thuận phương án cụ thể** |
| Kiểm thử | Như Q-DB-03 bước 3, trên DB thật |
| Nghiệm thu | Số bảng/FK = kết quả diễn tập. Chữ ký bảng cũ không đổi. `CK_assistant_feedback_status` có 8 giá trị, enabled, trusted. `sql/02` không lỗi |
| Điều kiện dừng | Bất kỳ lỗi → **dừng, không chạy script tiếp theo**, ghi trạng thái từng phần, báo PO |
| Rủi ro | Lỗi giữa chừng. Các script có `XACT_ABORT`/transaction |
| Phục hồi | RESTORE đè lên `GocDanSinh` **chỉ khi PO duyệt riêng tại thời điểm đó** (đã diễn tập ở Q-DB-03) |
| Bằng chứng | Log; bảng chữ ký trước/sau |
| Người thực hiện / review | PO (chạy hoặc giám sát) / Claude |
| Phê duyệt | **PO** |

### 4.5. Q-DB-04 · Đối chiếu schema, FK, ràng buộc, ERD · P0 (điều kiện M1)

| Trường | Nội dung |
|---|---|
| Mục tiêu | Một bộ số duy nhất cho mã, tài liệu, báo cáo (C1, C15, K2) |
| Phạm vi | Test tĩnh + README; ERD sinh từ DB sau migration |
| Tệp đọc | `tools/integration-check.cjs`, `README.md` §2.1, `docs/README_BAT_DAU.md`, log Q-DB-01A |
| Tệp sửa | `tools/integration-check.cjs` (giữ khẳng định 52/116 cho `sql/01`; thêm kiểm 60 tên bảng duy nhất trên toàn `sql/`); `README.md`, `docs/README_BAT_DAU.md` (thứ tự `10 → 11 → 12`, sau đó `07` khi có admin; số đo thật); tạo `docs/ERD.md` |
| Tệp không sửa | `sql/**` |
| Thiết kế | Lấy số đo từ log Q-DB-01A, không đoán. ERD dạng Mermaid theo 6 nhóm bảng |
| Tiên quyết | Q-DB-01A |
| Kiểm thử | `test:integration-static` PASS; baseline |
| Nghiệm thu | README, ERD và test cùng con số; đặc tả do nhóm sửa theo |
| Điều kiện dừng | Số đo mâu thuẫn với log |
| Rủi ro / phục hồi | Thấp / bỏ commit |
| Bằng chứng | Diff + log |
| Người / review | Antigravity (+ nhóm sửa đặc tả) / Claude |
| Phê duyệt | Claude giao + nghiệm thu |

### 4.6. Q-SEC-03 · Bỏ email cá nhân trong `sql/04` · P1

| Trường | Nội dung |
|---|---|
| Mục tiêu | P-01: script cấp quyền không chứa dữ liệu cá nhân |
| Phạm vi | `sql/04` + 1 kiểm tra tĩnh |
| Tệp đọc | `sql/04`, `sql/05`, `tools/accounts/*` |
| Tệp sửa | `sql/04_Phan_Quyen_Quan_Tri.sql` (đặt `@Email = N''`; cơ chế THROW 58201 khi trống đã có); `tools/static-check.cjs` (khẳng định `sql/04` không chứa mẫu `@[a-z0-9.-]+\.[a-z]{2,}` trong giá trị gán) |
| Tệp không sửa | Mọi `sql/` khác |
| Thiết kế | Người chạy tự điền email tại máy, không commit. README nhắc quy trình |
| Tiên quyết | — |
| Kiểm thử | `static-check` PASS; script không chạy được khi chưa điền (đọc mã) |
| Nghiệm thu | 0 email trong `sql/04` ở HEAD; baseline |
| Điều kiện dừng | Mục §3 |
| Rủi ro | Email cũ vẫn còn trong lịch sử Git (repo Private; không viết lại lịch sử) |
| Phục hồi | Bỏ commit |
| Bằng chứng | Diff (**không** in email cũ trong báo cáo) |
| Người / review | Antigravity / Claude |
| Phê duyệt | Claude giao + nghiệm thu |

### 4.7. Q-BE-04 · Tách `INSUFFICIENT_EVIDENCE` · P1

| Trường | Nội dung |
|---|---|
| Mục tiêu | D4-a; CSV 3.5, 5.4, 5.18 |
| Phạm vi | Assistant + nhãn giao diện + tài liệu ánh xạ |
| Tệp đọc | `src/assistant/assistant.service.ts`, `assistant.logic.ts`, `public/js/gds-chat.js`, `tools/test-assistant.cjs`, `tools/test-assistant-ai-mock.cjs`, `src/feedback/feedback.logic.ts` (chỉ đọc) |
| Tệp sửa | `assistant.service.ts`, `assistant.logic.ts`, `public/js/gds-chat.js`, `tools/test-assistant.cjs`, `tools/test-assistant-ai-mock.cjs`; tạo `docs/TRANG_THAI_TRA_LOI.md` |
| Tệp không sửa | `src/feedback/**` (đã nhận 8 trạng thái), `sql/**`, `data/eval100/run_eval.cjs` (thuộc Q-EVAL-02) |
| Thiết kế | Không có evidence đã xác minh (công khai) → `INSUFFICIENT_EVIDENCE`. Có evidence nhưng không sinh hoặc mô hình tắt → `RETRIEVAL_ONLY`. Bảng ánh xạ 7 mã → 4 trạng thái bài báo + "lỗi hệ thống" |
| Tiên quyết | D4 ✅ |
| Kiểm thử | Mỗi trạng thái ≥ 1 ca; ca cũ khẳng định `RETRIEVAL_ONLY` được cập nhật **có chủ đích** (liệt kê trong báo cáo) |
| Nghiệm thu | Baseline + ca mới PASS; tài liệu ánh xạ khớp mã |
| Điều kiện dừng | Cần sửa `feedback` hoặc SQL |
| Rủi ro | Đổi hành vi API người dùng thấy được; giao diện thiếu nhãn |
| Phục hồi | Bỏ commit |
| Bằng chứng | Diff; log; danh sách ca test thay đổi |
| Người / review | Antigravity / Claude |
| Phê duyệt | Claude giao + nghiệm thu |

### 4.8. Q-BE-05 · Kiểm soát trích dẫn hợp lệ · P1

| Trường | Nội dung |
|---|---|
| Mục tiêu | Mọi citation dùng làm căn cứ thỏa **6 điều kiện** (Master Plan G.2); tách `references[]` tham khảo |
| Phạm vi | Assistant (sau khi Q-BE-04 đã merge) |
| Tệp đọc | Như Q-BE-04 + `src/search/search.logic.ts` (`PUBLIC_VISIBILITY`), `src/procedures/procedures.queries.ts` |
| Tệp sửa | `assistant.logic.ts` (`parseModelAnswer`), `assistant.service.ts`, `tools/test-assistant-ai-mock.cjs`, `public/js/gds-chat.js` (hiển thị `references[]` có nhãn "tham khảo") |
| Tệp không sửa | `src/search/**`, `sql/**` |
| Thiết kế | Tập evidence của lượt truy xuất mang `version_id`. Kiểm lại trong SQL (published, hiệu lực, chưa withdraw) tại thời điểm trả lời. Citation ngoài tập hoặc không thỏa thì bị loại. Không còn citation hợp lệ → không `AI_GENERATED`. Xóa biến chết `usedEvidence` |
| Tiên quyết | Q-BE-04 đã merge |
| Kiểm thử | Mock: 6 ca, mỗi ca vi phạm 1 điều kiện → citation bị loại. Ca chỉ trích catalog → không `AI_GENERATED`. Ca hợp lệ → `AI_GENERATED` |
| Nghiệm thu | Baseline + 8 ca mới PASS |
| Điều kiện dừng | Cần thay đổi schema hoặc stored procedure |
| Rủi ro | Giảm số câu `AI_GENERATED` (hành vi đúng); thêm một truy vấn SQL mỗi câu trả lời (đo ở Q-TEST-06) |
| Phục hồi | Bỏ commit |
| Bằng chứng | Diff; log; bảng 6 điều kiện ↔ ca test |
| Người / review | Antigravity / Claude |
| Phê duyệt | Claude giao + nghiệm thu |

### 4.9. Q-DATA-05 · Danh sách tên miền và robots.txt · P2

| Trường | Nội dung |
|---|---|
| Mục tiêu | CSV 4.25: một nguồn danh sách tên miền; tôn trọng robots.txt |
| Phạm vi | `pipeline.py` (`ALLOWED`, `host_ok`, `collect`) + test. Đồng bộ các danh sách JS **chỉ đọc**; ghi khác biệt vào báo cáo; sửa JS để TASK sau |
| Tệp đọc | `tools/law_rag/pipeline.py`, `tools/source/collect-sources.cjs`, `tools/source/official-public-library.cjs`, `tools/catalog/sync-official.cjs`, `tools/bulk/stage-all-existing.cjs` |
| Tệp sửa | `tools/law_rag/pipeline.py`; tạo `tools/law_rag/allowed_domains.json`, `tools/law_rag/test_pipeline_domains.py` |
| Tệp không sửa | `tools/source/**`, `tools/catalog/**`, `tools/bulk/**` (ghi khác biệt, không sửa) |
| Thiết kế | Đọc danh sách từ JSON. `host_ok` giữ quy tắc https + khớp chính xác hoặc subdomain + cấm user:pass. Kiểm robots bằng `urllib.robotparser` (thư viện chuẩn), có cache; **test dùng fixture, không gọi mạng** |
| Tiên quyết | — |
| Kiểm thử | URL `https://congbao.chinhphu.vn.evil.example`, `http://`, `user:pass@` → bị từ chối; tên miền mới hợp lệ → chấp nhận; đường dẫn bị robots chặn → bỏ qua |
| Nghiệm thu | Baseline + test mới PASS; báo cáo bảng khác biệt giữa các danh sách |
| Điều kiện dừng | Cần mạng trong test; cần gói mới |
| Rủi ro / phục hồi | Thấp / bỏ commit |
| Bằng chứng | Diff; log |
| Người / review | Antigravity / Claude |
| Phê duyệt | Claude giao + nghiệm thu |

### 4.10. Q-DATA-02 · Chuẩn hóa và kiểm tra metadata · P1

| Trường | Nội dung |
|---|---|
| Mục tiêu | CSV 4.5, 4.19, 4.26: trường bắt buộc + script kiểm |
| Phạm vi | Bản ghi **tài liệu** trong `pipeline.py` (collect, import-local) + script kiểm |
| Tệp đọc | `pipeline.py`, `data/law_rag/processed/documents.jsonl` (chỉ đọc), `test_import_local.py` |
| Tệp sửa | `tools/law_rag/pipeline.py`; tạo `tools/law_rag/check_metadata.py`, `tools/law_rag/test_metadata.py` |
| Tệp không sửa | `data/law_rag/**` (không ghi dữ liệu thật; không chạy `process`/`index` trên dữ liệu thật) |
| Thiết kế | Thêm `doc_number`, `doc_type`, `issuer`, `effective_from`, `effective_to`, `status`, `superseded_by`, `province`, `source_url`, `accessed_at`, `content_sha256`. `check_metadata.py` báo từng tài liệu và từng trường thiếu; exit ≠ 0 khi còn thiếu; chế độ chỉ đọc |
| Tiên quyết | Q-DATA-05 đã merge (cùng tệp) |
| Kiểm thử | Dữ liệu giả: đủ/thiếu từng trường; `import-local` với tệp thử tạo bản ghi đủ trường |
| Nghiệm thu | Baseline + test PASS; chạy `check_metadata.py` (chỉ đọc) trên `documents.jsonl` thật → báo đúng 9/9 thiếu (kỳ vọng hiện tại) |
| Điều kiện dừng | Cần ghi `data/` |
| Rủi ro / phục hồi | Thấp / bỏ commit |
| Bằng chứng | Diff; log; output script |
| Người / review | Antigravity / Claude |
| Phê duyệt | Claude giao + nghiệm thu |

### 4.11. Q-RAG-04 · Chia đoạn theo Điều/Khoản + `is_form` · P1

| Trường | Nội dung |
|---|---|
| Mục tiêu | CSV 4.34, 4.43 |
| Phạm vi | `chunk_text`/`process` trong `pipeline.py` + test |
| Tệp đọc | `pipeline.py` (`chunk_text` dòng 85, `process` dòng 237), `test_search.py` |
| Tệp sửa | `tools/law_rag/pipeline.py`; tạo `tools/law_rag/test_chunking.py` |
| Tệp không sửa | `data/law_rag/**`; không chạy `process`/`index` trên dữ liệu thật |
| Thiết kế | Nhận diện `Điều N`, khoản (`1.`), điểm (`a)`). Mỗi đoạn mang `dieu`, `khoan`, `diem`, `is_form` và metadata tài liệu (từ Q-DATA-02). Đoạn không vượt ranh giới Điều. `is_form` dựa trên tỷ lệ dòng chấm/trống và từ khóa mẫu biểu (ngưỡng ghi trong mã, đánh giá sau trên 30 đoạn thật **ở chế độ chỉ đọc**) |
| Tiên quyết | Q-DATA-02 đã merge |
| Kiểm thử | Văn bản giả nhiều Điều/Khoản/điểm; mẫu biểu giả; ranh giới |
| Nghiệm thu | Baseline + test PASS; báo cáo 30 đoạn thật (chỉ đọc, không ghi `chunks.jsonl`) với `dieu/khoan/is_form` dự kiến |
| Điều kiện dừng | Cần ghi `data/` hoặc dựng lại chỉ mục |
| Rủi ro | Định dạng PDF lệch làm nhận diện sai: đo trên mẫu thật, ghi sai số |
| Phục hồi | Bỏ commit |
| Bằng chứng | Diff; log; bảng 30 đoạn |
| Người / review | Antigravity / Claude |
| Phê duyệt | Claude giao + nghiệm thu |

### 4.12. Q-FE-01 · Gỡ email cá nhân (P-02) và điều hướng trang góp ý chung (D7) · P1

| Trường | Nội dung |
|---|---|
| Mục tiêu | P-02: không hiển thị email cá nhân trên trang công khai. D7-b: gỡ điều hướng tới `phan-hoi.html`, thay bằng trang thông báo phù hợp |
| Phạm vi | `public/*.html` có email hoặc liên kết `phan-hoi.html`; `public/phan-hoi.html` |
| Tệp đọc | `public/index.html`, `bieu-mau-bao-cao.html`, `canh-bao-lua-dao.html`, `phap-luat-quyen-loi.html`, `thu-tuc-hanh-chinh.html`, `phan-hoi.html`, `tools/verify-frontend*` |
| Tệp sửa | Các trang trên; thêm ca vào test frontend **đã có** (không sửa `run-offline-tests.cjs`) |
| Tệp không sửa | `src/feedback/**`, `/api/assistant/feedback`, `tools/static-check.cjs` (Q-SEC-03 đang giữ) |
| Thiết kế | Bỏ khối/liên kết `mailto:` chứa email cá nhân. **Không** tự đặt email mới (chờ PO). Chỗ cần liên hệ ghi "kênh liên hệ chính thức sẽ được cập nhật". `phan-hoi.html` thành trang thông báo, giữ phản hồi câu trả lời ở trang trợ lý |
| Tiên quyết | — |
| Kiểm thử | Test: 0 địa chỉ email cá nhân trong `public/**`; 0 liên kết điều hướng tới `phan-hoi.html`; phản hồi trợ lý vẫn hoạt động (test có sẵn) |
| Nghiệm thu | Baseline + test PASS. Báo cáo **không** in email cũ |
| Điều kiện dừng | Cần sửa backend |
| Rủi ro / phục hồi | Thấp / bỏ commit |
| Bằng chứng | Diff; log |
| Người / review | Antigravity / Claude |
| Phê duyệt | Claude giao + nghiệm thu (PO đã chấp thuận định hướng P-02) |

---

## 5. Điều kiện nghiệm thu Đợt 2A và chuyển sang 2B (đồng bộ Master Plan v2.1 E.1, E.5)

**Bắt buộc (M1 + điều kiện cho 2B):**
1. Q-TEST-04A, Q-TEST-04B, Q-DB-03 đạt nghiệm thu của Claude.
2. **Q-DB-01A** đã chạy trên DB thật sau khi PO chấp thuận; chữ ký dữ liệu trước/sau khớp.
3. **Q-DB-04** đạt nghiệm thu: test, README, ERD thống nhất số đo (thuộc **M1**).
4. Q-SEC-03 merge (điều kiện cho Q-DATA-06A).
5. Baseline giữ hoặc tăng.

**Không chặn chuyển đợt:** Q-BE-04/05, Q-DATA-05/02, Q-RAG-04, Q-FE-01.
- Q-DATA-02 và Q-RAG-04 phải xong trước Q-RAG-05 (Đợt 3).
- Q-BE-04/05 phải xong trước Q-LLM-01.

**Khi L1 bị chặn** (chờ PO về X5 hoặc phương án Q-DB-01A): L2, L3, L4 vẫn tiếp tục.

## 6. Quyết định còn cần PO

| # | Nội dung | Chặn |
|---|---|---|
| 1 | X5: 2 Windows Scheduled Task ghi DB | Q-DB-01A |
| 2 | Chấp thuận phương án Q-DB-01A (Claude trình sau Q-DB-03) | Q-DB-01A |
| 3 | K7: login SQL riêng cho harness (khuyến nghị, không chặn) | — |
