# Cơ sở dữ liệu PostgreSQL / Supabase (`db/postgres/`)

Thư mục này là **bản đồng bộ** của CSDL SQL Server trong thư mục `sql/`. Hai bên có cùng bảng, cột, ràng buộc, trigger, thủ tục và mã lỗi. Sửa một bên thì phải sửa bên kia; bảng đối chiếu ở cuối file.

## Thứ tự chạy trên Supabase (SQL Editor)

| Bước | File | Nội dung | Bản tương ứng bên SQL Server |
|---|---|---|---|
| 1 | `01_schema.sql` | 52 bảng gốc và 8 bảng bổ sung (`auth_*`, `knowledge_item_link`, `knowledge_source_candidate`, `official_feed_*`, `assistant_feedback`, `site_feedback`), cùng khoá, CHECK, chỉ mục | `sql/01` (mục 01–02), `03`, `10`, `11`, `12` |
| 2 | `02_seed_core.sql` | 3 module, 9 danh mục, 5 vai trò | `sql/01` (mục dữ liệu gốc) |
| 3 | `03_functions.sql` | Duyệt, công bố, thu hồi, chốt câu trả lời AI, tra cứu theo ngày hiệu lực, góp ý người dân | `sql/01` (mục 03–04), `sql/11` |
| 4 | `04_triggers_and_security.sql` | 28 trigger bảo vệ dữ liệu; bật RLS; thu quyền `anon`/`authenticated`; vai trò `gocdansinh_reader` / `gocdansinh_workflow` | `sql/01` (mục 02, 04, 05) |
| 5 | `05_quy_trinh_5_buoc_va_hieu_luc.sql` | Quy trình 5 bước, hiệu lực văn bản, hậu kiểm, đồng ý và xoá hội thoại, ràng buộc liệt kê, vai trò `viewer`, bảng `schema_migration` | `sql/13_Quy_Trinh_5_Buoc_Va_Hieu_Luc.sql` |

Các file 03–05 chạy lại được nhiều lần mà không hỏng.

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
