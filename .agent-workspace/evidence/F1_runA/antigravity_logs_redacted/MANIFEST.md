# MANIFEST — Bảo toàn log lần chạy A/B của Q-DB-02 (R3)

- **Thực hiện:** Claude Code, theo chấp thuận R3 của PO ngày 16/12/2026.
- **Phiên bản che:** v2 (2026-12-16T09:14:52+07:00), áp dụng yêu cầu "che thêm S3/S4" của PO trong Q-GIT-01. Bản v1 chưa từng được commit.
- **Log gốc:** nằm trong thư mục dữ liệu phiên của công cụ Antigravity trên máy phát triển, **ngoài repo**. Vị trí cụ thể không ghi vào repo (S4); Claude và PO nắm vị trí đó ngoài Git.
- **Log gốc giữ nguyên:** chỉ đọc, không sửa, không xóa, không di chuyển. SHA-256 tính tại chỗ trước và sau khi tạo bản che, hai lần khớp.
- **Rà nội dung trước khi che:** gồm lệnh `sqlcmd` dùng Windows auth (`-E`, không có `-U`/`-P`) trên DB thử nghiệm `GocDanSinh_Test1b`, dấu vân tay chỉ đọc của `GocDanSinh`, hash `receipt_sha256` tổng hợp.
  - Không có mật khẩu, token, khóa API hay email.
  - Thông tin cá nhân duy nhất là tên người dùng Windows nằm trong đường dẫn.

## Quy tắc che (áp dụng theo thứ tự, không phân biệt hoa thường)

| # | Mẫu | Thay bằng |
|---|---|---|
| 1 | Đường dẫn tuyệt đối tới thư mục gốc của repo trên máy phát triển | `<PROJECT_ROOT>\` |
| 2 | Đường dẫn tuyệt đối tới thư mục tạm của người dùng (`%TEMP%`) | `<TEMP>\` |
| 3 | Đường dẫn tuyệt đối tới thư mục hồ sơ người dùng (`%USERPROFILE%`), phần còn lại | `<PROFILE>\` |
| 4 | Tên người dùng Windows đứng riêng | `<USER>` |

**Ngoài các vị trí trên, nội dung không đổi.**

**Kiểm sau khi che, cả hai tệp đều có 0 lần xuất hiện:**
- tên người dùng;
- tên máy;
- đường dẫn hồ sơ người dùng;
- đường dẫn thư mục dự án.

## Tệp

| Log gốc | Kích thước (byte) | SHA-256 gốc | Bản che | Kích thước | SHA-256 bản che | Số lần áp quy tắc 1/2/3/4 |
|---|---|---|---|---|---|---|
| `task-584.log` | 15845 | `84539f404ea8f0a3ae775a37af1cac1ad0b4e8dda8611fd61d2fdb50b6b38f5c` | `task-584.redacted.txt` | 15331 | `b699f925c173eee57b47be60b5428d9dc63d36909eff948657393a736d9c6d91` | 1/18/0/0 |
| `task-593.log` | 40184 | `ed15d61f922d07afb1f64025885699152d2f5cea5d6bc150a20f658166e7b3b7` | `task-593.redacted.txt` | 38564 | `b6d755efbc1c897841d99c566f5c5eb1b823dc9fdb577caba99cd34b599458b8` | 0/60/0/0 |

## Ý nghĩa bằng chứng

- `task-584` = **lần chạy A**: FAIL tại T-N1 (`AssertionError: T-N1 missing SAFETY_GUIDANCE`), harness để lại `GocDanSinh_Test1b`.
- `task-593` = **lần chạy B**: 15/15 PASS, dấu vân tay `GocDanSinh` trước = sau.
- Bối cảnh F1 và đính chính: `GIAI_TRINH_F1.md`, `REVIEW_DOT1B.md`, `REVIEW_Q-FIX-01B.md` (giữ nguyên).
- **Giới hạn và cách đối chiếu:** bản che không trùng hash với gốc. Để đối chiếu, tính lại SHA-256 của log gốc (nếu thư mục phiên còn) rồi áp lại 4 quy tắc trên. Kết quả phải trùng từng byte với bản che.
