# PLAN_DOT1B — Phân tích và kế hoạch Đợt 1b

Technical Lead, 15/12/2026. Trạng thái: **P2–P5 đã được Project Owner duyệt; bổ sung A–D đã được duyệt (15/12/2026). P1 (thực thi) chờ xác nhận riêng `P1: DUYỆT THỰC THI ĐỢT 1B`.** Prompt chính thức: `HANDOFF_DOT1B.md`; khi có khác biệt, HANDOFF là bản quyết định.
Cơ sở: `REVIEW_DOT1.md` (B1, G1, G2) và yêu cầu Đợt 1b của Project Owner.

## 1. Trạng thái Git đã xác minh

| Mục | Giá trị |
|---|---|
| Nhánh hiện tại | `dot1-ky-thuat` |
| `main` | `58a372d` |
| Commit `main..dot1-ky-thuat` | 6 (`cdaee06`, `7d3e38a`, `2c31cb8`, `14278b6`, `85b3f24`, `eda6981`) |
| Thay đổi chưa commit | `M .agent-workspace/TASK_QUEUE.md`, `?? .agent-workspace/REVIEW_DOT1.md`, cộng thêm tệp mới `?? .agent-workspace/PLAN_DOT1B.md` và `?? .agent-workspace/HANDOFF_DOT1B.md` |
| Nguồn gốc các thay đổi | Đều do Claude (Technical Lead) viết trong lúc review Đợt 1 và lập kế hoạch Đợt 1b. Không có mã nguồn. |

Đề xuất (P4): Project Owner commit 4 tệp điều phối này thành **một commit riêng** (`DOCS: review Đợt 1 và kế hoạch Đợt 1b`) **trước khi** Antigravity bắt đầu. Khi đó working tree sạch, và mọi thay đổi Antigravity tạo ra sẽ tách biệt rõ ràng. Nếu không commit, prompt vẫn cấm Antigravity stage hoặc sửa các tệp này.

## 2. Danh sách trạng thái đã xác minh

| Nguồn | Nội dung |
|---|---|
| `src/feedback/feedback.logic.ts` `ALLOWED_ANSWER_STATUSES` (nhánh, commit `2c31cb8`) | `SAFETY_GUIDANCE`, `NEEDS_CLARIFICATION`, `OUT_OF_SCOPE`, `RETRIEVAL_ONLY`, `AI_GENERATED`, `PROVIDER_UNAVAILABLE`, `INSUFFICIENT_EVIDENCE`, `UNKNOWN` (8) |
| `src/assistant/assistant.service.ts` (các trạng thái thực sự trả về) | `SAFETY_GUIDANCE`, `NEEDS_CLARIFICATION`, `OUT_OF_SCOPE`, `RETRIEVAL_ONLY`, `AI_GENERATED`, `PROVIDER_UNAVAILABLE` (6). `OUT_OF_SCOPE` được gán qua biểu thức `scope === 'OUT_OF_SCOPE' ? 'OUT_OF_SCOPE' : 'NEEDS_CLARIFICATION'` |
| `TASK_QUEUE.md` Q-BE-03 | "đủ 6 trạng thái của trợ lý (+ `INSUFFICIENT_EVIDENCE` nếu D4 duyệt); giá trị lạ → nhãn riêng `UNKNOWN`" |
| CHECK hiện tại `sql/10:27`, `sql/11:145` | `AI_GENERATED`, `RETRIEVAL_ONLY`, `PROVIDER_UNAVAILABLE`, `INSUFFICIENT_EVIDENCE` (4) |

**Kết luận: các nguồn thống nhất, không cần dừng.** 8 = 6 trạng thái trợ lý + `INSUFFICIENT_EVIDENCE` + `UNKNOWN`. 4 giá trị cũ đều nằm trong 8, nên dữ liệu đang có vẫn hợp lệ sau nâng cấp. Độ dài lớn nhất 21 ký tự, nhỏ hơn `NVARCHAR(32)`.

