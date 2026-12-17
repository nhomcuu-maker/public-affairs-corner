# Hướng dẫn cài đặt và chạy DB demo (`GocDanSinh_Demo`) trên máy khác

Tài liệu này giúp bạn dựng lại đầy đủ cơ sở dữ liệu **`GocDanSinh_Demo`** trên một máy Windows khác (từ bản sao lưu `.bak` hoặc dựng mới từ script SQL), kết nối Backend NestJS và tạo tài khoản demo theo 5 vai trò.

> **Nguyên tắc an toàn:** Không dùng trực tiếp database thật `GocDanSinh` để thử nghiệm. Mọi thao tác bên dưới thực hiện trên database riêng tên **`GocDanSinh_Demo`** (được phép trong `src/database/database.service.ts`).

---

## 1. Yêu cầu môi trường trên máy mới

- **Node.js 20+** (kiểm tra bằng `node --version`)
- **Microsoft SQL Server** (cùng **ODBC Driver 17** hoặc **18 for SQL Server**, mặc định Windows Authentication)
- **SSMS** (SQL Server Management Studio) hoặc công cụ dòng lệnh **`sqlcmd`**

---

## 2. Dựng database `GocDanSinh_Demo`

Chọn **1 trong 2 cách** tùy vào việc bạn có mang theo file sao lưu `.bak` hay dựng mới từ đầu:

### Cách A — Khôi phục từ file sao lưu `.bak` (khuyên dùng nếu cần giữ sẵn dữ liệu)

1. Mở SSMS hoặc PowerShell (đổi đường dẫn `C:\Backup\GocDanSinh.bak` và thư mục dữ liệu SQL Server cho đúng máy mới; xem đường dẫn tệp trong `.bak` bằng `RESTORE FILELISTONLY FROM DISK = N'C:\Backup\GocDanSinh.bak'`).
2. Khôi phục thành database tên **`GocDanSinh_Demo`** (dùng `WITH MOVE` sang tên tệp mới để không đè lên DB khác):

```sql
RESTORE DATABASE [GocDanSinh_Demo]
FROM DISK = N'C:\Backup\GocDanSinh.bak'
WITH REPLACE,
     MOVE N'GocDanSinh' TO N'C:\SQLData\GocDanSinh_Demo.mdf',
     MOVE N'GocDanSinh_log' TO N'C:\SQLData\GocDanSinh_Demo_log.ldf';
```

3. Nếu bản `.bak` là từ phiên bản cũ hơn, chạy bổ sung các migration còn thiếu theo thứ tự (nhớ đổi `USE [GocDanSinh]` thành `USE [GocDanSinh_Demo]` trên bản sao tạm trước khi chạy):
   - `sql/10_Tao_Bang_Phan_Hoi_Tro_Ly.sql`
   - `sql/11_Schema_Bo_Sung_RSS.sql`
   - `sql/12_Mo_Rong_Trang_Thai_Phan_Hoi.sql`
   - `sql/13_Quy_Trinh_5_Buoc_Va_Hieu_Luc.sql`

### Cách B — Dựng mới hoàn toàn từ chuỗi script SQL (không cần `.bak`)

1. Tạo database rỗng trên SQL Server:
   ```sql
   CREATE DATABASE [GocDanSinh_Demo];
   ```
2. Các tệp trong `sql/` mặc định có lệnh `USE [GocDanSinh]`. Để không chạy nhầm vào DB thật, tạo bản sao tạm trong thư mục tạm (ví dụ `%TEMP%\gds_demo_sql`), thay chuỗi `GocDanSinh` thành `GocDanSinh_Demo`, rồi chạy lần lượt bằng `sqlcmd -S localhost -E -C -d GocDanSinh_Demo -b -i <tệp>` theo đúng thứ tự:
   1. `sql/01_GocDanSinh_Tao_Bang_Va_Nap_Du_Lieu.sql`
   2. `sql/03_Thiet_Lap_Dang_Nhap.sql`
   3. `sql/04_Phan_Quyen_Quan_Tri.sql`
   4. `sql/07_Nap_Tri_Thuc_MVP_Va_Lien_Ket.sql`
   5. `sql/10_Tao_Bang_Phan_Hoi_Tro_Ly.sql`
   6. `sql/11_Schema_Bo_Sung_RSS.sql`
   7. `sql/12_Mo_Rong_Trang_Thai_Phan_Hoi.sql`
   8. `sql/13_Quy_Trinh_5_Buoc_Va_Hieu_Luc.sql`

