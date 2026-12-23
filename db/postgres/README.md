# Cơ sở dữ liệu PostgreSQL / Supabase (`db/postgres/`)

Thư mục này là **bản đồng bộ** của CSDL SQL Server trong thư mục `sql/`. Hai bên có cùng bảng, cột, ràng buộc, trigger, thủ tục và mã lỗi. Sửa một bên thì phải sửa bên kia; bảng đối chiếu ở cuối file.

## Thứ tự chạy trên Supabase (SQL Editor)

Toàn bộ `db/postgres/` đã được gom gọn từ 29 file thành **6 file theo từng nhóm chức năng** để dễ bảo trì và cập nhật (khi sửa phần nào chỉ cần chỉnh đúng file chức năng đó, không sinh thêm file mới):

| Bước | File | Nội dung |
|---|---|---|
| 1 | `01_schema_tables.sql` | Toàn bộ bảng, cột bổ sung, khóa chính/ngoại, chỉ mục và view (`v_post_review_due`) |
| 2 | `02_core_seed_and_rbac.sql` | Dữ liệu nền (lĩnh vực, danh mục, cơ quan, 34 tỉnh/thành phố) và phân quyền 5 vai trò (`user`, `editor`, `reviewer`, `publisher`, `admin`) |
| 3 | `03_functions_and_procedures.sql` | Toàn bộ hàm trợ giúp (`gds_*`) và thủ tục nghiệp vụ (`usp_*`, `fn_*`) |
| 4 | `04_triggers_constraints_security.sql` | Ràng buộc `CHECK`/`FK`, trigger bảo vệ dữ liệu, bật RLS trên toàn bộ bảng & thu quyền `anon`/`authenticated` |
| 5 | `05_seed_scam_library.sql` | Nạp 12 bài Cảnh báo Lừa đảo (`SCAM`) chính thống & link nguồn chuẩn |
| 6 | `06_seed_legal_and_admin_library.sql` | Nạp kho tri thức Pháp luật (`LEGAL`) & Thủ tục hành chính (`ADMIN`), chuẩn hóa nội dung & link nguồn |

Toàn bộ 6 file đều **idempotent** (an toàn khi chạy lại nhiều lần trên CSDL trống hoặc CSDL đã có dữ liệu).

## Cập nhật từ bản cũ (đã chạy đến file 20 trước đó)

Nếu bạn đã chạy các file `01` → `20` trước đây trên Supabase, bạn chỉ cần chạy lần lượt **4 file cấu trúc & nghiệp vụ** (`01_schema_tables.sql` → `02_core_seed_and_rbac.sql` → `03_functions_and_procedures.sql` → `04_triggers_constraints_security.sql`) để cập nhật đầy đủ toàn bộ thay đổi của nhóm `21`–`29` mà không cần chạy lại 2 file seed `05`–`06` (hoặc chạy đủ cả 6 file cũng hoàn toàn an toàn).

## Kiểm thử khi máy không cài PostgreSQL

```powershell
npm run test:db-postgres
```

Lệnh này chạy toàn bộ 01→05 rồi chạy lại 03→05 trong **PGlite**: một PostgreSQL chạy ngay trong Node, dữ liệu nằm trong RAM. Lệnh không kết nối Supabase. Sau đó nó chạy 32 kịch bản trong `tests/kiem_thu_quy_trinh_5_buoc.sql` và kiểm tra rằng `anon` không đọc được bảng và không gọi được thủ tục.

Kiểm thử bên SQL Server dùng một CSDL tạm `GDS_KIEM_THU_TAM`, chạy xong thì tự xoá. Lệnh này không động vào CSDL thật `GocDanSinh`:

```powershell
powershell -NoProfile -File tools/db/kiem-thu-sqlserver.ps1
```

## Bảo mật trên Supabase

- Mọi bảng đều **bật RLS và không có policy**. Vì vậy Data API của Supabase (vai trò `anon`, `authenticated`) không đọc hay ghi được gì.
- Quyền gọi hàm mặc định cho PUBLIC đã bị thu lại. Không ai gọi được `usp_*` qua `/rpc`.
- Backend NestJS kết nối bằng `DATABASE_URL` với vai trò chủ bảng (`postgres`), nên không bị RLS chặn. **Không** đưa `DATABASE_URL` hay khoá `service_role` ra frontend.
- Các thủ tục `usp_*` chạy với quyền chủ sở hữu (`SECURITY DEFINER`), giống cơ chế "ownership chaining" của SQL Server.

## Mã lỗi

SQL Server dùng `THROW 5xxxx`. Postgres giữ nguyên câu báo lỗi, đặt mã ở `DETAIL` dạng `GDS-5xxxx` và dùng SQLSTATE `P0001`. Ví dụ: `GDS-56105` nghĩa là ở luồng xác minh, người công bố phải khác người kiểm duyệt.

## Biến môi trường (Render.com)

- `DATABASE_URL`: chuỗi kết nối Supabase (`postgresql://postgres.<ref>:<mật khẩu>@...pooler.supabase.com:6543/postgres`)
- `PGSSL`: `true`
- `NODE_ENV`: `production`
- `PORT`: `3000`, hoặc để Render tự cấp

## Khác biệt có chủ ý giữa hai hệ

| Điểm | SQL Server | PostgreSQL |
|---|---|---|
| Độ dài chuỗi | `NVARCHAR(n)` | `TEXT`. Riêng độ dài của khoá băm có CHECK `octet_length` |
| Tên ràng buộc dài hơn 63 ký tự | Giữ nguyên | Postgres tự cắt còn 63 ký tự |
| Chặn xoá sạch bảng lịch sử | Không cần (trigger DELETE đã chặn) | Có thêm 5 trigger chặn `TRUNCATE` |
| UNIQUE có cột NULL (`validity_notice`) | NULL coi là trùng | Dùng `COALESCE(...,0)` để có cùng kết quả |
| Bỏ qua khoá khi xoá hội thoại | `SESSION_CONTEXT('gds_purge')` | `set_config('gds.purge','on', true)` |
