# PO_ACTION_GUIDE — Sổ tay công việc của PO (Q-PLAN-02)

- **Phạm vi:** mọi việc PO phải trực tiếp làm, phê duyệt hoặc giao AI, xếp theo thời gian (ngày làm việc D+n kể từ T0) và mức ưu tiên.
- **T0** = ngày PO nghiệm thu chính thức Q-PLAN-01. Lịch kế thừa nguyên kịch bản cơ sở của Q-PLAN-01 (`PROJECT_DEPENDENCY_MATRIX.csv`); sổ tay này không tạo lịch riêng.
- **Quy ước:** 🟥 **TỰ LÀM** (PO thao tác) · 🟨 **PHÊ DUYỆT** (PO đọc và trả lời Có/Không/Chọn phương án) · 🟦 **GIAO AI** (PO dán prompt cho Claude Code hoặc Antigravity).
- **Quan trọng:** hướng dẫn trong sổ tay này **không phải là cấp quyền**. Mỗi thao tác có rủi ro chỉ được làm khi điều kiện phê duyệt ghi kèm đã thỏa. Không gửi mật khẩu, token, tệp `.env`, bản sao lưu DB cho AI hay ra ngoài nhóm.
- Prompt nhắc tới ở đây nằm trong `AI_TASK_PROMPT_LIBRARY.md` (cùng thư mục).

## Mục lục

