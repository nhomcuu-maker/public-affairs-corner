# Nâng cấp thu thập tài liệu và RAG bên trong Góc Dân Sinh

Bản này tích hợp với dự án NestJS sẵn có; **không tạo website thứ hai**. Thao tác `collect` chỉ truy cập URL HTTPS thuộc các cổng nguồn cho phép, do quản trị viên ghi trong `data/law_rag/seeds.csv`. Đối tượng seed phải là **URL của tài liệu cụ thể** được kiểm tra thủ công trước, không phải trang chủ hay trang tìm kiếm. Nhiều website dùng JavaScript, giới hạn truy cập hoặc chặn tự động; các URL đó sẽ báo lỗi, không lách hạn chế.

## Cài đặt Windows PowerShell

Tại thư mục gốc dự án (`GocDanSinh`):

```powershell
py -3 -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r tools/law_rag/requirements.txt
```

Điền file `data/law_rag/seeds.csv` với cột `url,domain,topic,title,doc_number,effective_from`. Ví dụ không chứa URL đoán trước; lấy đường dẫn thực tế tại vbpl.vn/vanban.chinhphu.vn hoặc cổng dịch vụ công. Mỗi văn bản có tiêu đề tiếng Việt dễ hiểu, `domain` là `LEGAL` hoặc `ADMIN`, `topic` phải nằm trong danh mục web.

```powershell
.\.venv\Scripts\python.exe tools/law_rag/pipeline.py collect
.\.venv\Scripts\python.exe tools/law_rag/pipeline.py process
node tools/catalog/sync-official.cjs
```

Bước cuối nhập metadata tài liệu vào `public/category-index.json`, hiện ngay trong `kho-van-ban.html` theo đúng `domain/topic`. Nó **không** tạo phiên bản `published` giả trong SQL, không làm thay đổi `knowledge_version`.

## Dựng chỉ mục tìm kiếm

Cài đầy đủ thư viện RAG/BM25 và dựng chỉ mục theo trình tự `process` → `index` → `bm25_search` → `hybrid_search`:

```powershell
.\.venv\Scripts\python.exe -m pip install -r tools/law_rag/requirements-rag.txt
.\.venv\Scripts\python.exe tools/law_rag/pipeline.py process
.\.venv\Scripts\python.exe tools/law_rag/pipeline.py index
.\.venv\Scripts\python.exe tools/law_rag/bm25_search.py "thủ tục hưởng trợ cấp thất nghiệp" --tokenizer underthesea --limit 5
.\.venv\Scripts\python.exe tools/law_rag/hybrid_search.py "thủ tục hưởng trợ cấp thất nghiệp" --tokenizer underthesea --rrf-k 60 --limit 5
```

Hoặc truy vấn ngữ nghĩa thuần qua ChromaDB:

```powershell
.\.venv\Scripts\python.exe tools/law_rag/search.py "Điều kiện hưởng trợ cấp thất nghiệp?" --domain LEGAL
```

**Lưu ý về bộ lọc kiểm duyệt và mã thoát (exit code):**
- Mặc định ở chế độ trả lời, cả ba script tìm kiếm (`bm25_search.py`, `hybrid_search.py`, `search.py`) **chỉ trả về các đoạn `verified=true`**.
- Tại lần kiểm tra ngày **15/12/2026**, kho dữ liệu mẫu có **389/389 đoạn** chưa duyệt (`verified=false`; số liệu ghi nhận tại thời điểm kiểm tra, không phải giá trị cố định hay cam kết về dữ liệu hiện tại). Kết quả rỗng khi chưa có đoạn nào được duyệt là **hành vi đúng theo thiết kế** cho tới khi tài liệu đi qua quy trình kiểm duyệt 3 vai trò.
- **`search.py` và `hybrid_search.py` khi kết quả rỗng hợp lệ:** trả về **exit code 0** kèm dòng `INFO: 0 kết quả; corpus=<N> đoạn, loại vì chưa duyệt=<M>` trên stderr (`N` đếm theo bộ lọc `--domain`/`--topic` trên collection Chroma với `search.py`, hoặc trên `chunks.jsonl` với `hybrid_search.py`; `M` là **số đoạn chưa duyệt trong phạm vi bộ lọc**, không phải số đoạn bị loại khỏi kết quả của câu truy vấn). Nếu collection Chroma **có dữ liệu** nhưng bộ lọc không khớp đoạn nào thì trả `corpus=0`, **exit code 0**; nếu collection Chroma **rỗng (0 đoạn) hoặc không sẵn sàng** thì báo `RETRIEVAL_ERROR`, **exit code 2**.
- **`bm25_search.py`:** không sử dụng ChromaDB, nên không in dòng `INFO` hay `RETRIEVAL_ERROR`. Khi kết quả rỗng hợp lệ: **exit code 0**, `stdout` và `stderr` rỗng; khi thiếu tệp `chunks.jsonl`: **exit code 1** (`FileNotFoundError`).
- **`RETRIEVAL_ERROR` + exit code 2:** chỉ áp dụng cho `search.py`, `hybrid_search.py` và `eval_hit5.py` khi lỗi truy xuất hoặc ChromaDB không sẵn sàng (không biến lỗi thành kết quả rỗng).

Trích xuất PDF scan cần OCR tiếng Việt và kiểm định chất lượng riêng. Mục `verified:false` có chủ đích. Đừng hiển thị tài liệu chưa duyệt như thông tin luật chính thức có hiệu lực.

## Phạm vi chưa hoàn thành

- Chưa có crawler phân trang/toàn quốc; không thể cam kết 20 văn bản mỗi chủ đề bằng dữ liệu không có thật.
- Chưa nối ChromaDB vào NestJS `/api/assistant/ask`: đó là thay đổi backend cần thiết kế quyền truy cập, lọc hiệu lực, ranking và dẫn nguồn. Hiện tại đây là pipeline ingest + index + bộ tìm kiếm RAG CLI; Ollama trên website tiếp tục dùng backend hiện tại.
- Danh mục tài liệu website cập nhật từ các nguồn đã ghi trong `seeds.csv`; nguồn trực tuyến cần có quyền truy cập hợp lệ. Không vượt CAPTCHA, giới hạn hoặc robots.
