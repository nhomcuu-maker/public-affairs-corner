# Q-FIX-01b — Kế hoạch và prompt bàn giao

Người soạn: Claude Code (Technical Lead), 15/12/2026.
**TRẠNG THÁI: Project Owner đã quyết định Q1 (duyệt có điều kiện; 3 điều kiện đã đưa vào bản này), Q2–Q4 (đồng ý). CHỜ XÁC NHẬN CUỐI CÙNG của Project Owner trước khi giao Antigravity.**
Cơ sở: `REVIEW_DOT1B.md` (F1, F2, F3) và yêu cầu Q-FIX-01b của Project Owner.

---

# PHẦN 1 — PHÂN TÍCH (cho Project Owner)

## 1.1. Bằng chứng F1 đã được Claude lưu

Thư mục: `.agent-workspace/evidence/F1_runA/`

- `BANG_CHUNG_F1.md`: dòng thời gian CREATE/DROP từ default trace; giới hạn của bằng chứng.
- `manifest.txt`: danh sách tệp, thời điểm, SHA256 của bản gốc và bản sao (khớp 7/7).
- `tempdir_copy/`: bản sao 7 tệp SQL đã chuyển token của lần chạy A.

Phát hiện mới khi lưu bằng chứng:
- Bốn script SQL (`01`, `03`, `10`, `12`) mà lần A đã dùng **giống hệt** bản đã commit, sau khi chuyển token.
- Do đó lỗi của lần A **không** nằm ở nội dung SQL. Nhiều khả năng nằm ở mã harness hoặc môi trường. Tệp cuối cùng được ghi là `cur_10…` lúc 21:34:00, tức lỗi xảy ra trong hoặc sau bước `sql/10` của T-N1.
- Mã harness của lần A không còn để đối chiếu, vì chưa được commit.

Thư mục tạm gốc `%TEMP%\gds_test1b_95925a77-…` **vẫn còn nguyên**. Theo Q4, chỉ xóa sau khi đủ 3 bước: (1) Antigravity giải trình; (2) Claude review độc lập; (3) Claude hỏi lại và Project Owner xác nhận lần cuối.

Rà soát thông tin nhạy cảm của `evidence/F1_runA/` (Q3): không có thông tin xác thực hay dữ liệu thật; đã che đường dẫn hồ sơ và tên tài khoản Windows trong `manifest.txt`. Chi tiết tại `BANG_CHUNG_F1.md` §0. Các tệp SQL trong `tempdir_copy/` được ghi rõ là bản sao đã chuyển đổi, chỉ phục vụ kiểm toán.

Giới hạn của bằng chứng trace:
- Default trace xoay vòng theo dung lượng, nên dữ liệu có thể sớm biến mất khỏi SQL Server.
- Bảng trong `BANG_CHUNG_F1.md` chỉ là bản ghi lại kết quả đã quan sát.
- Claude **không** chạy lại truy vấn trace ở bước này, vì Project Owner yêu cầu không chạy SQL.

## 1.2. F2 — Thiết kế

Nguồn sự thật của `search.py` là collection Chroma `gds_legal_v1`. `pipeline.py index` ghi metadata `domain`, `topic`, `verified` vào collection này.

Định nghĩa (bắt buộc ghi trong docstring):
- **N** = số đoạn (đếm theo `id` duy nhất) trong collection khớp bộ lọc `--domain`/`--topic` đang áp dụng, **trước** khi áp bộ lọc verified.
- **M** = trong N, số đoạn **chưa duyệt**: metadata `verified` **không phải** giá trị boolean `True` (thiếu khóa, `False` hay giá trị khác đều tính). Điều này khớp với điều kiện `where verified == True` mà `DenseChromaRetriever.search` dùng.
- **Điều kiện 1 của Project Owner:** M là **số đoạn chưa duyệt trong corpus sau bộ lọc domain/topic**, tức số đoạn mà bộ lọc verified không cho phép trả về. M **không** phải số đoạn thực tế bị loại khỏi kết quả của câu truy vấn cụ thể này: truy vấn chỉ lấy top-k gần nhất, nên tập "lẽ ra xuất hiện" phụ thuộc vào câu hỏi và không đo được nếu không chạy thêm truy vấn. Docstring, chú thích mã và README phải ghi đúng định nghĩa này. Định dạng dòng INFO giữ nguyên.
- Khi tắt `--only-verified` thì không có đoạn nào bị loại vì chưa duyệt, nên in **M = 0**.

