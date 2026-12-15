# PROMPT BÀN GIAO TRIỂN KHAI ĐỢT 1B – GOCDANSINH
**Vai trò:** Engineering Executor  
**Người điều phối:** Claude Code – Technical Lead  
**Người phê duyệt:** Project Owner  
**Nhánh:** `dot1-ky-thuat`  
**Thư mục:** `C:\Users\vothi\OneDrive\Desktop\GocDanSinh`

> Bản chính thức 15/12/2026. Bản này lấy prompt của Project Owner làm gốc và bổ sung A (vòng đời DB thử nghiệm), C (phân loại constraint) và D (collation), đã được Project Owner duyệt. Nếu khác với `PLAN_DOT1B.md`, **tài liệu này là bản quyết định**.

---

## 0. TRẠNG THÁI PHÊ DUYỆT VÀ QUYỀN THỰC THI

Bạn đang tiếp nhận kế hoạch triển khai Đợt 1b của dự án GocDanSinh.

Đợt 1 đã được triển khai và review độc lập. Tuy nhiên, Q-BE-03 còn lỗi tương thích SQL, vì vậy Đợt 1 chưa được merge vào `main`.

Đợt 1b gồm hai TASK:

1. `Q-DB-02`: Đồng bộ trạng thái phản hồi giữa backend và SQL.
2. `Q-FIX-01`: Khắc phục lỗi ChromaDB, Hit@5 và cập nhật README.

**Cổng phê duyệt P1 hiện tại: CHƯA PHÊ DUYỆT THỰC THI.**

Ở trạng thái hiện tại, chỉ được kiểm tra điều kiện ban đầu và báo cáo. Không được chỉnh sửa mã nguồn, tạo database hoặc chạy SQL.

Chỉ bắt đầu triển khai khi Project Owner gửi xác nhận riêng:

`P1: DUYỆT THỰC THI ĐỢT 1B`

Không được coi việc nhận prompt này, việc đọc tài liệu hoặc việc chuẩn bị môi trường là sự cho phép thực thi.

### Các quyết định đã được Project Owner chấp thuận

- P2: Cho phép sử dụng database thử nghiệm `GocDanSinh_Test1b` trên SQL Server localhost, theo toàn bộ quy tắc an toàn tại mục 4.
- P3: Cho phép đúng hai lượt truy vấn chỉ đọc siêu dữ liệu database thực tế, trước và sau harness.
- P4: Project Owner tự commit riêng bốn tài liệu điều phối trước khi giao triển khai.
- P5: Cho phép bổ sung một kiểm thử offline và một script trong `package.json`.
- A: Cho phép harness DROP rồi tạo lại `GocDanSinh_Test1b` giữa các kịch bản, theo đúng điều kiện tại mục 4.2.
- C: Quy tắc phân loại CHECK constraint tại mục 5.2.
- D: Kỳ vọng theo collation tại T-U5 (mục 5.6).

Nếu bất kỳ điều kiện tiên quyết nào không đáp ứng, phải dừng và báo cáo.

---

## 1. TÀI LIỆU PHẢI ĐỌC

Không quét lại toàn bộ repository.

Đọc trước:

1. `.agent-workspace/HANDOFF_DOT1B.md` (tài liệu này): hướng dẫn bàn giao, bản quyết định.
2. `.agent-workspace/PLAN_DOT1B.md`: thiết kế chi tiết và tiêu chí nghiệm thu.
3. `.agent-workspace/REVIEW_DOT1.md`: các vấn đề B1, G1, G2.
4. `.agent-workspace/TASK_QUEUE.md`: trạng thái và quan hệ TASK.

Khi triển khai từng TASK, chỉ đọc các tệp được xác định trong mục phạm vi của TASK đó.

Nếu cần đọc thêm tệp ngoài danh sách, phải ghi rõ:
- Tên tệp.
- Lý do cần đọc.
- TASK liên quan.
- Có cần chỉnh sửa hay không.

Không tự mở rộng phạm vi.

---

## 2. KIỂM TRA GIT VÀ BẢO TOÀN DỮ LIỆU

Thực hiện trước khi bắt đầu bất kỳ thay đổi nào:

```bash
git branch --show-current
git status --short
git log --oneline main..HEAD
git rev-parse main
```

Điều kiện:

- Nhánh hiện tại phải là `dot1-ky-thuat`.
- Bốn tài liệu điều phối đã được Project Owner commit riêng.
- Các commit Đợt 1 vẫn còn nguyên.
- Commit `58a372d` còn tồn tại để phục vụ kiểm thử schema cũ.
- Không có thay đổi mã nguồn chưa được xác định chủ sở hữu và phạm vi.

Bốn tài liệu điều phối:

- `.agent-workspace/REVIEW_DOT1.md`
- `.agent-workspace/TASK_QUEUE.md`
- `.agent-workspace/PLAN_DOT1B.md`
- `.agent-workspace/HANDOFF_DOT1B.md`

Nếu bốn tệp chưa được Project Owner commit riêng, dừng và báo cáo.

Nếu phát hiện thay đổi chưa commit khác, không ghi đè, không tự ý xử lý. Báo cáo để Project Owner quyết định.

### Các thao tác Git bị cấm

- `git reset`
- `git checkout` ghi đè thay đổi
- `git stash`
- `git clean`
- `git rebase`
- `git commit --amend`
- Push.
- Merge.
- Tạo nhánh mới.
- Viết lại lịch sử Git.

Mỗi TASK hoàn thành phải có một commit riêng:

```text
Q-DB-02: ...
Q-FIX-01: ...
```

Không commit TASK chưa đạt nghiệm thu.

Không commit tài liệu `.agent-workspace/` trong commit mã nguồn.

---

## 3. THỨ TỰ TRIỂN KHAI

Bắt buộc tuần tự:

**Q-DB-02 → Review nội bộ → Commit → Q-FIX-01 → Review nội bộ → Commit.**

Không chạy hai TASK song song, vì cả hai cùng chỉnh sửa `README.md`.

Sau khi Q-DB-02 hoàn thành, phải bảo đảm phần thay đổi README của TASK này được giữ nguyên khi thực hiện Q-FIX-01.

Nếu Q-DB-02 chưa hoàn thành hoặc còn lỗi chưa xử lý, không được chuyển sang Q-FIX-01.

---

# PHẦN A – Q-DB-02

## 4. QUY TẮC AN TOÀN DATABASE

Đây là phần có mức độ kiểm soát cao nhất.

### 4.1. Database được phép sử dụng

Chỉ được phép sử dụng database `GocDanSinh_Test1b` trên SQL Server `localhost`, đăng nhập bằng Windows Authentication.

Không sử dụng database khác làm môi trường thử nghiệm.

### 4.2. Vòng đời database thử nghiệm

**Khi bắt đầu lần chạy harness:**

- Sinh một mã `run_id` ngẫu nhiên (UUID) cho lần chạy này và ghi vào log.
- Kiểm tra `GocDanSinh_Test1b` đã tồn tại hay chưa.
- Nếu đã tồn tại, phải DỪNG:
  - Không tự động xóa.
  - Không tự động sử dụng lại.
  - Không tự động gắn extended property để hợp thức hóa database có sẵn.
- Chỉ harness của lần chạy hiện tại mới được quyền tạo database thử nghiệm.

**Mỗi lần tạo database** (dùng `CREATE DATABASE [GocDanSinh_Test1b]`, không kèm `COLLATE`), gắn ngay hai extended property:

- `gds_test_harness = 1`
- `gds_test_run_id = <run_id>`

Lưu bằng chứng về việc tạo database và hai dấu xác nhận này.

**DROP và tạo lại giữa các kịch bản** (được phép cho các kịch bản cần schema mới). Chỉ DROP khi đồng thời đáp ứng:

1. Tên chính xác là `GocDanSinh_Test1b`.
2. Có `gds_test_harness = 1`.
3. `gds_test_run_id` khớp đúng `run_id` của lần chạy hiện tại.
4. Kịch bản trước đó đã PASS.
5. Không còn kết nối đang sử dụng database. Đóng pool `mssql` trước khi DROP.

Nếu bất kỳ kịch bản nào FAIL: dừng harness ngay, giữ nguyên database để Claude kiểm tra, không xóa.

DROP lần cuối khi kết thúc harness chỉ được thực hiện khi toàn bộ kịch bản đã PASS, và vẫn phải thỏa điều kiện 1–3 và 5.

### 4.3. Cấm chạy trực tiếp script SQL trong repository

Các script hiện tại có lệnh `USE [GocDanSinh]`, `USE [master]` và lệnh kiểm tra tên database thực tế.

Vì vậy, tuyệt đối không đưa trực tiếp các tệp trong `sql/` cho `sqlcmd`, kể cả khi đã dùng `-d GocDanSinh_Test1b`.

Harness phải:

1. Đọc nội dung script nguồn: bản hiện tại trong repository, hoặc bản schema cũ qua `git show 58a372d:sql/<tệp>`.
2. Tạo bản sao vào thư mục tạm ngoài repository.
3. Thay token phân biệt hoa thường `\bGocDanSinh\b` thành `GocDanSinh_Test1b`.
4. Kiểm tra lại toàn bộ bản sao.
5. Nếu còn bất kỳ token `GocDanSinh` độc lập nào, dừng ngay.
6. Chỉ thực thi bản sao đã chuyển đổi.

Không chỉnh sửa nội dung SQL gốc chỉ để phục vụ harness.

Không thay đổi tên các role viết thường như `gocdansinh_reader` và `gocdansinh_workflow`.

