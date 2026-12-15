# REVIEW_DOT1B — Review độc lập Đợt 1b

Người review: Claude Code (Technical Lead) · Ngày 15/12/2026
Phạm vi: `b71c55f` (Q-DB-02) và `02122af` (Q-FIX-01) trên nhánh `dot1-ky-thuat`.
Phương pháp: đọc toàn bộ diff và mã; đối chiếu với `HANDOFF_DOT1B.md` (bản quyết định); đọc 5 log `dot1b_*.log`; chạy lại các test không ghi DB; đọc default trace của SQL Server (chỉ đọc, trên `master`); chạy thử `bm25_search.py` trên dữ liệu có sẵn (chỉ đọc).
Claude **không** sửa mã nguồn, không commit, không push, không merge, không chạy migration, **không** chạy lại harness SQL live và **không** truy vấn DB thật `GocDanSinh`.

## 1. Kết luận

| Hạng mục | Kết luận |
|---|---|
| Q-DB-02 (mã, SQL, kiểm thử) | **ĐẠT.** Lỗi chặn merge B1 đã được khắc phục và có bằng chứng tái hiện/khắc phục (T-B2 → T-B1) |
| An toàn DB thật | **ĐẠT.** Dấu vân tay trước = sau; default trace ghi nhận **0** sự kiện DDL trên `GocDanSinh` trong ngày 15/12 |
| Quy trình DB thử nghiệm | **KHÔNG ĐẠT một điểm (F1).** Có một lần chạy harness bị lỗi, nhưng DB thử nghiệm của lần đó đã bị DROP bên ngoài harness và log bị ghi đè. Cần giải trình |
| Q-FIX-01 G1 (ChromaDB lỗi → rỗng) | **ĐẠT** |
| Q-FIX-01 G2 (README) | **KHÔNG ĐẠT một phần (F3).** README khẳng định sai về `bm25_search.py` |
| Q-FIX-01 thông báo INFO | **Lỗi nhỏ (F2).** Số "loại vì chưa duyệt" trong `search.py` không chính xác |
| Đề xuất merge | **CHƯA ĐỦ điều kiện.** Cần sửa F2, F3 (nhỏ, chỉ trong phạm vi Q-FIX-01) và có giải trình F1. Xem §7 |

## 2. Git

| Kiểm tra | Kết quả | Bằng chứng |
|---|---|---|
| Nhánh | PASS | `dot1-ky-thuat`; working tree sạch |
| Thứ tự commit | PASS | `a4f0a70` (PO, 4 tài liệu điều phối) → `b71c55f` Q-DB-02 → `02122af` Q-FIX-01 |
| `main` không đổi, chưa push | PASS | `main` = `58a372d`; remote chỉ có `origin/main` |
| Một commit cho mỗi TASK, đúng thông điệp | PASS | `Q-DB-02: Synchronize feedback status constraints`; `Q-FIX-01: Fix retrieval error handling and evaluation` |
| Phạm vi tệp Q-DB-02 | PASS | 9 tệp, đúng HANDOFF §5.9 (3 tạo mới, 6 sửa). Không có `src/`, không có `.agent-workspace/` |
| Phạm vi tệp Q-FIX-01 | PASS | 6 tệp, đúng HANDOFF §10. `bm25_search.py` không sửa (hợp lệ theo §7.4). Không có `sql/`, `src/`, `package.json`, `tools/eval/metrics.py` |
| Không có tệp cấm | PASS | Không có `.env`, `.pyc`, `chroma/` nào được track |
| README của Q-DB-02 được giữ nguyên trong Q-FIX-01 | PASS | Q-FIX-01 chỉ nối thêm khối mới ở cuối mục "Dựng chỉ mục tìm kiếm" |

## 3. Q-DB-02

### 3.1. Mã nguồn