Ghi chú cho báo cáo (không phải lỗi): (1) Q-BE-03 giữ `INSUFFICIENT_EVIDENCE` trước khi D4 được duyệt. Việc này hợp lệ, vì giá trị đã có trong CHECK cũ và cần cho tương thích ngược. (2) Các dòng phản hồi cũ mang nhãn `INSUFFICIENT_EVIDENCE` có thể là trạng thái khác bị ép nhãn trước Q-BE-03. DB trên máy chưa có bảng này nên hiện chưa có dữ liệu bị ảnh hưởng. (3) `public/js/gds-feedback-admin.js:17` hiển thị trạng thái thô, không cần sửa.

**Nguồn sự thật duy nhất:** `ALLOWED_ANSWER_STATUSES`. Test offline mới bắt buộc 3 tệp SQL phải có đúng tập giá trị này.

## 3. Rủi ro an toàn dữ liệu phát hiện khi lập kế hoạch (quan trọng)

1. `sql/10` dòng 1 và `sql/11` dòng 22 có `USE [GocDanSinh];`. `sql/11` còn có `THROW` nếu `DB_NAME() <> N'GocDanSinh'`. `sql/01` dòng 40–48 có `USE [master]` → `IF DB_ID(N'GocDanSinh') IS NULL CREATE DATABASE` → `USE [GocDanSinh]`.
   → **Chạy nguyên văn các script này bằng `sqlcmd -d <DB_thử_nghiệm>` vẫn sẽ thực thi trên DB thật `GocDanSinh`.** Với `sql/01`, vì DB thật đã tồn tại, script sẽ chạy toàn bộ phần tạo bảng lên DB thật.
2. Máy chỉ có **một instance SQL Server** (`MSSQLSERVER`, Developer 16.0). Instance này chứa DB thật `GocDanSinh` và DB của các dự án khác (`DanSinhAI_v4_1`, `ktx5s_db`, `TextSenseDB`, `HateXplainDB`). Không có LocalDB hay instance phụ.
3. `src/database/database.service.ts` bắt buộc `DB_DATABASE=GocDanSinh`, nên backend không thể kết nối DB thử nghiệm mang tên khác nếu không sửa mã.

**Biện pháp bắt buộc (đưa vào prompt):**
- DB thử nghiệm tên cố định `GocDanSinh_Test1b`, trên instance `localhost`. Phải được Project Owner phê duyệt (P2).
- Không bao giờ đưa trực tiếp tệp trong `sql/` cho `sqlcmd`. Harness sinh **bản sao đã chuyển đổi** vào thư mục tạm: thay token phân biệt hoa thường `\bGocDanSinh\b` → `GocDanSinh_Test1b`. Trước khi thực thi, harness **kiểm lại bản sao không còn token `\bGocDanSinh\b`**; nếu còn thì dừng. Tên role `gocdansinh_reader`/`gocdansinh_workflow` viết thường, không bị ảnh hưởng.
- `sqlcmd` luôn chạy với `-d GocDanSinh_Test1b -b` (dừng khi có lỗi). Chỉ `CREATE`/`DROP DATABASE` đúng tên `GocDanSinh_Test1b`.
- **(A) Vòng đời DB thử nghiệm.** Đầu lần chạy, harness sinh một `run_id` ngẫu nhiên (UUID). Nếu `GocDanSinh_Test1b` đã tồn tại khi bắt đầu lần chạy thì DỪNG: không xóa, không dùng lại, không gắn property để hợp thức hóa. Mỗi lần tạo DB, harness gắn ngay 2 extended property: `gds_test_harness = 1` và `gds_test_run_id = <run_id>`. Harness được **DROP rồi tạo lại** DB giữa các kịch bản, nhưng chỉ khi: (1) kịch bản trước đã PASS; (2) tên đúng `GocDanSinh_Test1b`; (3) cả 2 property có mặt và `gds_test_run_id` khớp `run_id` hiện tại; (4) không còn kết nối khác vào DB. Kịch bản nào FAIL thì dừng ngay và giữ nguyên DB để Claude kiểm tra. DROP lần cuối chỉ khi mọi kịch bản PASS.
- (P3) Dấu vân tay chỉ đọc của DB thật **trước và sau** khi chạy harness: số bảng, số FK, `MAX(modify_date)` trong `sys.objects`. Hai lần phải giống hệt nhau, chứng minh DB thật không bị chạm.
- Test backend (tiêu chí 8) **không qua `DatabaseService`**. Harness nạp `FeedbackService` thật (transpile như `tools/test-feedback.cjs`) và tiêm vào một `db.request()` trỏ tới pool `mssql` (msnodesqlv8, Trusted_Connection) kết nối `GocDanSinh_Test1b`. Đây là đúng đường mã `issue → verify → submit → INSERT`. HTTP 500 chỉ phát sinh khi INSERT lỗi, nên kiểm được INSERT là kiểm được lỗi này. Giới hạn: không đi qua tầng HTTP. Ghi rõ điều này trong báo cáo.