### 4.4. Quy định sqlcmd

Các lệnh dùng database thử nghiệm phải có đầy đủ:

```bash
-S localhost -E -C -d GocDanSinh_Test1b -b
```

Riêng thao tác CREATE DATABASE, DROP DATABASE và kiểm tra tồn tại/extended property trước khi tạo:

```bash
-S localhost -E -C -d master -b
```

Không được thực thi bất kỳ script SQL nguyên bản nào trong repository.

Ghi nguyên văn từng lệnh đã thực thi vào log.

Không ghi mật khẩu hoặc chuỗi kết nối chứa thông tin xác thực vào log.

### 4.5. Hai lượt kiểm tra database thực tế

Theo P3, được phép đúng hai lượt truy vấn chỉ đọc trên database `GocDanSinh`:

- Lượt 1: trước khi chạy harness.
- Lượt 2: sau khi chạy harness.

Mỗi lượt thu thập:

- `COUNT(*)` từ `sys.tables`.
- `COUNT(*)` từ `sys.foreign_keys`.
- `MAX(modify_date)` từ `sys.objects`.

Không thực hiện bất kỳ truy vấn nào khác trên database này.

Hai kết quả phải giống hệt nhau.

Đây là dấu vân tay cấu trúc và siêu dữ liệu database. Không được mô tả nó là bằng chứng kiểm tra toàn bộ dữ liệu bản ghi.

Ngoài hai lượt này, không kết nối database `GocDanSinh` dưới bất kỳ hình thức nào.

Nếu không thể xác định chính xác môi trường, dừng.

---

## 5. Q-DB-02 – ĐỒNG BỘ 8 TRẠNG THÁI

### 5.1. Nguồn sự thật duy nhất

Biến `ALLOWED_ANSWER_STATUSES` trong tệp `src/feedback/feedback.logic.ts`.

Danh sách hiện được xác định:

```text
SAFETY_GUIDANCE
NEEDS_CLARIFICATION
OUT_OF_SCOPE
RETRIEVAL_ONLY
AI_GENERATED
PROVIDER_UNAVAILABLE
INSUFFICIENT_EVIDENCE
UNKNOWN
```

Phải mở tệp và đối chiếu trực tiếp trước khi viết SQL.

Nếu khác danh sách trên:

- Dừng Q-DB-02.
- Không tự chọn danh sách khác.
- Không sửa backend.
- Báo cáo Claude và Project Owner.

Không chỉnh sửa `src/feedback/feedback.logic.ts` hoặc các tệp `src/` khác.

### 5.2. Tạo SQL/12

Tạo tệp `sql/12_Mo_Rong_Trang_Thai_Phan_Hoi.sql` với các yêu cầu:

1. Có chú thích mục đích.
2. Có yêu cầu sao lưu.
3. Nêu rõ thứ tự chạy sau SQL/10 và SQL/11.
4. Có transaction.
5. Có `SET XACT_ABORT ON`.
6. Kiểm tra đúng database trước khi thay đổi, theo quy ước `sql/11`: `USE [GocDanSinh]` và `IF DB_NAME() <> N'GocDanSinh' THROW ...`.
7. Nếu bảng `dbo.assistant_feedback` chưa tồn tại, trả về `SKIP` và kết thúc thành công.
8. Nếu bảng tồn tại, liệt kê toàn bộ CHECK constraint trên bảng có `definition` tham chiếu `answer_status` (qua `sys.check_constraints`).
9. Phân loại từng constraint trước khi xóa, theo đúng quy tắc dưới đây.

**Quy tắc phân loại (bắt buộc, không tự diễn giải):**

- SQL Server lưu `IN (...)` thành dạng `([answer_status]=N'A' OR [answer_status]=N'B' OR ...)`.
- Constraint là **thuần** khi: sau khi bỏ mọi vế `[answer_status]=N'<giá trị>'`, mọi từ `OR`, mọi dấu ngoặc và mọi khoảng trắng khỏi `definition`, phần còn lại là chuỗi rỗng.
- Constraint là **kết hợp** khi phần còn lại khác rỗng.
- Nếu có **bất kỳ** constraint kết hợp nào: `THROW` với thông báo nêu tên constraint, ROLLBACK toàn bộ. Không DROP constraint nào, không tự viết lại hay tách điều kiện nghiệp vụ.
- Chỉ khi mọi constraint tìm được đều thuần: DROP từng cái bằng dynamic SQL dùng `QUOTENAME`.

Hiện `sql/10` dòng 27 và `sql/11` dòng 145 chỉ có một constraint thuần. Không có constraint kết hợp nào trong repository.

Sau khi xử lý các constraint cũ:

