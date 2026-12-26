# Góc Dân Sinh — mã nguồn đã chuẩn hóa

**Công nghệ:** NestJS 11, Node.js 20+, TypeScript 5.8, SQL Server (`mssql`), giao diện HTML/CSS/JavaScript độc lập. Dự án có ba kho LEGAL, ADMIN và SCAM; tìm kiếm liên kết, trợ lý AI có căn cứ, tài khoản, phân quyền, duyệt nội dung và phản hồi. Các module tồn tại trong source không đồng nghĩa dữ liệu đã đủ hoặc production đã đạt.

## 1. Cập nhật trên Windows, không mất dữ liệu

**BẮT BUỘC:** Sao lưu nguyên thư mục dự án hiện tại, `.env` của bạn và sao lưu CSDL SQL Server trước khi thay đổi. Giải nén file ZIP, bạn sẽ nhận một thư mục `GocDanSinh`. Không chép thêm nội dung vào bản cũ mà không xóa được các script vá lỗi thời — tốt nhất đổi tên bản cũ thành `GocDanSinh_backup`, rồi chuyển thư mục mới vào đúng vị trí cũ.

**Đường dẫn dự án được giữ nguyên** tại máy của bạn. Sau khi thay thế, **chép riêng file `.env` từ bản cũ vào thư mục mới** (không đăng nó lên mạng). Bản bàn giao **không có `.env`**, không có `node_modules/`, không có `dist/`; các file này là bí mật cá nhân hoặc có thể tự tái tạo. Nếu chưa có `.env`, chạy `node tools/setup.cjs` để tạo từ mẫu rồi chỉnh cài đặt SQL Server. Không chạy lại SQL tạo database trên database đang có dữ liệu.

## 2. Cài và chạy

Mở PowerShell tại thư mục có `package.json`:

```powershell
node --version
npm ci
node .\tools\setup.cjs
npm run build
npm run test:offline
npm run dev
```

Mở `http://127.0.0.1:3001/` trên máy chạy backend. `scripts/BAT_DAU_WINDOWS.cmd` có thể thiết lập cấu hình và khởi chạy bằng cách nhấp đúp. Windows Authentication cần SQL Server, ODBC phù hợp và phiên bản `msnodesqlv8` khả dụng; nếu không có, cân nhắc SQL Authentication với thông số **chỉ trong `.env`**. Lệnh chạy chỉ thành công khi backend kết nối đúng CSDL `GocDanSinh`.

Các đường dẫn để kiểm thử: `/`, `/register.html`, `/login.html`, `/tim-kiem-tri-thuc.html`, `/tro-ly-ai.html`, `/admin.html`; API: `/api/health`, `/api/search`, `/api/assistant/ask`. Khu vực quản trị bắt buộc có tài khoản được cấp role trên server. Không phát hành các trang kiểm tra nội bộ lên môi trường công khai.

## 2.1. Thứ tự chạy script SQL

Khi dựng mới CSDL `GocDanSinh` trong SSMS, chạy theo đúng thứ tự migration sau:

1. `sql/01_GocDanSinh_Tao_Bang_Va_Nap_Du_Lieu.sql` — tạo 52 bảng, 116 khóa ngoại và dữ liệu nền (chỉ chạy **một lần** khi DB chưa tồn tại).
2. `sql/03_Thiet_Lap_Dang_Nhap.sql` — bảng xác thực và phiên (`auth_credential`, `auth_session`).
3. `sql/04_Phan_Quyen_Quan_Tri.sql` — thiết lập phân quyền quản trị.
4. `sql/07_Nap_Tri_Thuc_MVP_Va_Lien_Ket.sql` — nạp tri thức mẫu 3 lĩnh vực (ở trạng thái nháp/chờ duyệt) và liên kết chéo.
5. `sql/10_Tao_Bang_Phan_Hoi_Tro_Ly.sql` — bảng lưu phản hồi trợ lý (không lưu PII).
6. `sql/11_Schema_Bo_Sung_RSS.sql` — bảng hàng chờ đồng bộ nguồn Công báo (`official_feed_entry`, `official_feed_snapshot`).
7. `sql/12_Mo_Rong_Trang_Thai_Phan_Hoi.sql` — chạy sau `sql/10` và `sql/11` để nâng cấp ràng buộc `CK_assistant_feedback_status` trên database đã có lên đủ 8 trạng thái đồng bộ với backend (an toàn chạy lại nhiều lần; tự `SKIP` nếu bảng chưa tồn tại).
8. `sql/13_Quy_Trinh_5_Buoc_Va_Hieu_Luc.sql` — quy trình 5 bước, quản lý hiệu lực văn bản, hậu kiểm, đồng ý và xoá hội thoại, vai trò `viewer`.

### Xem dữ liệu web thật trên SQL Server (một chiều: web → máy)

```powershell
npm run db:dong-bo -- --lap 30
```