Cách đếm:
- `collection.get(where=<chỉ domain/topic, cùng cú pháp $and như DenseChromaRetriever>, include=["metadatas"])`.
- Đếm trên tập `id` duy nhất, nên không tính trùng.
- Chỉ đếm khi kết quả rỗng. Không đổi kết quả tìm kiếm.
- `get` lỗi → `RetrievalError(...) from exc` → CLI exit 2.

Ràng buộc phạm vi:
- `hybrid_search.py` không được sửa. Vì vậy `search.py` phải dùng thuộc tính nội bộ `retriever._collection`. Chấp nhận được, nhưng phải ghi chú trong mã.
- Hàm đếm nhận `collection` làm tham số, để test tiêm collection giả.

**Điều kiện 3 của Project Owner — phân biệt hai trường hợp:**

| Trường hợp | Điều kiện | Hành vi CLI `search.py` |
|---|---|---|
| (i) Collection **có dữ liệu**, bộ lọc domain/topic không khớp đoạn nào | `retriever.available = True`, `count > 0`; `get` trả về 0 id | Kết quả rỗng hợp lệ: exit 0, `INFO: 0 kết quả; corpus=0 đoạn, loại vì chưa duyệt=0` |
| (ii) Collection **thực sự rỗng hoặc không sẵn sàng** (0 đoạn, thiếu collection, thiếu thư mục, lỗi mở) | `retriever.available = False` | `RETRIEVAL_ERROR` ra stderr, exit 2 (theo G1, không đổi). Hàm đếm **không được gọi** |

Hàm đếm chỉ chạy khi tìm kiếm đã thành công, tức chỉ ở trường hợp (i) hoặc khi kết quả rỗng do bộ lọc verified.

## 1.3. F3 — Thiết kế (phương án B)

Chỉ sửa khối "Lưu ý về bộ lọc kiểm duyệt và mã thoát" trong `README.md` và `docs/CAI_DAT_RAG_GOC_DAN_SINH.md`. Nội dung mới phải:
- Nêu rõ cả ba script mặc định chỉ trả về `verified=true`. Câu này đúng, giữ nguyên.
- Nêu riêng `search.py` và `hybrid_search.py` có dòng `INFO` khi rỗng, kèm định nghĩa N/M theo nguồn dữ liệu của từng script:
  - `search.py`: collection Chroma.
  - `hybrid_search.py`: `chunks.jsonl` (đã có sẵn trong mã).
- Mô tả đúng hành vi của `bm25_search.py` **theo kết quả chạy thực tế**:
  - Khi rỗng: exit 0, không in gì ra stdout và stderr (Claude đã quan sát).
  - Không dùng ChromaDB, nên không có `RETRIEVAL_ERROR`.
  - Hành vi khi thiếu hoặc hỏng `chunks.jsonl`: Antigravity **phải chạy thử và ghi đúng exit code quan sát được**, không suy đoán.
- **Điều kiện 2 của Project Owner — tham số `--chunks`:** Claude đã xác minh (15/12/2026, `HEAD = 02122af`) rằng `bm25_search.py` có `parser.add_argument("--chunks", default=str(CHUNKS_PATH))` ở dòng 235, và `--help` hiển thị `[--chunks CHUNKS]`. Antigravity vẫn phải tự chạy `--help`, ghi log và xác nhận lại **trước khi** dùng tham số này. Nếu không thấy `--chunks` trong `--help` thì bỏ phép thử (b) và báo cáo, không thay bằng cách khác.
- `RETRIEVAL_ERROR`/exit 2 chỉ áp dụng cho `search.py`, `hybrid_search.py` và `eval_hit5.py`.

## 1.4. Phạm vi tệp