- Tạo `CK_assistant_feedback_status`.
- Dùng đúng 8 trạng thái.
- Dùng `WITH CHECK`.
- Xác nhận constraint được bật (`is_disabled = 0`).
- Xác nhận constraint ở trạng thái trusted (`is_not_trusted = 0`).
- Xác nhận chỉ còn một constraint chuẩn kiểm soát danh sách trạng thái.

Nếu dữ liệu hiện có vi phạm:

- Script phải ROLLBACK.
- Giữ nguyên dữ liệu và constraint cũ.
- Không UPDATE.
- Không DELETE.
- Không tự động sửa nhãn trạng thái.

Script phải chạy lại nhiều lần mà không tạo constraint trùng lặp.

### 5.3. Chỉnh sửa SQL/10 và SQL/11

Chỉ thay danh sách trạng thái trong `CK_assistant_feedback_status` của hai tệp:

- `sql/10_Tao_Bang_Phan_Hoi_Tro_Ly.sql` (dòng 27)
- `sql/11_Schema_Bo_Sung_RSS.sql` (dòng 145)

Không sửa logic khác hoặc bất kỳ phần nào ngoài phạm vi.

### 5.4. Kiểm thử offline

Tạo `tools/test-sql-feedback-status.cjs`. Tệp này:

- Đọc tập giá trị CHECK trong SQL/10, SQL/11 và SQL/12.
- So sánh với `ALLOWED_ANSWER_STATUSES`.
- Phát hiện trạng thái thiếu, thừa hoặc trùng.
- Báo lỗi nếu ba tập không giống nhau.

Thêm tên test vào `tools/run-offline-tests.cjs`.

Không thêm package.

### 5.5. Harness kiểm thử SQL trực tiếp

Tạo `tools/sql-test/q-db-02-harness.cjs`.

Thêm đúng một script vào `package.json`:

```json
"test:sql-feedback-status-live": "node tools/sql-test/q-db-02-harness.cjs"
```

Harness phải:

- Chỉ dùng `GocDanSinh_Test1b`.
- Kiểm tra tên database chính xác trước khi kết nối.
- Kiểm tra extended property `gds_test_harness` và `gds_test_run_id`.
- Dùng Windows Authentication.
- Không đọc `.env`.
- Không dùng `DatabaseService`.
- Không khởi động backend.
- Không cài package mới.

Nếu không có quyền CREATE DATABASE hoặc thiếu driver cần thiết, dừng và báo cáo. Không tự cài thêm phần mềm hoặc thay đổi cấu hình máy.

### 5.6. Các kịch bản kiểm thử bắt buộc

Collation của server là `Vietnamese_CI_AS` (không phân biệt hoa thường; Claude đã xác minh). DB thử nghiệm tạo không kèm `COLLATE` nên kế thừa collation này. Harness phải ghi collation thực tế của DB thử nghiệm vào log.

| ID | Nội dung | Kỳ vọng |
|---|---|---|
| T-U1 | Dựng schema cũ từ commit `58a372d` (`sql/01` → `sql/03` → `sql/10`), chèn 4 trạng thái cũ, lưu số dòng và checksum | Dựng thành công |
| T-U2 | Chạy SQL/12 mới | Đúng một CHECK constraint, bật, trusted; số dòng và checksum không đổi |
| T-U3 | Chạy lại SQL/12 hai lần | Không lỗi, không tạo constraint trùng, dữ liệu không đổi |
| T-U4 | INSERT trực tiếp cả 8 trạng thái | 8/8 thành công |
| T-U5 | INSERT `INVALID_X`, chuỗi rỗng và `ai_generated` | `INVALID_X` và chuỗi rỗng bị từ chối (lỗi 547). `ai_generated` **được chấp nhận** do collation `Vietnamese_CI_AS`: ghi nhận collation và kết quả, **không tính là FAIL**, **không** thêm `COLLATE` hay sửa constraint |
| T-N1 | Dựng database mới bằng SQL/01, SQL/03, SQL/10 mới | CHECK có đúng 8 giá trị |
| T-N2 | Dựng database mới bằng SQL/01, SQL/11 mới, không chạy SQL/10 | CHECK do SQL/11 tạo có đúng 8 giá trị |
| T-N3 | Chạy tuần tự SQL/01, SQL/03, SQL/10, SQL/11, SQL/12 | SQL/11 bỏ qua bảng đã có; SQL/12 thành công; đúng một constraint |
| T-M1 | Chạy SQL/12 khi bảng phản hồi chưa tồn tại | `SKIP`, exit 0, không tạo bảng |
| T-X1 | Nhiều constraint thuần kiểm soát `answer_status`, gồm cả constraint tên khác | Sau script chỉ còn một constraint tên chuẩn |
| T-X2 | Constraint kết hợp, ví dụ `CHECK (answer_status IN (N'AI_GENERATED') OR vote = N'helpful')` | SQL/12 `THROW` nêu tên constraint; ROLLBACK; constraint kết hợp và dữ liệu giữ nguyên; không tạo `CK_assistant_feedback_status` mới |
| T-R1 | Tắt constraint, chèn `LEGACY_X`, chạy SQL/12 | ROLLBACK; dữ liệu và constraint cũ giữ nguyên |
| T-B1 | FeedbackService thật trên schema mới với đủ 8 trạng thái | 8/8 `ok: true`; đúng 8 dòng |
| T-B2 | Đối chứng trên schema cũ | 4 trạng thái mới bị từ chối với lỗi 547 |
| T-S1 | Kiểm thử offline đối chiếu 3 tệp SQL với danh sách backend | PASS |
| T-F1 | Đối chiếu dấu vân tay cấu trúc DB thực tế trước và sau harness | Giống hệt nhau |

