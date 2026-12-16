# Q-GIT-01 — Kiểm toán R3 và điều kiện đồng bộ Git

- **Người thực hiện:** Claude Code (Technical Lead) · 16/12/2026.
- **Người giao:** PO.
- **Phạm vi:** chỉ đọc.
  - Đã dùng: `git status/log/diff/show/ls-files/ls-remote/check-ignore/grep`, SHA-256, `gh repo view`.
  - **Không** sửa tệp nào (ngoài việc tạo báo cáo này). Không stage, commit, push hay pull. Không đọc `.env`. Không kết nối SQL.
- **Quy ước:** giá trị nhạy cảm không được in ra; chỉ ghi tên tệp, dòng, loại rủi ro, mức độ.

**KẾT LUẬN (cập nhật sau §10): GO.** Đủ điều kiện trình PO duyệt commit R3 và push `main`. PO đã chọn che thêm S3/S4 (điều kiện C1); C2 và C3 kiểm ngay lúc thực hiện.

---

## 1. Git baseline và trạng thái hiện tại

| Mục | Kết quả |
|---|---|
| Nhánh hiện tại | `main` |
| HEAD | `aa1339304fab337fd1c8c99c90a7ed752fd7e454` (`aa13393`, đối tượng commit hợp lệ) |
| Commit `aa13393` | "Q-DOC-04: Master Plan v2.1, governance model and Dot 2A plan"; cha `b234d96`; 9 tệp, +2361/−190; chỉ tài liệu |
| `origin/main` trên remote (kiểm thực tế bằng `git ls-remote`) | `b234d96f17e2a229ebd1a6c1a8c1016a4f6080b9` |
| `origin/main` cục bộ | `b234d96` (khớp remote) |
| Quan hệ `main` ↔ `origin/main` | `main` **đi trước 1, đi sau 0**, nên push là fast-forward thuần |
| Commit chưa push | 1: `aa13393` |
| Staged | **Không có** |
| Đã sửa, chưa stage | `.agent-workspace/GIT_LOG_DIEU_PHOI.md` (+1 dòng ghi commit `aa13393`) |
| Chưa theo dõi | `…/antigravity_logs_redacted/MANIFEST.md`, `task-584.redacted.txt`, `task-593.redacted.txt`; báo cáo này `Q-GIT-01_AUDIT_REPORT.md` |
| Nhánh khác | `dot1-ky-thuat` (`6d7b9fc`): chỉ có cục bộ, không có upstream. Remote chỉ có `refs/heads/main` |
| Repository | `PRIVATE`, quyền `ADMIN` (`gh repo view`) |

Ghi chú: một số tệp tài liệu được hệ thống báo "đã thay đổi trên đĩa", nhưng `git status` cho thấy sạch so với `aa13393`, nghĩa là nội dung không đổi (chỉ khác thời điểm hoặc cách đọc kết thúc dòng).

## 2. Kết quả kiểm toán R3

| Kiểm tra | Kết quả |
|---|---|
| Log gốc còn nguyên tại chỗ (thư mục phiên Antigravity, ngoài repo) | Có. `task-584.log` 15 845 byte, sửa lần cuối 15/12 21:34; `task-593.log` 40 184 byte, 15/12 21:35. Thời điểm sửa không đổi, nên R3 không ghi vào log gốc |
| Bản che có tái lập được từ log gốc theo quy tắc của MANIFEST không | **Có**, cả hai tệp: áp lại quy tắc cho kết quả trùng từng byte |
| Bản che chỉ khác gốc ở vị trí tên người dùng | **Đúng**: 90/90 và 206/206 dòng; các dòng khác nhau (19 và 60) chỉ khác ở chỗ thay tên người dùng bằng `<USER>` |
| Số vị trí che khớp MANIFEST | Khớp: 19 và 60 |
| Kích thước khớp MANIFEST | Khớp: 15 864 = 15 845 + 19; 40 244 = 40 184 + 60 (mỗi lần thay tăng 1 ký tự) |
| Tên tệp, nội dung, MANIFEST nhất quán | Có. `task-584` = lần A (FAIL T-N1, để lại DB thử nghiệm); `task-593` = lần B (15/15 PASS) |
| Đuôi tệp `.txt` | Cố ý dùng `.txt`, vì `*.log` bị gitignore. `git check-ignore` xác nhận 3 tệp **không** bị ignore |

