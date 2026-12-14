# Hướng dẫn Deploy Góc Dân Sinh chạy online 24/7 (Render + Azure SQL Free)

Do **GitHub Pages** chỉ chạy web tĩnh (không có Backend Node.js và SQL Server), để website hoạt động đầy đủ **Đăng nhập, Đăng ký, Admin, Tìm kiếm và Trợ lý AI 24/7**, cần triển khai 2 thành phần:

1. **Cloud SQL Server** (chứa database `GocDanSinh`)
2. **Cloud Web Service** (chạy Backend NestJS + giao diện `public/` qua `Dockerfile`)

---

## Bước 1: Tạo Cloud SQL Server (Khuyên dùng Azure SQL Database – gói Free)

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

## Bước 2: Đẩy mã nguồn lên GitHub

Commit và push toàn bộ mã nguồn (bao gồm `Dockerfile`, `.dockerignore`, `render.yaml`) lên nhánh `main` của GitHub:

```powershell
git add .
git commit -m "Add Docker and Render config for 24/7 cloud deployment"
git push origin main
```

---

## Bước 3: Deploy Backend + Frontend lên Render.com (miễn phí)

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