Công cụ cần `DATABASE_URL` trong `.env` và đã chạy `sql/10`, `13`, `14`, `15`. Cứ 30 giây nó kiểm tra web, có thay đổi thì chép lại; bỏ `--lap 30` để chép một lần. **Toàn bộ dữ liệu trong CSDL `GocDanSinh` trên máy bị thay bằng dữ liệu web**, sửa trên máy không đẩy ngược lên. Không chép phiên đăng nhập, mã OTP. Bản chép có email thật: không chia sẻ.

## 2.2. Dựng và chạy DB demo (`GocDanSinh_Demo`) trên máy khác

Để cài đặt và chạy thử trên một máy Windows khác mà không đụng vào database thật `GocDanSinh`, xem hướng dẫn chi tiết từng bước tại [docs/CAI_DAT_DB_DEMO.md](docs/CAI_DAT_DB_DEMO.md).

- **Các script chỉ đọc (READ_ONLY, chạy nhiều lần không sửa dữ liệu):** `sql/02_GocDanSinh_Kiem_Tra_Toan_Bo.sql`, `sql/08_Kiem_Tra_Tri_Thuc_READ_ONLY.sql`, `sql/09_Kiem_Tra_Tim_Kiem_READ_ONLY.sql`.
- **Các script tùy chọn / thử nghiệm:** `sql/05_GocDanSinh_TuyChon_CapVaiTroNhanSu.sql`, `sql/06_Kiem_Thu_Xac_Thuc_ROLLBACK.sql` (tự rollback), `sql/Danh_Muc_Tinh_Thanh_2025.sql`, `sql/Cap_Nhat_Du_Lieu_Thu_Tuc_That_Nghiep_2026.sql`.

## 3. Kiểm thử

- **Nhóm kiểm thử ngoại tuyến (KHÔNG cần SQL Server hay mạng):** `scripts/KIEM_TRA_DU_AN.cmd` hoặc `npm run test:offline` (61 bộ, chạy song song: `test:static`, `test:frontend`, `test:integration-static`, `test:auth`, `test:admin`, `test:workflow`, `test:integrity`, `test:knowledge`, `test:search`, `test:assistant`, `test:assistant-mock`, `test:feedback`, `test:nationwide`, `test:source-sync`, `test:official-library`, ...) cùng `npm run build` / `npx tsc --noEmit`.
- **Nhóm kiểm thử trực tuyến (BẮT BUỘC có SQL Server và backend `npm run dev` đang chạy tại `127.0.0.1:3001`):**

```powershell
npm run test:auth-http
npm run test:knowledge-http
npm run test:search-http
npm run test:assistant-http
npm run test:feedback-http
npm run test:source-http
```

Dùng SSMS chạy các truy vấn `READ_ONLY` sau khi kiểm tra đúng tên database. SQL trong `sql/` được giữ riêng để bảo toàn trình tự migration và chức năng rollback. **Không chạy lại `sql/01_GocDanSinh_Tao_Bang_Va_Nap_Du_Lieu.sql`** trên hệ thống thật, không chạy script cấp quyền tùy tiện và không tự gỡ khóa kiểm duyệt chỉ để kiểm thử xanh.

## 4. Cấu trúc

- `src/`: NestJS backend và chính sách kiểm soát truy cập.
- `public/`: trang HTML, JavaScript và CSS; CSS trợ lý đã gộp các tiện ích checklist/phản hồi.
- `sql/`: schema, migration và báo cáo kiểm tra; tên tệp mô tả chức năng, vẫn giữ số thứ tự lịch sử.
- `evidence/legal`, `evidence/new`, `evidence/thu-tuc`: 8 tài liệu đã nằm trong cơ sở SQL mẫu với SHA gốc.
- `evidence/review/`: ứng viên nguồn đã thu thập, **chưa được kiểm chứng pháp lý**.
- `data/`: manifest, báo cáo nhận chứng cứ, kết quả rà soát.
- `tools/source/`: tải nguồn cho phép và tạo SQL bị khóa chờ xác minh; không có cơ chế phê duyệt tự động.
- `tools/`: bài kiểm thử mã nguồn, quyền và hành vi; `docs/` có hướng dẫn kiểm duyệt.

## 5. Những phần chưa nghiệm thu

Để vận hành thực tế cần: kiểm thử DB và phân quyền bằng tài khoản thật tách vai trò; kiểm tra tính hợp lệ của 3 nguồn cụ thể và quy định hiện hành, đối chiếu từng địa phương; xác nhận lập lịch đồng bộ hợp pháp/có giới hạn theo API nguồn; kiểm thử backup–restore, HTTPS, CORS, secret, giám sát và bảo vệ dữ liệu cá nhân trong môi trường triển khai. Không coi tệp HTML/PDF lưu cục bộ hoặc bài kiểm tra ngoại tuyến là bằng chứng đã kết nối được cổng dữ liệu nhà nước.