| Loại | Tệp |
|---|---|
| Được sửa | `tools/law_rag/search.py`, `tools/law_rag/test_search.py`, `README.md`, `docs/CAI_DAT_RAG_GOC_DAN_SINH.md` |
| Được tạo (không commit) | `.agent-workspace/GIAI_TRINH_F1.md`; log `.agent-workspace/logs/q-fix-01b_*.log` |
| Cấm sửa | `tools/law_rag/bm25_search.py`, `hybrid_search.py`, `eval_hit5.py`, `src/*`, `sql/*`, `package.json`, `.env`, mọi tệp khác trong `.agent-workspace/` (gồm `evidence/`) |

## 1.5. Quyết định của Project Owner

| ID | Quyết định |
|---|---|
| Q1 | **Duyệt có điều kiện.** 3 điều kiện đã đưa vào bản này: định nghĩa M (§1.2, prompt §4); xác minh `--chunks` (§1.3, prompt §5–6); phân biệt N = 0 với collection rỗng hoặc không sẵn sàng (§1.2, prompt §4) |
| Q2 | **Đồng ý.** Antigravity tạo `.agent-workspace/GIAI_TRINH_F1.md`; không commit; không sửa bằng chứng F1 |
| Q3 | **Đồng ý.** Project Owner tự commit riêng `REVIEW_DOT1B.md`, `HANDOFF_Q-FIX-01B.md`, `evidence/F1_runA/`, `TASK_QUEUE.md`. Claude đã rà thông tin nhạy cảm (§1.1) |
| Q4 | **Đồng ý có điều kiện.** Giữ thư mục tạm gốc; chỉ xóa sau giải trình, review của Claude và xác nhận lần cuối của Project Owner |

**Còn chờ:** Project Owner xác nhận cuối cùng để giao prompt ở Phần 2.

---|---|---|
| Q1 | Duyệt giao Q-FIX-01b theo prompt ở Phần 2 | — |
| Q2 | Cho phép Antigravity tạo `.agent-workspace/GIAI_TRINH_F1.md` (không commit cùng mã) | Đồng ý |
| Q3 | Commit tài liệu điều phối mới (`REVIEW_DOT1B.md`, `HANDOFF_Q-FIX-01B.md`, `evidence/F1_runA/`, `TASK_QUEUE.md`) thành commit riêng trước khi giao, giống P4 lần trước. `tempdir_copy/` gồm 7 tệp SQL đã chuyển token, khoảng 270 KB | Project Owner commit riêng |
| Q4 | Xóa thư mục tạm gốc `%TEMP%\gds_test1b_95925a77-…` sau khi nhận và review giải trình F1 | Đồng ý; Claude sẽ hỏi lại trước khi xóa |

---

# PHẦN 2 — PROMPT CHO ANTIGRAVITY

> Dán nguyên phần dưới đây sau khi Project Owner duyệt.

## PROMPT Q-FIX-01B – GOCDANSINH

**Vai trò:** Engineering Executor · **Điều phối:** Claude Code (Technical Lead) · **Phê duyệt:** Project Owner
**Nhánh:** `dot1-ky-thuat` · **Thư mục:** `C:\Users\vothi\OneDrive\Desktop\GocDanSinh`

### 0. Bối cảnh và quyền hạn

Đợt 1b đã được review độc lập (`.agent-workspace/REVIEW_DOT1B.md`).
- Q-DB-02 (`b71c55f`) và G1 (`02122af`) **đạt**.
- Còn 3 điểm: **F1** (giải trình sự cố harness), **F2** (số liệu INFO sai trong `search.py`), **F3** (README mô tả sai `bm25_search.py`).

Ở nhiệm vụ này, bạn **không được**:
- Chạy SQL hoặc `sqlcmd` dưới bất kỳ hình thức nào.
- Chạy `npm run test:sql-feedback-status-live` hoặc harness.
- Kết nối bất kỳ database nào.
- Đọc `.env`.
- Cài package.
- Push, merge, sửa commit cũ, `reset`, `stash`, `clean`, `rebase`, `checkout` ghi đè, tạo nhánh.
- Xóa, di chuyển hoặc sửa thư mục `%TEMP%\gds_test1b_95925a77-4a72-484b-ba24-d2628858c779` và thư mục `.agent-workspace/evidence/` (bằng chứng F1). Việc xóa thư mục tạm chỉ do Project Owner quyết định sau khi Claude review giải trình.