Khi kịch bản cần schema mới, dựng lại database theo đúng mục 4.2.

### 5.7. Kiểm thử tích hợp FeedbackService

Đối với T-B1 và T-B2:

- Đọc `tools/test-feedback.cjs` để dùng cách transpile tương tự.
- Nạp `src/feedback/feedback.service.ts` và `src/feedback/feedback.logic.ts`.
- Dùng FeedbackService thật.
- Tiêm `db.request()` từ pool `mssql/msnodesqlv8`.
- Connection string phải chỉ định cứng database `GocDanSinh_Test1b`.
- Không dùng `DatabaseService`.
- Không khởi động backend.
- Assert tên database trước khi kết nối.
- Không dùng `.env`.

Luồng kiểm thử: `issue → verify → submit → INSERT`.

T-B1:

- Tám trạng thái phải trả về `ok: true`.
- Database có đúng tám dòng tương ứng.
- Không có lỗi INSERT.

T-B2:

- Bốn trạng thái cũ được phép phải thành công.
- Bốn trạng thái mới `SAFETY_GUIDANCE`, `NEEDS_CLARIFICATION`, `OUT_OF_SCOPE`, `UNKNOWN` phải thất bại với lỗi SQL 547.

Phải báo cáo rõ giới hạn: kiểm thử đi qua FeedbackService và tầng INSERT thật, không đi qua tầng HTTP.

### 5.8. README và tài liệu bắt đầu

Chỉ bổ sung bước 7 vào mục thứ tự chạy SQL trong `README.md` và `docs/README_BAT_DAU.md`. Nội dung:

- SQL/12 chạy sau SQL/11.
- Dùng để nâng cấp database đã có.
- Giải thích thứ tự áp dụng.

Không viết lại toàn bộ README.

### 5.9. Phạm vi tệp Q-DB-02

Được tạo:

```text
sql/12_Mo_Rong_Trang_Thai_Phan_Hoi.sql
tools/test-sql-feedback-status.cjs
tools/sql-test/q-db-02-harness.cjs
```

Được sửa:

```text
sql/10_Tao_Bang_Phan_Hoi_Tro_Ly.sql
sql/11_Schema_Bo_Sung_RSS.sql
tools/run-offline-tests.cjs
package.json
README.md
docs/README_BAT_DAU.md
```

Chỉ đọc:

```text
src/feedback/*
tools/test-feedback.cjs
sql/01
sql/03
src/assistant/assistant.service.ts
```

Không sửa mã nguồn backend.

### 5.10. Nghiệm thu Q-DB-02

Tất cả kịch bản từ T-U1 đến T-F1 phải PASS, bao gồm T-S1 và T-X2. T-U5 tính PASS theo kỳ vọng ở mục 5.6.

Kiểm thử:

```bash
npm run test:offline
npx tsc --noEmit -p tsconfig.json
npm run test:sql-feedback-status-live
```

Kết quả cần đạt:

- Offline: 35/35.
- TypeScript: exit code 0.
- SQL live: toàn bộ kịch bản PASS.
- Dấu vân tay cấu trúc DB thực tế trước và sau giống nhau.
- Có bằng chứng T-B2 tái hiện được lỗi tương thích cũ.
- Không mất dữ liệu.
- Không có thay đổi ngoài phạm vi.

Sau khi đạt, review diff và tạo commit:

```text
Q-DB-02: Synchronize feedback status constraints
```

Chỉ commit các tệp thuộc phạm vi Q-DB-02.

---

# PHẦN B – Q-FIX-01

## 6. MỤC TIÊU

Khắc phục G1 và G2 đã được xác định trong `REVIEW_DOT1.md`.

Không mở rộng sang thay đổi thuật toán RAG hoặc tái cấu trúc kiến trúc.

Chỉ bắt đầu sau khi Q-DB-02 đã được nghiệm thu và commit.

## 7. G1 – KHÔNG ĐƯỢC BIẾN LỖI CHROMADB THÀNH KẾT QUẢ RỖNG

### 7.1. Các vị trí cần xử lý

