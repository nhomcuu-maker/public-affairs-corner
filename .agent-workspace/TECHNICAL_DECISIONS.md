# TECHNICAL_DECISIONS

- **Cập nhật:** 16/12/2026 (v2.1), baseline lịch sử `b234d96`.
- **Căn cứ:** phản hồi của Project Owner (PO) "Phản hồi review Q-DOC-04, Master Plan v2 và điều chỉnh cơ chế quản trị".
- **Hiệu lực:** cơ chế §0 dưới đây **thay thế** cơ chế "PO phê duyệt từng thao tác" của bản v2. Bảng ký hiệu cũ ở §0.5 chỉ còn giá trị lịch sử.

## 0. Cơ chế quản trị theo mục tiêu, phạm vi và mốc nghiệm thu

### 0.1. Sáu loại quyền

Sáu loại quyền được phân biệt rõ. Quyền rộng không miễn trách nhiệm kiểm toán, lưu bằng chứng và kiểm soát phạm vi.

| Loại quyền | Claude Code | Antigravity | PO |
|---|---|---|---|
| **Truy cập kỹ thuật** | Đọc toàn bộ repo, môi trường, cấu hình. `sqlcmd` **chỉ đọc** trên `GocDanSinh`. Chạy lệnh chẩn đoán và mọi loại kiểm thử | Trong phạm vi TASK được giao | Toàn quyền |
| **Điều phối** | Lập và cập nhật Master Plan, PLAN, HANDOFF, REVIEW, RUNBOOK. Phân rã TASK, ưu tiên, luồng song song. Giao TASK cho Antigravity trong phạm vi Master Plan. Điều chỉnh thứ tự khi có lý do ghi lại | — | Thay đổi mục tiêu, phạm vi, kiến trúc lớn |
| **Triển khai** | Mặc định không sửa mã. Khi cần sửa: ghi lý do, phạm vi, và tổ chức lượt kiểm tra độc lập (không tự coi là kiểm toán độc lập) | **Executor chính**: mã, test, sửa lỗi trong TASK; dùng DB thử nghiệm theo hồ sơ Claude phát hành | — |
| **Nghiệm thu** | Kiểm toán độc lập; yêu cầu sửa; nghiệm thu TASK; quản lý commit/merge/push theo §0.3 | **Không** tự nghiệm thu mã của mình | Nghiệm thu mốc lớn khi cần; quyết định thuộc §0.2 |
| **Thay đổi DB** | DB thử nghiệm cách ly: tạo, DDL, DML, migration, rollback, RESTORE từ `.bak`, DROP qua `guardedDrop`. **DB thật:** chỉ đọc + **BACKUP `COPY_ONLY`** theo runbook | DB thử nghiệm theo hồ sơ lượt chạy | **Mọi** DDL/DML/migration trên `GocDanSinh`; RESTORE đè; DROP, TRUNCATE DB thật |
| **Phương pháp nghiên cứu** | Nghiên cứu, thiết kế, fixture, thử trên **tập dev**; đề xuất | — | Cùng nhóm/GVHD chốt (Q-R1, Q-R2, định nghĩa chỉ số chính, D10) |

### 0.2. PO giữ quyền quyết định

1. Mục tiêu, phạm vi, phương pháp nghiên cứu.
2. Kiến trúc lớn ngoài Master Plan.
3. D10.
4. **DDL/DML/migration trên DB thật `GocDanSinh`.**
5. Tài khoản, phân quyền và dữ liệu nghiệp vụ thật.
6. DROP, TRUNCATE, RESTORE đè DB thật.
7. Viết lại lịch sử Git, force push, xóa nhánh có nguy cơ mất bằng chứng.
8. Chuyển repository sang Public.
9. Chia sẻ dữ liệu cá nhân, thông tin xác thực, bản sao DB ra ngoài dự án.
10. Chi phí phát sinh đáng kể.
11. Phân công thành viên; quyết định cần GVHD.
12. **Thay đổi cấu hình hệ thống máy ngoài repo** (Windows Scheduled Task, dịch vụ, tài khoản SQL Server). Claude áp dụng nhóm này theo nguyên tắc "không tự thay đổi cấu hình toàn hệ thống" (mục 1.1.C của phản hồi PO).

Với các mục trên, Claude được phân tích, chuẩn bị, diễn tập trên DB thử nghiệm và đề xuất, nhưng không thực hiện khi chưa có chấp thuận tương ứng.

### 0.3. Quy tắc Git