## 4. Thiết kế Q-DB-02

**`sql/12_Mo_Rong_Trang_Thai_Phan_Hoi.sql`** (theo quy ước của `sql/11`):
- Đầu tệp: chú thích mục đích, yêu cầu sao lưu, thứ tự chạy (sau 10/11). Sau đó `USE [GocDanSinh]; GO`, `SET XACT_ABORT ON`, `IF DB_NAME() <> N'GocDanSinh' THROW ...`.
- Nếu `dbo.assistant_feedback` chưa tồn tại: `SELECT N'SKIP - ...'` rồi kết thúc, không lỗi, không tạo bảng.
- Nếu đã tồn tại, trong một transaction: liệt kê các CHECK constraint trên `dbo.assistant_feedback` có `definition` tham chiếu `answer_status` (qua `sys.check_constraints`; đây là constraint cấp bảng nên `parent_column_id = 0`, không lọc theo cột được), rồi **phân loại (C)**:
  - SQL Server lưu `IN (...)` thành `([answer_status]=N'A' OR [answer_status]=N'B' OR ...)`.
  - **Thuần**: sau khi bỏ mọi vế `[answer_status]=N'<giá trị>'`, mọi từ `OR`, mọi dấu ngoặc và khoảng trắng, phần còn lại của `definition` là chuỗi rỗng.
  - **Kết hợp** (còn lại bất kỳ thứ gì khác): script `THROW` với tên constraint, ROLLBACK, **không** DROP và **không** tự viết lại điều kiện nghiệp vụ.
  - Chỉ khi mọi constraint tìm được đều thuần: DROP từng cái bằng dynamic SQL dùng `QUOTENAME`, sau đó `ADD CONSTRAINT CK_assistant_feedback_status CHECK (answer_status IN (8 giá trị))` dạng mặc định `WITH CHECK`.
  - Hiện `sql/10:27` và `sql/11:145` chỉ có 1 constraint thuần; không có constraint kết hợp nào (đã xác minh bằng grep).
- Dữ liệu hiện có vi phạm danh sách mới → ADD lỗi → ROLLBACK, giữ nguyên constraint cũ và dữ liệu, `THROW` thông báo rõ ràng. Không UPDATE/DELETE dữ liệu.
- Cuối script: SELECT xác nhận đúng **1** constraint tham chiếu `answer_status`, `is_disabled = 0`, `is_not_trusted = 0`.
- Chạy lại nhiều lần cho cùng kết quả (drop + add lại cùng định nghĩa trong transaction).

**`sql/10`, `sql/11`:** chỉ sửa danh sách trong `CK_assistant_feedback_status` (dòng 27 và 145). Không sửa gì khác.

**Kiểm thử Q-DB-02**

Collation của server và DB thật: `Vietnamese_CI_AS` (không phân biệt hoa thường; đã xác minh). DB thử nghiệm tạo không kèm `COLLATE` nên kế thừa collation này.