**Vị trí 1** – `tools/law_rag/hybrid_search.py`, `DenseChromaRetriever.search`. Hiện tượng:

```python
try:
    self._collection.query(...)
except Exception:
    return []
```

Yêu cầu:

- Không trả danh sách rỗng khi query lỗi.
- Tạo `RetrievalError(RuntimeError)`.
- Giữ nguyên lỗi gốc qua `raise ... from exc`.

**Vị trí 2** – `DenseChromaRetriever.search` khi `not self.available`.

Yêu cầu:

- Không trả `[]`.
- Ném `RetrievalError` kèm thông tin nguyên nhân.

**Vị trí 3** – `tools/law_rag/search.py`. Hiện tượng:

```python
try:
    res = collection.query(**q)
except Exception:
    return
```

Yêu cầu:

- Không âm thầm bỏ qua lỗi.
- Chuyển lỗi thành `RetrievalError`.
- Giữ thông tin lỗi gốc.

### 7.2. eval_hit5

Trong `tools/law_rag/eval_hit5.py`:

- Không tính Hit@5 cho phương pháp cần dense nếu retriever lỗi.
- Không tính Hit@5 khi retriever không sẵn sàng.
- Không biến lỗi thành Hit@5 = 0%.
- Thông báo rõ phương pháp nào bị lỗi.
- CLI trả exit code khác 0 khi phương pháp cần dense không thể đánh giá.

Bổ sung tham số `dense_retriever=None` để có thể tiêm retriever giả khi kiểm thử.

Không thay đổi:

- Công thức Hit@5.
- Công thức MRR.
- Mặc định `--only-verified`.
- RRF.

### 7.3. Quy tắc CLI

Khi truy xuất thất bại:

- In `RETRIEVAL_ERROR: ...` ra stderr.
- Exit code 2.

Khi truy xuất thành công nhưng không có kết quả:

- Exit code 0.
- In một dòng INFO ra stderr, nêu số đoạn trong corpus và số đoạn bị loại vì chưa duyệt.

Ví dụ:

```text
INFO: 0 kết quả; corpus=<N> đoạn, loại vì chưa duyệt=<M>
```

Không được coi hai tình huống này là một.

Với `hybrid_search.py`, giữ cơ chế kiểm tra `available`, nhưng thông báo lỗi và exit code phải thống nhất theo các yêu cầu trên.

### 7.4. Kiểm tra bm25_search.py

Trước khi sửa `tools/law_rag/bm25_search.py`, xác minh:

- Tệp có phụ thuộc ChromaDB hay không.
- Có đường xử lý lỗi truy xuất nào đang bị biến thành kết quả rỗng hay không.

Nếu BM25 độc lập và không có lỗi thuộc G1:

- Không sửa chỉ để đồng bộ hình thức.
- Ghi rõ lý do không sửa trong báo cáo.

Nếu phát hiện lỗi tương ứng, chỉ sửa trong phạm vi G1 và phải bổ sung kiểm thử.

Không làm thay đổi hành vi BM25 hợp lệ.

## 8. KIỂM THỬ G1

Bổ sung vào `tools/law_rag/test_search.py`. Chỉ dùng đối tượng giả, không cần ChromaDB thật, mô hình hoặc mạng.

| ID | Kịch bản | Kỳ vọng |
|---|---|---|
| T-G1a | Collection giả trả 2 kết quả verified | 2 kết quả |
| T-G1b | Collection giả trả danh sách rỗng | `[]`, không lỗi |
| T-G1c | Kết quả có `verified=false` khi chỉ lấy verified | `[]`, không lỗi |
| T-G1d | `Collection.query` ném `RuntimeError` | Ném `RetrievalError`, giữ `__cause__` |
| T-G1e | Retriever có `available=False` | Ném `RetrievalError` |
| T-G1f | `evaluate` với dense retriever giả ném lỗi | Không có `hit_at_5 = 0.0` |
| T-G1g | `evaluate` với `bm25_whitespace` | Hoạt động như trước |
| T-G1h | CLI `search.py`/`hybrid_search.py` khi truy xuất lỗi | Exit 2, stderr chứa `RETRIEVAL_ERROR` |

Tất cả phải PASS.

## 9. G2 – CẬP NHẬT README

Chỉ sửa mục "Dựng chỉ mục tìm kiếm" trong `README.md` và `docs/CAI_DAT_RAG_GOC_DAN_SINH.md`.

Nội dung phải giải thích đầy đủ:

1. Mặc định chỉ trả về các đoạn `verified=true`.
2. Số liệu 389/389 đoạn chưa duyệt là số liệu tại lần kiểm tra ngày 15/12/2026, không phải giá trị cố định hay cam kết về dữ liệu hiện tại.
3. Kết quả rỗng hợp lệ có exit 0 và dòng INFO.
4. Lỗi truy xuất có exit 2 và `RETRIEVAL_ERROR`.