**Claude được:**
- Tạo nhánh hoặc worktree.
- Commit theo từng TASK.
- Push nhánh lên repo Private.
- Merge TASK đã nghiệm thu vào `main`.
- Push `main` sau khi hồi quy trên cây tích hợp đạt.
- Tạo tag theo mốc.

**Mỗi commit, merge:**
- Chỉ chứa thay đổi của một TASK.
- Thông điệp nêu TASK và bằng chứng kiểm thử.
- Không bỏ qua test hay hook.

**Ghi nhật ký** tại `.agent-workspace/GIT_LOG_DIEU_PHOI.md`.

**Cấm:** force push, viết lại lịch sử, xóa nhánh bằng chứng, chuyển Public.

### 0.4. Ủy quyền SQL-TEST theo gói công việc

- PO cấp **gói** SQL-TEST cho Q-TEST-04B và phần thử nghiệm của Q-DB-03 (phản hồi PO §8.2, §8.5).
- **Mỗi lượt chạy** do Claude phát hành một **hồ sơ ủy quyền kỹ thuật** riêng (HANDOFF_Q-TEST-04 §5.2). Hồ sơ không dùng lại, Antigravity không được sửa hay mở rộng.
- Hồ sơ dành cho DB thử nghiệm **không bao giờ** là quyền trên DB thật.

### 0.5. Ký hiệu trạng thái (giữ từ v2)

- **Trạng thái:** ✅ đã chốt · ⏳ chờ quyết định · ❌ bác bỏ · ✔ đã thực hiện và kiểm chứng.
- Các ký hiệu KT, CT, MÃ, SQL-TEST, DB-THẬT, ĐTH trong tài liệu ngày 16/12 trước v2.1 được hiểu theo bảng dưới.

| Ký hiệu cũ | Hiểu theo v2.1 |
|---|---|
| MÃ | Claude giao và nghiệm thu |
| SQL-TEST | Claude phát hành hồ sơ trong gói PO đã cấp |
| DB-THẬT | **PO**, trừ BACKUP `COPY_ONLY` theo runbook do Claude thực hiện |

## 1. Nguyên tắc đã xác nhận

| ID | Quyết định | Nguồn | Ảnh hưởng |
|---|---|---|---|
| A1 ✅ | Kế thừa nguyên mẫu NestJS + SQL Server + HTML tĩnh; không viết lại | Định hướng §2.4–2.5 | Mọi thay đổi là sửa hoặc bổ sung |
| A2 ✅ | Ba vai trò soạn – duyệt – công bố, cấm tự duyệt và tự công bố; con người công bố cuối cùng | Định hướng §1.1.4; `workflow.service.ts` | Không tự động publish dữ liệu AI/RSS; không tự động withdraw |
| A3 ✅ | Nội dung công khai chỉ gồm bản published có nguồn đã xác minh và còn hạn | `PUBLIC_VISIBILITY` | Mọi nhánh truy hồi phục vụ công khai phải tôn trọng điều kiện này |
| A4 ✅ | Phản hồi không lưu câu hỏi thô, câu trả lời hay IP | Định hướng; `feedback.*` | Giữ nguyên |
| A5 ✅ | Không tạo trích dẫn khi thiếu căn cứ; chế độ công khai không gọi mô hình khi không có nguồn đã xác minh | Định hướng §1.1.3 | Cấu hình thực nghiệm chạy ngoại tuyến, tách khỏi API công khai (X3) |
| A6 ✅ | Kế hoạch 15/12 duyệt; Đợt 1, 1b, Q-FIX-01b đã merge `74f6521` | PO | — |
| A7 ✅ | Quản trị theo mục tiêu, phạm vi, mốc nghiệm thu (§0) | PO, 16/12 | Thay thế phê duyệt từng thao tác |

## 2. Quyết định D1–D11