| Tiêu chí (HANDOFF) | Kết quả | Bằng chứng / ghi chú |
|---|---|---|
| 5.1 Danh sách 8 trạng thái khớp `ALLOWED_ANSWER_STATUSES` | PASS | `sql/10:27`, `sql/11:145`, `sql/12` đều có đúng 8 giá trị. T-S1 Claude chạy lại: `0 missing, 0 extra, 0 duplicates` |
| 5.1 Không sửa `src/` | PASS | Diff không chạm `src/` |
| 5.2 Chú thích mục đích, sao lưu, thứ tự chạy | PASS | Phần đầu `sql/12` |
| 5.2 Transaction + `SET XACT_ABORT ON` | PASS | `BEGIN TRY … BEGIN TRANSACTION … COMMIT`; `CATCH` → `ROLLBACK` + `THROW` |
| 5.2 Kiểm tra đúng DB | PASS | `USE [GocDanSinh]` + `IF DB_NAME() <> N'GocDanSinh' THROW 51000` |
| 5.2 `SKIP` khi chưa có bảng | PASS | `SELECT N'SKIP - …'; RETURN;` trước transaction |
| 5.2 Quy tắc phân loại C | PASS | Bóc từng vế `[answer_status]=N'…'` (xử lý cả `''` thoát chuỗi), sau đó bỏ ngoặc, khoảng trắng và `OR`. Phần còn lại khác rỗng → `THROW 51012` nêu tên constraint. Dạng không nhận ra được (`<>`, `LIKE`, `NOT`, `AND`…) cũng làm phần còn lại khác rỗng → dừng. Đây là hướng an toàn |
| 5.2 Phân loại xong mới DROP; DROP dùng `QUOTENAME` | PASS | Bước 1 (phân loại toàn bộ) tách khỏi Bước 2 (DROP) |
| 5.2 `WITH CHECK`, bật, trusted, đúng 1 constraint | PASS | Bước 4 kiểm `COUNT = 1`, tên chuẩn, `is_disabled = 0`, `is_not_trusted = 0`; sai thì `THROW 51013` |
| 5.2 Dữ liệu vi phạm → ROLLBACK, không UPDATE/DELETE | PASS | Không có DML trong `sql/12`; `ADD … WITH CHECK` lỗi 547 → `CATCH` → `ROLLBACK` |
| 5.3 `sql/10`/`sql/11` chỉ đổi danh sách | PASS | Diff mỗi tệp đúng 1 dòng |
| 5.4 Test offline thêm vào bộ chạy | PASS | `tools/run-offline-tests.cjs` thêm `test-sql-feedback-status.cjs`; offline 35/35 |
| 5.5 Đúng 1 script `package.json` | PASS | `test:sql-feedback-status-live` |
| 5.8 README + `docs/README_BAT_DAU.md` bước 7 | PASS | Thêm 1 dòng mỗi tệp |

### 3.2. Harness (`tools/sql-test/q-db-02-harness.cjs`)

| Quy tắc an toàn | Kết quả | Bằng chứng |
|---|---|---|
| 4.2 Dừng nếu `GocDanSinh_Test1b` đã tồn tại | PASS | `assertTestDbNotExistsAtStart()` |
| 4.2 Gắn `gds_test_harness` + `gds_test_run_id` mỗi lần tạo | PASS | `createTestDb()` gắn rồi đọc lại và assert |
| 4.2 Điều kiện DROP (tên, 2 property, `run_id`) | PASS | `safeDropTestDb()`. Chỉ được gọi sau khi kịch bản đã `record()` PASS |
| 4.2 FAIL → giữ DB | PASS (mã) | `main().catch` không DROP. **Nhưng xem F1 về thực tế vận hành** |
| 4.3 Không chạy tệp gốc; chuyển token; kiểm lại | PASS | `writeTransformedSql()` dùng `/\bGocDanSinh\b/g`, kiểm lại sau khi thay, ghi vào `%TEMP%`. Mọi `sqlcmd -i` đều dùng bản sao |
| 4.4 Tham số `sqlcmd` | PASS | `-S localhost -E -C -d <db> -b`; CREATE/DROP qua `-d master` |
| 4.5 Đúng 2 lượt truy vấn DB thật | PASS | Log lần chạy cuối: đúng 2 lệnh `-d GocDanSinh`, cùng câu truy vấn 3 cột metadata |
| 5.7 FeedbackService thật, không `DatabaseService`, không `.env` | PASS | Transpile `feedback.service.ts` + `feedback.logic.ts`; pool `mssql/msnodesqlv8` chỉ định cứng `Database=GocDanSinh_Test1b`; assert `DB_NAME()` và `run_id` sau khi kết nối |
| `sql/03` có tác động cấp server không | PASS | Claude kiểm tra: `sql/03` không có `CREATE LOGIN`/`ALTER SERVER`; chỉ có `USE [GocDanSinh]` (đã được chuyển token) |

### 3.3. Kết quả kịch bản (theo log `dot1b_sql-feedback-status-live.log`, run_id `33001f64-…`, 21:40:34)

Claude **không chạy lại** harness live. Kết quả dưới đây lấy từ log; Claude đã đối chiếu từng assert trong mã với kỳ vọng của HANDOFF.

