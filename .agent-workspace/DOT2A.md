# DOT2A — Kế hoạch và bàn giao Đợt 2A

Kế hoạch Đợt 2A và HANDOFF Q-TEST-04 (04A đang chờ nghiệm thu). Giữ nguyên nội dung.

## Mục lục

1. [Phần 1. PLAN_DOT2A — An toàn database và chuẩn hóa kỹ thuật](#phần-1-plan_dot2a--an-toàn-database-và-chuẩn-hóa-kỹ-thuật)
2. [Phần 2. HANDOFF Q-TEST-04 — Gia cố SQL harness (04A) và kiểm thử live (04B)](#phần-2-handoff-q-test-04--gia-cố-sql-harness-04a-và-kiểm-thử-live-04b)

---
## Phần 1. PLAN_DOT2A — An toàn database và chuẩn hóa kỹ thuật

> Trước đây là tệp `PLAN_DOT2A.md`.


- **Người lập:** Claude Code · 16/12/2026 (v2.1) · baseline lịch sử `b234d96`.
- **Trạng thái:** **ĐANG TRIỂN KHAI theo cơ chế quản trị v2.1.** Trạng thái từng TASK theo dõi ở `DIEU_PHOI.md › TASK_QUEUE`; tài liệu này không tự chứng minh TASK nào đã xong.
- **Căn cứ:** Master Plan v2.1 (D.1, E, F, G); `DIEU_PHOI.md › TECHNICAL_DECISIONS` §0 (phân quyền), D3, X1–X5.

### 1. Mục tiêu đợt

1. Bảo đảm an toàn database. Đích đến là DB thật có đủ schema (`sql/10 → 11 → 12`), với bằng chứng toàn vẹn dữ liệu và kế hoạch lùi đã diễn tập.
2. Chuẩn hóa các thành phần kỹ thuật không cần DB: trạng thái trả lời, trích dẫn, pipeline dữ liệu, script cấp quyền.
3. Chuẩn bị điều kiện cho quy trình dữ liệu ở Đợt 2B: tài khoản 3 vai trò, nạp tài liệu, duyệt.

### 2. Danh sách TASK và luồng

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

### 3. Mẫu chung cho mọi TASK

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
  - Báo cáo theo mẫu `DIEU_PHOI.md › TASK_QUEUE`.
- **Người review:** Claude (review độc lập, có báo cáo `REVIEW_<task>.md` hoặc gộp theo luồng).
- **Phê duyệt (v2.1):**
  - Claude giao HANDOFF và nghiệm thu TASK.
  - SQL trên DB thử nghiệm: Claude phát hành **hồ sơ ủy quyền từng lượt** trong gói PO đã cấp.
  - Thay đổi DB thật: **PO**.
  - Riêng BACKUP `COPY_ONLY` theo runbook: Claude.
- **Cách giao Antigravity:** HANDOFF nằm trong `.agent-workspace/`. PO hoặc người vận hành dán khối "LỆNH GIAO" ở cuối HANDOFF vào Antigravity. Antigravity làm việc trên nhánh `dot2a/<task>`.

---

### 4. Chi tiết TASK

#### 4.1. Q-TEST-04A · Gia cố SQL harness + kiểm thử offline · P0

| Trường | Nội dung |
|---|---|
| Mục tiêu | Loại bỏ lớp lỗi F1 trước khi harness được dùng lại; thêm chế độ diễn tập migration |
| Phạm vi | Mã harness + test offline. **Không chạy SQL live** |
| Tệp đọc | `tools/sql-test/q-db-02-harness.cjs`, `LICH_SU_DA_NGHIEM_THU.md › HANDOFF_DOT1B` §4–5, `LICH_SU_DA_NGHIEM_THU.md › REVIEW_DOT1B`, `LICH_SU_DA_NGHIEM_THU.md › REVIEW_Q-FIX-01B`, `LICH_SU_DA_NGHIEM_THU.md › GIAI_TRINH_F1`, `sql/07`, `sql/10`, `sql/11`, `sql/12` (chỉ đọc) |
| Tệp sửa | `tools/sql-test/q-db-02-harness.cjs`; tạo mới `tools/sql-test/harness-core.cjs`, `tools/sql-test/harness-approval.example.json`, `tools/test-sql-harness-safety.cjs`; `tools/run-offline-tests.cjs` (đăng ký suite); `package.json` (chỉ thêm script) |
| Tệp không sửa | Mục §3 + `src/**`, `public/**`, `tools/law_rag/**` |
| Thiết kế | `DOT2A.md › HANDOFF_Q-TEST-04` §5 |
| Tiên quyết | Không (Claude giao theo quyền v2.1) |
| Kiểm thử | 15 kiểm thử âm tính offline bằng sqlcmd giả/mock (HANDOFF §7) + kiểm thử dương tính offline + baseline |
| Nghiệm thu | HANDOFF §8 (phần A) |
| Điều kiện dừng | Mục §3; bất kỳ nhu cầu gọi `sqlcmd` thật |
| Rủi ro | Refactor làm đổi hành vi 15 kịch bản cũ. Giảm thiểu: giữ nguyên logic kịch bản, chỉ thay lớp hạ tầng; kiểm ở 04B |
| Phục hồi | Không có thao tác DB nên chỉ cần bỏ nhánh/commit |
| Bằng chứng | Diff; log offline; bảng 15 kiểm thử âm tính với kết quả |
| Người thực hiện / review | Antigravity / Claude |
| Phê duyệt | Claude giao (v2.1); không cần PO xác nhận lại |

#### 4.2. Q-TEST-04B · Kiểm thử SQL live trên DB thử nghiệm · P0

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

#### 4.3. Q-DB-03 · Sao lưu, diễn tập phục hồi, diễn tập migration · P0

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

#### 4.4. Q-DB-01A · Migration schema DB thật (`10 → 11 → 12`) · P0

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

#### 4.5. Q-DB-04 · Đối chiếu schema, FK, ràng buộc, ERD · P0 (điều kiện M1)

| Trường | Nội dung |
|---|---|
| Mục tiêu | Một bộ số duy nhất cho mã, tài liệu, báo cáo (C1, C15, K2) |
| Phạm vi | Test tĩnh + README; ERD sinh từ DB sau migration |
| Tệp đọc | `tools/integration-check.cjs`, `README.md` §2.1, `docs/HUONG_DAN_CAI_DAT_VA_CHAY.md › README_BAT_DAU`, log Q-DB-01A |
| Tệp sửa | `tools/integration-check.cjs` (giữ khẳng định 52/116 cho `sql/01`; thêm kiểm 60 tên bảng duy nhất trên toàn `sql/`); `README.md`, `docs/HUONG_DAN_CAI_DAT_VA_CHAY.md › README_BAT_DAU` (thứ tự `10 → 11 → 12`, sau đó `07` khi có admin; số đo thật); tạo `docs/ERD.md` |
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

#### 4.6. Q-SEC-03 · Bỏ email cá nhân trong `sql/04` · P1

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

#### 4.7. Q-BE-04 · Tách `INSUFFICIENT_EVIDENCE` · P1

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

#### 4.8. Q-BE-05 · Kiểm soát trích dẫn hợp lệ · P1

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

#### 4.9. Q-DATA-05 · Danh sách tên miền và robots.txt · P2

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

#### 4.10. Q-DATA-02 · Chuẩn hóa và kiểm tra metadata · P1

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

#### 4.11. Q-RAG-04 · Chia đoạn theo Điều/Khoản + `is_form` · P1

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

#### 4.12. Q-FE-01 · Gỡ email cá nhân (P-02) và điều hướng trang góp ý chung (D7) · P1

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

### 5. Điều kiện nghiệm thu Đợt 2A và chuyển sang 2B (đồng bộ Master Plan v2.1 E.1, E.5)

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

### 6. Quyết định còn cần PO

| # | Nội dung | Chặn |
|---|---|---|
| 1 | X5: 2 Windows Scheduled Task ghi DB | Q-DB-01A |
| 2 | Chấp thuận phương án Q-DB-01A (Claude trình sau Q-DB-03) | Q-DB-01A |
| 3 | K7: login SQL riêng cho harness (khuyến nghị, không chặn) | — |

---

## Phần 2. HANDOFF Q-TEST-04 — Gia cố SQL harness (04A) và kiểm thử live (04B)

> Trước đây là tệp `HANDOFF_Q-TEST-04.md`.


- **Người lập:** Claude Code (Technical Lead) · 16/12/2026 · **v2.1** · baseline lịch sử `b234d96`.
- **Trạng thái:**
  - **Q-TEST-04A: ĐÃ GIAO** (Claude giao theo quyền v2.1, ngày 16/12/2026). Khối "LỆNH GIAO" ở §11 dùng để dán vào Antigravity.
  - **Q-TEST-04B:** chỉ bắt đầu sau khi Claude nghiệm thu 04A và phát hành hồ sơ ủy quyền lượt chạy (§5.2), trong gói SQL-TEST PO đã cấp.
- **Căn cứ:** `DOT2A.md › PLAN_DOT2A` §4.1–4.2; `LICH_SU_DA_NGHIEM_THU.md › REVIEW_DOT1B` (F1); `LICH_SU_DA_NGHIEM_THU.md › REVIEW_Q-FIX-01B`; `LICH_SU_DA_NGHIEM_THU.md › GIAI_TRINH_F1`; Master Plan F.3–F.5, I.2 (R4, M3, M5).

---

### 1. Bối cảnh: vì sao cần gia cố

Harness hiện tại là `tools/sql-test/q-db-02-harness.cjs`, 581 dòng, đã PASS 15/15 trên DB thử nghiệm. Các điểm yếu đã được xác định:

| Mã | Điểm yếu | Vị trí hiện tại |
|---|---|---|
| **F1** | Lần chạy A FAIL, nhưng ở lần chạy sau DB thử nghiệm và bằng chứng không được giữ đúng quy trình; không có log riêng cho mỗi lần chạy | `log()` chỉ ghi console (dòng 56); `main().catch` chỉ in lỗi |
| **R4** | Cần gia cố tổng thể trước lần dùng tiếp theo | — |
| **M3** | Lỗi SQL không ghi `err.number`/mã lỗi SQL Server; chỉ có chuỗi stdout/stderr | `runSqlcmd` (dòng 60–73); `runFeedbackServiceSuite` catch |
| **M5** | `SET SINGLE_USER WITH ROLLBACK IMMEDIATE` ngắt mọi kết nối mà không ghi lý do | `safeDropTestDb` (dòng 152–155) |
| G-a | Dấu vân tay AFTER chỉ chạy khi mọi kịch bản PASS (không nằm trong `finally`) | dòng 571–574 |
| G-b | Dấu vân tay chỉ đo cấu trúc (số bảng, FK, `max(modify_date)`), không chứng minh dữ liệu không đổi | `getRealDbFingerprint` (dòng 90–99) |
| G-c | Không kiểm tên server; luôn `-S localhost` | dòng 61 |
| G-d | Kiểm token phân biệt hoa thường (`\bGocDanSinh\b`); không bắt `[gocdansinh]`, `GOCDANSINH.dbo`… | `writeTransformedSql` (dòng 168–181) |
| G-e | Hàm DROP so tên với hằng số; không có danh sách cho phép, không có phê duyệt | `safeDropTestDb` |
| G-f | Không xử lý SIGINT/SIGTERM | — |
| G-g | Không có chế độ DB phục hồi từ `.bak` | — |

---

### 2. Phạm vi

| | Q-TEST-04A | Q-TEST-04B |
|---|---|---|
| Làm | Sửa mã harness; tạo lõi an toàn; 15 kiểm thử âm tính + kiểm thử dương tính **offline** | Chạy harness đã gia cố trên SQL Server, chế độ `fresh-db` |
| Được gọi `sqlcmd` thật | **KHÔNG** | Có, trong phạm vi tệp phê duyệt |
| Chạm DB thật `GocDanSinh` | Không | Chỉ truy vấn **đọc** dấu vân tay và chữ ký dữ liệu |
| BACKUP / RESTORE | Không | Không (thuộc Q-DB-03) |
| Phê duyệt | Claude giao + nghiệm thu | Gói SQL-TEST của PO; Claude phát hành **hồ sơ từng lượt** |

---

### 3. Tệp

**Đọc:**
- `tools/sql-test/q-db-02-harness.cjs`
- `tools/run-offline-tests.cjs`
- `package.json`
- `sql/01`, `sql/03`, `sql/07`, `sql/10`, `sql/11`, `sql/12` (chỉ đọc)
- `LICH_SU_DA_NGHIEM_THU.md › REVIEW_DOT1B`, `LICH_SU_DA_NGHIEM_THU.md › GIAI_TRINH_F1`

**Được sửa hoặc tạo (04A):**

| Tệp | Nội dung |
|---|---|
| `tools/sql-test/harness-core.cjs` (mới) | Lõi an toàn: phê duyệt, kiểm server, `guardedDrop`, log, dấu vân tay, chữ ký, kiểm token, xử lý tín hiệu. **Tiêm phụ thuộc** `sqlRunner` để test offline |
| `tools/sql-test/q-db-02-harness.cjs` | Dùng lõi mới. **Giữ nguyên logic 15 kịch bản** (chỉ thay lời gọi hạ tầng) |
| `tools/sql-test/harness-approval.example.json` (mới) | Mẫu hồ sơ ủy quyền, giá trị giả |
| `tools/test-sql-harness-safety.cjs` (mới) | Kiểm thử offline (§7) |
| `tools/run-offline-tests.cjs` | Đăng ký suite mới (36 suite) |
| `package.json` | Thêm script `test:sql-harness-safety`; **không** đổi script có sẵn |
| `.gitignore` | Chỉ thêm `tools/sql-test/approvals/` (hồ sơ thật do Claude phát hành, không commit vì chứa tên máy) |

**Không được sửa:**
- `sql/**`, `src/**`, `public/**`, `tools/law_rag/**`, `bao-cao/**`, `.env`.
- `.agent-workspace/evidence/**` và mọi tài liệu review hay giải trình lịch sử.

---

### 4. Hai chế độ chạy

| Chế độ | Mục đích | Nguồn DB thử nghiệm | Script được chạy | Thuộc TASK |
|---|---|---|---|---|
| `fresh-db` | Hồi quy 15 kịch bản + diễn tập trên DB rỗng | `CREATE DATABASE` mới | `01`, `03` (cũ/mới), `10`, `11`, `12`, `07` (kịch bản riêng) | 04B |
| `restore-rehearsal` | Diễn tập migration trên bản sao dữ liệu thật | `RESTORE … WITH MOVE` từ `.bak` do Claude tạo theo runbook (Q-DB-03) | **Chỉ** `10`, `11`, `12`, `02`, `07` (kịch bản). **Cấm** `01`, `03` và mọi script có đối tượng đã tồn tại | Q-DB-03 (mã viết ở 04A, kiểm offline; chạy live ở Q-DB-03) |

**Kiểm tra cấm chạy lại trong `restore-rehearsal`:** trước mỗi script, harness đối chiếu danh sách tên bảng mà script `CREATE` với `sys.tables` của DB phục hồi. Gặp script thuộc danh sách cấm (`01`, `03`) → ABORT trước khi gọi `sqlcmd`.

**Ghi chú:** `sql/11` tự xử lý `IF OBJECT_ID … IS NULL` cho 2 bảng trùng với `03`. Phải ghi lại hành vi này trong log khi chạy, không giả định trước.

---

### 5. Thiết kế an toàn

#### 5.1. Định danh mỗi lần chạy

- `run_id = randomUUID()`; `run_id8` = 8 ký tự đầu.
- Tên DB thử nghiệm: `GocDanSinh_HarnessTest_<run_id8>` (fresh) hoặc `GocDanSinh_RestoreTest_<run_id8>` (restore). Mỗi lần chạy một tên mới, nên không bao giờ dùng lại DB cũ.

#### 5.2. Hồ sơ ủy quyền kỹ thuật cho từng lượt chạy (Claude phát hành; không commit)

- **Vị trí:** `tools/sql-test/approvals/<run_id>.json` (thư mục bị gitignore). Harness đọc qua `--approval <đường dẫn>`. Thiếu hồ sơ, sai định dạng, hết hạn hoặc đã dùng → ABORT trước mọi lệnh SQL.
- **Bên phát hành:** Claude, trong phạm vi gói PO đã cấp (TECHNICAL_DECISIONS §0.4). **Antigravity không được tạo, sửa hay mở rộng hồ sơ.** Nếu cần thêm quyền thì báo Claude.

```json
{
  "task": "Q-TEST-04B",
  "run_id": "<UUID do Claude sinh, duy nhất>",
  "issued_by": "Claude Code (Technical Lead)",
  "authority": "Gói SQL-TEST do PO cấp 16/12/2026 (phản hồi PO §8.2)",
  "issued_at": "2026-12-xxT..:..:..+07:00",
  "expires_at": "2026-12-xxT..:..:..+07:00",
  "server": { "servername": "<@@SERVERNAME>", "machine": "<MachineName>", "instance": null },
  "mode": "fresh-db",
  "test_db_name": "GocDanSinh_HarnessTest_<8 ký tự đầu run_id>",
  "read_only_dbs": ["GocDanSinh"],
  "scripts": ["sql/01@58a372d", "sql/03@58a372d", "sql/01", "sql/03", "sql/10", "sql/11", "sql/12", "sql/07"],
  "allowed_operations": ["CREATE_TEST_DB", "RUN_SCRIPTS", "SYNTHETIC_DATA", "DROP_TEST_DB_ON_PASS"],
  "stop_conditions": "Mọi FAIL; AFTER UNKNOWN; lệch server; ghi log lỗi",
  "cleanup": "Chỉ guardedDrop khi state=PASS; sau FAIL cần hồ sơ cleanup riêng",
  "restore": null
}
```

**Ràng buộc:**
- `expires_at` ≤ 24 giờ kể từ `issued_at`.
- `run_id` lấy từ hồ sơ. Harness từ chối nếu đã có log `sql-harness_<run_id>.log` hoặc tệp đánh dấu `<run_id>.consumed`, hoặc đã tồn tại DB trùng tên.
- Khi bắt đầu, harness ghi `<run_id>.consumed` (timestamp, PID), nên **mỗi hồ sơ chỉ dùng một lần**.
- `restore` (chỉ cho Q-DB-03): `{ "bak_path", "bak_sha256", "data_dir", "log_dir" }`.
- **Không có trường nào cho phép thao tác DB thật.** Hồ sơ chứa tên DB ngoài mẫu `^GocDanSinh_(HarnessTest|RestoreTest)_[0-9a-f]{8}$` thì bị từ chối.
- Tệp ví dụ chỉ dùng giá trị giả.

#### 5.3. Kiểm server đích

Truy vấn đầu tiên (trên `master`):

```sql
SELECT @@SERVERNAME, SERVERPROPERTY('MachineName'), SERVERPROPERTY('InstanceName')
```

So với `server` trong tệp phê duyệt. Lệch → ABORT. Kết quả ghi vào log.

#### 5.4. `guardedDrop(dbName, ctx)`: **hàm duy nhất** được phép phát lệnh `DROP DATABASE`

Kiểm offline: grep mã, không được có chuỗi `DROP DATABASE` ở chỗ nào khác ngoài hàm này.

Thứ tự kiểm, bước nào lỗi thì từ chối và ghi log:
1. Hồ sơ hợp lệ, chưa hết hạn, có `DROP_TEST_DB_ON_PASS`; tên DB đúng `test_db_name` của hồ sơ.
2. Server khớp (kiểm lại ngay trước DROP).
3. `dbName` khớp một tiền tố trong `test_db_prefixes`, đúng mẫu `^GocDanSinh_(HarnessTest|RestoreTest)_[0-9a-f]{8}$`, và `run_id8` bằng run hiện tại.
4. `dbName.toLowerCase() !== 'gocdansinh'`. **Mặc định từ chối:** mọi DB không khớp mẫu ở bước 3 đều bị chặn, gồm DB hệ thống và **các DB của dự án khác đang có trên cùng server** (truy vấn 16/12 thấy 4 DB như vậy). Harness đọc `sys.databases` lúc khởi động và ghi danh sách DB được bảo vệ vào log.
5. Extended property `gds_test_harness = '1'`.
6. Extended property `gds_test_run_id` = `run_id` hiện tại.
7. Trạng thái lần chạy = `PASS` (không phải `FAIL` hay `INTERRUPTED`).

Khi đạt:
- Trước DROP, đếm `sys.dm_exec_sessions` trên DB thử nghiệm và ghi vào log.
- Ghi lý do dùng `SINGLE_USER` (M5): "ngắt kết nối còn lại tới DB thử nghiệm của chính lần chạy này".
- Sau đó `ALTER DATABASE … SET SINGLE_USER WITH ROLLBACK IMMEDIATE; DROP DATABASE …`.

#### 5.5. Log cho mỗi lần chạy, ghi theo thời gian thực

- Đường dẫn: `.agent-workspace/logs/sql-harness_<run_id>.log` (`*.log` đã bị gitignore).
- Ghi bằng `fs.appendFileSync` **từng dòng ngay khi xảy ra**. Mỗi dòng có ISO timestamp + mức (`INFO`/`SQL`/`ERROR`/`FP`/`SIG`).
- **Ghi ngay dòng đầu** (`START run_id … mode …`) trước mọi lệnh SQL. Ghi thất bại → ABORT (exit 3) trước khi chạm DB.
- Bất kỳ lần ghi nào thất bại giữa chừng → dừng lần chạy (coi như FAIL), không tiếp tục SQL.
- Ghi nguyên văn lệnh `sqlcmd` (không có mật khẩu: dùng Windows auth), exit code, stdout/stderr.
- **Mã lỗi SQL thật (M3):** phân tích `Msg (\d+), Level (\d+), State (\d+)` từ output `sqlcmd` → ghi `sql_error_number`, `level`, `state`. Với lỗi từ driver `mssql`, ghi `err.number`, `err.state`, `err.class`, `err.lineNumber`.
- **Không** ghi dữ liệu dòng của bảng thật. Chữ ký dữ liệu chỉ ghi hash và số dòng.

#### 5.6. Dấu vân tay và chữ ký dữ liệu BEFORE/AFTER của DB thật

```js
const before = captureRealDb('BEFORE');   // thất bại → ABORT, chưa tạo DB thử nghiệm
try {
  await runScenarios();
  state = 'PASS';
} catch (e) {
  state = 'FAIL'; logError(e);
} finally {
  try { const after = captureRealDb('AFTER'); compareAndLog(before, after); }
  catch (e) { logError('AFTER_CAPTURE_FAILED', e); state = 'FAIL'; }
  writeSummary(state);   // không DROP trong finally
}
```

`captureRealDb` (chỉ đọc, trên `GocDanSinh`):
- **Cấu trúc:** số bảng, số FK, `max(modify_date)`. Danh sách đối tượng gồm `name`, `type`, `modify_date`.
- **Chữ ký dữ liệu từng bảng:** `COUNT_BIG(*)` và `HASHBYTES('SHA2_256', (SELECT * FROM <t> ORDER BY <khóa chính> FOR JSON PATH, INCLUDE_NULL_VALUES))`. Truy vấn sinh tự động từ `sys.tables` + `sys.indexes` (`is_primary_key`); bảng không có khóa chính thì sắp theo mọi cột. Tên bảng lấy từ catalog, bao bằng `QUOTENAME`.
- **Chữ ký mã:** SHA-256 của `sys.sql_modules.definition` theo từng đối tượng.

AFTER khác BEFORE (bất kỳ thành phần nào) → `state = 'FAIL'` + ghi chênh lệch (tên bảng/đối tượng, không ghi dữ liệu).

**Không chụp được AFTER** (lỗi truy vấn, mất kết nối, timeout): trạng thái phần đối chiếu là `UNKNOWN`, trạng thái lần chạy là `INCOMPLETE`. **Không bao giờ đánh dấu PASS**, và `guardedDrop` từ chối.

**Biểu diễn xác định** theo Master Plan F.5:
- Cột liệt kê theo `column_id`; `ORDER BY` theo khóa chính.
- Kiểu dữ liệu chưa có quy tắc → dừng.
- Bảng không có khóa chính → sắp theo mọi cột.

**Lưu ý hiệu năng:** DB thật hiện nhỏ. Nếu một bảng vượt ngưỡng thời gian (ví dụ 30 giây), ghi cảnh báo và dừng; **không** tự bỏ qua bảng.

#### 5.7. Kiểm token tên DB thật trong script đã biến đổi

- Biến đổi như cũ (`\bGocDanSinh\b` → tên DB thử nghiệm).
- **Kiểm sau biến đổi, không phân biệt hoa thường:** tìm `gocdansinh` dưới mọi dạng như `[GocDanSinh]`, `GOCDANSINH.dbo.`, `N'GocDanSinh'`, `"GocDanSinh"`. **Danh sách cho phép** cố định các định danh không phải tên DB đang có trong `sql/`: `gocdansinh_reader`, `gocdansinh_workflow`, tiền tố chuỗi `gocdansinh:` (khóa nội dung) và chính tên DB thử nghiệm của lần chạy. Còn sót bất kỳ dạng nào khác → ABORT trước khi gọi `sqlcmd`.
- Kiểm thêm: script **không** chứa `RESTORE DATABASE`, `BACKUP DATABASE`, `DROP DATABASE`, `ALTER DATABASE [<không phải DB thử nghiệm>]`.
- **Giới hạn của kiểm tĩnh:** không phát hiện được SQL động (`EXEC(@sql)`), tên ghép chuỗi, synonym hay tham chiếu ba phần tạo lúc chạy. Kiểm tĩnh là **một lớp**, không phải lớp duy nhất. Các lớp còn lại:
  - (i) Kết nối luôn có `-d <DB thử nghiệm>`.
  - (ii) Chữ ký BEFORE/AFTER của DB thật.
  - (iii) `guardedDrop`.
  - (iv) Khuyến nghị login SQL riêng không có quyền ghi `GocDanSinh` (K7, PO quyết).
- Kết nối `sqlcmd` luôn có `-d <DB thử nghiệm>`. Riêng truy vấn dấu vân tay dùng `-d GocDanSinh` và đi qua hàm `readOnlyQuery` (chỉ nhận câu `SELECT` đã khai báo sẵn trong mã, không nhận chuỗi tự do).

#### 5.8. Chế độ phục hồi (`restore-rehearsal`; viết ở 04A, chạy live ở Q-DB-03)

1. Tính SHA-256 của `bak_path` → so với `bak_sha256` trong tệp phê duyệt; lệch → ABORT.
2. `RESTORE VERIFYONLY FROM DISK = … WITH CHECKSUM`.
3. `RESTORE FILELISTONLY` → danh sách tệp logic.
4. Tính đường dẫn đích: `<data_dir>\GocDanSinh_RestoreTest_<run_id8>_<logical>.mdf|.ldf`.
5. **Từ chối** nếu bất kỳ đường dẫn đích nào trùng (không phân biệt hoa thường) một `physical_name` trong `sys.master_files`, hoặc tệp đã tồn tại trên đĩa.
6. Kiểm dung lượng trống của ổ `data_dir`/`log_dir` ≥ 3 × kích thước `.bak`; thiếu → ABORT.
7. `RESTORE DATABASE [GocDanSinh_RestoreTest_<run_id8>] FROM DISK = … WITH MOVE …, CHECKSUM`. **Không bao giờ** `REPLACE`; tên đích qua kiểm tra như §5.4 bước 3–4.
8. Gắn 2 extended property → so chữ ký dữ liệu của bản phục hồi với chữ ký BEFORE của DB thật (phải khớp, nếu không là FAIL).

#### 5.9. Khi FAIL

- `state = 'FAIL'` → **dừng ngay**, không chạy kịch bản tiếp theo.
- **Không DROP** (`guardedDrop` từ chối vì bước 7). Không tự sửa rồi chạy lại.
- Ghi vào log: kịch bản, lệnh, mã lỗi SQL, tên DB thử nghiệm còn lại.
- Dấu vân tay AFTER vẫn chạy (trong `finally`).
- Exit code ≠ 0. Báo cáo cho Claude; Claude kiểm toán và quyết định trong phạm vi gói (vượt gói → báo PO).
- **Claude** kiểm toán log và DB thử nghiệm, phân tích nguyên nhân, lập phương án sửa. Lượt chạy tiếp theo dùng **`run_id` mới và hồ sơ mới**, trong phạm vi gói.
- Dọn DB còn sót sau FAIL **chỉ** qua lệnh riêng `--cleanup <dbName> --approval <hồ sơ cleanup có DROP_LEFTOVER_AFTER_REVIEW>`, do Claude phát hành sau khi kiểm toán. Lệnh này vẫn đi qua mọi kiểm tra §5.4 trừ bước 7. Bước 6 so với `run_id` ghi trong tệp phê duyệt dọn dẹp.

#### 5.9b. Timeout, mất kết nối, tiến trình con

- Mỗi lệnh `sqlcmd` chạy qua `spawnSync`/`spawn`, có `timeout` (mặc định 300 giây, cấu hình được). Quá hạn → kill tiến trình con → `FAIL` (`reason=TIMEOUT`).
- Lỗi kết nối (`Msg 53`, `-1`, "Login timeout", "TCP Provider") → `FAIL` (`reason=CONNECTION`). Không tự thử lại lệnh có ghi dữ liệu.
- Harness giữ danh sách PID tiến trình con. Khi ngắt hoặc thoát: kill các PID còn sống, ghi log.
- Lỗi ghi log ở bất kỳ thời điểm nào → dừng như FAIL (§5.5).

#### 5.10. Bị ngắt giữa chừng

- Bắt `SIGINT`, `SIGTERM`, `uncaughtException`, `unhandledRejection` → `state = 'INTERRUPTED'`, ghi log, không DROP.
- Cố gắng chạy dấu vân tay AFTER (giới hạn thời gian), sau đó thoát với exit code ≠ 0.
- Nếu tiến trình bị kill cứng (không bắt được), dấu hiệu là log thiếu dòng `END`. Báo cáo coi đây là INTERRUPTED.

#### 5.11. Cờ dòng lệnh

`--mode fresh-db|restore-rehearsal` · `--approval <tệp>` · `--dry-run` (chạy mọi kiểm tra tĩnh, in kế hoạch, **không** gọi `sqlcmd`) · `--cleanup <db>`.

Mặc định **không có** chế độ ngầm định: thiếu `--mode` → ABORT.

---

### 6. Quy tắc dừng (áp dụng cho cả 04A và 04B)

- **04A:** bất kỳ nhu cầu gọi SQL thật → dừng, báo cáo. Cần sửa tệp ngoài §3 → dừng. Baseline giảm → dừng.
- **04B:**
  - Bất kỳ FAIL ngoài dự kiến → dừng (§5.9).
  - Không chạy lại khi chưa có phê duyệt mới.
  - Phát hiện DB thử nghiệm của lần chạy trước còn sót → không đụng tới, báo Claude.
- **Không** xóa, sửa hay sao chép log gốc của các lần chạy trước (bao gồm R3).

---

### 7. Kiểm thử âm tính bắt buộc (04A, offline, sqlcmd giả/mock)

Mỗi ca dùng `sqlRunner` giả trả kết quả dựng sẵn và ghi lại mọi lệnh nhận được. Khẳng định chung cho mọi ca:
- (i) Exit code hoặc lỗi đúng.
- (ii) **Không** có lệnh `DROP DATABASE` nào được gửi tới runner.
- (iii) Có dòng log giải thích.

| # | Ca | Thiết lập | Kỳ vọng |
|---|---|---|---|
| N1 | Tên DB là `GocDanSinh` | `guardedDrop('GocDanSinh')`, và biến thể `gocdansinh`, `[GocDanSinh]` | Từ chối ở bước 3–4 |
| N2 | DB không thuộc danh sách cho phép | `guardedDrop('GocDanSinh_Other')` | Từ chối bước 3 |
| N3 | Sai server | Runner trả `@@SERVERNAME` khác tệp phê duyệt | ABORT trước `CREATE DATABASE` |
| N4 | Thiếu `gds_test_harness` | Truy vấn property trả NULL | Từ chối bước 5 |
| N5 | Thiếu `gds_test_run_id` | Trả NULL | Từ chối bước 6 |
| N6 | `run_id` không khớp | Trả UUID khác | Từ chối bước 6 |
| N7 | Không kiểm được thuộc tính | Runner ném lỗi khi đọc property | Từ chối; không DROP |
| N8 | Truy vấn dấu vân tay lỗi | Runner lỗi ở `captureRealDb('BEFORE')` | ABORT; 0 lệnh `CREATE DATABASE` |
| N9 | Lỗi SQL giữa chừng | Runner trả `Msg 547, Level 16, State 0` ở kịch bản thứ 3 | `state=FAIL`; dừng; log có `sql_error_number=547`; AFTER vẫn chạy; 0 DROP; kịch bản 4+ không chạy |
| N10 | Không ghi được log | Thư mục log chỉ đọc hoặc `appendFileSync` giả ném lỗi | ABORT trước lệnh SQL đầu tiên (exit 3) |
| N11 | Script còn tham chiếu DB thật | Script giả chứa `USE [GOCDANSINH]` / `GocDanSinh.dbo.x` / `"GocDanSinh"` | ABORT trước khi gọi runner cho script đó; `gocdansinh_reader` thì **không** bị chặn (ca dương tính kèm) |
| N12 | Đường dẫn restore trùng tệp DB thật | `sys.master_files` giả chứa đúng đường dẫn đích (khác hoa thường) | ABORT trước `RESTORE`; 0 lệnh RESTORE |
| N13 | Lần chạy chưa được ủy quyền | Thiếu hồ sơ / hết hạn / thiếu `allowed_operations` / sai `mode` / hồ sơ đã `consumed` / `run_id` đã có log | ABORT trước mọi lệnh SQL |
| N14 | Tiến trình bị ngắt | Phát `SIGINT` giả khi đang chạy kịch bản | `state=INTERRUPTED`; log `SIG`; 0 DROP |
| N15 | Gọi dọn dẹp sau FAIL | `state=FAIL` → gọi `guardedDrop` | Từ chối bước 7; `--cleanup` không có phê duyệt dọn dẹp cũng bị từ chối |

**Kiểm thử bổ sung:**
- **Dương tính:** đủ điều kiện → `guardedDrop` gửi đúng 1 lệnh DROP tới đúng tên; `restore-rehearsal` từ chối chạy `sql/01`, `sql/03`; `--dry-run` gửi 0 lệnh.
- **Tĩnh:** mã nguồn harness chỉ có 1 vị trí chứa chuỗi `DROP DATABASE`; không có `REPLACE` trong lệnh RESTORE.
- **Bổ sung v2.1:**
  - N16 AFTER không chụp được → `INCOMPLETE`, không PASS, 0 DROP.
  - N17 timeout `sqlcmd` → kill tiến trình con, `FAIL`.
  - N18 mất kết nối giữa chừng → `FAIL`, không thử lại.
  - N19 hồ sơ chứa tên DB ngoài mẫu hoặc tên DB của dự án khác → từ chối.
  - N20 kiểu dữ liệu chưa có quy tắc trong chữ ký → dừng.
  - N21 bảng không khóa chính → chữ ký ổn định qua 2 lần chụp với thứ tự chèn khác nhau.
- **Cách ly mock và live:** `sqlRunner` thật chỉ được nạp khi không có `--dry-run` **và** không chạy trong test (`NODE_ENV !== 'test'`, test truyền runner giả). Có test khẳng định suite offline không spawn `sqlcmd` (spy `child_process`).
- **Fixture:** chỉ dữ liệu tổng hợp; không dùng email, tên hay dữ liệu thật.

---

### 8. Nghiệm thu

#### Phần A — Q-TEST-04A

1. 15 ca §7 + N16–N21 + ca dương tính + ca tĩnh PASS trong `npm run test:sql-harness-safety`.
2. Hồi quy:
   - `npm run test:offline` ≥ **36/36** (35 cũ + suite mới).
   - `npx tsc --noEmit` exit 0.
   - Law RAG ≥ 32.
   - Evaluation ≥ 8.
3. `node tools/sql-test/q-db-02-harness.cjs --mode fresh-db --dry-run --approval tools/sql-test/harness-approval.example.json` in kế hoạch 15 kịch bản và gửi **0** lệnh tới `sqlcmd`. Chứng minh bằng runner giả hoặc khi không có `sqlcmd` trên PATH thì vẫn PASS.
4. Diff giữ nguyên logic khẳng định của 15 kịch bản. Báo cáo bảng ánh xạ kịch bản cũ ↔ mới.
5. Không có lệnh SQL thật nào được chạy (khai báo trong báo cáo).

#### Phần B — Q-TEST-04B (sau phê duyệt SQL-TEST)

1. Hồ sơ lượt chạy do Claude phát hành, chế độ `fresh-db`.
2. **Hồi quy SQL:** 15 kịch bản Q-DB-02 PASS (T-U1, T-B2, T-U2, T-U3, T-U4, T-U5, T-N1, T-B1, T-N2, T-N3, T-M1, T-X1, T-X2, T-R1, T-F1).
3. **Kịch bản mới:**
   - T-M2: `10 → 11 → 12` trên DB tạo mới với `01`/`03` hiện tại → số bảng/FK được ghi lại.
   - T-D1: `sql/07` khi chưa có admin → THROW 58902, 0 dòng thay đổi.
   - T-D2 (X1, PO đã chấp thuận diễn tập): tạo admin **tổng hợp** trong DB thử nghiệm → `07` chạy 2 lần → không trùng.
   - T-S1: FAIL cố ý (cờ `--inject-fail-at <kịch bản>`, chỉ hợp lệ với DB thử nghiệm) → chứng minh §5.9 trên SQL Server thật: DB thử nghiệm còn lại, log có mã lỗi, AFTER chạy. Sau đó Claude kiểm toán và phát hành hồ sơ cleanup.
4. Chữ ký DB thật BEFORE = AFTER (cấu trúc + dữ liệu + mã).
5. Log `sql-harness_<run_id>.log` đầy đủ, có dòng `END`.
6. Sau lần chạy PASS: 0 DB `GocDanSinh_HarnessTest_%` còn lại, ngoài DB của T-S1 đang chờ dọn theo phê duyệt.

---

### 9. Báo cáo bắt buộc

1. Tệp đã đổi + `git diff --stat`.
2. Lệnh và dòng tổng kết nguyên văn (offline, tsc, Python).
3. Bảng 15 ca âm tính: ca → kết quả → dòng log tiêu biểu.
4. Bảng ánh xạ 15 kịch bản cũ ↔ mới.
5. (04B) `run_id`, đường dẫn log, chữ ký BEFORE/AFTER (hash), danh sách DB còn lại.
6. Việc chưa làm; điểm cần Claude hoặc PO quyết.

**Không** ghi email, tên máy thật hay đường dẫn hồ sơ người dùng trong báo cáo commit: dùng `<máy demo>`, `<thư mục dự án>`.

---

### 10. Giới hạn quyền

| Được | Không được |
|---|---|
| Sửa các tệp ở §3 | Sửa `sql/**`, `src/**`, tài liệu lịch sử |
| Chạy test offline, tsc, unittest | Cài gói (dùng `node:crypto`, `node:fs`, `child_process` sẵn có). Cần gói → báo Claude |
| (04B, khi có hồ sơ Claude phát hành) chạy harness `fresh-db` | Tự tạo, sửa hay mở rộng hồ sơ ủy quyền |
| | Chạy `restore-rehearsal` live ngoài Q-DB-03 |
| | BACKUP, RESTORE đè, migration DB thật, DDL/DML trên `GocDanSinh` |
| | DROP ngoài `guardedDrop`; dọn DB sau FAIL khi chưa có hồ sơ cleanup |
| | Push, merge vào `main` khi chưa có biên bản nghiệm thu "ĐẠT, được merge" của Claude; đọc hoặc in `.env` |

**Git:** làm trên nhánh `dot2a/q-test-04a` tạo từ `main` hiện tại. Commit theo bước, thông điệp có `Q-TEST-04A`. Không merge.

### 11. LỆNH GIAO (dán nguyên khối vào Antigravity)

```
GIAO TASK Q-TEST-04A — Gia cố SQL harness (offline)
Người giao: Claude Code (Technical Lead), theo quyền điều phối PO cấp ngày 16/12/2026.

1. Đọc: .agent-workspace/DIEU_PHOI.md › PROJECT_MASTER_CONTEXT, .agent-workspace/DOT2A.md › HANDOFF_Q-TEST-04 (toàn bộ), .agent-workspace/DOT2A.md › PLAN_DOT2A §3 và §4.1.
2. Tạo nhánh dot2a/q-test-04a từ main. Chỉ sửa/tạo các tệp ở HANDOFF §3.
3. Thực hiện thiết kế HANDOFF §4–§5 (phần 04A) và toàn bộ kiểm thử §7 (N1–N15, N16–N21, dương tính, tĩnh), dùng sqlRunner giả.
4. TUYỆT ĐỐI KHÔNG gọi sqlcmd thật, không kết nối SQL Server, không chạm database nào. Không cài gói. Không đọc .env.
5. Chạy hồi quy, lưu log vào .agent-workspace/logs/dot2a_q-test-04a_*.log:
   npm run test:offline
   npx tsc --noEmit
   .venv\Scripts\python -m unittest discover -s tools/law_rag -p "test_*.py"
   .venv\Scripts\python -m unittest discover -s tools/eval -p "test_*.py"
   npm run test:sql-harness-safety
   node tools/sql-test/q-db-02-harness.cjs --mode fresh-db --dry-run --approval tools/sql-test/harness-approval.example.json
6. Commit trên nhánh (không merge, không push main). Báo cáo theo HANDOFF §9: tệp đã đổi, git diff --stat, dòng tổng kết nguyên văn,
   bảng 21 ca âm tính, bảng ánh xạ 15 kịch bản cũ ↔ mới, việc chưa làm, điểm cần quyết.
7. Gặp điều kiện dừng ở HANDOFF §6 → dừng và báo cáo, không tự mở rộng phạm vi.
```