Nếu phát hiện cần mở rộng phạm vi: **DỪNG – GHI NHẬN – BÁO CÁO**.

### 1. Kiểm tra ban đầu

```bash
git branch --show-current
git status --short
git log --oneline main..HEAD
```

- Nhánh phải là `dot1-ky-thuat`.
- HEAD phải chứa `b71c55f` và `02122af`.
- Nếu có thay đổi chưa commit mà không rõ chủ sở hữu: dừng và báo cáo.

Đọc: `.agent-workspace/REVIEW_DOT1B.md` (§3.4, §5), `.agent-workspace/evidence/F1_runA/BANG_CHUNG_F1.md`, tệp này. Không quét lại cả repository.

### 2. Thứ tự

**F1 (chỉ viết báo cáo) → F2 → F3 → kiểm thử → một commit.**

---

### 3. F1 — Giải trình sự cố harness (chỉ viết tài liệu)

Tạo `.agent-workspace/GIAI_TRINH_F1.md` (Project Owner đã cho phép, Q2). **Không commit tệp này. Không sửa bất kỳ tệp nào trong `.agent-workspace/evidence/`.**

Trả lời từng mục dưới đây. Mỗi câu trả lời phải gắn **đúng một** nhãn:

- **[BẰNG CHỨNG]**: có dữ liệu kiểm tra được (log, tệp, lịch sử lệnh, lịch sử phiên làm việc của bạn). Ghi rõ nguồn.
- **[SUY LUẬN]**: kết luận rút ra từ bằng chứng gián tiếp. Ghi rõ căn cứ.
- **[KHÔNG XÁC MINH ĐƯỢC]**: không còn dữ liệu.

Câu hỏi:

1. Nguyên nhân lần chạy A (`run_id 95925a77-…`, 21:33:50) thất bại ở chu kỳ 2. Thông báo lỗi nguyên văn nếu còn.
2. Những thay đổi đã thực hiện giữa lần A và lần B (21:35:10): tệp nào, nội dung gì. Lưu ý: Claude đã xác minh 4 script SQL của lần A giống bản đã commit (xem `BANG_CHUNG_F1.md` §1).
3. Lệnh `sqlcmd` nguyên văn đã DROP `GocDanSinh_Test1b` lúc 21:34:41.
4. Trước lần DROP đó, có kiểm tra `gds_test_harness = 1` và `gds_test_run_id = 95925a77-…` hay không. Bằng cách nào.
5. Ai hoặc tiến trình nào chạy lệnh DROP (bạn chạy tay, script, hay công cụ khác).
6. Vì sao log của lần A (và lần B) bị ghi đè.
7. Vì sao thư mục tạm của lần A còn sót.
8. Lượt dấu vân tay "AFTER" trên DB thật của lần A có được chạy không. Nếu có, kết quả là gì.
9. Danh sách bằng chứng hiện còn mà bạn nắm giữ (ví dụ lịch sử terminal, lịch sử phiên).
10. Bạn đề xuất gì để tránh lặp lại (chỉ đề xuất, không sửa harness trong nhiệm vụ này).

Quy tắc:
- **Không** tạo lại hoặc phỏng đoán nội dung log đã mất rồi trình bày như log.
- **Không** chạy lại harness hoặc SQL để "tái hiện".
- Có điều gì mâu thuẫn với `BANG_CHUNG_F1.md` thì ghi rõ mâu thuẫn đó.

---

### 4. F2 — Sửa số liệu INFO trong `tools/law_rag/search.py`

**Nguyên nhân hiện tại:** `unverified_est = corpus_count if args.only_verified else 0` coi toàn bộ collection là chưa duyệt, và bỏ qua bộ lọc `--domain`/`--topic`.

**Yêu cầu:**