| ID | Kết quả | Bằng chứng trong log |
|---|---|---|
| T-U1 | PASS | Schema cũ từ `58a372d`; 4 dòng; checksum `1717432792` |
| T-U2 | PASS | 1 constraint, enabled, trusted; 4 dòng, checksum không đổi |
| T-U3 | PASS | Chạy lại 2 lần; vẫn 1 constraint; checksum không đổi |
| T-U4 | PASS | 8/8 INSERT |
| T-U5 | PASS | `INVALID_X` và `''` bị từ chối (547); collation `Vietnamese_CI_AS`; `ai_generated=ACCEPTED` (đúng quy tắc D) |
| T-N1 | PASS | Đủ 8 giá trị |
| T-N2 | PASS | `sql/01` + `sql/11` (không chạy 10): đủ 8 giá trị |
| T-N3 | PASS | 01→03→10→11→12; đúng 1 constraint |
| T-M1 | PASS | `SKIP`, exit 0, không tạo bảng |
| T-X1 | PASS | 2 constraint thuần tên tùy ý → 1 constraint chuẩn |
| T-X2 | PASS | `CK_composite_status_vote` → THROW; constraint kết hợp và dữ liệu giữ nguyên |
| T-R1 | PASS | `LEGACY_X` → 547 → ROLLBACK; constraint cũ và dòng dữ liệu giữ nguyên |
| T-B1 | PASS | 8/8 `OK` trên cả schema nâng cấp và schema mới; đúng 8 dòng mỗi lần |
| T-B2 | PASS | 4 cũ `OK`; `SAFETY_GUIDANCE`, `NEEDS_CLARIFICATION`, `OUT_OF_SCOPE`, `UNKNOWN` = `REJECTED_547`. **Đây là bằng chứng B1 có thật** |
| T-S1 | PASS | Log offline và Claude chạy lại |
| T-F1 | PASS | Trước = sau: `tables=54, foreign_keys=118, max_modify_date=2026-10-27T21:11:09.763`. Khớp số liệu Claude đo ở Phase A (54 bảng, 118 FK) |

Giới hạn (đã nêu trong HANDOFF): T-B1/T-B2 đi qua FeedbackService và lệnh INSERT thật, **không** đi qua tầng HTTP.

### 3.4. Kiểm chứng độc lập bằng default trace SQL Server (chỉ đọc, `master`)

- **0** sự kiện `Object:Created/Deleted/Altered` trên database `GocDanSinh` trong ngày 15/12/2026. Bằng chứng độc lập, mạnh hơn dấu vân tay, cho thấy DB thật không bị thay đổi **cấu trúc**. Giới hạn: default trace không ghi DML, nên đây không phải bằng chứng về dữ liệu bản ghi.
- Mọi sự kiện DDL trong khung giờ này đều trên `GocDanSinh_Test1b`, ứng dụng `SQLCMD`.
- `GocDanSinh_Test1b` hiện **không còn tồn tại**.
- Dòng thời gian CREATE/DROP database cho thấy **3 lần chạy harness**:

| Lần chạy | Thời gian | CREATE / DROP | Nhận xét |
|---|---|---|---|
| A | 21:33:50 → 21:34:00 | 2 / 2 | Chu kỳ 1 PASS (DROP 21:33:58). Chu kỳ 2 tạo DB lúc 21:33:59 rồi **dừng** (thư mục tạm còn sót, tệp cuối là `cur_10…` lúc 21:34:00). DB của chu kỳ 2 bị **DROP lúc 21:34:41**, khoảng 41 giây sau, bởi một phiên `SQLCMD` khác. Harness không DROP khi lỗi, nên lần DROP này nằm ngoài harness |
| B | 21:35:10 → 21:35:33 | 8 / 8 | Chạy đủ; có lẽ là lần nghiệm thu trước commit `b71c55f` (21:36:02). Log đã bị ghi đè |
| C | 21:40:35 → 21:40:57 | 8 / 8 | Lần hồi quy cuối; chính là log hiện có |

## 4. Q-FIX-01

