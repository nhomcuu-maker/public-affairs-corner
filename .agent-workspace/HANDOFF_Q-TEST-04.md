# HANDOFF Q-TEST-04 — Gia cố SQL harness (04A) và kiểm thử live (04B)

- **Người lập:** Claude Code (Technical Lead) · 16/12/2026 · **v2.1** · baseline lịch sử `b234d96`.
- **Trạng thái:**
  - **Q-TEST-04A: ĐÃ GIAO** (Claude giao theo quyền v2.1, ngày 16/12/2026). Khối "LỆNH GIAO" ở §11 dùng để dán vào Antigravity.
  - **Q-TEST-04B:** chỉ bắt đầu sau khi Claude nghiệm thu 04A và phát hành hồ sơ ủy quyền lượt chạy (§5.2), trong gói SQL-TEST PO đã cấp.
- **Căn cứ:** `PLAN_DOT2A.md` §4.1–4.2; `REVIEW_DOT1B.md` (F1); `REVIEW_Q-FIX-01B.md`; `GIAI_TRINH_F1.md`; Master Plan F.3–F.5, I.2 (R4, M3, M5).

---

## 1. Bối cảnh: vì sao cần gia cố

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

## 2. Phạm vi

| | Q-TEST-04A | Q-TEST-04B |
|---|---|---|
| Làm | Sửa mã harness; tạo lõi an toàn; 15 kiểm thử âm tính + kiểm thử dương tính **offline** | Chạy harness đã gia cố trên SQL Server, chế độ `fresh-db` |
| Được gọi `sqlcmd` thật | **KHÔNG** | Có, trong phạm vi tệp phê duyệt |
| Chạm DB thật `GocDanSinh` | Không | Chỉ truy vấn **đọc** dấu vân tay và chữ ký dữ liệu |
| BACKUP / RESTORE | Không | Không (thuộc Q-DB-03) |
| Phê duyệt | Claude giao + nghiệm thu | Gói SQL-TEST của PO; Claude phát hành **hồ sơ từng lượt** |

---

## 3. Tệp

**Đọc:**
- `tools/sql-test/q-db-02-harness.cjs`
- `tools/run-offline-tests.cjs`
- `package.json`
- `sql/01`, `sql/03`, `sql/07`, `sql/10`, `sql/11`, `sql/12` (chỉ đọc)
- `REVIEW_DOT1B.md`, `GIAI_TRINH_F1.md`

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

## 4. Hai chế độ chạy

| Chế độ | Mục đích | Nguồn DB thử nghiệm | Script được chạy | Thuộc TASK |
|---|---|---|---|---|
| `fresh-db` | Hồi quy 15 kịch bản + diễn tập trên DB rỗng | `CREATE DATABASE` mới | `01`, `03` (cũ/mới), `10`, `11`, `12`, `07` (kịch bản riêng) | 04B |
| `restore-rehearsal` | Diễn tập migration trên bản sao dữ liệu thật | `RESTORE … WITH MOVE` từ `.bak` do Claude tạo theo runbook (Q-DB-03) | **Chỉ** `10`, `11`, `12`, `02`, `07` (kịch bản). **Cấm** `01`, `03` và mọi script có đối tượng đã tồn tại | Q-DB-03 (mã viết ở 04A, kiểm offline; chạy live ở Q-DB-03) |

**Kiểm tra cấm chạy lại trong `restore-rehearsal`:** trước mỗi script, harness đối chiếu danh sách tên bảng mà script `CREATE` với `sys.tables` của DB phục hồi. Gặp script thuộc danh sách cấm (`01`, `03`) → ABORT trước khi gọi `sqlcmd`.

**Ghi chú:** `sql/11` tự xử lý `IF OBJECT_ID … IS NULL` cho 2 bảng trùng với `03`. Phải ghi lại hành vi này trong log khi chạy, không giả định trước.

---

## 5. Thiết kế an toàn

### 5.1. Định danh mỗi lần chạy

- `run_id = randomUUID()`; `run_id8` = 8 ký tự đầu.
- Tên DB thử nghiệm: `GocDanSinh_HarnessTest_<run_id8>` (fresh) hoặc `GocDanSinh_RestoreTest_<run_id8>` (restore). Mỗi lần chạy một tên mới, nên không bao giờ dùng lại DB cũ.