| ID | Quyết định | Trạng thái | Giới hạn còn lại | TASK |
|---|---|---|---|---|
| D1 | (a) Dịch vụ Python HTTP cục bộ `127.0.0.1`, NestJS gọi qua HTTP | ✅ | Không mở cổng ra ngoài máy | Q-RAG-01, Q-RAG-06 |
| D2 | (a) SQL Server là nguồn chuẩn duy nhất; chỉ mục vận hành dựng từ bản published hợp lệ | ✅ | `--apply` nạp dữ liệu vào DB thật cần PO (§0.2 mục 4–5) | Q-DATA-07, Q-RAG-05 |
| D3 | Giữ chủ trương migration; tách **chuẩn bị** (Claude) → **diễn tập trên DB thử nghiệm** (Claude, theo gói) → **thực thi trên DB thật** (PO duyệt phương án cụ thể) | ✅ chủ trương | Migration DB thật chỉ sau khi PO chấp thuận phương án Q-DB-01A | Q-TEST-04B, Q-DB-03, Q-DB-01A/01B |
| D4 | (a) Tách `INSUFFICIENT_EVIDENCE` khỏi `RETRIEVAL_ONLY` | ✅ | — | Q-BE-04, Q-EVAL-02 |
| D5 | Ưu tiên Ollama. Claude khảo sát phần cứng, đề xuất ứng viên, cài thành phần cục bộ cần thiết (ghi phiên bản), đo trên **tập dev**, đề xuất mô hình cuối | ✅ hướng · ⏳ tên mô hình | **Cấm** dùng tập cuối để chọn mô hình | Q-LLM-01 |
| D6 | Máy cục bộ + video + demo dự phòng | ✅ | — | Q-DOC-06, Q-DEF-01 |
| D7 | (b) Gỡ điều hướng trang góp ý chung; giữ phản hồi trợ lý | ✅ | — | Q-FE-01 |
| D8 | Cải thiện proxy, rate limit, security headers (không thêm gói nếu không cần) | ✅ | — | Q-SEC-01 |
| D9 | Giữ CSV gốc; CSV cập nhật riêng | ✅ · ✔ | Cấm sửa `bao-cao/*.csv` | — |
| D10 | **Chưa chốt.** Claude xây phương án, đo thời gian xử lý, đề xuất | ⏳ | Không tự thu hẹp phạm vi đã đăng ký; PO + GVHD quyết | 4.20, 4.27–4.32, N-15 |
| D11 | (a) Private | ✅ · ✔ | Cấm chuyển Public | Q-GOV-02 |

## 3. Điểm làm rõ khi thực thi

| ID | Nội dung | Quyết định PO 16/12 | Còn lại |
|---|---|---|---|
| X1 | `sql/07` nạp 22 dòng dữ liệu nháp, THROW 58902 nếu chưa có admin; DB thật 0 admin | **Chấp thuận diễn tập** trên DB thử nghiệm, kể cả admin tổng hợp và dữ liệu mẫu (dương tính và âm tính) | Chưa nạp vào DB thật. Claude đánh giá mức cần thiết và đề xuất trước Q-DB-01B |
| X2 | Thứ tự migration | **Chấp thuận** `10 → 11 → 12`, tách `07` | Kiểm chứng bằng mã, test, diễn tập; DB thật cần PO |
| X3 | C0 | **Chấp thuận** C0 chỉ chạy ngoại tuyến hoặc cách ly khỏi chế độ công khai | Claude được triển khai kịch bản dev |
| X4 / Q-R1 | Kho thực nghiệm | **Ưu tiên kho thực nghiệm tách biệt** với kho vận hành | Claude thiết kế (Master Plan G.3.2); nhóm/GVHD chốt trước E-M5 |
| Q-R2 | Triage an toàn bật ở mọi cấu hình | — | Nhóm/GVHD xác nhận trước E-M5 |
| R3 | Bảo toàn log lần A/B | **Chấp thuận**: đọc, SHA-256 tại chỗ, bản che, manifest | Không sửa hay xóa log gốc; không commit log có dữ liệu cá nhân |
| P-02 | Email cá nhân trên giao diện công khai | **Chấp thuận** loại bỏ | Chưa đặt email liên hệ mới khi PO chưa cung cấp |
| **X5** *(mới, 16/12)* | Máy có 2 Windows Scheduled Task (`GocDanSinh-CongBao-RSS-0800`, `GocDanSinh-PublicOfficialLibrary`) chạy hằng ngày 08:00/08:15 từ **một bản sao repo khác trên ổ D:**. Tác vụ RSS chạy `-Apply` và cố nạp hàng chờ vào DB; hiện thất bại (exit 40) vì thiếu bảng | Khi DB thật có thêm bảng (Q-DB-01A hoặc script hàng chờ), tác vụ có thể **bắt đầu ghi vào DB thật** từ mã cũ ngoài kiểm soát của repo này. Đồng thời đây là nguồn ghi cần kiểm soát khi chụp baseline, sao lưu, migration | **PO quyết** (§0.2 mục 12): tạm dừng hoặc gỡ 2 tác vụ trước Q-DB-01A, hoặc trỏ về repo này sau khi rà mã. Claude không tự sửa tác vụ hệ thống |