| ID | Kịch bản (trên `GocDanSinh_Test1b`; DB dựng lại theo quy tắc (A) ở §3 khi kịch bản cần schema mới) | Kỳ vọng | Tiêu chí PO |
|---|---|---|---|
| T-U1 | Dựng **schema cũ**: `main:sql/01` → `main:sql/03` → `main:sql/10` (lấy từ commit `58a372d` bằng `git show`, sau đó chuyển đổi tên DB). Chèn 4 dòng mẫu, mỗi dòng một trạng thái cũ. Ghi số dòng và `CHECKSUM_AGG(BINARY_CHECKSUM(*))` | Dựng thành công | 1, 7 |
| T-U2 | Chạy `sql/12` mới | Thành công; đúng 1 constraint, enabled, trusted; số dòng và checksum không đổi | 1, 4, 7 |
| T-U3 | Chạy lại `sql/12` thêm 2 lần | Không lỗi; vẫn đúng 1 constraint; dữ liệu không đổi | 4, 5, 7 |
| T-U4 | INSERT trực tiếp 8 trạng thái hợp lệ | 8/8 thành công | 2 |
| T-U5 | INSERT `INVALID_X`, `''`, `ai_generated` | `INVALID_X` và `''` bị từ chối (lỗi 547). **(D)** `ai_generated` được **chấp nhận** do `Vietnamese_CI_AS`: ghi nhận collation và kết quả, không tính là FAIL, **không** thêm `COLLATE` hay sửa constraint. Backend luôn gửi chữ hoa | 3 |
| T-N1 | DB mới: `sql/01` → `sql/03` → `sql/10` mới | CHECK có đúng 8 giá trị | 6 |
| T-N2 | DB mới: `sql/01` → `sql/11` mới (không chạy 10) | Bảng do 11 tạo có CHECK đúng 8 giá trị | 6 |
| T-N3 | DB mới: 01 → 03 → 10 → 11 → 12 | 11 bỏ qua bảng đã có; 12 thành công; đúng 1 constraint | 4, 6 |
| T-M1 | DB chỉ có `sql/01` (chưa có bảng phản hồi), chạy `sql/12` | `SKIP`, exit 0, không tạo bảng | 5 |
| T-X1 | Tạo bảng có constraint `answer_status` **tên khác** cộng thêm một CHECK trùng thứ hai, rồi chạy `sql/12` | Sau script chỉ còn 1 constraint tên chuẩn | 4 |
| T-X2 | Tạo bảng có constraint kết hợp, ví dụ `CHECK (answer_status IN (N'AI_GENERATED') OR vote = N'helpful')`, rồi chạy `sql/12` | Script `THROW` nêu tên constraint; ROLLBACK; constraint kết hợp và dữ liệu nguyên trạng; không có `CK_assistant_feedback_status` mới | 4 (an toàn) |
| T-R1 | Tắt constraint (`NOCHECK`), chèn `LEGACY_X`, chạy `sql/12` | Script lỗi; ROLLBACK; constraint cũ và dữ liệu nguyên trạng | 7 (an toàn) |
| T-B1 | Sau T-U2 và sau T-N1: `FeedbackService` thật + pool `mssql` tới DB thử nghiệm; với mỗi trạng thái trong 8: `issue` → `submit` | 8/8 `ok:true`; DB có đúng 8 dòng với `answer_status` tương ứng | 8 |
| T-B2 | Đối chứng: chạy T-B1 trên schema **cũ** (sau T-U1, trước 12) | `SAFETY_GUIDANCE`, `NEEDS_CLARIFICATION`, `OUT_OF_SCOPE`, `UNKNOWN` thất bại (547). Chứng minh lỗi B1 có thật và được 12 sửa | 8 |
| T-S1 | Test offline tĩnh: tập giá trị CHECK trong `sql/10`, `sql/11`, `sql/12` = `ALLOWED_ANSWER_STATUSES` | PASS; được thêm vào `tools/run-offline-tests.cjs` | 6 |
| T-F1 | Dấu vân tay DB thật trước và sau toàn bộ harness | Giống hệt nhau | An toàn |

## 5. Thiết kế Q-FIX-01

