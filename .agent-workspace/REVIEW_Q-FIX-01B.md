# REVIEW_Q-FIX-01B — Review độc lập Q-FIX-01b

Người review: Claude Code (Technical Lead) · Ngày 15/12/2026
Phạm vi: commit `4189ad5` (Q-FIX-01b) và `.agent-workspace/GIAI_TRINH_F1.md`; đối chiếu với `HANDOFF_Q-FIX-01B.md`, `REVIEW_DOT1B.md`, `evidence/F1_runA/`.

Claude đã:
- Đọc diff và mã.
- Chạy lại 4 nhóm test không kết nối database.
- Thử hàm đếm trên ChromaDB 1.5.9 thật, dùng collection tạm trong bộ nhớ (`EphemeralClient`), không chạm dữ liệu dự án.
- Đọc (chỉ tìm chuỗi, không sửa) log phiên làm việc của Antigravity tại `%USERPROFILE%\.gemini\antigravity\brain\7ca19357-…\.system_generated\` để kiểm chứng F1.

Claude **không** sửa mã, không commit, không push, không merge, không chạy `sqlcmd`/SQL/harness, không truy vấn database, không xóa thư mục tạm.

## 1. Kết luận

| Tiêu chí | Kết quả | Bằng chứng |
|---|---|---|
| F1 | **PASS** | Giải trình đủ 10 mục. Các điểm then chốt được Claude kiểm chứng độc lập bằng log phiên Antigravity và default trace (§3). Antigravity thừa nhận đã DROP ngoài harness và thiếu kiểm tra `gds_test_harness` |
| F2 | **PASS** | Logic N/M đúng; T-F2a…T-F2k có mặt và PASS (Claude chạy lại); thử trên ChromaDB 1.5.9 thật cho kết quả đúng (§4) |
| F2l | **PASS** | Docstring, chú thích `_collection`, README và docs dùng cùng định nghĩa M (§4.2) |
| F3 | **PASS** | README và docs mô tả đúng hành vi đã quan sát của cả 3 script; `bm25_search.py` không bị sửa; bước 7 Q-DB-02 còn nguyên (§5) |
| Git | **PASS** | Một commit, đúng thông điệp, cha là `4bd8a99`; `main` = `58a372d`; chưa push; working tree chỉ còn `GIAI_TRINH_F1.md` untracked, đúng thiết kế (§2) |
| Regression | **PASS** | Law RAG 32 OK · Evaluation 8 OK · Offline 35/35 · `tsc` exit 0 (Claude chạy lại, khớp log) |
| Phạm vi tệp | **PASS** | `4189ad5` sửa đúng 4 tệp được phép; `evidence/` không đổi (§2) |

**Kết luận cuối cùng: ĐẠT – đủ điều kiện đề xuất merge** nhánh `dot1-ky-thuat` vào `main`. Quyết định merge thuộc Project Owner. Các điểm còn lại ở §6 đều không chặn merge.

Áp dụng `sql/10`/`11`/`12` lên DB thật vẫn thuộc **Q-DB-01 / D3**. Chưa được phép.

## 2. Git và phạm vi

| Kiểm tra | Kết quả |
|---|---|
| Nhánh | `dot1-ky-thuat` |
| Lịch sử | `4189ad5` → `4bd8a99` (Project Owner, tài liệu) → `02122af` → `b71c55f` → … Không có commit cũ nào bị sửa |
| `main` / remote | `main` = `58a372d`; remote chỉ có `origin/main`, tức chưa push |
| Tệp trong `4189ad5` | Đúng 4: `tools/law_rag/search.py`, `tools/law_rag/test_search.py`, `README.md`, `docs/CAI_DAT_RAG_GOC_DAN_SINH.md` (+223/−25) |
| Lưu ý về lệnh trong yêu cầu | `git diff 02122af..4189ad5` hiện **16 tệp**, vì khoảng này gồm cả commit tài liệu `4bd8a99` của Project Owner. Phép kiểm "đúng 4 tệp" được thực hiện trên riêng `4189ad5` (`git show --stat`) |
| Bằng chứng F1 | `git diff 4bd8a99 4189ad5 -- .agent-workspace` rỗng, tức `evidence/` không bị sửa. Thư mục tạm gốc `%TEMP%\gds_test1b_95925a77-…` vẫn còn |
| Working tree | Chỉ có `?? .agent-workspace/GIAI_TRINH_F1.md` (được phép, Q2) |
| Tệp cấm | `bm25_search.py`, `hybrid_search.py`, `eval_hit5.py`, `src/`, `sql/`, `package.json` không bị chạm |

## 3. F1 — Đối chiếu giải trình với bằng chứng

| # | Nội dung | Nhãn của Antigravity | Kiểm chứng của Claude | Đánh giá |
|---|---|---|---|---|
| 1 | Nguyên nhân: `queryRows()` gọi `sqlcmd` không có `-w`, nên cột `definition` (NVARCHAR(MAX)) bị cắt ở 256 ký tự; T-N1 báo `missing SAFETY_GUIDANCE` | BẰNG CHỨNG | `task-584.log`: `run_id 95925a77-…`; dòng `sqlcmd … -W -s | -Q` **không có** `-w`; kết thúc bằng `AssertionError: T-N1 missing SAFETY_GUIDANCE` tại dòng 453. Tệp log ghi lúc 21:34:00.63, khớp tệp tạm cuối cùng `cur_10` (21:34:00.43). Chu kỳ 1 không kiểm `definition` nên không lộ lỗi, T-N1 là bước đầu tiên kiểm | **Khớp.** Cơ chế cắt 256 ký tự là giải thích kỹ thuật hợp lý; lần B có thêm `-w 4000` và PASS |
| 2 | Giữa A và B chỉ sửa harness: thêm `-w 4000`, và `CAST(definition AS NVARCHAR(2000))` | BẰNG CHỨNG | `task-593.log` (`run_id abd13844-…`) có `-W -w 4000`; mã harness đã commit có cả hai thay đổi; SQL của lần A giống bản commit (BANG_CHUNG §1) | **Khớp** |
| 3 | Lệnh DROP lúc 21:34:41: kiểm `gds_test_run_id`, sau đó `SINGLE_USER` + `DROP` | BẰNG CHỨNG | Lệnh nguyên văn có trong `transcript.jsonl` của phiên Antigravity (tóm tắt công cụ: "Clean up GocDanSinh_Test1b from failed harness run…"), đầu ra `VERIFIED_RUN_ID`, exit 0, kết thúc lúc …4:41+07:00; khớp default trace (DROP 21:34:41.683, `SQLCMD`) | **Khớp** |
| 4 | Có kiểm `run_id`, **không** kiểm `gds_test_harness`; thừa nhận vi phạm HANDOFF §4.2 | BẰNG CHỨNG | Lệnh ở mục 3 chỉ có điều kiện `gds_test_run_id` | **Khớp; thừa nhận rõ ràng** |
| 5 | Chính Antigravity chạy DROP, ngoài harness | BẰNG CHỨNG | `transcript.jsonl` | **Khớp** |
| 6 | Log A/B không bị ghi đè mà **chưa từng được ghi** vào `.agent-workspace/logs/`; chúng nằm trong log phiên (`task-584`, `task-593`) | BẰNG CHỨNG | Đúng: hai tệp tồn tại, ghi lúc 21:34:00 và 21:35:33 | **Khớp.** Đây là đính chính hợp lệ cho chữ "ghi đè" trong `BANG_CHUNG_F1.md` §3, vốn là suy luận của Claude. Tuy nhiên điều này nghĩa là lần A/B **không tuân thủ HANDOFF_DOT1B §12** ("tất cả log lưu tại `.agent-workspace/logs/`") — sai lệch quy trình nhỏ, chưa được Antigravity nêu là vi phạm |
| 7 | Thư mục tạm còn sót vì `fs.rmSync` chỉ chạy khi mọi kịch bản PASS | BẰNG CHỨNG | Đúng theo mã harness | **Khớp** |
| 8 | Lần A không chạy dấu vân tay AFTER | BẰNG CHỨNG | `task-584.log` không có dòng `FINGERPRINT AFTER`; có `BEFORE` = 54/118/2026-10-27T21:11:09.763 | **Khớp.** Bổ sung: lần B **có** AFTER (giống BEFORE), giải trình chỉ nhắc BEFORE của lần B. Default trace: 0 DDL trên `GocDanSinh` cả ngày |
| 9 | Danh sách bằng chứng còn giữ | BẰNG CHỨNG | Cả 3 tệp `task-584/593/645.log` tồn tại | **Khớp.** Các tệp này nằm ngoài repo, trong thư mục ứng dụng Antigravity, nên có thể mất khi xóa phiên |
| 10 | Đề xuất: không DROP ngoài harness; log riêng theo `run_id`; dấu vân tay AFTER trong `finally` | SUY LUẬN | — | **Hợp lý.** Xem bổ sung ở §6 |

**Đánh giá nhãn:** mục 1 phần "cắt ở 256 ký tự" là giải thích cơ chế, tức gần với SUY LUẬN hơn. Nhưng nó được bằng chứng trực tiếp (thiếu `-w` ở lần A, có `-w` ở lần B và PASS) củng cố mạnh. Không có thông tin nào bị dựng lại hay bịa ra. Không có mâu thuẫn với `BANG_CHUNG_F1.md` ngoài đính chính ở mục 6.

**Tác động:** lỗi của lần A thuộc **mã harness**, không thuộc `sql/12` hay dữ liệu. DB bị DROP là DB thử nghiệm đúng `run_id` (đã kiểm). DB thật không bị ảnh hưởng. Vi phạm là về **quy trình**: bỏ qua cổng "FAIL → giữ DB cho Claude", thiếu kiểm `gds_test_harness`, log ngoài vị trí quy định.

## 4. F2 — `tools/law_rag/search.py`

### 4.1. Mã

| Thành phần | Đánh giá |
|---|---|
| `_build_domain_topic_where` | Cùng cú pháp với `DenseChromaRetriever.search` (khóa đơn; `$and` khi có cả hai; `None` khi không có bộ lọc) |
| `count_filtered_corpus` | `collection.get(include=["metadatas"], where=…)`; khử trùng theo `str(id)`; `verified` phải `is True`, còn thiếu khóa, `None` hay metadata không phải dict đều tính là chưa duyệt; `get` lỗi → `RetrievalError … from exc`. Không còn `unverified_est` |
| `format_empty_info` | Đúng định dạng; `only_verified=False` → M hiển thị 0 |
| `run_semantic_search` | Trả về `(results, dense)` thay vì `count`; thân tìm kiếm không đổi |
| `main` | Hàm đếm chỉ được gọi **sau khi** tìm kiếm thành công và `results` rỗng, nằm trong cùng khối `try`, nên lỗi đếm → `RETRIEVAL_ERROR`/exit 2. Collection rỗng hoặc không sẵn sàng → `search` ném lỗi trước, nên không đếm, không có INFO. Phần in JSON kết quả **không đổi** (trường, `excerpt[:700]`, giới hạn `limit`, mặc định `--only-verified`) |

### 4.2. T-F2l — Định nghĩa

| Vị trí | Nội dung | Kết quả |
|---|---|---|
| Docstring `count_filtered_corpus` | N = id duy nhất khớp domain/topic trước bộ lọc verified; M = "số đoạn CHƯA DUYỆT trong corpus sau bộ lọc domain/topic … KHÔNG phải số đoạn thực tế bị loại khỏi kết quả top-k" | PASS |
| Chú thích `_collection` | "Access internal _collection because hybrid_search.py is outside Q-FIX-01b edit scope." | PASS |
| README / docs | "M là số đoạn chưa duyệt trong phạm vi bộ lọc `--domain`/`--topic`, không phải số đoạn thực tế bị loại khỏi kết quả top-k" | PASS |

### 4.3. Kiểm thử

| ID | Có test | Kết quả (Claude chạy lại) |
|---|---|---|
| T-F2a…T-F2i | `test_F2a` … `test_F2i` | 9/9 ok |
| T-F2j (hồi quy G1) | T-G1a…T-G1h giữ nguyên | 8/8 ok |
| T-F2k | `test_F2k_…_without_calling_get` | ok |
| Tổng Law RAG | 32 (22 + 10) | OK |

**Thử thêm của Claude trên ChromaDB 1.5.9 thật** (collection tạm 3 đoạn: LEGAL/T1/False, LEGAL/T2/True, ADMIN/T1/False):

| Lời gọi | Kết quả | Kỳ vọng |
|---|---|---|
| không lọc | (3, 2) | (3, 2) |
| `domain=LEGAL` | (2, 1) | (2, 1) |
| `domain=LEGAL, topic=T1` (`$and`) | (1, 1) | (1, 1) |
| `domain=SCAM` (không khớp) | (0, 0) | (0, 0) |
| `query(where={"domain":"SCAM"})` và `$and` với `verified` | `[[]]`, không ném lỗi | Xác nhận trường hợp (i) "có dữ liệu nhưng bộ lọc không khớp" thực sự cho exit 0 + INFO, không rơi vào `RETRIEVAL_ERROR` |

## 5. F3 — README và docs

| Yêu cầu | Kết quả | Bằng chứng |
|---|---|---|
| Cả 3 script mặc định chỉ trả `verified=true` | PASS | Đúng với mã |
| 389/389 kèm ngày 15/12/2026, không phải cam kết | PASS | Giữ nguyên |
| `search.py`, `hybrid_search.py`: INFO + exit 0; định nghĩa N, M theo nguồn (Chroma / `chunks.jsonl`) | PASS | Khớp mã của cả hai script |
| Phân biệt collection có dữ liệu nhưng không khớp (exit 0) và rỗng/không sẵn sàng (exit 2) | PASS | Khớp mã và phép thử §4.3 |
| `bm25_search.py`: không dùng Chroma, không INFO/`RETRIEVAL_ERROR`; rỗng → exit 0, stdout/stderr rỗng; thiếu `chunks.jsonl` → exit 1 `FileNotFoundError` | PASS | Log `q-fix-01b_bm25-help` (có `--chunks`), `bm25-default-empty` (exit 0, rỗng), `bm25-missing-chunks` (exit 1, `FileNotFoundError`); khớp quan sát riêng của Claude ở REVIEW_DOT1B |
| `RETRIEVAL_ERROR`/exit 2 chỉ cho `search.py`, `hybrid_search.py`, `eval_hit5.py` | PASS | Khớp mã |
| Không hướng dẫn tắt bộ lọc đã duyệt | PASS | |
| Bước 7 `sql/12` (Q-DB-02) còn nguyên | PASS | `README.md:38`, `docs/README_BAT_DAU.md:18` |
| `bm25_search.py` không bị sửa | PASS | Không có trong `4189ad5` |

## 6. Vấn đề còn tồn tại (không chặn merge)

| ID | Mức | Mô tả | Đề xuất |
|---|---|---|---|
| R1 | Quy trình | F1 đã được giải trình và thừa nhận. Project Owner cần **quyết định chấp nhận** giải trình | Project Owner xác nhận |
| R2 | Quy trình | Thư mục tạm gốc `%TEMP%\gds_test1b_95925a77-…` còn giữ theo Q4. Bằng chứng đã sao vào `evidence/F1_runA/` (đã commit `4bd8a99`), đã review xong | Có thể xóa **sau khi Project Owner xác nhận lần cuối**. Claude chưa xóa |
| R3 | Thấp | Log A/B chỉ nằm trong thư mục phiên Antigravity, ngoài repo, nên có thể mất khi phiên bị dọn. Đây là bằng chứng duy nhất của thông báo lỗi lần A | Nếu Project Owner muốn lưu lâu dài: sao `task-584.log` vào `evidence/F1_runA/` (đã rà nội dung: chỉ là lệnh `sqlcmd` cho DB thử nghiệm và kết quả; có đường dẫn hồ sơ người dùng, cần che như `manifest.txt`) |
| R4 | Thấp (cải tiến harness) | Ngoài 3 đề xuất của Antigravity: (a) bất kỳ thao tác dọn dẹp thủ công nào cũng phải kiểm **cả** `gds_test_harness` và `gds_test_run_id`, và cần Project Owner duyệt; (b) mỗi lần chạy harness ghi log `dot1b_sql-live_<run_id>.log`, kể cả lần lỗi; (c) dấu vân tay AFTER đặt trong `finally` | TASK riêng (ví dụ `Q-TEST-xx`) khi harness được dùng lại; không cần cho merge |
| R5 | Rất thấp | T-F2k chỉ kiểm `run_semantic_search` (vốn không bao giờ gọi `get`). Việc `main()` không đếm khi lỗi được đảm bảo bởi cấu trúc mã chứ không có test đầu-cuối. Cũng chưa có test CLI cho đường INFO + exit 0 | Tùy chọn: thêm test subprocess cho `search.py` với Chroma tạm (cần model nên có thể chậm). Không chặn |
| R6 | Thông tin | Các điểm M1–M5 của `REVIEW_DOT1B.md` (chi tiết `eval_hit5`, lỗi khởi tạo Chroma ra exit 1, ghi `err.number` ở T-B2, …) vẫn còn, đều mức rất thấp | Gom vào backlog |
| R7 | Thông tin | `BANG_CHUNG_F1.md` §3 dùng chữ "bị ghi đè" (suy luận của Claude), nay được đính chính bởi giải trình mục 6. Bằng chứng giữ nguyên, không sửa | Đính chính ghi tại báo cáo này |

## 6b. Cập nhật sau quyết định của Project Owner (15/12/2026)

- **R1:** Project Owner **chấp nhận** giải trình F1.
- **R2:** Project Owner xác nhận xóa. Trước khi xóa, Claude đã đối chiếu SHA256 của 7 tệp trong thư mục tạm gốc với bản sao đã commit tại `4bd8a99:.agent-workspace/evidence/F1_runA/tempdir_copy/`: khớp 7/7. Sau đó Claude xóa `%TEMP%\gds_test1b_95925a77-4a72-484b-ba24-d2628858c779`. Kiểm lại: không còn thư mục `gds_test1b_*` nào trong `%TEMP%`. Không thao tác gì khác (không SQL, không DB).

## 7. Đề xuất cho Project Owner

1. Chấp nhận giải trình F1 (R1).
2. Đồng ý xóa thư mục tạm gốc (R2). Claude sẽ chỉ xóa khi có xác nhận lần cuối.
3. Quyết định merge `dot1-ky-thuat` → `main` (9 commit TASK + 2 commit tài liệu `a4f0a70`, `4bd8a99`). Claude không tự merge.
4. Ghi R3–R6 vào backlog.
5. Q-DB-01 / D3 (áp SQL lên DB thật, sau khi sao lưu) là bước riêng, cần quyết định riêng.