### 5.2. Hồ sơ ủy quyền kỹ thuật cho từng lượt chạy (Claude phát hành; không commit)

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

### 5.3. Kiểm server đích

Truy vấn đầu tiên (trên `master`):

```sql
SELECT @@SERVERNAME, SERVERPROPERTY('MachineName'), SERVERPROPERTY('InstanceName')
```

So với `server` trong tệp phê duyệt. Lệch → ABORT. Kết quả ghi vào log.

### 5.4. `guardedDrop(dbName, ctx)`: **hàm duy nhất** được phép phát lệnh `DROP DATABASE`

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

### 5.5. Log cho mỗi lần chạy, ghi theo thời gian thực

- Đường dẫn: `.agent-workspace/logs/sql-harness_<run_id>.log` (`*.log` đã bị gitignore).
- Ghi bằng `fs.appendFileSync` **từng dòng ngay khi xảy ra**. Mỗi dòng có ISO timestamp + mức (`INFO`/`SQL`/`ERROR`/`FP`/`SIG`).
- **Ghi ngay dòng đầu** (`START run_id … mode …`) trước mọi lệnh SQL. Ghi thất bại → ABORT (exit 3) trước khi chạm DB.
- Bất kỳ lần ghi nào thất bại giữa chừng → dừng lần chạy (coi như FAIL), không tiếp tục SQL.
- Ghi nguyên văn lệnh `sqlcmd` (không có mật khẩu: dùng Windows auth), exit code, stdout/stderr.
- **Mã lỗi SQL thật (M3):** phân tích `Msg (\d+), Level (\d+), State (\d+)` từ output `sqlcmd` → ghi `sql_error_number`, `level`, `state`. Với lỗi từ driver `mssql`, ghi `err.number`, `err.state`, `err.class`, `err.lineNumber`.
- **Không** ghi dữ liệu dòng của bảng thật. Chữ ký dữ liệu chỉ ghi hash và số dòng.

### 5.6. Dấu vân tay và chữ ký dữ liệu BEFORE/AFTER của DB thật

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

### 5.7. Kiểm token tên DB thật trong script đã biến đổi

- Biến đổi như cũ (`\bGocDanSinh\b` → tên DB thử nghiệm).
- **Kiểm sau biến đổi, không phân biệt hoa thường:** tìm `gocdansinh` dưới mọi dạng như `[GocDanSinh]`, `GOCDANSINH.dbo.`, `N'GocDanSinh'`, `"GocDanSinh"`. **Danh sách cho phép** cố định các định danh không phải tên DB đang có trong `sql/`: `gocdansinh_reader`, `gocdansinh_workflow`, tiền tố chuỗi `gocdansinh:` (khóa nội dung) và chính tên DB thử nghiệm của lần chạy. Còn sót bất kỳ dạng nào khác → ABORT trước khi gọi `sqlcmd`.
- Kiểm thêm: script **không** chứa `RESTORE DATABASE`, `BACKUP DATABASE`, `DROP DATABASE`, `ALTER DATABASE [<không phải DB thử nghiệm>]`.
- **Giới hạn của kiểm tĩnh:** không phát hiện được SQL động (`EXEC(@sql)`), tên ghép chuỗi, synonym hay tham chiếu ba phần tạo lúc chạy. Kiểm tĩnh là **một lớp**, không phải lớp duy nhất. Các lớp còn lại:
  - (i) Kết nối luôn có `-d <DB thử nghiệm>`.
  - (ii) Chữ ký BEFORE/AFTER của DB thật.
  - (iii) `guardedDrop`.
  - (iv) Khuyến nghị login SQL riêng không có quyền ghi `GocDanSinh` (K7, PO quyết).
- Kết nối `sqlcmd` luôn có `-d <DB thử nghiệm>`. Riêng truy vấn dấu vân tay dùng `-d GocDanSinh` và đi qua hàm `readOnlyQuery` (chỉ nhận câu `SELECT` đã khai báo sẵn trong mã, không nhận chuỗi tự do).

### 5.8. Chế độ phục hồi (`restore-rehearsal`; viết ở 04A, chạy live ở Q-DB-03)