Xem [hướng dẫn cài đặt chi tiết](docs/HUONG_DAN_CAI_DAT_VA_CHAY.md#phần-1-cập-nhật-thiết-lập-csdl-và-đăng-nhập) và [hướng dẫn kiểm duyệt nguồn](docs/KIEM_DUYET_VA_TAI_KHOAN.md#phần-1-hướng-dẫn-rà-soát-và-xác-minh-nguồn-dữ-liệu).

## Cập nhật tiếp nhận tài liệu có kiểm soát (11/10/2026)

Bản hiện tại có lệnh CLI `.\.venv\Scripts\python.exe tools/law_rag/pipeline.py import-local --input-dir "D:\TaiLieuChoDuyet"`, nhập PDF/DOCX/TXT/HTML/JSON/JSONL/CSV từ thư mục do quản trị viên chuẩn bị. Tất cả dữ liệu chỉ chờ kiểm duyệt, không tự công bố hay thay thế CSDL. Xem [hướng dẫn cài đặt RAG](docs/HUONG_DAN_CAI_DAT_VA_CHAY.md#phần-3-nâng-cấp-thu-thập-tài-liệu-và-rag-bên-trong-góc-dân-sinh) và [kiểm thử](tools/law_rag/test_import_local.py).

**Lưu ý Python trên Windows:** tạo `.venv` bằng `py -3 -m venv .venv`, cài thư viện bằng `.\.venv\Scripts\python.exe -m pip install -r tools/law_rag/requirements-rag.txt`, và sử dụng chính tệp `python.exe` đó khi chạy `test_import_local.py` hoặc các script RAG. Không xóa `.venv` để khắc phục lỗi kiểm thử tên tệp.

## Dựng chỉ mục tìm kiếm

Trình tự dựng chỉ mục và kiểm tra truy hồi RAG cục bộ (`process` → `index` → `bm25_search` → `hybrid_search`):

```powershell
.\.venv\Scripts\python.exe tools/law_rag/pipeline.py process
.\.venv\Scripts\python.exe tools/law_rag/pipeline.py index
.\.venv\Scripts\python.exe tools/law_rag/bm25_search.py "thủ tục hưởng trợ cấp thất nghiệp" --tokenizer underthesea --limit 5
.\.venv\Scripts\python.exe tools/law_rag/hybrid_search.py "thủ tục hưởng trợ cấp thất nghiệp" --tokenizer underthesea --rrf-k 60 --limit 5
```

**Lưu ý về bộ lọc kiểm duyệt và mã thoát (exit code):**
- Ở chế độ trả lời mặc định, cả ba script tìm kiếm (`bm25_search.py`, `hybrid_search.py`, `search.py`) **chỉ trả về các đoạn có `verified=true`**.
- Tại lần kiểm tra ngày **15/12/2026**, toàn bộ **389/389 đoạn** trong kho thử nghiệm đều đang ở trạng thái chưa duyệt (`verified=false`; đây là số liệu tại thời điểm kiểm tra, không phải giá trị cố định hay cam kết về dữ liệu hiện tại). Việc trả về kết quả rỗng khi chưa có dữ liệu được duyệt qua quy trình 3 vai trò là **hành vi đúng theo thiết kế**, không phải lỗi hệ thống.
- **`search.py` và `hybrid_search.py` khi kết quả rỗng hợp lệ:** trả về **exit code 0** kèm một dòng chẩn đoán ra stderr dạng `INFO: 0 kết quả; corpus=<N> đoạn, loại vì chưa duyệt=<M>`, trong đó:
  - `N` là tổng số đoạn khớp bộ lọc `--domain`/`--topic` hiện hành trước khi áp bộ lọc `verified` (với `search.py` đếm trên collection Chroma; với `hybrid_search.py` đếm trên `chunks.jsonl`).
  - `M` là **số đoạn chưa duyệt trong phạm vi bộ lọc `--domain`/`--topic`**, không phải số đoạn thực tế bị loại khỏi kết quả top-k của câu truy vấn cụ thể.
  - Phân biệt rõ hai trường hợp với ChromaDB: nếu collection **có dữ liệu** nhưng bộ lọc `--domain`/`--topic` không khớp đoạn nào thì là kết quả rỗng hợp lệ (`corpus=0 đoạn, loại vì chưa duyệt=0`, **exit code 0**); nếu collection **rỗng (0 đoạn) hoặc không sẵn sàng** thì báo `RETRIEVAL_ERROR` (**exit code 2**).
- **`bm25_search.py`:** đọc trực tiếp `chunks.jsonl` và **không sử dụng ChromaDB** nên không phát sinh `RETRIEVAL_ERROR` hay dòng `INFO`. Khi kết quả rỗng hợp lệ, lệnh thoát với **exit code 0**, `stdout` và `stderr` đều rỗng; khi thiếu tệp `chunks.jsonl` (trỏ `--chunks` tới tệp không tồn tại), lệnh thoát với **exit code 1** và báo lỗi `FileNotFoundError`.
- **Lỗi truy xuất (`RETRIEVAL_ERROR` + exit code 2):** chỉ áp dụng cho `search.py`, `hybrid_search.py` và `eval_hit5.py` khi ChromaDB thiếu collection, collection rỗng/không sẵn sàng hoặc truy vấn lỗi (không che giấu lỗi thành kết quả rỗng hay `Hit@5 = 0%`).
