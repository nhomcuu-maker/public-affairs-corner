# Hướng dẫn cài đặt, chạy và triển khai Góc Dân Sinh

Gom các hướng dẫn cài đặt CSDL, chạy trên máy, RAG, chạy AI tự động và triển khai online. Mỗi phần là một tệp cũ, giữ nguyên nội dung.

## Mục lục

1. [Phần 1. CẬP NHẬT THIẾT LẬP CSDL VÀ ĐĂNG NHẬP](#phần-1-cập-nhật-thiết-lập-csdl-và-đăng-nhập)
2. [Phần 2. GÓC DÂN SINH — BẢN DÙNG NGAY TRÊN MÁY HIỆN TẠI](#phần-2-góc-dân-sinh--bản-dùng-ngay-trên-máy-hiện-tại)
3. [Phần 3. Nâng cấp thu thập tài liệu và RAG bên trong Góc Dân Sinh](#phần-3-nâng-cấp-thu-thập-tài-liệu-và-rag-bên-trong-góc-dân-sinh)
4. [Phần 4. Chay AI va dong bo du lieu cho khong can tham tac tung bai](#phần-4-chay-ai-va-dong-bo-du-lieu-cho-khong-can-tham-tac-tung-bai)
5. [Phần 5. Kho van ban theo danh muc - ban nang cap co kiem soat](#phần-5-kho-van-ban-theo-danh-muc---ban-nang-cap-co-kiem-soat)
6. [Phần 6. Hướng dẫn Deploy Góc Dân Sinh chạy online 24/7 (Render + Azure SQL Free)](#phần-6-hướng-dẫn-deploy-góc-dân-sinh-chạy-online-247-render--azure-sql-free)

---
## Phần 1. CẬP NHẬT THIẾT LẬP CSDL VÀ ĐĂNG NHẬP

> Trước đây là tệp `docs/README_BAT_DAU.md`.

Sử dụng `sql/03_Thiet_Lap_Dang_Nhap.sql` và `sql/04_Phan_Quyen_Quan_Tri.sql` theo đúng thứ tự bên dưới. **KHÔNG** chạy lại `sql/01_GocDanSinh_Tao_Bang_Va_Nap_Du_Lieu.sql` trên database đang có dữ liệu.

## GÓC DÂN SINH — CÁCH CHẠY WEBSITE + SQL SERVER

**Tên database duy nhất:** `GocDanSinh` (không có đuôi `v4`, `v4_1`).

### A. Thứ tự chạy script SQL trong SSMS

1. Mở SQL Server Management Studio, kết nối `localhost`, **Windows Authentication**.
2. Khi database `GocDanSinh` **chưa tồn tại**, chạy lần lượt theo đúng thứ tự:
   - `sql/01_GocDanSinh_Tao_Bang_Va_Nap_Du_Lieu.sql` (52 bảng, 116 FK, dữ liệu nền — chỉ chạy **1 lần**).
   - `sql/03_Thiet_Lap_Dang_Nhap.sql` (tài khoản và phiên đăng nhập).
   - `sql/04_Phan_Quyen_Quan_Tri.sql` (phân quyền quản trị).
   - `sql/07_Nap_Tri_Thuc_MVP_Va_Lien_Ket.sql` (tri thức mẫu 3 lĩnh vực và liên kết chéo).
   - `sql/10_Tao_Bang_Phan_Hoi_Tro_Ly.sql` (bảng phản hồi trợ lý).
   - `sql/11_Schema_Bo_Sung_RSS.sql` (hàng chờ nguồn Công báo).
   - `sql/12_Mo_Rong_Trang_Thai_Phan_Hoi.sql` (chạy sau `sql/11` để nâng cấp database đã có, đồng bộ ràng buộc `CK_assistant_feedback_status` lên đủ 8 trạng thái).
3. Các script kiểm tra **chỉ đọc (READ_ONLY)** có thể chạy nhiều lần bất cứ lúc nào:
   - `sql/02_GocDanSinh_Kiem_Tra_Toan_Bo.sql`
   - `sql/08_Kiem_Tra_Tri_Thuc_READ_ONLY.sql`
   - `sql/09_Kiem_Tra_Tim_Kiem_READ_ONLY.sql`
4. **Không chạy lại File 01** khi database đã được tạo, không đổi tên database cũ, không sao chép dữ liệu thủ công từ database cũ.

**Lưu ý:** Có 8 file PDF kèm theo trong thư mục `evidence/`. SHA-256 byte của chúng khớp metadata trong SQL. SQL Server không tự lưu toàn bộ byte PDF; bảng `file_asset` chỉ lưu đường dẫn logic, SHA-256, kích thước và MIME. **Không di chuyển PDF vào `public/`**, vì chúng chưa được xét duyệt để công khai.

### B. Chạy cả Frontend và Backend trong VS Code

1. Mở **thư mục chứa** `package.json`, `public/`, `src/` bằng VS Code → File → Open Folder.
2. Trong Terminal của VS Code chạy các lệnh bên dưới, mỗi lệnh chờ chạy xong rồi mới sang lệnh sau:

```powershell
npm install
npm run setup
npm run build
npm run dev
```

Lệnh `npm run setup` tạo file `.env` với `DB_DATABASE=GocDanSinh` và một khóa dev ngẫu nhiên. Nếu file `.env` đã tồn tại, lệnh **không ghi đè**, chỉ kiểm tra tên database. Nếu đang dùng `.env` từ backend cũ, bạn phải sửa `DB_DATABASE=GocDanSinh` trước. Mặc định dùng **ODBC Driver 17 for SQL Server** và Windows Authentication như máy bạn.

Nếu muốn tiện hơn, sau khi đã tạo database trong SSMS, bạn có thể nhấp đúp `scripts/BAT_DAU_WINDOWS.cmd` để tự kiểm tra `.env`, cài npm nếu cần và chạy Backend.

3. Khi Terminal hiện `Connected to SQL Server database GocDanSinh` và `Nest application successfully started`, mở:

**http://127.0.0.1:3001/**

Website và API đều chạy từ **cổng 3001**, **không dùng Go Live / cổng 5500**. Không mở HTML theo dạng `file://`.

### C. Các đường dẫn kiểm tra

- Trang chủ: `http://127.0.0.1:3001/`
- Pháp luật & Quyền lợi: `http://127.0.0.1:3001/phap-luat-quyen-loi.html`
- Thủ tục hành chính: `http://127.0.0.1:3001/thu-tuc-hanh-chinh.html`
- Cảnh báo lừa đảo: `http://127.0.0.1:3001/canh-bao-lua-dao.html`
- **Trang kiểm tra hệ thống riêng:** `http://127.0.0.1:3001/kiem-tra-he-thong.html` (chỉ localhost, development)
- Kiểm tra kết nối API: `http://127.0.0.1:3001/api/health`
- 3 module: `http://127.0.0.1:3001/api/domains`
- Danh mục hành chính: `http://127.0.0.1:3001/api/categories?domain=ADMIN`
- Nội dung được công bố: `http://127.0.0.1:3001/api/content?domain=ADMIN`
- Thủ tục được công bố: `http://127.0.0.1:3001/api/procedures`

`/api/procedures` và `/api/content?domain=ADMIN` **đúng ra sẽ rỗng sau khi chạy SQL File 01** vì thủ tục hộ chiếu có trạng thái `draft` và chứng cứ chưa xác minh. Đó là chính sách bảo vệ nội dung pháp luật, không phải lỗi tích hợp.

### D. Xem thực tế bản nháp hộ chiếu đã nhập vào SQL Server

Mở `http://127.0.0.1:3001/kiem-tra-he-thong.html` → **Xem bản nháp thủ tục hộ chiếu**, hoặc truy cập trực tiếp `http://127.0.0.1:3001/kiem-tra-ban-nhap.html`. Trên các trang giao diện công khai không đặt nút xem bản nháp.

- Mở file `.env` trong VS Code (file này nằm ở root dự án, **không** ở `public/`).
- Sao chép **giá trị** của `DEV_PREVIEW_KEY` (không sao chép chữ `DEV_PREVIEW_KEY=`), dán vào ô mật khẩu của trang kiểm tra.
- Bấm **Đọc bản nháp từ SQL**. Trang sẽ lấy từ API được bảo vệ và hiển thị dữ liệu thật: tên thủ tục, trình tự, hồ sơ, lệ phí, kênh tiếp nhận, 7 văn bản và 8 nguồn.
- Khóa không được lưu trong localStorage hoặc đưa vào JavaScript tĩnh. API chỉ cho phép request từ localhost trong chế độ `NODE_ENV=development`.
- **Không chia sẻ khóa hoặc ảnh chụp `.env`.**

**Bước tiếp theo sau khi xác nhận Backend chạy:**

1. Mở trang chủ `/` và tải lại Ctrl+F5: phải chỉ còn giao diện gốc, không có khung "Kết nối dữ liệu Góc Dân Sinh" hay số đếm `0/0/0`.
2. Mở `/kiem-tra-he-thong.html` để xem API kết nối, 3 module, tổng danh mục và số nội dung **đã công bố**.
3. Từ đó mở `/kiem-tra-ban-nhap.html`, nhập khóa `DEV_PREVIEW_KEY` lấy từ file `.env` tại thư mục gốc của chính dự án đang chạy, bấm **Đọc bản nháp từ SQL**. Đối chiếu số bước/hồ sơ/phí/căn cứ/nguồn. Không cung cấp khóa này trong cuộc trò chuyện.
4. Nếu các con số khớp, quay lại xây dựng API xác thực và quy trình kiểm duyệt; **không** sửa trực tiếp `editorial_status` sang `published`.

### E. Phân biệt phần nào đã thật sự được triển khai

| Chức năng | Trạng thái |
|---|---|
| 6 trang giao diện, banner và điều hướng | Giữ nguyên trên tải trang, không tự chèn bảng kỹ thuật |
| Trang kiểm tra hệ thống nội bộ | Chỉ trên localhost, tách khỏi trang chủ |
| SQL Server GocDanSinh qua NestJS và ODBC 17 | Đã viết cấu hình, cần kiểm thử trên máy của bạn |
| API health, 3 module, danh mục | Đã viết kết nối tới SQL |
| Tìm kiếm dữ liệu **đã công bố** | Đã nối API, không đưa draft ra công khai |
| Kiểm tra hộ chiếu draft tại localhost với khóa dev | Đã nối API nội bộ |
| Đăng nhập / Đăng ký | Chưa có API xác thực thật; biểu mẫu được chặn gửi dữ liệu giả |
| AI hỏi đáp tự động | Chưa có mô hình AI/RAG chạy; chat chỉ tra cứu nội dung đã công bố |
| Gửi báo cáo lừa đảo / tải tài liệu | Chưa có backend upload và file cẩm nang được xác minh |

> Đây là bộ mã nguồn dành cho phát triển tại máy cá nhân, **chưa đủ để triển khai công khai trên Internet**; nội dung lệ phí 0 đồng và phạm vi mã thủ tục tỉnh/trung ương cần thẩm định pháp lý.

### F. Tự kiểm tra mã nguồn

- **Kiểm thử ngoại tuyến (KHÔNG cần SQL Server):**

```powershell
npm run test:offline
npm run test:static
npm run test:frontend
npm run test:integration-static
```

- **Kiểm thử trực tuyến (BẮT BUỘC có SQL Server và `npm run dev` đang chạy):** `npm run test:auth-http`, `npm run test:knowledge-http`, `npm run test:search-http`, `npm run test:assistant-http`, `npm run test:feedback-http`, `npm run test:source-http`.

Không có lệnh nào của NestJS tự tạo, xóa hoặc chỉnh cấu trúc SQL. Hãy chạy SQL trong SSMS trước.

---

## Phần 2. GÓC DÂN SINH — BẢN DÙNG NGAY TRÊN MÁY HIỆN TẠI

> Trước đây là tệp `docs/SU_DUNG_GOC_DAN_SINH_TREN_MAY_HIEN_TAI.md`.


### Mục đích và phạm vi

Bản vá này KHÔNG nhập, duyệt hoặc xuất bản tài liệu. Không thay đổi SQL Server và không can thiệp tác vụ RSS 08:00. Thay đổi: trang `/bat-dau.html`, liên kết từ trang chủ, tình huống mẫu của trang tìm kiếm không ép đăng nhập, liên kết tra cứu nguồn chính thức khi chưa có nội dung công khai, và bộ kiểm tra HTTP read-only.

### Cài đặt

1. Sao lưu thư mục `D:\trường\Đồ án\GocDanSinh`.
2. Giải nén ZIP vào đúng thư mục dự án, giữ cấu trúc `public/`, `tools/`, `docs/`; đồng ý thay thế các tệp tương ứng. Không giải nén vào thư mục con mới.
3. Không cần chạy SQL migration, không cần chỉnh `.env`, không cần cài npm package mới.
4. Tại PowerShell:

```powershell
Set-Location -LiteralPath 'D:\trường\Đồ án\GocDanSinh'
node tools/test-public-start.cjs
npm run build
npm run test:offline
```

5. Chỉ dùng **một** phiên website trên `http://127.0.0.1:3001/`. Nếu server đang chạy với watch và đã nhận tệp tĩnh, nhấn `Ctrl+F5` trên trình duyệt. Nếu cần khởi động lại, ngừng phiên cũ trước để tránh `EADDRINUSE`.
6. Mở `http://127.0.0.1:3001/bat-dau.html`, chọn địa phương, tìm kiếm, mở trợ lý.
7. Kiểm tra HTTP read-only:

```powershell
node tools/test-public-live-http.cjs
```

Nếu kết quả ghi `PUBLIC CONTENT PENDING: 0`, trang web vẫn hoạt động về kỹ thuật nhưng chưa có nội dung pháp luật/thủ tục *đã được duyệt để hiển thị*. Không biến 50 RSS metadata thành nội dung đã xác minh.

### Lộ trình xuất bản nội dung đầu tiên, KHÔNG BỎ QUA KIỂM DUYỆT

1. Mở `http://127.0.0.1:3001/admin.html`, đăng nhập bằng tài khoản nội bộ có quyền biên tập. Tập trung trước vào 3 bản nháp MVP: `GDS-MVP-LEGAL-BHTN`, `GDS-MVP-ADMIN-TCTN`, `GDS-MVP-SCAM-MAODANH-BHXH`.
2. Kiểm tra lại điều khoản pháp luật, mốc thời gian, mẫu đơn, phạm vi địa phương và nguồn gốc tài liệu trực tiếp từ cơ quan ban hành. Không coi PDF candidate hay metadata RSS pending là chứng cứ đã chấp nhận.
3. Bổ sung chứng cứ/snapshot nguồn gốc đủ điều kiện và xác minh độc lập theo mô hình cơ sở dữ liệu hiện có. Trước đó, các bản nháp thiếu `accepted` snapshot sẽ không được phép xuất bản.
4. Người soạn/gửi duyệt, người phê duyệt và người công bố phải tách biệt theo guard và stored procedure hiện có. Nếu chỉ có một tài khoản Admin, **không thể bỏ qua bước tách người** để xuất bản nhanh. Không sửa trực tiếp `editorial_status`, `source_verification` hoặc stored procedure nhằm vượt điều kiện.
5. Sau khi xuất bản thành công theo quy trình, chạy lại `node tools/test-public-live-http.cjs` và thử tra cứu một nội dung bằng `bat-dau.html`, `thu-tuc-hanh-chinh.html`, `tim-kiem-tri-thuc.html`, `tro-ly-ai.html`.

### Các giới hạn hiện tại

- Mới phục vụ từ máy cá nhân, chưa truy cập công khai từ Internet.
- Không có câu trả lời pháp lý tự phát khi nguồn công khai còn trống. API trợ lý có thể trả `INSUFFICIENT_EVIDENCE`, đó là ứng xử đúng về an toàn.
- Phần mô tả/thiết kế tĩnh trên các trang chuyên mục không tương đương một bài đã kiểm duyệt. Chỉ kết quả trả từ API công khai và nội dung thực tế được xuất bản mới được xem là nguồn đã qua hệ thống xét duyệt.
- Thao tác kiểm tra HTTP sử dụng đường dẫn localhost; không gửi dữ liệu tài khoản hay đọc bản nháp.
- Đường dẫn đến cổng nhà nước là liên kết tham khảo truy cập trực tiếp; không có nghĩa Góc Dân Sinh đã tự kiểm tra toàn văn/hiệu lực tại thời điểm truy cập.

---

## Phần 3. Nâng cấp thu thập tài liệu và RAG bên trong Góc Dân Sinh

> Trước đây là tệp `docs/CAI_DAT_RAG_GOC_DAN_SINH.md`.


Bản này tích hợp với dự án NestJS sẵn có; **không tạo website thứ hai**. Thao tác `collect` chỉ truy cập URL HTTPS thuộc các cổng nguồn cho phép, do quản trị viên ghi trong `data/law_rag/seeds.csv`. Đối tượng seed phải là **URL của tài liệu cụ thể** được kiểm tra thủ công trước, không phải trang chủ hay trang tìm kiếm. Nhiều website dùng JavaScript, giới hạn truy cập hoặc chặn tự động; các URL đó sẽ báo lỗi, không lách hạn chế.

### Cài đặt Windows PowerShell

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

### Dựng chỉ mục tìm kiếm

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

**Thử mô hình nhúng NVIDIA Nemotron-3.5-Embed-1B (tùy chọn):** mặc định vẫn là MiniLM. Nemotron dùng collection riêng `gds_legal_nemotron_v1` nên không ảnh hưởng chỉ mục cũ. Lần đầu phải tải khoảng 3,1 GB từ Hugging Face và cài thêm phần xử lý ảnh mà mô hình yêu cầu; chạy bằng CPU cần khoảng 6 GB RAM trống, lập chỉ mục 389 đoạn mất khoảng 20 phút trên i5-12500H.

```powershell
.\.venv\Scripts\python.exe -m pip install "sentence-transformers[image]>=5.4,<6"
.\.venv\Scripts\python.exe tools/law_rag/pipeline.py index --embedding nemotron --download
.\.venv\Scripts\python.exe tools/law_rag/eval_hit5.py data/law_rag/dev_hit5.csv --embedding nemotron
```

**Lưu ý về bộ lọc kiểm duyệt và mã thoát (exit code):**
- Mặc định ở chế độ trả lời, cả ba script tìm kiếm (`bm25_search.py`, `hybrid_search.py`, `search.py`) **chỉ trả về các đoạn `verified=true`**.
- Tại lần kiểm tra ngày **15/12/2026**, kho dữ liệu mẫu có **389/389 đoạn** chưa duyệt (`verified=false`; số liệu ghi nhận tại thời điểm kiểm tra, không phải giá trị cố định hay cam kết về dữ liệu hiện tại). Kết quả rỗng khi chưa có đoạn nào được duyệt là **hành vi đúng theo thiết kế** cho tới khi tài liệu đi qua quy trình kiểm duyệt 3 vai trò.
- **`search.py` và `hybrid_search.py` khi kết quả rỗng hợp lệ:** trả về **exit code 0** kèm dòng `INFO: 0 kết quả; corpus=<N> đoạn, loại vì chưa duyệt=<M>` trên stderr (`N` đếm theo bộ lọc `--domain`/`--topic` trên collection Chroma với `search.py`, hoặc trên `chunks.jsonl` với `hybrid_search.py`; `M` là **số đoạn chưa duyệt trong phạm vi bộ lọc**, không phải số đoạn bị loại khỏi kết quả của câu truy vấn). Nếu collection Chroma **có dữ liệu** nhưng bộ lọc không khớp đoạn nào thì trả `corpus=0`, **exit code 0**; nếu collection Chroma **rỗng (0 đoạn) hoặc không sẵn sàng** thì báo `RETRIEVAL_ERROR`, **exit code 2**.
- **`bm25_search.py`:** không sử dụng ChromaDB, nên không in dòng `INFO` hay `RETRIEVAL_ERROR`. Khi kết quả rỗng hợp lệ: **exit code 0**, `stdout` và `stderr` rỗng; khi thiếu tệp `chunks.jsonl`: **exit code 1** (`FileNotFoundError`).
- **`RETRIEVAL_ERROR` + exit code 2:** chỉ áp dụng cho `search.py`, `hybrid_search.py` và `eval_hit5.py` khi lỗi truy xuất hoặc ChromaDB không sẵn sàng (không biến lỗi thành kết quả rỗng).

Trích xuất PDF scan cần OCR tiếng Việt và kiểm định chất lượng riêng. Mục `verified:false` có chủ đích. Đừng hiển thị tài liệu chưa duyệt như thông tin luật chính thức có hiệu lực.

### Phạm vi chưa hoàn thành

- Chưa có crawler phân trang/toàn quốc; không thể cam kết 20 văn bản mỗi chủ đề bằng dữ liệu không có thật.
- Chưa nối ChromaDB vào NestJS `/api/assistant/ask`: đó là thay đổi backend cần thiết kế quyền truy cập, lọc hiệu lực, ranking và dẫn nguồn. Hiện tại đây là pipeline ingest + index + bộ tìm kiếm RAG CLI; Ollama trên website tiếp tục dùng backend hiện tại.
- Danh mục tài liệu website cập nhật từ các nguồn đã ghi trong `seeds.csv`; nguồn trực tuyến cần có quyền truy cập hợp lệ. Không vượt CAPTCHA, giới hạn hoặc robots.

---

## Phần 4. Chay AI va dong bo du lieu cho khong can tham tac tung bai

> Trước đây là tệp `docs/CHAY_AI_TU_DONG.md`.


Phien ban patch ngay 11/10/2026. Thiet ke tren NestJS + SQL Server + giao dien goc `/tro-ly-ai.html`.

### Kiem tra hien trang

- `/api/assistant/ask` da co tu truoc, nhung neu `AI_API_KEY` hoac `AI_MODEL` chua duoc cau hinh, API chi tra `RETRIEVAL_ONLY`.
- Cong khai CHI lay bai `published` va nguon `accepted` con hieu luc. Hien tai chi co BHXH #6. Chua du thong tin de AI tra loi tat ca linh vuc.
- Staff noi bo dung token dang nhap cua Editor/Reviewer/Admin va tim cac snapshot da lien ket voi version, ke ca `pending_review`. Nhan `CHUA XAC MINH` duoc gan ro rang; khong tu dong dua len cong khai.
- Kich hoat AI va staging KHONG tu phe duyet; khong thay doi trigger/quy tac phan quyen trong SQL.

### Cach 1: local Ollama, khong can API key, mac dinh

Cai Ollama tren Windows https://ollama.com/download/windows (chi cai mot lan).

Dung PowerShell trong thu muc du an:

```powershell
Set-Location -LiteralPath 'D:\trường\Đồ án\GocDanSinh'
Set-ExecutionPolicy -Scope Process Bypass -Force
.\tools\ai\start-gds.ps1 -Provider Ollama -PullModel
```

Chuong trinh se tai `llama3.2:3b` neu chua co. Tai mo hinh co the mat vai GB; tuy RAM/CPU/GPU se mat thoi gian. Neu model da co, bo `-PullModel`.

Neu muon nap them du lieu da co vao khu cho trong CUNG mot lan, them `-StagePending` (co chong trung va log audit; khong auto approve):

```powershell
.\tools\ai\start-gds.ps1 -Provider Ollama -StagePending
```

### Cach 2: OpenAI API

API key tu trang cung cap duoc yeu cau qua input an; script CHI luu trong environment cua process/chau, khong ghi vao .env. Day KHONG phai tai khoan ChatGPT Plus/Team thong thuong.

```powershell
.\tools\ai\start-gds.ps1 -Provider OpenAI -Model gpt-4.1-mini
```

*Luu y:* staff preview da tat cho OpenAI cloud mac dinh, de khong tu dong gui ban nhap chua xac minh cho mot dich vu ben ngoai. Bat thu cong `AI_ALLOW_STAFF_DRAFTS=true` chi khi da danh gia privacy va quyen truy cap.

### Kiem tra thuc su da co AI

```powershell
Invoke-RestMethod http://127.0.0.1:3001/api/assistant/status
# Trong cung PowerShell (da chay start-gds.ps1):
node tools/ai/doctor.cjs --api
```

Trang: http://127.0.0.1:3001/tro-ly-ai.html

Dau hieu thanh cong: `AI END TO END: PASS`, ket qua `AI_GENERATED` va `modelActive=true`. Neu `RETRIEVAL_ONLY`, `PROVIDER_UNAVAILABLE`, `INSUFFICIENT_EVIDENCE` thi AI chua tao cau tra loi trong cau hoi do.

De thu 2 bai that nghiep #2/#3 chua kiem duyet: dang nhap tai khoan nhan su, chon **Noi bo – xem ban nhap** tren trang AI. Khong co tai khoan thi khong the truy cap du lieu nhap.

### Pham vi va canh bao

- Khong doi role/SQL account, khong thay doi trang thai approval/review/published, khong lam gia ket qua kiem chung.
- Model co the sai; khong tin du lieu pending de dua loi khuyen phap ly thuc te.
- Hien co 1 bai SCAM published, 2 bai pending va 50 metadata Cong bao pending. Metadata khong tu bien thanh bai viet day du. Du lieu 34 tinh/thanh chua du phu tat ca dich vu.
- Neu cong 3001 dang chay voi cau hinh cu, dung `npm run dev` cu va CHAY LAI script de backend thua huong env AI moi.
- Khong gui API key, mat khau, .env len chat, file ZIP hay Git.

---

## Phần 5. Kho van ban theo danh muc - ban nang cap co kiem soat

> Trước đây là tệp `docs/HUONG_DAN.md`.


Sao luu du an. Giai nen ZIP vao thu muc goc GocDanSinh.

1. node tools/catalog/sync-official.cjs
2. node tools/catalog/test-category.cjs
3. npm run dev
4. Mo http://127.0.0.1:3001/kho-van-ban.html

Chay `node tools/catalog/sync-official.cjs` bang Windows Task Scheduler moi ngay de cap nhat RSS. Ket noi Internet can thiet. Script doc `public/library-catalog.json`, bo sung metadata RSS Cong bao dien tu va viet `public/category-index.json`. Khong sua SQL/du lieu da kiem duyet. Khong download hoac tu tao PDF cong bao tu RSS. Chi muc chua co tai lieu hien ro 0/20, khong nhan ban van ban sai chu de. Muc chi co metadata can mo lien ket goc.

Trang Phap luat: /kho-van-ban.html?domain=LEGAL . Trang Thu tuc: /kho-van-ban.html?domain=ADMIN . Mot noi dung chi duoc gan khi tu khoa/dieu kien phu hop, nen chua bao dam 20 file cho moi muc. Cac muc can thu thap them tu co so du lieu van ban phap luat va Cong dich vu cong; RSS Chi cung cap metadata.

Khong phuc vu du lieu nhap chua duyet nhu da duoc phat hanh. De cap nhat thu tuc theo tinh/thanh can co connector/API duoc phep truy cap va mapping co quan thuc hien - chua co trong ban nay.

---

## Phần 6. Hướng dẫn Deploy Góc Dân Sinh chạy online 24/7 (Render + Azure SQL Free)

> Trước đây là tệp `docs/DEPLOY_CLOUD_24_7.md`.


Do **GitHub Pages** chỉ chạy web tĩnh (không có Backend Node.js và SQL Server), để website hoạt động đầy đủ **Đăng nhập, Đăng ký, Admin, Tìm kiếm và Trợ lý AI 24/7**, cần triển khai 2 thành phần:

1. **Cloud SQL Server** (chứa database `GocDanSinh`)
2. **Cloud Web Service** (chạy Backend NestJS + giao diện `public/` qua `Dockerfile`)

---

### Bước 1: Tạo Cloud SQL Server (Khuyên dùng Azure SQL Database – gói Free)

1. Đăng ký/đăng nhập [Azure Portal](https://portal.azure.com/) (sinh viên có thể dùng **Azure for Students** miễn phí hoặc **Azure SQL Database Free Offer**).
2. Tạo **SQL Database**:
   - **Database name:** `GocDanSinh` *(bắt buộc đặt đúng tên này)*.
   - **Authentication method:** chọn **SQL authentication** (đặt `Server admin login` và `Password`, ghi nhớ để điền vào Render).
   - **Networking:** bật **Allow Azure services and resources to access this server** và thêm quy tắc tường lửa cho phép IP ngoài kết nối (khi dựng DB từ SSMS trên máy bạn và khi Render kết nối tới).
3. Mở **SQL Server Management Studio (SSMS)** trên máy bạn, kết nối vào server dạng `ten-server.database.windows.net` bằng **SQL Server Authentication**, chọn database `GocDanSinh` và chạy lần lượt các file SQL cần thiết:
   - `sql/01_GocDanSinh_Tao_Bang_Va_Nap_Du_Lieu.sql` *(lưu ý trên Azure SQL không chạy lệnh `CREATE DATABASE` nếu DB đã tạo sẵn trên portal — chỉ chạy từ phần tạo bảng trở xuống)*.
   - `sql/03_Thiet_Lap_Dang_Nhap.sql`
   - `sql/04_Phan_Quyen_Quan_Tri.sql`
   - `sql/07_Nap_Tri_Thuc_MVP_Va_Lien_Ket.sql`
   - `sql/10_Tao_Bang_Phan_Hoi_Tro_Ly.sql`
   - `sql/11_Schema_Bo_Sung_RSS.sql`
   - `sql/Danh_Muc_Tinh_Thanh_2025.sql`

---

### Bước 2: Đẩy mã nguồn lên GitHub

Commit và push toàn bộ mã nguồn (bao gồm `Dockerfile`, `.dockerignore`, `render.yaml`) lên nhánh `main` của GitHub:

```powershell
git add .
git commit -m "Add Docker and Render config for 24/7 cloud deployment"
git push origin main
```

---

### Bước 3: Deploy Backend + Frontend lên Render.com (miễn phí)

1. Vào [https://render.com](https://render.com) → đăng nhập bằng tài khoản **GitHub**.
2. Chọn **New +** → **Blueprint** → chọn repository `GocDanSinh` của bạn.
3. Render sẽ tự đọc file `render.yaml` và yêu cầu điền 3 biến môi trường bí mật:
   - `DB_SERVER`: địa chỉ SQL Server cloud (ví dụ: `ten-server.database.windows.net`)
   - `DB_USER`: tài khoản SQL đã tạo ở Bước 1
   - `DB_PASSWORD`: mật khẩu SQL đã tạo ở Bước 1
   - *(Nếu dùng SQL Server self-hosted/container có chứng chỉ tự ký, đổi `DB_TRUST_CERT` thành `true`).*
   - *(Tùy chọn)*: Nếu muốn bật Trợ lý AI dùng LLM ngoài, thêm các biến AI (theo `.env.ai.example`).
4. Nhấn **Apply / Deploy** và chờ khoảng 2–4 phút để Render build Docker image.
5. Khi trạng thái chuyển sang **Live**, mở đường link dạng `https://goc-dan-sinh.onrender.com/`:
   - Kiểm tra `/api/health` trả về OK.
   - Thử đăng ký (`/register.html`), đăng nhập (`/login.html`), tra cứu và trợ lý AI (`/tro-ly-ai.html`).

> **Lưu ý gói Free của Render:** Nếu không có người truy cập trong 15 phút, server sẽ tự ngủ và mất khoảng 30–50 giây để thức dậy ở lượt truy cập đầu tiên. Trước khi bảo vệ/demo đồ án 2 phút, bạn chỉ cần mở sẵn link `/api/health` một lần để server thức sẵn.