Giải thích rằng kết quả rỗng khi chưa có dữ liệu được duyệt là hành vi đúng theo thiết kế.

Không hướng dẫn tắt bộ lọc đã duyệt để tạo ra kết quả.

Không sửa các phần README ngoài phạm vi.

Bảo đảm thay đổi của Q-DB-02 trong README được giữ nguyên.

## 10. PHẠM VI TỆP Q-FIX-01

Được sửa:

```text
tools/law_rag/hybrid_search.py
tools/law_rag/search.py
tools/law_rag/bm25_search.py (chỉ khi xác minh cần thiết)
tools/law_rag/eval_hit5.py
tools/law_rag/test_search.py
README.md
docs/CAI_DAT_RAG_GOC_DAN_SINH.md
```

Không chỉnh sửa:

```text
tools/eval/metrics.py
src/*
sql/*
package.json
```

Không thay đổi kiến trúc tổng thể.

## 11. NGHIỆM THU Q-FIX-01

Chạy:

```bash
.venv\Scripts\python -m unittest discover -s tools/law_rag -p "test_*.py"
.venv\Scripts\python -m unittest discover -s tools/eval -p "test_*.py"
```

Điều kiện:

- T-G1a đến T-G1h PASS.
- Toàn bộ test Law RAG PASS.
- Số test Law RAG lớn hơn 14.
- Test Evaluation vẫn PASS, tối thiểu 8 test hiện có.
- README đáp ứng đủ bốn yêu cầu G2.
- Không thay đổi công thức Hit@5/MRR.
- Không làm hỏng BM25 hoặc RRF.

Sau khi đạt, tạo commit riêng:

```text
Q-FIX-01: Fix retrieval error handling and evaluation
```

---

# PHẦN C – KIỂM SOÁT CHẤT LƯỢNG CHUNG

## 12. LOG KIỂM THỬ

Tất cả log lưu tại `.agent-workspace/logs/`, đặt tên theo quy tắc:

```text
dot1b_<ten_kiem_thu>.log
```

Mỗi log phải chứa:

1. Lệnh đã chạy.
2. Thời điểm chạy.
3. Exit code.
4. Stdout.
5. Stderr.
6. Kết luận PASS / FAIL / NOT RUN.

Không được ghi PASS nếu chưa chạy thực tế.

Nếu lệnh không chạy được, ghi rõ:

- Nguyên nhân.
- Điều kiện còn thiếu.
- Nội dung đã kiểm chứng.
- Nội dung chưa kiểm chứng.

Không ghi mật khẩu, API key hoặc nội dung `.env` vào log.

Không commit log.

## 13. KIỂM TRA TRƯỚC MỖI COMMIT

Chạy:

```bash
git diff
git diff --cached
git status --short
```

Chỉ cho phép những tệp thuộc TASK tương ứng.

Không được có:

- `.env`
- `data/law_rag/chroma/`
- `.venv/`
- `dist/`
- `__pycache__/`
- `.agent-workspace/*`
- Dữ liệu thật.
- Các tệp ngoài phạm vi chưa được phê duyệt.

Nếu có tệp ngoài phạm vi:

- Không tự xóa.
- Không tự hoàn nguyên.
- Không đưa vào commit.
- Báo cáo rõ nguyên nhân.

## 14. GIỚI HẠN VÒNG SỬA

Nếu một lỗi vẫn tồn tại sau hai vòng sửa:

- Dừng xử lý lỗi đó.
- Không tiếp tục lặp.
- Ghi nguyên nhân.
- Đưa ra bằng chứng.
- Đề xuất phương án tiếp theo.

Không che giấu lỗi để đạt điều kiện commit.

## 15. KIỂM TRA HỒI QUY CUỐI

Sau khi hoàn thành cả hai TASK, chạy đầy đủ:

```bash
npm run test:offline

npx tsc --noEmit -p tsconfig.json

.venv\Scripts\python -m unittest discover -s tools/law_rag -p "test_*.py"

.venv\Scripts\python -m unittest discover -s tools/eval -p "test_*.py"

npm run test:sql-feedback-status-live
```

Đây là bốn nhóm kiểm thử hồi quy phần mềm và một lượt kiểm thử SQL live trên database thử nghiệm. Lượt SQL live này là một lần chạy harness mới, nên áp dụng lại toàn bộ mục 4, gồm cả hai lượt dấu vân tay P3 của riêng lần chạy đó.

Mỗi lệnh có log riêng.

Không bỏ qua bất kỳ lệnh nào.

Không thay thế kiểm thử thực tế bằng nhận định rằng mã nguồn có vẻ đúng.

---

# PHẦN D – BÁO CÁO BÀN GIAO

## 16. BÁO CÁO Q-DB-02

