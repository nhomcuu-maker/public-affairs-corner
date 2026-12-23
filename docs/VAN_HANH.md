# Tài liệu vận hành Góc Dân Sinh (`docs/VAN_HANH.md`)

Hướng dẫn cài đặt, chạy thử, sao lưu/khôi phục và kiểm tra tình trạng hệ thống trên **một thư mục sạch**.

---

## 1. Yêu cầu môi trường
- **Node.js** `>= 20` và `npm`
- **Python 3.12+** (nếu chạy bộ RAG `tools/law_rag`)
- **Cơ sở dữ liệu** (chọn 1 trong 2):
  - **PostgreSQL / Supabase** (`DB_ENGINE=postgres`, `DATABASE_URL=...`)
  - **SQL Server 2019/2022 + ODBC Driver 17/18 + `sqlcmd`** (`DB_ENGINE=mssql`)
- *(Tùy chọn)* **Ollama** chạy cục bộ (`http://127.0.0.1:11434`) với mô hình `qwen2.5:7b-instruct`

---

## 2. Cài đặt trên thư mục sạch
```powershell
git clone <URL_REPO> GocDanSinh
cd GocDanSinh
npm ci
Copy-Item .env.example .env
```

Mở `.env` (không commit file này) và điền các biến bắt buộc:
- Nếu dùng **PostgreSQL / Supabase**:
  ```env
  NODE_ENV=production
  PORT=3001
  DB_ENGINE=postgres
  DATABASE_URL=postgresql://...
  PGSSL=true
  DEV_PREVIEW_KEY=<chuoi-ngau-nhien-it-nhat-24-ky-tu>
  ```
- Nếu dùng **SQL Server trên máy**:
  ```env
  NODE_ENV=development
  PORT=3001
  DB_AUTH_MODE=windows
  DB_SERVER=localhost
  DB_DATABASE=GocDanSinh
  DEV_PREVIEW_KEY=<chuoi-ngau-nhien-it-nhat-24-ky-tu>
  ```
- Nếu bật **AI / Ollama** và **Email OTP**:
  ```env
  AI_PROVIDER=ollama
  AI_MODEL=qwen2.5:7b-instruct
  AI_BASE_URL=http://127.0.0.1:11434/v1
  SMTP_HOST=smtp.gmail.com
  SMTP_PORT=465
  SMTP_USER=<gmail>
  SMTP_PASS=<app-password-16-ky-tu>
  MAIL_FROM="Góc Dân Sinh" <<gmail>>
  ```

---

## 3. Khởi tạo cơ sở dữ liệu
- **PostgreSQL / Supabase:** chạy lần lượt các file trong `db/postgres/`:
  1. `01_schema.sql`
  2. `02_seed_core.sql`
  3. `03_functions.sql`
  4. `04_triggers_and_security.sql`
  5. `05_quy_trinh_5_buoc_va_hieu_luc.sql`
  6. `06_auth_email_otp.sql`
- **SQL Server:** chạy lần lượt các script trong `sql/` (`01` → `14`, tham khảo thêm `docs/CAI_DAT_DB_DEMO.md`).

---

## 4. Biên dịch và khởi động
```powershell
npx tsc --noEmit
npm run build
npm run start
```

- Trang chủ: `http://127.0.0.1:3001/`
- API kiểm tra tình trạng: `GET http://127.0.0.1:3001/api/health` (trả về trạng thái **DB**, **Ollama**, **Chỉ mục AI**; không ghi log bí mật hay PII).
- Trang kiểm tra nội bộ (chỉ mở từ `127.0.0.1` khi `NODE_ENV=development`): `http://127.0.0.1:3001/kiem-tra-he-thong.html`.

---

## 5. Bảo mật & Giới hạn tần suất
- Header bảo mật mặc định trên mọi phản hồi (`src/main.ts`): `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy`.
- Cookie phiên `gds_session`: `HttpOnly`, `SameSite=Strict`, `Secure` trong `production`.
- Giới hạn tần suất:
  - Đăng nhập / Đặt lại mật khẩu: tối đa `10` lần / 15 phút (`HTTP 429`).
  - Gửi OTP / Đăng ký: tối đa `5` lần / 15 phút + giãn cách `60` giây.
  - Trợ lý hỏi đáp (`/api/assistant/ask`): tối đa `12` câu / phút / IP.
- Dọn dữ liệu tự động (`RetentionCleanupService`): chạy sau khi khởi động 60 giây và mỗi 24 giờ để xóa hội thoại quá 180/730 ngày (`usp_purge_expired_conversations`), OTP hết hạn (> 24 giờ) và phiên cũ (> 30 ngày).

---

## 6. Sao lưu DB demo hằng ngày & khôi phục thử
- **Xem trước lệnh sao lưu:**
  ```powershell
  powershell -NoProfile -File tools/db/backup-demo.ps1 -DryRun
  ```
- **Chạy sao lưu hằng ngày `GocDanSinh_Demo`:**
  ```powershell
  powershell -NoProfile -File tools/db/backup-demo.ps1
  ```
- **Đặt lịch Windows Task Scheduler (hằng ngày 02:00):**
  ```powershell
  schtasks /Create /SC DAILY /TN "GocDanSinh-BackupDemo" /TR "powershell -NoProfile -File C:\duong-dan\GocDanSinh\tools\db\backup-demo.ps1" /ST 02:00 /F
  ```
- **Khôi phục thử từ bản sao lưu mới nhất:**
  ```powershell
  powershell -NoProfile -File tools/db/restore-demo.ps1 -DryRun
  powershell -NoProfile -File tools/db/restore-demo.ps1
  ```

### 6.1. Sao lưu dữ liệu web thật (PostgreSQL/Supabase), thêm 22/12/2026
Zip thư mục mã nguồn **không** sao lưu được dữ liệu web thật: dữ liệu nằm trên Supabase. Gói miễn phí không cho tải bản sao lưu, máy cũng không cần cài `pg_dump`:
```powershell
node tools/db/sao-luu-postgres.mjs
```
- Đọc `DATABASE_URL` trong `.env`, chạy trong giao dịch **chỉ đọc** (REPEATABLE READ READ ONLY), mọi bảng chụp cùng một thời điểm.
- Ghi mỗi bảng thành `<bảng>.jsonl` và `danh_muc.json` (số dòng, cột) vào `.agent-workspace/sao-luu/postgres_<ngày giờ>/`; cuối cùng đếm lại `COUNT(*)` từng bảng để chắc đủ dòng.
- Chỉ sao lưu dữ liệu; cấu trúc bảng tạo lại từ `db/postgres/*.sql`. Chưa có công cụ nạp lại tự động.
- Bản sao lưu chứa email, mã băm mật khẩu và phiên đăng nhập: **không gửi cho ai, không đưa lên mạng**.
- Chạy trước mỗi lần chạy tệp SQL mới trên Supabase. Lần đầu 22/12/2026: 69 bảng, 2.324 dòng, khớp hết.

---

### 6.2. Nạp lại bản sao lưu (thêm 22/12/2026)

Thử bản sao lưu trong bộ nhớ, không đụng CSDL nào:

```powershell
node tools/db/nap-lai-sao-luu.mjs
```

Cách nạp vào một CSDL PostgreSQL trống được ghi ở đầu tệp công cụ. Không nạp đè lên CSDL đang có dữ liệu. Bản sao lưu trước 22/12 tối bị lệch múi giờ ở cột ngày: hãy sao lưu lại bằng công cụ đã sửa.

## 7. Kiểm thử trước khi bàn giao
```powershell
npm run test:offline
npm run test:db-postgres
```