## 3. Kết quả kiểm tra SHA-256

| Tệp | SHA-256 tính lại 16/12 | MANIFEST | Khớp |
|---|---|---|---|
| `task-584.log` (gốc) | `84539f404ea8f0a3ae775a37af1cac1ad0b4e8dda8611fd61d2fdb50b6b38f5c` | như bên trái | ✔ |
| `task-593.log` (gốc) | `ed15d61f922d07afb1f64025885699152d2f5cea5d6bc150a20f658166e7b3b7` | như bên trái | ✔ |
| `task-584.redacted.txt` | `3f78ea01b571f9db81df7329dae2deed8e4ba3ee525cfc9cc92cb28331a37cb8` | như bên trái | ✔ |
| `task-593.redacted.txt` | `09cebafbac1798442ad341b91b31adc113523600c7ad6f4edc5808ffee3c0aaa` | như bên trái | ✔ |

## 4. Kết quả quét thông tin nhạy cảm

**Đối tượng quét:**
- 3 tệp R3.
- Toàn bộ nội dung patch của `aa13393`.
- `GIT_LOG_DIEU_PHOI.md` (đang sửa).

**Mẫu quét:** tên người dùng Windows, tên máy, tên miền/tài khoản dạng `DOMAIN\user`, đường dẫn hồ sơ người dùng, đường dẫn ổ D:, `.gemini`, IPv4, email, chuỗi kết nối, cờ `-U/-P` của sqlcmd, từ khóa bí mật, mẫu token (GitHub, OpenAI, AWS, JWT), số 10 chữ số dạng SĐT/MSSV.

| # | Tệp | Dòng | Loại | Mức | Đánh giá |
|---|---|---|---|---|---|
| S1 | (mọi tệp R3) | — | Tên người dùng Windows, tên máy, `DOMAIN\user` | — | **0 kết quả** |
| S2 | (mọi tệp R3, patch `aa13393`) | — | Mật khẩu, token, khóa, chuỗi kết nối, `-U/-P` | — | **0 kết quả**. Log dùng Windows auth (`-E`) |
| S3 | `task-584.redacted.txt` | 83 (+78 dòng đường dẫn thư mục tạm ở 2 tệp) | Đường dẫn thư mục dự án và thư mục tạm dưới hồ sơ người dùng | Thấp | **Đã xử lý (§10):** thay bằng `<PROJECT_ROOT>`, `<TEMP>` |
| S4 | `MANIFEST.md` | 4 | Cấu trúc thư mục dữ liệu phiên của công cụ và id phiên rút gọn | Thấp | **Đã xử lý (§10):** bỏ vị trí cụ thể khỏi repo |
| S5 | Tệp R3 | nhiều | Cấu trúc hệ thống: `localhost`, tên DB thử nghiệm, lệnh `sqlcmd`, `run_id`, hash `receipt_sha256` tổng hợp | Thấp | Đã có sẵn trong mã harness và tài liệu đã commit; dữ liệu là tổng hợp, không phải dữ liệu nghiệp vụ |
| S6 | Patch `aa13393` | 7 vị trí | IPv4 | Không đáng kể | Chỉ có `127.0.0.1` (loopback, D1) |
| S7 | Patch `aa13393` | dòng tác giả | Email tác giả commit (metadata Git) | Thấp | Giống mọi commit trước trên remote; không phát sinh mới |
| S8 | Patch `aa13393`, Master Plan | 1083 | Chuỗi `@gmail.com` | Không | Là **mẫu tên miền** trong mô tả kiểm tra tĩnh (P-01), không phải địa chỉ |
| S9 | Patch `aa13393` | — | Đường dẫn hồ sơ người dùng, ổ D:, tên máy | — | 0 kết quả. TECHNICAL_DECISIONS X5 chỉ ghi "ổ D:", không có đường dẫn đầy đủ |
| S10 | Lịch sử đã có trên remote (trước `aa13393`) | — | Đường dẫn hồ sơ người dùng (4 tệp lịch sử), email cá nhân (`sql/04`, 5 trang HTML), hồ sơ sinh viên `bao-cao/` | Trung bình (đã biết) | **Không do lần push này tạo ra.** Đã có ở `b234d96` trên remote; xử lý theo P-01…P-08; không viết lại lịch sử (D11) |