1. Thêm hàm thuần, có docstring định nghĩa N và M:
   ```python
   def count_filtered_corpus(collection, domain=None, topic=None) -> tuple[int, int]:
       """Trả về (N, M).
       N = số id duy nhất trong collection khớp domain/topic (trước bộ lọc verified).
       M = số đoạn CHƯA DUYỆT trong corpus sau bộ lọc domain/topic: trong N, số id
           có metadata 'verified' không phải boolean True (thiếu khóa / False /
           giá trị khác đều tính). M KHÔNG phải số đoạn thực tế bị loại khỏi
           kết quả top-k của câu truy vấn hiện tại."""
   ```
   - Dùng `collection.get(where=..., include=["metadatas"])`. Mệnh đề `where` chỉ gồm `domain`/`topic`, cùng cú pháp với `DenseChromaRetriever.search` (`$and` khi có cả hai; không truyền `where` khi không có bộ lọc).
   - Đếm theo tập `id` duy nhất.
   - `get` ném lỗi → `raise RetrievalError(...) from exc`.
2. Thêm hàm định dạng:
   ```python
   def format_empty_info(n: int, m: int, only_verified: bool) -> str
   ```
   Trả về `INFO: 0 kết quả; corpus=<N> đoạn, loại vì chưa duyệt=<M>`. Khi `only_verified=False` thì in `M = 0`.
3. `main()`. Phân biệt bắt buộc (điều kiện 3 của Project Owner):
   - **Collection rỗng hoặc không sẵn sàng** (`retriever.available = False`, gồm cả collection 0 đoạn): giữ nguyên hành vi G1, tức `search` ném `RetrievalError` → `RETRIEVAL_ERROR` + exit 2. **Không** gọi hàm đếm, **không** in INFO.
   - **Collection có dữ liệu, kết quả rỗng** (do bộ lọc domain/topic không khớp, hoặc do bộ lọc verified): in INFO, exit 0. Nếu bộ lọc domain/topic không khớp đoạn nào thì in `corpus=0 đoạn, loại vì chưa duyệt=0`.
   - Chỉ khi `results` rỗng mới gọi `count_filtered_corpus(retriever._collection, domain, topic)`. Ghi chú trong mã rằng dùng `_collection` vì `hybrid_search.py` nằm ngoài phạm vi sửa.
   - In dòng INFO ra stderr, exit 0.
   - `RetrievalError` từ bước đếm → `RETRIEVAL_ERROR: …` ra stderr, exit 2.
   - Để làm được việc này, cho phép đổi giá trị trả về của `run_semantic_search` (ví dụ trả về retriever hoặc collection thay vì `count`). Cập nhật mọi nơi gọi hàm này **trong `search.py` và `test_search.py`**.
4. Xóa hoàn toàn biến `unverified_est` và mọi phép ước lượng.
5. **Không đổi:** kết quả tìm kiếm và định dạng JSON đầu ra, mặc định `--only-verified`, giới hạn `limit`, thuật toán, `hybrid_search.py`.
6. Nếu không thể đếm chính xác bằng cơ chế trên (ví dụ `get` không trả về metadata): **dừng và báo cáo**. Không được thay bằng số ước lượng.

**Unit test mới** trong `tools/law_rag/test_search.py`. Chỉ dùng collection giả có phương thức `get(where=None, include=None)` mô phỏng lọc theo `domain`/`topic` và `$and`. Không dùng ChromaDB thật, mô hình hay mạng.