1. Tính SHA-256 của `bak_path` → so với `bak_sha256` trong tệp phê duyệt; lệch → ABORT.
2. `RESTORE VERIFYONLY FROM DISK = … WITH CHECKSUM`.
3. `RESTORE FILELISTONLY` → danh sách tệp logic.
4. Tính đường dẫn đích: `<data_dir>\GocDanSinh_RestoreTest_<run_id8>_<logical>.mdf|.ldf`.
5. **Từ chối** nếu bất kỳ đường dẫn đích nào trùng (không phân biệt hoa thường) một `physical_name` trong `sys.master_files`, hoặc tệp đã tồn tại trên đĩa.
6. Kiểm dung lượng trống của ổ `data_dir`/`log_dir` ≥ 3 × kích thước `.bak`; thiếu → ABORT.
7. `RESTORE DATABASE [GocDanSinh_RestoreTest_<run_id8>] FROM DISK = … WITH MOVE …, CHECKSUM`. **Không bao giờ** `REPLACE`; tên đích qua kiểm tra như §5.4 bước 3–4.
8. Gắn 2 extended property → so chữ ký dữ liệu của bản phục hồi với chữ ký BEFORE của DB thật (phải khớp, nếu không là FAIL).

### 5.9. Khi FAIL

- `state = 'FAIL'` → **dừng ngay**, không chạy kịch bản tiếp theo.
- **Không DROP** (`guardedDrop` từ chối vì bước 7). Không tự sửa rồi chạy lại.
- Ghi vào log: kịch bản, lệnh, mã lỗi SQL, tên DB thử nghiệm còn lại.
- Dấu vân tay AFTER vẫn chạy (trong `finally`).
- Exit code ≠ 0. Báo cáo cho Claude; Claude kiểm toán và quyết định trong phạm vi gói (vượt gói → báo PO).
- **Claude** kiểm toán log và DB thử nghiệm, phân tích nguyên nhân, lập phương án sửa. Lượt chạy tiếp theo dùng **`run_id` mới và hồ sơ mới**, trong phạm vi gói.
- Dọn DB còn sót sau FAIL **chỉ** qua lệnh riêng `--cleanup <dbName> --approval <hồ sơ cleanup có DROP_LEFTOVER_AFTER_REVIEW>`, do Claude phát hành sau khi kiểm toán. Lệnh này vẫn đi qua mọi kiểm tra §5.4 trừ bước 7. Bước 6 so với `run_id` ghi trong tệp phê duyệt dọn dẹp.

### 5.9b. Timeout, mất kết nối, tiến trình con

- Mỗi lệnh `sqlcmd` chạy qua `spawnSync`/`spawn`, có `timeout` (mặc định 300 giây, cấu hình được). Quá hạn → kill tiến trình con → `FAIL` (`reason=TIMEOUT`).
- Lỗi kết nối (`Msg 53`, `-1`, "Login timeout", "TCP Provider") → `FAIL` (`reason=CONNECTION`). Không tự thử lại lệnh có ghi dữ liệu.
- Harness giữ danh sách PID tiến trình con. Khi ngắt hoặc thoát: kill các PID còn sống, ghi log.
- Lỗi ghi log ở bất kỳ thời điểm nào → dừng như FAIL (§5.5).

### 5.10. Bị ngắt giữa chừng

- Bắt `SIGINT`, `SIGTERM`, `uncaughtException`, `unhandledRejection` → `state = 'INTERRUPTED'`, ghi log, không DROP.
- Cố gắng chạy dấu vân tay AFTER (giới hạn thời gian), sau đó thoát với exit code ≠ 0.
- Nếu tiến trình bị kill cứng (không bắt được), dấu hiệu là log thiếu dòng `END`. Báo cáo coi đây là INTERRUPTED.

### 5.11. Cờ dòng lệnh

`--mode fresh-db|restore-rehearsal` · `--approval <tệp>` · `--dry-run` (chạy mọi kiểm tra tĩnh, in kế hoạch, **không** gọi `sqlcmd`) · `--cleanup <db>`.

Mặc định **không có** chế độ ngầm định: thiếu `--mode` → ABORT.

---

