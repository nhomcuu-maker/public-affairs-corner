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
| 6 | `06_auth_email_otp.sql` | Bảng & thủ tục xác thực OTP qua email | — |
| 7 | `07_seed_official_scam_published.sql` | Dữ liệu cảnh báo lừa đảo chính thống đã công bố | — |
| 8 | `08_seed_official_legal_and_admin_published.sql` | Dữ liệu pháp luật & thủ tục hành chính chính thống | — |
| 9 | `09_seed_more_official_docs.sql` | Bổ sung văn bản & thủ tục chính thống | — |
| 10 | `10_seed_full_official_library.sql` | Nạp đầy đủ thư viện nguồn chính thống | — |
| 11 | `11_public_feedback.sql` | Bảng & thủ tục tiếp nhận góp ý công khai | — |
| 12 | `12_update_tam_tru_ket_hon_accuracy.sql` | Chuẩn hóa thủ tục Tạm trú & Kết hôn trong nước | — |
| 13 | `13_grant_admin_role.sql` | Cấp full quyền `admin` cho `gocdansinh@gmail.com` | — |
| 14 | `14_media_assets.sql` | Mở rộng `file_asset` và bảng `knowledge_version_media` cho ảnh minh họa | `sql/15_Quan_Ly_Hinh_Anh_Minh_Hoa.sql` |
| 15 | `15_fix_dvc_links_and_add_procedures.sql` | Sửa link DVC Quốc gia 404 & bổ sung 9 thủ tục Hưu trí / Kết hôn | — |
| 16 | `16_sua_link_nguon_21122026.sql` | Sửa tên cơ quan cũ, hướng dẫn ly hôn, link nguồn sai của 47 tài liệu | — |
| 17 | `17_nhat_ky_tai_khoan_va_quan_tri.sql` | Nhật ký tài khoản & phân quyền quản trị cao nhất | — |
| 18 | `18_sua_quy_trinh_duyet_21122026.sql` | Sửa hàm/trigger quy trình duyệt 5 bước | — |
| 19 | `19_luong_duyet_nhanh_va_tra_lai_21122026.sql` | Luồng duyệt nhanh, trả lại & đề xuất gỡ công bố | — |
| 20 | `20_seed_provinces_admin_unit.sql` | Nạp danh mục 34 tỉnh/thành phố vào `admin_unit` | — |

Toàn bộ các file `01` → `20` đều đã được kiểm chứng chạy lại được nhiều lần (idempotent) mà không báo lỗi.

## Lịch sử chỉnh sửa SQL (Ghi nhớ đồng bộ Supabase)

- **Lần chỉnh sửa 2 (23/12/2026)**:
  - Các file mới cần chạy thêm trên Supabase (theo đúng thứ tự sau `15`): `16_sua_link_nguon_21122026.sql` → `17_nhat_ky_tai_khoan_va_quan_tri.sql` → `18_sua_quy_trinh_duyet_21122026.sql` → `19_luong_duyet_nhanh_va_tra_lai_21122026.sql` → `20_seed_provinces_admin_unit.sql`.
  - Không có file nào trong `01`–`15` bị sửa đổi kể từ Lần chỉnh sửa 1.
- **Lần chỉnh sửa 1 (20/12/2026)**:
  - Kiểm thử chạy tuần tự **2 lượt liên tiếp** toàn bộ 15 file (`01_schema.sql` → `15_fix_dvc_links_and_add_procedures.sql`): **15/15 file đạt ở cả lượt 1 và lượt 2, 0 lỗi**.
  - Đánh dấu `[LẦN CHỈNH SỬA 1 - 2026-12-20]` ở đầu các file `12`, `13`, `14`, `15`.
  - **Trạng thái Supabase**: Nếu bạn đã chạy xong từ `01` → `15` ở Lần chỉnh sửa 1 này thì từ lần sau chỉ cần chạy các file mới phát sinh (từ `16_...` trở đi) hoặc các file có ghi chú lần chỉnh sửa mới.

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