| ID | Kịch bản | Kỳ vọng |
|---|---|---|
| T-F2a | 5 đoạn, tất cả `verified=False` | (5, 5) |
| T-F2b | 5 đoạn: 2 `True`, 2 `False`, 1 thiếu khóa `verified` | (5, 3) |
| T-F2c | Lọc `domain="LEGAL"` trên corpus nhiều domain | N, M chỉ tính đoạn LEGAL |
| T-F2d | Lọc `topic` | N, M chỉ tính đoạn đúng topic |
| T-F2e | Lọc cả `domain` và `topic` | Chỉ tính giao của hai điều kiện; collection giả nhận đúng cú pháp `$and` |
| T-F2f | Collection giả **có dữ liệu** nhưng bộ lọc domain/topic không khớp đoạn nào | (0, 0), không ném lỗi; dòng INFO có `corpus=0 đoạn, loại vì chưa duyệt=0` |
| T-F2g | `format_empty_info(n, m, only_verified=False)` | Dòng INFO có `loại vì chưa duyệt=0` |
| T-F2h | `get` trả về `id` trùng | Không tính trùng |
| T-F2i | `get` ném `RuntimeError` | `RetrievalError`, giữ `__cause__` |
| T-F2j | Hồi quy: T-G1a…T-G1h vẫn PASS, kết quả tìm kiếm không đổi | PASS |
| T-F2k | Retriever không sẵn sàng (`available=False`, `count=0`, tức collection thực sự rỗng) đi qua đường của `main`/`run_semantic_search` | Ném `RetrievalError` (CLI: `RETRIEVAL_ERROR`, exit 2); **hàm đếm không được gọi** (collection giả ghi nhận số lần gọi `get` = 0); không có dòng INFO |
| T-F2l | Docstring `count_filtered_corpus` nêu rõ M là "số đoạn chưa duyệt trong corpus sau bộ lọc domain/topic", không phải "số đoạn bị loại khỏi top-k" | Kiểm bằng review mã (Claude); không cần test tự động |

Ghi chú: collection thực sự rỗng (0 đoạn) hoặc không sẵn sàng là `RETRIEVAL_ERROR`/exit 2 theo G1 (T-G1e, T-F2k). Hành vi này **không đổi**. T-F2f chỉ áp dụng cho collection **có dữ liệu**.

---

### 5. F3 — Sửa tài liệu (phương án B; không sửa `bm25_search.py`)

Chỉ thay khối **"Lưu ý về bộ lọc kiểm duyệt và mã thoát (exit code)"** trong `README.md` (mục "Dựng chỉ mục tìm kiếm") và khối tương ứng trong `docs/CAI_DAT_RAG_GOC_DAN_SINH.md`. Không sửa chỗ khác. Giữ nguyên bước 7 `sql/12` của Q-DB-02.

Trước khi viết, **chạy thử và ghi log** hành vi thực tế của `bm25_search.py` (chỉ đọc dữ liệu, không ghi gì):
- (0) **Xác minh tham số trước:** chạy `bm25_search.py --help`, lưu log, xác nhận có `--chunks`. Claude đã thấy tham số ở dòng 235 và trong `--help` tại `02122af`, nhưng bạn phải tự kiểm lại. Không thấy thì **bỏ (b)** và báo cáo; không đoán tên tham số khác, không sửa `bm25_search.py`.
- (a) Truy vấn bình thường với bộ lọc mặc định: ghi exit code, số dòng stdout, nội dung stderr.
- (b) Chỉ khi (0) xác nhận có `--chunks`: trỏ `--chunks` tới một đường dẫn không tồn tại trong thư mục tạm; ghi exit code và dòng lỗi cuối.

Nội dung bắt buộc:
1. Cả ba script mặc định chỉ trả về đoạn `verified=true`.
2. Số liệu 389/389 kèm ngày 15/12/2026, nói rõ không phải cam kết. Giữ nguyên ý cũ.
3. `search.py` và `hybrid_search.py`: rỗng hợp lệ → exit 0 + `INFO: 0 kết quả; corpus=<N> đoạn, loại vì chưa duyệt=<M>`. Định nghĩa N, M cho từng script: `search.py` dựa trên collection Chroma; `hybrid_search.py` dựa trên `chunks.jsonl`. Cả hai sau bộ lọc `--domain`/`--topic`. Ghi rõ **M là số đoạn chưa duyệt trong phạm vi bộ lọc, không phải số đoạn bị loại khỏi kết quả của câu truy vấn**.
   - Phân biệt: collection Chroma có dữ liệu nhưng bộ lọc không khớp → `corpus=0`, exit 0. Collection Chroma rỗng hoặc không sẵn sàng → `RETRIEVAL_ERROR`, exit 2.