| Tiêu chí (HANDOFF) | Kết quả | Bằng chứng / ghi chú |
|---|---|---|
| 7.1 Vị trí 1: `query()` lỗi | PASS | `raise RetrievalError(...) from exc` |
| 7.1 Vị trí 2: `not available` | PASS | `raise RetrievalError(...)` kèm `status_note` |
| 7.1 Vị trí 3: `search.py` | PASS | `search.py` viết lại để dùng `DenseChromaRetriever`, nên thừa hưởng cả 2 cách sửa trên. Trường đầu ra giữ nguyên (`title`, `topic`, `source_url`, `score_distance`, `verified`, `excerpt[:700]`); `score_distance` nay làm tròn 6 chữ số. Có thêm tham số `--chroma` |
| 7.2 `eval_hit5`: không tính Hit@5 khi lỗi; tham số `dense_retriever`; exit khác 0 | PASS | Kiểm `available` trước; bắt `RetrievalError` từng phương pháp → `metrics[m] = {"error"}`; CLI in `RETRIEVAL_ERROR` và exit 2. Công thức Hit@5/MRR và RRF không đổi |
| 7.3 CLI lỗi → stderr `RETRIEVAL_ERROR`, exit 2 | PASS | `hybrid_search.py`, `search.py` |
| 7.3 Rỗng hợp lệ → exit 0 + INFO | PASS một phần | `hybrid_search.py` đúng. `search.py` có số liệu sai (**F2**). `bm25_search.py` không có INFO (**F3**) |
| 7.4 `bm25_search.py` | PASS | Không phụ thuộc Chroma, không có đường lỗi bị biến thành rỗng, nên không sửa là đúng |
| 8 T-G1a…T-G1h | PASS | 8 test có tên khớp; Claude chạy lại thành công. T-G1h dùng đường dẫn Chroma không tồn tại trong thư mục tạm (đường "không sẵn sàng"); không cần Chroma thật, chạy nhanh |
| 11 Law RAG > 14 test | PASS | 22 test OK (log và Claude chạy lại) |
| 11 Evaluation ≥ 8 test | PASS | 8 OK |
| 9 G2 ý 1 (mặc định `verified=true`) | PASS | |
| 9 G2 ý 2 (389/389 kèm ngày, không phải cam kết) | PASS | |
| 9 G2 ý 3 (rỗng → exit 0 + INFO) | **FAIL một phần** | Đúng với `hybrid_search.py` và `search.py`, **sai với `bm25_search.py`** (F3) |
| 9 G2 ý 4 (lỗi → exit 2 + `RETRIEVAL_ERROR`) | PASS | Câu "các script tìm kiếm (`bm25_search.py`, …)" bao luôn BM25, nhưng BM25 không có đường lỗi truy xuất. Nên viết rõ hơn khi sửa F3 |
| 9 Không hướng dẫn tắt bộ lọc | PASS | Không có hướng dẫn `--no-only-verified` trong khối mới |

## 5. Lỗi và vấn đề còn tồn tại