Ghi chú: lần thử commit R3 + push trước đó bị bộ phân loại an toàn của Claude Code chặn với lý do "rò rỉ thông tin nhạy cảm". Báo cáo này là phần kiểm toán bổ sung để PO có căn cứ quyết định.

## 5. Danh sách tệp được phép commit (đường dẫn chính xác)

**Commit A — R3:**
```
.agent-workspace/evidence/F1_runA/antigravity_logs_redacted/MANIFEST.md
.agent-workspace/evidence/F1_runA/antigravity_logs_redacted/task-584.redacted.txt
.agent-workspace/evidence/F1_runA/antigravity_logs_redacted/task-593.redacted.txt
```

**Commit B — nhật ký điều phối + báo cáo Q-GIT-01** (tách khỏi R3 để không lẫn phạm vi):
```
.agent-workspace/GIT_LOG_DIEU_PHOI.md
.agent-workspace/Q-GIT-01_AUDIT_REPORT.md
```

**Đã có trong `aa13393`** (Q-DOC-04 v2.1, chỉ cần push), 9 tệp:
- `GIT_LOG_DIEU_PHOI.md` (bản đầu), `HANDOFF_Q-TEST-04.md`, `KE_HOACH_CAP_NHAT_2026-12-16.csv`, `PLAN_DOT2A.md`, `PROJECT_IMPLEMENTATION_MASTER_PLAN.md`, `PROJECT_MASTER_CONTEXT.md`, `TASK_QUEUE.md`, `TECHNICAL_DECISIONS.md` (thuộc `.agent-workspace/`).
- `docs/CHECKLIST_TC01_TC36.md`.

Stage từng đường dẫn tường minh; không dùng `git add .` hay `git add <thư mục>`.

## 6. Danh sách tệp không được phép commit

| Đối tượng | Lý do |
|---|---|
| Log gốc `task-584.log`, `task-593.log` (thư mục phiên Antigravity) | Chứa tên người dùng; nằm ngoài repo; R3 chỉ cho phép bản che |
| `.agent-workspace/logs/*.log` | Bị gitignore; chứa đường dẫn máy (P-05) |
| `.env`, `.venv/`, `data/law_rag/chroma/`, `dist/`, `__pycache__/` | Quy tắc dự án |
| Mọi `.bak` hoặc bản sao DB | Dữ liệu cá nhân (F.4) |
| `tools/sql-test/approvals/` (khi có) | Hồ sơ lượt chạy chứa tên máy |
| Bất kỳ tệp nào ngoài §5 | Ngoài phạm vi Q-GIT-01 |

## 7. Rủi ro khi push

| Rủi ro | Đánh giá |
|---|---|
| Ghi đè hoặc mất commit remote | **Không**: fast-forward `b234d96 → aa13393 (→ A → B)`; remote không có commit mới (kiểm `ls-remote` thực tế) |
| Lịch sử phân nhánh cần xử lý | Không |
| Dữ liệu nhạy cảm mới vào lịch sử | Chỉ mức thấp (S3, S4, S5, S7). Không có bí mật hay thông tin xác thực. Lưu ý: sau khi push, muốn gỡ phải viết lại lịch sử, việc chỉ PO được quyết |
| Trạng thái repository | Private ✔ (D11-a) |
| Ảnh hưởng nhánh khác | Không: `dot1-ky-thuat` chỉ có cục bộ; Antigravity được giao tạo `dot2a/q-test-04a` từ `main`. **Nên push trước khi Antigravity bắt đầu**, để Antigravity nhận đúng bộ tài liệu v2.1 (nếu Antigravity làm trên cùng máy và cùng thư mục thì nhánh tạo từ `main` cục bộ đã có `aa13393`) |
| Quyền push | Trước đây đã có lần push của Claude bị lỗi 403 (PO push thay). Có thể cần PO push thủ công |

## 8. Các vấn đề chưa giải quyết

1. Lịch sử remote đã chứa dữ liệu cá nhân từ trước (S10). Đây là backlog P-01…P-08, không chặn lần push này.
2. Quyền push của phiên Claude chưa xác nhận (nguy cơ 403).
3. Commit B sẽ cần thêm một dòng nhật ký cho chính commit A và lần push. Đề xuất ghi gộp sau khi push, trong lần cập nhật tài liệu kế tiếp, để tránh vòng "ghi log về commit chứa log".

## 9. Đề xuất thứ tự thao tác tiếp theo (mỗi bước chờ PO duyệt riêng)