3. Kiểm tra nhanh số bảng đã tạo (kết quả đúng là **63 bảng**):
   ```powershell
   sqlcmd -S localhost -E -C -d GocDanSinh_Demo -Q "SELECT COUNT(*) AS so_bang FROM sys.tables WHERE is_ms_shipped = 0;"
   ```

---

## 3. Cài đặt mã nguồn và build

Mở PowerShell tại thư mục gốc dự án (nơi có `package.json`):

```powershell
npm ci
node .\tools\setup.cjs
npm run build
```

- Lệnh `node .\tools\setup.cjs` tạo tệp `.env` với `DEV_PREVIEW_KEY` ngẫu nhiên (không ghi đè nếu `.env` đã tồn tại).
- Chạy kiểm thử ngoại tuyến (không cần DB) để xác nhận mã nguồn ổn định:
  ```powershell
  npm run test:offline
  ```

---

## 4. Chạy Backend với `GocDanSinh_Demo`

Bạn có thể giữ nguyên `.env` mặc định (`DB_DATABASE=GocDanSinh`) và chỉ trỏ sang `GocDanSinh_Demo` theo phiên PowerShell:

```powershell
$env:DB_ENGINE="mssql"
$env:DB_AUTH_MODE="windows"
$env:DB_SERVER="localhost"
$env:DB_DATABASE="GocDanSinh_Demo"
$env:DB_TRUST_CERT="true"
$env:PORT="3001"
node dist/main.js
```

*(Nếu muốn chạy mặc định bằng `npm run dev`, có thể sửa dòng `DB_DATABASE=GocDanSinh_Demo` trong tệp `.env` cá nhân — không commit `.env` lên Git).*

Khi terminal hiện `Nest application successfully started`, mở trình duyệt kiểm tra:
- Trang chủ: `http://127.0.0.1:3001/`
- Kiểm tra API & kết nối DB: `http://127.0.0.1:3001/api/health`

---

## 5. Tạo tài khoản demo theo 5 vai trò

Hệ thống yêu cầu mật khẩu từ **12 ký tự trở lên** (`src/auth/auth.service.ts`). Bạn có thể:
1. Đăng ký tài khoản mới qua giao diện `http://127.0.0.1:3001/register.html` (mặc định tạo tài khoản người dùng thường).
2. Gán vai trò trong `GocDanSinh_Demo` bằng SQL (kiểm tra danh sách vai trò trong `dbo.[role]`: `admin`, `author`, `reviewer`, `publisher`, `viewer`; lưu ý bảng `dbo.user_role` có cột `granted_at` bắt buộc `NOT NULL`, dùng `SYSUTCDATETIME()`):

```sql
USE [GocDanSinh_Demo];
SELECT role_id, role_code FROM dbo.[role];
SELECT user_id, email, display_name FROM dbo.app_user;

-- Ví dụ gán vai trò cho user_id = 9 với role_code = 'author':
DECLARE @uid BIGINT = 9;
DECLARE @rid BIGINT = (SELECT role_id FROM dbo.[role] WHERE role_code = N'author');
DELETE FROM dbo.user_role WHERE user_id = @uid;
INSERT INTO dbo.user_role (user_id, role_id, granted_at)
VALUES (@uid, @rid, SYSUTCDATETIME());
```

3. Đăng nhập lại tại `http://127.0.0.1:3001/login.html` hoặc kiểm tra qua `GET http://127.0.0.1:3001/api/auth/me` để xác nhận đúng `roles`.

---

## 6. Tuỳ chọn: Chạy với PostgreSQL / Supabase

Nếu máy khác không cài SQL Server hoặc muốn chạy online qua Supabase, xem hướng dẫn tại [db/postgres/README.md](../db/postgres/README.md).