**G1. Các vị trí lỗi bị biến thành kết quả rỗng (đã xác minh):**
1. `tools/law_rag/hybrid_search.py` `DenseChromaRetriever.search`: `try: self._collection.query(...) except Exception: return []` (khoảng dòng 136–139).
2. `tools/law_rag/search.py` dòng 31–32: `try: res = collection.query(**q) except Exception: return`.
3. **Thêm (chưa có trong REVIEW_DOT1):** `DenseChromaRetriever.search` trả `[]` khi `not self.available` (dòng 113–114), tức khi collection thiếu, rỗng hoặc chỉ mục hỏng. `eval_hit5.evaluate` vẫn chạy các phương pháp `dense`/`hybrid_*` và in Hit@5 (chỉ ghi `chroma_available: false` trong metadata). Kết quả là **Hit@5 = 0% hoặc hybrid âm thầm suy biến thành BM25**. Cùng loại lỗi với G1, buộc phải sửa.

**Thiết kế sửa:**
- Thêm `class RetrievalError(RuntimeError)` trong `hybrid_search.py`.
- `query()` lỗi → `raise RetrievalError(...) from exc` (giữ loại lỗi gốc).
- `search()` khi `not available` → `raise RetrievalError(status_note)`. Hàm khởi tạo không đổi; CLI `hybrid_search.py` vẫn kiểm `available` để in cảnh báo và thoát.
- `eval_hit5.evaluate`: nếu phương pháp cần dense mà retriever không sẵn sàng hoặc ném `RetrievalError` → **không tính Hit@5** cho phương pháp đó. Báo lỗi rõ và thoát mã khác 0 (CLI). Thêm tham số tùy chọn `dense_retriever=None` để test tiêm retriever giả.
- CLI `search.py`, `hybrid_search.py`, `bm25_search.py`: lỗi truy xuất → in `RETRIEVAL_ERROR: <loại lỗi>: <thông điệp>` ra stderr, exit 2. Rỗng hợp lệ → exit 0, kèm một dòng chẩn đoán ra stderr: `INFO: 0 kết quả; corpus=<N> đoạn, loại vì chưa duyệt=<M>` để phân biệt trường hợp (1) và (2).
- Không đổi công thức Hit@5/MRR, giá trị mặc định `--only-verified`, hay RRF.

**Kiểm thử G1** (bổ sung vào `tools/law_rag/test_search.py`, chỉ dùng collection/retriever giả, không cần Chroma thật, mô hình hay mạng):

| ID | Kịch bản | Kỳ vọng | Tiêu chí PO |
|---|---|---|---|
| T-G1a | Collection giả trả 2 kết quả verified | 2 kết quả | 1 |
| T-G1b | Collection giả trả danh sách rỗng | `[]`, không ném lỗi | 2 |
| T-G1c | Collection giả trả kết quả nhưng toàn bộ `verified=false`, `only_verified=True` | `[]`, không ném lỗi | 3 |
| T-G1d | Collection giả ném `RuntimeError` khi `query` | Ném `RetrievalError`, giữ `__cause__` | 4 |
| T-G1e | Retriever không sẵn sàng (`available=False`) gọi `search` | Ném `RetrievalError` | 4 |
| T-G1f | `evaluate(methods=["dense"], dense_retriever=<giả ném lỗi>)` | Ném lỗi hoặc báo phương pháp `error`; **không có giá trị hit_at_5 = 0.0** | 5 |
| T-G1g | `evaluate(methods=["bm25_whitespace"])` không bị ảnh hưởng | Như cũ | 6 |
| T-G1h | CLI `search.py`/`hybrid_search.py` với retriever lỗi (subprocess + biến môi trường hoặc tham số chỉ mục sai đường dẫn) | exit 2, stderr có `RETRIEVAL_ERROR` | 4 |