**Điều kiện cho CONDITIONAL GO:**
- **(C1)** PO chấp nhận các rủi ro mức thấp S3, S4, S5, S7 cho repo Private, hoặc yêu cầu che thêm S3/S4 trước khi commit.
- **(C2)** Stage đúng danh sách §5, kiểm `git diff --cached --name-only` trước khi commit.
- **(C3)** Ngay trước push: `git ls-remote origin refs/heads/main` vẫn là `b234d96`, và `gh repo view` vẫn `PRIVATE`.

**Thứ tự:**
1. PO duyệt (hoặc yêu cầu che thêm) → Commit A (3 tệp R3).
2. Commit B (`GIT_LOG_DIEU_PHOI.md` + báo cáo này).
3. Kiểm C3 → `git push origin main` (fast-forward). Lỗi 403 → PO push thủ công.
4. Xác nhận sau push: `ls-remote` trả HEAD mới; ghi vào `GIT_LOG_DIEU_PHOI.md` ở lần cập nhật kế tiếp.

## 10. Bổ sung: che thêm S3/S4 theo yêu cầu PO (16/12/2026)

- **Cách làm:**
  - Tạo lại hai bản che **trực tiếp từ log gốc** (log gốc vẫn chỉ đọc, SHA-256 trước = sau) với 4 quy tắc theo thứ tự:
    1. thư mục gốc repo → `<PROJECT_ROOT>`;
    2. thư mục tạm → `<TEMP>`;
    3. phần còn lại của hồ sơ người dùng → `<PROFILE>`;
    4. tên người dùng → `<USER>`.
  - MANIFEST mô tả quy tắc dạng tổng quát, không ghi đường dẫn nguyên văn; bỏ vị trí thư mục phiên Antigravity và id phiên.
  - Bản che v1 chưa từng được commit, nên không cần xử lý lịch sử.
- **Số lần áp quy tắc 1/2/3/4:** `task-584` = 1/18/0/0; `task-593` = 0/60/0/0.
- **SHA-256 mới:**

| Tệp | Kích thước | SHA-256 |
|---|---|---|
| `task-584.log` (gốc, không đổi) | 15 845 | `84539f404ea8f0a3ae775a37af1cac1ad0b4e8dda8611fd61d2fdb50b6b38f5c` |
| `task-593.log` (gốc, không đổi) | 40 184 | `ed15d61f922d07afb1f64025885699152d2f5cea5d6bc150a20f658166e7b3b7` |
| `task-584.redacted.txt` (v2) | 15 331 | xem MANIFEST (bắt đầu `b699f925c173eee5`) |
| `task-593.redacted.txt` (v2) | 38 564 | xem MANIFEST (bắt đầu `b6d755efbc1c8978`) |

- **Quét lại 3 tệp R3:**
  - **0** lần xuất hiện của: tên người dùng, tên máy, đường dẫn hồ sơ người dùng, `OneDrive`, ổ D:, `.gemini`, id phiên, IP, email, chuỗi kết nối, cờ `-U/-P`, từ khóa bí mật, mẫu token.
  - Hash bản che và hash gốc đều có trong MANIFEST.
- **Còn lại (chấp nhận được, không phải dữ liệu cá nhân):** S5 (tên DB thử nghiệm, `localhost`, lệnh `sqlcmd`, dữ liệu tổng hợp) và S7 (email tác giả trong metadata Git, như mọi commit trước).
- §3 phía trên ghi hash của bản v1 (đã thay thế), giữ lại để truy vết quá trình kiểm toán.
- **Kết thúc dòng:** blob trong Git (commit `961daff`) khớp SHA-256 của MANIFEST (kiểm bằng `git show HEAD:<tệp> | sha256sum`). Khi checkout trên Windows với `core.autocrlf=true`, bản trong thư mục làm việc có thể đổi sang CRLF và hash sẽ khác. Muốn đối chiếu thì băm nội dung blob, không băm tệp trên đĩa.

## 11. Thực hiện (PO duyệt commit và push, 16/12/2026)

- Commit A `961daff`: 3 tệp R3 (stage tường minh, `git diff --cached` đúng 3 tệp).
- Commit B: `GIT_LOG_DIEU_PHOI.md` + báo cáo này.
- Push `main`: xem `GIT_LOG_DIEU_PHOI.md`.