## 6. Quy tắc dừng (áp dụng cho cả 04A và 04B)

- **04A:** bất kỳ nhu cầu gọi SQL thật → dừng, báo cáo. Cần sửa tệp ngoài §3 → dừng. Baseline giảm → dừng.
- **04B:**
  - Bất kỳ FAIL ngoài dự kiến → dừng (§5.9).
  - Không chạy lại khi chưa có phê duyệt mới.
  - Phát hiện DB thử nghiệm của lần chạy trước còn sót → không đụng tới, báo Claude.
- **Không** xóa, sửa hay sao chép log gốc của các lần chạy trước (bao gồm R3).

---

## 7. Kiểm thử âm tính bắt buộc (04A, offline, sqlcmd giả/mock)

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

## 8. Nghiệm thu

### Phần A — Q-TEST-04A

1. 15 ca §7 + N16–N21 + ca dương tính + ca tĩnh PASS trong `npm run test:sql-harness-safety`.
2. Hồi quy:
   - `npm run test:offline` ≥ **36/36** (35 cũ + suite mới).
   - `npx tsc --noEmit` exit 0.
   - Law RAG ≥ 32.
   - Evaluation ≥ 8.
3. `node tools/sql-test/q-db-02-harness.cjs --mode fresh-db --dry-run --approval tools/sql-test/harness-approval.example.json` in kế hoạch 15 kịch bản và gửi **0** lệnh tới `sqlcmd`. Chứng minh bằng runner giả hoặc khi không có `sqlcmd` trên PATH thì vẫn PASS.
4. Diff giữ nguyên logic khẳng định của 15 kịch bản. Báo cáo bảng ánh xạ kịch bản cũ ↔ mới.
5. Không có lệnh SQL thật nào được chạy (khai báo trong báo cáo).

### Phần B — Q-TEST-04B (sau phê duyệt SQL-TEST)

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

## 9. Báo cáo bắt buộc

1. Tệp đã đổi + `git diff --stat`.
2. Lệnh và dòng tổng kết nguyên văn (offline, tsc, Python).
3. Bảng 15 ca âm tính: ca → kết quả → dòng log tiêu biểu.
4. Bảng ánh xạ 15 kịch bản cũ ↔ mới.
5. (04B) `run_id`, đường dẫn log, chữ ký BEFORE/AFTER (hash), danh sách DB còn lại.
6. Việc chưa làm; điểm cần Claude hoặc PO quyết.

**Không** ghi email, tên máy thật hay đường dẫn hồ sơ người dùng trong báo cáo commit: dùng `<máy demo>`, `<thư mục dự án>`.

---

## 10. Giới hạn quyền

| Được | Không được |
|---|---|
| Sửa các tệp ở §3 | Sửa `sql/**`, `src/**`, tài liệu lịch sử |
| Chạy test offline, tsc, unittest | Cài gói (dùng `node:crypto`, `node:fs`, `child_process` sẵn có). Cần gói → báo Claude |
| (04B, khi có hồ sơ Claude phát hành) chạy harness `fresh-db` | Tự tạo, sửa hay mở rộng hồ sơ ủy quyền |
| | Chạy `restore-rehearsal` live ngoài Q-DB-03 |
| | BACKUP, RESTORE đè, migration DB thật, DDL/DML trên `GocDanSinh` |
| | DROP ngoài `guardedDrop`; dọn DB sau FAIL khi chưa có hồ sơ cleanup |
| | Push, merge vào `main` (Claude làm sau nghiệm thu); đọc hoặc in `.env` |

**Git:** làm trên nhánh `dot2a/q-test-04a` tạo từ `main` hiện tại. Commit theo bước, thông điệp có `Q-TEST-04A`. Không merge.

## 11. LỆNH GIAO (dán nguyên khối vào Antigravity)

```
GIAO TASK Q-TEST-04A — Gia cố SQL harness (offline)
Người giao: Claude Code (Technical Lead), theo quyền điều phối PO cấp ngày 16/12/2026.

1. Đọc: .agent-workspace/PROJECT_MASTER_CONTEXT.md, .agent-workspace/HANDOFF_Q-TEST-04.md (toàn bộ), .agent-workspace/PLAN_DOT2A.md §3 và §4.1.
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