1. [7 ngày làm việc đầu tiên (D+0 → D+6)](#1-7-ngày-làm-việc-đầu-tiên-d0--d6)
2. [Hướng dẫn chi tiết theo chủ đề](#2-hướng-dẫn-chi-tiết-theo-chủ-đề)
3. [Trao đổi với GVHD](#3-trao-đổi-với-gvhd)
4. [Release gate và nghiệm thu cuối](#4-release-gate-và-nghiệm-thu-cuối)
5. [Bảng tổng hợp mọi việc có PO tham gia (125 dòng)](#5-bảng-tổng-hợp-mọi-việc-có-po-tham-gia)
6. [Mẫu tin nhắn gửi Claude](#6-mẫu-tin-nhắn-gửi-claude)

## 1. 7 ngày làm việc đầu tiên (D+0 → D+6)

| Ngày | Loại | Việc | Thời lượng | Muộn nhất | Gửi lại Claude |
|---|---|---|---|---|---|
| D+0 | 🟨 | **PO-00**: nghiệm thu chính thức Q-PLAN-01 và Q-PLAN-02 → xác lập T0 (ngày lịch) | 30–60 phút | T0 | "Nghiệm thu Q-PLAN-01/02, T0 = dd/mm/yyyy" |
| D+0 | 🟨 | **Duyệt phương án Git** (PROJECT_EXECUTION_MASTER_PLAN §8.3) → dán prompt AG-GIT cho Antigravity | 10 phút | D+1 | "Duyệt commit/push tài liệu theo §8.3" |
| D+0 | 🟦 | Dán **AG-04A-FIX** vào phiên Antigravity giữ nhánh `dot2a/q-test-04a` | 5 phút | D+0 (đường găng) | Chuyển nguyên báo cáo Antigravity cho Claude |
| D+0 | 🟥 | **PO-01 X5**: tạm dừng 2 Scheduled Task (mục 2.2) | 10 phút | D+9 (nên làm ngay) | Kết quả lệnh `Get-ScheduledTask` |
| D+0–1 | 🟦/🟨 | **PO-10**: giao Claude prompt CL-GV, đọc trang phương án, gửi GVHD (mục 3) | 1 giờ | D+35 (nên ngay T0) | Ngày gửi GVHD |
| D+0–1 | 🟨 | **PO-12 phần 1**: duyệt tiên quyết bổ sung Q-REL-02 và Q-DEF-01 cần M6 (§9.2) | 15 phút | D+47 | "Duyệt/không duyệt 9.2" |
| D+0–1 | 🟨 | **C-11…C-17**: duyệt hay không duyệt từng phát hiện (IMPLEMENTATION_PLAYBOOK, Bảng phát hiện) | 30 phút | Trước lần đồng bộ tài liệu kế tiếp | Danh sách duyệt |
| D+1 | 🟨 | **PO-11**: xác nhận giữ nguyên lịch sử Git (khuyến nghị) | 5 phút | D+61 | "PO-11: giữ nguyên" |
| D+1 | 🟨 | **PO-03 K7**: có tạo login SQL riêng cho harness không | 15 phút | Khoảng D+3 (trước 04B; không chặn) | "PO-03: có/không" |
| D+1 | 🟨 | **PO-06**: email liên hệ trên giao diện (để trống hoặc email nhóm) | 5 phút | D+61 | Email nhóm hoặc "để trống" |
| D+1 | 🟨 | **PO-09**: chấp thuận nguyên tắc chạy `--apply` DB thật sau khi Claude nghiệm thu bản DB thử | 15 phút | D+13 | "PO-09: đồng ý nguyên tắc" |
| D+1–3 | 🟥 | **PO-04**: điền bảng phân công (mục 2.6), chuẩn bị tạo tài khoản sau Q-SEC-03 | 1 giờ | D+17 | Bảng vai trò ↔ mã thành viên |
| D+1–5 | 🟥 | **GV-04**: gửi GVHD xác minh 1.1, 2.3, 3.13 (mục 3) | 30 phút | D+53 | Câu trả lời GVHD |
| D+2 | 🟨 | **PO-08**: báo ngày bảo vệ dự kiến (nếu khoa đã công bố) và số ngày làm việc/tuần | 10 phút | ≤ D+30 | Ngày + số ngày/tuần |
| D+2–6 | 🟦 | Chuyển các prompt "DÙNG NGAY" cho Antigravity theo thứ tự Claude chỉ định sau khi 04A đạt (Q-SEC-03 → Q-FE-01 → Q-BE-04 → Q-DATA-05 …) | 5 phút/lần | Theo lịch | Báo cáo Antigravity |
| D+2–6 | 🟥 | Giao nhóm các việc "có thể bắt đầu ngay" trong TEAM_WORK_PLAN.xlsx (4.24, 2.1, 2.2, 3.1, 3.2, N-10 …) | 30 phút | Theo lịch | Bảng giao việc |
| D+? | 🟨 | **5.23 / D6**: chọn cách trình diễn (máy cục bộ, Render, GitHub Pages) | 15 phút | Trước Q-DOC-06 | Lựa chọn |

## 2. Hướng dẫn chi tiết theo chủ đề

### 2.1. PO-00 — Nghiệm thu Q-PLAN-01/Q-PLAN-02 và phê duyệt Git

- **Loại:** 🟨 PHÊ DUYỆT. **Khi nào:** ngay (T0).
- **Mở:** VS Code hoặc trình đọc Markdown; Excel.
- **Đọc:** `KE_HOACH_TONG_THE.md › PROJECT_EXECUTION_MASTER_PLAN` Phần 1, 5.2, 8.3, 9.2, 10; thư mục `Q-PLAN-02/` (tệp DETAILED_IMPLEMENTATION_PLAN.xlsx sheet "Tổng quan").
- **Quyết định:** (a) nghiệm thu; (b) nghiệm thu có điều kiện (ghi điều kiện); (c) trả sửa (ghi điểm sửa).
- **Ảnh hưởng:** (a)/(b) → T0 xác lập, mọi D+n quy ra ngày lịch (điền T0 vào ô B3 sheet "Tổng quan"/"Hướng dẫn" của các tệp Excel). (c) → lịch chưa chạy; Q-TEST-04A vẫn có thể bổ sung bằng chứng.
- **Git:** duyệt phương án §8.3 (nhánh tài liệu từ `main` `69b9178`, không trộn với `a94a4dd`). PO dán AG-GIT cho Antigravity; Antigravity commit/push, Claude kiểm; PO không cần gõ lệnh Git.
- **Gửi Claude:** "Nghiệm thu Q-PLAN-01/02 [có điều kiện …]; T0 = dd/mm/yyyy; duyệt Git §8.3".

### 2.2. PO-01 — X5: hai Scheduled Task ghi DB từ bản sao trên ổ D:

- **Loại:** 🟥 TỰ LÀM. **Muộn nhất:** D+9 (chặn Q-DB-01A, M1). Khuyến nghị làm ngay.
- **Phương án:** (a) Tạm dừng (Disable) đến sau M1 — **khuyến nghị**, khôi phục được bằng `Enable-ScheduledTask`; (b) Gỡ hẳn (sao lưu định nghĩa trước); (c) Giữ — Claude phải rà mã bản sao trước migration (tốn thời gian, còn rủi ro).
- **Mở:** PowerShell (Start → gõ "PowerShell") bằng tài khoản Windows đã tạo 2 tác vụ. Không cần "Run as administrator" trừ khi lệnh báo thiếu quyền.
- **Lệnh (phương án a), chạy từng dòng:**

```powershell
Get-ScheduledTask -TaskName 'GocDanSinh-*' | Select-Object TaskName, State
```
```powershell
Disable-ScheduledTask -TaskName 'GocDanSinh-CongBao-RSS-0800'
```
```powershell
Disable-ScheduledTask -TaskName 'GocDanSinh-PublicOfficialLibrary'
```
```powershell
Get-ScheduledTask -TaskName 'GocDanSinh-*' | Select-Object TaskName, State
```

- **Kết quả mong đợi:** dòng cuối hiển thị `State = Disabled` cho cả hai.
- **Phương án b:** trước khi gỡ, chạy `Export-ScheduledTask -TaskName '<tên>'` và lưu XML **ngoài repo**; chỉ sau đó mới gỡ. (Không có trong khuyến nghị.)
- **Lưu:** ảnh chụp kết quả lệnh cuối. **Gửi Claude:** nội dung lệnh cuối. Claude chạy CL-VERIFY-RO trước Q-DB-01A.

### 2.3. Migration DB thật (PO-02, Q-DB-01A) và Q-DB-03

- **Q-DB-03 (Claude làm):** sao lưu `COPY_ONLY`, phục hồi thử vào DB tên `GocDanSinh_RestoreTest_<hex8>`, diễn tập `10 → 11 → 12`, lập `docs/RUNBOOK_DB.md`. PO không cần thao tác; chỉ cần PO-01 đã xong.
- **PO-02 — 🟨 PHÊ DUYỆT, muộn nhất D+10:** đọc phương án Claude gửi (cửa sổ bảo trì, các bước, 2 phương án rollback, xử lý `sql/11` không nguyên tử). Chọn: (a) duyệt và để Claude thực hiện theo RUNBOOK; (b) duyệt và PO tự chạy theo RUNBOOK; (c) chưa duyệt (M1 và mọi mốc sau lùi tương ứng).
- **Q-DB-01A — 🟥/🟨:** nếu (b), mở **SQL Server Management Studio** → kết nối instance mặc định (Windows Authentication) → làm đúng từng bước RUNBOOK; **không** chạy bất kỳ lệnh nào không có trong RUNBOOK; lỗi giữa chừng → dừng, áp dụng rollback trong RUNBOOK, gửi Claude thông báo lỗi (đã che thông tin cá nhân).
- **Lưu:** log từng bước; chữ ký trước/sau do Claude kiểm.
- **Không bao giờ:** RESTORE đè `GocDanSinh`, dùng `WITH REPLACE`, DROP/TRUNCATE trên DB thật.

### 2.4. Phân quyền SQL — PO-03 (K7)

- **Loại:** 🟨 PHÊ DUYỆT (+🟥 nếu đồng ý). **Không chặn tiến độ;** khuyến nghị quyết trước Q-TEST-04B (khoảng D+3).
- **Phương án:** (a) Tạo login riêng cho harness: quyền `dbcreator` + chỉ đọc `GocDanSinh`, không sysadmin; (b) Giữ Windows auth hiện tại, dựa vào lớp bảo vệ trong mã (RK-05).
- **Ảnh hưởng (a):** tách quyền thật; nhưng nếu instance chỉ bật Windows auth thì phải bật mixed mode (thay đổi cấu hình server — chỉ PO quyết) và cần một TASK nhỏ sửa harness (hiện dùng `-E`).
- **Nếu (a):** Claude soạn T-SQL **không chứa mật khẩu**; PO tự chạy trong SSMS và tự đặt mật khẩu; không gửi mật khẩu cho AI; không commit.

### 2.5. Quyền `--apply` trên DB thật — PO-09 (Q-DATA-07, Q-DATA-09)

- **Loại:** 🟨 PHÊ DUYỆT nguyên tắc ngay (muộn nhất D+13) + 🟥 chạy lệnh khi tới lượt.
- **Điều kiện:** Claude đã nghiệm thu 2 lần `--apply` trên DB thử không trùng; có BACKUP `COPY_ONLY` mới.
- **Thao tác:** mở PowerShell tại thư mục repo; chạy **đúng** lệnh Claude ghi trong biên bản nghiệm thu Q-DATA-07 (chưa thể ghi trước vì công cụ chưa được viết); gửi lại log.
- **Q-DATA-09 / lịch RSS (4.36):** cài lịch chạy mới là thay đổi cấu hình hệ thống → chỉ PO làm, sau khi Claude nghiệm thu, trỏ về repo này (không dùng bản sao ổ D:).

### 2.6. Tài khoản thật và phân công nhóm — PO-04 (Q-DATA-06A)

- **Loại:** 🟥 TỰ LÀM. **Muộn nhất:** D+17. **Tiên quyết tạo tài khoản:** Q-SEC-03 đã nghiệm thu (gỡ email gán cứng trong `sql/04`).
- **Bước 1 — Phân công:** mở TEAM_WORK_PLAN.xlsx, sheet **MAU_17_PHANCONG**; điền mã thành viên (TV1, TV2…) cho từng vai trò. Ràng buộc: author ≠ reviewer ≠ publisher; người chấm 1 ≠ người chấm 2; thẩm định ngoài nhóm ≥ 2 người. Tên thật chỉ lưu ở bản của PO, **không** đưa vào repo.
- **Bước 2 — Tạo tài khoản:** làm theo `docs/KIEM_DUYET_VA_TAI_KHOAN.md › TAO_TAI_KHOAN_NHAN_SU_MOT_LAN` với công cụ `tools/accounts/` hoặc `sql/04` đã làm sạch; tự đặt mật khẩu; chạy tại máy; không commit tệp sinh ra.
- **Bước 3:** báo Claude "đã tạo tài khoản cho vai trò …"; Claude chạy CL-VERIFY-RO kiểm tự duyệt/tự công bố bị chặn.

### 2.7. D10 — phạm vi dữ liệu (PO-07, cùng GVHD)

- **Loại:** 🟨 PHÊ DUYỆT cùng GVHD. **Muộn nhất:** D+29 (dự trữ 0 ngày — đường găng).
- **Đầu vào:** Claude chạy CL-D10 sau Q-DATA-06B (số đo thời gian duyệt thật).
- **Phương án điển hình:** (1) đủ 100 câu, đủ phạm vi; (2) thu hẹp ADMIN; (3) giữ phạm vi, giảm số văn bản mỗi nhóm. Mỗi phương án có giờ công và D+ hoàn thành.
- **Quy tắc:** thu hẹp phạm vi nghiên cứu đã đăng ký cần GVHD đồng ý; AI không tự thu hẹp.
- **Gửi Claude:** phương án được chọn + ngày GVHD đồng ý → Claude ghi D10 (Q-GOV-01).

### 2.8. Lịch, ngày bảo vệ — PO-08

- Báo Claude ngày bảo vệ (khi khoa công bố) và số ngày làm việc/tuần. Nếu ngày bảo vệ < T0 + 78 ngày làm việc (kịch bản cơ sở) → phải chọn cắt phạm vi cùng GVHD.

### 2.9. Các quyết định nhỏ — PO-05, PO-06, PO-11, D6

- **PO-05 (X1 `sql/07`):** đọc đề xuất sau Q-DB-03; Có/Không; tùy chọn, không chặn.
- **PO-06 (email liên hệ):** để trống hoặc cung cấp email nhóm chính thức (không dùng email cá nhân).
- **PO-11 (lịch sử remote có dữ liệu cá nhân):** khuyến nghị **giữ nguyên** (repo Private). Viết lại lịch sử chỉ PO tự quyết và tự làm.
- **D6 (5.23):** (a) máy cục bộ — ổn định, không phụ thuộc mạng; (b) Render — cần tài khoản, có thể ngủ khi rảnh; (c) GitHub Pages — chỉ phần tĩnh, không chạy backend. Khuyến nghị kỹ thuật: (a) + video dự phòng.

### 2.10. Mô hình ngôn ngữ (5.19, Q-LLM-01)

- Đã kiểm 16/12: Ollama 0.40.22 có mô hình `llama3.2:3b` (2,0 GB). Nếu Antigravity đề xuất tải mô hình mới (vài GB) → 🟨 PO đồng ý trước. Không dùng dịch vụ trả phí khi chưa duyệt.

## 3. Trao đổi với GVHD

Nguyên tắc: không suy diễn GVHD đã đồng ý. Mỗi câu trả lời ghi nguyên văn + ngày, gửi Claude để ghi vào TECHNICAL_DECISIONS.

| Mã | Nội dung xin ý kiến | Bối cảnh cần gửi | Phương án | Đính kèm | Việc phụ thuộc | Muộn nhất |
|---|---|---|---|---|---|---|
| GV-01 | Q-R1: thiết kế kho thực nghiệm | Cần so 5 cấu hình C0–C4 công bằng | (a) kho riêng đóng băng `eval-corpus-vN` (X4 ưu tiên); (b) dùng kho vận hành | Trang CL-GV; Master Plan G.3.2 | Q-EVAL-05 → M5 | D+42 |
| GV-02 | Q-R2: triage ở mọi cấu hình hay chỉ C4 | Triage ảnh hưởng chỉ số câu rủi ro | (a) mọi cấu hình; (b) chỉ C4 | Trang CL-GV; G.3.3 | Q-EVAL-05 | D+42 |
| GV-03 | Chỉ số chính; kappa weighted/unweighted; cách báo cáo ngưỡng (3.9) | n=100 cho khoảng Wilson rộng | (a) báo kèm Wilson 95%; (b) tăng số câu; (c) nêu là mục tiêu | Bảng Wilson; `data/eval100/README.md` | E-M2 → WP-SCORE | D+44 |
| GV-04 | Xác minh 1.1 (PDF Phụ lục 4 có chữ ký), 2.3 (kiểu trích dẫn, sắp ABC tác giả Việt), 3.13 (kế hoạch thử nghiệm người dùng) | Repo chỉ có bản .docx chưa ký | — | Kế hoạch 3.13; câu hỏi 2.3 | WP-USER; dòng NEEDS_VERIFICATION | D+53 |
| 7.7 | Gửi bản nháp khóa luận | — | — | Bản nháp + danh sách điểm cần chú ý | 8.1 | Theo lịch WP-THESIS |
| 8.6 | Ký xác nhận bản cuối | — | — | Bản cuối PDF | M7 | Theo lịch khoa |

**Mẫu nội dung trao đổi (PO sửa xưng hô cho phù hợp):**

```text
Kính gửi Thầy/Cô,
Nhóm đồ án Góc Dân Sinh xin ý kiến Thầy/Cô về [mã GV-0x]: [nội dung].
Bối cảnh: [3 dòng từ trang phương án].
Các phương án: (a) …; (b) …; (c) …. Nhóm đề xuất (…) vì ….
Nhóm cần quyết định trước ngày [dd/mm] để không ảnh hưởng mốc [Mx].
Tài liệu đính kèm: [danh sách].
Trân trọng.
```

**Ghi nhận kết quả:** "GV-0x — ngày dd/mm — GVHD chọn (…) — nguyên văn: …". Gửi Claude.

## 4. Release gate và nghiệm thu cuối

| Cổng | Khi nào | PO làm gì | Điều kiện (Q-PLAN-01 Phần 9) |
|---|---|---|---|
| M1 | ~D+13 | Xác nhận PO-01, PO-02 đã xong | DB thật đủ schema 10/11/12; Q-DB-04; X5 đã xử lý |
| M2 | ~D+24 | Xác nhận có ≥ 3 văn bản published qua 3 người | REVIEW-4.8 (≥ 3 văn bản), Q-BE-02 live |
| M3 | ~D+39 | — (Claude nghiệm thu) | Truy hồi từ chỉ mục published; tham số chọn trên dev; kiểm trùng dev/test = 0 |
| M4 | ~D+53 | — | ≥ 1 AI_GENERATED, citation hợp lệ 100% trên dev; E-M1; E-M2 |
| M5 | ~D+56 | 🟨 **PO-12**: chấp nhận tag `freeze-v1` (Claude gắn) | Q-TEST-02 + Q-TEST-03; manifest; GV-01…03 đã chốt |
| M6 | ~D+65 | 🟨 Nghiệm thu kết quả chính thức | Q-EVAL-03, WP-SCORE (kappa, chỉ số, phân tích lỗi), Q-TEST-05, Q-TEST-06 |
| M7 | ~D+78 | 🟨 **PO-12**: chấp nhận phát hành; nghiệm thu cuối | Q-REL-02 (tiên quyết 9.2 nếu PO duyệt), Q-DEF-01, WP-FINAL; Q-DOC-01 đủ minh chứng; GVHD ký |

**Nghiệm thu cuối (PO):**
1. Mở `ACCEPTANCE_EVIDENCE_MATRIX.xlsx` sheet "TC01–TC36": mọi TC ghi ĐẠT phải có minh chứng mở được; TC chưa đạt có giải trình hạn chế.
2. Mở `docs/CHECKLIST_TC01_TC36.md` bản cuối (6.8).
3. Kiểm gói nộp (Q-REL-02): Claude báo cáo quét P-07 = 0 phát hiện (email, SĐT, MSSV, đường dẫn máy, token, `.bak`, `.env`, log).
4. Xác nhận repo vẫn **Private** (trừ khi PO quyết khác — §0.2).
5. Gửi Claude: "Nghiệm thu cuối: ĐẠT / còn …".

## 5. Bảng tổng hợp mọi việc có PO tham gia

| Mã | Việc | Vai trò PO | Loại | Lịch (bắt đầu → xong) | Muộn nhất | Trạng thái |
|---|---|---|---|---|---|---|
| N-02 | Gia cố SQL harness trước lần dùng tiếp (F1, R4, M3, M5) | Phê duyệt | 🟨 PHÊ DUYỆT | D+3 → D+5 | D+3 | PARTIAL |
| N-01 | Sao lưu và diễn tập phục hồi DB trước migration | Chính, Tiếp nhận | 🟥 TỰ LÀM | D+5 → D+8 | D+5 | NOT_STARTED |
| N-03 | Diễn tập migration 07/10/11/12 trên bản phục hồi dữ liệu thật; kịch bản an toàn cho sql/07 | Chính, Tiếp nhận | 🟥 TỰ LÀM | D+5 → D+8 | D+5 | NOT_STARTED |
| N-16 | (Bổ sung v2.1) Kiểm soát 2 Windows Scheduled Task ghi DB từ một bản sao repo khác (X5) | Chính, Phê duyệt | 🟥 TỰ LÀM | D+2 → D+3 | D+9 | NOT_STARTED |
| 4.2 | Thu thập thủ tục ADMIN khu vực TP.HCM từ Cổng Dịch vụ công quốc gia và CSDL thủ tục hành c | Hỗ trợ, Phê duyệt | 🟨 PHÊ DUYỆT | D+13 → D+18 | D+13 | PARTIAL |
| 4.7 | Tính SHA-256 cho tệp nguồn, nạp file_asset và source_snapshot | Hỗ trợ, Phê duyệt | 🟨 PHÊ DUYỆT | D+13 → D+18 | D+13 | PARTIAL |
| N-05 | Nạp tài liệu law_rag vào quy trình SQL (draft, idempotent, không tự publish) | Hỗ trợ, Phê duyệt | 🟨 PHÊ DUYỆT | D+13 → D+18 | D+13 | NOT_STARTED |
| N-06 | Làm sạch dữ liệu cá nhân trong mã, tài liệu, gói nộp (P-01…P-08); phần quyền truy cập đã x | Chính, Tiếp nhận | 🟥 TỰ LÀM | D+16 → D+18 | D+15 | NOT_STARTED |
| 4.8 | Chạy kiểm duyệt ba vai trò cho 100% tài liệu dùng hỏi đáp (tác giả, người duyệt, người côn | Phê duyệt | 🟨 PHÊ DUYỆT | D+19 → D+23 | D+18 | BLOCKED |
| 4.38 | Phân vai author, reviewer, publisher theo chủ đề cho 4 người và đo thời gian duyệt thực tế | Chính, Phê duyệt, Tiếp nhận | 🟥 TỰ LÀM | D+23 → D+25 | D+22 | NOT_STARTED |
| 4.27 | Nạp dữ liệu nhóm Cư trú, Căn cước, Hộ tịch (18 câu của bộ 100) | Phê duyệt | 🟨 PHÊ DUYỆT | D+30 → D+40 | D+29 | NOT_STARTED |
| 4.28 | Nạp dữ liệu nhóm Bảo hiểm y tế và Bảo hiểm xã hội (12 câu) | Phê duyệt | 🟨 PHÊ DUYỆT | D+30 → D+40 | D+29 | NOT_STARTED |
| 4.30 | Nạp dữ liệu nhóm Đất đai và Xây dựng (12 câu) | Phê duyệt | 🟨 PHÊ DUYỆT | D+30 → D+40 | D+29 | NOT_STARTED |
| 4.31 | Nạp dữ liệu nhóm Giáo dục (6 câu) | Phê duyệt | 🟨 PHÊ DUYỆT | D+30 → D+40 | D+29 | NOT_STARTED |
| 3.5 | Chốt bốn trạng thái trả lời (có căn cứ, hỏi lại, từ chối có căn cứ, hướng dẫn an toàn) và  | Hỗ trợ | 🟦 GIAO AI / THEO DÕI | D+31 → D+34 | D+37 | PARTIAL |
| 5.7 | Hoàn thiện trang 3 lĩnh vực và trang tìm kiếm, tìm không dấu và liên kết chéo | Hỗ trợ, Phê duyệt | 🟨 PHÊ DUYỆT | D+38 → D+43 | D+41 | NEEDS_VERIFICATION |
| 5.9 | Đăng ký, đăng nhập: băm scrypt, cookie HttpOnly và SameSite=Strict | Hỗ trợ, Phê duyệt | 🟨 PHÊ DUYỆT | D+38 → D+43 | D+41 | NEEDS_VERIFICATION |
| 5.10 | Kiểm thử truy cập trái quyền vào trang quản trị cho từng vai trò, cấm tự duyệt và tự công  | Hỗ trợ, Phê duyệt | 🟨 PHÊ DUYỆT | D+38 → D+43 | D+41 | PARTIAL |
| 5.13 | Chạy bộ kiểm thử tự động theo ma trận (test:offline, các test:*-http) và sửa lỗi | Hỗ trợ, Phê duyệt | 🟨 PHÊ DUYỆT | D+38 → D+43 | D+41 | PARTIAL |
| 6.5 | Kiểm thử chức năng 100% ca bắt buộc theo ma trận kiểm thử | Hỗ trợ, Phê duyệt | 🟨 PHÊ DUYỆT | D+38 → D+43 | D+41 | NOT_STARTED |
| 5.22 | Chạy các test:*-http với SQL Server thật (auth, knowledge, search, assistant, feedback, so | Chính, Phê duyệt | 🟥 TỰ LÀM | D+38 → D+43 | D+41 | BLOCKED |
| 5.3 | Sinh câu trả lời kèm citationIds; từ chối nếu mã trích dẫn không tồn tại | Hỗ trợ, Phê duyệt | 🟨 PHÊ DUYỆT | D+49 → D+53 | D+43 | PARTIAL |
| 5.19 | Bật mô hình (Ollama) và chạy thử 20 câu: có AI_GENERATED không, citationIds có hợp lệ khôn | Chính, Phê duyệt | 🟥 TỰ LÀM | D+49 → D+53 | D+43 | NOT_STARTED |
| 3.3 | Vẽ sơ đồ kiến trúc bốn lớp và luồng RAG năm bước | Phê duyệt | 🟨 PHÊ DUYỆT | D+13 → D+16 | D+45 | NOT_STARTED |
| 3.10 | Viết tài liệu phân tích yêu cầu: yêu cầu chức năng, phi chức năng, phạm vi, mục tiêu | Phê duyệt | 🟨 PHÊ DUYỆT | D+13 → D+16 | D+45 | PARTIAL |
| 3.11 | Viết tài liệu thiết kế: kiến trúc, mô hình dữ liệu, quy trình RAG | Phê duyệt | 🟨 PHÊ DUYỆT | D+13 → D+16 | D+45 | NOT_STARTED |
| 5.17 | Đóng băng phiên bản mã nguồn và kho tri thức trước thực nghiệm (gắn nhãn, ghi SHA-256) | Chính, Phê duyệt | 🟥 TỰ LÀM | D+54 → D+56 | D+47 | NOT_STARTED |
| N-12 | Đóng gói bằng chứng tái lập thực nghiệm (manifest Q-REL-01) | Chính, Phê duyệt | 🟥 TỰ LÀM | D+54 → D+56 | D+47 | NOT_STARTED |
| 1.1 | Xác nhận phạm vi, mục tiêu theo bản định hướng và đối chiếu Phụ lục 4 đã đăng ký | Chính, Tiếp nhận | 🟥 TỰ LÀM | D+0 → D+5 | D+48 | NEEDS_VERIFICATION |
| 2.3 | Đọc Quyết định 03/QĐ-XHNV-TTPC-SHTT, hỏi GVHD kiểu trích dẫn và cách sắp ABC | Tiếp nhận | 🟦 GIAO AI / THEO DÕI | D+0 → D+5 | D+48 | NEEDS_VERIFICATION |
| 5.23 | Chọn cách trình diễn bản chạy thử (máy cục bộ, Render, hay GitHub Pages) và ghi vào tài li | Chính, Hỗ trợ | 🟥 TỰ LÀM | D+60 → D+62 | D+54 | NOT_STARTED |
| 5.12 | Cài từ đầu trên máy sạch và chạy đủ Frontend, Backend, SQL Server, mô-đun RAG | Tiếp nhận | 🟦 GIAO AI / THEO DÕI | D+62 → D+64 | D+56 | PARTIAL |
| 4.41 | Dọn kho mã tìm kiếm: thêm rank-bm25 và underthesea vào requirements, bỏ __pycache__ khỏi G | Tiếp nhận | 🟦 GIAO AI / THEO DÕI | D+62 → D+64 | D+56 | NEEDS_VERIFICATION |
| 5.8 | Phản hồi câu trả lời: biên nhận HMAC-SHA256, chống gửi trùng, không lưu câu hỏi thô và IP | Chính, Phê duyệt, Tiếp nhận | 🟥 TỰ LÀM | D+61 → D+63 | D+59 | PARTIAL |
| 1.2 | Lập checklist nghiệm thu TC01–TC36 để cả nhóm dùng chung (mỗi TC một dòng: minh chứng, ngư | Phê duyệt, Tiếp nhận | 🟨 PHÊ DUYỆT | D+65 → D+67 | D+61 | NOT_STARTED |
| 6.8 | Đối chiếu TC01–TC36: đạt hay chưa, kèm minh chứng | Phê duyệt, Tiếp nhận | 🟨 PHÊ DUYỆT | D+65 → D+67 | D+61 | NOT_STARTED |
| 8.5 | Đóng gói mã nguồn, tài liệu hướng dẫn, kho tri thức và bộ 100 câu | Phê duyệt | 🟨 PHÊ DUYỆT | D+67 → D+70 | D+63 | NOT_STARTED |
| 4.35 | Nạp metadata RSS Công báo vào bảng chờ duyệt, lọc theo phạm vi và tải bản gốc từ CDN chính | Chính, Phê duyệt | 🟥 TỰ LÀM | D+69 → D+72 | D+65 | PARTIAL |
| 4.36 | Đặt lịch chạy RSS định kỳ và nhật ký chạy | Chính, Phê duyệt | 🟥 TỰ LÀM | D+69 → D+72 | D+65 | PARTIAL |
| 8.1 | Sửa theo góp ý của GVHD | Hỗ trợ | 🟦 GIAO AI / THEO DÕI | D+73 → D+78 | D+66 | NOT_STARTED |
| 8.2 | Định dạng theo Phụ lục 8: Times New Roman 13, giãn dòng 1,2–1,3, phần chính 50–70 trang | Hỗ trợ | 🟦 GIAO AI / THEO DÕI | D+73 → D+78 | D+66 | NOT_STARTED |
| 8.4 | Xuất bản Word và PDF, mở lại kiểm tra | Hỗ trợ | 🟦 GIAO AI / THEO DÕI | D+73 → D+78 | D+66 | NOT_STARTED |
| 8.6 | Nộp bản cuối, GVHD ký xác nhận | Hỗ trợ | 🟦 GIAO AI / THEO DÕI | D+73 → D+78 | D+66 | NOT_STARTED |
| 8.7 | Nộp bản khóa luận cuối cùng (giấy và PDF) cho Thư viện sau khi bảo vệ và chỉnh sửa theo hộ | Hỗ trợ | 🟦 GIAO AI / THEO DÕI | D+73 → D+78 | D+66 | NOT_STARTED |
| N-07 | Kịch bản demo, slide, video dự phòng, diễn tập bảo vệ | Phê duyệt | 🟨 PHÊ DUYỆT | D+65 → D+70 | D+66 | NOT_STARTED |
| 4.4 | Trích xuất PDF thành văn bản, chia đoạn, tạo chunks.jsonl (tools/law_rag) | Phê duyệt | 🟨 PHÊ DUYỆT | D+30 → D+34 | D+67 | PARTIAL |
| 4.29 | Nạp dữ liệu nhóm Lao động và An sinh xã hội (12 câu) | Phê duyệt | 🟨 PHÊ DUYỆT | D+30 → D+34 | D+67 | NOT_STARTED |
| 4.33 | Xử lý PDF quét ảnh và kiểm chất lượng trích xuất văn bản | Phê duyệt | 🟨 PHÊ DUYỆT | D+30 → D+34 | D+67 | NOT_STARTED |
| N-08 | Cập nhật tài liệu điều phối đã lỗi thời | Phê duyệt, Tiếp nhận | 🟨 PHÊ DUYỆT | D+0 → D+1 | D+70 | PARTIAL |
| 5.1 | Hỏi đáp RAG: kiểm tra độ dài đầu vào, che email và chuỗi số bí mật trước khi gửi mô hình | Hỗ trợ, Phê duyệt | 🟨 PHÊ DUYỆT | Đã xong → Đã xong | Đã xong | DONE |
| 5.11 | Rà soát mật khẩu, API key, cấu hình bí mật không nằm trong mã nguồn hay giao diện | Phê duyệt | 🟨 PHÊ DUYỆT | Đã xong → Đã xong | Đã xong | DONE |
| 5.21 | Sửa README: hai liên kết tới tệp không có trong docs/ (BAO_CAO_CHUAN_HOA_DU_AN.md, CAP_NHA | Phê duyệt, Tiếp nhận | 🟨 PHÊ DUYỆT | Đã xong → Đã xong | Đã xong | DONE |
| 4.42 | Viết test đơn vị cho bm25_search, hybrid_search, eval_hit5 (tách từ, RRF, đọc gold_chunk_i | Phê duyệt, Tiếp nhận | 🟨 PHÊ DUYỆT | Đã xong → Đã xong | Đã xong | DONE |
| N-13 | Bảo toàn log lần A/B của Antigravity dưới dạng bản đã che (R3) — chỉ khi PO duyệt | Chính, Phê duyệt, Tiếp nhận | 🟥 TỰ LÀM | Đã xong → Đã xong | Đã xong | DONE |

## 6. Mẫu tin nhắn gửi Claude

```text
[PO] <mã việc> — <kết quả>: <ĐÃ LÀM / DUYỆT phương án … / KHÔNG DUYỆT vì …>
Bằng chứng: <ảnh chụp / log / đường dẫn> (đã che email, SĐT, mật khẩu)
Ghi chú: <vướng mắc nếu có>
```
