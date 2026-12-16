# Cơ sở dữ liệu PostgreSQL / Supabase (`db/postgres/`)

Thư mục này chứa toàn bộ mã SQL đã chuyển đổi sang **PostgreSQL** để chạy trên **Supabase** và deploy Backend lên **Render.com**, tách biệt hoàn toàn với thư mục `sql/` (SQL Server) ở nhánh `main`.

## Thứ tự chạy trên Supabase SQL Editor
1. `01_schema.sql` — Tạo toàn bộ bảng, khóa ngoại, chỉ mục và bảng phụ (`auth_*`, `assistant_feedback`, `official_feed_*`, `site_feedback`).
2. `02_seed_core.sql` — Nạp 3 module (`LEGAL`, `ADMIN`, `SCAM`), 9 danh mục và 5 vai trò.
3. `03_functions.sql` — Tạo các hàm PostgreSQL (`usp_approve_knowledge_version`, `usp_publish_knowledge_version`).

## Biến môi trường cần cấu hình trên Render.com
- `DATABASE_URL`: Connection string của Supabase (dạng `postgresql://postgres.<ref>:<password>@...pooler.supabase.com:6543/postgres`)
- `PGSSL`: `true` (mặc định bật SSL cho Supabase)
- `NODE_ENV`: `production`
- `PORT`: `3000` (hoặc để Render tự cấp)
