# Bằng chứng F1 — Lần chạy harness A (Đợt 1b)

Người lưu: Claude Code (Technical Lead), 15/12/2026. Mục đích: giữ bằng chứng trước khi xóa thư mục tạm, để đối chiếu với giải trình của Antigravity.

Thư mục gốc `%TEMP%\gds_test1b_95925a77-4a72-484b-ba24-d2628858c779` **vẫn còn nguyên, chưa bị xóa**. Chỉ được xóa sau khi Project Owner đồng ý.

> **Lưu ý về `tempdir_copy/`:** 7 tệp `.sql` trong thư mục này là **bản sao đã chuyển đổi** (token `GocDanSinh` → `GocDanSinh_Test1b`) do harness sinh ra. Chúng **chỉ phục vụ kiểm toán F1**. **Không phải** script của dự án. **Không được chạy** trên bất kỳ database nào. Script chính thức nằm trong `sql/`.

## 0. Rà soát thông tin nhạy cảm (Claude, 15/12/2026, trước khi Project Owner commit)

| Kiểm tra | Kết quả |
|---|---|
| Mật khẩu, khóa API, token, chuỗi kết nối, `CREATE LOGIN` | Không có. `cur_03`/`58a372d_03` chỉ **định nghĩa cột** `password_salt`, `password_hash`, `token_hash`; không có giá trị nào |
| Email | Chỉ có tài khoản demo `editor.demo@example.invalid`, `reviewer.demo@example.invalid` (tên miền `.invalid` dành riêng cho thử nghiệm) |
| Giá trị dạng `0x…` | SHA256 của 8 tệp PDF văn bản pháp luật công khai, kèm URL Công báo và Dịch vụ công công khai |
| Dữ liệu người dùng thật, số điện thoại, CCCD/CMND | Không có |
| Nội dung so với repo | Giống hệt `sql/` tại `HEAD`/`58a372d` (chỉ khác token tên DB), tức là nội dung vốn đã có trong repo |
| `manifest.txt` | Đã che đường dẫn hồ sơ người dùng và tên tài khoản Windows (`%TEMP%`, `<user>`). SHA256, kích thước, thời điểm giữ nguyên; kiểm lại bằng `sha256sum -c` cho kết quả 7/7 OK |

## 1. Thư mục tạm của lần chạy A

- `run_id` suy ra từ tên thư mục: `95925a77-4a72-484b-ba24-d2628858c779`.
- Bản sao: `tempdir_copy/` (7 tệp). Danh sách, thời điểm và SHA256 của bản gốc và bản sao: `manifest.txt` (khớp 7/7).
- Thứ tự thời điểm ghi tệp (theo `manifest.txt`):

| Thời điểm | Tệp |
|---|---|
| 21:33:50.67 | `58a372d_01…` |
| 21:33:51.56 | `58a372d_03…` |
| 21:33:51.77 | `58a372d_10…` |
| 21:33:54.64 | `cur_12…` |
| 21:33:59.39 | `cur_01…` |
| 21:34:00.27 | `cur_03…` |
| 21:34:00.43 | `cur_10…` (tệp cuối cùng) |

**Đối chiếu nội dung (Claude chạy, chỉ đọc):** mỗi tệp `cur_*` giống hệt bản `HEAD` tương ứng sau khi thay token `GocDanSinh` → `GocDanSinh_Test1b`. Mỗi tệp `58a372d_*` giống hệt bản `58a372d` sau khi thay token.
→ **Có bằng chứng:** các script SQL (`01`, `03`, `10`, `12`) dùng trong lần A giống với bản đã commit. Lỗi của lần A **không** do khác biệt nội dung SQL.
→ **Không xác minh được từ bằng chứng này:** mã harness của lần A, vì tệp `.cjs` lúc đó chưa được commit.

## 2. Default trace SQL Server

Truy vấn chỉ đọc trên `master`, chạy lúc review `REVIEW_DOT1B.md`. Lọc sự kiện CREATE/DROP database (`ObjectType = 16964`) từ 12:00 ngày 15/12/2026. Mỗi sự kiện xuất hiện 2 dòng trong trace; bảng dưới đã gộp lại.

| Thời điểm | Sự kiện | Ứng dụng | SPID |
|---|---|---|---|
| 21:33:50.200 | CREATE | SQLCMD | 65 |
| 21:33:58.950 | DROP | SQLCMD | 84 |
| 21:33:59.040 | CREATE | SQLCMD | 81 |
| **21:34:41.683** | **DROP** | **SQLCMD** | **65** |
| 21:35:10.737 → 21:35:33.510 | 8 CREATE / 8 DROP (lần B) | SQLCMD | 65, 78, 79, 77 |
| 21:40:35.030 → 21:40:57.760 | 8 CREATE / 8 DROP (lần C, log hiện có) | SQLCMD | 71, 82, 83, 51 |

- Trong ngày 15/12/2026: **0** sự kiện Created/Deleted/Altered trên database `GocDanSinh`.
- Giới hạn: default trace xoay vòng (rollover) theo dung lượng, nên bảng trên có thể biến mất khỏi SQL Server sau một thời gian. Bảng này là bản ghi lại kết quả đã quan sát, không phải bản xuất tệp trace.
- SPID được tái sử dụng giữa các kết nối. SPID 65 trùng nhau lúc 21:33:50 và 21:34:41 **không** chứng minh cùng một tiến trình.

## 3. Những gì không còn trong bằng chứng

- Log `dot1b_sql-feedback-status-live.log` của lần A và lần B đã bị ghi đè bởi lần C.
- Không có lệnh `sqlcmd` nguyên văn của lần DROP lúc 21:34:41.
- Không có bằng chứng lượt dấu vân tay "AFTER" của lần A đã được chạy.