**G2 (README):** chỉ sửa mục "Dựng chỉ mục tìm kiếm" trong `README.md` và mục cùng tên trong `docs/CAI_DAT_RAG_GOC_DAN_SINH.md`. Nội dung cần có:
- Mặc định chỉ trả đoạn `verified=true`.
- Với dữ liệu hiện tại (389/389 đoạn chưa duyệt), kết quả rỗng là **đúng thiết kế** cho tới khi đoạn được duyệt qua quy trình 3 vai trò.
- Cách phân biệt: rỗng hợp lệ là exit 0 + dòng `INFO` có số đoạn bị loại; lỗi là exit 2 + `RETRIEVAL_ERROR`.
- **Không** hướng dẫn tắt bộ lọc để "có kết quả" (theo yêu cầu Project Owner).

## 6. Phụ thuộc, thứ tự, phạm vi tệp

Tuần tự, một tiến trình: **Q-DB-02 → Q-FIX-01**. Lý do: cả hai sửa `README.md`; ngoài tệp này hai TASK độc lập.

| TASK | Được tạo | Được sửa | Chỉ đọc |
|---|---|---|---|
| Q-DB-02 | `sql/12_Mo_Rong_Trang_Thai_Phan_Hoi.sql`; `tools/test-sql-feedback-status.cjs` (offline, T-S1); `tools/sql-test/q-db-02-harness.cjs` (live, chỉ DB thử nghiệm) | `sql/10_Tao_Bang_Phan_Hoi_Tro_Ly.sql` (chỉ dòng 27); `sql/11_Schema_Bo_Sung_RSS.sql` (chỉ dòng 145); `tools/run-offline-tests.cjs` (thêm 1 tên test); `package.json` (thêm đúng 1 script `test:sql-feedback-status-live`); `README.md` + `docs/README_BAT_DAU.md` (chỉ thêm bước 7 `sql/12` vào mục thứ tự SQL) | `src/feedback/*`, `tools/test-feedback.cjs`, `sql/01`, `sql/03`, `src/assistant/assistant.service.ts` |
| Q-FIX-01 | — | `tools/law_rag/hybrid_search.py`, `search.py`, `bm25_search.py`, `eval_hit5.py`, `test_search.py`; `README.md` + `docs/CAI_DAT_RAG_GOC_DAN_SINH.md` (chỉ mục "Dựng chỉ mục tìm kiếm") | `tools/eval/metrics.py` (không sửa; chỉ chạy test) |

Không sửa `src/`: `ALLOWED_ANSWER_STATUSES` đã đúng và đã export, mã Q-BE-03 giữ nguyên.

## 7. Điều kiện đề xuất merge (sau Đợt 1b)

Tất cả T-* ở trên PASS và có log · 4 lệnh hồi quy PASS (test offline sẽ thành **35/35**) · T-F1 chứng minh DB thật không đổi · Claude review diff từng commit · working tree chỉ còn các tệp `.agent-workspace` đã được xử lý theo P4.

## 8. Quyết định của Project Owner (15/12/2026)

| ID | Nội dung | Quyết định |
|---|---|---|
| P1 | Cho phép thực thi Đợt 1b | **Chờ** xác nhận riêng `P1: DUYỆT THỰC THI ĐỢT 1B` |
| P2 | Dùng DB `GocDanSinh_Test1b` trên `localhost` với các biện pháp ở §3 | **Duyệt** |
| P3 | Đúng 2 lượt truy vấn chỉ đọc metadata DB thật, trước và sau harness | **Duyệt** |
| P4 | Commit 4 tệp điều phối `.agent-workspace/` | **Project Owner tự commit riêng** trước khi giao |
| P5 | Thêm 1 test offline (34 → 35) và 1 script trong `package.json` | **Duyệt** |
| A | DROP/tạo lại `GocDanSinh_Test1b` giữa các kịch bản, kiểm bằng `gds_test_run_id` | **Duyệt** |
| B | Đồng bộ PLAN và HANDOFF với prompt của Project Owner | **Duyệt** (đã làm) |
| C | Quy tắc phân loại constraint thuần/kết hợp; kết hợp thì `THROW` | **Duyệt** |
| D | T-U5: `ai_generated` được chấp nhận do collation CI, không phải FAIL | **Duyệt** |