Dùng mẫu:

```text
### Q-DB-02 – XONG | MỘT PHẦN | DỪNG

- Commit hash:
- Tệp tạo mới:
- Tệp chỉnh sửa:
- Nội dung thay đổi:
- Đối chiếu 8 trạng thái (nguồn → kết quả):
- Phân loại CHECK constraint cũ:
- Các constraint được giữ lại:
- Các constraint được thay thế:
- Kịch bản T-U1 đến T-F1: PASS / FAIL / NOT RUN
- T-U5: collation thực tế và kết quả ai_generated:
- T-X2: Bằng chứng dừng an toàn, constraint kết hợp được giữ nguyên:
- T-B1: Kết quả 8/8:
- T-B2: Kết quả đối chứng:
- Database thử nghiệm:
- run_id:
- Bằng chứng tạo DB (mỗi lần tạo):
- Extended property:
- Kết quả kiểm tra token:
- Lệnh sqlcmd:
- Kết quả chạy lại SQL/12:
- Dấu vân tay cấu trúc DB thực tế trước/sau:
- Database thử nghiệm đã được xử lý thế nào:
- Log:
- Vấn đề còn tồn tại:
- Quyết định cần Project Owner:
```

## 17. BÁO CÁO Q-FIX-01

```text
### Q-FIX-01 – XONG | MỘT PHẦN | DỪNG

- Commit hash:
- Tệp tạo mới:
- Tệp chỉnh sửa:
- Nguyên nhân lỗi tại từng vị trí:
- Cách khắc phục:
- RetrievalError:
- Xử lý available=False:
- Xử lý lỗi query:
- Xử lý eval_hit5:
- BM25 có thay đổi hay không và lý do:
- T-G1a đến T-G1h: PASS / FAIL / NOT RUN
- G2: PASS / FAIL / NOT RUN
- README đã cập nhật:
- Kết quả kiểm thử Law RAG:
- Kết quả kiểm thử Evaluation:
- Log:
- Vấn đề còn tồn tại:
```

## 18. TỔNG KẾT ĐỢT 1B

```text
### TỔNG KẾT ĐỢT 1B

1. TASK hoàn thành:
2. TASK chưa hoàn thành:
3. Commit Q-DB-02:
4. Commit Q-FIX-01:
5. Số kiểm thử PASS:
6. Số kiểm thử FAIL:
7. Số kiểm thử NOT RUN:
8. Kết quả TypeScript:
9. Kết quả offline:
10. Kết quả SQL live:
11. Kết quả kiểm thử Law RAG:
12. Kết quả kiểm thử Evaluation:
13. Tình trạng database thử nghiệm:
14. Bằng chứng database thực tế không bị thay đổi về cấu trúc:
15. Lỗi còn tồn tại:
16. Thay đổi ngoài phạm vi:
17. git status --short:
18. git log --oneline main..HEAD:
19. Đề xuất merge: ĐỦ / CHƯA ĐỦ điều kiện.
20. Bằng chứng cho đề xuất.
```

## 19. QUYỀN HẠN SAU KHI HOÀN THÀNH

Sau khi hai TASK hoàn thành:

- Không push.
- Không merge.
- Không chuyển sang nhánh main.
- Không triển khai production.
- Không chạy migration trên database thực tế.
- Không tự ý xử lý các TASK tiếp theo.

Chờ Claude Code thực hiện review độc lập. Claude sẽ kiểm tra:

- Git diff từng commit.
- Nội dung từng tệp thay đổi.
- Log kiểm thử.
- Bằng chứng SQL.
- Bằng chứng an toàn database.
- Các tiêu chí nghiệm thu.
- Các thay đổi ngoài phạm vi.

Sau đó Claude báo cáo Project Owner.

**Project Owner là người duy nhất quyết định nghiệm thu cuối cùng, cho phép merge và cho phép migration database thực tế.**

---

## 20. NGUYÊN TẮC CUỐI CÙNG

Chất lượng và tính an toàn quan trọng hơn tốc độ hoàn thành.

Không được:

- Tự suy đoán khi thiếu bằng chứng.
- Tự mở rộng phạm vi.
- Tự thay đổi kiến trúc.
- Tự sửa dữ liệu thật.
- Bỏ qua kiểm thử.
- Báo cáo thành công khi chưa thực hiện.
- Che giấu lỗi.
- Tự merge hoặc push.

Nếu phát hiện bất kỳ mâu thuẫn nào giữa thiết kế, mã nguồn và môi trường thực tế:

**DỪNG – GHI NHẬN – BÁO CÁO – CHỜ QUYẾT ĐỊNH.**

Không tự đưa ra quyết định vượt quá quyền hạn.

**Kết thúc nhiệm vụ bằng báo cáo có bằng chứng, không phải bằng tuyên bố đã hoàn thành.**