| ID | Mức | Mô tả | Bằng chứng | Đề xuất |
|---|---|---|---|---|
| **F1** | Trung bình (quy trình; không ảnh hưởng DB thật) | Lần chạy A bị lỗi ở chu kỳ 2. Theo HANDOFF §4.2, DB phải được giữ lại cho Claude kiểm tra. Thực tế DB đã bị DROP bằng `sqlcmd` ngoài harness lúc 21:34:41, và log của lần A bị ghi đè. Không rõ: nguyên nhân lỗi; lệnh DROP thủ công có kiểm 2 property hay không; lượt dấu vân tay "AFTER" của lần A có được chạy hay không | Default trace (§3.4); thư mục `%TEMP%\gds_test1b_95925a77-4a72-484b-ba24-d2628858c779` còn sót | Antigravity giải trình: lỗi gì, đã sửa gì trong harness hoặc SQL giữa lần A và lần B, lệnh DROP nào đã chạy. Xóa thư mục tạm sót sau khi giải trình |
| **F2** | Thấp | `search.py`: khi rỗng, `loại vì chưa duyệt = corpus_count` (toàn bộ số đoạn trong Chroma) bất kể có bao nhiêu đoạn thực sự chưa duyệt hay bị loại bởi bộ lọc `--domain`/`--topic`. Với dữ liệu hiện tại (100% chưa duyệt) con số trùng hợp đúng; khi có đoạn được duyệt, con số sẽ sai | `search.py` → `unverified_est = corpus_count if args.only_verified else 0` | Đếm số đoạn chưa duyệt thật (vd. `collection.get(where={"verified": False})` hoặc đọc `chunks.jsonl` như `hybrid_search.py`), hoặc đổi nhãn thành "corpus=N; bộ lọc verified đang bật" |
| **F3** | Thấp–Trung bình (tài liệu sai) | README và `docs/CAI_DAT_RAG_GOC_DAN_SINH.md` khẳng định cả `bm25_search.py` khi rỗng sẽ in dòng `INFO` ra stderr. Claude chạy thử: `bm25_search.py "thủ tục hưởng trợ cấp thất nghiệp" --limit 3` → exit 0, stdout rỗng, **stderr rỗng** | Lệnh chạy thử của Claude | Chọn một trong hai: (a) thêm dòng INFO cho `bm25_search.py` (cần cho phép sửa tệp này và thêm test); hoặc (b) sửa README/docs chỉ nêu `hybrid_search.py` và `search.py`. Đề xuất (a) vì nhất quán và nhỏ |
| M1 | Rất thấp | `eval_hit5`: khi một phương pháp lỗi giữa chừng, `per_question[method]` vẫn giữ các câu đã chạy trước lỗi, và chúng có thể xuất hiện trong `details`. Không ảnh hưởng chỉ số | `eval_hit5.py` | Xóa `per_question[method]` khi `method_failed` |
| M2 | Rất thấp | Lỗi khi khởi tạo Chroma (vd. `PersistentClient` lỗi do chỉ mục hỏng) ném exception gốc → traceback, exit 1, không phải `RETRIEVAL_ERROR`/exit 2. Lỗi vẫn hiện ra, không bị biến thành rỗng, nên mục tiêu G1 vẫn đạt | `DenseChromaRetriever._init_collection` không bọc lỗi; CLI chỉ bắt `RetrievalError` | Tùy chọn: bọc lỗi khởi tạo thành `RetrievalError` |
| M3 | Rất thấp | Harness T-B2 nhận diện 547 bằng `err.number === 547` **hoặc** regex trên thông điệp (`/547|CHECK constraint|CK_…/`), và log chỉ ghi `REJECTED_547` chứ không ghi mã lỗi thật | `runFeedbackServiceSuite` | Ghi `err.number` vào log |
| M4 | Thông tin | Hành vi `hybrid_search.py` thay đổi: trước đây khi thiếu Chroma thì cảnh báo và chạy riêng BM25; nay thoát với exit 2. Đúng yêu cầu G1 ("không âm thầm suy biến"), nhưng là thay đổi hành vi người dùng thấy được | Diff `main()` | Ghi nhận; không cần sửa |
| M5 | Thông tin | `safeDropTestDb` dùng `SET SINGLE_USER WITH ROLLBACK IMMEDIATE`, tức ngắt mọi kết nối khác vào DB thử nghiệm thay vì chỉ kiểm tra "không còn kết nối". Chỉ tác động lên `GocDanSinh_Test1b` | Mã harness | Chấp nhận được |

## 6. Kiểm thử Claude đã chạy lại (15/12/2026)

| Lệnh | Kết quả |
|---|---|
| `npm run test:offline` | 35/35 PASS |
| `npx tsc --noEmit -p tsconfig.json` | exit 0 |
| `python -m unittest discover -s tools/law_rag -p "test_*.py"` | 22 OK |
| `python -m unittest discover -s tools/eval -p "test_*.py"` | 8 OK |
| `node tools/test-sql-feedback-status.cjs` | PASS |
| `npm run test:sql-feedback-status-live` | **NOT RUN bởi Claude.** Lý do: lệnh tạo/xóa DB trên instance dùng chung, và Project Owner chưa cho phép Claude chạy. Dựa vào log và default trace |
| Default trace (`master`, chỉ đọc) | 0 DDL trên `GocDanSinh`; 3 lần chạy harness; `GocDanSinh_Test1b` không còn |
| `bm25_search.py` trên dữ liệu thật (chỉ đọc) | exit 0, không có dòng INFO (F3) |

## 7. Đề xuất

1. **Merge: CHƯA ĐỦ điều kiện.** Phần lõi (B1, G1) đã đạt và có bằng chứng tốt. Còn lại:
   - F3 (tài liệu đang mô tả sai hành vi) và F2: sửa nhỏ, cùng phạm vi Q-FIX-01, ước tính 1 commit `Q-FIX-01b`.
   - F1: cần Antigravity giải trình bằng văn bản. Không yêu cầu chạy lại harness, trừ khi giải trình cho thấy `sql/12` hoặc harness đã đổi sau lần chạy B mà chưa được kiểm thử.
2. M1–M3: tùy Project Owner; có thể gộp vào `Q-FIX-01b` nếu muốn.
3. Sau khi F1–F3 xong: Claude review lại diff nhỏ, rồi Project Owner quyết định merge `dot1-ky-thuat` → `main`.
4. Áp dụng `sql/10`/`sql/11`/`sql/12` lên DB thật vẫn thuộc **Q-DB-01 / D3**. Chưa được phép.