4. `bm25_search.py`: mô tả đúng kết quả quan sát ở (a) và (b). **Không** nói nó in INFO hay `RETRIEVAL_ERROR`. Nói rõ nó không dùng ChromaDB.
5. `RETRIEVAL_ERROR` + exit 2 chỉ áp dụng cho `search.py`, `hybrid_search.py`, `eval_hit5.py`.
6. Không hướng dẫn tắt bộ lọc đã duyệt để có kết quả.

---

### 6. Kiểm thử

Mỗi lệnh có một log riêng `.agent-workspace/logs/q-fix-01b_<tên>.log`. Mỗi log ghi: lệnh, thời điểm, exit code, stdout, stderr, kết luận PASS/FAIL/NOT RUN. Không ghi PASS nếu chưa chạy. Không commit log.

```bash
.venv\Scripts\python -m unittest discover -s tools/law_rag -p "test_*.py" -v
.venv\Scripts\python -m unittest discover -s tools/eval -p "test_*.py" -v
npm run test:offline
npx tsc --noEmit -p tsconfig.json
.venv\Scripts\python tools/law_rag/bm25_search.py --help
.venv\Scripts\python tools/law_rag/bm25_search.py "thủ tục hưởng trợ cấp thất nghiệp" --limit 3
# Chỉ chạy lệnh dưới nếu --help xác nhận có --chunks:
.venv\Scripts\python tools/law_rag/bm25_search.py "x" --chunks <thư_mục_tạm>\khong_ton_tai.jsonl
```

Điều kiện đạt:
- T-F2a…T-F2k PASS (T-F2l do Claude review).
- Law RAG PASS với số test **> 22**.
- Evaluation 8 PASS.
- Offline 35/35.
- `tsc` exit 0.
- `git diff` không chạm `bm25_search.py`, `hybrid_search.py`, `eval_hit5.py`, `sql/`, `src/`, `package.json`.

Không chạy `test:sql-feedback-status-live`. Q-DB-02 không bị chạm, nên không cần chạy lại.

### 7. Git

Trước khi commit: `git diff`, `git diff --cached`, `git status --short`. Chỉ stage **4 tệp**:
- `tools/law_rag/search.py`
- `tools/law_rag/test_search.py`
- `README.md`
- `docs/CAI_DAT_RAG_GOC_DAN_SINH.md`

Commit đúng thông điệp:

```text
Q-FIX-01b: Correct retrieval diagnostics and documentation
```

Không push, không merge. Không commit `.agent-workspace/` (kể cả `GIAI_TRINH_F1.md` và log).

Một lỗi vẫn còn sau 2 vòng sửa: dừng, báo nguyên nhân, bằng chứng và phương án.

### 8. Báo cáo

```text
### Q-FIX-01b – ĐẠT | ĐẠT CÓ ĐIỀU KIỆN | CHƯA ĐẠT

F1
- Tệp giải trình: .agent-workspace/GIAI_TRINH_F1.md
- Nguyên nhân (nhãn):
- Diễn biến (nhãn):
- Lệnh đã chạy, gồm lệnh DROP 21:34:41 (nhãn):
- Bằng chứng còn lại:
- Thông tin không thể xác minh:

F2
- Nguyên nhân:
- Logic tính mới (định nghĩa N, M):
- T-F2a … T-F2k: PASS / FAIL + dòng kết quả nguyên văn
- Phân biệt N=0 (collection có dữ liệu) và collection rỗng/không sẵn sàng: bằng chứng

F3
- Xác minh --chunks qua --help (0): trích nguyên văn
- Kết quả chạy thử bm25_search.py (a), (b): exit code + trích nguyên văn
- Nội dung README đã sửa (trích):
- Nội dung docs đã sửa (trích):
- Xác nhận không sửa bm25_search.py (git diff --stat):

Git
- Commit hash:
- Tệp thay đổi:
- git status --short:
- git log --oneline main..HEAD:

Kiểm thử
- Mỗi lệnh: exit code, kết quả nguyên văn, đường dẫn log

Kết luận: ĐẠT | ĐẠT CÓ ĐIỀU KIỆN | CHƯA ĐẠT (kèm lý do)
```

Kết thúc bằng báo cáo có bằng chứng. Chờ Claude review độc lập. Không tự xử lý TASK khác.
